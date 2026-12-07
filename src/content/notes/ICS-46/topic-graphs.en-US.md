---
title: "Graphs"
summary: "Graphs: vertices and edges, undirected and directed terminology (paths, cycles, components, reachability, strong connectivity, DAGs), the Graph API, density, adjacency matrix vs adjacency lists, depth-first search, breadth-first search with hop distances, testing strong connectivity, and shortest paths in edge-weighted digraphs (edge relaxation, Dijkstra with an indexed min-heap, Bellman-Ford and negative cycles)."
topics:
  - graphs
kind: "topic"
order: 509
---

# Information and Computer Science 46 — Topic: Graphs

## Table of Contents

- [1. Graphs: Vertices and Edges](#1-graphs-vertices-and-edges)
- [2. Undirected Graph Terminology](#2-undirected-graph-terminology)
- [3. Directed Graphs](#3-directed-graphs)
- [4. Representing a Graph](#4-representing-a-graph)
- [5. Depth-First Search](#5-depth-first-search)
- [6. Breadth-First Search](#6-breadth-first-search)
- [7. Strong Connectivity](#7-strong-connectivity)
- [8. Shortest Paths](#8-shortest-paths)
- [9. Complete Implementation](#9-complete-implementation)
- [10. Quick Reference & Top 5 Things to Remember](#10-quick-reference--top-5-things-to-remember)

> This chapter covers graphs from the definitions up: terminology for undirected and directed graphs, the two standard representations and their costs, the two fundamental traversals, depth-first and breadth-first search, and shortest paths in weighted digraphs with Dijkstra's algorithm and Bellman-Ford, with complete C++ code. It assumes linked lists and queues ([Lists, Stacks & Queues](topic-linear.en-US.md)), recursion and big-O ([Algorithm Analysis](topic-analysis.en-US.md)), tree traversals ([Trees](topic-trees.en-US.md)), binary heaps as priority queues ([Heaps & Priority Queues](topic-heaps.en-US.md)), and hash tables for mapping names to vertex ids ([Hash Tables](topic-hashing.en-US.md)).

## 1. Graphs: Vertices and Edges

An **undirected graph** is **a set of vertices (V) connected pairwise by edges (E)**. It is a **more generic model than a tree**: graphs can have **cycles**, and two vertices can be joined by several different paths.

| Example | Vertices | Edges |
|---|---|---|
| A rail network map | stations | track segments between adjacent stations |
| A social network | people (accounts) | friendships |

In an undirected graph the edges are **bidirectional**: the edge v-w can be followed both ways.

> 📘 **Going further**: A tree's subtrees never share nodes, but a graph allows "splits and joins" (two different paths to the same vertex) and cycles. That is exactly why graph traversals must remember which vertices they have already visited — a tree traversal never needs to.

## 2. Undirected Graph Terminology

- **Path**: a sequence of vertices connected by edges. Its **length** is its number of edges.
- **Cycle**: a path whose first and last vertices are the same.
- Two vertices are **connected** if there is a path between them.
- The **degree** of a vertex is the number of edges at it.
- **Connected components**: the separate pieces of a graph, each connected inside, with no edge between pieces. A graph is **connected** if it has one component (a path between every pair of vertices).
- A **tree** is an acyclic connected graph; a tree on V vertices has exactly **V − 1 edges** (e.g. 19 vertices, 18 edges).

```viz graph-search
{"title": "Anatomy of a graph", "edges": "0-1, 1-2, 2-3, 3-4, 4-0, 4-5, 5-6, 6-7, 7-8, 9-10, 10-11, 11-9", "layout": "0:1,0 1:0,0.8 2:0.4,2 3:1.6,2 4:2,0.8 5:3,0.8 6:4,0.2 7:5,0.8 8:6,0.2 9:4,1.9 10:5,2.4 11:6,1.9", "figure": true, "mark": "cycle of length 5 | 长度为 5 的环: 0-1, 1-2, 2-3, 3-4, 4-0; path of length 4 | 长度为 4 的路径: 4-5, 5-6, 6-7, 7-8; vertex of degree 3 | 度为 3 的顶点: 4; another connected component | 另一个连通分量: 9, 10, 11"}
```

```viz graph-search
{"title": "A tree: 8 vertices, 7 edges", "edges": "0-1, 0-2, 1-3, 1-4, 2-5, 2-6, 6-7", "layout": "0:2,0 1:1,1 2:3,1 3:0.5,2 4:1.5,2 5:2.5,2 6:3.5,2 7:3.5,3", "figure": true}
```

Classic graph-processing problems:

| Problem | Description |
|---|---|
| s-t path | Is there a path between s and t? |
| Shortest s-t path | What is the shortest path between s and t? |
| Cycle | Is there a cycle in the graph? |
| Connectivity | Is there a path between every pair of vertices? |
| Euler cycle | Is there a cycle that uses each **edge** exactly once? |
| Hamilton cycle | Is there a cycle that uses each **vertex** exactly once? |

## 3. Directed Graphs

A **directed graph (digraph)** has **directional edges**: v → w points *from* v *to* w and is not the same edge as w → v.

- The **outdegree** of a vertex is the number of edges pointing **from** it; the **indegree** is the number pointing **to** it.
- w is **reachable** from v if there is a **directed path** from v to w.
- v and w are **strongly connected** if they are **mutually reachable**.
- A digraph is **strongly connected** if there is a directed path **from every vertex to every other vertex**.
- A digraph that is not strongly connected consists of **strongly connected components**: **maximal strongly connected subgraphs**.
- A **directed acyclic graph (DAG)** is a digraph with **no directed cycles**.

Typical pieces of a digraph: a directed cycle of length 3, a directed path of length 4, a vertex with indegree 3 and outdegree 2. Is w reachable from v in a large grid of one-way edges? Following arrows by eye is hopeless — graph search answers it mechanically: search from v and check whether w was marked.

```viz graph-search
{"title": "Anatomy of a digraph", "edges": "0->1, 1->2, 2->0, 2->3, 4->3, 5->3, 3->6, 3->7, 7->8, 8->9, 9->10, 10->11", "directed": true, "layout": "0:0,0 1:1,0.6 2:0,1.2 4:1.5,2.4 5:2.6,2.4 3:2,1.3 6:3,0.3 7:3.2,1.4 8:4.2,0.8 9:5,1.6 10:5.8,0.8 11:6.6,1.6", "figure": true, "mark": "directed cycle of length 3 | 长度为 3 的有向环: 0->1, 1->2, 2->0; directed path of length 4 | 长度为 4 的有向路径: 7->8, 8->9, 9->10, 10->11; indegree 3, outdegree 2 | 入度 3、出度 2: 3"}
```

```viz graph-search
{"title": "Strong components", "edges": "0->1, 1->2, 2->0, 2->3, 3->4, 4->3, 4->5, 1->5, 5->6, 6->7, 7->5", "directed": true, "layout": "0:0,0 1:1.4,0 2:0.7,1.2 3:0,2.6 4:1.4,2.6 5:3,1 6:4.2,0.3 7:4.2,1.8", "figure": true, "mark": "strong component {0, 1, 2} | 强连通分量 {0, 1, 2}: 0, 1, 2; strong component {3, 4} | 强连通分量 {3, 4}: 3, 4; strong component {5, 6, 7} | 强连通分量 {5, 6, 7}: 5, 6, 7"}
```

```viz graph-search
{"title": "Is w reachable from v?", "edges": "1->0, 2->1, 2->3, 4->5, 5->6, 7->6, 8->9, 10->9, 10->11, 0->4, 5->1, 6->2, 3->7, 4->8, 9->5, 10->6, 11->7", "directed": true, "names": "8:v 3:w", "layout": "0:0,0 1:1,0 2:2,0 3:3,0 4:0,1 5:1,1 6:2,1 7:3,1 8:0,2 9:1,2 10:2,2 11:3,2", "figure": true, "mark": "start v | 起点 v: 8; target w | 目标 w: 3"}
```

In this smaller one-way grid, DFS from v does mark w, along v → 9 → 5 → 6 → 2 → w.

> 📘 **Going further**: A digraph can "look connected" when its arrows are ignored without being strongly connected; it is then called **weakly connected** (its underlying undirected graph is connected). Every strongly connected digraph is weakly connected, not the other way round.

## 4. Representing a Graph

### 4.1 Vertices as Integers 0 … V−1

Represent vertices as **integers between 0 and V − 1**, so they can index arrays. When the data has names (cities, strings), keep a **symbol table** — a hash table — mapping each name to its vertex id:

| Key (data name) | Value (vertex id) |
|---|---|
| "Seattle" | 0 |
| "San Francisco" | 1 |
| "Los Angeles" | 2 |
| "Chicago" | 3 |
| "Phoenix" | 4 |
| "Houston" | 5 |

A graph is often given as an **edge list**, one edge `v w` per line. The 13-vertex graph used below has edges 0-5, 4-3, 0-1, 9-12, 6-4, 5-4, 0-2, 11-12, 9-10, 0-6, 7-8, 9-11, 5-3 and three connected components: {0, 1, 2, 3, 4, 5, 6}, {7, 8} and {9, 10, 11, 12}.

```viz graph-search
{"title": "The 13-vertex graph", "edges": "0-5, 4-3, 0-1, 9-12, 6-4, 5-4, 0-2, 11-12, 9-10, 0-6, 7-8, 9-11, 5-3", "layout": "0:0,0 1:0.7,0.9 2:1.6,0.9 6:2.6,0.4 3:0.6,1.8 4:1.6,2.1 5:0,2.5 7:4,0.4 8:5,0.4 9:4,1.4 10:5,1.4 11:4,2.4 12:5,2.4", "figure": true}
```

### 4.2 The Graph API

| Member | Meaning |
|---|---|
| `Graph(int v)` | create an empty graph with v vertices |
| `addEdge(int v, int w)` | add an edge v-w |
| `adj(int v)` | the vertices adjacent to v (its **neighbors**) |
| `getV()` | number of vertices |
| `getE()` | number of edges |

Graph algorithms are written against this API, mostly against `adj(v)`. Computing a degree:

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

A `Digraph` has the same API; the only difference is that `addEdge(v, w)` records w in v's list **only** (one-way arrow v → w), while the undirected `Graph` records w in v's list **and** v in w's list.

### 4.3 Density

In a **simple graph** (no parallel edges, no self-loops) with n vertices the number of edges ranges from **0** to **n(n − 1)/2** (every pair joined once). A **dense** graph has close to the maximum (~|V|² edges); a **sparse** graph close to the minimum (~|V| edges). Real-world graphs are usually sparse, and density decides the representation.

### 4.4 Adjacency Matrix

A **|V|-by-|V| boolean 2D array**; for each edge v-w set `adj[v][w] = adj[w][v] = true`. For the edges A-B, A-C, A-D, B-D:

```viz graph-search
{"title": "Edges A-B, A-C, A-D, B-D", "edges": "0-1, 0-2, 0-3, 1-3", "names": "0:A 1:B 2:C 3:D", "layout": "0:0,0 1:2,0 2:0,1.4 3:2,1.4", "figure": true}
```

| | A | B | C | D |
|---|---|---|---|---|
| **A** | 0 | 1 | 1 | 1 |
| **B** | 1 | 0 | 0 | 1 |
| **C** | 1 | 0 | 0 | 0 |
| **D** | 1 | 1 | 0 | 0 |

**O(1)** to look up or add an edge, but **O(V)** to iterate over v's neighbors (the whole row), and **V² space** whatever E is — symmetric, so half of it is redundant in an undirected graph. Good for **dense** graphs; rarely used in practice.

### 4.5 Adjacency Lists

A **vertex-indexed array of lists**: `adj[v]` lists v's neighbors. Space **V + 2E** list entries for an undirected graph (each edge appears in both lists; E for a digraph) → **O(V + E)**. Adding an edge is O(1) (add to the front of the lists); looking up an edge or iterating over v's neighbors takes **degree(v)**. Good for **sparse** graphs — **much more common in the real world** — and every traversal algorithm is based on iterating over neighbors.

Built by adding each new neighbor at the **head** of the list (as a singly linked list's `add` does), each list comes out in reverse edge order. For the 13-vertex graph of [4.1](#41-vertices-as-integers-0--v1):

| v | adj[v] | v | adj[v] |
|---|---|---|---|
| 0 | 6 2 1 5 | 7 | 8 |
| 1 | 0 | 8 | 7 |
| 2 | 0 | 9 | 11 10 12 |
| 3 | 5 4 | 10 | 9 |
| 4 | 5 6 3 | 11 | 9 12 |
| 5 | 3 4 0 | 12 | 11 9 |
| 6 | 0 4 | | |

The C++ representation is a `std::vector` of lists ([section 9](#9-complete-implementation) has the full `Graph` and `Digraph` classes):

```cpp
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
    int V, E;
    std::vector<std::forward_list<int>> adjList;
};
```

> ⚠️ **Pitfall**: The data member and the `adj(v)` member function can't share the name `adj` in C++; name the vector something else (`adjList`). Range-`for` over `adj(v)` also needs a list type with `begin()` / `end()`.

### 4.6 Matrix vs Lists

For V vertices and E edges (no parallel edges, no self-loops):

| Operation | Adjacency lists | Adjacency matrix |
|---|---|---|
| Space | **E + V** | **V²** |
| isAdj(v, w) | **deg(v)** | **1** |
| Iterate over adjacent vertices | **deg(v)** | **V** |
| addEdge(v, w) | **1** (deg(v) to reject a duplicate) | **1** |
| addVertex | O(1) amortized (push an empty list) | O(V²) (allocate (V+1)² cells and copy) |
| removeVertex(v) | O(V + E) (drop its list, remove v from every other list) | O(V²) (rebuild without row and column v) |
| removeEdge(v, w) | O(deg(v) + deg(w)) | O(1) |

### 4.7 Practice

#### Adjacency list and matrix of a 7-vertex graph

Create the adjacency list and the adjacency matrix of this graph:

```viz graph-search
{"edges": "3-4, 4-5, 3-1, 4-2, 1-2, 5-6, 1-0, 2-0", "layout": "3:0,0 4:1,0 5:2,0 1:0,1 2:1,1 6:2,1 0:0.5,2", "figure": true}
```

<details>
<summary>Solution</summary>

Adjacency lists (in increasing order; built with add-at-head, each list comes out in reverse insertion order):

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

#### Fill in the cost table

What are the worst case time complexities for each operation? (n vertices, m edges, no parallel edges, no self-loops.)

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

The trap: iterating a vertex's neighbors in a matrix costs V even when the vertex has 2 neighbors — the whole row is scanned.

</details>

#### Edge counts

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

## 5. Depth-First Search

### 5.1 The Maze Strategy

DFS mimics a classic strategy from Greek myth for exploring a maze: **Theseus unrolled a thread so he could retrace his steps**. Also known as **Trémaux's algorithm**: mark each **intersection (vertex)** visited, mark each **corridor (edge)** traversed, and keep track of the way back to the entrance (**start vertex**) with a **rope — the recursion stack**.

To visit vertex v:

1. **Mark** vertex v.
2. **Recursively visit all unmarked vertices w adjacent to v.**

Two arrays: **`marked`** (initially false) and **`edgeTo`** (initially −1); `edgeTo[w] = v` records the edge v-w that first reached w. Applications: **find all vertices connected to a given vertex**, **find a path between two vertices**; on digraphs also topological sort and directed cycle detection.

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

The **same code works on a digraph** (take a `const Digraph&`): `G.adj(v)` naturally restricts the traversal to outgoing edges.

> ⚠️ **Pitfall**: The `if (!marked[w])` test is what makes this work on graphs. Without it, DFS revisits vertices reachable by two paths and recurses forever around a cycle (0 → 2 → 4 → 0 → …). Set `edgeTo[w]` *before* the recursive call, so it records the edge that first reached w.

### 5.2 Trace and Finding Paths

DFS from 0 on the 13-vertex graph of [4.1](#41-vertices-as-integers-0--v1), lists as in [4.5](#45-adjacency-lists):

| v | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7–12 |
|---|---|---|---|---|---|---|---|---|
| marked[] | T | T | T | T | T | T | T | F |
| edgeTo[] | – | 0 | 0 | 5 | 6 | 4 | 0 | – |

- **At the end of DFS(start) we have all vertices connected to start** — and only those (7–12 are in other components).
- **The path from start to a vertex**: start from the destination and follow `edgeTo` back, then reverse. pathTo(3): 3 ← 5 ← 4 ← 6 ← 0, so 0 → 6 → 4 → 5 → 3 — a valid path, but not the shortest (0-5-3 has 2 edges). The `edgeTo` links form a tree rooted at the start.

Step through it; switch to BFS, or try your own edges (← / → keys work when the demo is focused):

```viz graph-search
{"title": "DFS from 0 (lists built by add-at-head)", "edges": "0-5, 4-3, 0-1, 9-12, 6-4, 5-4, 0-2, 11-12, 9-10, 0-6, 7-8, 9-11, 5-3", "adj": "head", "layout": "0:0,0 1:0.7,0.9 2:1.6,0.9 6:2.6,0.4 3:0.6,1.8 4:1.6,2.1 5:0,2.5 7:3.5,0.4 8:4.5,0.4 9:3.5,1.4 10:4.5,1.4 11:3.5,2.4 12:4.5,2.4", "path": 3, "interactive": true}
```

In summary: **goal** — find all vertices connected to s and a path to each; **idea** — mimic maze exploration; **algorithm** — recursion (the ball of string), mark each visited vertex and the edge taken to it, and retrace steps when there are no unvisited options. **Started at s, DFS marks exactly the vertices connected to s.**

### 5.3 Analysis

**DFS marks all vertices connected to s in time proportional to |V| + |E|** — **O(V + E)** with adjacency lists: initializing `marked` and `edgeTo` is O(V), and each adjacency-list entry is examined exactly once — **2|E|** entries in an undirected graph, **|E|** in a digraph. Afterwards:

| Query | Cost |
|---|---|
| Is v connected to s? | **O(1)** — read `marked[v]` |
| The s–v path (if it exists) | **O(length of the path)** — follow `edgeTo` |

> 📘 **Going further**: On an adjacency matrix, finding v's neighbors scans a whole row, so a full traversal costs Θ(V²) whatever E is. And the recursion can go V frames deep on a long chain, which can overflow the call stack on huge graphs; an explicit stack avoids that.

### 5.4 Practice

#### DFS on an undirected graph

Run DFS on the following graph starting at vertex 0 (assume `adj` returns the adjacent vertices in increasing numerical order).

```viz graph-search
{"edges": "0-2, 0-4, 0-5, 1-4, 1-5, 2-3, 2-4, 4-5", "layout": "0:3,0 3:5,0.3 4:1.5,1 2:4,2.3 1:0,3.2 5:2.4,3.3", "figure": true}
```

**(a)** Which vertices are connected to vertex 0? **(b)** Identify the path from vertex 0 to vertex 1 based on the results of DFS.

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
{"title": "DFS check", "edges": "0-4, 0-2, 0-5, 4-2, 4-1, 4-5, 1-5, 2-3", "layout": "0:3,0 3:5,0.3 4:1.5,1 2:4,2.3 1:0,3.2 5:2.4,3.3", "path": 1}
```

</details>

#### DFS on a digraph given by adjacency lists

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
{"title": "Digraph DFS check", "lists": "0: 3; 1: 6; 2: 4; 3: 1 5; 4: 2 7; 5: 6 7; 6: 2 7; 7:", "layout": "0:0,0 3:1,0 1:2,0 6:3,0 5:1,1.4 2:3,1.4 4:2,2.4 7:4,2.4"}
```

</details>

## 6. Breadth-First Search

### 6.1 The Algorithm

BFS from source vertex s:

1. Put s on a **queue** and mark it as visited.
2. Repeat until the queue is empty: **dequeue** vertex v; **enqueue each of v's unmarked neighbors and mark them**.

**BFS traverses vertices in order of hop distance from s** — s, then everything one edge away, then two edges away — because the FIFO queue finishes one distance before it starts the next. After BFS we know **the vertices connected to s** and the **hop distance** to each (`distTo`); following `edgeTo` back gives a path with the **fewest edges**.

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

A vertex is **marked when it is enqueued**, not when it is dequeued, so it can never enter the queue twice; `distTo[w] = distTo[v] + 1` records the hop distance. On a digraph the same code enqueues the unmarked vertices pointing *from* v.

### 6.2 Trace

BFS from 0 on a 6-vertex graph (edges 0-5, 2-4, 2-3, 1-2, 0-1, 3-4, 3-5, 0-2, lists built at the head):

| v | 0 | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|---|
| edgeTo[] | – | 0 | 0 | 2 | 2 | 0 |
| distTo[] | 0 | 1 | 1 | 2 | 2 | 1 |

```viz graph-search
{"title": "BFS from 0", "algo": "bfs", "edges": "0-5, 2-4, 2-3, 1-2, 0-1, 3-4, 3-5, 0-2", "adj": "head", "layout": "0:0,0 1:1,0.8 2:3,0 3:1.4,1.6 4:3,2 5:0,2", "path": 4, "interactive": true}
```

On a digraph, BFS follows edges only in their direction. For example, on the digraph 0→2, 0→1, 1→2, 2→4, 4→3, 3→2, 3→5, 5→0, BFS from 0 gives edgeTo = – 0 0 4 2 3 and distTo = 0 1 1 3 2 4 for vertices 0–5: the edge 5→0 is useless going out from 0, so 5 is four hops away (0→2→4→3→5).

### 6.3 Cost, and DFS vs BFS

BFS takes **O(E + V)**: every vertex is enqueued at most once and every adjacency-list entry is examined once.

| Problem | Use |
|---|---|
| Single-source reachability (which vertices can s reach?) | **DFS or BFS** |
| Shortest path (fewest edges / hops) | **BFS** |

DFS's path to a vertex can be long (0 → 6 → 4 → 5 → 3 in [5.2](#52-trace-and-finding-paths)), while BFS's `edgeTo` always gives a path with the fewest edges, because vertices are discovered in order of distance.

### 6.4 Practice

#### BFS on an undirected graph

Run BFS on this graph starting at vertex 0 (assume the `adj` method returns the adjacent vertices in increasing numerical order):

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
{"title": "BFS check", "algo": "bfs", "edges": "0-4, 0-2, 0-5, 4-2, 4-1, 4-5, 1-5, 2-3", "layout": "0:3,0 3:5,0.3 4:1.5,1 2:4,2.3 1:0,3.2 5:2.4,3.3", "path": 1}
```

</details>

#### BFS on a digraph given by adjacency lists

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
{"title": "Digraph BFS check", "algo": "bfs", "lists": "0: 2 4; 1: 2 5 6; 2: 5; 3: 5; 4: 7; 5:; 6:; 7: 6", "layout": "0:0,1 2:1,0 4:1,2 1:2,0.2 5:2.4,1 3:3.4,1 7:2,2.4 6:3.4,2.4"}
```

</details>

#### DFS and BFS on a 12-vertex graph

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
{"title": "12-vertex graph (switch DFS / BFS)", "edges": "8-4, 2-3, 1-11, 0-6, 3-6, 10-3, 7-11, 7-8, 11-8, 2-0, 6-2, 5-2, 5-10, 5-0, 8-1, 4-1", "layout": "0:0,1 2:1,0 3:2,0 6:1,2 5:0,3 10:2,3 9:3,1.5 1:4,0 4:5,0 8:5,1.5 11:4,3 7:5,3"}
```

</details>

#### DFS and BFS on a digraph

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

## 7. Strong Connectivity

How can we tell whether a digraph is strongly connected (any vertex reachable from any other)? With only DFS/BFS: it is strongly connected **iff some vertex s reaches every vertex, and every vertex reaches s** (then any u reaches any v through s: u ⇝ s ⇝ v).

1. Run DFS (or BFS) from s in G. If some vertex is unmarked, s can't reach it → **not** strongly connected.
2. Build the **reverse** digraph Gᴿ (every edge flipped: O(V + E)) and run DFS from s in Gᴿ. A path s ⇝ v in Gᴿ is a path v ⇝ s in G. If some vertex is unmarked → **not** strongly connected.
3. Otherwise it **is** strongly connected. Total: **O(V + E)**.

The naive alternative — run DFS from **every** vertex and check that each reaches all — also works but costs O(V·(V + E)).

> 📘 **Going further**: Finding all the strong components (not just a yes/no) takes the Kosaraju-Sharir algorithm — two DFS passes, also O(V + E) — or Tarjan's algorithm. A DAG's strong components are its single vertices.

### 7.1 Practice

#### Is a digraph strongly connected?

A strongly connected digraph is a directed graph in which it is possible to reach any vertex starting from any other vertex by traversing edges. How can we determine if a digraph is strongly connected using DFS or BFS? Explain how the method works.

<details>
<summary>Solution</summary>

Pick any vertex s. Run DFS (or BFS) from s in G: every vertex must be marked (s reaches everyone). Build the reverse digraph Gᴿ and run DFS from s there: every vertex must be marked again (everyone reaches s, because a path s ⇝ v in Gᴿ is a path v ⇝ s in G). If both hold, any u reaches any v via u ⇝ s ⇝ v, so G is strongly connected; if either search misses a vertex, it isn't. Cost: two searches plus building Gᴿ, **O(V + E)**. `isStronglyConnected` in [section 9](#9-complete-implementation) implements it.

</details>

## 8. Shortest Paths

### 8.1 Edge-weighted digraphs and the problem

An **edge-weighted digraph** puts a weight (a cost) on every directed edge: a distance, a travel time, a price — anything that adds up along a path. A **shortest path from s to t** is a directed path from s to t whose total weight is minimal; no other s ⇝ t path weighs less. Shortest means least total weight, not fewest edges: a path with more edges can be shorter. 4→5 and 5→4 are two different edges, each with its own weight.

| Variant | Shortest paths … |
|---|---|
| Single source | from one vertex s to every other vertex |
| Single sink | from every vertex to one vertex t |
| Source-sink | from one vertex s to another vertex t (what a navigation app answers) |
| All pairs | from every vertex to every other vertex |

This chapter solves the single-source problem. Assumptions:

1. **Reachability**: not every vertex needs to be reachable from s (its distance stays ∞).
2. **Edge weights decide the algorithm**: non-negative weights only → **Dijkstra**; negative weights allowed → **Bellman-Ford**.
3. **Uniqueness and simplicity**: shortest paths need not be unique, but they are **simple** (no repeated vertex), so a shortest path has at most V − 1 edges.

### 8.2 The APIs and the shortest-paths tree

| `DirectedEdge` | |
|---|---|
| `DirectedEdge(int v, int w, double weight)` | a weighted edge from v to w |
| `int from()` / `int to()` | source v / destination w |
| `double weight()` | the weight |

An `EdgeWeightedDigraph` is a digraph whose adjacency lists hold `DirectedEdge`s: `addEdge(e)` puts e only in `adj[e.from()]`, at the head of the list (so each list is in reverse insertion order).

| `SP` (single-source shortest paths) | |
|---|---|
| `SP(const EdgeWeightedDigraph& G, int s)` | shortest paths from s in G |
| `double distTo(int v)` | length of the shortest path from s to v (∞ if none) |
| `pathTo(int v)` | the edges along that path, as a list |
| `bool hasPathTo(int v)` | is there a path from s to v? |

The answer is a **shortest-paths tree (SPT)**: a directed tree rooted at s that contains every vertex reachable from s, in which every tree path is a shortest path in the digraph. It is stored in two vertex-indexed arrays, exactly like the `edgeTo` of DFS and BFS but with edges and weights:

- **`edgeTo[v]`** — the last edge on a shortest path from s to v;
- **`distTo[v]`** — the length of that path.

`pathTo(v)` follows `edgeTo` back from v until it reaches s, adding each edge at the head of a list. Example: an 8-vertex digraph whose SPT from 0 has edgeTo[6] = 3→6, edgeTo[3] = 7→3, edgeTo[7] = 2→7, edgeTo[2] = 0→2 gives the path 0→2→7→3→6, of length 0.26 + 0.34 + 0.39 + 0.52 = 1.51.

### 8.3 Edge relaxation

Both algorithms are built on one operation. **Relaxing edge v→w** asks: is going to v and then along v→w shorter than the best path to w known so far? If so, update w.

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

Example: distTo[v] = 3.1, weight(v→w) = 1.3, distTo[w] = 3.3. Since 3.1 + 1.3 = 4.4 > 3.3, v→w is **ineligible** and nothing changes.

Start with distTo[s] = 0 and every other distTo = ∞. Relaxation only ever lowers a distTo. When **no edge can be relaxed any more** — distTo[w] ≤ distTo[v] + weight(v→w) for every edge — the distTo values are the shortest distances. Dijkstra and Bellman-Ford differ only in the order in which they relax edges.

### 8.4 Dijkstra's algorithm

**Consider vertices in increasing order of distance from s; add the closest non-tree vertex to the tree and relax all edges leaving it**:

1. distTo[s] = 0, every other distTo = ∞; put s in a **min priority queue** keyed by distTo.
2. Repeat: delete the vertex v with the smallest distTo (its distance is now final) and relax every edge v→w. When distTo[w] drops, insert w, or **decrease its key** if it is already in the queue.
3. Stop when the queue is empty. For a single destination t, stop as soon as t is deleted.

The queue is an **indexed min-heap**: key = distTo, value = the vertex, plus an index (vertex → heap position) so decrease-key can find w and swim it up. Step through Dijkstra from 0 below (← / → keys work when the demo is focused):

```viz shortest-path
{"title": "Dijkstra from 0", "edges": "0->1:5, 0->4:9, 0->7:8, 1->2:12, 1->3:15, 1->7:4, 2->3:3, 2->6:11, 3->6:9, 4->5:4, 4->6:20, 4->7:5, 5->2:1, 5->6:13, 7->5:6, 7->2:7", "algo": "dijkstra", "path": 6, "layout": "0:0,0.8 1:1.7,0 3:4,0 7:1.7,1.3 2:3.3,1.3 5:2.2,2.3 4:0,3.1 6:5,3.1", "interactive": true}
```

Vertices join the tree in the order 0 (0), 1 (5), 7 (8), 4 (9), 5 (13), 2 (14), 3 (17), 6 (25). Overwritten on the way: distTo[2] 17 → 15 → 14, distTo[3] 20 → 17, distTo[6] 29 → 26 → 25.

| v | distTo[] | edgeTo[] |
|---|---|---|
| 0 | 0 | – |
| 1 | 5 | 0→1 |
| 2 | 14 | 5→2 |
| 3 | 17 | 2→3 |
| 4 | 9 | 0→4 |
| 5 | 13 | 4→5 |
| 6 | 25 | 2→6 |
| 7 | 8 | 0→7 |

**Cost** with a binary heap: insert, delete-min and decrease-key are each O(log V). V delete-mins cost O(V log V); E relaxations, each of which may decrease a key, cost O(E log V). Total **O(E log V + V log V)**, written **O(E log V)** for a connected graph (E ≥ V − 1). Extra space **O(V)**.

> 📘 **Going further**: Without decrease-key, the "lazy" version pushes w again with its new key and skips a vertex already in the tree when a stale copy comes out; the heap holds up to E entries, still O(E log V). With an unsorted array instead of a heap, Dijkstra costs O(V²), better for very dense graphs.

**No negative weights.** Once a vertex is deleted from the queue, Dijkstra never revisits it. With non-negative weights that is safe: vertices come out in increasing order of distance, and any path found later goes through a vertex at least as far away. A negative edge breaks this. Example: 0→1 (2), 0→2 (5), 2→1 (−4), 1→3 (3). Dijkstra deletes 1 at distance 2 and sets distTo[3] = 5; later 2→1 would give 1 the distance 1, but 1 is already final, so Dijkstra reports 5 for vertex 3 while 0→2→1→3 costs 4.

### 8.5 Bellman-Ford

1. distTo[v] = ∞ and edgeTo[v] = null for every v; distTo[s] = 0.
2. **Repeat V − 1 times: relax all edges.** The edges may be relaxed in any order within a pass; the order changes the intermediate tables, not the final distances.
3. **Stop early** when a pass changes nothing.
4. Usually run **one more pass (V in total)**: if any distTo still drops, there is a **negative cycle** reachable from s.

Why V − 1 passes are enough: a shortest path is simple, so it has at most V − 1 edges, and **each pass settles at least one more hop along every shortest path from s** (after pass k, every vertex whose shortest path has ≤ k edges has its final distTo). If pass V still changes something, some path with V or more edges is shorter, which only a negative cycle allows.

A **negative cycle** is a directed cycle whose weights sum to a negative number. Going around it once more always shortens the path, so a vertex reachable through it has no shortest path at all.

Below, Bellman-Ford on the digraph from [section 8.4](#84-dijkstras-algorithm), relaxing the edges vertex by vertex (0→1 0→4 0→7 1→2 1→3 1→7 2→3 2→6 3→6 4→5 4→6 4→7 5→2 5→6 7→5 7→2) every pass:

```viz shortest-path
{"title": "Bellman-Ford from 0", "edges": "0->1:5, 0->4:9, 0->7:8, 1->2:12, 1->3:15, 1->7:4, 2->3:3, 2->6:11, 3->6:9, 4->5:4, 4->6:20, 4->7:5, 5->2:1, 5->6:13, 7->5:6, 7->2:7", "algo": "bellman-ford", "path": 6, "layout": "0:0,0.8 1:1.7,0 3:4,0 7:1.7,1.3 2:3.3,1.3 5:2.2,2.3 4:0,3.1 6:5,3.1"}
```

| Pass | Changes |
|---|---|
| 1 | 1 = 5, 4 = 9, 7 = 8, 2 = 17 (1→2), 3 = 20 (1→3), 6 = 28 (2→6), 5 = 13, 2 = 14 (5→2), 6 = 26 (5→6) |
| 2 | 3 = 17 (2→3), 6 = 25 (2→6): 2→3 comes before 5→2 in the order, so the better distTo[2] reaches 3 one pass later |
| 3 | nothing changes → stop |

The result is the same tree Dijkstra found.

| | Dijkstra | Bellman-Ford |
|---|---|---|
| Worst-case time | O(E log V) | O(E · V) |
| Extra space | O(V) | O(V) |
| Graphs with cycles | yes | yes |
| Negative edge weights | **no** | **yes**, as long as no cycle sums to a negative weight |

> ⚠️ **Pitfall**: In an **undirected** graph every edge works both ways, so a single negative edge u–v is already a negative cycle (u→v→u). Neither algorithm gives shortest paths there.

> 📘 **Going further**: A practical Bellman-Ford keeps a FIFO queue of the vertices whose distTo changed in the last pass and relaxes only their edges, since no other edge can change anything. Same O(EV) worst case, usually much faster.

### 8.6 Practice

#### Dijkstra by hand (1)

Run Dijkstra's algorithm on the following graph with 0 being the starting vertex, and fill in distTo[] and edgeTo[].

```viz shortest-path
{"edges": "0->1:8, 0->3:5, 0->2:2, 1->5:13, 3->1:2, 3->5:6, 2->3:2, 2->4:5, 3->4:1, 3->6:3, 4->6:1, 5->7:3, 5->6:2, 6->7:6", "layout": "0:0,1.2 1:1.5,0 3:2.5,1.2 2:1.5,2.4 5:3.6,0 4:3.6,2.4 7:5,0.6 6:5,1.8", "figure": true}
```

<details>
<summary>Solution</summary>

Delete order (distance): 0 (0), 2 (2), 3 (4), 4 (5), 1 (6), 6 (6), 5 (10), 7 (12).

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

0→2→3 (4) beats 0→3 (5), and 3 then improves 1, 4 and 6. 1 and 6 tie at 6 (either may be deleted first). 1→5 (19), 5→7 (13) and 5→6 (12) improve nothing.

```viz shortest-path
{"title": "Dijkstra from 0", "edges": "0->1:8, 0->3:5, 0->2:2, 1->5:13, 3->1:2, 3->5:6, 2->3:2, 2->4:5, 3->4:1, 3->6:3, 4->6:1, 5->7:3, 5->6:2, 6->7:6", "algo": "dijkstra", "path": 7, "layout": "0:0,1.2 1:1.5,0 3:2.5,1.2 2:1.5,2.4 5:3.6,0 4:3.6,2.4 7:5,0.6 6:5,1.8"}
```

</details>

#### Dijkstra by hand (2)

Run Dijkstra's algorithm on this weighted directed graph, starting at vertex A.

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

Only E is ever overwritten: A→E sets 12, then C (deleted at 7) relaxes C→E to 9. C→B (10), C→D (8) and G→D (9) improve nothing.

```viz shortest-path
{"title": "Dijkstra from A", "edges": "0->1:2, 0->2:7, 0->4:12, 1->3:2, 2->1:3, 2->3:1, 2->4:2, 3->5:2, 4->0:4, 4->6:7, 5->6:2, 6->3:1", "names": "A B C D E F G", "algo": "dijkstra", "layout": "0:0,1 1:1,0 2:1.6,1.2 3:3,1.2 4:1.6,2.3 5:3,2.3 6:2.3,3.2"}
```

</details>

#### Bellman-Ford with negative edges

Run Bellman-Ford with 1 as the starting vertex, relaxing the edges in this order every pass (`from to weight`): 1 2 10 · 3 2 1 · 3 4 1 · 4 5 3 · 5 6 −1 · 7 6 −1 · 8 7 1 · 1 8 8 · 7 2 −4 · 2 6 2 · 6 3 −2 · 9 5 −10 · 9 4 7. Give distTo after each pass.

```viz shortest-path
{"edges": "0->1:10, 2->1:1, 2->3:1, 3->4:3, 4->5:-1, 6->5:-1, 7->6:1, 0->7:8, 6->1:-4, 1->5:2, 5->2:-2, 8->4:-10, 8->3:7", "names": "1 2 3 4 5 6 7 8 9", "layout": "0:1,0 1:2.6,0 2:3.6,1 3:3.6,2.2 4:2.6,3.2 5:1,3.2 6:0,2.2 7:0,1 8:4.6,3.4", "figure": true}
```

<details>
<summary>Solution</summary>

| v | pass 1 | pass 2 | pass 3 | pass 4 |
|---|---|---|---|---|
| 1 | 0 | 0 | 0 | 0 |
| 2 | 10 (1→2) | **5** (7→2) | 5 | 5 |
| 3 | 10 (6→3) | **5** (6→3) | 5 | 5 |
| 4 | ∞ | 11 (3→4) | **6** (3→4) | 6 |
| 5 | ∞ | 14 (4→5) | **9** (4→5) | 9 |
| 6 | 12 (2→6) | **7** (2→6) | 7 | 7 |
| 7 | ∞ | 9 (8→7) | 9 | 9 |
| 8 | 8 (1→8) | 8 | 8 | 8 |
| 9 | ∞ | ∞ | ∞ | ∞ |

Pass 4 changes nothing, so it stops early. In pass 1, 8→7 comes before 1→8, so 7 is set only in pass 2; 2→6 and 6→3 come after 1→2, so 6 and 3 are set in pass 1. There is no negative cycle (2→6→3→2 costs 1), and 9 has no incoming edge, so it stays ∞ and its −10 edge never matters.

```viz shortest-path
{"title": "Bellman-Ford from 1, edges in the listed order", "edges": "0->1:10, 2->1:1, 2->3:1, 3->4:3, 4->5:-1, 6->5:-1, 7->6:1, 0->7:8, 6->1:-4, 1->5:2, 5->2:-2, 8->4:-10, 8->3:7", "names": "1 2 3 4 5 6 7 8 9", "algo": "bellman-ford", "order": "input", "detail": "pass", "layout": "0:1,0 1:2.6,0 2:3.6,1 3:3.6,2.2 4:2.6,3.2 5:1,3.2 6:0,2.2 7:0,1 8:4.6,3.4"}
```

</details>

#### The extra pass

Bellman-Ford is usually run for V passes rather than V − 1. What does the extra pass tell us?

<details>
<summary>Solution</summary>

Whether a negative cycle is reachable from s. After V − 1 passes every simple shortest path is settled; if pass V still lowers some distTo, a path with V or more edges is shorter, which only a negative cycle allows. If pass V changes nothing, the distances are final.

</details>

## 9. Complete Implementation

`Graph` and `Digraph` on adjacency lists (`std::forward_list` with `push_front`, so each list is in reverse insertion order; `Digraph::reverse()` for strong connectivity), one class template for DFS on either kind of graph, BFS with hop distances, `hasPathTo` / `pathTo` / `dist` queries, and `isStronglyConnected`. `main` replays the undirected DFS / BFS practice problem and the digraph BFS one.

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

// One template serves Graph and Digraph.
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

// Strongly connected iff s reaches every vertex in G and in G reversed.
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
    // push_front reverses, so add the edges in reverse
    // order (each vertex's neighbours were listed in increasing order).
    Graph g(6);
    int es[][2] = {{0,2},{2,3},{0,4},{1,4},{2,4},{0,5},{1,5},{4,5}};
    for (int i = 7; i >= 0; i--) g.addEdge(es[i][0], es[i][1]);
    DepthFirstSearch<Graph> dfs(g, 0);
    std::cout << "DFS path 0 to 1: "; printPath(dfs.pathTo(1));
    BreadthFirstSearch<Graph> bfs(g, 0);
    std::cout << "BFS path 0 to 1: "; printPath(bfs.pathTo(1));
    std::cout << "distTo[1] = " << bfs.dist(1) << '\n';

    // the digraph BFS practice problem (lists 0: 2 4 | 1: 2 5 6 | 2: 5 | 3: 5 | 4: 7 | 7: 6)
    Digraph d(8);
    int ds[][2] = {{0,2},{0,4},{1,2},{1,5},{1,6},{2,5},{3,5},{4,7},{7,6}};
    for (int i = 8; i >= 0; i--) d.addEdge(ds[i][0], ds[i][1]);
    BreadthFirstSearch<Digraph> b(d, 0);
    std::cout << "reachable from 0:";
    for (int v = 0; v < 8; v++) if (b.hasPathTo(v)) std::cout << ' ' << v << "(d=" << b.dist(v) << ')';
    std::cout << '\n';

    Digraph cyc(4);                // 0->1->2->3->0
    for (int v = 0; v < 4; v++) cyc.addEdge(v, (v + 1) % 4);
    std::cout << std::boolalpha << "cycle strongly connected: " << isStronglyConnected(cyc) << '\n';
    std::cout << "digraph d strongly connected: " << isStronglyConnected(d) << '\n';
}
```

Output (compiled with `g++ -std=c++17 -Wall -fsanitize=address,undefined`):

```text
DFS path 0 to 1: 0 -> 2 -> 4 -> 1
BFS path 0 to 1: 0 -> 4 -> 1
distTo[1] = 2
reachable from 0: 0(d=0) 2(d=1) 4(d=1) 5(d=2) 6(d=3) 7(d=2)
cycle strongly connected: true
digraph d strongly connected: false
```

## 10. Quick Reference & Top 5 Things to Remember

| Representation | Space | Edge lookup | Iterate adj(v) | Add edge |
|---|---|---|---|---|
| Adjacency matrix | V² | O(1) | O(V) | O(1) |
| Adjacency lists | V + E | degree(v) | degree(v) | O(1) |

| | DFS | BFS |
|---|---|---|
| Structure | recursion (call stack) | FIFO queue |
| Arrays | marked, edgeTo | marked, edgeTo, distTo |
| Order | as deep as possible, then backtrack | by hop distance from s |
| Path from edgeTo | *a* path | a **shortest** (fewest edges) path |
| Time (adjacency lists) | O(V + E) | O(V + E) |
| After the search | connected? O(1); path O(length) | same, plus distTo[v] O(1) |

| Digraph term | Meaning |
|---|---|
| outdegree / indegree | edges pointing from / to the vertex |
| w reachable from v | a directed path v ⇝ w exists |
| strongly connected digraph | every vertex reaches every other |
| strong component | maximal strongly connected subgraph |
| DAG | no directed cycles |

| Shortest paths | Dijkstra | Bellman-Ford |
|---|---|---|
| Idea | delete the closest non-tree vertex, relax its edges | relax every edge, V − 1 passes |
| Data structure | indexed min-heap (key = distTo) | only distTo / edgeTo |
| Time | O(E log V + V log V) → O(E log V) | O(E · V) |
| Extra space | O(V) | O(V) |
| Negative weights | no | yes, unless a negative cycle (found by pass V) |
| Early stop | once the target is deleted | once a pass changes nothing |

**Top 5 things to remember**

1. A simple graph on n vertices has 0 to n(n − 1)/2 edges; adjacency lists (V + E space, iterate in degree(v)) suit sparse graphs, the matrix (V², O(1) edge lookup, O(V) to iterate a row) suits dense ones.
2. DFS: mark v, then recursively visit each unmarked neighbor, setting `edgeTo[w] = v` first; it marks exactly the vertices connected to s, and following `edgeTo` back from t gives a path.
3. BFS marks a vertex when it is **enqueued**, so `distTo` is the hop distance and its `edgeTo` path has the fewest edges; DFS and BFS both run in O(V + E) with adjacency lists.
4. Strongly connected ⇔ DFS from s reaches all vertices in G **and** in the reversed graph — O(V + E).
5. Shortest paths = repeated `relax(v→w)`: Dijkstra deletes vertices in distTo order from an indexed min-heap (O(E log V), no negative edges, a deleted vertex is final); Bellman-Ford relaxes every edge V − 1 times (O(EV), negative edges fine, a change in pass V means a negative cycle).
