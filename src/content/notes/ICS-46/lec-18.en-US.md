---
title: "Shortest Paths: Dijkstra & Bellman-Ford"
summary: "Edge-weighted digraphs, shortest-path variants and assumptions, the DirectedEdge and single-source shortest-path APIs, the shortest-paths tree (distTo / edgeTo), edge relaxation, Dijkstra's algorithm with an indexed min-heap (O(E log V), no negative weights), and Bellman-Ford (V − 1 passes, early stop, negative-cycle check, O(EV))."
topics:
  - graphs
---

# Information and Computer Science 46 — Lecture 18: Graphs 2

## Table of Contents

- [1. Edge-Weighted Digraphs and Shortest Paths](#1-edge-weighted-digraphs-and-shortest-paths)
- [2. The APIs and the Adjacency Lists](#2-the-apis-and-the-adjacency-lists)
- [3. The Shortest-Paths Tree: distTo and edgeTo](#3-the-shortest-paths-tree-distto-and-edgeto)
- [4. Edge Relaxation](#4-edge-relaxation)
- [5. Dijkstra's Algorithm](#5-dijkstras-algorithm)
- [6. Bellman-Ford](#6-bellman-ford)
- [7. In-class Activities (with Solutions)](#7-in-class-activities-with-solutions)
- [8. Quick Reference & Top 5 Things to Remember](#8-quick-reference--top-5-things-to-remember)

> UCI ICS 46: Data Structure Implementation and Analysis — Prof. Tom Yeh, Fall 2026, 12/3/26
> Built from the Lecture 18 slides (the posted copy with solutions), with algs4 §4.4 Shortest Paths and Thornton's ICS 46 Shortest Paths notes as supplements. Organized by concept, not by source.

> 📅 **Class logistics**: Final exam Tue 12/8, 4:00–6:00 p.m.; final review in Friday's discussion
> HW 8 & Lab 7 due date moved to Monday 12/7 · no submission for today's activities · course evaluation closes 12/4/26 (0.5% extra credit)

---

## 1. Edge-Weighted Digraphs and Shortest Paths

An **edge-weighted digraph** is a digraph with a weight (a cost) on every edge. A **shortest path from s to t** is a directed path from s to t such that no other such path has a lower total weight (the sum of its edges' weights). The slide's example is algs4's tinyEWD: 8 vertices and 15 edges such as 4→5 0.35, 5→4 0.35, 0→2 0.26 — note that 4→5 and 5→4 are two different edges, each with its own weight.

Variants (slide 6):

| Variant | Shortest paths … |
|---|---|
| Single source | from one vertex s to every other vertex (what this lecture computes) |
| Single sink | from every vertex to one vertex t |
| Source-sink | from one vertex s to another vertex t |
| All pairs | from every vertex to every other vertex |

Navigation software answers source-sink queries ([slide question](#71-question-which-variant-does-navigation-software-use-slide-6)).

Assumptions (slide 7):

1. **Reachability**: not every vertex needs to be reachable from s (its distance stays ∞).
2. **Edge weights decide the algorithm**: non-negative weights only → **Dijkstra**; negative weights allowed → **Bellman-Ford**.
3. **Uniqueness and simplicity**: shortest paths are not necessarily unique, but they are **simple** (no vertex repeated), so a shortest path has at most V − 1 edges.

> 📘 **Beyond the lecture**: The weights need not be distances: times, costs, anything additive. And "shortest" is about total weight, not the number of edges: a path with more edges can be shorter (Thornton's example: a→b→d→f→g, cost 29, beats a→c→e→g, which has fewer edges but costs 32).

## 2. The APIs and the Adjacency Lists

Weighted directed edge (slide 8):

| `DirectedEdge` | |
|---|---|
| `DirectedEdge(int v, int w, double weight)` | constructs a weighted edge from v to w with that weight |
| `int from()` | the source vertex of the edge (v) |
| `int to()` | the destination vertex (w) |
| `double weight()` | the weight of the edge |

An edge-weighted digraph is the [Lecture 17](lec-17.en-US.md#2-directed-graphs) digraph with `DirectedEdge` objects in the adjacency lists: `addEdge(e)` puts e only in `adj[e.from()]`, at the head of the list. So each list holds the edges in the **reverse** of the order they were read. The slide's tinyEWD lists (each node is a reference to a `DirectedEdge` object):

| adj | list (head first) |
|---|---|
| 0 | 0→2 .26, 0→4 .38 |
| 1 | 1→3 .29 |
| 2 | 2→7 .34 |
| 3 | 3→6 .52 |
| 4 | 4→7 .37, 4→5 .35 |
| 5 | 5→1 .32, 5→7 .28, 5→4 .35 |
| 6 | 6→4 .93, 6→0 .58, 6→2 .40 |
| 7 | 7→3 .39, 7→5 .28 |

Single-source shortest path API (slide 10). Goal: find the shortest path from s to every other vertex.

| `SP` | |
|---|---|
| `SP(const EdgeWeightedDigraph& G, int s)` | shortest paths from s in digraph G |
| `double distTo(int v)` | length of the shortest path from s to v |
| `SinglyLinkedList<DirectedEdge> pathTo(int v)` | the edges along the shortest path from s to v |
| `bool hasPathTo(int v)` | is there a path from s to v? |

> ⚠️ **Pitfall**: The slide's constructor reads `SP(const EdgeWeightedDigraph& G, in s)`: `in` is a typo for `int`.

## 3. The Shortest-Paths Tree: distTo and edgeTo

The **shortest-paths tree (SPT)** is a subgraph that forms a directed tree rooted at s, contains every vertex reachable from s, and in which every tree path is a shortest path in the digraph. It is stored in two vertex-indexed arrays (slide 11):

- **`edgeTo[v]`** — the last edge on a shortest path from s to v;
- **`distTo[v]`** — the length of the shortest path from s to v.

`pathTo(v)` follows `edgeTo` back from v until it reaches s (whose `edgeTo` is null), so it finds the path in reverse; adding each edge at the head of a list gives it in order. The slide's SPT for tinyEWD from s = 0:

| v | edgeTo[] | distTo[] |
|---|---|---|
| 0 | null | 0 |
| 1 | 5→1 0.32 | 1.05 |
| 2 | 0→2 0.26 | 0.26 |
| 3 | 7→3 0.39 | 0.99 |
| 4 | 0→4 0.38 | 0.38 |
| 5 | 4→5 0.35 | 0.73 |
| 6 | 3→6 0.52 | 1.51 |
| 7 | 2→7 0.34 | 0.60 |

For example, the path to 6 read backwards: 3→6, 7→3, 2→7, 0→2, so 0→2→7→3→6 = 0.26 + 0.34 + 0.39 + 0.52 = 1.51.

## 4. Edge Relaxation

Both algorithms are built on one operation (slides 13–16). **Relaxing edge e = v→w** tests whether going to v and then taking v→w gives a shorter path to w than the best one known so far, and if so updates w's distance estimate:

- `distTo[v]` is the length of the shortest **known** path from s to v;
- `distTo[w]` is the length of the shortest **known** path from s to w;
- `edgeTo[w]` is the last edge on that known path to w;
- if e = v→w yields a shorter path to w, update `distTo[w]` and `edgeTo[w]`.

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

The slide's picture: distTo[v] = 3.1, the weight of v→w is 1.3, distTo[w] = 3.3. Since 3.1 + 1.3 = 4.4 > 3.3, **v→w is ineligible**: relaxing it changes nothing. Had distTo[w] been larger than 4.4, w's estimate would drop to 4.4 and edgeTo[w] would become v→w.

Start with distTo[s] = 0 and every other distTo = ∞. Relaxation only ever lowers a distTo (never raises it). When **no edge can be relaxed any more** — distTo[w] ≤ distTo[v] + weight(v→w) for every edge v→w — the distTo values are the shortest distances. Dijkstra and Bellman-Ford differ only in the order in which they relax edges.

> 📘 **Beyond the lecture**: algs4 also defines *vertex relaxation*: relax every edge leaving a vertex v. That is exactly what Dijkstra does each time it takes a vertex off the priority queue.

## 5. Dijkstra's Algorithm

### 5.1 The algorithm

**Consider vertices in increasing order of distance from s** (the non-tree vertex with the lowest distTo), **add it to the tree, and relax all edges leaving it**:

1. distTo[s] = 0, every other distTo = ∞.
2. Repeat: take the non-tree vertex v with the smallest distTo; add v to the tree (its distTo is now final); relax every edge v→w.
3. Stop when every vertex is in the tree, or no non-tree vertex has a finite distTo (the rest is unreachable).

The slides run it on this digraph from s = 0 (slides 18–50). Step through it below (← / → keys work when the demo is focused):

```viz shortest-path
{"title": "Slides 18–50: Dijkstra from 0", "edges": "0->1:5, 0->4:9, 0->7:8, 1->2:12, 1->3:15, 1->7:4, 2->3:3, 2->6:11, 3->6:9, 4->5:4, 4->6:20, 4->7:5, 5->2:1, 5->6:13, 7->5:6, 7->2:7", "algo": "dijkstra", "path": 6, "layout": "0:0,0.8 1:1.7,0 3:4,0 7:1.7,1.3 2:3.3,1.3 5:2.2,2.3 4:0,3.1 6:5,3.1", "interactive": true}
```

Vertices join the tree in the order 0 (0), 1 (5), 7 (8), 4 (9), 5 (13), 2 (14), 3 (17), 6 (25). Values overwritten on the way: distTo[2] 17 (1→2) → 15 (7→2) → 14 (5→2); distTo[3] 20 (1→3) → 17 (2→3); distTo[6] 29 (4→6) → 26 (5→6) → 25 (2→6). The final table and shortest-paths tree:

| v | distTo[] | edgeTo[] |
|---|---|---|
| 0 | 0.0 | – |
| 1 | 5.0 | 0→1 |
| 2 | 14.0 | 5→2 |
| 3 | 17.0 | 2→3 |
| 4 | 9.0 | 0→4 |
| 5 | 13.0 | 4→5 |
| 6 | 25.0 | 2→6 |
| 7 | 8.0 | 0→7 |

> 📝 **Practice**: [Activity 1](#73-activity-1-run-dijkstras-algorithm-slide-53) runs Dijkstra by hand.

### 5.2 Which data structure holds the vertices?

The slide's question: for efficiency, what data structure stores the vertices, and what is stored in it? A **min-heap** (an **indexed min-heap**, as a priority queue) retrieves the next vertex to consider: **key = distTo, value = the vertex identifier**. When a relaxation lowers distTo[w], w is inserted if it isn't in the heap yet, or its key is decreased (*decrease-key*) if it is; the index (vertex → position in the heap) is what lets decrease-key find w and swim it up.

**Searching for one destination t only?** Stop as soon as t is popped from the heap: its distance is final at that moment.

> 📘 **Beyond the lecture**: Without decrease-key, the "lazy" version pushes w again with its new key and skips a vertex that is already in the tree when a stale copy comes out (Thornton's pseudocode does this). The heap then holds up to E entries, which is still O(E log V) since log E ≤ 2 log V.

### 5.3 Running time

From the slide's solution to [Activity 2](#74-activity-2-time-complexity-slide-55):

- The running time **depends on the PQ implementation**. With a **binary heap**: O(V) space, and insert, delete-min and decrease-key all cost **log V**. Decrease-key is needed whenever a shorter path is found; all E edges are relaxed.
- Total delete-min = **O(V log V)** (each vertex leaves the heap once); total edge relaxation = **O(E log V)** (each relax may decrease a key).
- General worst case **O(E log V + V log V)**; assuming a connected graph (E ≥ V − 1), the worst-case shorthand is **O(E log V)**.

> 📘 **Beyond the lecture**: With an unsorted array as the PQ, delete-min is O(V) and decrease-key O(1), so Dijkstra costs O(V²) — better than the heap's O(E log V) for a dense graph where E is close to V². (algs4 §4.4)

### 5.4 No negative weights

**Key limitation: Dijkstra can't handle negative weights.** Once a vertex is popped, Dijkstra never revisits it, so it can't update a popped vertex even if a negative edge later creates a shorter path to it.

Example: 0→1 (2), 0→2 (5), 2→1 (−4), 1→3 (3). Dijkstra pops 0, then 1 (2) and relaxes 1→3 (distTo[3] = 5), then 2 (5): relaxing 2→1 would give 1 the distance 1, but 1 is already final, and 1→3 is never relaxed again. Dijkstra reports 5 for vertex 3; the real shortest path 0→2→1→3 costs 4, which Bellman-Ford finds.

> 💡 **Key Insight**: Dijkstra is correct because, with non-negative weights, vertices come out of the heap in increasing order of distance: any path found later goes through a vertex at least as far away, and adding non-negative weights can't make it shorter.

### 5.5 Practice

#### Homework 8, problem 6

Run Dijkstra's algorithm on this weighted directed graph, starting at vertex A.

```viz shortest-path
{"edges": "0->1:2, 0->2:7, 0->4:12, 1->3:2, 2->1:3, 2->3:1, 2->4:2, 3->5:2, 4->0:4, 4->6:7, 5->6:2, 6->3:1", "names": "A B C D E F G", "layout": "0:0,1 1:1,0 2:1.6,1.2 3:3,1.2 4:1.6,2.3 5:3,2.3 6:2.3,3.2", "figure": true}
```

<details>
<summary>Solution</summary>

Vertices leave the heap in the order (distance): A 0, B 2, D 4, F 6, C 7, G 8, E 9.

| v | distTo | edgeTo |
|---|---|---|
| A | 0 | – |
| B | 2 | A→B |
| C | 7 | A→C |
| D | 4 | B→D |
| E | ~~12~~ 9 | ~~A→E~~ C→E |
| F | 6 | D→F |
| G | 8 | F→G |

Only E is ever overwritten: A→E sets 12, then C (popped at 7) relaxes C→E to 9. C→B (10) and C→D (8) don't improve B (2) or D (4); G→D (9) doesn't improve D; E→A and E→G come too late to matter.

```viz shortest-path
{"title": "HW 8 problem 6: Dijkstra from A", "edges": "0->1:2, 0->2:7, 0->4:12, 1->3:2, 2->1:3, 2->3:1, 2->4:2, 3->5:2, 4->0:4, 4->6:7, 5->6:2, 6->3:1", "names": "A B C D E F G", "algo": "dijkstra", "layout": "0:0,1 1:1,0 2:1.6,1.2 3:3,1.2 4:1.6,2.3 5:3,2.3 6:2.3,3.2"}
```

</details>

## 6. Bellman-Ford

### 6.1 The algorithm

Slide 58:

- distTo[v] = ∞ for each vertex v;
- edgeTo[v] = null for each vertex v;
- distTo[s] = 0;
- **repeat V − 1 times: relax all edges.**

**Edges can be relaxed in any arbitrary order within each iteration.** The order changes the intermediate tables, not the final distances. The slides' demo (slides 59–105) runs it on the Dijkstra graph above, relaxing the edges in this order every pass: 0→1 0→4 0→7 1→2 1→3 1→7 2→3 2→6 3→6 4→5 4→6 4→7 5→2 5→6 7→5 7→2.

```viz shortest-path
{"title": "Slides 59–105: Bellman-Ford from 0", "edges": "0->1:5, 0->4:9, 0->7:8, 1->2:12, 1->3:15, 1->7:4, 2->3:3, 2->6:11, 3->6:9, 4->5:4, 4->6:20, 4->7:5, 5->2:1, 5->6:13, 7->5:6, 7->2:7", "algo": "bellman-ford", "path": 6, "layout": "0:0,0.8 1:1.7,0 3:4,0 7:1.7,1.3 2:3.3,1.3 5:2.2,2.3 4:0,3.1 6:5,3.1", "interactive": true}
```

What happens (the slides call the first pass "pass 0"):

| Pass | Changes |
|---|---|
| 1st | 1 = 5 (0→1), 4 = 9 (0→4), 7 = 8 (0→7), 2 = 17 (1→2), 3 = 20 (1→3), 6 = 28 (2→6), 5 = 13 (4→5), 2 = 14 (5→2), 6 = 26 (5→6) |
| 2nd | 3 = 17 (2→3), 6 = 25 (2→6) — "2→3 successfully relaxed in pass 1, but not pass 0": 2→3 comes before 5→2 in the order, so the improved distTo[2] reaches 3 only one pass later |
| 3rd | nothing changes → stop |

The final distTo / edgeTo and shortest-paths tree are the same as Dijkstra's ([§5.1](#51-the-algorithm)).

> 📝 **Practice**: [Activity 3](#75-activity-3-run-bellman-ford-slide-108) runs Bellman-Ford with negative edges.

### 6.2 Why V − 1 passes, and the extra pass

Bellman-Ford Summary (slide 106):

- We can **stop early** if one iteration results in no updates.
- Any simple path between 2 vertices has at most **V − 1 edges**.
- Every iteration is guaranteed to **settle 1 additional hop along every shortest path** from the source: after pass k, every vertex whose shortest path has at most k edges has its final distTo.
- So in the worst case we need **V − 1** passes.
- Usually we run **one more iteration (V in total)**: if anything still changes, there is a **negative cycle** reachable from s ([slide question](#76-question-what-does-one-more-iteration-tell-us-slide-106)).

A **negative cycle** is a directed cycle whose weights sum to a negative number. With one, "shortest path" is meaningless: going around the cycle once more always makes the path shorter, so there is no shortest path to anything reachable from it.

> ⚠️ **Pitfall**: In an **undirected** graph, every edge works in both directions, so one negative edge u–v is already a negative cycle (u→v→u costs twice the negative weight). Bellman-Ford can't give shortest paths there.

### 6.3 Bellman-Ford vs Dijkstra

Slide 107:

| | Dijkstra | Bellman-Ford |
|---|---|---|
| Worst-case time | O(E log V) | O(E · V) |
| Extra space | O(V) | O(V) |
| Graphs with cycles | yes | yes |
| Negative edge weights | **no** | **yes**, as long as no cycle sums to a negative weight |

> 📘 **Beyond the lecture**: algs4's practical Bellman-Ford keeps a FIFO queue of vertices whose distTo changed in the last pass and relaxes only their edges, since no other edge can lead to a change. Same O(EV) worst case, usually much faster.

## 7. In-class Activities (with Solutions)

### 7.1 Question: which variant does navigation software use? (slide 6)

Single source, single sink, source-sink or all pairs: which variant(s) is typically used for navigation software?

<details>
<summary>Solution</summary>

**Source-sink**: one trip from where you are (s) to where you're going (t). With non-negative weights (distances or travel times) it runs Dijkstra from s and stops as soon as t is popped from the heap ([§5.2](#52-which-data-structure-holds-the-vertices)).

</details>

[Back to §1](#1-edge-weighted-digraphs-and-shortest-paths)

### 7.2 Question: which data structure stores the vertices? (slide 51)

For efficiency, what data structure (DS) would you use to store the vertices? What and how is the data stored in this DS?

<details>
<summary>Solution</summary>

An **indexed min-heap** (min priority queue): key = distTo, value = the vertex identifier. delMin gives the next vertex to add to the tree; decrease-key updates a vertex whose distTo dropped. Each operation is O(log V). For a single destination, stop once it is popped.

</details>

[Back to §5.2](#52-which-data-structure-holds-the-vertices)

### 7.3 Activity 1: Run Dijkstra's algorithm (slide 53)

Run Dijkstra's algorithm on the following graph with 0 being the starting vertex.

```viz shortest-path
{"edges": "0->1:8, 0->3:5, 0->2:2, 1->5:13, 3->1:2, 3->5:6, 2->3:2, 2->4:5, 3->4:1, 3->6:3, 4->6:1, 5->7:3, 5->6:2, 6->7:6", "layout": "0:0,1.2 1:1.5,0 3:2.5,1.2 2:1.5,2.4 5:3.6,0 4:3.6,2.4 7:5,0.6 6:5,1.8", "figure": true}
```

| v | distTo[] | edgeTo[] |
|---|---|---|
| 0 | 0 | - |
| 1 | | |
| 2 | | |
| 3 | | |
| 4 | | |
| 5 | | |
| 6 | | |
| 7 | | |

<details>
<summary>Solution</summary>

Pop order (distance): 0 (0), 2 (2), 3 (4), 4 (5), 1 (6), 6 (6), 5 (10), 7 (12). The slide's table, with the values the run overwrote crossed out:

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

The shortcuts go through 2 and 3: 0→2→3 (4) beats 0→3 (5), and 3 then improves 1, 4 and 6. 1 and 6 tie at 6 (either may be popped first). 1→5 (19), 5→7 (13) and 5→6 (12) improve nothing.

```viz shortest-path
{"title": "Activity 1: Dijkstra from 0", "edges": "0->1:8, 0->3:5, 0->2:2, 1->5:13, 3->1:2, 3->5:6, 2->3:2, 2->4:5, 3->4:1, 3->6:3, 4->6:1, 5->7:3, 5->6:2, 6->7:6", "algo": "dijkstra", "path": 7, "layout": "0:0,1.2 1:1.5,0 3:2.5,1.2 2:1.5,2.4 5:3.6,0 4:3.6,2.4 7:5,0.6 6:5,1.8"}
```

</details>

[Back to §5.1](#51-the-algorithm)

### 7.4 Activity 2: Time Complexity (slide 55)

What is the time complexity of Dijkstra's? Why can Dijkstra's not handle negative edges?

<details>
<summary>Solution</summary>

**O(E log V + V log V)**, written **O(E log V)** for a connected graph, with a binary heap: V delete-mins (O(V log V)) and E relaxations, each of which may decrease a key (O(E log V)); O(V) space.

Negative edges: once a vertex is popped, Dijkstra never revisits it, so a negative edge found later can't fix that vertex's distance even if it creates a shorter path ([§5.4](#54-no-negative-weights)).

</details>

[Back to §5.3](#53-running-time)

### 7.5 Activity 3: Run Bellman-Ford (slide 108)

Run Bellman-Ford on the following graph with 1 being the starting vertex. The edges, in the order listed on the slide (`from to weight`): 1 2 10 · 3 2 1 · 3 4 1 · 4 5 3 · 5 6 −1 · 7 6 −1 · 8 7 1 · 1 8 8 · 7 2 −4 · 2 6 2 · 6 3 −2 · 9 5 −10 · 9 4 7.

```viz shortest-path
{"edges": "0->1:10, 2->1:1, 2->3:1, 3->4:3, 4->5:-1, 6->5:-1, 7->6:1, 0->7:8, 6->1:-4, 1->5:2, 5->2:-2, 8->4:-10, 8->3:7", "names": "1 2 3 4 5 6 7 8 9", "layout": "0:1,0 1:2.6,0 2:3.6,1 3:3.6,2.2 4:2.6,3.2 5:1,3.2 6:0,2.2 7:0,1 8:4.6,3.4", "figure": true}
```

<details>
<summary>Solution</summary>

The posted solution relaxes the edges **in the order listed**, every pass. Its table after each pass (the value set in that pass, with the edge that set it):

| v | 1st pass | 2nd pass | 3rd pass | 4th pass |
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

The 4th pass changes nothing, so it **stops early** (V = 9 would allow 8 passes, plus the 9th check).

- The order matters inside a pass. In the 1st pass, 8→7 comes *before* 1→8, so 7 is still ∞ when 8→7 is relaxed and is set only in the 2nd pass. But 2→6 and then 6→3 come after 1→2, so 6 and 3 are both set in the 1st pass.
- Negative edges are fine here: there is no negative cycle (the cycle 2→6→3→2 costs 2 − 2 + 1 = 1).
- 9 has no incoming edge, so it stays ∞ and its −10 edge never matters.

Final shortest paths from 1: 2 = 5 (1→8→7→2), 3 = 5, 4 = 6, 5 = 9, 6 = 7, 7 = 9, 8 = 8.

The demo uses the same edge order (`order: "input"`), one step per pass:

```viz shortest-path
{"title": "Activity 3: Bellman-Ford from 1", "edges": "0->1:10, 2->1:1, 2->3:1, 3->4:3, 4->5:-1, 6->5:-1, 7->6:1, 0->7:8, 6->1:-4, 1->5:2, 5->2:-2, 8->4:-10, 8->3:7", "names": "1 2 3 4 5 6 7 8 9", "algo": "bellman-ford", "order": "input", "detail": "pass", "layout": "0:1,0 1:2.6,0 2:3.6,1 3:3.6,2.2 4:2.6,3.2 5:1,3.2 6:0,2.2 7:0,1 8:4.6,3.4"}
```

</details>

[Back to §6.1](#61-the-algorithm)

### 7.6 Question: what does one more iteration tell us? (slide 106)

Usually Bellman-Ford runs for 1 more iteration (a total of V times). What does running 1 more iteration tell us?

<details>
<summary>Solution</summary>

Whether there is a **negative cycle** reachable from s. After V − 1 passes every simple shortest path is settled; if pass V still lowers some distTo, a path with V or more edges is shorter, which only a negative cycle allows. If pass V changes nothing, the distances are final.

</details>

[Back to §6.2](#62-why-v--1-passes-and-the-extra-pass)

## 8. Quick Reference & Top 5 Things to Remember

| | Dijkstra | Bellman-Ford |
|---|---|---|
| Idea | pop the closest non-tree vertex, relax its edges | relax every edge, V − 1 passes |
| Data structure | indexed min-heap (key = distTo) | none beyond distTo / edgeTo |
| Time | O(E log V + V log V) → O(E log V) | O(E · V) |
| Extra space | O(V) | O(V) |
| Negative weights | no | yes, unless a negative cycle (found by pass V) |
| Early stop | once the target is popped | once a pass changes nothing |

**Top 5 things to remember**

1. `relax(v→w)`: if distTo[v] + weight < distTo[w], set distTo[w] and edgeTo[w]; both algorithms are just different orders of relaxing.
2. Dijkstra pops vertices in increasing distTo order from an indexed min-heap (key = distTo, value = vertex), and a popped vertex is final.
3. Dijkstra is O(E log V) with a binary heap and breaks on negative edges, because it never revisits a popped vertex.
4. Bellman-Ford relaxes all edges V − 1 times (any order inside a pass, but the order changes the intermediate tables), stops early when a pass changes nothing, and a change in pass V means a negative cycle; O(EV).
5. When tracing by hand, keep the old distTo / edgeTo values crossed out, and follow edgeTo back from t to read the path.
