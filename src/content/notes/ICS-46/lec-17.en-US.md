---
title: "Graph Search: DFS & BFS"
summary: "Adjacency list vs matrix costs, directed graphs (indegree, outdegree, reachability, strong connectivity, DAGs), depth-first search (Trémaux maze strategy, marked/edgeTo, paths, undirected and directed code, O(V + E)), breadth-first search (queue, distTo, shortest hop paths), DFS vs BFS, and testing strong connectivity."
topics:
  - graphs
---

# Information and Computer Science 46 — Lecture 17: Graphs

## Table of Contents

- [1. Graph Representation Efficiency](#1-graph-representation-efficiency)
- [2. Directed Graphs](#2-directed-graphs)
- [3. Directed Graph Terminology and Reachability](#3-directed-graph-terminology-and-reachability)
- [4. Graph Processing: DFS and BFS](#4-graph-processing-dfs-and-bfs)
- [5. Depth-First Search: the Maze Strategy](#5-depth-first-search-the-maze-strategy)
- [6. DFS Trace and Finding Paths](#6-dfs-trace-and-finding-paths)
- [7. DFS Implementation: Undirected and Directed](#7-dfs-implementation-undirected-and-directed)
- [8. DFS Analysis](#8-dfs-analysis)
- [9. Breadth-First Search](#9-breadth-first-search)
- [10. BFS Implementation](#10-bfs-implementation)
- [11. DFS vs BFS](#11-dfs-vs-bfs)
- [12. Strong Connectivity](#12-strong-connectivity)
- [13. Complete Implementation](#13-complete-implementation)
- [14. In-class Activities (with Solutions)](#14-in-class-activities-with-solutions)
- [15. Quick Reference & Top 5 Things to Remember](#15-quick-reference--top-5-things-to-remember)

> UCI ICS 46: Data Structure Implementation and Analysis — Prof. Tom Yeh, Fall 2026, 12/1/26
> Built from the Lecture 17 slides (which repeat the end of the Lecture 16 deck — its Activity 3 on performance, solved on slide 5, and its depth-first search part with "Activity 4" — so those are covered here), with algs4 §4.1 Undirected Graphs, §4.2 Directed Graphs and Thornton's ICS 46 Graph Traversals and Graph Connectedness notes as supplements. Organized by concept, not by source.

> 📅 **Class logistics**: Final exam Tue 12/8, 4:00–6:00 p.m. — focuses on material after the midterm (BST, red-black BST, hash tables 1–2, graphs 1–3); final prep material uploaded (sample final, quiz solutions, HW solutions); TAs host a final review in Friday's discussion
> HW 8 & Lab 7 due Fri 12/4 (good preparation for the final) · Quiz 5: max 100%, mean 78%
> Midterm regrade requests require an explanation to the TAs in office hours · course evaluation closes 12/4/26 (0.5% extra credit)

---

## 1. Graph Representation Efficiency

For a graph with V vertices and E edges, no parallel edges and no self-loops, slide 5 fills in [Lecture 16](lec-16.en-US.md#14-adjacency-matrix)'s comparison:

| Operation | Adjacency list | Adjacency matrix | Why |
|---|---|---|---|
| Space | **E + V** | **V²** | lists store only real edges; the matrix stores every possible pair |
| isAdj(v, w) | **deg(v)** | **1** | scan v's list vs read `adj[v][w]` |
| Iterate through adj vertices | **deg(v)** | **V** | the list holds exactly the neighbors; a matrix row has V cells |
| addEdge(v, w) | **1**, or **deg(v)** to check for a duplicate | **1** | add at the head of two lists vs set two cells |

The slide also lists addVertex, removeVertex and removeEdge without answers; for the slides' layout (a `std::vector` of lists vs a V × V array) they are:

| Operation | Adjacency list | Adjacency matrix |
|---|---|---|
| addVertex | O(1) amortized (push an empty list) | O(V²) (allocate (V+1)² cells and copy) |
| removeVertex(v) | O(V + E) (drop its list and remove v from every other list) | O(V²) (rebuild without row and column v) |
| removeEdge(v, w) | O(deg(v) + deg(w)) (find it in both lists) | O(1) |

Real graphs are sparse (E ≪ V²), so adjacency lists win on space and on iteration, which is what DFS and BFS do all the time.

> 📝 **Practice**: [Activity 0](#141-activity-0-graph-representation-efficiency-lecture-16-slide-36) — the Lecture 16 table to fill in.

## 2. Directed Graphs

A **directed graph (digraph)** (slide 6) is a graph whose **edges are directional**: the edge v → w points *from* v *to* w and is not the same as w → v.

- The **outdegree** of a vertex is the number of edges pointing **from** it.
- The **indegree** of a vertex is the number of edges pointing **to** it.
- A vertex w is **reachable** from v if there is a **directed path** from v to w.
- Two vertices v and w are **strongly connected** if they are **mutually reachable**.

The slide's "anatomy of a digraph" labels a directed edge, a **directed cycle of length 3**, a **directed path of length 4**, and a **vertex of indegree 3 and outdegree 2**. Its second picture shades a 13-vertex digraph's **strong components** (groups of mutually reachable vertices). The representation is the same vertex-indexed array of lists, except `addEdge(v, w)` adds w to `adj[v]` **only** (algs4 §4.2).

```viz graph-search
{"title": "Anatomy of a digraph", "edges": "0->1, 1->2, 2->0, 2->3, 4->3, 5->3, 3->6, 3->7, 7->8, 8->9, 9->10, 10->11", "directed": true, "layout": "0:0,0 1:1,0.6 2:0,1.2 4:1.5,2.4 5:2.6,2.4 3:2,1.3 6:3,0.3 7:3.2,1.4 8:4.2,0.8 9:5,1.6 10:5.8,0.8 11:6.6,1.6", "figure": true, "mark": "directed cycle of length 3 | 长度为 3 的有向环: 0->1, 1->2, 2->0; directed path of length 4 | 长度为 4 的有向路径: 7->8, 8->9, 9->10, 10->11; indegree 3, outdegree 2 | 入度 3、出度 2: 3"}
```

```viz graph-search
{"title": "Strong components", "edges": "0->1, 1->2, 2->0, 2->3, 3->4, 4->3, 4->5, 1->5, 5->6, 6->7, 7->5", "directed": true, "layout": "0:0,0 1:1.4,0 2:0.7,1.2 3:0,2.6 4:1.4,2.6 5:3,1 6:4.2,0.3 7:4.2,1.8", "figure": true, "mark": "strong component {0, 1, 2} | 强连通分量 {0, 1, 2}: 0, 1, 2; strong component {3, 4} | 强连通分量 {3, 4}: 3, 4; strong component {5, 6, 7} | 强连通分量 {5, 6, 7}: 5, 6, 7"}
```

## 3. Directed Graph Terminology and Reachability

Slide 8:

- A digraph is **strongly connected** if there is a directed path **from every vertex to every other vertex**.
- A digraph that is not strongly connected consists of a set of **strongly connected components** — **maximal strongly connected subgraphs**.
- A **directed acyclic graph (DAG)** is a digraph with **no directed cycles**.

Slide 7, "Is W reachable from V?", draws an 8 × 8 grid whose edges all carry arrows, with v at the bottom-left corner and w at the top-right. Following arrows by eye is hopeless; that is the question graph search answers mechanically: run DFS or BFS from v and check `marked[w]`.

```viz graph-search
{"title": "Is w reachable from v?", "edges": "1->0, 2->1, 2->3, 4->5, 5->6, 7->6, 8->9, 10->9, 10->11, 0->4, 5->1, 6->2, 3->7, 4->8, 9->5, 10->6, 11->7", "directed": true, "names": "8:v 3:w", "layout": "0:0,0 1:1,0 2:2,0 3:3,0 4:0,1 5:1,1 6:2,1 7:3,1 8:0,2 9:1,2 10:2,2 11:3,2", "figure": true, "mark": "start v | 起点 v: 8; target w | 目标 w: 3"}
```

In this smaller one-way grid, DFS from v does mark w, along v → 9 → 5 → 6 → 2 → w.

> 📘 **Beyond the lecture**: A digraph whose arrows are all ignored can "look connected" without being strongly connected; Thornton calls that **weakly connected** (its underlying undirected graph is connected). Every strongly connected digraph is weakly connected, not the other way round. (Thornton, Graph Connectedness)

## 4. Graph Processing: DFS and BFS

The two graph-processing algorithms of this lecture (slide 9) are **depth-first search** and **breadth-first search**, and both **apply to undirected and directed graphs** — the only difference is what `adj(v)` returns. Slide 9 links a side-by-side demo: https://cs.stanford.edu/people/abisee/tutorial/bfsdfs.html

## 5. Depth-First Search: the Maze Strategy

DFS (slide 10) mimics a classic strategy from Greek myth for exploring a maze: **Theseus navigated by thread in order to retrace his steps**. Also known as **Trémaux's algorithm**:

- mark each **intersection (vertex)** visited;
- mark each **corridor (edge)** traversed;
- keep track of the path back to the entrance (**start vertex**) by means of a **rope — the recursion stack**.

The algorithm (slide 11), goal: **systematically traverse a graph**. To visit vertex v:

1. **Mark** vertex v.
2. **Recursively visit all unmarked vertices w adjacent to v.**

It tracks two arrays: **`marked`** (initialized to false) and **`edgeTo`** (initialized to null, −1 in the C++). Typical applications: **find all vertices connected to a given vertex**, **find a path between two vertices**; on digraphs also **topological sort** and **directed cycle detection**.

## 6. DFS Trace and Finding Paths

Slides 12–14 run algs4's DFS demo on the 13-vertex graph from [Lecture 16 §11](lec-16.en-US.md#11-vertices-as-integers-0--v1), whose adjacency lists come out in reverse edge order (slide 34's `addEdge` adds at the head). At the end of `dfs(0)`:

| v | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7–12 |
|---|---|---|---|---|---|---|---|---|
| marked[] | T | T | T | T | T | T | T | F |
| edgeTo[] | – | 0 | 0 | 5 | 6 | 4 | 0 | – |

- **At the end of DFS(start) we have all vertices connected to start** (the marked ones) — and only those: 7–12 are in other components.
- **How do we determine the path from start to these vertices?** **Start from the destination and traverse in reverse order**: `edgeTo[w] = v` means the edge v-w took DFS to w for the first time, so following `edgeTo` from any marked vertex leads back to the start. The `edgeTo` links form a tree rooted at the start.

Step through the demo; flip it to BFS, or pick a `path` target with your own edges (← / → keys work when the demo is focused):

```viz graph-search
{"title": "Slides 12–14: algs4 DFS demo (lists built by add-at-head)", "edges": "0-5, 4-3, 0-1, 9-12, 6-4, 5-4, 0-2, 11-12, 9-10, 0-6, 7-8, 9-11, 5-3", "adj": "head", "layout": "0:0,0 1:0.7,0.9 2:1.6,0.9 6:2.6,0.4 3:0.6,1.8 4:1.6,2.1 5:0,2.5 7:3.5,0.4 8:4.5,0.4 9:3.5,1.4 10:4.5,1.4 11:3.5,2.4 12:4.5,2.4", "path": 3, "interactive": true}
```

pathTo(3): 3 ← edgeTo[3] = 5 ← edgeTo[5] = 4 ← edgeTo[4] = 6 ← edgeTo[6] = 0, so the path is 0 → 6 → 4 → 5 → 3 — a valid path, but not the shortest (0-5-3 has 2 edges).

**DFS summary** (slide 16): **goal**: find all vertices connected to s (and a corresponding path). **Idea**: mimic maze exploration. **Algorithm**: use recursion (ball of string); mark each visited vertex (and keep track of the edge taken to visit it); return (retrace steps) when there are no unvisited options. **When started at vertex s, DFS marks all vertices connected to s (and no other).**

Slide 15 is algs4's **directed DFS demo**: the same procedure on a digraph, following edges only in their direction.

> 📝 **Practice**: [Activity 1](#142-activity-1-undirected-dfs-on-vertex-0-slide-17) (undirected DFS) and [Activity 2](#143-activity-2-digraph-dfs-from-adjacency-lists-slide-18) (digraph DFS).

## 7. DFS Implementation: Undirected and Directed

Slide 19, undirected:

```cpp
class DepthFirstSearch {
public:
DepthFirstSearch(const Graph& G, int s)
: marked(G.getV(), false),
  edgeTo(G.getV(), -1)  { dfs(G, s); }
private:
 std::vector<bool> marked; // marked[v] = is there an s-v path?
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

Slide 20's `DirectedDFS` is **identical** except that it takes a `const Digraph&`. As its note says, the DFS logic is the same for both: **`G.adj(v)` naturally restricts traversal to outgoing edges in a Digraph**. The difference is in `addEdge`:

- undirected `Graph`: adds w to `adj[v]` **and** v to `adj[w]` (two-way connection);
- directed `Digraph`: adds w to `adj[v]` **only** (one-way arrow v → w).

> ⚠️ **Pitfall**: The `if (!marked[w])` test is what makes this work on graphs. A tree traversal has no such check; on a graph, without it DFS revisits vertices reachable by two paths and recurses forever around a cycle (0 → 2 → 4 → 0 → …). Set `edgeTo[w]` *before* the recursive call, so it records the edge that first reached w.

> 📘 **Beyond the lecture**: The recursion goes as deep as the longest DFS path — up to V frames on a long chain, which can overflow the call stack on huge graphs. An explicit stack avoids that, but "BFS with a stack instead of a queue" is *not* DFS: marking on push visits vertices in a different order. (algs4 §4.1 web exercises)

## 8. DFS Analysis

Slide 21: **DFS marks all vertices connected to s in time proportional to |V| + |E|** in the worst case — **O(V + E)** with adjacency lists:

- **Array initialization**: setting up `marked` and `edgeTo` takes O(|V|).
- **Adjacency-list traversal**: each list entry is examined exactly once — **2|E|** entries in an undirected graph (each edge is in two lists), **|E|** in a digraph.

After DFS has run, queries are fast:

| Query | Cost |
|---|---|
| Is v connected to s? | **O(1)** — read `marked[v]` |
| The v–s path (if it exists) | **O(length of the path)** — follow `edgeTo` |

> 📘 **Beyond the lecture**: The O(V + E) needs adjacency lists. On an adjacency matrix, finding v's neighbors scans a whole row, so a full traversal costs Θ(V²) whatever E is. (Thornton, Graph Traversals)

## 9. Breadth-First Search

BFS (slide 23), from source vertex s:

1. Put s on a **queue** and mark it as visited.
2. Repeat until the queue is empty: **dequeue** vertex v; **enqueue each of v's unmarked neighbors and mark them** as visited.

**Basic idea: BFS traverses vertices in order of hop distance from s** — first s, then everything one edge away, then two edges away, and so on, because the FIFO queue finishes one distance before it starts the next.

What do we know about the graph after BFS (slide 25)? **The vertices connected to start**, and the **hop distance from start to each vertex** (`distTo`). Slides 24–25 run algs4's BFS demo on a 6-vertex graph (edges 0-5, 2-4, 2-3, 1-2, 0-1, 3-4, 3-5, 0-2, lists built at the head):

| v | 0 | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|---|
| edgeTo[] | – | 0 | 0 | 2 | 2 | 0 |
| distTo[] | 0 | 1 | 1 | 2 | 2 | 1 |

```viz graph-search
{"title": "Slides 24–25: algs4 BFS demo", "algo": "bfs", "edges": "0-5, 2-4, 2-3, 1-2, 0-1, 3-4, 3-5, 0-2", "adj": "head", "layout": "0:0,0 1:1,0.8 2:3,0 3:1.4,1.6 4:3,2 5:0,2", "path": 4, "interactive": true}
```

Slides 26–27 run the **directed** BFS demo (add to the queue all unmarked vertices pointing *from* v): the result there is edgeTo = – 0 0 4 2 3 and distTo = 0 1 1 3 2 4 for vertices 0–5.

> 📝 **Practice**: [Activity 3](#144-activity-3-bfs-search-on-vertex-0-slide-28) (undirected BFS) and [Activity 4](#145-activity-4-digraph-bfs-from-adjacency-lists-slide-29) (digraph BFS).

## 10. BFS Implementation

Slide 30:

```cpp
class BreadthFirstSearch {
public:
     BreadthFirstSearch(const Graph& G, int s)
          : marked(G.getV(), false), edgeTo(G.getV(), -1), distTo(G.getV(), std::numeric_limits<int>::max()) {
          bfs(G, s);
     }
private:
     std::vector<bool>] marked;     // marked[v] = is there an s-v path
     std::vector<int> edgeTo;       // edgeTo[v] = previous edge on shortest s-v path
     std::vector<int> distTo;   // distTo[v] = number of edges shortest s-v path

     void bfs(const Graph& G, int s) {
          std::queue<int> q;
          distTo[s] = 0;
          marked[s] = true;
          q.push(s);                // enqueue

          while (!q.empty()) {
               int v = q.front();     // dequeue
               q.pop();

               for (int w : G.adj(v)) {
                    if (!marked[w]) {
                         edgeTo[w] = v;
                         distTo[w] = distTo[v] + 1;
                         marked[w] = true;
                         q.push(w);
          }
}
```

A vertex is **marked when it is enqueued**, not when it is dequeued, so it can never enter the queue twice; `distTo[w] = distTo[v] + 1` records the hop distance.

> ⚠️ **Pitfall**: Slide bugs, one line each: `std::vector<bool>] marked` has a stray `]`; the slide shows only two closing braces after `q.push(w);`, so the `if`, the `for`, the `while` and the class are not all closed; `edgeTo[v]` holds the previous **vertex** (not edge) on the path; it needs `<queue>`, `<vector>` and `<limits>`. §13 has a compiling version.

## 11. DFS vs BFS

BFS summary (slide 31): put s on the queue and mark it; repeat until the queue is empty: dequeue v, enqueue all unmarked vertices adjacent from v and mark them. Typical application: **shortest path (hop distance) between two vertices**. **Time complexity O(E + V)** — like DFS, every vertex is enqueued at most once and every adjacency-list entry is examined once.

| Problem | Use |
|---|---|
| Single-source reachability (which vertices can s reach?) | **DFS or BFS** |
| Shortest path (fewest edges / hops) | **BFS** |

DFS's path to a vertex can be long (§6: 0 → 6 → 4 → 5 → 3), while BFS's `edgeTo` always gives a path with the fewest edges, because vertices are discovered in order of distance.

## 12. Strong Connectivity

Activity 5 (slide 32): a **strongly connected digraph** is one in which it is possible to reach any vertex starting from any other vertex by traversing edges. Given what we have learned so far, **how can we determine whether a digraph is strongly connected?**

With only DFS/BFS: a digraph is strongly connected **iff some vertex s reaches every vertex, and every vertex reaches s** (then any u reaches any v through s: u ⇝ s ⇝ v).

1. Run DFS (or BFS) from s in G. If some vertex is unmarked, s can't reach it → **not** strongly connected.
2. Build the **reverse** digraph Gᴿ (every edge flipped: O(V + E)) and run DFS from s in Gᴿ. A path s ⇝ v in Gᴿ is a path v ⇝ s in G. If some vertex is unmarked → **not** strongly connected.
3. Otherwise it **is** strongly connected. Total: **O(V + E)**.

The naive alternative — run DFS from **every** vertex and check that each reaches all — also works but costs O(V·(V + E)).

> 📘 **Beyond the lecture**: Finding all the strong components (not just a yes/no) takes the Kosaraju-Sharir algorithm — two DFS passes, also O(V + E) — or Tarjan's algorithm; both are outside this course. A DAG's strong components are its single vertices. (algs4 §4.2)

### 12.1 Practice

#### Homework 8, problem 3

**a.** What is the maximum number of edges in an undirected graph with V vertices and no parallel edges? **b.** What is the minimum number of edges in an undirected graph with V vertices, none of which are isolated (have degree 0)? **c.** What is the maximum number of edges in a digraph with V vertices and no parallel edges? **d.** What is the minimum number of edges in a digraph with V vertices, none of which are isolated?

<details>
<summary>Solution</summary>

Assuming no self-loops (a simple graph):

- **a.** V(V − 1)/2 — one edge per pair of vertices.
- **b.** ⌈V/2⌉ — each edge can rescue at most two vertices from being isolated, so pair them up (with V odd, one vertex shares an edge: V = 3 needs 2).
- **c.** V(V − 1) — every ordered pair, both directions.
- **d.** ⌈V/2⌉ — a vertex is not isolated if it has any incoming or outgoing edge, so the same pairing works with one arrow per pair.

(Allowing self-loops: a. V(V + 1)/2, c. V².)

</details>

#### Homework 8, problem 4

Assume you are given the following 16 edges of an undirected graph with 12 vertices; insert all edges into an adjacency list in this order: 8-4, 2-3, 1-11, 0-6, 3-6, 10-3, 7-11, 7-8, 11-8, 2-0, 6-2, 5-2, 5-10, 5-0, 8-1, 4-1. Once all edges are inserted, run DFS for the undirected graph, starting from vertex 0. Iterate through the neighbors of v in increasing order. Once all edges have been inserted, run BFS for the undirected graph, starting from vertex 0.

```viz graph-search
{"edges": "8-4, 2-3, 1-11, 0-6, 3-6, 10-3, 7-11, 7-8, 11-8, 2-0, 6-2, 5-2, 5-10, 5-0, 8-1, 4-1", "layout": "0:0,1 2:1,0 3:2,0 6:1,2 5:0,3 10:2,3 9:3,1.5 1:4,0 4:5,0 8:5,1.5 11:4,3 7:5,3", "figure": true}
```

<details>
<summary>Solution</summary>

Adjacency lists in increasing order: 0: 2 5 6 · 1: 4 8 11 · 2: 0 3 5 6 · 3: 2 6 10 · 4: 1 8 · 5: 0 2 10 · 6: 0 2 3 · 7: 8 11 · 8: 1 4 7 11 · 9: (none) · 10: 3 5 · 11: 1 7 8. (Built with add-at-head, each list is in reverse insertion order instead, e.g. 0: 5 2 6.)

The graph has three components: {0, 2, 3, 5, 6, 10}, {1, 4, 7, 8, 11} and {9}. Starting from 0, both searches reach only the first.

- **DFS** visit order: 0, 2, 3, 6, 10, 5. edgeTo: 2 ← 0, 3 ← 2, 6 ← 3, 10 ← 3, 5 ← 10.
- **BFS** (increasing order) dequeue order: 0, 2, 5, 6, 3, 10. edgeTo: 2, 5, 6 ← 0; 3 ← 2; 10 ← 5. distTo: 0 → 0; 2, 5, 6 → 1; 3, 10 → 2.

```viz graph-search
{"title": "HW 8 problem 4 (switch DFS / BFS)", "edges": "8-4, 2-3, 1-11, 0-6, 3-6, 10-3, 7-11, 7-8, 11-8, 2-0, 6-2, 5-2, 5-10, 5-0, 8-1, 4-1", "layout": "0:0,1 2:1,0 3:2,0 6:1,2 5:0,3 10:2,3 9:3,1.5 1:4,0 4:5,0 8:5,1.5 11:4,3 7:5,3"}
```

</details>

#### Homework 8, problem 5

Run DFS and BFS on this digraph starting at vertex 0:

```viz graph-search
{"edges": "0->1, 1->3, 2->1, 3->2, 3->4, 4->5, 5->7, 7->6, 6->4", "directed": true, "layout": "0:0,1 1:1,1 2:1.5,0 3:2,1 4:3,1 5:4,0 7:5,1 6:4,2", "figure": true}
```

<details>
<summary>Solution</summary>

Every vertex has at most two outgoing edges and only 3 has two (3→2, 3→4), so the orders differ little:

- **DFS** visit order: 0, 1, 3, 2 (2→1 is already marked, return to 3), 4, 5, 7, 6 (6→4 is marked). edgeTo: 1 ← 0, 3 ← 1, 2 ← 3, 4 ← 3, 5 ← 4, 7 ← 5, 6 ← 7.
- **BFS** dequeue order: 0, 1, 3, 2, 4, 5, 7, 6. distTo: 0, 1, 3, 2, 3, 4, 6, 5 for vertices 0–7 (e.g. 6 is 6 hops away: 0→1→3→4→5→7→6).

All 8 vertices are reachable from 0, but the digraph is not strongly connected: nothing points back to 0.

```viz graph-search
{"edges": "0->1, 1->3, 2->1, 3->2, 3->4, 4->5, 5->7, 7->6, 6->4", "directed": true, "layout": "0:0,1 1:1,1 2:1.5,0 3:2,1 4:3,1 5:4,0 7:5,1 6:4,2", "title": "From 0 (switch DFS / BFS)", "algo": "dfs"}
```

</details>

## 13. Complete Implementation

`Graph` and `Digraph` (slide 34's design, `std::forward_list` standing in for `SinglyLinkedList` with `push_front` = `add`, plus `reverse()` for Activity 5), one template for slides 19–20's DFS, slide 30's BFS with the bugs fixed, `hasPathTo` / `pathTo` / `dist` queries, and the strong-connectivity test.

```cpp
#include <forward_list>
#include <iostream>
#include <limits>
#include <queue>
#include <vector>

// Adjacency lists; add() puts the new neighbour first, like SinglyLinkedList.
class Graph {                       // undirected: v-w goes into both lists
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
    int V, E;
    std::vector<std::forward_list<int>> adjList;
};

class Digraph {                     // directed: v->w goes into adj[v] only
public:
    Digraph(int V) : V(V), E(0), adjList(V) { }
    void addEdge(int v, int w) {
        E++;
        adjList[v].push_front(w);
    }
    const std::forward_list<int>& adj(int v) const { return adjList[v]; }
    int getV() const { return V; }
    int getE() const { return E; }
    Digraph reverse() const {       // every edge flipped
        Digraph R(V);
        for (int v = 0; v < V; v++)
            for (int w : adjList[v]) R.addEdge(w, v);
        return R;
    }
private:
    int V, E;
    std::vector<std::forward_list<int>> adjList;
};

// One template serves Graph and Digraph (the slides' DepthFirstSearch / DirectedDFS).
template <typename G>
class DepthFirstSearch {
public:
    DepthFirstSearch(const G& g, int s)
    : s(s), marked(g.getV(), false), edgeTo(g.getV(), -1) { dfs(g, s); }
    bool hasPathTo(int v) const { return marked[v]; }
    std::vector<int> pathTo(int v) const {       // s ... v
        std::vector<int> path;
        if (!hasPathTo(v)) return path;
        for (int x = v; x != s; x = edgeTo[x]) path.insert(path.begin(), x);
        path.insert(path.begin(), s);
        return path;
    }
private:
    int s;
    std::vector<bool> marked;   // marked[v] = is there an s-v path?
    std::vector<int> edgeTo;    // edgeTo[v] = prev vertex on path from s to v
    void dfs(const G& g, int v) {
        marked[v] = true;
        for (int w : g.adj(v)) {
            if (!marked[w]) {
                edgeTo[w] = v;
                dfs(g, w);
            }
        }
    }
};

template <typename G>
class BreadthFirstSearch {
public:
    BreadthFirstSearch(const G& g, int s)
    : s(s), marked(g.getV(), false), edgeTo(g.getV(), -1),
      distTo(g.getV(), std::numeric_limits<int>::max()) { bfs(g, s); }
    bool hasPathTo(int v) const { return marked[v]; }
    int dist(int v) const { return distTo[v]; }
    std::vector<int> pathTo(int v) const {       // a shortest s ... v path
        std::vector<int> path;
        if (!hasPathTo(v)) return path;
        for (int x = v; x != s; x = edgeTo[x]) path.insert(path.begin(), x);
        path.insert(path.begin(), s);
        return path;
    }
private:
    int s;
    std::vector<bool> marked;   // marked[v] = is there an s-v path
    std::vector<int> edgeTo;    // edgeTo[v] = previous vertex on shortest s-v path
    std::vector<int> distTo;    // distTo[v] = number of edges shortest s-v path
    void bfs(const G& g, int s) {
        std::queue<int> q;
        distTo[s] = 0;
        marked[s] = true;
        q.push(s);                     // enqueue
        while (!q.empty()) {
            int v = q.front();         // dequeue
            q.pop();
            for (int w : g.adj(v)) {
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

// Activity 5: strongly connected iff s reaches every vertex in G and in G reversed.
bool isStronglyConnected(const Digraph& g) {
    DepthFirstSearch<Digraph> fwd(g, 0), back(g.reverse(), 0);
    for (int v = 0; v < g.getV(); v++)
        if (!fwd.hasPathTo(v) || !back.hasPathTo(v)) return false;
    return true;
}

void printPath(const std::vector<int>& p) {
    for (size_t i = 0; i < p.size(); i++) std::cout << (i ? " -> " : "") << p[i];
    std::cout << '\n';
}

int main() {
    // Activities 1 and 3. push_front reverses, so add the edges in reverse
    // order (each vertex's neighbours were listed in increasing order).
    Graph g(6);
    int es[][2] = {{0,2},{2,3},{0,4},{1,4},{2,4},{0,5},{1,5},{4,5}};
    for (int i = 7; i >= 0; i--) g.addEdge(es[i][0], es[i][1]);
    DepthFirstSearch<Graph> dfs(g, 0);
    std::cout << "DFS path 0 to 1: "; printPath(dfs.pathTo(1));
    BreadthFirstSearch<Graph> bfs(g, 0);
    std::cout << "BFS path 0 to 1: "; printPath(bfs.pathTo(1));
    std::cout << "distTo[1] = " << bfs.dist(1) << '\n';

    // Activity 4's digraph (lists 0: 2 4 | 1: 2 5 6 | 2: 5 | 3: 5 | 4: 7 | 7: 6)
    Digraph d(8);
    int ds[][2] = {{0,2},{0,4},{1,2},{1,5},{1,6},{2,5},{3,5},{4,7},{7,6}};
    for (int i = 8; i >= 0; i--) d.addEdge(ds[i][0], ds[i][1]);
    BreadthFirstSearch<Digraph> b(d, 0);
    std::cout << "Activity 4 reachable from 0:";
    for (int v = 0; v < 8; v++) if (b.hasPathTo(v)) std::cout << ' ' << v << "(d=" << b.dist(v) << ')';
    std::cout << '\n';

    Digraph cyc(4);                // 0->1->2->3->0
    for (int v = 0; v < 4; v++) cyc.addEdge(v, (v + 1) % 4);
    std::cout << std::boolalpha << "cycle strongly connected: " << isStronglyConnected(cyc) << '\n';
    std::cout << "Activity 4 digraph strongly connected: " << isStronglyConnected(d) << '\n';
}
```

Output (compiled with `g++ -std=c++17 -Wall -fsanitize=address,undefined`):

```text
DFS path 0 to 1: 0 -> 2 -> 4 -> 1
BFS path 0 to 1: 0 -> 4 -> 1
distTo[1] = 2
Activity 4 reachable from 0: 0(d=0) 2(d=1) 4(d=1) 5(d=2) 6(d=3) 7(d=2)
cycle strongly connected: true
Activity 4 digraph strongly connected: false
```

## 14. In-class Activities (with Solutions)

### 14.1 Activity 0: Graph Representation Efficiency (Lecture 16 slide 36)

What are the worst case time complexities for each operation? (n vertices, m edges, no parallel edges, no self-loops; the slide shows the 13-vertex graph with its adjacency lists and the 4-vertex A–D graph with its matrix.)

| | Adjacency List | Adjacency Matrix |
|---|---|---|
| Space | | |
| isAdj(v, w) | | |
| iterate through adj vertices | | |
| addEdge(v, w) | | |

<details>
<summary>Solution</summary>

| | Adjacency List | Adjacency Matrix |
|---|---|---|
| Space | E + V | V² |
| isAdj(v, w) | deg(v) | 1 |
| iterate through adj vertices | deg(v) | V |
| addEdge(v, w) | 1 (deg(v) if it must reject duplicates) | 1 |

The trap: iterating a vertex's neighbors in a matrix costs V even when the vertex has 2 neighbors — the whole row is scanned. addVertex, removeVertex and removeEdge are in [§1](#1-graph-representation-efficiency).

</details>

### 14.2 Activity 1: Undirected DFS on vertex 0 (slide 17)

Run DFS on the following graph starting at vertex 0 (assume `adj` returns the adjacent vertices in increasing numerical order). The slide's table starts with marked[0] = T and everything else F, edgeTo all –.

```viz graph-search
{"edges": "0-2, 0-4, 0-5, 1-4, 1-5, 2-3, 2-4, 4-5", "layout": "0:3,0 3:5,0.3 4:1.5,1 2:4,2.3 1:0,3.2 5:2.4,3.3", "figure": true}
```

**(a)** Which vertices are connected to vertex 0?

**(b)** Identify the path from vertex 0 to vertex 1 based on the results of DFS.

<details>
<summary>Solution</summary>

Lists: 0: 2 4 5 · 1: 4 5 · 2: 0 3 4 · 3: 2 · 4: 0 1 2 5 · 5: 0 1 4.

dfs(0) → 2 (edgeTo[2] = 0) → 3 (edgeTo[3] = 2), 3 is a dead end, back to 2 → 4 (edgeTo[4] = 2) → 1 (edgeTo[1] = 4) → 5 (edgeTo[5] = 1); everything else is already marked.

| v | 0 | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|---|
| marked[] | T | T | T | T | T | T |
| edgeTo[] | – | 4 | 0 | 2 | 2 | 1 |

**(a)** All of them: 0, 1, 2, 3, 4, 5.

**(b)** Follow edgeTo back from 1: 1 ← 4 ← 2 ← 0, so the path is **0 → 2 → 4 → 1** (3 edges, although 0-4-1 has only 2 — DFS doesn't find shortest paths).

```viz graph-search
{"title": "Activity 1 check", "edges": "0-4, 0-2, 0-5, 4-2, 4-1, 4-5, 1-5, 2-3", "layout": "0:3,0 3:5,0.3 4:1.5,1 2:4,2.3 1:0,3.2 5:2.4,3.3", "path": 1}
```

</details>

### 14.3 Activity 2: Digraph DFS from adjacency lists (slide 18)

Given the following adjacency list, visualize the resulting digraph and run DFS on it starting at vertex 0.

| v | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
|---|---|---|---|---|---|---|---|---|
| adj[v] | 3 | 6 | 4 | 1 → 5 | 2 → 7 | 6 → 7 | 2 → 7 | (empty) |

<details>
<summary>Solution</summary>

Edges: 0→3, 1→6, 2→4, 3→1, 3→5, 4→2, 4→7, 5→6, 5→7, 6→2, 6→7 (11 edges; 2 ⇄ 4 is a two-way pair, and 7 has no outgoing edges).

DFS from 0, following each list in order: 0 → 3 → 1 → 6 → 2 → 4 (its first neighbor 2 is already marked) → 7 (7 has no edges, return); back up to 6, whose 7 is marked; back to 3 → 5 (its 6 and 7 are marked). **Visit order: 0, 3, 1, 6, 2, 4, 7, 5** — every vertex is reachable from 0.

| v | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
|---|---|---|---|---|---|---|---|---|
| edgeTo[] | – | 3 | 6 | 0 | 2 | 3 | 1 | 4 |

```viz graph-search
{"title": "Activity 2 check", "lists": "0: 3; 1: 6; 2: 4; 3: 1 5; 4: 2 7; 5: 6 7; 6: 2 7; 7:", "layout": "0:0,0 3:1,0 1:2,0 6:3,0 5:1,1.4 2:3,1.4 4:2,2.4 7:4,2.4"}
```

</details>

### 14.4 Activity 3: BFS search on vertex 0 (slide 28)

Run BFS on the Activity 1 graph starting at vertex 0 (assume the `adj` method returns the adjacent vertices in increasing numerical order). The slide's table has queue, edgeTo[], distTo[] (distTo[0] = 0) and marked.

```viz graph-search
{"edges": "0-2, 0-4, 0-5, 1-4, 1-5, 2-3, 2-4, 4-5", "layout": "0:3,0 3:5,0.3 4:1.5,1 2:4,2.3 1:0,3.2 5:2.4,3.3", "figure": true}
```

Identify the shortest path (hop distance) from vertex 0 to vertex 1 based on BFS.

<details>
<summary>Solution</summary>

Dequeue 0: enqueue 2, 4, 5 (distance 1). Dequeue 2: enqueue 3 (distance 2). Dequeue 4: enqueue 1 (distance 2). Dequeue 5, 3, 1: nothing new.

| v | 0 | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|---|
| edgeTo[] | – | 4 | 0 | 2 | 0 | 0 |
| distTo[] | 0 | 2 | 1 | 2 | 1 | 1 |

Shortest path 0 → 1: 1 ← 4 ← 0, i.e. **0 → 4 → 1**, hop distance **2** (DFS found 0 → 2 → 4 → 1).

```viz graph-search
{"title": "Activity 3 check", "algo": "bfs", "edges": "0-4, 0-2, 0-5, 4-2, 4-1, 4-5, 1-5, 2-3", "layout": "0:3,0 3:5,0.3 4:1.5,1 2:4,2.3 1:0,3.2 5:2.4,3.3", "path": 1}
```

</details>

### 14.5 Activity 4: Digraph BFS from adjacency lists (slide 29)

Given the following adjacency list, visualize the resulting digraph and run BFS on it starting at vertex 0. In what order did you visit the vertices?

| v | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
|---|---|---|---|---|---|---|---|---|
| adj[v] | 2 → 4 | 2 → 5 → 6 | 5 | 5 | 7 | (empty) | (empty) | 6 |

<details>
<summary>Solution</summary>

Edges: 0→2, 0→4, 1→2, 1→5, 1→6, 2→5, 3→5, 4→7, 7→6.

Dequeue 0: enqueue 2, 4. Dequeue 2: enqueue 5. Dequeue 4: enqueue 7. Dequeue 5 (no edges). Dequeue 7: enqueue 6. Dequeue 6.

**Visit order: 0, 2, 4, 5, 7, 6.** Vertices 1 and 3 are **never visited**: no edge points into them, so they can't be reached from 0. distTo: 2, 4 → 1; 5, 7 → 2; 6 → 3.

```viz graph-search
{"title": "Activity 4 check", "algo": "bfs", "lists": "0: 2 4; 1: 2 5 6; 2: 5; 3: 5; 4: 7; 5:; 6:; 7: 6", "layout": "0:0,1 2:1,0 4:1,2 1:2,0.2 5:2.4,1 3:3.4,1 7:2,2.4 6:3.4,2.4"}
```

</details>

### 14.6 Activity 5: Strongly Connected Components (slide 32)

A strongly connected digraph is a directed graph in which it is possible to reach any vertex starting from any other vertex by traversing edges. Given what you have learned so far, how can we determine if a digraph is strongly connected? Explain how the method works.

<details>
<summary>Solution</summary>

Pick any vertex s. Run DFS (or BFS) from s in G: every vertex must be marked (s reaches everyone). Build the reverse digraph Gᴿ and run DFS from s there: every vertex must be marked again (everyone reaches s, because a path s ⇝ v in Gᴿ is a path v ⇝ s in G). If both hold, any u reaches any v via u ⇝ s ⇝ v, so G is strongly connected; if either search misses a vertex, it isn't. Cost: two searches plus building Gᴿ, **O(V + E)**. (Running DFS from every vertex also works, at O(V(V + E)).) See [§12](#12-strong-connectivity) and `isStronglyConnected` in [§13](#13-complete-implementation).

</details>

## 15. Quick Reference & Top 5 Things to Remember

| | DFS | BFS |
|---|---|---|
| Structure | recursion (call stack) | FIFO queue |
| Arrays | marked, edgeTo | marked, edgeTo, distTo |
| Order | as deep as possible, then backtrack | by hop distance from s |
| Path from edgeTo | *a* path | a **shortest** (fewest edges) path |
| Time (adjacency lists) | O(V + E) | O(V + E) |
| Entries examined | 2E undirected, E directed | same |
| After the search | connected? O(1); path O(length) | same, plus distTo[v] O(1) |

| Digraph term | Meaning |
|---|---|
| outdegree / indegree | edges pointing from / to the vertex |
| w reachable from v | a directed path v ⇝ w exists |
| strongly connected (v, w) | mutually reachable |
| strongly connected digraph | every vertex reaches every other |
| strong component | maximal strongly connected subgraph |
| DAG | no directed cycles |

**Top 5 things to remember**

1. DFS: mark v, then recursively visit each unmarked neighbor, setting `edgeTo[w] = v` first; it marks exactly the vertices connected to s.
2. Paths come from following `edgeTo` backward from the destination to s, then reversing.
3. BFS marks a vertex when it is **enqueued**, so `distTo` is the hop distance and its `edgeTo` path has the fewest edges; DFS paths can be longer.
4. Both run in O(V + E) with adjacency lists (2E entries undirected, E directed); the same code works on digraphs because `adj(v)` lists only outgoing edges.
5. Strongly connected ⇔ DFS from s reaches all vertices in G **and** in the reversed graph — O(V + E).
