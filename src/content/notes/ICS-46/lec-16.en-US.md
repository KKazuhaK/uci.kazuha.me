---
title: "Cuckoo Hashing & Graphs"
summary: "Dictionary cost summary, cuckoo hashing (two tables, kick-outs, cycles and rehashing, the one-table variation), hashing composite keys with 31x + y, then undirected graphs: terminology, vertex numbering, the Graph API, density, adjacency matrix vs adjacency lists."
topics:
  - { id: hashing, sections: "1-8, 16.1, 17.1" }
  - { id: graphs, sections: "9-15, 16.2, 17.2" }
---

# Information and Computer Science 46 — Lecture 16: Cuckoo Hashing & Graphs

## Table of Contents

- [1. Dictionary Operations: Where We Stand](#1-dictionary-operations-where-we-stand)
- [2. Cuckoo Hashing: Two Tables, Two Nests](#2-cuckoo-hashing-two-tables-two-nests)
- [3. Search and Delete in Two Probes](#3-search-and-delete-in-two-probes)
- [4. Insert: Kick Out and Bounce](#4-insert-kick-out-and-bounce)
- [5. Cycles and Rehashing](#5-cycles-and-rehashing)
- [6. The One-Table Variation](#6-the-one-table-variation)
- [7. Cuckoo Hashing Cost Summary](#7-cuckoo-hashing-cost-summary)
- [8. Hash Functions for Composite Keys](#8-hash-functions-for-composite-keys)
- [9. Graphs: Vertices and Edges](#9-graphs-vertices-and-edges)
- [10. Graph Terminology and Classic Problems](#10-graph-terminology-and-classic-problems)
- [11. Vertices as Integers 0 … V−1](#11-vertices-as-integers-0--v1)
- [12. The Graph API](#12-the-graph-api)
- [13. Graph Density](#13-graph-density)
- [14. Adjacency Matrix](#14-adjacency-matrix)
- [15. Adjacency Lists](#15-adjacency-lists)
- [16. Complete Implementation](#16-complete-implementation)
- [17. In-class Activities (with Solutions)](#17-in-class-activities-with-solutions)
- [18. Quick Reference & Top 5 Things to Remember](#18-quick-reference--top-5-things-to-remember)

> UCI ICS 46: Data Structure Implementation and Analysis — Prof. Tom Yeh, Fall 2026, 11/24/26
> Built from the Lecture 16 slides (its depth-first search part, slides 37–46 with "Activity 4", is repeated in the Lecture 17 deck and covered there; its Activity 3 on performance comes back in Lecture 17 with the answers, so it is solved there), with algs4 §3.4 Hash Tables, algs4 §4.1 Undirected Graphs and Thornton's ICS 46 Hash Tables and Graphs notes as supplements. Organized by concept, not by source.

> 📅 **Class logistics**: Midterm grades released (max 109, avg 78); regrade requests open for 7 days, explain them to the TAs in office hours
> HW 7 & Lab 6 due moved to 11/30 (Thanksgiving)
> ICS 46 course evaluation via UCI email, closes 12/4/26 — submitting it earns 0.5% extra credit

---

## 1. Dictionary Operations: Where We Stand

Slide 4 (repeated with a new row on slide 21) sums up every symbol table so far:

| Structure | Search (worst) | Insert (worst) | Delete (worst) | Search (avg) | Insert (avg) | Delete (avg) |
|---|---|---|---|---|---|---|
| BST | n | n | n | log n | log n | log n |
| 2-3 search tree (red-black BST) | log n | log n | log n | log n | log n | log n |
| Separate chaining | n | n | n | 1 | 1 | 1 |
| Open addressing (linear / quadratic probing) | n | n | n | 1 | 1 | 1 |
| **Cuckoo hashing** | **1** | **N** | **1** | 1 | 1 | 1 |

Hash tables win on average, but every hashing scheme so far has an **O(n) worst case** (all keys in one chain or one cluster). Cuckoo hashing attacks the worst-case column for search and delete.

## 2. Cuckoo Hashing: Two Tables, Two Nests

The third way to resolve a collision (from [Lecture 15](lec-15.en-US.md#1-hashing-recap-and-collision-handling)): besides holding several elements per bucket (chaining) and overflowing to other buckets (probing), **kick out the existing entry** (slide 5). Goal: **O(1) worst-case** search.

Key structure and rules (slide 6):

1. **Dual table setup**: two hash tables T₁ and T₂, each with m slots.
2. **Dual hash functions**: two independent functions h₁ and h₂.
3. **Strict placement rule**: every element x is always stored at either **h₁(x) in T₁** or **h₂(x) in T₂** — nowhere else.

Those two slots are x's two possible "nests". The name comes from the cuckoo bird, which lays its egg in another bird's nest and pushes the owner's egg out.

## 3. Search and Delete in Two Probes

Slides 7–8 ask for the worst case of **search** and **delete**. Because of the placement rule, x can only be in T₁[h₁(x)] or T₂[h₂(x)]: look at those two slots and you are done.

- **Search**: check T₁[h₁(x)], then T₂[h₂(x)] — **at most two probes, O(1) worst case**. If x is in neither, it is not in the table.
- **Delete**: find x in one of the two slots and empty it — **O(1) worst case**. No tombstones are needed: unlike linear probing, no search ever walks *past* a slot.

Slide 7's picture searches for 46: the two highlighted cells are T₁ row 1 (holding 32) and T₂ row 5 (empty) — neither holds 46, so 46 is not in the table after two probes.

## 4. Insert: Kick Out and Bounce

To insert x (slides 9–14):

1. **Check both hash locations** first; if x already exists, stop.
2. If T₁[h₁(x)] is **empty**, place x there (slides 9–10: 28 goes into an empty slot of T₁).
3. **Otherwise**, place x there anyway and **evict the existing element y**; insert y into T₂ using h₂(y) (slides 11–13: 62 lands on 93's slot in T₁, and 93 moves to T₂).
4. If that slot in T₂ is occupied too, evict its occupant back to T₁ with h₁, and so on — **repeat, bouncing between the tables, until all elements are inserted** (slide 14).

Activity 1 (slide 19) uses two tables of size 11 with h₁(k) = k mod 11 and h₂(k) = ⌊k / 11⌋ mod 11 (the slide names them h₀, h₁). Inserting 12, 26, 92, 23, 28: 92 kicks 26 into T₂[2], and 23 kicks 12 into T₂[1]. Step through it, flip the layout to one table, or try your own keys (← / → keys work when the demo is focused):

```viz cuckoo-hash
{"title": "Slide 19 (Activity 1's keys): inserts with kick-outs", "m": 11, "hashes": "12:1/1, 26:4/2, 92:4/8, 23:1/2, 28:6/2, 94:6/8, 15:4/1, 17:6/1", "ops": "insert(12); insert(26); insert(92); insert(23); insert(28)", "interactive": true}
```

Each kick-out moves one key to its *other* nest, so it never breaks the placement rule. **Insert is O(1) amortized** with high probability when the load factor is low (slide 18) — but a single insert can trigger a long chain of evictions.

> 📝 **Practice**: [Activity 1](#171-activity-1-cuckoo-hash-slide-19) — the full sequence of inserts, a delete, a search, and the insert that breaks the table.

## 5. Cycles and Rehashing

Insertions can **run into an infinite loop** (slide 15): 37 kicks 28 out of T₁, 28 kicks 26 out of T₂, and the evictions go round and round between the same slots. If an infinite loop occurs, **rehash**: choose new hash functions h₁ and h₂ and insert all elements back.

When to rehash (slide 16): when an **unresolvable eviction cycle** is detected, or a **long chain of evictions** occurs. A rehash costs **O(n)**. How to detect a cycle:

| Method | Idea |
|---|---|
| (1) Eviction count threshold | Set a maximum number of evictions per insert, e.g. O(log n); stop past it. |
| (2) Track evictions | If any element is evicted **3 times**, a cycle exists (1× and 2× are still safe). Needs an eviction history. |
| (3) Graph algorithm | Model the table as a graph (slots = vertices, each key = an edge between its two nests): **one cycle is manageable, two connected cycles will fail**. ("Revisit after going over graphs.") |

Activity 1's last insert, 17, shows a real cycle. Seven keys (12, 23, 92, 15, 28, 94, 17) all have both nests among only **six** slots (T₁[1], T₁[4], T₁[6], T₂[1], T₂[2], T₂[8]), so no arrangement exists; the evictions cycle until 94 is evicted a third time:

```viz cuckoo-hash
{"title": "Slide 19: insert(17) cycles → rehash", "m": 11, "hashes": "12:1/1, 26:4/2, 92:4/8, 23:1/2, 28:6/2, 94:6/8, 15:4/1, 17:6/1", "ops": "insert(12); insert(26); insert(92); insert(23); insert(28); delete(26); insert(94); insert(15); search(92); insert(17)", "start": 23}
```

> 📘 **Beyond the lecture**: The slides' third method has a clean form: think of each slot as a vertex and each key as an edge joining its two nests. A connected piece of that graph can hold its keys only if it has no more edges than vertices — at most one cycle. Activity 1's seven keys on six slots are exactly the "two cycles" case. (algs4 §3.4's web exercises also note that cuckoo hashing gives constant worst-case search and rehashes when a relocation cycle appears.)

Slide 17 links an interactive visualization: https://www.lkozma.net/cuckoo_hashing_visualization/

## 6. The One-Table Variation

Slide 20: use **one table with two hash functions** instead of two tables. Each key may sit at h₁(x) or h₂(x) of the same table; an evicted key moves to whichever of its two positions it is *not* in (the slide draws 5 arriving at h₁(5), which holds 93, so 93 moves to h₂(93)). Search and delete still check two slots. Lab 7's `CuckooHash` is allowed to use either layout. Flip the demo in [§4](#4-insert-kick-out-and-bounce) to "One table" to see it.

## 7. Cuckoo Hashing Cost Summary

Slide 18:

| Operation | Cost | Why |
|---|---|---|
| Lookup | **O(1) worst case** | always checks at most two locations |
| Delete | **O(1) worst case** | direct removal from a known slot |
| Insert | **O(1) amortized** | with high probability under a low load factor |
| Rehash | **O(n) worst case** | when an eviction cycle is detected |

That is the new row in slide 21's table: worst case search 1, insert N, delete 1; average 1, 1, 1.

> ⚠️ **Pitfall**: "O(1) worst case" is for search and delete only. Insert's worst case is O(n) (a rehash), and a cuckoo table must keep a low load factor — even a half-empty table can fail an insert when a few keys share their nests.

### 7.1 Practice

#### Homework 8, problem 1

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

#### Homework 8, problem 2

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
{"title": "HW 8 problem 2: cuckoo, 2 tables of 4", "m": 4, "hashes": "A:1/1, D:1/1, L:2/0, M:0/0, N:1/1, S:2/0, X:0/0", "ops": "insert(A); insert(D); insert(L); insert(M); insert(N); insert(S); insert(X)"}
```

</details>

## 8. Hash Functions for Composite Keys

Slide 22, general C++ approach:

- Use **`std::hash<T>`** to hash each member field; it is **pre-implemented out of the box for primitive types** (and `std::string`).
- For **keys with multiple components**, combine the individual field hash codes into a single result.
- **The 31x + y rule**: multiplying the accumulated hash by a prime (like 31) before adding the next field spreads values evenly across the hash space and minimizes collisions.

The slide's composite `Date` key — start with an accumulator `hash = 1`, then for month, day and year multiply by 31 and add `std::hash<int>{}(field)`:

```cpp
int hashCode() const{
    int hash = 1;
    hash = 31*hash + std::hash<int>{}(month);
    hash = 31*hash + std::hash<int>{}(day);
    hash = 31*hash + std::hash<int>{}(year);
    return hash;
}
```

Example (`std::hash<int>` returns the int itself in GCC): `Date{12, 3, 2026}` → 31·1 + 12 = 43 → 31·43 + 3 = 1336 → 31·1336 + 2026 = **43442**. The multiplier makes order matter, so 12/3 and 3/12 hash differently — plain addition would collide them.

> 📘 **Beyond the lecture**: Two equal keys must produce the same hash code (hash only the fields that `==` compares), and in C++ `31*hash` on a signed `int` can overflow, which is undefined behavior — accumulate in `std::size_t` (unsigned arithmetic wraps around safely and never yields a negative index for `% m`). Java's `String` hash uses the same 31: it is odd, so it shares no factor with power-of-two table sizes. (algs4 §3.4 Q + A)

## 9. Graphs: Vertices and Edges

An **undirected graph** (slide 24) is **a set of vertices (V) connected pairwise by edges (E)**. It is a **more generic model than a tree**: graphs can have **cycles** (and several paths between two vertices).

The slide asks what the vertices and edges are in two examples:

| Example | Vertices | Edges |
|---|---|---|
| Metrolink map | stations | track segments between adjacent stations |
| Social media | people (accounts) | friendships |

Undirected means edges are bidirectional (slide 27: "Graphs where edges are bidirectional"); the plan is the Graph API, depth-first search and breadth-first search (algs4 §4.1).

## 10. Graph Terminology and Classic Problems

Slide 25:

- **Path**: a sequence of vertices connected by edges.
- **Cycle**: a path whose first and last vertices are the same.
- Two vertices are **connected** if there is a path between them.

The slide's "anatomy of a graph" also labels a **vertex of degree 3** (degree = number of edges at the vertex), a **cycle of length 5** and a **path of length 4** (length = number of edges), and **connected components** (the separate pieces, each connected inside). Its second picture is **a tree**: acyclic and connected, here with 19 vertices and 18 edges — a tree on V vertices always has V − 1 edges.

```viz graph-search
{"title": "Anatomy of a graph", "edges": "0-1, 1-2, 2-3, 3-4, 4-0, 4-5, 5-6, 6-7, 7-8, 9-10, 10-11, 11-9", "layout": "0:1,0 1:0,0.8 2:0.4,2 3:1.6,2 4:2,0.8 5:3,0.8 6:4,0.2 7:5,0.8 8:6,0.2 9:4,1.9 10:5,2.4 11:6,1.9", "figure": true, "mark": "cycle of length 5 | 长度为 5 的环: 0-1, 1-2, 2-3, 3-4, 4-0; path of length 4 | 长度为 4 的路径: 4-5, 5-6, 6-7, 7-8; vertex of degree 3 | 度为 3 的顶点: 4; another connected component | 另一个连通分量: 9, 10, 11"}
```

```viz graph-search
{"title": "A tree: 8 vertices, 7 edges", "edges": "0-1, 0-2, 1-3, 1-4, 2-5, 2-6, 6-7", "layout": "0:2,0 1:1,1 2:3,1 3:0.5,2 4:1.5,2 5:2.5,2 6:3.5,2 7:3.5,3", "figure": true}
```

Example graph-processing problems (slide 26):

| Problem | Description |
|---|---|
| s-t path | Is there a path between s and t? |
| Shortest s-t path | What is the shortest path between s and t? |
| Cycle | Is there a cycle in the graph? |
| Connectivity | Is there a path between every pair of vertices? |
| Euler cycle | Is there a cycle that uses each **edge** exactly once? |
| Hamilton cycle | Is there a cycle that uses each **vertex** exactly once? |

> 📘 **Beyond the lecture**: A tree's subtrees never share nodes, but a graph allows "splits and joins" (two different paths to the same vertex) and cycles — which is exactly why graph traversals (Lecture 17) must remember which vertices they have already visited. (Thornton, Graphs)

## 11. Vertices as Integers 0 … V−1

Slide 28: represent vertices as **integers between 0 and V − 1**, so they can index arrays. When the data has names (cities, strings), keep a **symbol table** — a hash table — mapping each name to its vertex id:

| Key (data name) | Value (vertex id) |
|---|---|
| "Seattle" | 0 |
| "San Francisco" | 1 |
| "Los Angeles" | 2 |
| "Chicago" | 3 |
| "Phoenix" | 4 |
| "Houston" | 5 |

The slide's example graph has 13 vertices given as an edge list (the input format: one edge `v w` per line): 0-5, 4-3, 0-1, 9-12, 6-4, 5-4, 0-2, 11-12, 9-10, 0-6, 7-8, 9-11, 5-3. It has three connected components: {0, 1, 2, 3, 4, 5, 6}, {7, 8} and {9, 10, 11, 12}.

```viz graph-search
{"title": "The 13-vertex graph", "edges": "0-5, 4-3, 0-1, 9-12, 6-4, 5-4, 0-2, 11-12, 9-10, 0-6, 7-8, 9-11, 5-3", "layout": "0:0,0 1:0.7,0.9 2:1.6,0.9 6:2.6,0.4 3:0.6,1.8 4:1.6,2.1 5:0,2.5 7:4,0.4 8:5,0.4 9:4,1.4 10:5,1.4 11:4,2.4 12:5,2.4", "figure": true}
```

## 12. The Graph API

`class Graph` (slide 29):

| Member | Meaning |
|---|---|
| `Graph(int v)` | create an empty graph with v vertices |
| `addEdge(int v, int w)` | add an edge v-w |
| `adj(int v)` | the list of vertices adjacent to v (its **neighbors**) |
| `int V()` | number of vertices |
| `int E()` | number of edges |

Graph algorithms are written against this API — mostly against `adj(v)`. Slide 30's example computes the degree of v:

```cpp
int degree(const Graph& g, int v) {
    int count = 0;
    for (int w : g.adj(v)) {
        count++;
    }
    return count;
}
```

With the edges A-B, A-C, A-D, B-D, `degree(g, A)` walks A's list (B, C, D) and returns 3:

```viz graph-search
{"title": "degree(g, A) = 3", "edges": "0-1, 0-2, 0-3, 1-3", "names": "0:A 1:B 2:C 3:D", "layout": "0:0,0 1:2,0 2:0,1.4 3:2,1.4", "figure": true, "mark": "A and its edges: count = 3 | A 和它的边：count = 3: 0, 0-1, 0-2, 0-3"}
```

## 13. Graph Density

Slide 31: in a **simple graph** (no parallel edges or loops) with n vertices, the number of edges ranges from a minimum to a maximum:

- **minimum 0** (no edges at all);
- **maximum n(n − 1)/2** — every pair of distinct vertices joined once (each of n vertices connects to the n − 1 others, and each edge is counted twice).

A **dense** graph has a number of edges close to the maximum (~|V|²); a **sparse** graph is close to the minimum (~|V|). Density decides the representation.

## 14. Adjacency Matrix

Slide 32: maintain a **|V|-by-|V| boolean 2D array**; for each edge v-w set `adj[v][w] = adj[w][v] = true` (1). The slide's example has edges A-B, A-C, A-D, B-D:

```viz graph-search
{"title": "Edges A-B, A-C, A-D, B-D", "edges": "0-1, 0-2, 0-3, 1-3", "names": "0:A 1:B 2:C 3:D", "layout": "0:0,0 1:2,0 2:0,1.4 3:2,1.4", "figure": true}
```

| | A | B | C | D |
|---|---|---|---|---|
| **A** | 0 | 1 | 1 | 1 |
| **B** | 1 | 0 | 0 | 1 |
| **C** | 1 | 0 | 0 | 0 |
| **D** | 1 | 1 | 0 | 0 |

- **Good for dense graphs** (~|V|² edges).
- **O(1)** to look up an edge, **O(1)** to add an edge.
- **O(V)** to iterate over the vertices adjacent to v (scan the whole row).
- **Symmetric**, so it wastes space in undirected graphs; |V|² space whatever E is.
- **Not widely used in practice.** The slide asks: how can we represent the data more efficiently? → adjacency lists.

## 15. Adjacency Lists

Slide 33: maintain a **vertex-indexed array of lists** — `adj[v]` lists v's neighbors.

- **Good for sparse graphs** (~|V| edges) — **much more common in the real world**.
- Algorithms are based on **iterating over the vertices adjacent to v**.
- **Space**: |V| + 2|E| list entries in an undirected graph (each edge appears in both lists) → **O(V + E)**.
- **Adding an edge**: O(1) (add to the front of two lists).
- **Looking up an edge** or **iterating over the vertices adjacent to v** takes **degree(v)**.

The slide's picture is the adjacency lists of the §11 graph, built by adding each edge at the front of both lists (so each list is in reverse edge order; "representations of the same edge" appear twice):

| v | adj[v] | v | adj[v] |
|---|---|---|---|
| 0 | 6 2 1 5 | 7 | 8 |
| 1 | 0 | 8 | 7 |
| 2 | 0 | 9 | 11 10 12 |
| 3 | 5 4 | 10 | 9 |
| 4 | 5 6 3 | 11 | 9 12 |
| 5 | 3 4 0 | 12 | 11 9 |
| 6 | 0 4 | | |

Slide 34's C++ representation — a `std::vector` of Lecture 4's `SinglyLinkedList<int>`, whose `add` puts the new item at the head:

```cpp
#include <vector>
class Graph {
public:
    Graph(int V) : V(V), E(0), adj(V) { }
    void addEdge(int v, int w) {
         E++;
         adj[v].add(w);
         adj[w].add(v);
     }
     const SinglyLinkedList<int>& getAdj(int v) const {
         return adj[v];
     }
     int getV() const { return V;}
     int getE() const { return E;}
private:
     int V;
     int E;
     std::vector<SinglyLinkedList<int>> adj;
};
```

> ⚠️ **Pitfall**: Slide bug: the member function is `getAdj(v)`, but the API (slide 29) and the search code in [Lecture 17](lec-17.en-US.md) call `G.adj(v)` — and `adj` is already the data member's name, so a member function `adj` can't coexist with it. Rename one (§16.2 names the data member `adjList`). Also, range-`for` over the list needs `SinglyLinkedList` to provide `begin()` / `end()`.

Which representation wins for each operation (Activity 3, slide 36) is solved in [Lecture 17 §1](lec-17.en-US.md#1-graph-representation-efficiency), where the slide comes back with the answers.

> 📝 **Practice**: [Activity 2](#172-activity-2-create-adjacency-list-and-adjacency-matrix-slide-35) — build both representations for a 7-vertex graph.

> ➡️ **Continued in [Lecture 17](lec-17.en-US.md)**: graph representation efficiency (Activity 3), then graph processing — depth-first search (slides 37–46, including Activity 4) and breadth-first search.

## 16. Complete Implementation

### 16.1 CuckooHash

The slides give no cuckoo code. This follows the lecture's version (two tables, the "evicted 3 times" cycle rule) in Lab 7's style (`Slot`, `insert` / `find` / `remove` / `rehash`; the lab itself uses one table and gives up after `maxKick_` evictions), with integer keys and Activity 1's hash functions. The rehash grows the tables to 2m + 1, which also changes both hash functions, since they depend on m.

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

Output (compiled with `g++ -std=c++17 -Wall -Wextra -fsanitize=address,undefined`):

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

### 16.2 Graph

Slide 34 with the `adj` name clash fixed; `std::forward_list` stands in for Lecture 4's `SinglyLinkedList` (`push_front` = `add`, and it has the iterators range-`for` needs). Slide 30's `degree` unchanged.

```cpp
#include <forward_list>
#include <iostream>
#include <vector>

class Graph {
public:
    Graph(int V) : V(V), E(0), adjList(V) { }
    void addEdge(int v, int w) {
        E++;
        adjList[v].push_front(w);
        adjList[w].push_front(v);
    }
    const std::forward_list<int>& adj(int v) const { return adjList[v]; }
    int getV() const { return V; }
    int getE() const { return E; }
private:
    int V;
    int E;
    std::vector<std::forward_list<int>> adjList;
};

int degree(const Graph& g, int v) {
    int count = 0;
    for (int w : g.adj(v)) {
        (void)w;
        count++;
    }
    return count;
}

int main() {
    Graph g(7);                              // Activity 2's graph
    int es[][2] = {{0,1},{0,2},{1,2},{1,3},{2,4},{3,4},{4,5},{5,6}};
    for (auto& e : es) g.addEdge(e[0], e[1]);
    std::cout << "V = " << g.getV() << ", E = " << g.getE() << '\n';
    for (int v = 0; v < g.getV(); v++) {
        std::cout << "adj[" << v << "]:";
        for (int w : g.adj(v)) std::cout << ' ' << w;
        std::cout << "   degree " << degree(g, v) << '\n';
    }
}
```

Output:

```text
V = 7, E = 8
adj[0]: 2 1   degree 2
adj[1]: 3 2 0   degree 3
adj[2]: 4 1 0   degree 3
adj[3]: 4 1   degree 2
adj[4]: 5 3 2   degree 3
adj[5]: 6 4   degree 2
adj[6]: 5   degree 1
```

## 17. In-class Activities (with Solutions)

### 17.1 Activity 1: Cuckoo Hash (slide 19)

Configuration: **2 tables of size 11**. Hash functions: h₀(k) = k mod 11, h₁(k) = (k / 11) mod 11.

| k | h₀(k) | h₁(k) |
|---|---|---|
| 12 | 1 | 1 |
| 26 | 4 | 2 |
| 92 | 4 | 8 |
| 23 | 1 | 2 |
| 28 | 6 | 2 |
| 94 | 6 | 8 |
| 15 | 4 | 1 |

Sequence of operations:

1. Insert: 12, 26, 92, 23, 28
2. Delete: 26
3. Insert: 94, 15
4. Search: 92
5. Insert: 17

<details>
<summary>Solution</summary>

Table 0 uses h₀, table 1 uses h₁ (T1 and T2 in the demo). h₀(17) = 6 and h₁(17) = ⌊17/11⌋ mod 11 = 1.

1. 12 → T0[1]; 26 → T0[4]; 92 → T0[4], kicking 26 to T1[2]; 23 → T0[1], kicking 12 to T1[1]; 28 → T0[6].
2. Delete 26: T0[4] holds 92, T1[2] holds 26 → empty T1[2].
3. 94 → T0[6], kicking 28 to T1[2] (free again); 15 → T0[4], kicking 92 to T1[8].
4. Search 92: T0[4] = 15, T1[8] = 92 → **found in 2 probes**.

| | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| T0 | | 23 | | | 15 | | 94 | | | | |
| T1 | | 12 | 28 | | | | | | 92 | | |

5. Insert 17 → **cycle**. 17 kicks 94 (to T1[8]), which kicks 92 (to T0[4]), which kicks 15 (T1[1]), 12 (T0[1]), 23 (T1[2]), 28 (T0[6]), 17 (T1[1]) … and the same keys go round again. The seven keys 12, 23, 92, 15, 28, 94, 17 have their nests among just six slots, so no placement exists: when a key is evicted a third time, stop and **rehash** (new hash functions / bigger table, O(n)). [§16.1](#161-cuckoohash) rehashes to m = 23, where all seven fit.

Step through it in [§5](#5-cycles-and-rehashing).

</details>

### 17.2 Activity 2: Create adjacency-list and adjacency matrix (slide 35)

Create the adjacency list and the adjacency matrix of this graph (as drawn on the slide):

```viz graph-search
{"edges": "3-4, 4-5, 3-1, 4-2, 1-2, 5-6, 1-0, 2-0", "layout": "3:0,0 4:1,0 5:2,0 1:0,1 2:1,1 6:2,1 0:0.5,2", "figure": true}
```

<details>
<summary>Solution</summary>

Adjacency lists (shown in increasing order — with `addEdge` at the head, each list comes out in reverse insertion order, as in the §16.2 output):

| v | adj[v] | degree |
|---|---|---|
| 0 | 1, 2 | 2 |
| 1 | 0, 2, 3 | 3 |
| 2 | 0, 1, 4 | 3 |
| 3 | 1, 4 | 2 |
| 4 | 2, 3, 5 | 3 |
| 5 | 4, 6 | 2 |
| 6 | 5 | 1 |

Adjacency matrix (symmetric, zero diagonal):

| | 0 | 1 | 2 | 3 | 4 | 5 | 6 |
|---|---|---|---|---|---|---|---|
| **0** | 0 | 1 | 1 | 0 | 0 | 0 | 0 |
| **1** | 1 | 0 | 1 | 1 | 0 | 0 | 0 |
| **2** | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| **3** | 0 | 1 | 0 | 0 | 1 | 0 | 0 |
| **4** | 0 | 0 | 1 | 1 | 0 | 1 | 0 |
| **5** | 0 | 0 | 0 | 0 | 1 | 0 | 1 |
| **6** | 0 | 0 | 0 | 0 | 0 | 1 | 0 |

Check: 8 edges → the list entries (and the 1s in the matrix) total 2E = 16, and the degrees sum to 16.

</details>

## 18. Quick Reference & Top 5 Things to Remember

| | Separate chaining | Linear probing | Cuckoo hashing |
|---|---|---|---|
| Where can key x be? | anywhere in chain h(x) | h(x), h(x)+1, … | only T₁[h₁(x)] or T₂[h₂(x)] |
| Search worst case | O(n) | O(n) | **O(1)** (2 probes) |
| Delete | unlink the node | tombstone | empty the slot, O(1) |
| Insert | O(1) avg | O(1) avg | O(1) amortized; cycle → rehash O(n) |
| Load factor | may exceed 1 | < 1 (≤ ½) | < 1 (kept low) |

| Graph representation | Space | Edge lookup | Iterate adj(v) | Add edge |
|---|---|---|---|---|
| Adjacency matrix | V² | O(1) | O(V) | O(1) |
| Adjacency lists | V + E | degree(v) | degree(v) | O(1) |

**Top 5 things to remember**

1. Cuckoo hashing stores x only at h₁(x) in T₁ or h₂(x) in T₂, so search and delete check two slots — O(1) worst case, no tombstones.
2. Insert goes into T₁; an occupant is kicked to its other nest, bouncing between tables until a slot is free.
3. A cycle (e.g. a key evicted 3 times, or more keys than their shared nests) means rehash: new hash functions, reinsert everything, O(n).
4. Composite keys: hash = 31·hash + `std::hash` of each field, starting from 1 — the prime multiplier keeps field order significant.
5. A simple graph on n vertices has 0 to n(n − 1)/2 edges; adjacency lists (V + E space, iterate in degree(v)) suit sparse graphs, the matrix (V², O(1) edge lookup) suits dense ones.
