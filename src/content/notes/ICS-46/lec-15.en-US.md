---
title: "Hash Tables"
summary: "Collision handling for hash tables: separate chaining (structure, trace, implementation, load factor), linear probing (insert, search, tombstone deletion, primary clustering, probe-count formulas and resizing), and quadratic probing."
topics:
  - hashing
---

# Information and Computer Science 46 — Lecture 15: Hash Table

## Table of Contents

- [1. Hashing Recap and Collision Handling](#1-hashing-recap-and-collision-handling)
- [2. Separate Chaining](#2-separate-chaining)
- [3. Separate Chaining Implementation](#3-separate-chaining-implementation)
- [4. Separate Chaining Analysis: Load Factor](#4-separate-chaining-analysis-load-factor)
- [5. Linear Probing: Insert and Search](#5-linear-probing-insert-and-search)
- [6. Linear Probing Deletion: Tombstones](#6-linear-probing-deletion-tombstones)
- [7. Linear Probing in Practice: Speed and Primary Clustering](#7-linear-probing-in-practice-speed-and-primary-clustering)
- [8. Linear Probing Time Analysis and Resizing](#8-linear-probing-time-analysis-and-resizing)
- [9. Quadratic Probing](#9-quadratic-probing)
- [10. Complete Implementation](#10-complete-implementation)
- [11. In-class Activities (with Solutions)](#11-in-class-activities-with-solutions)
- [12. Quick Reference & Top 5 Things to Remember](#12-quick-reference--top-5-things-to-remember)

> UCI ICS 46: Data Structure Implementation and Analysis — Prof. Tom Yeh, Fall 2026, 11/19/26
> Built from the Lecture 15 slides (whose separate-chaining part repeats the end of the 11/17 "Lecture 14" deck, including its Activity 3, so those slides are covered here), with algs4 §3.4 Hash Tables and Thornton's ICS 46 Hash Tables notes as supplements. Organized by concept, not by source.

> 📅 **Class logistics**: Quiz 5 Fri 11/20 — BST and balanced BST · HW 6 & Lab 5 due Fri 11/20 (Lab 5 now has a compilation test that shows whether your code runs) · midterms still being graded
> Course-approved AI tool: submit the consent form for access

---

## 1. Hashing Recap and Collision Handling

From [Lecture 14](lec-14.en-US.md#13-hash-functions-hash-code--compression) — think organizing laundry into drawers (slide 4):

- **Hash function**: generates an index into the hash table. Goal: **uniform hashing** (minimize collisions).
- **Step 1, hash code**: converts the input key into an integer and spreads the data out evenly.
- **Step 2, compression (modulo)**: maps the hash code to a valid bucket index, `hash_code % num_buckets`.

Even under the uniform hashing assumption, **collisions occur** (slide 5; analogy: finding your assigned seat when someone is already in it). Three approaches:

| Approach | Idea | Technique |
|---|---|---|
| 1 | Allow multiple elements inside each bucket | **Separate chaining** |
| 2 | Overflow to other buckets | **Linear probing** (and quadratic probing) |
| 3 | Kick out the existing data | **Cuckoo hashing** (covered in [Lecture 16](lec-16.en-US.md)) |

## 2. Separate Chaining

**Structure** (slides 7–8): an **array of linked lists** (or an array of arraylists). The hash value indexes the correct bucket directly, and each array element (bucket) stores the **head pointer** of a linked list. With b buckets:

1. **Hash**: map the key to an integer i between 0 and b − 1.
2. **Insert**: add the item to the i-th chain **if it's not already there** — that requires scanning the chain first to check for duplicates (if the key is there, update its value).
3. **Search**: only search the i-th chain.

Slides 9–22 trace an example with b = 5 buckets, where the value is the insertion index and new nodes go at the **front** of their chain:

| Key | S | E | A | R | C | H | E | X | A | M | P | L | E |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Hash | 2 | 0 | 0 | 4 | 4 | 4 | 0 | 2 | 0 | 4 | 3 | 3 | 0 |
| Value | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 |

The second E (value 6), second A (8) and third E (12) are **updates**, not new nodes. Final table: 0: A,8 → E,12 · 1: empty · 2: X,7 → S,0 · 3: L,11 → P,10 · 4: M,9 → H,5 → C,4 → R,3. Step through it and try your own keys, or switch to probing (← / → keys work when the demo is focused):

```viz hash-table
{"title": "Slides 9–22: separate chaining, m = 5", "m": 5, "hashes": "S:2, E:0, A:0, R:4, C:4, H:4, X:2, M:4, P:3, L:3", "ops": "put(S); put(E); put(A); put(R); put(C); put(H); put(E); put(X); put(A); put(M); put(P); put(L); put(E)", "interactive": true}
```

> 📝 **Practice**: [Activity 1](#111-activity-1-separate-chaining-slide-23) — m = 7, h(k) = k % m.

## 3. Separate Chaining Implementation

Slide 24 (`hashFunction` isn't shown; it is hash code % m):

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
  Node* dict[m]; // array of linked lists
public:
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
};
```

`put` scans the chain first (update if found), then links a new node at the head: its `next` is the old head `dict[i]`, and `dict[i]` now points at it — O(1) after the scan.

> ⚠️ **Pitfall**: One slide bug, if you compile it: `dict[m]` is never initialized, so the chains start as garbage pointers instead of `nullptr` — write `Node* dict[m] = {};`. Note the braces in `new Node{key, val, dict[i]}`: `Node` is an aggregate with no constructor, so `new Node(key, val, dict[i])` would not compile in C++17. ([§10](#10-complete-implementation) has the fix, a `remove`, and a destructor.)

Deletion is easy with chaining: find the node in chain i and unlink it, as in a linked list; nothing else moves.

## 4. Separate Chaining Analysis: Load Factor

**Worst case O(n)**: all values hash to one bucket and you search through that one chain (slide 33). The **average case depends on the strength of the hash function**. With a strong hash function that spreads n elements evenly over m buckets:

- on average there are **n / m** elements in each bucket;
- the average cost of search and insert is **n / m** — each search probes about m times fewer keys than a sequential search of one list.

**n / m is the load factor** (slide 34): it tells us how full the hash table is. To make search and insert **O(1)**, choose m proportional to n so that n / m stays a constant (resize the array as n grows). Then the average search and insert time is constant.

- load factor too high (m too small) → slow operations with long chains;
- load factor too low (m too large) → wasted memory, many empty chains.

The slides' final thoughts: **ordered operations** (min, max, the keys in sorted order, range queries) **are not supported** — use a (balanced) BST for those. Average case for insert, search and delete: O(1); worst case: O(n).

> 📘 **Beyond the lecture**: The load factor means something different in the two families. With chaining, α = n/m is the average chain length and may exceed 1 (10 keys per bucket still works, just slower). With linear or quadratic probing every key needs its own slot, so α is the fraction of the array in use and **must stay below 1**. (algs4 §3.4)

## 5. Linear Probing: Insert and Search

**Linear probing** keeps all keys in the array itself — when a bucket is taken, **overflow to the next one** (this family is called *open addressing*):

- **Insert** (slide 26): to insert x, compute h(x) and try to place x there. If it's full, keep moving through the array by 1 position, **wrapping around the end**, until a free spot is found.
- **Search** (slide 27): compute h(x) and start looking there. Move around the ring **until the element is found or a blank spot is detected** — a blank spot proves x isn't in the table, because insert would have put it there.
- Use the load factor n/m to prevent the table from filling to capacity.

Slides 26–27 draw the table as a ring of m = 16 slots holding z (2), x (7), w (8), r (9) and y (14). **Search for a with h(a) = 8** (slide 27, before b is inserted): 8 (w), 9 (r), 10 is blank → a is not in the table. **Insert b with h(b) = 7** (slide 26): slots 7, 8, 9 are full, so b goes to slot 10. The demo assumes h(w) = 7 and h(r) = 8 (the slides only show where they ended up), which is consistent with that picture:

```viz hash-table
{"title": "Slides 26–29: linear probing on a ring of 16", "mode": "linear", "m": 16, "hashes": "z:2, x:7, w:7, r:8, y:14, b:7, a:8", "ops": "put(z); put(x); put(w); put(r); put(y); get(a); put(b); remove(w); get(r)", "interactive": true}
```

> 📘 **Beyond the lecture**: Thornton's ICS 46 notes probe **backward** (i − 1, i − 2, …). Either direction works as long as insert, search and delete use the same probe sequence; Yeh's slides and algs4 move forward, (h + i) % m.

## 6. Linear Probing Deletion: Tombstones

Deletion is trickier than with chaining (slide 28). Simply searching for the element and emptying its slot causes a problem: **delete w, then search for r**. r was placed in slot 9 because slot 8 was taken by w; if slot 8 is now blank, the search for r (starting at 8) stops right there and wrongly reports r missing.

The fix (slide 29): **tombstones** — distinguish *deleted* from *empty*.

- When removing an element, mark that cell as empty **but previously occupied** (a tombstone).
- When searching, **don't stop at a tombstone** — keep going.
- Insert can **replace a tombstone** (reuse the slot).

In the demo above, the last two operations remove w (slot 8 becomes †) and then find r by probing past the tombstone.

> ⚠️ **Pitfall**: A tombstone is not empty for *search* but is free for *insert*. If you stop searching at a tombstone you lose keys; if you never reuse tombstones the table fills up with them (rehashing into a fresh array clears them).

> 📝 **Practice**: [Activity 2](#112-activity-2-linear-probing-slide-30) — m = 13, inserts, deletes and a search.

## 7. Linear Probing in Practice: Speed and Primary Clustering

Linear probing is **one of the fastest general-purpose hashing strategies** (slide 31):

- **low memory overhead**: just an array and a hash function (no nodes, no `next` pointers);
- **excellent locality**: a search looks at adjacent locations;
- **great cache performance**: the combination of the two.

Its weakness is **primary clustering** (slide 32). A **cluster** is a contiguous block of occupied slots. New keys are likely to hash into the **middle of big clusters** (a big cluster is a big target), and each such key is placed at the cluster's end, making it bigger — so the number of collisions grows as a function of the existing collisions.

## 8. Linear Probing Time Analysis and Resizing

Under the uniform hashing assumption, with load factor **α = n/m** (n = input size, m = table size), the average number of probes is (slide 35, Knuth 1963):

- search hits: ½ (1 + 1 / (1 − α))
- search misses and insertions: ½ (1 + 1 / (1 − α)²)

These only make sense for α < 1. Slide 35 asks what happens at α = ½ and close to 1:

| α | Search hit | Search miss / insert |
|---|---|---|
| 1/2 | 1.5 probes | 2.5 probes |
| 0.9 | 5.5 probes | 50.5 probes |

Near a full table the misses explode. **Typical choice: n/m = ½** — constant work per operation on average. Keep it there by **doubling** the table when n/m ≥ ½ and **halving** it when n/m ≤ ⅛.

Slide 35's question, *what is the cost of changing the hash table size?* Every key's slot depends on m (`hash % m`), so a resize must **rehash every key** into the new array — O(n) for that one operation. Because the size doubles or halves (like ArrayList), the cost spreads over the operations that led to it: **amortized O(1)** per operation.

> 📘 **Beyond the lecture**: You can't copy the old array into the bigger one slot by slot — keys would sit at their old `% m` positions and searches with the new m would miss them. Rehashing also throws away all tombstones. (Thornton, Hash Tables)

## 9. Quadratic Probing

Modify the probe sequence (slide 36) so that

**h(k, i) = (h(k) + c₁·i + c₂·i²) % m, with c₂ ≠ 0**, where i is the number of collisions so far for this key (i = 0 is the first try).

When c₂ = 0, quadratic probing reduces to linear probing. The jumps grow (1, 4, 9, … past the home slot with c₁ = 0, c₂ = 1), so keys that collide don't all pile onto the same contiguous cluster. Search and delete use the **same probe sequence** and **tombstones**, exactly as in linear probing.

> ⚠️ **Pitfall**: The probe sequence does not necessarily visit every slot. With h(k, i) = (h(k) + i²) % 13 the offsets i² % 13 take only 7 distinct values (0, 1, 3, 4, 9, 10, 12), so an insert can fail while the table still has empty slots — another reason to keep the load factor low.

> 📝 **Practice**: [Activity 3](#113-activity-3-quadratic-probing-slide-37) — m = 13, h(k, i) = (h(k) + i²) % m.

> ➡️ **Continued in [Lecture 16](lec-16.en-US.md)**: the summary table of dictionary operations (BST, 2-3 tree, separate chaining, open addressing), then cuckoo hashing.

## 10. Complete Implementation

`SeparateChaining` is slide 24's class plus the `dict` initializer, `hashFunction`, a `remove`, a destructor, and m = 7 to match Activity 1 (additions are marked). The slides give no probing code, so `LinearProbing` is Lab 7's class (`std::vector` in place of the lab's `ArrayList`, so it compiles on its own), and `QuadraticProbing` is the same class with the probe step changed to `(home + i * i) % capacity_`. `main` replays Activities 1–3.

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

Output (`X` = tombstone, `.` = empty):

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

## 11. In-class Activities (with Solutions)

Try each one before opening the solution.

### 11.1 Activity 1: Separate Chaining (slide 23)

Perform hash table operations using separate chaining based on the following rules and inputs. Show states after task A and after task C.

**System parameters**: implementation strategy separate chaining; hash table size **m = 7**; hash function for integer keys k: **h(k) = k % m**.

**Task A — insert key-value pairs**: insert the following pairs in order and show the resulting dictionary: (47, 0), (3, 1), (28, 2), (14, 3), (9, 4), (47, 5).

**Task B — search operations**: how many compares are required to search for keys 28 and 47?

**Task C — delete operation**: delete key 14.

(The 11/17 deck had the same problem as "Activity 3: Separate Chaining", asking to search for 28 and 47.)

> Hint: new nodes go at the head of the chain, and 47 appears twice.

<details>
<summary>Solution</summary>

Hashes: 47 % 7 = 5, 3 % 7 = 3, 28 % 7 = 0, 14 % 7 = 0, 9 % 7 = 2.

**After task A** — the second (47, 5) finds 47 in chain 5 and **updates** its value; 14 goes in front of 28:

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
{"title": "Activity 1 check", "m": 7, "ops": "put(47, 0); put(3, 1); put(28, 2); put(14, 3); put(9, 4); put(47, 5); get(28); get(47); remove(14)"}
```

</details>

Back to [§2](#2-separate-chaining).

### 11.2 Activity 2: Linear Probing (slide 30)

m = 13, h(x) = x mod 13. Insert keys 18, 3, 16, 22, 21, 8; delete 16, delete 21; search for 8; insert 20, 7. (Fill in a 13-slot table, indices 0–12.)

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

Insert 20 → slot 7 (empty). Insert 7 → slot 7 holds 20; slot 8 is a tombstone, so **7 reuses slot 8**. (A careful insert first checks that 7 isn't further along — 9, 10, then the empty 11 — before using the tombstone; the result is the same.)

```viz hash-table
{"title": "Activity 2 check", "mode": "linear", "m": 13, "ops": "put(18); put(3); put(16); put(22); put(21); put(8); remove(16); remove(21); get(8); put(20); put(7)"}
```

</details>

Back to [§6](#6-linear-probing-deletion-tombstones).

### 11.3 Activity 3: Quadratic Probing (slide 37)

h(k) = k % m and h(k, i) = (h(k) + i²) % m. Assume m = 13, and key-value pairs to insert: (17,0), (33,1), (18,2), (20,3), (44,4), (11,5), (19,6), (7,7). (The slide's table already shows 17 in slot 4.)

After the initial insertions: delete 44; search for 19; insert 5.

Note, the (17,0) value refers to (key, value); i is a variable counting the number of collisions.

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
{"title": "Activity 3 check", "mode": "quadratic", "m": 13, "ops": "put(17, 0); put(33, 1); put(18, 2); put(20, 3); put(44, 4); put(11, 5); put(19, 6); put(7, 7); remove(44); get(19); put(5)"}
```

</details>

Back to [§9](#9-quadratic-probing).

## 12. Quick Reference & Top 5 Things to Remember

| | Separate chaining | Linear probing | Quadratic probing |
|---|---|---|---|
| Storage | array of m linked lists | one array, keys in the slots | one array |
| Collision | add to the chain (at the head) | try (h + i) % m | try (h + i²) % m |
| Search stops at | end of chain i | the key or an **empty** slot | the key or an empty slot |
| Delete | unlink the node | tombstone | tombstone |
| Load factor α = n/m | average chain length, may be > 1 | must be < 1; keep ≈ ½ | must be < 1 |
| Average / worst | O(1) / O(n) | O(1) / O(n) | O(1) / O(n) |

**Top 5 things to remember**

1. Separate chaining: `i = hash(key) % m`, scan chain i (update if the key is there), otherwise insert a new node at the head; search only chain i.
2. Average cost is proportional to the load factor n/m; keep it constant by growing m with n (double at ½, halve at ⅛ for probing), and a resize means rehashing every key — O(n) once, amortized O(1).
3. Linear probing search stops only at the key or an empty slot, so deletion must leave a tombstone; search skips tombstones, insert may reuse them.
4. Linear probing is fast in practice (memory, locality, cache) but suffers primary clustering; probes ≈ ½(1 + 1/(1−α)) for hits and ½(1 + 1/(1−α)²) for misses, so keep α ≈ ½.
5. Quadratic probing uses (h(k) + c₁i + c₂i²) % m with c₂ ≠ 0 (c₂ = 0 is linear); hash tables give O(1) average but O(n) worst case and no ordered operations.
