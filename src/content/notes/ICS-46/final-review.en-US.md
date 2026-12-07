---
title: "Final Review"
summary: "Final review for the post-midterm half of the course: how the real midterm differed from its sample and what that predicts, the sample final solved (hashing, BFS/DFS, shortest paths, true/false, BST code, search costs, choosing a structure), Lecture 18's Dijkstra and Bellman-Ford taught from scratch, LLRBs, heaps, HW 6–8, Quizzes 4–5, the Lecture 17–18 activities, Labs 5–7, a code-identification drill and a predicted mock final with solutions."
kind: "review"
---

# Information and Computer Science 46 — Final Review

## Table of Contents

- [1. Scope and Format](#1-scope-and-format)
- [2. Trees, Heaps and Heap Sort](#2-trees-heaps-and-heap-sort)
- [3. Binary Search Trees](#3-binary-search-trees)
- [4. Balanced Search Trees: 2-3 Trees and LLRBs](#4-balanced-search-trees-2-3-trees-and-llrbs)
- [5. Hash Tables](#5-hash-tables)
- [6. Graphs: Representation, DFS and BFS](#6-graphs-representation-dfs-and-bfs)
- [7. Shortest Paths: Dijkstra and Bellman-Ford (Lecture 18)](#7-shortest-paths-dijkstra-and-bellman-ford-lecture-18)
- [8. Lab Code to Know by Heart (Labs 5–7)](#8-lab-code-to-know-by-heart-labs-57)
- [9. Quick Reference](#9-quick-reference)
- [10. What the Midterm Taught Us: Sample vs Real](#10-what-the-midterm-taught-us-sample-vs-real)
- [11. The Sample Final, Solved](#11-the-sample-final-solved)
- [12. Homework, Quizzes and Lecture Activities](#12-homework-quizzes-and-lecture-activities)
- [13. Variants to Drill](#13-variants-to-drill)
- [14. Code Identification Drill](#14-code-identification-drill)
- [15. Predicted Final: a Mock Exam](#15-predicted-final-a-mock-exam)
- [16. Last-Night Checklist](#16-last-night-checklist)

> UCI ICS 46: Data Structure Implementation and Analysis — Prof. Tom Yeh, Fall 2026. Final: **Tuesday 12/8, 4:00–6:00 pm, BS3 1200**.
> Built from the sample final ("ics46_final_practice_problems"), the TAs' final review deck (12/4), the sample and real midterms, Lectures 10–18, HW 6–8 and Labs 5–7. Each topic links to its topic note for the full explanation; this page is the exam layer on top. Shortest paths (Lecture 18) have no lecture note yet, so [§7](#7-shortest-paths-dijkstra-and-bellman-ford-lecture-18) teaches them in full.
> Every complete program here was compiled with `g++ -std=c++17 -Wall -Wextra -fsanitize=address,undefined` and run; printed results are real output.
> **How this page is organized**: Part I (§2–9) reviews each topic in lecture order; Part II (§10–16) works the problems — the sample final, homework, quizzes, lecture activities, variants and a mock final.
> The same problems, one at a time with a progress record, are in the [ICS 46 final question bank](../../question-bank/final/).

---

## 1. Scope and Format

The "Final Info" slide (Lecture 17) says the final **focuses on the material after the midterm** and shows this block of the schedule:

| Final topic | Lectures | Topic note |
|---|---|---|
| Trees, binary trees, traversals, heaps, priority queues, heap sort | 10–12 | [Trees](topic-trees.en-US.md), [Heaps](topic-heaps.en-US.md) |
| Binary search trees | 12 | [Search Trees §1–5](topic-search-trees.en-US.md) |
| Balanced BST (2-3 trees, left-leaning red-black) | 14 | [Search Trees §6–8](topic-search-trees.en-US.md) |
| Hash tables 1: separate chaining, linear and quadratic probing | 14–15 | [Hashing §1–6](topic-hashing.en-US.md) |
| Hash tables 2: cuckoo hashing | 16 | [Hashing §7](topic-hashing.en-US.md) |
| Graphs 1: representation, DFS, BFS, connectivity | 16–17 | [Graphs](topic-graphs.en-US.md) |
| Graphs 2: shortest paths (Dijkstra, Bellman-Ford) | 18 | [§7](#7-shortest-paths-dijkstra-and-bellman-ford-lecture-18) below |

- **Trees, heaps and BSTs are in.** They were taught before the midterm but the midterm never asked about them, so for grading purposes they are "after the midterm". The sample final has a BST coding question (Q8) and two questions that need heaps and LLRBs (Q9, Q10).
- **Sorting: heap sort only.** Asked on Ed whether sorting is on the final (it was on the practice exam but not on the topics slide), Yeh answered that the only sorting covered is **heap sort**, because heaps came after the sorting unit. Selection, insertion, Shell, merge and quick sort are out; heap sort is reviewed in [§2.3](#23-heap-sort). So the final effectively starts at **Lecture 10 (trees)**.
- **"Focus" is not "only".** Sample Q9 and Q10 compare sorted ArrayLists, stacks and queues with the new structures. Keep the Big-O of the first-half structures at hand ([§9](#9-quick-reference)); the [Midterm Review](midterm-review.en-US.md) has them.
- **Prep material** in the Final Prep folder: the sample final, quiz solutions (Quiz 4) and homework solutions (HW 5). HW 8 and Lab 7 were called "good preparation for the final". The Lecture 17 and 18 slides with solutions were posted later (their activities are in [§12.6](#126-lecture-17-activities)–[§12.7](#127-lecture-18-activities-and-hw-8-problem-6)), and Quiz 5 is solved in [§12.5](#125-quiz-5-ver-b-112026-bst-and-llrb). The TAs' review (Friday 12/4 discussion) worked through sample final Q1–Q5 and Q8–Q10; their answers are folded into the sections below, and where their conventions differ from the slides' code the TA version is given first ([§1.1](#11-conventions-from-the-ta-review)).
- **Logistics** (TA review): Tuesday 12/8, 4–6 pm, **BS3 1200**; closed book, closed notes, no electronic devices; **bring an ID** (UCI student ID, driver's license, state ID, or an electronic ID) — it is checked when you turn the exam in. The TAs list the topics as weeks 6–10 of lecture (trees, binary trees, traversals, heaps, priority queues, BST, red-black, hash tables, graphs) **plus labs and homeworks**.
- **Format** (same as the midterm): free response on paper, C++ written by hand, extra-credit parts, **only what is inside an answer box is graded**. The final is 2 hours (the midterm was 80 minutes), so expect roughly half again as much: the sample final has eight questions (numbered 1–5 and 8–10).

### 1.1 Conventions from the TA review

The TAs' worked answers to the sample final fix a few choices the questions leave open. Use these unless the question says otherwise, and state the convention in one line either way:

| Choice | TA review | Slides' code |
|---|---|---|
| Order of each adjacency list | **increasing** vertex order (0: 1, 5; 4: 1, 2, 3, 5) | `addEdge` at the head (reverse of the file) |
| Separate chaining | new key **appended at the tail** (1: 11 → 16) | `add` at the head |
| BFS distTo table | starts at **INF**, crossed out once when set (~~INF~~ 1) | marked / distTo written once |
| edgeTo entries | written as **edges**: 0→1, 4→2 | the parent vertex |
| graph.txt "efficiently" | V, then E, then edges **grouped by source vertex** (all of 0's, then 1's, …) | — |
| Tombstone | drawn as **X** | DELETED marker |
| Dijkstra's cost | O((E + V) log V), shorthand O(E log V) | same |
| Bellman-Ford edge order in a pass | the Lecture 18 posted solution: the **edge list in the order given**, every pass | the code: vertex by vertex, each vertex's list in order |

---

## 2. Trees, Heaps and Heap Sort

> 📗 **Part I — Review (§2–9).** One section per topic, in lecture order: the definitions, operations, costs and code you need, with links to the topic notes for the full story. Read this first; Part II assumes it.

Full material: [Trees](topic-trees.en-US.md), [Heaps](topic-heaps.en-US.md), heap sort in [Sorting §7](topic-sorting.en-US.md).

### 2.1 Binary trees

- Each node has at most two children (left, right). **Depth** of a node = edges from the root; **height** of a tree = edges on the longest root-to-leaf path: **−1 for an empty tree, 0 for a single node** (Lab 5's convention); **size** = number of nodes.
- **Full**: every node has 0 or 2 children. **Complete**: every level is full except possibly the last, which is filled **left to right** (the heap shape). **Perfect**: every level full, n = 2^(h+1) − 1. A complete tree with n nodes has height ⌊lg n⌋.
- **Traversals**: pre-order (node, left, right), **in-order** (left, node, right — sorted order in a BST), post-order (left, right, node; deleting a tree), **level order** (a queue, top to bottom, left to right). Each visits every node once: O(n).
- Most tree code is one recursion on the two subtrees: size = 1 + size(left) + size(right); height = 1 + max(height(left), height(right)); the base case is the null pointer.

### 2.2 Binary heaps and priority queues

- A **priority queue** supports insert and delete-max (or delete-min). Unordered array: insert O(1), delMax O(n); ordered array: O(n) / O(1); **binary heap: O(log n) / O(log n)**.
- A binary heap is a **complete** binary tree in **heap order** (every parent ≥ its children in a max-heap), stored in an array from **index 1**: children of i at 2i and 2i + 1, parent at i/2. No pointers.
- **insert** = append at position n + 1, then **swim** (exchange with the parent while larger). **delMax** = save a[1], exchange a[1] with a[n], shrink, then **sink** a[1] (exchange with the **larger** child while smaller). Both O(log n); the max is a[1], O(1).
- **Bottom-up construction**: sink k = n/2, n/2 − 1, …, 1 — **O(n)** (most nodes are near the bottom and sink only a little). Inserting one key at a time is O(n log n).
- A **min-heap** flips every comparison; a min-PQ keyed by distTo is what Dijkstra uses ([§7.3](#73-dijkstras-algorithm)).
- A heap is **not** a search structure: finding an arbitrary key is O(n) (Lab 5's `findHeap` can only prune subtrees whose root is smaller than the key).

### 2.3 Heap sort

The only sort on the final ([§1](#1-scope-and-format)). Two phases on the same array: **(1) heap construction** — build a max-heap bottom-up, O(n); **(2) sortdown** — repeatedly exchange the max (position 1) with the last heap position, shrink the heap by one, and sink the new root, O(n log n). Each removed max is parked just past the end of the shrinking heap, so the array ends up **ascending**. Heap positions are 1 … n, stored in `a[k - 1]` (the slides' version that sorts any `T* a`):

```cpp
#include <iostream>
#include <utility>

template <typename T>
void sink(T* a, int k, int n) {
    while (2 * k <= n) {
        int j = 2 * k;
        if (j < n && a[j - 1] < a[j]) j++;    // the larger child
        if (!(a[k - 1] < a[j - 1])) break;    // heap order restored
        std::swap(a[k - 1], a[j - 1]);
        k = j;
    }
}

template <typename T>
void buildBottomUp(T* a, int n) {             // phase 1: O(n)
    for (int k = n / 2; k >= 1; k--)
        sink(a, k, n);
}

template <typename T>
void sortdown(T* a, int n) {                  // phase 2: O(n log n)
    while (n > 1) {
        std::swap(a[0], a[n - 1]);            // exchange positions 1 and n
        n--;                                  // the heap shrinks
        sink(a, 1, n);                        // repair the new root
    }
}

template <typename T>
void heapSort(T* a, int n) {
    buildBottomUp(a, n);
    sortdown(a, n);
}

int main() {
    int a[] = {2, 9, 7, 6, 5, 8};
    buildBottomUp(a, 6);
    for (int x : a) std::cout << x << ' ';
    std::cout << '\n';
    sortdown(a, 6);
    for (int x : a) std::cout << x << ' ';
    std::cout << '\n';
}
```

Output:

```text
9 6 8 2 5 7
2 5 6 7 8 9
```

| | Heap sort |
|---|---|
| Worst / average / best | **O(n log n)** (best too: a sorted array isn't a heap, sortdown always does n − 1 sinks) |
| Extra space | **O(1)** — in place |
| Stable | **no** (long-distance exchanges) |
| In practice | slower than quicksort: longer inner loop and **poor cache locality** (sink jumps from k to 2k) |

The choice of phase-1 method doesn't change the worst case: top-down construction is O(n log n), bottom-up O(n), but sortdown is O(n log n) either way (HW 6 2a, [§12.2](#122-hw-6-problem-2)). The demo runs both phases:

```viz binary-heap
{"title": "Heap sort on [2, 9, 7, 6, 5, 8]: phase 1, then phase 2", "heap": "2, 9, 7, 6, 5, 8", "ops": "heapsort()"}
```

---

## 3. Binary Search Trees

Full material: [Search Trees §1–5](topic-search-trees.en-US.md).

- **Symmetric order**: every key in the left subtree < node < every key in the right subtree. **In-order traversal gives sorted order** (Lab 5's `bstSort`).
- **search / insert**: compare and go left or right until a match or null; insert hangs a new node at the null it reached. Cost = depth: **O(h)**, where h is between ⌊lg n⌋ (balanced) and **n − 1** (keys inserted in sorted order → a path). Average O(log n) for random insertion order.
- **min / max**: follow left / right links to the end. **Floor / ceiling, range queries** prune with the order: a node below `low` means its whole left subtree is too ([§11.6](#116-q8-binary-search-trees)).
- **Hibbard deletion**: no child → remove; one child → replace with the child; two children → replace with the **successor** (min of the right subtree), then delete that min from the right subtree. O(h).
- Lab 5's insert and search (duplicates ignored):

```cpp
BinaryTree::Node* BSTTree::insertBST(Node* x, int item) {
    // Ignore duplicates (do not insert if item already exists).
    if (x == nullptr) return new Node(item);
    if (item < x->item) x->left = insertBST(x->left, item);
    else if (item > x->item) x->right = insertBST(x->right, item);

    return x;
}

BinaryTree::Node* BSTTree::findBST(Node* x, int item) const {
    if (x == nullptr) return nullptr;
    if (x->item == item) return x;

    if (item < x->item) return findBST(x->left, item);
    else if (item > x->item) return findBST(x->right, item);
    else return nullptr;
}
```

---

## 4. Balanced Search Trees: 2-3 Trees and LLRBs

Full material: [Search Trees §6–8](topic-search-trees.en-US.md). The sample final has **no** LLRB trace — the real final probably does (the sample predates the current lectures, and Quiz 5 and Lab 6 were on it; Quiz 5 is solved in [§12.5](#125-quiz-5-ver-b-112026-bst-and-llrb)). The facts:

- **2-3 tree**: 2-nodes (1 key, 2 children) and 3-nodes (2 keys, 3 children); insertion makes a temporary 4-node and **splits** it, pushing the middle key up; only a root split grows the height, so **every leaf is at the same depth**: height between log₃ n and lg n.
- **LLRB** = a 2-3 tree drawn as a BST: a **red link** glues two 2-nodes into a 3-node. Rules: **no node has two red links; red links lean left; every root-to-null path has the same number of black links** (perfect black balance).
- Insert = BST insert of a **red** node, then on the way up, in this order: **rotateLeft** if right is red and left isn't; **rotateRight** if left and left-left are red; **flipColors** if both children are red. Root is then colored black.
- Height ≤ 2 lg n (black height ≤ lg n, at most one red per black) → **search, insert O(log n) worst case**.

The three fix-ups (Lab 6's code, the slides' logic):

```cpp
Node* rotateLeft(Node* h) {
    Node* x = h->right;
    h->right = x->left;
    x->left = h;
    x->red = h->red;
    h->red = true;
    return x;
}

Node* rotateRight(Node* h) {
    Node* x = h->left;
    h->left = x->right;
    x->right = h;
    x->red = h->red;
    h->red = true;
    return x;
}

void flipColors(Node* h) {
    h->red = !h->red;
    h->left->red = !h->left->red;
    h->right->red = !h->right->red;
}

Node* insertLLRB(Node* h, const T& item) {
    if (!h) return new Node(item, true);          // new node is red
    if (item < h->value)      h->left  = insertLLRB(h->left, item);
    else if (h->value < item) h->right = insertLLRB(h->right, item);
    else                      h->value = item;

    if (isRed(h->right) && !isRed(h->left))     h = rotateLeft(h);
    if (isRed(h->left) && isRed(h->left->left)) h = rotateRight(h);
    if (isRed(h->left) && isRed(h->right))      flipColors(h);
    return h;
}
// insert(): root_ = insertLLRB(root_, item); root_->red = false;
```

---

## 5. Hash Tables

Full material: [Hashing](topic-hashing.en-US.md). The facts:

- **Load factor α = n / m** (keys / slots or chains).
- **Separate chaining**: α may be above 1 (it is the average chain length); never "full"; delete is an ordinary list removal.
- **Linear probing**: α must stay below 1; keep it about ½ (double when n/m ≥ ½, halve at ⅛); **primary clustering**; deletion needs **tombstones**; search stops only at an *empty* slot.
- **Quadratic probing** (h(k) + i²) % m: breaks up primary clusters, but the probe sequence may not reach every slot.
- **Resizing = rehashing**: every key's slot depends on m, so every key is re-inserted with the new m; you cannot copy slots across like an ArrayList.
- With a uniform hash function and α kept constant: search and insert are **O(1) on average** for both; **O(n) worst case** (everything in one chain or one cluster).
- **Hash function → index**: `hashCode` gives an int; compress with `(hash & 0x7fffffff) % m` (clear the sign bit, then mod; m prime spreads keys better). For a composite key (a string, a `StringPair`), combine the parts: h = 31·h + hash(part) for each part, so order matters and every part contributes.

### 5.1 Cuckoo hashing

The sample final predates Lecture 16, and the real midterm added material that wasn't on its sample. Cuckoo hashing is the obvious candidate. What to know ([Hashing §7](topic-hashing.en-US.md)):

- Two tables T₁, T₂ (or one table with two hash functions, as in Lab 7); every key lives at **T₁[h₁(k)] or T₂[h₂(k)]**, nowhere else.
- **Search and delete: at most 2 probes, O(1) worst case**; no tombstones.
- **Insert**: put k at T₁[h₁(k)]; if occupied, kick the occupant to its *other* nest, which may kick another, and so on. O(1) amortized with a low load factor (about ½); a **cycle** (a key evicted for the third time, or a limit on kicks) forces a **rehash** with new hash functions / bigger tables, O(n).
- It can fail to insert with empty slots left (three keys sharing the same two nests), unlike chaining (never) and linear probing (only when full).

HW 8 problem 2 already shows a cycle ([Hashing §7.6](topic-hashing.en-US.md)). A trace that succeeds, with two tables of size 5, h₁(k) = k mod 5, h₂(k) = ⌊k / 5⌋ mod 5, inserting 7, 12, 22, 3, 17, 32: every new key hashes to T₁[2] except 3, so each insert kicks the previous key into T₂.

| key | 7 | 12 | 22 | 3 | 17 | 32 |
|---|---|---|---|---|---|---|
| h₁ / h₂ | 2 / 1 | 2 / 2 | 2 / 4 | 3 / 0 | 2 / 3 | 2 / 1 |

Final: T₁[2] = 32, T₁[3] = 3; T₂[1] = 7, T₂[2] = 12, T₂[3] = 17, T₂[4] = 22. Step through it:

```viz cuckoo-hash
{"title": "Cuckoo hashing, two tables of 5", "m": 5, "ops": "insert(7); insert(12); insert(22); insert(3); insert(17); insert(32)", "interactive": true}
```

---

## 6. Graphs: Representation, DFS and BFS

Full material: [Graphs](topic-graphs.en-US.md). The facts:

- Adjacency **lists**: O(V + E) space, add edge O(1), iterate adj(v) in degree(v). Adjacency **matrix**: O(V²) space, "is v-w an edge?" in O(1), iterate adj(v) in O(V).
- **Dense**: E close to V(V − 1)/2. **Sparse**: E close to V. Real graphs are sparse → lists.
- The slides' `Graph::addEdge(v, w)` adds w at the **head** of adj[v] and v at the head of adj[w], so each list is in *reverse* input order. The TA review (and HW 8) list neighbors in **increasing** order instead; use that unless told otherwise.
- **DFS** (recursion = an implicit stack): finds every vertex reachable from s and *a* path to each (edgeTo), O(V + E). **BFS** (queue): same, plus **shortest paths by number of edges** (distTo), O(V + E).
- In both, a vertex is marked once and its edgeTo / distTo are set once. The only cross-out in the TA's BFS table is the initial **INF** in distTo (~~INF~~ 1); unlike Dijkstra, a value never changes after it is set.

The slides' DFS and BFS (both O(V + E) with adjacency lists):

```cpp
class DepthFirstSearch {
public:
    DepthFirstSearch(const Graph& G, int s)
    : marked(G.getV(), false), edgeTo(G.getV(), -1) { dfs(G, s); }
private:
    std::vector<bool> marked;   // marked[v] = is there an s-v path?
    std::vector<int> edgeTo;    // edgeTo[v] = prev vertex on path from s to v
    void dfs(const Graph& G, int v) {
        marked[v] = true;
        for (int w : G.adj(v)) {
            if (!marked[w]) {
                edgeTo[w] = v;
                dfs(G, w);
            }
        }
    }
};
```

```cpp
class BreadthFirstSearch {
public:
    BreadthFirstSearch(const Graph& G, int s)
    : marked(G.getV(), false), edgeTo(G.getV(), -1),
      distTo(G.getV(), std::numeric_limits<int>::max()) { bfs(G, s); }
private:
    std::vector<bool> marked;   // marked[v] = is there an s-v path
    std::vector<int> edgeTo;    // edgeTo[v] = previous vertex on shortest s-v path
    std::vector<int> distTo;    // distTo[v] = number of edges shortest s-v path
    void bfs(const Graph& G, int s) {
        std::queue<int> q;
        distTo[s] = 0;
        marked[s] = true;
        q.push(s);                     // enqueue
        while (!q.empty()) {
            int v = q.front();         // dequeue
            q.pop();
            for (int w : G.adj(v)) {
                if (!marked[w]) {
                    edgeTo[w] = v;
                    distTo[w] = distTo[v] + 1;
                    marked[w] = true;
                    q.push(w);
                }
            }
        }
    }
};
```

---

## 7. Shortest Paths: Dijkstra and Bellman-Ford (Lecture 18)

This lecture (12/3) has no notes yet, and the sample final spends 15 points on it plus most of Q4 and Q5. Everything below is from the Lecture 18 slides, with the algs4 §4.4 background they follow.

### 7.1 The problem and the API

An **edge-weighted digraph** gives each directed edge v→w a weight (distance, time, cost). A **shortest path** from s to t is a directed path whose total weight is minimal. Variants on the slides: single source (s to every vertex — what we compute), source–sink (one pair), all pairs. Navigation software answers source–sink queries with non-negative weights (times or distances): it runs Dijkstra from s (or the A\* refinement) and stops once t is settled.

Assumptions (slide "Shortest Paths Assumptions"):

1. **Reachability**: not every vertex need be reachable (its distTo stays ∞).
2. **Weights**: non-negative weights only → Dijkstra; negative weights allowed → Bellman-Ford.
3. **Uniqueness and simplicity**: shortest paths are not necessarily unique, but they are simple (no repeated vertex), so a shortest path has at most V − 1 edges.

The APIs:

| `DirectedEdge` | |
|---|---|
| `DirectedEdge(int v, int w, double weight)` | edge v → w with that weight |
| `int from()` / `int to()` | tail v / head w |
| `double weight()` | the weight |

| `SP` (single-source shortest paths) | |
|---|---|
| `SP(const EdgeWeightedDigraph& G, int s)` | shortest paths from s in G |
| `double distTo(int v)` | length of the shortest path from s to v (∞ if none) |
| `SinglyLinkedList<DirectedEdge> pathTo(int v)` | the edges along it |
| `bool hasPathTo(int v)` | is there a path from s to v? |

`EdgeWeightedDigraph` is the Lecture 16 `Graph` with `DirectedEdge`s in the lists: `addEdge(e)` puts e at the head of adj[e.from()] only.

The data structures: **`distTo[v]`** = length of the shortest path from s to v found so far; **`edgeTo[v]`** = the last edge on that path. The edgeTo edges form the **shortest-path tree**, and pathTo(v) follows them back to s.

### 7.2 Edge relaxation

The one operation both algorithms are built on: does going through edge v→w give a shorter path to w than the best one known?

```cpp
void relax(const DirectedEdge& e) {
    int v = e.from();
    int w = e.to();
    double newDist = distTo[v] + e.weight();
    if (distTo[w] > newDist) {
        distTo[w] = newDist;
        edgeTo[w] = e;
    }
}
```

Relaxation only ever **lowers** distTo[w] (or leaves it): a value never goes back up. Initially distTo[s] = 0 and every other distTo = ∞. When no edge can be relaxed any more — distTo[w] ≤ distTo[v] + weight(v→w) for every edge — the distTo values are the shortest distances (the *optimality condition*).

### 7.3 Dijkstra's algorithm

1. distTo[s] = 0, all others ∞; put s in a **min-priority queue** keyed by distTo.
2. Repeatedly **delete the vertex v with the smallest distTo** from the PQ; its distance is now final. **Relax every edge leaving v**: when distTo[w] drops, insert w into the PQ, or *decrease its key* if it is already there.
3. Stop when the PQ is empty.

**Which data structure holds the vertices?** (the slide's question): an **indexed min-priority queue — a binary min-heap of vertices keyed by their current distTo**, with an index array (vertex → heap position) so `decreaseKey(w, d)` can find w and swim it up. Insert, delMin and decreaseKey all cost O(log V).

**Cost** (the slide's solution to Activity 2): every vertex is inserted and deleted at most once → V delMins, O(V log V); every edge is relaxed once, and a relax may decrease a key → O(E log V). Total **O(E log V + V log V)** = O((E + V) log V) (the TA review's form), written **O(E log V)** for a connected graph (E ≥ V − 1). Extra space: distTo, edgeTo and the PQ, **O(V)**.

> 📘 **Going further**: The cost depends on the PQ. With an unsorted array instead of a heap, delMin is O(V) and decrease-key O(1): O(V²) total — better for dense graphs (E ≈ V²), where the heap version is O(V² log V). (algs4 §4.4)

**Why not negative weights?** Dijkstra treats a vertex as finished the moment it is deleted from the PQ: no later path can be shorter, because every other path goes through a vertex that is at least as far away and adds non-negative weights. A negative edge breaks that: a path found later can come back to a deleted vertex and be shorter. Example: 0→1 (2), 0→2 (5), 2→1 (−4), 1→3 (3). Dijkstra deletes 0, then 1 (distance 2) and relaxes 1→3 (distance 5), then 2 (5): relaxing 2→1 lowers distTo[1] to 1, but 1 is already gone, so 1→3 is never relaxed again — Dijkstra reports distTo[3] = 5, while 0→2→1→3 costs 4.

Run Dijkstra on the sample final's graph ([§11.4](#114-q3-shortest-paths)); the table keeps each overwritten value crossed out, as the exam asks, and the switch runs Bellman-Ford on the same graph:

```viz shortest-path
{"title": "Dijkstra on the sample final's digraph (Q3)", "edges": "0->1:1, 0->2:7, 1->5:15, 1->3:9, 1->4:3, 2->4:4, 3->5:5, 3->4:10, 4->5:3", "algo": "dijkstra", "path": 5, "layout": "0:1,1 1:2.5,0 5:5,0 3:3.5,1 2:0,2.5 4:3.5,2.5", "interactive": true}
```

### 7.4 Bellman-Ford

1. distTo[s] = 0, all others ∞.
2. **Repeat V − 1 times: relax every edge** (in any order within a pass — the slide's note; the posted solution of Activity 3 uses the edge list in the order given, [§12.7](#127-lecture-18-activities-and-hw-8-problem-6)). The order changes the intermediate tables, not the final distances.
3. Usually run **one more pass** (V in total): if any distTo still drops, there is a **negative cycle** reachable from s, and shortest paths are undefined (you can go round the cycle forever).

Why V − 1 passes are enough (slide "Bellman-Ford Summary"): a shortest path is simple, so it has at most V − 1 edges, and **each pass settles at least one more hop along every shortest path from s** (after pass k, every vertex whose shortest path has ≤ k edges has its final distTo). You can **stop early** when a pass changes nothing.

| | Dijkstra | Bellman-Ford |
|---|---|---|
| Worst-case time | O(E log V) (binary heap) | O(E · V) |
| Extra space | O(V) | O(V) |
| Cycles | handled | handled |
| Negative weights | **no** | **yes**, as long as no cycle sums to a negative weight; detects such a cycle with the V-th pass |
| Order of work | greedy: closest unfinished vertex first | brute force: every edge, every pass |

Switch the demo to Bellman-Ford (vertex by vertex, each vertex's edges in input order). The demo below puts a −3 on 1→3 and keeps the graph directed: pass 1 finds everything, pass 2 changes nothing and stops.

```viz shortest-path
{"title": "Bellman-Ford with a negative edge (1→3 = −3)", "edges": "0->1:1, 0->2:7, 1->5:15, 1->3:-3, 1->4:3, 2->4:4, 3->5:5, 3->4:10, 4->5:3", "algo": "bellman-ford", "path": 5, "layout": "0:1,1 1:2.5,0 5:5,0 3:3.5,1 2:0,2.5 4:3.5,2.5"}
```

> ⚠️ **Pitfall**: In an **undirected** graph, one negative edge u-v *is* a negative cycle: u → v → u costs 2·w < 0. Bellman-Ford then never settles (and the V-th pass says so); Dijkstra can't be used either. Sample Q3(g)–(h) is exactly this trap ([§11.4](#114-q3-shortest-paths)).

### 7.5 Complete implementation

Dijkstra here uses `std::priority_queue` in the "lazy" way: instead of decrease-key, push the vertex again with its new key and skip stale entries when they come out. Same O(E log V) (the heap holds at most E entries, and log E ≤ 2 log V).

```cpp
#include <iostream>
#include <vector>
#include <list>
#include <limits>
#include <queue>
#include <functional>
#include <stdexcept>

class DirectedEdge {
public:
    DirectedEdge(int v = -1, int w = -1, double weight = 0)
        : v_(v), w_(w), weight_(weight) {}
    int from() const { return v_; }
    int to() const { return w_; }
    double weight() const { return weight_; }
private:
    int v_, w_;
    double weight_;
};

class EdgeWeightedDigraph {
public:
    explicit EdgeWeightedDigraph(int V) : V_(V), adj_(V) {}
    void addEdge(const DirectedEdge& e) {
        adj_[e.from()].push_front(e);   // add at head, like the slides' SLL
        E_++;
    }
    const std::list<DirectedEdge>& adj(int v) const { return adj_[v]; }
    int V() const { return V_; }
    int E() const { return E_; }
private:
    int V_, E_ = 0;
    std::vector<std::list<DirectedEdge>> adj_;
};

const double INF = std::numeric_limits<double>::infinity();

// ---- Dijkstra (lazy version: duplicates in the PQ are skipped) ----
class DijkstraSP {
public:
    DijkstraSP(const EdgeWeightedDigraph& G, int s)
        : distTo_(G.V(), INF), edgeTo_(G.V()), done_(G.V(), false) {
        for (int v = 0; v < G.V(); v++)
            for (const auto& e : G.adj(v))
                if (e.weight() < 0)
                    throw std::invalid_argument("negative edge");
        distTo_[s] = 0;
        pq_.push({0.0, s});
        while (!pq_.empty()) {
            int v = pq_.top().second;
            pq_.pop();
            if (done_[v]) continue;           // stale entry
            done_[v] = true;
            for (const auto& e : G.adj(v)) relax(e);
        }
    }
    double distTo(int v) const { return distTo_[v]; }
    bool hasPathTo(int v) const { return distTo_[v] < INF; }
    std::list<DirectedEdge> pathTo(int v) const {
        std::list<DirectedEdge> path;
        if (!hasPathTo(v)) return path;
        for (int x = v; edgeTo_[x].from() != -1;
             x = edgeTo_[x].from())
            path.push_front(edgeTo_[x]);
        return path;
    }
private:
    using Entry = std::pair<double, int>;    // (key, vertex)
    std::vector<double> distTo_;
    std::vector<DirectedEdge> edgeTo_;
    std::vector<bool> done_;
    std::priority_queue<Entry, std::vector<Entry>,
                        std::greater<Entry>> pq_;
    void relax(const DirectedEdge& e) {
        int v = e.from(), w = e.to();
        double newDist = distTo_[v] + e.weight();
        if (distTo_[w] > newDist) {
            distTo_[w] = newDist;
            edgeTo_[w] = e;
            pq_.push({newDist, w});           // "decrease-key"
        }
    }
};

// ---- Bellman-Ford ----
class BellmanFordSP {
public:
    BellmanFordSP(const EdgeWeightedDigraph& G, int s)
        : distTo_(G.V(), INF), edgeTo_(G.V()) {
        distTo_[s] = 0;
        int V = G.V();
        for (int pass = 1; pass <= V; pass++) {
            bool changed = false;
            for (int v = 0; v < V; v++)
                for (const auto& e : G.adj(v))
                    if (relax(e)) changed = true;
            passes_ = pass;
            if (!changed) return;            // stop early
            if (pass == V) negCycle_ = true;  // V-th pass changed
        }
    }
    bool hasNegativeCycle() const { return negCycle_; }
    double distTo(int v) const { return distTo_[v]; }
    int passes() const { return passes_; }
private:
    std::vector<double> distTo_;
    std::vector<DirectedEdge> edgeTo_;
    bool negCycle_ = false;
    int passes_ = 0;
    bool relax(const DirectedEdge& e) {
        int v = e.from(), w = e.to();
        if (distTo_[v] == INF) return false;
        double newDist = distTo_[v] + e.weight();
        if (distTo_[w] > newDist) {
            distTo_[w] = newDist;
            edgeTo_[w] = e;
            return true;
        }
        return false;
    }
};

int main() {
    int E[][3] = {{0,1,1},{0,2,7},{1,5,15},{1,3,9},{1,4,3},
                  {3,5,5},{3,4,10},{4,5,3},{2,4,4}};
    EdgeWeightedDigraph G(6);
    for (auto& e : E) G.addEdge(DirectedEdge(e[0], e[1], e[2]));
    DijkstraSP sp(G, 0);
    for (int v = 0; v < 6; v++) std::cout << sp.distTo(v) << ' ';
    std::cout << "\npath to 5:";
    for (const auto& e : sp.pathTo(5))
        std::cout << ' ' << e.from() << "->" << e.to();
    std::cout << '\n';

    BellmanFordSP bf(G, 0);
    std::cout << "BF: ";
    for (int v = 0; v < 6; v++) std::cout << bf.distTo(v) << ' ';
    std::cout << "passes " << bf.passes() << '\n';

    // (g)+(h): 1-3 weight -3, every edge undirected
    EdgeWeightedDigraph U(6);
    for (auto& e : E) {
        int w = (e[0] == 1 && e[1] == 3) ? -3 : e[2];
        U.addEdge(DirectedEdge(e[0], e[1], w));
        U.addEdge(DirectedEdge(e[1], e[0], w));
    }
    BellmanFordSP bu(U, 0);
    std::cout << "undirected, -3: negative cycle? "
              << std::boolalpha << bu.hasNegativeCycle() << '\n';
    try { DijkstraSP bad(U, 0); }
    catch (const std::invalid_argument& ex) {
        std::cout << "Dijkstra refuses: " << ex.what() << '\n';
    }
}
```

Output:

```text
0 1 7 10 4 7 
path to 5: 0->1 1->4 4->5
BF: 0 1 7 10 4 7 passes 2
undirected, -3: negative cycle? true
Dijkstra refuses: negative edge
```

---

## 8. Lab Code to Know by Heart (Labs 5–7)

"Lab implementations will be covered" applied to the midterm and almost certainly to the final. What we wrote ourselves (the TODOs) matters more than the provided code.

### 8.1 Lab 5: binary trees, heap and BST

- `calculateSize` = 1 + size(left) + size(right); `calculateHeight` = −1 for null, else 1 + max(heights).
- Heap in `heapArray_`, **1-indexed**, `heapArray_[0]` unused, children 2i / 2i + 1, parent i/2.
- `swimArray`: `while (index > 1 && a[index] > a[index/2])` swap and halve.
- `sinkArray`: pick the larger child (`child < n && a[child] < a[child+1]`), stop when `a[index] >= a[child]`.
- `deleteMaxArray`: save a[1], swap with the last, `pop_back`, sink(1).
- `heapSort` (non-destructive): copy the array, delMax repeatedly, reverse → ascending.
- `arrayToTreeHelper(i)`: null if i > size, else node(a[i]) with children built from 2i and 2i + 1.
- `findHeap`: prune when `item > node->item` (everything below is smaller in a max-heap); otherwise search both children — O(n) worst case, unlike a BST.
- BST: `insertBST` ignores duplicates; `findBST` goes left/right by comparison; `bstSortHelper` = in-order traversal.

### 8.2 Lab 6: Knight's Tour, BST vs LLRB

- Warnsdorff's rule: score each legal move by the number of onward legal moves; take the **minimum** (greedy, no backtracking).
- `ScoredMove::operator<`: by score, then row, then column (ties broken so keys are distinct).
- Both trees receive the same scored moves; `findMin` = follow left links to the end.
- LLRB code: [§4](#4-balanced-search-trees-2-3-trees-and-llrbs) (insert, rotateLeft, rotateRight, flipColors, root black after every insert).
- Why the LLRB's average and max heights came out lower: the BST's shape depends on insertion order (scores often arrive nearly sorted → long paths), the LLRB's height is ≤ 2 lg n whatever the order. With at most 8 moves per step the difference is small in time — a design question could ask whether a min-heap (or a linear scan of 8 items) would be simpler: yes, findMin is all the AI needs.

### 8.3 Lab 7: text generator, hash tables

- `FreqList::add`: `++flist_[word]; ++totalFreq_;` (one lookup covers both cases). `get(p)`: empty → `""` (checked before the bounds check), p outside [0, 1) → `std::invalid_argument`, else walk the map accumulating counts until p × total < running sum.
- `SeparateChaining`: buckets = ArrayList of linked lists; `insert` updates an existing key or adds at the head; `remove` unlinks; no tombstones, no resizing in the lab.
- `LinearProbing`: slots EMPTY / OCCUPIED / DELETED; `find` stops only at EMPTY; `insert` remembers the **first free slot** (EMPTY or DELETED) while checking the key isn't further on, rehashes when `count + 1 > capacity × 0.7` (or no free slot), and `rehash` doubles and **re-inserts** occupied slots only (tombstones vanish).
- `CuckooHash`: one table, two hash functions; `find` / `remove` check `hash1` then `hash2`; `insert` kicks occupants to their other index, at most `maxKick` times, then rehashes (double) and retries; load factor kept ≤ 0.5.
- `operator[]` (all three): `find`; if missing, `insert(key, Value())` and return the new value.
- `TextGenerator::enter(a, b, c)`: find the pair's FreqList, insert an empty one if missing, `add(c)`. `getNextWord(a, b)`: find the pair, `""` if missing, else `get(p)` with p uniform in [0, 1).

---

## 9. Quick Reference

| Structure / algorithm | Search | Insert | Delete | Notes |
|---|---|---|---|---|
| Sorted ArrayList | log n | n | n | binary search; shifting |
| BST | n (avg log n) | n (avg log n) | n | sorted inserts → path |
| LLRB | log n | log n | log n | height ≤ 2 lg n |
| Binary heap | n (find any) | log n | log n (max) | max in O(1); build O(n) |
| Separate chaining | n (avg 1) | n (avg 1) | n (avg 1) | α may be > 1 |
| Linear / quadratic probing | n (avg 1) | n (avg 1) | n (avg 1) | α < 1, keep ≤ ½; tombstones |
| Cuckoo hashing | **1** | n (amortized 1) | **1** | 2 nests; cycle → rehash |

| Graph algorithm | Time | Space | Gives |
|---|---|---|---|
| DFS | V + E | V | reachability, a path, components |
| BFS | V + E | V | fewest-edge paths (distTo) |
| Dijkstra (binary heap) | E log V | V | weighted shortest paths, weights ≥ 0 |
| Bellman-Ford | E · V | V | negative weights; detects negative cycles |
| Adjacency matrix / lists | edge test 1 / degree; adj(v) V / degree | V² / V + E | |

---

## 10. What the Midterm Taught Us: Sample vs Real

> 📕 **Part II — Exam Practice (§10–16).** How Yeh's real exams differ from the samples, the sample final solved question by question, the homework and lecture problems, variants, a code-identification drill and a predicted mock final.

The sample midterm had five questions; the real one kept five topics but rewrote every question. Side by side:

| Sample midterm | Real midterm | What changed |
|---|---|---|
| Q1–Q2: simplify Big-O expressions; count `method()` calls in four loops | Q1: four code samples (selection sort, `merge`, insertion sort, `partition`); **name the function**, give worst and best case, then an "explain / improve" part | Recognize code instead of counting loops; every part has a **why** or **how would you improve it** (double selection sort, reversed-half merge, Shell sort, `<=` in partition) |
| Q3: `removeLast` on a circular SLL with a `tail` pointer | Q2: `removeThird` on a **reverse** circular SLL (nodes have `prev`), with a `head` pointer | Same shape (special cases → code → Big-O, then "what if we had the other pointer"), but the direction of the links and the position changed |
| Q4: a stack with one queue, any design | Q3: a stack with one queue where **pop does the work**; draw the queue after push A, push B, pop; worst cases; name two structures that give O(1) **worst-case** enqueue/dequeue | The design was constrained, and the follow-ups tested the constraint |
| Q5: match intermediate array states to five sorts; compares on sorted input | Q4: factors for choosing a sort; why someone else's quicksort is slower than merge sort; why yours is **faster**; levels of merge-sort recursion; one partition | Mechanical traces became **explanations**; only one small trace stayed |
| — | Q5 (12 pts, the biggest): design an "IndexedList", an ArrayList of SLLs with O(log n) `get`, **extending Lab 2's BalancedList**; draw levels, write `get`, how many levels | A **new design question built on a lab**, not on the sample at all |

Six patterns to expect again:

1. **Same skeleton, one detail flipped.** For every sample question, ask "what if the pointer, the direction, the start vertex, the probing rule or the order were different?" — and practice that version.
2. **Constraints in the wording.** "Pop does most of the work", "worst-case O(1)", "without changing the sorting method". Underline them; an answer that ignores the constraint scores like a wrong answer even when it works.
3. **"Explain why" beats "compute".** Real-world speed questions want constant-factor reasons (cache locality, in-place work, memory allocation, load factor), not input-order reasons.
4. **Function vs whole algorithm.** `merge` and `partition` are O(n) per call; merge sort and quicksort are O(n log n). On the final: `relax` is O(1) (O(log V) with a heap update), Dijkstra is O(E log V); `sink` is O(log n), heap sort is O(n log n); one LLRB rotation is O(1), `put` is O(log n).
5. **A lab becomes a design question.** Lab 2 turned into the skip-list question. The labs since the midterm are Lab 5 (heap + BST, array ↔ tree), Lab 6 (Knight's Tour with BST vs LLRB) and Lab 7 (text generator with three hash tables). [§13.7](#157-m7-design-extending-lab-7) predicts what an extension could look like.
6. **Extra credit asks for the next idea.** Each one asked for the standard improvement of what the question showed. Final candidates are listed in [§15.8](#158-extra-credit-candidates).

Points were lost on the midterm mostly by: answering the design the question did not ask for; leaving a part blank instead of writing the idea; swapping best and worst case; forgetting to update the size (`--count`); leaving data out of a drawing that said "show the data"; and doing the work in scratch space outside the box. Each fix is one habit:

- Before writing, restate the constraint in one line at the top of the box.
- For every worst/best answer, name the input that causes it ("already sorted", "all keys hash to one slot", "keys inserted in increasing order").
- Every structure-changing method ends with the same checklist: links, size, `delete`, return.
- Draw inside the box, with values in every node and every arrow.
- Never leave a part blank: the idea plus the target complexity earns partial credit.

---

## 11. The Sample Final, Solved

In the sample's order. The background for each question is in Part I; the TA review's conventions are in [§1.1](#11-conventions-from-the-ta-review).

### 11.1 Q1. Hash tables

**(a)** Insert 11, 13, 3, 4, 9, 16, 12, 15 into m = 13 with h(k) = k mod 13 and linear probing (h(k) + i) mod 13.

| key | 11 | 13 | 3 | 4 | 9 | 16 | 12 | 15 |
|---|---|---|---|---|---|---|---|---|
| h(k) | 11 | 0 | 3 | 4 | 9 | 3 | 12 | 2 |
| probes | 11 | 0 | 3 | 4 | 9 | 3, 4, **5** | 12 | 2 |

| slot | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| key | 13 | | 15 | 3 | 4 | 16 | | | | 9 | | 11 | 12 |

Only 16 collides (3 and 4 are taken). The demo runs (a), then (f)–(g): delete 3, search 16 (← / → keys work when the demo is focused):

```viz hash-table
{"title": "Sample final Q1 (a), (f), (g): linear probing, m = 13", "m": 13, "mode": "linear", "ops": "put(11); put(13); put(3); put(4); put(9); put(16); put(12); put(15); remove(3); get(16)", "interactive": true}
```

**(b)** α = 8 / 13 ≈ **0.62**.

**(c)** The fraction of slots in use. With linear probing it predicts the cost: probes per search hit ≈ ½(1 + 1/(1 − α)) and per miss/insert ≈ ½(1 + 1/(1 − α)²). At α ≈ 0.62 a miss already costs about 3.9 probes; as α → 1 clusters merge and the cost blows up. α must stay below 1 because each key needs its own slot.

**(d)** When α passes about ½ (double m; here 8/13 is already past it), and when the table is full of tombstones (rehash to clear them). Halve when α drops to about ⅛ to save memory.

**(e)** No. A key's slot is h(k) mod m, so with the new m most keys belong somewhere else (15 mod 13 = 2 but 15 mod 26 = 15). Copied slot by slot, searches with the new m would miss them. Resizing **rehashes**: allocate the new array and re-insert every key, O(n) once, amortized O(1) per insert because m doubles.

**(f)** Deleting 3 empties slot 3. Search for 16 starts at h(16) = 3, finds an **empty** slot and stops: "not found", although 16 sits in slot 5. Emptying a slot breaks every probe sequence that passed through it.

**(g)** **Lazy deletion with a tombstone**: mark slot 3 "deleted" instead of empty. Search skips tombstones (keeps probing), insert may reuse them. (The other fix, from algs4: after emptying the slot, re-insert every key in the rest of the cluster.)

**(h)** **Primary clustering**: in linear probing a collision puts the key at the end of the cluster, so big clusters grow faster (a big cluster is a big target). Quadratic probing jumps 1, 4, 9, … away from the home slot, so keys that collide don't pile onto one contiguous run.

**(i)** Separate chaining, m = 5, h(k) = k mod 5. The TA review **appends** each key to the end of its chain:

| chain | 0 | 1 | 2 | 3 | 4 |
|---|---|---|---|---|---|
| keys (in insertion order) | 15 | 11 → 16 | 12 | 13 → 3 | 4 → 9 |

(With the slides' `add` at the head each chain is reversed: 16 → 11, 3 → 13, 9 → 4. Either is right if you say which.)

**(j)** α = 8 / 5 = **1.6**: on average 1.6 keys per chain, so an unsuccessful search looks at about 1.6 nodes. Above 1 is fine for chaining; it says when to grow the array (keep it near a small constant).

**(k)** (The question says "the keys in (h)"; it means (i).) No problem: 3 is unlinked from chain 3, and 16 is found in chain 1 as before. Chaining needs no tombstones — deleting from one chain never affects a search in another, and in the same chain the list stays linked.

**(l)** Uniform hashing with α kept constant: **O(1) average** for search and insert in both (expected 1 + α nodes with chaining; constant probes for α ≤ ½ with probing). Worst case O(n) for both.

**(m)** Primary clustering (above), made worse by a high load factor. Fixes: keep α ≤ ½ by resizing; quadratic probing or double hashing; a better hash function.

### 11.2 Q1, the scratch-page hints

The sample's scratch page has three notes from the TAs: *try the insertions with quadratic probing, h(x, i) = h(x) + i²; try deletion with linear probing vs separate chaining; delete 15, insert 5, search for 5*. Those are the variants they expect.

**Quadratic probing**, same keys, m = 13: everything lands as before except 16: h = 3 taken, 3 + 1 = 4 taken, 3 + 4 = **7**.

| slot | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| key | 13 | | 15 | 3 | 4 | | | 16 | | 9 | | 11 | 12 |

**Delete 15, insert 5, search 5.**

- *Linear probing*: slot 2 becomes a tombstone †. 5 hashes to 5, which holds 16, so it goes to 6. Search 5: slots 5, 6 → found.
- *Quadratic probing*: slot 2 becomes †. 5 hashes to 5 (empty here) → slot 5. Search 5 → found at once.
- *Separate chaining* (m = 5): 15 is unlinked from chain 0, so chain 0 is empty; 5 mod 5 = 0 → chain 0 = [5]. Search 5 walks chain 0 → found.

The lesson the hint is after: with probing, *what you remove leaves a mark* (the tombstone) that later searches must step over and later inserts may reuse; with chaining nothing is left behind.

### 11.3 Q2. Graphs, BFS and DFS

graph.txt (one undirected edge per line): 3-1, 4-2, 1-4, 0-5, 3-4, 4-5, 1-0.

**(a)** The TA review lists each vertex's neighbors in increasing order:

| v | adj[v] |
|---|---|
| 0 | 1, 5 |
| 1 | 0, 3, 4 |
| 2 | 4 |
| 3 | 1, 4 |
| 4 | 1, 2, 3, 5 |
| 5 | 0, 4 |

Every edge appears twice (14 entries for 7 edges). Built with the slides' `addEdge` at the head, the lists follow the file in reverse: 1: 0, 4, 3; 3: 4, 1; 4: 5, 3, 1, 2; 5: 4, 0. Say which you used.

**(b)** Dense: the number of edges is close to the maximum V(V − 1)/2 (order V²). Sparse: close to V (each vertex has a few neighbors).

**(c)** Adjacency matrix for dense graphs (V² space is used anyway, O(1) edge test); adjacency lists for sparse graphs (V + E space, iterate only real neighbors).

**(d)** **Sparse** (road maps, the web, social networks: each vertex has few neighbors compared with V).

**(e)** BFS from 0 (increasing lists): dequeue 0 → set 1, 5 (distance 1, edge from 0); dequeue 1 → 0 marked, set 3, 4 (distance 2, edges 1→3, 1→4); dequeue 5 → nothing new; dequeue 3 → nothing new; dequeue 4 → set 2 (distance 3, edge 4→2); dequeue 2 → nothing new. In the TA's table every distTo starts at INF and is crossed out once:

| V | edgeTo | distTo |
|---|---|---|
| 0 | – | 0 |
| 1 | 0→1 | ~~INF~~ 1 |
| 2 | 4→2 | ~~INF~~ 3 |
| 3 | 1→3 | ~~INF~~ 2 |
| 4 | 1→4 | ~~INF~~ 2 |
| 5 | 0→5 | ~~INF~~ 1 |

**(f)** DFS from 0 (increasing lists): dfs(0) → 1 → dfs(1): 0 marked, → 3 → dfs(3): 1 marked, → 4 → dfs(4): 1, → 2 → dfs(2): 4 marked, return; 3 marked, → 5 → dfs(5): 0, 4 marked, return; all return. Visit order 0, 1, 3, 4, 2, 5.

| V | marked | edgeTo |
|---|---|---|
| 0 | T | – |
| 1 | T | 0→1 |
| 2 | T | 4→2 |
| 3 | T | 1→3 |
| 4 | T | 3→4 |
| 5 | T | 4→5 |

With the slides' head-built lists instead, DFS goes 0 → 1 → 4 → 5, back to 4 → 3, then 2: edgeTo 1 = 0→1, 4 = 1→4, 5 = 4→5, 3 = 4→3, 2 = 4→2. BFS gives the same table either way here. Switch between DFS and BFS in the demo:

```viz graph-search
{"title": "Sample final Q2: graph.txt, lists in increasing order", "edges": "3-1, 4-2, 1-4, 0-5, 3-4, 4-5, 1-0", "adj": "sorted", "layout": "3:0,0 4:2,0 5:4,0 1:0,1 2:2,1 0:1,2", "interactive": true}
```

**(g)** BFS: **queue**. **(h)** DFS: **stack** (the recursion's call stack, or an explicit one).

**(i)** **Yes** (the TA answer) — a queue can be implemented with stacks, specifically **two** of them. With *one* stack it can't: a stack is LIFO, so the vertex taken next would be the newest, not the oldest, and BFS would stop visiting in distance order (it would behave like DFS). With two stacks it works — the classic queue from two stacks (push onto `in`; to dequeue, if `out` is empty move everything from `in` to `out`, then pop `out`): each vertex is moved at most twice, so enqueue/dequeue are **amortized O(1)** and BFS stays O(V + E).

### 11.4 Q3. Shortest paths

The digraph: 0→1 (1), 0→2 (7), 1→3 (9), 1→4 (3), 1→5 (15), 2→4 (4), 3→4 (10), 3→5 (5), 4→5 (3).

**(a) Write a graph.txt that could have been used to generate this adjacency list efficiently.** The TA answer: V, then E, then one `source destination weight` line per edge, **grouped by source vertex** in adjacency-list order:

```text
6
9
0 1 1.0
0 2 7.0
1 3 9.0
1 4 3.0
1 5 15.0
2 4 4.0
3 4 10.0
3 5 5.0
4 5 3.0
```

Why this is "efficient": V and E up front let the program allocate the vertex array once (no resizing) and know how many lines to read; the edges come in adjacency-list order, so the parser adds each one once to adj[source] — O(1) per line, O(V + E) total, no searching or re-sorting. (If `addEdge` inserts at the head, as in the slides' code, each vertex's list comes out in the reverse of the file's order.)

**(b) Dijkstra from 0.** Delete order: 0 (0), 1 (1), 4 (4), 2 (7), 5 (7), 3 (10).

| Vertex | distTo[] | edgeTo[] |
|---|---|---|
| 0 | 0 | – |
| 1 | 1 | 0→1 |
| 2 | 7 | 0→2 |
| 3 | 10 | 1→3 |
| 4 | 4 | 1→4 |
| 5 | ~~16~~ 7 | ~~1→5~~ 4→5 |

Deleting 1 relaxes 1→5 (16), 1→3 (10), 1→4 (4); deleting 4 relaxes 4→5 to 7. Later relaxations (2→4: 11, 3→5: 15, 3→4: 20) don't improve anything. (2 and 5 tie at 7; either may come out first.)

**(c)** 0 → 1 → 4 → 5, distance **7** (follow edgeTo back from 5: 4→5, 1→4, 0→1).

**(d)** **No.** Strongly connected means every vertex can reach every other. No edge enters 0, so nothing can reach 0; and 5 has no outgoing edges, so 5 reaches nothing.

**(e) Can we use a hash table to hold the adjacency list?** Yes: a hash table whose **key is the vertex** and whose **value is that vertex's list of edges** (e.g. `unordered_map<int, list<DirectedEdge>>`). It's useful when vertices aren't 0 … V − 1 (names, sparse ids, vertices added on the fly); adj(v) is then an O(1) average lookup instead of an O(1) array index. It must map each key to its *own* list: a separate-chaining table whose chains held edges directly would mix the neighbors of vertices that collide. With vertex ids 0 … V − 1 a plain array is simpler and faster.

**(f)** A **hash table** (symbol table) from intersection name to integer id — O(1) average lookup — plus an array from id back to name (algs4's "symbol graph"). A balanced BST (LLRB) also works, O(log V), and keeps names sorted.

**(g)** Change 1→3 to −3 and make every edge undirected: the same 9 connections drawn without arrows (0-1 1, 0-2 7, 1-3 −3, 1-4 3, 1-5 15, 2-4 4, 3-4 10, 3-5 5, 4-5 3).

**(h) Bellman-Ford on the undirected graph.** An undirected edge with weight −3 is a **negative cycle**: 1 → 3 → 1 costs −6. Every pass keeps lowering distances (pass 1 already takes distTo[1] from 1 to −5 through 1→3→1), the 6th pass (V = 6) still changes values, so Bellman-Ford reports a negative cycle: **there are no shortest paths**. Write a few passes to show the drop, then state this. (The TA review converts each undirected edge u-v into u→v and v→u first, then runs Bellman-Ford "anyway, just to confirm".)

Relaxing each vertex's edges in increasing order of the other end, the passes go:

| v | init | pass 1 | pass 2 | pass 3 | pass 4 | pass 5 |
|---|---|---|---|---|---|---|
| 0 | 0 | 0 | −4 | −10 | −16 | −22 |
| 1 | ∞ | −5 | −11 | −17 | −23 | −29 |
| 2 | ∞ | 7 | 2 | −4 | −10 | −16 |
| 3 | ∞ | −2 | −8 | −14 | −20 | −26 |
| 4 | ∞ | 4 | −2 | −8 | −14 | −20 |
| 5 | ∞ | 3 | −3 | −9 | −15 | −21 |

Even the source drops (from pass 2 on, through 1→0): on a negative cycle nothing is safe. Pass 1 matches the TA's table exactly. Their later columns differ (vertex 0 stays at 0; vertex 2 goes 7, 5, 3, 1, −1), and those values can't come from any single edge order: after pass 1, distTo[2] can only drop through 4→2, which needs distTo[4] + 4, and their distTo[4] never falls below 2 in pass 2. Every column keeps dropping after pass V − 1 = 5, so the conclusion — a negative cycle, no shortest paths — is the same either way.

```viz shortest-path
{"title": "Sample Q3 (g)–(h): undirected, 1-3 = −3", "edges": "0-1:1, 0-2:7, 1-3:-3, 1-4:3, 1-5:15, 2-4:4, 3-4:10, 3-5:5, 4-5:3", "algo": "bellman-ford", "detail": "pass", "layout": "0:1,1 1:2.5,0 5:5,0 3:3.5,1 2:0,2.5 4:3.5,2.5"}
```

> 💡 **Key Insight**: If the question meant only the −3 change (directed), Bellman-Ford finishes in one pass with distTo = 0, 1, 7, −2, 4, 3 (5 via 3→5) — the second demo in [§7.4](#74-bellman-ford). Write both if the wording is unclear: it shows you saw the trap.

### 11.5 Q4–Q5. True/false and short answers

**Q4. True or False** (positive weights where stated).

| | Statement | Answer | Why |
|---|---|---|---|
| a | Relaxing v → w in Bellman-Ford can leave distTo[w] unchanged, decrease it, or increase it | **False** | relax only assigns when the new distance is smaller: never increases |
| b | Different SP algorithms from the same s give the same distTo[] | **True** | the shortest *distance* is unique |
| c | ... the same edgeTo[] | **False** | two different paths can tie; algorithms may pick different ones |
| d | ... the same edgeTo[] when all edge weights are distinct | **False** | distinct edges can still give equal path sums (1 + 4 = 2 + 3) |
| e | Dijkstra cannot handle graphs with negative weights | **True** | it may finalize a vertex too early ([§7.3](#73-dijkstras-algorithm)) |

**Q5. Short answers** (in V and E).

| | Question | Answer |
|---|---|---|
| a | Iterations over all edges in Bellman-Ford; worst-case time | **V − 1** passes (V with the negative-cycle check); **O(E·V)** |
| b | What do you know after DFS from s; worst-case time | which vertices are **reachable** from s (marked) and **a path** to each (edgeTo; in an undirected graph, s's connected component); **O(V + E)** |
| c | A star: A joined to every other vertex, no other edges. Space as a matrix / as lists | matrix **O(V²)**; lists **O(V)**: V − 1 edges, 2(V − 1) list entries + V heads |
| d | "Is u → v an edge?": matrix vs lists | matrix **faster**: O(1) vs O(degree(u)), up to O(V) |
| e | "Does u have any outgoing edge?": matrix vs lists | matrix **slower**: scan row u, O(V), vs check whether adj[u] is empty, O(1) |

### 11.6 Q8. Binary search trees

> Write a recursive static method `countSumInRange` that takes the root of a BST and returns the sum of the nodes in [low, high]. For the tree 39 (21 (14 (–, 18)), 77 (60, 84)), low = 14, high = 30 returns 53. Full points for efficient solutions.

"Efficient" means **prune with the BST order**: if a node is below `low`, its whole left subtree is too — go right only; if above `high`, go left only. Then the cost is O(h + k) (h = height, k = keys in range) instead of O(n).

```cpp
// Sample final Q8: sum of the items in [low, high]
static int countSumInRange(Node* root, int low, int high) {
    if (root == nullptr) return 0;
    if (root->item < low)                  // whole left subtree < low too
        return countSumInRange(root->right, low, high);
    if (root->item > high)                 // whole right subtree > high too
        return countSumInRange(root->left, low, high);
    return root->item
         + countSumInRange(root->left, low, high)
         + countSumInRange(root->right, low, high);
}
```

On the sample tree: 39 > 30 → go left; 21 in range → 21 + left + right; 14 in range → 14 + (18 in range → 18); 21's right is empty. 21 + 14 + 18 = **53**. With [50, 80] it returns 60 + 77 = 137.

### 11.7 Q9. Sorting/searching costs

> A phone book with lots of searches, plus additions and deletions: sorted ArrayList vs BST (vs LLRB) of `ComparableAssociation<String, Integer>`. Worst-case Big-O in n.

| | Sorted ArrayList | BST | LLRB |
|---|---|---|---|
| find | **O(log n)** — binary search | **O(n)** — a degenerate (path) tree | **O(log n)** — height ≤ 2 lg n |
| add, keeping it sorted | **O(n)** — find the spot in O(log n), but shifting is O(n) | **O(n)** — walk the path, then O(1) to attach | **O(log n)** — descent plus O(1) fix-ups per level |

(A hash table would make find/add O(1) on average but loses the sorted order — that's why the question picks ordered structures.)

### 11.8 Q10. Choosing a data structure

Choices: (0) stack, (1) queue, (2) binary tree, (3) BST, (4) binary heap, (5) hash table.

| | Situation | Choice | Why |
|---|---|---|---|
| a | School directory: print every student sorted by name, and search for a student | **3, BST** | in-order traversal prints sorted in O(n); search O(log n) when balanced (LLRB). A hash table searches faster but can't print in order without sorting |
| b | Look up whether a user is free or paid by user name | **5, hash table** | exact-match lookup by key, O(1) average; no ordering needed |
| c | Printer that prints the document with the fewest pages first | **4, binary heap** | a min-priority queue keyed by page count: insert and delMin O(log n) |
| d | AI for a 2-player game, 2 moves per turn, track what can be played in each position | **2, binary tree** | a game tree: each position has two children (the two moves), levels alternate players |
| e | Text editor: undo any number of commands | **0, stack** | the last command is undone first (LIFO) |

More of the same, likely as replacements: "process requests in arrival order" → queue; "find whether a word was seen before" → hash table; "always remove the earliest deadline" → min-heap; "find all keys between two values" → BST (range search); "shortest route between intersections" → graph + Dijkstra (min-heap); "fewest hops" → graph + BFS (queue).

---

## 12. Homework, Quizzes and Lecture Activities

### 12.1 HW 6 problem 1

**(a) Given a pointer to the root of a structure made of `Node`s, how do we determine if it's a binary tree?** Traverse it (pre-order or level order) and keep a set of visited node addresses; if any node is reached twice there is a cycle or a shared child, so it is not a tree. Each `Node` has at most two child pointers, so "binary" is guaranteed by the type. O(n) time, O(n) space for the set (`isTree` above).

**(b) How do we determine if a binary tree is full?** Every node has 0 or 2 children: recursively reject a node with exactly one child (`isFull`). O(n).

**(c) How do you verify max-heap ordering? Is it sufficient for a max-heap?** Check every node is ≥ its children (`isMaxHeapOrdered`), O(n). **Not sufficient**: a heap must also be a **complete** binary tree (every level full except the last, filled left to right), or it can't live in an array with children at 2i and 2i + 1. The sample tree is neither ordered nor complete; a path 9 → 8 → 7 down the left is ordered but not complete.

### 12.2 HW 6 problem 2

**(a) Does the choice of heap construction affect heap sort's worst case?** No. Bottom-up construction is O(n) and top-down is O(n log n), but the sortdown phase does n delMax operations at O(log n) each — O(n log n) — which dominates either way. Worst case stays **O(n log n)**; bottom-up only saves a constant factor.

**(b) Insert O(log n), median O(1), remove median O(log n).** Two heaps:

- a **max-heap `lo`** with the smaller half, a **min-heap `hi`** with the larger half;
- invariant: every key in lo ≤ every key in hi, and |lo| = |hi| or |lo| = |hi| + 1.
- **insert(x)**: push into lo if x ≤ lo.top(), else into hi; if a heap got too big, move its top to the other. A constant number of heap operations: O(log n).
- **median()**: odd n → lo.top(); even n → (lo.top() + hi.top()) / 2. O(1).
- **removeMedian()**: odd n → pop lo; even n → the median is an average, not a stored key, so state an assumption — e.g. remove the lower middle, lo.top() — then rebalance. O(log n).

```cpp
#include <iostream>
#include <queue>
#include <vector>
#include <functional>

class MedianHeap {
public:
    void insert(int x) {                        // O(log n)
        if (lo_.empty() || x <= lo_.top()) lo_.push(x);
        else hi_.push(x);
        rebalance();
    }
    double median() const {                     // O(1)
        if (lo_.size() > hi_.size()) return lo_.top();
        return (lo_.top() + hi_.top()) / 2.0;
    }
    void removeMedian() {                       // O(log n)
        lo_.pop();         // odd: the median; even: the lower middle
        rebalance();
    }
private:
    std::priority_queue<int> lo_;               // max-heap, smaller half
    std::priority_queue<int, std::vector<int>,
                        std::greater<int>> hi_; // min-heap, larger half
    void rebalance() {               // keep |lo| == |hi| or |hi| + 1
        if (lo_.size() > hi_.size() + 1) {
            hi_.push(lo_.top());
            lo_.pop();
        } else if (hi_.size() > lo_.size()) {
            lo_.push(hi_.top());
            hi_.pop();
        }
    }
};

int main() {
    MedianHeap m;
    for (int x : {5, 1, 9, 3, 7, 2}) m.insert(x);   // 1 2 3 5 7 9
    std::cout << m.median();                        // (3 + 5) / 2
    m.removeMedian();                               // removes 3
    std::cout << ' ' << m.median() << '\n';         // 1 2 5 7 9
}
```

Output:

```text
4 5
```

**(c) Heap sort with delete-2max.** (i) The two largest values are the **root** (a[1]) and the **larger of the root's two children** (a[2] or a[3]) — the second largest must be a child of the largest, since every other key has a larger ancestor below the root. (ii) Swap them with the **last two** heap elements, a[n] and a[n − 1] (they go to the end, which is where heap sort keeps the sorted part), and shrink n by 2. (iii) Reheapify: **sink the child position first, then sink the root** — sink assumes both subtrees below are already heaps, so the lower broken spot must be fixed first. Each sink is O(log n). Edge case: when the second max sits at n or n − 1 (n ≤ 3), just order the last elements directly. Example on 90 80 70 50 60 30 20 10 40: remove 90 and 80, giving 40 10 70 50 60 30 20 → sink position 2 (10 ↔ 60) → sink the root (40 ↔ 70) → **70 60 40 50 10 30 20**.

### 12.3 HW 7

**1. Insert ascending vs descending keys into an LLRB: what's different about the height, and why?** Ascending inserts keep the tree **perfectly balanced**: the height is exactly ⌊lg n⌋ (1 … 15 gives height 3, a perfect tree at 2ᵏ − 1 keys). Descending inserts give a **taller** tree (1 … 14 ascending: height 3; descending: 5; 1 … 30: 4 vs 7). The black height is the same in both — both are legal 2-3 trees — but the BST height also counts red links. With ascending keys each new key goes to the far right, is rotated left at once, and the flips push middle keys up evenly. With descending keys each new key lands at the bottom of the **left spine**, where 3-nodes (left-leaning red links) pile up along one path, so that path has the most red links. The height is still ≤ 2 lg n.

**2a. What does a color flip do logically in the 2-3 tree?** It **splits a temporary 4-node**: a node with two red children is a 4-node (three keys glued). (i) The two red links become black: the left and right keys become separate 2-nodes. (ii) The link to the middle key becomes red: the middle key moves up and joins its parent's node — exactly the "push the middle key up" of a 2-3 split.

**2b. How do rotations keep symmetric order?** A rotation only re-hangs one subtree between two nodes whose order it already respects. rotateLeft(h) with x = h→right: the keys in x's left subtree are between h and x; after the rotation they become h's right subtree — still right of h and left of x. The in-order sequence is unchanged. Example: h = 20, x = 40, x→left = 30 (from the default `rb-rotation` demo): before, in-order is 10 20 30 40 50; after rotateLeft, 40 is the root, 20 its left child with 30 as 20's right child: still 10 20 30 40 50.

**3. Can a red-black tree lean right instead?** Yes — the mirror image (a right-leaning RB tree) is equally valid: it's still a one-to-one encoding of 2-3 trees. The same three operations are needed, mirrored: rotateRight when the left link is red and the right isn't, rotateLeft when right and right-right are red, flipColors unchanged. The definition changes "red links lean left" to "red links lean right"; get, the black-balance rule and the O(log n) bounds are the same.

### 12.4 Quiz 4: traversals, heaps, heap sort

Quiz 4 Ver A (Winter 2026), from the Final Prep folder with its official solution. Its first question, on quicksort, is no longer on the final ([§1](#1-scope-and-format)); the other three are.

**Q2. Heap sort. (a)** For a 1-indexed array heap, write the index formulas for the parent, left child and right child of node i. **(b)** At what index does the optimized (bottom-up) heap construction start sinking, for n elements? **(c)** Its worst-case time? **(d)** If you use a **min**-heap for heap sort, in what order does the array end up, left to right?

<details>
<summary>Solution</summary>

**(a)** parent = i / 2 (integer division), left = 2i, right = 2i + 1. **(b)** n / 2, the last node that has a child. **(c)** O(n). **(d)** **Largest to smallest**: sortdown swaps the root, now the minimum, to the end of the shrinking heap, so the smallest keys collect at the right.

</details>

**Q3. Trees.** Pre-order: 50, 36, 17, 2, 0, 3, 28, 30, 1. In-order: 2, 17, 0, 36, 3, 50, 30, 28, 1. Reconstruct and draw the binary tree. What is the order of a pre-order and of an in-order traversal?

<details>
<summary>Solution</summary>

Pre-order is **root, left, right**: its first key is the root. In-order is **left, root, right**: the root splits it into the left and right subtrees.

- Root **50**. In-order left of 50: 2, 17, 0, 36, 3; right: 30, 28, 1.
- Left part, pre-order 36, 17, 2, 0, 3: root **36**; in-order 2, 17, 0 | 36 | 3 → left subtree rooted at **17** (children **2**, **0**), right child **3**.
- Right part, pre-order 28, 30, 1: root **28**; in-order 30 | 28 | 1 → children **30**, **1**.

```text
          50
        /    \
      36      28
     /  \    /  \
   17    3  30   1
  /  \
 2    0
```

(It is not a BST — 0 is right of 17 — so the in-order sequence isn't sorted; the method doesn't need it to be.)

</details>

**Q4. Heap.** From the array 50, 36, 17, 2, 0, 3, 28, 30, 1, show the max-heap built with the optimized construction. Then call delete max: draw the initial exchange, then the final heap.

<details>
<summary>Solution</summary>

n = 9, sink k = 4, 3, 2, 1. k = 4: 2 vs children 30, 1 → swap with 30. k = 3: 17 vs 3, 28 → swap with 28. k = 2: 36 ≥ 30, 0 → stays. k = 1: 50 ≥ 36, 28 → stays.

Heap: **50 36 28 30 0 3 17 2 1**.

delMax: exchange a[1] ↔ a[9] → 1 36 28 30 0 3 17 2 | 50 (the official solution accepts the 50 at index 9 drawn or not). n = 8, sink the 1: swap with 36, then with 30, then with 2 → **36 30 28 2 0 3 17 1**.

```viz binary-heap
{"title": "Quiz 4 Q4: bottom-up construction, then delMax", "heap": "50, 36, 17, 2, 0, 3, 28, 30, 1", "ops": "heapify(); delMax()"}
```

</details>

### 12.5 Quiz 5 (Ver B, 11/20/26): BST and LLRB

Quiz 5 (mean 78%) is the only quiz on the post-midterm search trees, so its question types are the likeliest LLRB questions on the final. No official solution was posted; every answer below was checked by running the LLRB code.

**Q1. (a)** Label the nodes of this binary tree with the numbers {2, 23, 8, 33, 21, 19, 41} so that it is a legal BST. **(b)** Then label each edge R or B (red or black) to make it a legal left-leaning red-black tree.

```viz binary-tree
{"title": "The tree to label", "tree": "*, *, *, *, *, -, *, -, -, *", "figure": true}
```

<details>
<summary>Solution</summary>

**(a)** An in-order walk visits the nodes in sorted order, so give them 2, 8, 19, 21, 23, 33, 41 in in-order: root **23**; left child **8** with children **2** and **21**, and **19** as 21's left child; right child **41** with left child **33**.

**(b)** Right links must be black: 23–41 and 8–21. Then every root-to-null path needs the same number of black links. 41's empty right side has 1 (23–41), so 41–33 must be **R**; 21's empty right side has 23–8 plus 8–21, so 23–8 must be **R**; then 8–2 must be **B** and 21–19 **R**.

| edge | 23–8 | 23–41 | 8–2 | 8–21 | 21–19 | 41–33 |
|---|---|---|---|---|---|---|
| color | **R** | B | B | B | **R** | **R** |

No node touches two red links, and every path to null has one black link.

```viz llrb
{"title": "Quiz 5 Q1: the answer, checked", "tree": "23, *8, 41, 2, 21, *33, -, -, -, *19", "ops": "check()"}
```

</details>

**Q2.** A left-leaning red-black BST on the keys A–Z (red = red link, dashed = color not shown):

```viz llrb
{"title": "Quiz 5 Q2: red links in red, dashed = color not shown", "tree": "O, *F, ?, B, L, ?S, Z, A, D, *J, M, ?Q, ?T, *Y, -, -, -, *C, -, I, K, -, -, *P, -, -, -, -, -, -, -, -, -, -, -, -, -, -, -, *H", "figure": true}
```

**(a)** Circle all keys (one or more) that could be in the node labeled "?" (the right child of O). **(b)** Which of P, Q, S, Z, T, Y **must** be red (the link between it and its parent is red)? **(c)** How many rotateLeft, rotateRight and flipColors operations does inserting each of **E**, **N**, **G** into the original tree use (always starting from the original LLRB)? **(d)** What is the equivalent 2-3 tree operation when we initially insert a value into an LLRB? **(e)** What is the equivalent 2-3 operation of a color flip?

<details>
<summary>Solution</summary>

**(a)** **U, V, W, X.** The "?" is in O's right subtree, so it is > O; its left subtree holds P, Q, S, T, so it is > T; its right subtree holds Y and Z, so it is < Y.

**(b)** **P, S, Y.** Count black links on every path to null. O's left side has 2 everywhere (O–F is red). On the right, O–? is a right link, so black (1). ?–Z is right, black (2), so Z–Y must be red (Z's empty right side already has 2). S–T is a right link, black; T's null needs 2 in total, so ?–S must be **red**; then S–Q must be black (Q's empty right side: O–?, S–Q = 2), and Q–P red. Q, Z and T are black.

**(c)** With ? = U (any of U–X gives the same counts):

| | E | N | G |
|---|---|---|---|
| flipColors() | 1 | 0 | 3 |
| rotateLeft() | 1 | 1 | 1 |
| rotateRight() | 0 | 0 | 3 |

- **E** goes right of D, red. D now has two red children → **flip** (D's link turns red). At B the red link now leans right → **rotateLeft(B)**: D moves up and takes B's black link. Done.
- **N** goes right of M, red → **rotateLeft(M)**. Done.
- **G** goes left of H, so I has two left reds in a row (H, G) → **rotateRight(I)**, **flip(H)**. Now H's link is red under J, and J's link is red under L → **rotateRight(L)**, **flip(J)**. J's link is now red on F's right → **rotateLeft(F)**. Then O has two left reds in a row (J, F) → **rotateRight(O)**, **flip(J)**, and the root is colored black: the tree grows one level (black height 2 → 3).

**(d)** Adding the key to an **existing leaf node** of the 2-3 tree: the new node is red, so it is glued into its parent's node, turning a 2-node into a 3-node or a 3-node into a temporary 4-node. (A new 2-3 node is never created at the bottom.)

**(e)** **Splitting a temporary 4-node**: the left and right keys become separate 2-nodes (their links turn black) and the middle key moves up into the parent node (its link turns red).

```viz llrb
{"title": "Quiz 5 Q2 (c): insert G into the original tree (? = U)", "tree": "O, *F, U, B, L, *S, Z, A, D, *J, M, Q, T, *Y, -, -, -, *C, -, I, K, -, -, *P, -, -, -, -, -, -, -, -, -, -, -, -, -, -, -, *H", "ops": "check(); put(G)"}
```

Change `put(G)` to `put(E)` or `put(N)` (the ✎ button) for the other two.

</details>

**Q3. (a)** Finish `findBST`, which finds the node holding `item` in the BST:

```cpp
BinaryTree::Node* BinaryTree::findBST(Node* x, int item) const {
    if (!x) ______;
    if (item == x->item) ______;
    if (item < x->item) ______;
    ______;
}
```

**(b)** Can a BST with 9 nodes satisfy max-heap order? If so, under what condition? If not, why?

<details>
<summary>Solution</summary>

**(a)** Lab 5's `findBST`:

```cpp
BinaryTree::Node* BinaryTree::findBST(Node* x, int item) const {
    if (!x) return nullptr;
    if (item == x->item) return x;
    if (item < x->item) return findBST(x->left, item);
    return findBST(x->right, item);
}
```

**(b)** **Yes, only if no node has a right child.** A right child must be larger than its parent (BST order) and smaller (heap order), which is impossible, so every node may have only a left child: the tree is a path going down to the left, with keys decreasing — for example 9, 8, 7, …, 1. Height 8, so search is O(n). (If "heap" also means a heap's shape, a complete tree, then no: a complete tree with 9 nodes has right children.)

</details>

### 12.6 Lecture 17 activities

The posted solution slides agree with every answer in [Lecture 17 §14](lec-17.en-US.md#14-in-class-activities-with-solutions) (all with adjacency lists in increasing order). The results to remember:

| Activity | Official answer |
|---|---|
| 1. DFS from 0, undirected (edges 0-2, 0-4, 0-5, 1-4, 1-5, 2-3, 2-4, 4-5) | every vertex is connected to 0; edgeTo: 1 ← 4, 2 ← 0, 3 ← 2, 4 ← 2, 5 ← 1; path 0 → 2 → 4 → 1 |
| 2. DFS from 0 on the digraph 0: 3 · 1: 6 · 2: 4 · 3: 1 5 · 4: 2 7 · 5: 6 7 · 6: 2 7 | edgeTo: 1 ← 3, 2 ← 6, 3 ← 0, 4 ← 2, 5 ← 3, 6 ← 1, 7 ← 4 |
| 3. BFS from 0 on Activity 1's graph | marked in order 0, 2, 4, 5, 3, 1; edgeTo: 1 ← 4, 2 ← 0, 3 ← 2, 4 ← 0, 5 ← 0; distTo 1 = 2, 2 = 1, 3 = 2, 4 = 1, 5 = 1; shortest path 0 → 4 → 1 |
| 4. BFS from 0 on the digraph 0: 2 4 · 1: 2 5 6 · 2: 5 · 3: 5 · 4: 7 · 7: 6 | visit order 0, 2, 4, 5, 7, 6; 1 and 3 stay unmarked; distTo 2 = 1, 4 = 1, 5 = 2, 7 = 2, 6 = 3 |
| 5. Is a digraph strongly connected? | DFS/BFS from any s must reach every vertex (s reaches all); reverse the edges and search from s again, which must also reach all (all reach s); O(V + E) |

The slides' tables write edgeTo as the parent vertex (1 ← 4 is "4"); the TA review writes the edge (4→1). Both carry the same information.

### 12.7 Lecture 18 activities and HW 8 problem 6

**Activity 1: Run Dijkstra's algorithm from vertex 0** and fill in distTo[] and edgeTo[].

```viz shortest-path
{"edges": "0->1:8, 0->3:5, 0->2:2, 1->5:13, 3->1:2, 3->5:6, 2->3:2, 2->4:5, 3->4:1, 3->6:3, 4->6:1, 5->7:3, 5->6:2, 6->7:6", "layout": "0:0,1.2 1:1.5,0 3:2.5,1.2 2:1.5,2.4 5:3.6,0 4:3.6,2.4 7:5,0.6 6:5,1.8", "figure": true}
```

<details>
<summary>Solution</summary>

Delete order (distance): 0 (0), 2 (2), 3 (4), 4 (5), 1 (6), 6 (6), 5 (10), 7 (12). The official table, with the values the run overwrote crossed out:

| v | distTo[] | edgeTo[] |
|---|---|---|
| 0 | 0 | – |
| 1 | ~~8~~ 6 | ~~0→1~~ 3→1 |
| 2 | 2 | 0→2 |
| 3 | ~~5~~ 4 | ~~0→3~~ 2→3 |
| 4 | ~~7~~ 5 | ~~2→4~~ 3→4 |
| 5 | 10 | 3→5 |
| 6 | ~~7~~ 6 | ~~3→6~~ 4→6 |
| 7 | 12 | 6→7 |

The shortcuts come through 2 and 3: 0 → 2 → 3 (4) beats 0 → 3 (5), and 3 then improves 1, 4 and 6. 1 and 6 tie at 6 (either may be deleted first). 1→5 (19), 5→7 (13) and 5→6 (12) improve nothing.

```viz shortest-path
{"title": "Lecture 18 Activity 1: Dijkstra from 0", "edges": "0->1:8, 0->3:5, 0->2:2, 1->5:13, 3->1:2, 3->5:6, 2->3:2, 2->4:5, 3->4:1, 3->6:3, 4->6:1, 5->7:3, 5->6:2, 6->7:6", "algo": "dijkstra", "path": 7, "layout": "0:0,1.2 1:1.5,0 3:2.5,1.2 2:1.5,2.4 5:3.6,0 4:3.6,2.4 7:5,0.6 6:5,1.8"}
```

</details>

**Activity 2: What is the time complexity of Dijkstra's? Why can't Dijkstra's handle negative edges?**

<details>
<summary>Solution</summary>

O(E log V) with a binary-heap PQ (O(E log V + V log V) in general; V delMins and up to E decrease-keys, each O(log V)); O(V) extra space. It can't handle negative edges because it finalizes a vertex when it leaves the PQ; a negative edge found later could still shorten that vertex's path (example in [§7.3](#73-dijkstras-algorithm)).

</details>

**Activity 3: Run Bellman-Ford from vertex 1.** Edges, in the order given (`from to weight`): 1 2 10 · 3 2 1 · 3 4 1 · 4 5 3 · 5 6 −1 · 7 6 −1 · 8 7 1 · 1 8 8 · 7 2 −4 · 2 6 2 · 6 3 −2 · 9 5 −10 · 9 4 7.

```viz shortest-path
{"edges": "0->1:10, 2->1:1, 2->3:1, 3->4:3, 4->5:-1, 6->5:-1, 7->6:1, 0->7:8, 6->1:-4, 1->5:2, 5->2:-2, 8->4:-10, 8->3:7", "names": "1 2 3 4 5 6 7 8 9", "layout": "0:1,0 1:2.6,0 2:3.6,1 3:3.6,2.2 4:2.6,3.2 5:1,3.2 6:0,2.2 7:0,1 8:4.6,3.4", "figure": true}
```

<details>
<summary>Solution</summary>

The official solution relaxes the edges **in the order they are listed**, every pass. Its table after each pass (value set in that pass, with the edge that set it):

| v | pass 1 | pass 2 | pass 3 | pass 4 |
|---|---|---|---|---|
| 1 | 0 | 0 | 0 | 0 |
| 2 | 10 (1→2) | **5** (7→2) | 5 | 5 |
| 3 | 10 (6→3) | **5** (6→3) | 5 | 5 |
| 4 | ∞ | 11 (3→4) | **6** | 6 |
| 5 | ∞ | 14 (4→5) | **9** | 9 |
| 6 | 12 (2→6) | **7** (2→6) | 7 | 7 |
| 7 | ∞ | 9 (8→7) | 9 | 9 |
| 8 | 8 (1→8) | 8 | 8 | 8 |
| 9 | ∞ | ∞ | ∞ | ∞ |

Pass 4 changes nothing, so it **stops early** (V = 9 would allow 8 passes, plus the 9th check).

- The order matters inside a pass. In pass 1, 8→7 comes *before* 1→8, so 7 is still ∞ when 8→7 is relaxed and is set only in pass 2. But 2→6 and then 6→3 come after 1→2, so 6 and 3 are set in the same pass 1.
- Negative edges are fine here: there is no negative cycle. The cycle 2 → 6 → 3 → 2 costs 2 − 2 + 1 = 1.
- 9 has no incoming edge, so it stays ∞ and its −10 never matters.

Final shortest paths from 1: 2 = 5 (1 → 8 → 7 → 2), 3 = 5, 4 = 6, 5 = 9, 6 = 7, 7 = 9, 8 = 8.

The demo uses the same edge order (`order: "input"`), one step per pass:

```viz shortest-path
{"title": "Lecture 18 Activity 3: Bellman-Ford from 1", "edges": "0->1:10, 2->1:1, 2->3:1, 3->4:3, 4->5:-1, 6->5:-1, 7->6:1, 0->7:8, 6->1:-4, 1->5:2, 5->2:-2, 8->4:-10, 8->3:7", "names": "1 2 3 4 5 6 7 8 9", "algo": "bellman-ford", "order": "input", "detail": "pass", "layout": "0:1,0 1:2.6,0 2:3.6,1 3:3.6,2.2 4:2.6,3.2 5:1,3.2 6:0,2.2 7:0,1 8:4.6,3.4"}
```

</details>

**Bellman-Ford Summary: what does running one more iteration (V in total) tell us?**

<details>
<summary>Solution</summary>

Whether there is a negative cycle reachable from s. After V − 1 passes every simple shortest path is settled; if pass V still lowers some distTo, a path with V or more edges is shorter, which only a negative cycle allows. If pass V changes nothing, the distances are final.

</details>

**HW 8 problem 6: Run Dijkstra's algorithm on this weighted directed graph, starting at vertex A.**

```viz shortest-path
{"edges": "0->1:2, 0->2:7, 0->4:12, 1->3:2, 2->1:3, 2->3:1, 2->4:2, 3->5:2, 4->0:4, 4->6:7, 5->6:2, 6->3:1", "names": "A B C D E F G", "layout": "0:0,1 1:1,0 2:1.6,1.2 3:3,1.2 4:1.6,2.3 5:3,2.3 6:2.3,3.2", "figure": true}
```

<details>
<summary>Solution</summary>

Delete order (distance): A 0, B 2, D 4, F 6, C 7, G 8, E 9.

| v | distTo | edgeTo |
|---|---|---|
| A | 0 | – |
| B | 2 | A→B |
| C | 7 | A→C |
| D | 4 | B→D |
| E | ~~12~~ 9 | ~~A→E~~ C→E |
| F | 6 | D→F |
| G | 8 | F→G |

Only E is ever overwritten: A→E sets 12, then C (deleted at 7) relaxes C→E to 9. C→B (10) and C→D (8) don't improve B (2) or D (4); G→D (9) doesn't improve D; E→A and E→G come too late to matter.

```viz shortest-path
{"title": "HW 8 problem 6: Dijkstra from A", "edges": "0->1:2, 0->2:7, 0->4:12, 1->3:2, 2->1:3, 2->3:1, 2->4:2, 3->5:2, 4->0:4, 4->6:7, 5->6:2, 6->3:1", "names": "A B C D E F G", "algo": "dijkstra", "layout": "0:0,1 1:1,0 2:1.6,1.2 3:3,1.2 4:1.6,2.3 5:3,2.3 6:2.3,3.2"}
```

</details>

---

## 13. Variants to Drill

### 13.1 Hashing

- Different keys, m or probing rule; quadratic probing that **fails** with free slots left (m = 13 reaches only 7 offsets: 0, 1, 3, 4, 9, 10, 12).
- Delete → insert → search sequences that make an insert **reuse a tombstone**, and a search that must **step over** one ([§15.1](#151-m1-hashing)).
- "Which hash table can always insert without resizing?" (HW 8 problem 1, [Hashing §7.6](topic-hashing.en-US.md)): chaining yes; linear probing only while a slot is empty; cuckoo no.
- Load factors relative to 1: chaining may be > 1; probing and cuckoo < 1.
- Lab 7 code: write `find` / `remove` for linear probing with tombstones, or cuckoo `insert` ([§8.3](#83-lab-7-text-generator-hash-tables)).

### 13.2 Graphs

- **Digraphs**: `addEdge(v, w)` only adds to adj[v]; reachability is one-way. HW 8 problems 4–5 are solved in [Lecture 17 §12.1](lec-17.en-US.md).
- **Strong connectivity**: a digraph is strongly connected iff DFS from any s reaches every vertex **and** DFS from s in the *reversed* graph reaches every vertex. A vertex with no incoming (or no outgoing) edge proves "no" at once.
- **Connected components** of an undirected graph: run DFS from every unmarked vertex; each run is one component, O(V + E).
- **Edge counts** (HW 8 problem 3): undirected, no parallel edges: max V(V − 1)/2; none isolated: min ⌈V/2⌉. Digraph: max V(V − 1); none isolated: min ⌈V/2⌉ as well (an edge touches two vertices whatever its direction).
- **pathTo(t)**: follow edgeTo back from t to s and reverse. From BFS it is a shortest path in edges; from DFS just *a* path.

### 13.3 Tree code (compiled)

The same pruning pattern answers most "recursive BST method" questions; checks of shape and order follow the HW 6 questions.

```cpp
#include <iostream>
#include <climits>
#include <queue>
#include <unordered_set>
#include <algorithm>

struct Node {
    int item;
    Node* left = nullptr;
    Node* right = nullptr;
    explicit Node(int x) : item(x) {}
};

// How many keys are in [low, high]
static int countInRange(Node* t, int low, int high) {
    if (t == nullptr) return 0;
    if (t->item < low) return countInRange(t->right, low, high);
    if (t->item > high) return countInRange(t->left, low, high);
    return 1 + countInRange(t->left, low, high)
             + countInRange(t->right, low, high);
}

// Is it a BST? Every key must lie strictly inside (lo, hi)
static bool isBST(Node* t, long lo = LONG_MIN, long hi = LONG_MAX) {
    if (t == nullptr) return true;
    if (t->item <= lo || t->item >= hi) return false;
    return isBST(t->left, lo, t->item) && isBST(t->right, t->item, hi);
}

// HW 6 1b: full = every node has 0 or 2 children
static bool isFull(Node* t) {
    if (t == nullptr) return true;
    if ((t->left == nullptr) != (t->right == nullptr)) return false;
    return isFull(t->left) && isFull(t->right);
}

// HW 6 1c: max-heap ORDER only (the shape is a separate check)
static bool isMaxHeapOrdered(Node* t) {
    if (t == nullptr) return true;
    if (t->left && t->left->item > t->item) return false;
    if (t->right && t->right->item > t->item) return false;
    return isMaxHeapOrdered(t->left) && isMaxHeapOrdered(t->right);
}

// Complete: in level order, no node comes after the first null
static bool isComplete(Node* root) {
    std::queue<Node*> q;
    q.push(root);
    bool seenNull = false;
    while (!q.empty()) {
        Node* x = q.front(); q.pop();
        if (x == nullptr) { seenNull = true; continue; }
        if (seenNull) return false;
        q.push(x->left);
        q.push(x->right);
    }
    return true;
}

// HW 6 1a: a binary tree reaches no node twice (no cycle, no sharing)
static bool isTree(Node* t, std::unordered_set<Node*>& seen) {
    if (t == nullptr) return true;
    if (!seen.insert(t).second) return false;
    return isTree(t->left, seen) && isTree(t->right, seen);
}

static int height(Node* t) {                    // empty tree = -1
    if (t == nullptr) return -1;
    return 1 + std::max(height(t->left), height(t->right));
}

static void destroy(Node* t) {
    if (t == nullptr) return;
    destroy(t->left);
    destroy(t->right);
    delete t;
}

int main() {
    Node* r = new Node(39);
    r->left = new Node(21);
    r->right = new Node(77);
    r->left->left = new Node(14);
    r->left->left->right = new Node(18);
    r->right->left = new Node(60);
    r->right->right = new Node(84);
    std::unordered_set<Node*> seen;
    std::cout << countInRange(r, 14, 30) << ' ' << std::boolalpha
              << isBST(r) << ' ' << isFull(r) << ' '
              << isMaxHeapOrdered(r) << ' ' << isComplete(r) << ' '
              << isTree(r, seen) << ' ' << height(r) << '\n';
    destroy(r);
}
```

Output:

```text
3 true false false false true 3
```

> ⚠️ **Pitfall**: Checking only `left->item < item < right->item` at each node is **not** an isBST test: in 39 (21 (–, 45), …) the 45 is fine next to 21 but sits in 39's left subtree. Pass the allowed interval down, as `isBST` does.

### 13.4 LLRBs

- Insert a sequence and draw the LLRB **after each insert**, naming each rotation and flip ([§15.4](#154-m4-llrb)).
- "Which of these trees are legal LLRBs?" — check the three rules (no two reds in a row, no right-leaning red, equal black counts) plus BST order.
- Convert an LLRB to its 2-3 tree (flatten red links) and back.
- Lab 6: why the LLRB's average and maximum heights were lower than the BST's on the Knight's Tour scores ([§8.2](#82-lab-6-knights-tour-bst-vs-llrb)).

---

## 14. Code Identification Drill

The real midterm's first question showed code and asked **name it, give the worst and best case, then explain or improve it**. The final version of that question would use the post-midterm code. For each snippet below: name the function, its cost, and the follow-up.

**Snippet 1**

```cpp
while (k > 1 && pq[k/2] < pq[k]) {
    std::swap(pq[k/2], pq[k]);
    k = k/2;
}
```

<details>
<summary>Solution</summary>

**swim** (heap insert's second half). Worst O(log n) (a new maximum rises to the root), best O(1) (already ≤ its parent). Follow-up: in a *min*-heap the comparison becomes `pq[k/2] > pq[k]`; insert = append at n + 1, then swim.

</details>

**Snippet 2**

```cpp
while (2*k <= n) {
    int j = 2*k;
    if (j < n && pq[j] < pq[j+1]) j++;
    if (!(pq[k] < pq[j])) break;
    std::swap(pq[k], pq[j]);
    k = j;
}
```

<details>
<summary>Solution</summary>

**sink** (delMax, heapify, heap sort). Worst O(log n), best O(1). Follow-up: dropping `j < n &&` reads past the heap when k has only a left child; picking the *smaller* child breaks heap order (the larger child would end up below a smaller parent).

</details>

**Snippet 3**

```cpp
Node* x = h->right;
h->right = x->left;
x->left = h;
x->red = h->red;
h->red = true;
return x;
```

<details>
<summary>Solution</summary>

**rotateLeft** (LLRB). O(1) — a constant number of pointer changes. Follow-up: used when a red link leans right; it keeps symmetric order and black balance; `x->red = h->red` keeps the color of the link coming from h's parent.

</details>

**Snippet 4**

```cpp
size_t index = hash(key);
for (size_t i = 0; i < capacity_; ++i) {
    auto& slot = table_.get(index);
    if (slot.status == SlotStatus::EMPTY) return nullptr;
    if (slot.status == SlotStatus::OCCUPIED && slot.key == key)
        return &*slot.value;
    index = (index + 1) % capacity_;
}
return nullptr;
```

<details>
<summary>Solution</summary>

**find** in a linear-probing hash table with tombstones (Lab 7). Average O(1) with α ≤ ½; worst O(n) (one big cluster). Follow-up: it stops only at EMPTY and steps over DELETED slots — stopping at a tombstone loses keys; trying `(home + i * i) % capacity_` instead of the next slot gives quadratic probing.

</details>

**Snippet 5**

```cpp
double nd = distTo[v] + e.weight();
if (distTo[w] > nd) {
    distTo[w] = nd;
    edgeTo[w] = e;
}
```

<details>
<summary>Solution</summary>

**edge relaxation** (Dijkstra and Bellman-Ford). O(1) by itself (O(log V) when it also decreases a key in Dijkstra's PQ). Follow-up: distTo only decreases; whole algorithms: Dijkstra O(E log V), Bellman-Ford O(EV).

</details>

**Snippet 6**

```cpp
q.push(s); marked[s] = true;
while (!q.empty()) {
    int v = q.front(); q.pop();
    for (int w : G.adj(v))
        if (!marked[w]) {
            marked[w] = true; edgeTo[w] = v;
            distTo[w] = distTo[v] + 1; q.push(w);
        }
}
```

<details>
<summary>Solution</summary>

**BFS**. O(V + E) with adjacency lists (each vertex enqueued once, each list scanned once); O(V²) with a matrix. Follow-up: replacing the queue with a stack loses the shortest-path property; with weighted edges you need Dijkstra instead, whose "queue" is a min-PQ keyed by distance.

</details>

**Snippet 7**

```cpp
for (size_t kick = 0; kick < maxKick_; ++kick) {
    Slot& slot = table_.get(index);
    if (!slot.occupied) { /* place, ++count_, return */ }
    std::swap(currentKey, *slot.key);
    std::swap(currentValue, *slot.value);
    if (index == hash1(currentKey, capacity_)) index = hash2(currentKey, capacity_);
    else index = hash1(currentKey, capacity_);
}
rehash();
insert(currentKey, currentValue);
```

<details>
<summary>Solution</summary>

**cuckoo insert** with one table and two hash functions (Lab 7). O(1) amortized with low load factor; worst O(n) (a rehash after `maxKick_` evictions — the cycle guard). Follow-up: the evicted key moves to its *other* nest; search/delete check only two slots, O(1) worst case.

</details>

---

## 15. Predicted Final: a Mock Exam

What the comparison in [§10](#10-what-the-midterm-taught-us-sample-vs-real) suggests, question by question:

| Sample final | Most likely twist on the real final |
|---|---|
| Q1 hashing, linear probing + chaining | different keys and m; **quadratic probing** (the TAs' hint); delete → insert → search through a **tombstone**; a **cuckoo** trace (missing from the sample); load factors > 1 vs < 1; when to rehash |
| Q2 undirected BFS/DFS from graph.txt | a **digraph**, lists built at the head; another start vertex; strongly connected?; queue from two stacks |
| Q3 Dijkstra + Bellman-Ford | another graph or letters (HW 8); **why Dijkstra fails** with a concrete negative edge; what pass V tells; PQ choice and cost |
| Q4–Q5 T/F, short answers | the same facts, reworded; matrix vs lists costs |
| Q8 BST recursive method | another range/pruning method, or an LLRB question (insert trace, rotations, legal?) — the sample has none |
| Q9–Q10 costs, choose a structure | same tables with hash tables and LLRBs added |
| (new) | a **design question extending a lab** (Lab 7 or Lab 5) and "name this code" ([§14](#14-code-identification-drill)) |

The mock questions below follow that table. Try each on paper first.

### 15.1 M1. Hashing

Insert 22, 9, 35, 14, 48, 3, 61, 27 into m = 13 with h(k) = k mod 13, **(a)** with linear probing and **(b)** with quadratic probing (h(k) + i²) mod 13. **(c)** In each table delete 35, insert 74, then search for 61: list the slots probed. **(d)** What do these tables show about clustering?

<details>
<summary>Solution</summary>

Home slots: 22 → 9, 9 → 9, 35 → 9, 14 → 1, 48 → 9, 3 → 3, 61 → 9, 27 → 1. Five keys share home slot 9.

**(a) Linear**: 22 → 9; 9 → 10; 35 → 11; 14 → 1; 48 → 9, 10, 11, **12**; 3 → 3; 61 → 9, 10, 11, 12, **0** (wraps); 27 → 1, **2**.

| slot | 0 | 1 | 2 | 3 | 4–8 | 9 | 10 | 11 | 12 |
|---|---|---|---|---|---|---|---|---|---|
| key | 61 | 14 | 27 | 3 | | 22 | 9 | 35 | 48 |

**(b) Quadratic**: 35 → 9, 10, (9 + 4) % 13 = **0**; 48 → 9, 10, 0, (9 + 9) % 13 = **5**; 61 → 9, 10, 0, 5, (9 + 16) % 13 = **12**; the rest as before.

| slot | 0 | 1 | 2 | 3 | 4 | 5 | 6–8 | 9 | 10 | 11 | 12 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| key | 35 | 14 | 27 | 3 | | 48 | | 22 | 9 | | 61 |

**(c)** Linear: 35 at slot 11 becomes †. Insert 74 (74 mod 13 = 9): 9, 10, 11 † → **reuses slot 11**. Search 61: 9, 10, 11 (74), 12, **0 found** — 5 probes. Quadratic: 35 at slot 0 becomes †; 74 → 9, 10, 0 † → **reuses slot 0**; search 61: 9, 10, 0, 5, **12 found**.

(An insert that reuses the first tombstone should still make sure the key isn't further along; here 74 is new.)

**(d)** Linear probing built one cluster of 8 consecutive slots (9 … 3, wrapping), so any key hashing into it pays for the whole run: primary clustering. Quadratic probing spread the same keys over slots 9, 10, 0, 5, 12 — but keys with the same home slot still follow the same sequence (secondary clustering), so 61 needed 5 probes either way.

```viz hash-table
{"title": "M1 (a), (c): linear probing, m = 13", "m": 13, "mode": "linear", "ops": "put(22); put(9); put(35); put(14); put(48); put(3); put(61); put(27); remove(35); put(74); get(61)"}
```

</details>

### 15.2 M2. Digraph search

graph.txt (V = 6, E = 8, one directed edge per line): 0 1, 0 2, 1 3, 2 3, 3 4, 4 1, 4 5, 5 2. **(a)** Adjacency lists built with `addEdge` at the head. **(b)** DFS from 0: marked and edgeTo. **(c)** BFS from 0: edgeTo and distTo. **(d)** Is the digraph strongly connected? Its strong components?

```viz graph-search
{"edges": "0->1, 0->2, 1->3, 2->3, 3->4, 4->1, 4->5, 5->2", "directed": true, "layout": "0:0,1 1:1,0 2:1,2 3:2,1 4:3,0 5:3,2", "figure": true}
```

<details>
<summary>Solution</summary>

**(a)** adj[0] = 2, 1; adj[1] = 3; adj[2] = 3; adj[3] = 4; adj[4] = 5, 1; adj[5] = 2.

**(b)** dfs(0) → 2 → 3 → 4 → 5 (5's only neighbor, 2, is marked; return) → back in 4: 1 → dfs(1): 3 marked; all return. 0's next neighbor 1 is marked.

| v | 0 | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|---|
| marked | T | T | T | T | T | T |
| edgeTo | – | 4 | 0 | 2 | 3 | 4 |

**(c)** Dequeue 0 → 2, 1 (distance 1); dequeue 2 → 3 (2); dequeue 1 → 3 already marked; dequeue 3 → 4 (3); dequeue 4 → 5 (4), 1 marked; dequeue 5 → 2 marked.

| v | 0 | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|---|
| edgeTo | – | 0 | 0 | 2 | 3 | 4 |
| distTo | 0 | 1 | 1 | 2 | 3 | 4 |

**(d)** **No**: no edge points into 0, so DFS from any other vertex never reaches 0. Strong components: **{0}** and **{1, 2, 3, 4, 5}** (1 → 3 → 4 → 1 and 4 → 5 → 2 → 3 → 4 tie them together).

```viz graph-search
{"title": "M2: DFS / BFS on the digraph", "edges": "0->1, 0->2, 1->3, 2->3, 3->4, 4->1, 4->5, 5->2", "directed": true, "adj": "head", "layout": "0:0,1 1:1,0 2:1,2 3:2,1 4:3,0 5:3,2"}
```

</details>

### 15.3 M3. Shortest paths with a negative edge

```viz shortest-path
{"edges": "0->1:2, 0->2:5, 2->1:-4, 1->3:3", "layout": "0:0,1 1:1.5,0 2:1.5,2 3:3,1", "figure": true}
```

Edge order (for Bellman-Ford): 0→1 (2), 0→2 (5), 2→1 (−4), 1→3 (3). **(a)** Run Dijkstra from 0 as written in the slides (deleted vertices are never re-inserted). What does it report for vertex 3? **(b)** Run Bellman-Ford (relax edges in the order listed). **(c)** Explain the difference.

<details>
<summary>Solution</summary>

**(a)** Delete 0: distTo[1] = 2, distTo[2] = 5. Delete 1 (2): distTo[3] = 5. Delete 2 (5): relax 2→1 gives 1 < 2, so distTo[1] becomes ~~2~~ 1 with edgeTo ~~0→1~~ 2→1 — but 1 is already deleted and is not processed again. Delete 3 (5). Report: **distTo[3] = 5 (wrong)**.

**(b)** Pass 1: 0→1: 2; 0→2: 5; 2→1: 1; 1→3: 4. Pass 2: no change → stop. distTo = 0, 1, 5, **4**; path 0 → 2 → 1 → 3.

**(c)** Dijkstra assumes a deleted vertex is final; the negative edge 2→1 lowered 1 after it was deleted, and the improvement never reached 3. Bellman-Ford relaxes every edge every pass, so the change propagates.

```viz shortest-path
{"title": "M3: Dijkstra goes wrong (switch to Bellman-Ford)", "edges": "0->1:2, 0->2:5, 2->1:-4, 1->3:3", "algo": "dijkstra", "path": 3, "layout": "0:0,1 1:1.5,0 2:1.5,2 3:3,1"}
```

</details>

### 15.4 M4. LLRB

Insert 10, 20, 30, 40, 50, 25 into an empty LLRB. After each insert, draw the tree (mark red links) and name every rotation and color flip. Then draw the equivalent 2-3 tree.

<details>
<summary>Solution</summary>

- put 10: root 10.
- put 20: red right link → **rotateLeft(10)**: 20 with red left child 10.
- put 30: 20 has two red children → **flipColors(20)** (root recolored black): 20 (10, 30), all black.
- put 40: red right child of 30 → **rotateLeft(30)**: 40 with red left child 30.
- put 50: at 40, both children red → **flipColors(40)** (40 turns red); at 20, red right link, black left → **rotateLeft(20)**: root 40, red left child 20 (children 10, 30), right child 50.
- put 25: 40 → 20 → 30 → red left child 25 of 30. No fix-up needed.

Final (heap positions, `*` = red link): 40, \*20, 50, 10, 30, –, –, –, –, \*25. Height 3, black height 2.

2-3 tree: root **[20 40]**, children **[10]**, **[25 30]**, **[50]**.

```viz llrb
{"title": "M4: put 10, 20, 30, 40, 50, 25", "ops": "put(10); put(20); put(30); put(40); put(50); put(25)"}
```

</details>

### 15.5 M5. Recursive BST method

Write a recursive method `int countLeaves(Node* t)` and a method `int rangeMin(Node* t, int low)` that returns the smallest key ≥ low (or `INT_MAX` if none), in O(h).

<details>
<summary>Solution</summary>

```cpp
int countLeaves(Node* t) {                       // O(n)
    if (t == nullptr) return 0;
    if (t->left == nullptr && t->right == nullptr) return 1;
    return countLeaves(t->left) + countLeaves(t->right);
}

int rangeMin(Node* t, int low) {                 // ceiling, O(h)
    if (t == nullptr) return INT_MAX;
    if (t->item == low) return low;
    if (t->item < low) return rangeMin(t->right, low);  // all left too small
    int left = rangeMin(t->left, low);           // maybe a smaller one left
    return left < t->item ? left : t->item;
}
```

On the sample Q8 tree, `countLeaves` returns **3** (18, 60, 84 — 14 has a child, so it isn't a leaf); `rangeMin(t, 22)` = 39, `rangeMin(t, 19)` = 21, `rangeMin(t, 85)` = `INT_MAX`. Each call goes down one path: O(h).

</details>

### 15.6 M6. Heaps

**(a)** Build a max-heap bottom-up from 3, 9, 2, 7, 5, 8 (array positions 1–6). **(b)** Apply delete-2max ([§12.2](#122-hw-6-problem-2)) to the result. **(c)** Why is bottom-up construction O(n)?

<details>
<summary>Solution</summary>

**(a)** n = 6, sink k = 3, 2, 1. k = 3: 2 vs child 8 → swap: 3 9 8 7 5 2. k = 2: 9 ≥ 7, 5 → stays. k = 1: 3 vs 9, 8 → swap with 9: 9 3 8 7 5 2; then 3 vs 7, 5 → swap with 7: **9 7 8 3 5 2**.

**(b)** Largest 9 (root) and 8 (larger child, position 3). Swap a[1] ↔ a[6] and a[3] ↔ a[5]: 2 7 5 3 | 8 9; n = 4. Sink position 3: no children. Sink the root: 2 vs 7, 5 → swap with 7: 7 2 5 3; 2 vs 3 → swap: **7 3 5 2**.

**(c)** Most nodes are near the bottom and sink only a short way: about n/4 nodes sink ≤ 1 level, n/8 ≤ 2, … — the total is n·Σ k/2ᵏ⁺¹ < n. Sinks cost the height *below* a node, not above.

```viz binary-heap
{"title": "M6 (a): bottom-up construction", "heap": "3, 9, 2, 7, 5, 8", "ops": "heapify()"}
```

</details>

### 15.7 M7. Design: extending Lab 7

In Lab 7, `TextGenerator` maps each word pair (`StringPair`) to a `FreqList` (a `std::map` from word to count, plus `totalFreq_`); `FreqList::get(p)` walks the map adding counts until the running sum passes p × total. **(a)** What does generating m words cost, if a pair has at most k followers? **(b)** Redesign `FreqList` so `get(p)` is O(log k) without slowing `add` asymptotically for the read-then-generate workflow. **(c)** Generalize to n-grams (the next word depends on the previous n − 1 words): what is the key, and how should it be hashed? **(d)** Which of the lab's three hash tables would you pick for the trigram table, and why?

<details>
<summary>Solution</summary>

**(a)** Each word: one hash lookup for the pair, O(1) average, plus `get(p)`, O(k) for the walk. Total O(m·k).

**(b)** Keep counts in an array of (word, count) and a **prefix-sum array** cum[i] = count₀ + … + countᵢ. `get(p)`: target = p × total; **binary search** (`std::upper_bound`) for the first cum[i] > target → O(log k). `add` stays O(1) average: look up the word's index in a hash table, increment its count, and mark the list *dirty*; rebuild the prefix sums (O(k)) once, at the first `get` after changes. All adds happen while reading, all gets while generating, so the rebuild happens once per pair. (A BST keyed by cumulative count is another O(log k) answer.)

**(c)** The key is the sequence of n − 1 words (a vector or a joined string). Hash it like a composite key (Lecture 16): h = 0; for each word, h = 31·h + hash(word), then compress with mod m — so word order matters and every word contributes.

**(d)** Lookups dominate and the table only grows. **Separate chaining**: never fails to insert, tolerates α > 1, no tombstones (the lab never deletes), simple rehash. **Linear probing**: fastest in practice (cache), but must keep α ≤ ½. **Cuckoo**: O(1) worst-case lookup is attractive for the generation phase, but inserts can cycle and rehash. Any choice is defensible with the reason; the lab's measured performance issue was the timing itself (the timer must start before the table is built, so every table is charged for its own construction).

</details>

### 15.8 Extra-credit candidates

The standard "next idea" for each topic — one or two lines each, enough for an extra-credit box:

- **Linear probing deletion without tombstones**: after emptying a slot, re-insert every key in the rest of its cluster (algs4).
- **Hash table worst case**: make each bucket a balanced BST instead of a list → O(log n) worst case per chain (what Java 8's `HashMap` does).
- **Cuckoo**: more than two hash functions (or buckets with 2–4 slots) allows a much higher load factor before cycles.
- **Dijkstra for dense graphs**: an unsorted array as the PQ gives O(V²), better than O(E log V) when E ≈ V².
- **Navigation**: stop Dijkstra when the target is deleted; search from both ends (bidirectional); A\* adds a lower-bound estimate of the remaining distance to the key.
- **Bellman-Ford speed-up**: only relax edges out of vertices whose distTo changed in the previous pass (a queue of changed vertices).
- **Negative cycles**: after pass V, follow edgeTo from a vertex that changed to find the cycle.
- **LLRB deletion** exists (delete-min via moving red links down), still O(log n); a right-leaning RB tree is the mirror image.
- **Median heap** (two heaps) for O(1) median; **d-ary heaps** (more children per node) make insert/decrease-key cheaper, which suits Dijkstra.

---

## 16. Last-Night Checklist

Last night:

- [ ] Fill a linear-probing table, a quadratic one and a chaining one from a key list without looking; delete → insert → search through a tombstone.
- [ ] Run one cuckoo trace with kicks, and say when it must rehash.
- [ ] Build adjacency lists from a graph.txt (increasing order, and at the head); BFS and DFS tables from 0 with edges as edgeTo and INF crossed out, for a graph and a digraph.
- [ ] Dijkstra table with crossed-out values; the delete order; pathTo by edgeTo.
- [ ] Bellman-Ford: passes, early stop, the V-th pass, the undirected-negative-edge trap.
- [ ] LLRB inserts with every rotation and flip named; 2-3 tree equivalence.
- [ ] Heap: swim, sink, delMax, bottom-up build, median heap, delete-2max.
- [ ] Write `countSumInRange`, `isBST`, `height`, `rotateLeft`, `relax`, linear-probing `find` from memory.

### Top 5 things to remember

1. **Dijkstra finalizes a vertex when it leaves the PQ** — so no negative edges; O(E log V) with a binary heap; Bellman-Ford is V − 1 passes over all edges (+1 to detect a negative cycle), O(EV).
2. **An undirected negative edge is a negative cycle**: no shortest paths exist.
3. **Linear probing deletes with tombstones** (search skips them, insert reuses them); resizing **rehashes** every key; chaining's α may exceed 1, probing's may not.
4. **LLRB insert = red leaf + rotateLeft / rotateRight / flipColors on the way up**; a flip is a 4-node split; height ≤ 2 lg n.
5. **Answer the question that was asked**: underline the constraint, name the input behind every worst/best case, and write the idea even when the code won't come.
