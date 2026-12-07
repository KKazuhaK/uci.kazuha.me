---
title: "Hash Tables"
summary: "Hash tables: buckets, hash code + compression (and 31x + y for composite keys), collisions, separate chaining (load factor, rehashing), linear probing (tombstones, primary clustering, probe counts, resizing), quadratic probing, and cuckoo hashing (two nests, kick-outs, cycles and rehashing)."
topics:
  - hashing
kind: "topic"
order: 508
---

# Information and Computer Science 46 — Topic: Hash Tables

## Table of Contents

- [1. Hash Tables: the Idea](#1-hash-tables-the-idea)
- [2. Hash Functions: Hash Code + Compression](#2-hash-functions-hash-code--compression)
- [3. Collisions](#3-collisions)
- [4. Separate Chaining](#4-separate-chaining)
- [5. Linear Probing](#5-linear-probing)
- [6. Quadratic Probing](#6-quadratic-probing)
- [7. Cuckoo Hashing](#7-cuckoo-hashing)
- [8. Complete Implementation](#8-complete-implementation)
- [9. Quick Reference & Top 5 Things to Remember](#9-quick-reference--top-5-things-to-remember)

> This chapter builds the hash table from the idea up: hash functions, collisions, and the collision-resolution strategies (separate chaining, open addressing with linear and quadratic probing, and cuckoo hashing), with complete C++ code. It assumes arrays and linked lists ([Linear Structures](topic-linear.en-US.md)), big-O analysis ([Analysis](topic-analysis.en-US.md)), and the dictionary operations of balanced search trees as the point of comparison ([Search Trees](topic-search-trees.en-US.md)).

## 1. Hash Tables: the Idea

A balanced BST gives O(log n) search, insert and delete and keeps its keys in order ([Search Trees](topic-search-trees.en-US.md)). A **hash table** aims for **O(1) average** time for search, insert and delete of key-value pairs; the trade-off is that keys are no longer kept in order.

An analogy: to find a shirt in a pile of laundry you could search the unordered pile (an unordered list) or compare clothes and build a tree (a BST). What you actually do is **put clothes into drawers**. Information about the item tells you **where to put it** and later **where to look**: a hash table uses a clue from the data itself to decide its location, for every operation.

The structure is a large number of small collections called **buckets** (`[0] … [m-1]`), which together form the hash table, plus a **rule, the hash function**, that maps each item to its bucket (shirt → hash function → 3, the shirts drawer; sweaters 0, jackets 1, pants 2, shirts 3, socks 4). To find something, look only in its bucket.

## 2. Hash Functions: Hash Code + Compression

- **Hash function**: generates an index into the hash table. Goal: **uniform hashing**, meaning keys spread evenly so collisions are minimized.
- **Step 1, hash code**: converts the input key into an integer and spreads the data out evenly.
- **Step 2, compression (modulo)**: maps the hash code to a valid bucket index, `hash_code % num_buckets`.

A first attempt: take the length of a string as its hash value. The problem is that "banana" has length 6, but a table with 5 buckets has only indices 0–4, so the value has to be squeezed into the range of buckets. Hence the two parts:

1. `hashCode()` maps the input to an integer (the **hash code**);
2. **compression** maps the hash code into the range of buckets: **`hash = hashCode(input) % numBuckets`**.

The same function is used for **both insert and search**. With 5 buckets and `len` as the hash code:

| Input | hashCode = len | % 5 | Bucket |
|---|---|---|---|
| "banana" | 6 | 6 % 5 | 1 |
| "cherry" | 6 | 6 % 5 | 1 |

A good hash function is **deterministic** (equal keys always give the same hash), **fast**, and **spreads keys uniformly** over 0 … m−1. `len` fails the last property badly: all strings of the same length collide. For integer keys the usual choice is **modular hashing** `k % m` with **m prime**, so that patterns in the keys don't line up with m.

> 📘 **Going further**: algs4 §3.4 discusses hash codes in depth, and Thornton's notes show with a credit-card-number example how biased digits ruin a hash function.

> ⚠️ **Pitfall**: In C++, `%` of a **negative** number is negative, so `hashCode(key) % m` computed on a signed integer can give an index like −2. Use an unsigned hash (`std::hash` returns `size_t`) or fix the sign before indexing.

**Keys with several fields.** C++ provides `std::hash<T>` out of the box for primitive types (and `std::string`); for a composite key, hash each field and **combine** the field hash codes into one result. The usual recipe is **31x + y**: start an accumulator at 1, and for each field multiply the accumulator by a prime such as 31 and add the field's hash. The prime spreads the values over the hash space, and the multiplication makes field order matter:

```cpp
struct Date {
    int month, day, year;
    int hashCode() const {
        int hash = 1;
        hash = 31*hash + std::hash<int>{}(month);
        hash = 31*hash + std::hash<int>{}(day);
        hash = 31*hash + std::hash<int>{}(year);
        return hash;
    }
};
```

`Date{12, 3, 2026}` (where `std::hash<int>` returns the int itself, as in GCC): 31·1 + 12 = 43 → 31·43 + 3 = 1336 → 31·1336 + 2026 = **43442**; 3/12/2026 gives a different value, whereas plain addition of the fields would collide the two dates. Hash only the fields that `==` compares, so that equal keys always get equal hash codes.

## 3. Collisions

A **collision** happens when multiple elements hash to the same bucket: "banana" and "cherry" above both land in bucket 1 (like finding your assigned seat taken by someone else). Collisions can't be avoided in general: there are far more possible keys than buckets, and they occur even under the uniform hashing assumption. So a hash table needs a collision-resolution strategy. The basic question is how to let one bucket hold several items, and which structure makes insertion fast: a linked list per bucket. There are three approaches:

| Approach | Idea | Technique |
|---|---|---|
| 1 | Allow multiple elements inside each bucket | **Separate chaining** |
| 2 | Overflow to other buckets | **Linear probing** (and quadratic probing) |
| 3 | Kick out the existing data | **Cuckoo hashing** ([section 7](#7-cuckoo-hashing)) |

Sections 4–7 cover separate chaining, linear probing, quadratic probing and cuckoo hashing.

## 4. Separate Chaining

### 4.1 Structure and Trace

The structure is an **array of linked lists** (or an array of arraylists). The hash value indexes the correct bucket directly, and each array element (bucket) stores the **head pointer** of a linked list. With b buckets:

1. **Hash**: map the key to an integer i between 0 and b − 1.
2. **Insert**: add the item to the i-th chain **if it's not already there**. That requires scanning the chain first to check for duplicates (if the key is there, update its value).
3. **Search**: only search the i-th chain.

A trace with b = 5 buckets, where the value is the insertion index and new nodes go at the **front** of their chain:

| Key | S | E | A | R | C | H | E | X | A | M | P | L | E |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Hash | 2 | 0 | 0 | 4 | 4 | 4 | 0 | 2 | 0 | 4 | 3 | 3 | 0 |
| Value | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 |

The second E (value 6), second A (8) and third E (12) are **updates**, not new nodes. Final table: 0: A,8 → E,12 · 1: empty · 2: X,7 → S,0 · 3: L,11 → P,10 · 4: M,9 → H,5 → C,4 → R,3. Step through it and try your own keys, or switch to probing (← / → keys work when the demo is focused):

```viz hash-table
{"title": "Separate chaining, m = 5", "m": 5, "hashes": "S:2, E:0, A:0, R:4, C:4, H:4, X:2, M:4, P:3, L:3", "ops": "put(S); put(E); put(A); put(R); put(C); put(H); put(E); put(X); put(A); put(M); put(P); put(L); put(E)", "interactive": true}
```

### 4.2 Implementation

Slide 24's class: the table is an array `dict` of `m` head pointers (`static const int m = 128`). The slide doesn't show `hashFunction`; it is the hash code compressed with `% m`. Lines marked *added* are not on the slide:

```cpp
template <typename Key, typename Value>
class SeparateChaining {
private:
  struct Node {
    Key key;
    Value val;
    Node* next;
  };
  static const int m = 128; // hash table size
  Node* dict[m] = {};       // array of linked lists (added "= {}": every head starts as nullptr)

  // Added: the slide doesn't show hashFunction; it is hash code % m.
  int hashFunction(const Key& key) const {
    return std::hash<Key>{}(key) % m;
  }
public:
  // ...
```

`get` and `put` (slide 24) each hash the key once and walk only chain i:

```cpp
  Value get(const Key& key) const {
    int i = hashFunction(key); // compute hash value
    for (Node* x = dict[i]; x != nullptr; x = x->next) {
      if (x->key == key) return x->val; // return when found
    }
    return Value();
  }
  void put(const Key& key, const Value& val) {
    int i = hashFunction(key);
    for (Node* x = dict[i]; x != nullptr; x = x->next) {
      if (x->key == key) { x->val = val; return; }
    }
    dict[i] = new Node{key, val, dict[i]}; // insert at head
  }
```

`put` scans the chain first (update if found), then links a new node at the head: its `next` is the old head `dict[i]`, and `dict[i]` now points at it, which is O(1) after the scan.

> ⚠️ **Pitfall**: Two easy mistakes. First, the slide declares `Node* dict[m];` with no initializer: for a table created as a local `SeparateChaining<K, V> t;` or with `new SeparateChaining<K, V>` the heads are garbage instead of `nullptr`, so the first scan of any chain crashes. Write `Node* dict[m] = {};` (or initialize it in a constructor). Second, `Node` is an aggregate with no constructor, so it must be created with braces, `new Node{key, val, dict[i]}`; `new Node(key, val, dict[i])` does not compile in C++17.

The slide stops at `get` and `put`. Deletion is easy with chaining: find the node in chain i and unlink it, as in a linked list; nothing else moves. Walk the chain with `x` and remember the node before it in `prev`. To unlink `x`, whatever points at it must skip it: `dict[i]` if `x` is the head (`prev` is still `nullptr`), otherwise `prev->next`:

```cpp
  // Added: unlink the node from chain i, remembering the node before it.
  void remove(const Key& key) {
    int i = hashFunction(key);
    Node* prev = nullptr;
    Node* x = dict[i];
    while (x != nullptr && x->key != key) {
      prev = x;
      x = x->next;
    }
    if (x == nullptr) return;                // not found
    if (prev == nullptr) dict[i] = x->next;  // x is the head
    else prev->next = x->next;
    delete x;
  }
```

Because the table owns heap-allocated nodes, the destructor must delete every chain, and copying is disabled (see [section 8](#8-complete-implementation)).

### 4.3 Analysis: Load Factor

**Worst case O(n)**: all keys hash to one bucket and a search walks that one chain. The **average case depends on the strength of the hash function**. With a strong hash function that spreads n elements evenly over m buckets:

- on average there are **n / m** elements in each bucket;
- the average cost of search and insert is **n / m**: each search examines about m times fewer keys than a sequential search of a single list.

**n / m is the load factor**: it tells us how full the hash table is. To make search and insert **O(1)**, choose m proportional to n so that n / m stays a constant (resize the array as n grows). Then the average search and insert time is constant.

- load factor too high (m too small) → slow operations with long chains;
- load factor too low (m too large) → wasted memory, many empty chains.

Resizing is a **rehash**: every key's bucket depends on m (`hash % m`), so every key must be reinserted into a new, bigger array under the new m. (The slide's fixed `static const int m` can't grow; a resizable table keeps its array on the heap, as Lab 7's classes do.) It costs O(n) once, and since the table grows geometrically it is amortized O(1) per insert. Lab 7's `rehash` for probing is in [5.4](#54-time-analysis-and-resizing); a chaining table reinserts every node the same way.

**Ordered operations** (min, max, the keys in sorted order, range queries) **are not supported**; use a (balanced) BST for those ([Search Trees](topic-search-trees.en-US.md)). Average case for insert, search and delete: O(1); worst case: O(n).

> 📘 **Going further**: The load factor means something different in the two families. With chaining, α = n/m is the average chain length and may exceed 1 (10 keys per bucket still works, just slower). With linear or quadratic probing every key needs its own slot, so α is the fraction of the array in use and **must stay below 1**. (algs4 §3.4)

### 4.4 Practice

#### Separate chaining with m = 7

Use separate chaining with **m = 7** buckets and the hash function **h(k) = k % m** for integer keys. New nodes go at the head of the chain.

- **Task A**: insert the pairs (47, 0), (3, 1), (28, 2), (14, 3), (9, 4), (47, 5) in order and show the resulting table.
- **Task B**: how many compares does it take to search for key 28, and for key 47?
- **Task C**: delete key 14 and show the table.

> Hint: 47 appears twice.

<details>
<summary>Solution</summary>

Hashes: 47 % 7 = 5, 3 % 7 = 3, 28 % 7 = 0, 14 % 7 = 0, 9 % 7 = 2.

**After task A**: the second (47, 5) finds 47 in chain 5 and **updates** its value; 14 goes in front of 28:

| Bucket | Chain (head first) |
|---|---|
| 0 | (14, 3) → (28, 2) |
| 1 | — |
| 2 | (9, 4) |
| 3 | (3, 1) |
| 4 | — |
| 5 | (47, 5) |
| 6 | — |

**Task B**: search 28 → chain 0, compare with 14, then 28: **2 compares**. Search 47 → chain 5, compare with 47: **1 compare**.

**After task C**: chain 0 becomes (28, 2); everything else is unchanged. Check it:

```viz hash-table
{"title": "Separate chaining check", "m": 7, "ops": "put(47, 0); put(3, 1); put(28, 2); put(14, 3); put(9, 4); put(47, 5); get(28); get(47); remove(14)"}
```

The compiled program in [section 8](#8-complete-implementation) prints the same tables.

</details>

## 5. Linear Probing

### 5.1 Insert and Search

**Linear probing** keeps all keys in the array itself: when a bucket is taken, **overflow to the next one** (this family is called *open addressing*). Every slot holds at most one key, and the probe sequence for a key is h, h+1, h+2, … modulo m:

- **Insert**: to insert x, compute h(x) and try to place x there. If it's full, keep moving through the array by 1 position, **wrapping around the end**, until a free spot is found.
- **Search**: compute h(x) and start looking there. Move around the ring **until the element is found or a blank spot is detected**. A blank spot proves x isn't in the table, because insert would have put it there.
- Use the load factor n/m to prevent the table from filling to capacity.

Picture the table as a ring of m = 16 slots holding z (2), x (7), w (8), r (9) and y (14), where w's home slot is 7 and r's is 8 (they were pushed one slot along). **Search for a with h(a) = 8**: 8 (w), 9 (r), 10 is blank → a is not in the table. **Insert b with h(b) = 7**: slots 7, 8, 9 are full, so b goes to slot 10:

```viz hash-table
{"title": "Linear probing on a ring of 16", "mode": "linear", "m": 16, "hashes": "z:2, x:7, w:7, r:8, y:14, b:7, a:8", "ops": "put(z); put(x); put(w); put(r); put(y); get(a); put(b); remove(w); get(r)", "interactive": true}
```

The lecture shows no code for probing; Lab 7's `LinearProbing` is the implementation. Each slot has a status, `EMPTY`, `OCCUPIED` or `DELETED` (a tombstone, see the next section). The lab keeps the slots in its own `ArrayList<Slot>` (`table_.get(index)`); these notes use `std::vector<Slot>` (`table_[index]`) so the code compiles on its own:

```cpp
template <typename Key, typename Value>
class LinearProbing {
public:
  LinearProbing(size_t initialCapacity = 101)
      : table_(initialCapacity), count_(0), capacity_(initialCapacity) {}
  // ...
private:
  enum class SlotStatus { EMPTY, OCCUPIED, DELETED };

  struct Slot {
    std::optional<Key> key;
    std::optional<Value> value;
    SlotStatus status = SlotStatus::EMPTY;
  };

  std::vector<Slot> table_;
  size_t count_;
  size_t capacity_;
  static constexpr double LOAD_FACTOR = 0.7;   // Lab 7's threshold (lecture's rule of thumb: ½)

  size_t hash(const Key& key) const {
    return std::hash<Key>{}(key) % capacity_;
  }
};
```

`find` starts at the home slot and steps `index = (index + 1) % capacity_` (wrapping around) until it finds the key or reaches an `EMPTY` slot:

```cpp
  Value* find(const Key& key) {
    size_t index = hash(key);
    for (size_t i = 0; i < capacity_; ++i) {
      auto& slot = table_[index];
      if (slot.status == SlotStatus::EMPTY) return nullptr;
      if (slot.status == SlotStatus::OCCUPIED && slot.key == key) return &*slot.value;
      index = (index + 1) % capacity_;
    }
    return nullptr;
  }
```

`insert` remembers the first reusable slot (`EMPTY` or `DELETED`) but keeps scanning until an `EMPTY` slot, so a key that is already further along is updated instead of duplicated. It rehashes first when the table would get too full, or when no free slot was found (see [5.4](#54-time-analysis-and-resizing)):

```cpp
  void insert(const Key& key, const Value& value) {
    size_t index = hash(key);
    size_t firstFree = capacity_;                     // capacity_ = none found yet
    for (size_t i = 0; i < capacity_; ++i) {
      auto& slot = table_[index];
      if (slot.status == SlotStatus::OCCUPIED) {
        if (slot.key == key) {                        // already there: update
          slot.value = value;
          return;
        }
      } else {
        if (firstFree == capacity_) firstFree = index;  // first EMPTY or DELETED slot
        if (slot.status == SlotStatus::EMPTY) break;    // the key can't be further on
      }
      index = (index + 1) % capacity_;
    }

    if (count_ + 1 > capacity_ * LOAD_FACTOR || firstFree == capacity_) {
      rehash();
      insert(key, value);
      return;
    }

    auto& slot = table_[firstFree];
    slot.key = key;
    slot.value = value;
    slot.status = SlotStatus::OCCUPIED;
    ++count_;
  }
```

### 5.2 Deletion: Tombstones

Deletion is trickier than with chaining. Simply searching for the element and emptying its slot causes a problem: **delete w, then search for r**. r was placed in slot 9 because slot 8 was taken by w; if slot 8 is now blank, the search for r (starting at 8) stops right there and wrongly reports r missing.

The fix: **tombstones**, which distinguish *deleted* from *empty*.

- When removing an element, mark that cell as empty **but previously occupied** (a tombstone).
- When searching, **don't stop at a tombstone**; keep going.
- Insert can **replace a tombstone** (reuse the slot).

In the demo above, the last two operations remove w (slot 8 becomes †) and then find r by probing past the tombstone. In code a removal only changes the slot's status:

```cpp
  bool remove(const Key& key) {
    size_t index = hash(key);
    for (size_t i = 0; i < capacity_; ++i) {
      auto& slot = table_[index];
      if (slot.status == SlotStatus::EMPTY) return false;   // blank spot: not here
      if (slot.status == SlotStatus::OCCUPIED && slot.key == key) {
        slot.status = SlotStatus::DELETED;                  // tombstone, not EMPTY
        --count_;
        return true;
      }
      index = (index + 1) % capacity_;                      // tombstone or other key
    }
    return false;
  }
```

> ⚠️ **Pitfall**: A tombstone is not empty for *search* but is free for *insert*. If you stop searching at a tombstone you lose keys; if you never reuse tombstones the table fills up with them (rehashing into a fresh array clears them).

### 5.3 In Practice: Speed and Primary Clustering

Linear probing is **one of the fastest general-purpose hashing strategies**:

- **low memory overhead**: just an array and a hash function (no nodes, no `next` pointers);
- **excellent locality**: a search looks at adjacent locations;
- **great cache performance**: the combination of the two.

Its weakness is **primary clustering**. A **cluster** is a contiguous block of occupied slots. New keys are likely to hash into the **middle of big clusters** (a big cluster is a big target), and each such key is placed at the cluster's end, making it bigger, so the number of collisions grows as a function of the existing collisions.

### 5.4 Time Analysis and Resizing

Under the uniform hashing assumption, with load factor **α = n/m** (n = number of keys, m = table size), the average number of probes is (Knuth 1963):

- search hits: ½ (1 + 1 / (1 − α))
- search misses and insertions: ½ (1 + 1 / (1 − α)²)

These only make sense for α < 1. At α = ½ and close to 1:

| α | Search hit | Search miss / insert |
|---|---|---|
| 1/2 | 1.5 probes | 2.5 probes |
| 0.9 | 5.5 probes | 50.5 probes |

Near a full table the misses explode. **Typical choice: n/m = ½**, which gives constant work per operation on average. Keep it there by **doubling** the table when n/m ≥ ½ and **halving** it when n/m ≤ ⅛.

What is the cost of changing the hash table size? Every key's slot depends on m (`hash % m`), so a resize must **rehash every key** into the new array, O(n) for that one operation. Because the size doubles or halves (like an ArrayList), the cost spreads over the operations that led to it: **amortized O(1)** per operation.

Lab 7's `insert` calls `rehash` when one more key would push n/m past `LOAD_FACTOR` (0.7 in the lab; the lecture's typical choice is ½), or when the probe sequence has no free slot. `rehash` doubles the capacity (the lab never halves) and reinserts every `OCCUPIED` slot:

```cpp
  // Double the capacity and reinsert every OCCUPIED slot (tombstones are dropped).
  void rehash() {
    std::vector<Slot> oldTable = std::move(table_);
    size_t oldCapacity = capacity_;

    capacity_ *= 2;
    table_ = std::vector<Slot>(capacity_);
    count_ = 0;

    for (size_t i = 0; i < oldCapacity; ++i) {
      auto& slot = oldTable[i];
      if (slot.status == SlotStatus::OCCUPIED) insert(*slot.key, *slot.value);
    }
  }
```

> 📘 **Going further**: You can't copy the old array into the bigger one slot by slot: keys would sit at their old `% m` positions and searches with the new m would miss them. Rehashing also throws away all tombstones. (Thornton, Hash Tables.) Thornton's notes also probe **backward** (i − 1, i − 2, …); either direction works as long as insert, search and delete use the same probe sequence, and algs4 moves forward, (h + i) % m, as here.

### 5.5 Practice

#### Linear probing with deletions

A table has m = 13 slots (indices 0–12) and h(x) = x mod 13, using linear probing with tombstones. Insert keys 18, 3, 16, 22, 21, 8; then delete 16 and 21; then search for 8; then insert 20 and 7. Show the table after the inserts, after the deletes and at the end.

> Hint: the deletions leave tombstones, and the search for 8 has to probe past one.

<details>
<summary>Solution</summary>

Inserts: 18 → 5; 3 → 3; 16 → 3 taken → **4**; 22 → 9; 21 → 8; 8 → 8 taken, 9 taken → **10**.

| Slot | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| after inserts | | | | 3 | 16 | 18 | | | 21 | 22 | 8 | | |
| after deletes | | | | 3 | † | 18 | | | † | 22 | 8 | | |
| final | | | | 3 | † | 18 | | 20 | 7 | 22 | 8 | | |

Delete 16 and 21 → tombstones (†) at 4 and 8. **Search 8**: slot 8 is a tombstone (keep going), 9 holds 22, 10 holds 8 → **found after 3 probes**. Without tombstones the search would stop at the empty slot 8 and wrongly miss.

Insert 20 → slot 7 (empty). Insert 7 → slot 7 holds 20; slot 8 is a tombstone, so **7 reuses slot 8**. (A careful insert first checks that 7 isn't further along (9, 10, then the empty 11) before using the tombstone; the result is the same.)

```viz hash-table
{"title": "Linear probing check", "mode": "linear", "m": 13, "ops": "put(18); put(3); put(16); put(22); put(21); put(8); remove(16); remove(21); get(8); put(20); put(7)"}
```

The compiled program in [section 8](#8-complete-implementation) reproduces these tables (`X` marks a tombstone).

</details>

## 6. Quadratic Probing

### 6.1 The Probe Sequence

Modify the probe sequence so that

**h(k, i) = (h(k) + c₁·i + c₂·i²) % m, with c₂ ≠ 0**, where i is the number of collisions so far for this key (i = 0 is the first try).

When c₂ = 0, quadratic probing reduces to linear probing. The jumps grow (1, 4, 9, … past the home slot with c₁ = 0, c₂ = 1), so keys that collide don't all pile onto the same contiguous cluster. Search and delete use the **same probe sequence** and **tombstones**, exactly as in linear probing. In the code of section 5 only the step changes: instead of moving on with `index = (index + 1) % capacity_`, the i-th try is computed from the home slot, `(home + i * i) % capacity_` (c₁ = 0, c₂ = 1). `insert` and `remove` change the same way ([section 8](#8-complete-implementation) has the whole `QuadraticProbing` class):

```cpp
  Value* find(const Key& key) {
    size_t home = hash(key);
    for (size_t i = 0; i < capacity_; ++i) {
      auto& slot = table_[(home + i * i) % capacity_];
      if (slot.status == SlotStatus::EMPTY) return nullptr;
      if (slot.status == SlotStatus::OCCUPIED && slot.key == key) return &*slot.value;
    }
    return nullptr;
  }
```

> ⚠️ **Pitfall**: The probe sequence does not necessarily visit every slot. With h(k, i) = (h(k) + i²) % 13 the offsets i² % 13 take only 7 distinct values (0, 1, 3, 4, 9, 10, 12), so an insert can fail while the table still has empty slots. In the compiled program, after 7 keys with home slot 0 an 8th one finds no free slot, and `insert` rehashes at a load factor of only 0.54. This is another reason to keep the load factor low.

### 6.2 Practice

#### Quadratic probing with a delete

Use h(k) = k % m and the probe sequence h(k, i) = (h(k) + i²) % m with m = 13, with tombstones. Insert the (key, value) pairs (17,0), (33,1), (18,2), (20,3), (44,4), (11,5), (19,6), (7,7) in order (17 lands in slot 4); here i is the number of collisions so far for a key. Then delete 44, search for 19, and insert 5.

> Hint: 19 and 7 each need more than one collision; for 7 the fourth try (i = 3) wraps around.

<details>
<summary>Solution</summary>

| Key | h(k) | Probes (i = 0, 1, 2, …) | Slot |
|---|---|---|---|
| 17 | 4 | 4 | 4 |
| 33 | 7 | 7 | 7 |
| 18 | 5 | 5 | 5 |
| 20 | 7 | 7 ✗, 8 | 8 |
| 44 | 5 | 5 ✗, 6 | 6 |
| 11 | 11 | 11 | 11 |
| 19 | 6 | 6 ✗, 7 ✗, 10 | 10 |
| 7 | 7 | 7 ✗, 8 ✗, 11 ✗, 16 % 13 = 3 | 3 |

After the insertions: 3: (7,7) · 4: (17,0) · 5: (18,2) · 6: (44,4) · 7: (33,1) · 8: (20,3) · 10: (19,6) · 11: (11,5).

- **Delete 44**: probe 5 (18), 6 (44) → slot 6 becomes a **tombstone**.
- **Search 19**: 6 is a tombstone (keep going), 7 (33), 10 (19) → **found after 3 probes**.
- **Insert 5**: h = 5 holds 18; i = 1 → slot 6 is a tombstone → **5 goes into slot 6**.

```viz hash-table
{"title": "Quadratic probing check", "mode": "quadratic", "m": 13, "ops": "put(17, 0); put(33, 1); put(18, 2); put(20, 3); put(44, 4); put(11, 5); put(19, 6); put(7, 7); remove(44); get(19); put(5)"}
```

</details>

## 7. Cuckoo Hashing

Every strategy so far has an **O(n) worst case**: all keys can land in one chain or one cluster.

| Structure | Search (worst) | Insert (worst) | Delete (worst) | Search / insert / delete (avg) |
|---|---|---|---|---|
| BST | n | n | n | log n |
| 2-3 tree / red-black BST | log n | log n | log n | log n |
| Separate chaining | n | n | n | 1 |
| Open addressing (probing) | n | n | n | 1 |
| **Cuckoo hashing** | **1** | **n** | **1** | 1 |

Cuckoo hashing takes the third approach to collisions — **kick out the existing entry** — and gets **O(1) worst-case** search and delete. (The name comes from the cuckoo bird, which lays its egg in another bird's nest and pushes the owner's egg out.)

### 7.1 Two Tables, Two Nests

1. **Dual table setup**: two hash tables T₁ and T₂, each with m slots.
2. **Dual hash functions**: two independent functions h₁ and h₂.
3. **Strict placement rule**: every element x is always stored at either **h₁(x) in T₁** or **h₂(x) in T₂** — nowhere else.

Those two slots are x's two possible **nests**, and the rule makes the other operations trivial:

- **Search**: check T₁[h₁(x)] and T₂[h₂(x)] — **at most two probes, O(1) worst case**. If x is in neither, it is not in the table.
- **Delete**: find x in one of its two nests and empty that slot — **O(1) worst case**. No tombstones: no search ever walks past a slot.

### 7.2 Insert: Kick Out and Bounce

To insert x:

1. **Check both nests** first; if x is already there, stop.
2. If T₁[h₁(x)] is **empty**, place x there.
3. **Otherwise**, place x there anyway and **evict the existing element y**; insert y into T₂ at h₂(y).
4. If that slot is occupied too, evict its occupant back to T₁ with h₁, and so on — **bounce between the tables until every element has a slot**.

Each kick-out moves a key to its *other* nest, so the placement rule always holds. Example: two tables of size 11 with h₁(k) = k mod 11 and h₂(k) = ⌊k / 11⌋ mod 11; inserting 12, 26, 92, 23, 28, then 92 kicks 26 into T₂[2] and 23 kicks 12 into T₂[1]. Step through it, flip the layout, or try your own keys (← / → keys work when the demo is focused):

```viz cuckoo-hash
{"title": "Inserts with kick-outs, m = 11", "m": 11, "hashes": "12:1/1, 26:4/2, 92:4/8, 23:1/2, 28:6/2, 94:6/8, 15:4/1, 17:6/1", "ops": "insert(12); insert(26); insert(92); insert(23); insert(28)", "interactive": true}
```

**Insert is O(1) amortized** with high probability as long as the load factor stays low — but one insert can start a long chain of evictions.

### 7.3 Cycles and Rehashing

Insertions can run into an **infinite loop**: the evictions go round the same slots forever. Then the table must **rehash**: choose new hash functions h₁ and h₂ (usually with a bigger table) and insert all elements again, **O(n)**. Rehash when an **unresolvable eviction cycle** is detected or a **long chain of evictions** occurs. Ways to detect a cycle:

| Method | Idea |
|---|---|
| Eviction count threshold | allow at most some number of evictions per insert, e.g. O(log n) |
| Track evictions | if any element is evicted **3 times**, there is a cycle (needs an eviction history) |
| Graph view | slots are vertices, each key is an edge joining its two nests: a connected piece with **one cycle** still fits, **two connected cycles** can never fit |

Continuing the example: delete 26, insert 94 and 15, search 92 (found in T₂[8] after two probes), then insert 17. Now seven keys (12, 23, 92, 15, 28, 94, 17) all have both nests among just **six** slots (T₁[1], T₁[4], T₁[6], T₂[1], T₂[2], T₂[8]) — more keys than slots, so the evictions must cycle until a key is evicted for the third time:

```viz cuckoo-hash
{"title": "insert(17) cycles → rehash", "m": 11, "hashes": "12:1/1, 26:4/2, 92:4/8, 23:1/2, 28:6/2, 94:6/8, 15:4/1, 17:6/1", "ops": "insert(12); insert(26); insert(92); insert(23); insert(28); delete(26); insert(94); insert(15); search(92); insert(17)", "start": 23}
```

The [complete implementation](#8-complete-implementation) rehashes into tables of size 23, where all seven keys fit.

### 7.4 One Table, Two Hash Functions

A variation uses **one table with two hash functions** instead of two tables: each key may sit at h₁(x) or h₂(x) of the same table, and an evicted key moves to whichever of its two positions it is *not* in. Search and delete still check two slots. Switch the demo in [7.2](#72-insert-kick-out-and-bounce) to "One table" to watch it.

Lab 7's `CuckooHash` is this variation, and it detects a cycle with the first method of [7.3](#73-cycles-and-rehashing): after `maxKick_` evictions it gives up and rehashes (doubling the capacity). The body of its `insert`:

```cpp
  if (Value* ptr = find(key)) { *ptr = value; return; }   // already there: update
  if (count_ + 1 > capacity_ * LOAD_FACTOR) rehash();     // LOAD_FACTOR = 0.5

  Key currentKey = key;
  Value currentValue = value;
  size_t index = hash1(currentKey, capacity_);

  for (size_t kick = 0; kick < maxKick_; ++kick) {
    Slot& slot = table_.get(index);
    if (!slot.occupied) {
      slot.key = currentKey;
      slot.value = currentValue;
      slot.occupied = true;
      ++count_;
      return;
    }
    std::swap(currentKey, *slot.key);                     // kick out the occupant
    std::swap(currentValue, *slot.value);
    if (index == hash1(currentKey, capacity_)) index = hash2(currentKey, capacity_);
    else index = hash1(currentKey, capacity_);            // its other position
  }
  rehash();                                               // too many kicks: assume a cycle
  insert(currentKey, currentValue);
```

### 7.5 Costs

| Operation | Cost | Why |
|---|---|---|
| Lookup | **O(1) worst case** | at most two locations |
| Delete | **O(1) worst case** | direct removal from a known slot |
| Insert | **O(1) amortized** | with high probability under a low load factor |
| Rehash | **O(n) worst case** | when an eviction cycle is detected |

> ⚠️ **Pitfall**: "O(1) worst case" is for search and delete only. Insert's worst case is O(n) (a rehash), and a cuckoo table must keep its load factor low — even a half-empty table can fail an insert when a few keys share their nests.

### 7.6 Practice

#### Can every table always insert?

Can a linear probing hash table always find a place for insertion without resizing? Why or why not? Can a separate chaining hash table always find a place for insertion? Why or why not? Can a cuckoo hash table always find a place for insertion without resizing? Why or why not? Describe the load factors for separate chaining, linear probing, and cuckoo hashing in terms of > or < 1. Under what condition would hash tables using separate chaining, linear probing, and cuckoo hashing be rehashed? Why? Can a rehashed entry go to the same location as the original location? Why or why not?

<details>
<summary>Solution</summary>

- **Linear probing**: only while an empty slot exists. The probe sequence (h + i) % m visits every slot, so any free slot is found, but a full table (n = m) has none — and long before that, clusters make inserts slow.
- **Separate chaining**: yes. A chain is a linked list and can always grow; the table just gets slower as chains lengthen.
- **Cuckoo hashing**: no. Each key has only two nests, so even with free slots elsewhere the evictions can cycle (three keys whose nests are the same two slots can never fit) — the table must rehash.
- **Load factors** α = n/m: chaining may have **α > 1** (several keys per chain); linear probing needs **α < 1** (one key per slot; kept ≤ ½ in practice); cuckoo hashing also has **α < 1** — at most one key per slot, and it is kept well below full (about half) so inserts rarely cycle.
- **When to rehash**: chaining when α passes a threshold (long chains → slow search); linear probing when α ≥ ½ (probe counts blow up near a full table; rehashing also clears tombstones), halving at ≤ ⅛; cuckoo hashing when an eviction cycle or a too-long eviction chain is detected (or α gets too high).
- **Same location after a rehash?** It can happen by coincidence, but it is not guaranteed: the index depends on the table size or on the new hash functions (k = 3: 3 % 7 = 3 and 3 % 14 = 3, but k = 10: 10 % 7 = 3, 10 % 14 = 10). That is why a rehash must recompute every key's index instead of copying slots.

</details>

#### Linear, quadratic and cuckoo on the same keys

Given the following keys and their corresponding hash value, insert the keys into a linear probing hash table and a quadratic probing hash table. Both tables are of size 7. For the quadratic probing, use this hash function: h(x, i) = h(x) + i².

| key | A | D | L | M | N | S | X |
|---|---|---|---|---|---|---|---|
| hash | 1 | 5 | 6 | 0 | 1 | 6 | 4 |

Insert the keys into a cuckoo hash table with 2 tables of size 4 each. Assume that the hash function is used as the h₁(x). h₂(x) = h₁(x)². The hash index will need to be in the range of [0, 3].

<details>
<summary>Solution</summary>

Insert in the order A, D, L, M, N, S, X.

**Linear probing** (m = 7): A→1, D→5, L→6, M→0; N: 1 taken → 2; S: 6, 0, 1, 2 taken → 3; X→4.

**Quadratic probing** (m = 7): A→1, D→5, L→6, M→0; N: 1 taken, (1 + 1) % 7 = 2; S: 6 taken, (6 + 1) % 7 = 0 taken, (6 + 4) % 7 = 3; X→4.

| slot | 0 | 1 | 2 | 3 | 4 | 5 | 6 |
|---|---|---|---|---|---|---|---|
| linear | M | A | N | S | X | D | L |
| quadratic | M | A | N | S | X | D | L |

Both end the same here, but S got to slot 3 differently: 5 probes (6, 0, 1, 2, 3) vs 3 probes (6, 0, 3).

**Cuckoo** (h₁ = hash % 4, h₂ = hash² % 4): A 1/1, D 1/1, L 2/0, M 0/0, N 1/1, S 2/0, X 0/0.

A → T₁[1]; D kicks A to T₂[1]; L → T₁[2]; M → T₁[0]. Then **N fails**: A, D and N all have nests T₁[1] and T₂[1] — three keys, two slots — so the evictions cycle (D is evicted a third time) and the table must **rehash** with new functions or a bigger table. S and X would fail too: L, M, S, X all live in T₁[0], T₁[2], T₂[0] — four keys, three slots. These hash functions can't hold the keys at any table state.

```viz cuckoo-hash
{"title": "Cuckoo, 2 tables of 4", "m": 4, "hashes": "A:1/1, D:1/1, L:2/0, M:0/0, N:1/1, S:2/0, X:0/0", "ops": "insert(A); insert(D); insert(L); insert(M); insert(N); insert(S); insert(X)"}
```

</details>

## 8. Complete Implementation

Three class templates cover sections 4–6: `SeparateChaining` (slide 24's class with `remove`, a destructor and `m = 7` for the practice problem), and Lab 7's `LinearProbing` with its quadratic twin `QuadraticProbing` (identical except for the probe step). `main` replays the three practice problems. `X` marks a tombstone and `.` an empty slot.

```cpp
#include <functional>
#include <iostream>
#include <optional>
#include <vector>

// ---------------------------------------------------------------------------
// Separate chaining: slide 24's class. Additions (not on the slide) are marked.
// ---------------------------------------------------------------------------
template <typename Key, typename Value>
class SeparateChaining {
private:
  struct Node {
    Key key;
    Value val;
    Node* next;
  };
  static const int m = 7; // hash table size (slide: 128; 7 for Activity 1)
  Node* dict[m] = {};     // array of linked lists (added "= {}": every head starts as nullptr)

  // Added: the slide doesn't show hashFunction; it is hash code % m.
  int hashFunction(const Key& key) const {
    return std::hash<Key>{}(key) % m;
  }
public:
  SeparateChaining() = default;                                 // added
  SeparateChaining(const SeparateChaining&) = delete;            // added: the table owns its nodes
  SeparateChaining& operator=(const SeparateChaining&) = delete;
  ~SeparateChaining() {                                          // added: free every chain
    for (int i = 0; i < m; i++) {
      while (dict[i] != nullptr) {
        Node* x = dict[i];
        dict[i] = x->next;
        delete x;
      }
    }
  }

  Value get(const Key& key) const {
    int i = hashFunction(key); // compute hash value
    for (Node* x = dict[i]; x != nullptr; x = x->next) {
      if (x->key == key) return x->val; // return when found
    }
    return Value();
  }
  void put(const Key& key, const Value& val) {
    int i = hashFunction(key);
    for (Node* x = dict[i]; x != nullptr; x = x->next) {
      if (x->key == key) { x->val = val; return; }
    }
    dict[i] = new Node{key, val, dict[i]}; // insert at head
  }

  // Added: unlink the node from chain i, remembering the node before it.
  void remove(const Key& key) {
    int i = hashFunction(key);
    Node* prev = nullptr;
    Node* x = dict[i];
    while (x != nullptr && x->key != key) {
      prev = x;
      x = x->next;
    }
    if (x == nullptr) return;                // not found
    if (prev == nullptr) dict[i] = x->next;  // x is the head
    else prev->next = x->next;
    delete x;
  }

  void print() const {                                          // added: for main
    for (int i = 0; i < m; i++) {
      std::cout << i << ':';
      for (Node* x = dict[i]; x != nullptr; x = x->next)
        std::cout << " (" << x->key << ',' << x->val << ')';
      std::cout << '\n';
    }
  }
};

// ---------------------------------------------------------------------------
// Linear probing with tombstones: Lab 7's LinearProbing (std::vector in place
// of the lab's ArrayList: table_[i] for table_.get(i)).
// ---------------------------------------------------------------------------
template <typename Key, typename Value>
class LinearProbing {
public:
  LinearProbing(size_t initialCapacity = 101)
      : table_(initialCapacity), count_(0), capacity_(initialCapacity) {}

  void insert(const Key& key, const Value& value) {
    size_t index = hash(key);
    size_t firstFree = capacity_;                     // capacity_ = none found yet
    for (size_t i = 0; i < capacity_; ++i) {
      auto& slot = table_[index];
      if (slot.status == SlotStatus::OCCUPIED) {
        if (slot.key == key) {                        // already there: update
          slot.value = value;
          return;
        }
      } else {
        if (firstFree == capacity_) firstFree = index;  // first EMPTY or DELETED slot
        if (slot.status == SlotStatus::EMPTY) break;    // the key can't be further on
      }
      index = (index + 1) % capacity_;
    }

    if (count_ + 1 > capacity_ * LOAD_FACTOR || firstFree == capacity_) {
      rehash();
      insert(key, value);
      return;
    }

    auto& slot = table_[firstFree];
    slot.key = key;
    slot.value = value;
    slot.status = SlotStatus::OCCUPIED;
    ++count_;
  }

  bool remove(const Key& key) {
    size_t index = hash(key);
    for (size_t i = 0; i < capacity_; ++i) {
      auto& slot = table_[index];
      if (slot.status == SlotStatus::EMPTY) return false;   // blank spot: not here
      if (slot.status == SlotStatus::OCCUPIED && slot.key == key) {
        slot.status = SlotStatus::DELETED;                  // tombstone, not EMPTY
        --count_;
        return true;
      }
      index = (index + 1) % capacity_;                      // tombstone or other key
    }
    return false;
  }

  Value* find(const Key& key) {
    size_t index = hash(key);
    for (size_t i = 0; i < capacity_; ++i) {
      auto& slot = table_[index];
      if (slot.status == SlotStatus::EMPTY) return nullptr;
      if (slot.status == SlotStatus::OCCUPIED && slot.key == key) return &*slot.value;
      index = (index + 1) % capacity_;
    }
    return nullptr;
  }

  Value& operator[](const Key& key) {
    Value* ptr = find(key);
    if (ptr == nullptr) {
      insert(key, Value());
      ptr = find(key);
    }
    return *ptr;
  }

  size_t size() const { return count_; }
  size_t capacity() const { return capacity_; }

  void print() const {
    for (const auto& slot : table_) {
      if (slot.status == SlotStatus::OCCUPIED) std::cout << *slot.key;
      else std::cout << (slot.status == SlotStatus::DELETED ? "X" : ".");
      std::cout << ' ';
    }
    std::cout << '\n';
  }

private:
  enum class SlotStatus { EMPTY, OCCUPIED, DELETED };

  struct Slot {
    std::optional<Key> key;
    std::optional<Value> value;
    SlotStatus status = SlotStatus::EMPTY;
  };

  std::vector<Slot> table_;
  size_t count_;
  size_t capacity_;
  static constexpr double LOAD_FACTOR = 0.7;   // Lab 7's threshold (lecture's rule of thumb: ½)

  size_t hash(const Key& key) const {
    return std::hash<Key>{}(key) % capacity_;
  }

  // Double the capacity and reinsert every OCCUPIED slot (tombstones are dropped).
  void rehash() {
    std::vector<Slot> oldTable = std::move(table_);
    size_t oldCapacity = capacity_;

    capacity_ *= 2;
    table_ = std::vector<Slot>(capacity_);
    count_ = 0;

    for (size_t i = 0; i < oldCapacity; ++i) {
      auto& slot = oldTable[i];
      if (slot.status == SlotStatus::OCCUPIED) insert(*slot.key, *slot.value);
    }
  }
};

// ---------------------------------------------------------------------------
// Quadratic probing: LinearProbing with one change, the i-th slot tried is
// (home + i*i) % capacity_ instead of the next slot.
// ---------------------------------------------------------------------------
template <typename Key, typename Value>
class QuadraticProbing {
public:
  QuadraticProbing(size_t initialCapacity = 101)
      : table_(initialCapacity), count_(0), capacity_(initialCapacity) {}

  void insert(const Key& key, const Value& value) {
    size_t home = hash(key);
    size_t firstFree = capacity_;
    for (size_t i = 0; i < capacity_; ++i) {
      size_t index = (home + i * i) % capacity_;    // the only change
      auto& slot = table_[index];
      if (slot.status == SlotStatus::OCCUPIED) {
        if (slot.key == key) {
          slot.value = value;
          return;
        }
      } else {
        if (firstFree == capacity_) firstFree = index;
        if (slot.status == SlotStatus::EMPTY) break;
      }
    }

    if (count_ + 1 > capacity_ * LOAD_FACTOR || firstFree == capacity_) {
      rehash();
      insert(key, value);
      return;
    }

    auto& slot = table_[firstFree];
    slot.key = key;
    slot.value = value;
    slot.status = SlotStatus::OCCUPIED;
    ++count_;
  }

  bool remove(const Key& key) {
    size_t home = hash(key);
    for (size_t i = 0; i < capacity_; ++i) {
      auto& slot = table_[(home + i * i) % capacity_];
      if (slot.status == SlotStatus::EMPTY) return false;
      if (slot.status == SlotStatus::OCCUPIED && slot.key == key) {
        slot.status = SlotStatus::DELETED;
        --count_;
        return true;
      }
    }
    return false;
  }

  Value* find(const Key& key) {
    size_t home = hash(key);
    for (size_t i = 0; i < capacity_; ++i) {
      auto& slot = table_[(home + i * i) % capacity_];
      if (slot.status == SlotStatus::EMPTY) return nullptr;
      if (slot.status == SlotStatus::OCCUPIED && slot.key == key) return &*slot.value;
    }
    return nullptr;
  }

  size_t size() const { return count_; }
  size_t capacity() const { return capacity_; }

  void print() const {
    for (const auto& slot : table_) {
      if (slot.status == SlotStatus::OCCUPIED) std::cout << *slot.key;
      else std::cout << (slot.status == SlotStatus::DELETED ? "X" : ".");
      std::cout << ' ';
    }
    std::cout << '\n';
  }

private:
  enum class SlotStatus { EMPTY, OCCUPIED, DELETED };

  struct Slot {
    std::optional<Key> key;
    std::optional<Value> value;
    SlotStatus status = SlotStatus::EMPTY;
  };

  std::vector<Slot> table_;
  size_t count_;
  size_t capacity_;
  static constexpr double LOAD_FACTOR = 0.7;

  size_t hash(const Key& key) const {
    return std::hash<Key>{}(key) % capacity_;
  }

  void rehash() {
    std::vector<Slot> oldTable = std::move(table_);
    size_t oldCapacity = capacity_;

    capacity_ *= 2;
    table_ = std::vector<Slot>(capacity_);
    count_ = 0;

    for (size_t i = 0; i < oldCapacity; ++i) {
      auto& slot = oldTable[i];
      if (slot.status == SlotStatus::OCCUPIED) insert(*slot.key, *slot.value);
    }
  }
};

int main() {
  // Separate chaining, m = 7 (Activity 1)
  SeparateChaining<int, int> chain;
  int pairs[][2] = {{47, 0}, {3, 1}, {28, 2}, {14, 3}, {9, 4}, {47, 5}};
  for (auto& p : pairs) chain.put(p[0], p[1]);
  chain.print();
  std::cout << "get(28) = " << chain.get(28) << ", get(47) = " << chain.get(47) << '\n';
  chain.remove(14);
  std::cout << "after remove(14):\n";
  chain.print();

  // Linear probing, m = 13 (Activity 2)
  std::cout << "\nlinear probing\n";
  LinearProbing<int, int> lp(13);
  for (int k : {18, 3, 16, 22, 21, 8}) lp.insert(k, 0);
  lp.print();
  lp.remove(16);
  lp.remove(21);
  lp.print();
  std::cout << "find(8): " << (lp.find(8) != nullptr ? "found" : "missing") << '\n';
  lp.insert(20, 0);
  lp.insert(7, 0);
  lp.print();

  // Quadratic probing, m = 13 (Activity 3)
  std::cout << "\nquadratic probing\n";
  QuadraticProbing<int, int> qp(13);
  int qpairs[][2] = {{17, 0}, {33, 1}, {18, 2}, {20, 3}, {44, 4}, {11, 5}, {19, 6}, {7, 7}};
  for (auto& p : qpairs) qp.insert(p[0], p[1]);
  qp.print();
  qp.remove(44);
  std::cout << "find(19): value " << *qp.find(19) << '\n';
  qp.insert(5, 8);
  qp.print();

  // Quadratic probing may never reach some free slots: i*i % 13 takes only 7 values.
  QuadraticProbing<int, int> few(13);
  for (int k = 0; k < 7 * 13; k += 13) few.insert(k, 0);   // 7 keys, all home slot 0
  std::cout << "\n7 keys with home slot 0: capacity " << few.capacity() << ", ";
  few.insert(7 * 13, 0);                                    // the 8th finds no free slot
  std::cout << "after the 8th: capacity " << few.capacity()
            << " (rehash at load factor " << 7.0 / 13 << ")\n";
}
```

Output (compiled with `g++ -std=c++17 -Wall -Wextra -fsanitize=address,undefined`):

```text
0: (14,3) (28,2)
1:
2: (9,4)
3: (3,1)
4:
5: (47,5)
6:
get(28) = 2, get(47) = 5
after remove(14):
0: (28,2)
1:
2: (9,4)
3: (3,1)
4:
5: (47,5)
6:

linear probing
. . . 3 16 18 . . 21 22 8 . . 
. . . 3 X 18 . . X 22 8 . . 
find(8): found
. . . 3 X 18 . 20 7 22 8 . . 

quadratic probing
. . . 7 17 18 44 33 20 . 19 11 . 
find(19): value 6
. . . 7 17 18 5 33 20 . 19 11 . 

7 keys with home slot 0: capacity 13, after the 8th: capacity 26 (rehash at load factor 0.538462)
```

`CuckooHash` follows the lecture's version (two tables T₁ and T₂, the "evicted 3 times" cycle rule) in Lab 7's style (`Slot`, `insert` / `find` / `remove` / `rehash`), with integer keys and the example's h₁(k) = k % m and h₂(k) = (k / m) % m. Its rehash grows the tables to 2m + 1, which also changes both hash functions, since they depend on m. `main` replays the cuckoo example from [7.3](#73-cycles-and-rehashing).

```cpp
#include <iostream>
#include <optional>
#include <string>
#include <unordered_map>
#include <utility>
#include <vector>

// Two tables as in the lecture (T1 with h1, T2 with h2), written like Lab 7's
// CuckooHash (Slot / insert / find / remove / rehash). Integer keys, with the
// example's h1(k) = k % m and h2(k) = (k / m) % m.
template <typename Key, typename Value>
class CuckooHash {
public:
  CuckooHash(size_t initialCapacity = 11)
      : table1_(initialCapacity), table2_(initialCapacity), count_(0), capacity_(initialCapacity) {}

  void insert(const Key& key, const Value& value) {
    if (Value* ptr = find(key)) {                // check both nests first
      *ptr = value;
      return;
    }
    Key currentKey = key;
    Value currentValue = value;
    std::unordered_map<Key, int> evicted;        // times each key was kicked out
    for (int t = 1; ; t = 3 - t) {               // T1, T2, T1, ...
      Slot& slot = (t == 1) ? table1_[hash1(currentKey)] : table2_[hash2(currentKey)];
      if (!slot.occupied) {
        slot.key = currentKey;
        slot.value = currentValue;
        slot.occupied = true;
        ++count_;
        return;
      }
      std::swap(currentKey, *slot.key);          // kick out the occupant ...
      std::swap(currentValue, *slot.value);      // ... it goes to its nest in the other table
      if (++evicted[currentKey] == 3) {          // evicted 3 times: a cycle
        rehash();
        insert(currentKey, currentValue);
        return;
      }
    }
  }

  bool remove(const Key& key) {                  // no tombstones needed
    Slot& slot1 = table1_[hash1(key)];
    if (slot1.occupied && *slot1.key == key) {
      slot1.occupied = false;
      --count_;
      return true;
    }
    Slot& slot2 = table2_[hash2(key)];
    if (slot2.occupied && *slot2.key == key) {
      slot2.occupied = false;
      --count_;
      return true;
    }
    return false;
  }

  Value* find(const Key& key) {                  // at most 2 probes
    Slot& slot1 = table1_[hash1(key)];
    if (slot1.occupied && *slot1.key == key) return &*slot1.value;
    Slot& slot2 = table2_[hash2(key)];
    if (slot2.occupied && *slot2.key == key) return &*slot2.value;
    return nullptr;
  }

  size_t size() const { return count_; }
  size_t capacity() const { return capacity_; }

  void print() const {
    std::cout << "m = " << capacity_ << ", n = " << count_ << '\n';
    for (const auto* table : {&table1_, &table2_}) {
      std::cout << (table == &table1_ ? "T1:" : "T2:");
      for (const Slot& slot : *table)
        std::cout << ' ' << (slot.occupied ? std::to_string(*slot.key) : ".");
      std::cout << '\n';
    }
  }

private:
  struct Slot {
    std::optional<Key> key;
    std::optional<Value> value;
    bool occupied = false;
  };

  std::vector<Slot> table1_, table2_;
  size_t count_;
  size_t capacity_;

  size_t hash1(const Key& key) const { return key % capacity_; }
  size_t hash2(const Key& key) const { return (key / capacity_) % capacity_; }

  // New table size 2m + 1, which also changes both hash functions; reinsert all: O(n).
  void rehash() {
    std::vector<Slot> old1 = std::move(table1_), old2 = std::move(table2_);
    capacity_ = 2 * capacity_ + 1;
    table1_ = std::vector<Slot>(capacity_);
    table2_ = std::vector<Slot>(capacity_);
    count_ = 0;
    for (const auto* old : {&old1, &old2})
      for (const Slot& slot : *old)
        if (slot.occupied) insert(*slot.key, *slot.value);
  }
};

int main() {
  CuckooHash<int, int> h(11);
  for (int k : {12, 26, 92, 23, 28}) h.insert(k, 0);
  h.remove(26);
  h.insert(94, 0);
  h.insert(15, 0);
  std::cout << std::boolalpha << "find(92): " << (h.find(92) != nullptr) << '\n';
  h.print();
  h.insert(17, 0);                               // cycle -> rehash to m = 23
  std::cout << "after insert(17):\n";
  h.print();
}
```

Output:

```text
find(92): true
m = 11, n = 6
T1: . 23 . . 15 . 94 . . . .
T2: . 12 28 . . . . . 92 . .
after insert(17):
m = 23, n = 7
T1: 92 . 94 . . 28 . . . . . . 12 . . 15 . 17 . . . . .
T2: . 23 . . . . . . . . . . . . . . . . . . . . .
```

## 9. Quick Reference & Top 5 Things to Remember

| | Separate chaining | Linear probing | Quadratic probing | Cuckoo hashing |
|---|---|---|---|---|
| Storage | array of m linked lists | one array, keys in the slots | one array | two arrays (or one, two hash functions) |
| Collision | add to the chain (at the head) | try (h + i) % m | try (h + i²) % m | kick the occupant to its other nest |
| Search looks at | chain i | slots up to the key or an **empty** slot | same | exactly 2 slots |
| Delete | unlink the node | tombstone | tombstone | empty the slot |
| Load factor α = n/m | average chain length, may be > 1 | must be < 1; keep ≈ ½ | must be < 1 | < 1, kept low |
| Search worst case | O(n) | O(n) | O(n) | **O(1)** |
| Insert | O(1) avg | O(1) avg | O(1) avg | O(1) amortized; cycle → rehash O(n) |

**Top 5 things to remember**

1. Separate chaining: `i = hash(key) % m`, scan chain i (update if the key is there), otherwise insert a new node at the head; search only chain i.
2. Average cost is proportional to the load factor n/m; keep it constant by growing m with n (double at ½, halve at ⅛ for probing), and a resize means rehashing every key: O(n) once, amortized O(1).
3. Linear probing search stops only at the key or an empty slot, so deletion must leave a tombstone; search skips tombstones, insert may reuse them.
4. Linear probing is fast in practice (memory, locality, cache) but suffers primary clustering; probes ≈ ½(1 + 1/(1−α)) for hits and ½(1 + 1/(1−α)²) for misses, so keep α ≈ ½.
5. Quadratic probing uses (h(k) + c₁i + c₂i²) % m with c₂ ≠ 0 (c₂ = 0 is linear); cuckoo hashing keeps each key in one of exactly two nests, so search and delete are O(1) worst case, while an eviction cycle forces an O(n) rehash. No hash table supports ordered operations.
