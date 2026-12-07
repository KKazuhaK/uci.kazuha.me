---
title: "图"
summary: "图：顶点与边，无向图与有向图的术语（路径、环、连通分量、可达性、强连通性、DAG），图的 API，密度，邻接矩阵与邻接表的对比，深度优先搜索，带跳数距离的广度优先搜索，以及强连通性的检验。"
topics:
  - graphs
kind: "topic"
order: 509
---

# Information and Computer Science 46 — 话题：图

## 目录

- [1. 图：顶点与边](#1-图顶点与边)
- [2. 无向图术语](#2-无向图术语)
- [3. 有向图](#3-有向图)
- [4. 图的表示](#4-图的表示)
- [5. 深度优先搜索](#5-深度优先搜索)
- [6. 广度优先搜索](#6-广度优先搜索)
- [7. 强连通性](#7-强连通性)
- [8. 完整实现](#8-完整实现)
- [9. 速查表与五条必记要点](#9-速查表与五条必记要点)

> 本章从定义出发讲解图：无向图与有向图的术语，两种标准表示及其代价，以及两种基本遍历——深度优先搜索和广度优先搜索，并附完整的 C++ 代码。本章假设读者已掌握链表和队列（[列表、栈与队列](topic-linear.zh-CN.md)）、递归与大 O 记号（[算法分析](topic-analysis.zh-CN.md)）、树的遍历（[树与遍历](topic-trees.zh-CN.md)），以及用于把名称映射到顶点编号的哈希表（[哈希表](topic-hashing.zh-CN.md)）。

## 1. 图：顶点与边

无向图是**由顶点集合 (V) 与两两之间的边 (E) 组成的结构**。它是比树**更一般的模型**：图中可以有**环**，并且两个顶点之间可以有多条不同的路径。

| 示例 | 顶点 | 边 |
|---|---|---|
| 铁路网络图 | 车站 | 相邻车站之间的铁轨区段 |
| 社交网络 | 人（账号） | 好友关系 |

在无向图中，边是**双向的**：边 v-w 可以从两端任一方向走。

> 📘 **延伸阅读**: 树的子树之间从不共享节点，但图允许"分叉与汇合"（到达同一顶点的两条不同路径）以及环。这正是图的遍历必须记住哪些顶点已经访问过的原因——树的遍历则从不需要这样做。

## 2. 无向图术语

- **路径**：由边连接起来的顶点序列。其**长度**是边的数量。
- **环**：首尾顶点相同的路径。
- 若两个顶点之间存在路径，则称它们**连通**。
- 顶点的**度**是与它相连的边的数量。
- **连通分量**：图中彼此分离的各个部分，每个部分内部连通，各部分之间没有边。若图只有一个连通分量（任意两个顶点之间都有路径），则称该图**连通**。
- **树**是无环的连通图；有 V 个顶点的树恰好有 **V − 1 条边**（例如 19 个顶点、18 条边）。

```viz graph-search
{"title": "图的组成", "edges": "0-1, 1-2, 2-3, 3-4, 4-0, 4-5, 5-6, 6-7, 7-8, 9-10, 10-11, 11-9", "layout": "0:1,0 1:0,0.8 2:0.4,2 3:1.6,2 4:2,0.8 5:3,0.8 6:4,0.2 7:5,0.8 8:6,0.2 9:4,1.9 10:5,2.4 11:6,1.9", "figure": true, "mark": "cycle of length 5 | 长度为 5 的环: 0-1, 1-2, 2-3, 3-4, 4-0; path of length 4 | 长度为 4 的路径: 4-5, 5-6, 6-7, 7-8; vertex of degree 3 | 度为 3 的顶点: 4; another connected component | 另一个连通分量: 9, 10, 11"}
```

```viz graph-search
{"title": "一棵树：8 个顶点、7 条边", "edges": "0-1, 0-2, 1-3, 1-4, 2-5, 2-6, 6-7", "layout": "0:2,0 1:1,1 2:3,1 3:0.5,2 4:1.5,2 5:2.5,2 6:3.5,2 7:3.5,3", "figure": true}
```

经典的图处理问题：

| 问题 | 描述 |
|---|---|
| s-t 路径 | s 与 t 之间是否存在路径？ |
| 最短 s-t 路径 | s 与 t 之间的最短路径是什么？ |
| 环 | 图中是否存在环？ |
| 连通性 | 任意两个顶点之间是否都有路径？ |
| 欧拉回路 | 是否存在恰好经过每条**边**一次的环？ |
| 哈密顿回路 | 是否存在恰好经过每个**顶点**一次的环？ |

## 3. 有向图

**有向图（digraph）**的边带有**方向**：v → w 表示*从* v *指向* w，它与 w → v 不是同一条边。

- 顶点的**出度**是从它出发的边数；**入度**是指向它的边数。
- 若存在从 v 到 w 的**有向路径**，则称 w 从 v **可达**。
- 若 v 与 w 彼此可达，则称二者**强连通**。
- 若任意顶点到任意其他顶点都存在有向路径，则该有向图**强连通**。
- 不强连通的有向图由若干**强连通分量**组成，即**极大强连通子图**。
- **有向无环图 (DAG)** 是不含有向环的有向图。

有向图的典型组成部分：长度为 3 的有向环、长度为 4 的有向路径、入度为 3、出度为 2 的顶点。在一个由单向边构成的大网格中，w 能否从 v 到达？仅靠目测追踪箭头几乎不可能——图搜索可以机械地回答这个问题：从 v 出发搜索，然后检查 w 是否被标记。

```viz graph-search
{"title": "有向图的组成", "edges": "0->1, 1->2, 2->0, 2->3, 4->3, 5->3, 3->6, 3->7, 7->8, 8->9, 9->10, 10->11", "directed": true, "layout": "0:0,0 1:1,0.6 2:0,1.2 4:1.5,2.4 5:2.6,2.4 3:2,1.3 6:3,0.3 7:3.2,1.4 8:4.2,0.8 9:5,1.6 10:5.8,0.8 11:6.6,1.6", "figure": true, "mark": "directed cycle of length 3 | 长度为 3 的有向环: 0->1, 1->2, 2->0; directed path of length 4 | 长度为 4 的有向路径: 7->8, 8->9, 9->10, 10->11; indegree 3, outdegree 2 | 入度 3、出度 2: 3"}
```

```viz graph-search
{"title": "强连通分量", "edges": "0->1, 1->2, 2->0, 2->3, 3->4, 4->3, 4->5, 1->5, 5->6, 6->7, 7->5", "directed": true, "layout": "0:0,0 1:1.4,0 2:0.7,1.2 3:0,2.6 4:1.4,2.6 5:3,1 6:4.2,0.3 7:4.2,1.8", "figure": true, "mark": "strong component {0, 1, 2} | 强连通分量 {0, 1, 2}: 0, 1, 2; strong component {3, 4} | 强连通分量 {3, 4}: 3, 4; strong component {5, 6, 7} | 强连通分量 {5, 6, 7}: 5, 6, 7"}
```

```viz graph-search
{"title": "w 能否从 v 到达？", "edges": "1->0, 2->1, 2->3, 4->5, 5->6, 7->6, 8->9, 10->9, 10->11, 0->4, 5->1, 6->2, 3->7, 4->8, 9->5, 10->6, 11->7", "directed": true, "names": "8:v 3:w", "layout": "0:0,0 1:1,0 2:2,0 3:3,0 4:0,1 5:1,1 6:2,1 7:3,1 8:0,2 9:1,2 10:2,2 11:3,2", "figure": true, "mark": "start v | 起点 v: 8; target w | 目标 w: 3"}
```

在这个较小的单向网格中，从 v 出发的 DFS 确实会标记 w，路径是 v → 9 → 5 → 6 → 2 → w。

> 📘 **延伸阅读**: 忽略箭头方向时看起来连通、但实际上并不强连通的有向图，被称为**弱连通**（其底层无向图是连通的）。每个强连通有向图都是弱连通的，反之不成立。

## 4. 图的表示

### 4.1 用整数 0 … V−1 表示顶点

将顶点表示为 **0 到 V − 1 之间的整数**，这样它们就可以用作数组下标。当数据带有名称（城市、字符串）时，保留一个**符号表**——即哈希表——把每个名称映射到对应的顶点编号：

| 键（数据名称） | 值（顶点编号） |
|---|---|
| "西雅图" | 0 |
| "旧金山" | 1 |
| "洛杉矶" | 2 |
| "芝加哥" | 3 |
| "凤凰城" | 4 |
| "休斯敦" | 5 |

图通常以**边列表**给出，每行一条边 `v w`。下文使用的 13 个顶点的图有以下边：0-5、4-3、0-1、9-12、6-4、5-4、0-2、11-12、9-10、0-6、7-8、9-11、5-3，并包含三个连通分量：{0, 1, 2, 3, 4, 5, 6}、{7, 8} 和 {9, 10, 11, 12}。

```viz graph-search
{"title": "13 个顶点的图", "edges": "0-5, 4-3, 0-1, 9-12, 6-4, 5-4, 0-2, 11-12, 9-10, 0-6, 7-8, 9-11, 5-3", "layout": "0:0,0 1:0.7,0.9 2:1.6,0.9 6:2.6,0.4 3:0.6,1.8 4:1.6,2.1 5:0,2.5 7:4,0.4 8:5,0.4 9:4,1.4 10:5,1.4 11:4,2.4 12:5,2.4", "figure": true}
```

### 4.2 图的 API

| 成员 | 含义 |
|---|---|
| `Graph(int v)` | 创建一个有 v 个顶点的空图 |
| `addEdge(int v, int w)` | 添加边 v-w |
| `adj(int v)` | 与 v 相邻的顶点（其**邻居**） |
| `getV()` | 顶点数 |
| `getE()` | 边数 |

图算法是基于这套 API 编写的，主要依赖 `adj(v)`。下面是计算度数的代码：

```cpp
int degree(const Graph& g, int v) {
    int count = 0;
    for (int w : g.adj(v)) {
        count++;
    }
    return count;
}
```

给定边 A-B、A-C、A-D、B-D，`degree(g, A)` 遍历 A 的邻接表（B、C、D），返回 3：

```viz graph-search
{"title": "degree(g, A) = 3", "edges": "0-1, 0-2, 0-3, 1-3", "names": "0:A 1:B 2:C 3:D", "layout": "0:0,0 1:2,0 2:0,1.4 3:2,1.4", "figure": true, "mark": "A and its edges: count = 3 | A 和它的边：count = 3: 0, 0-1, 0-2, 0-3"}
```

`Digraph` 的 API 与之相同；唯一的区别是：`addEdge(v, w)` **只**把 w 记入 v 的列表（单向箭头 v → w），而无向图 `Graph` 则**同时**把 w 记入 v 的列表、把 v 记入 w 的列表。

### 4.3 密度

在**简单图**（无平行边、无自环）中，n 个顶点的边数范围是从 **0** 到 **n(n − 1)/2**（每对顶点恰好相连一次）。**稠密图**的边数接近最大值（约 |V|²）；**稀疏图**的边数接近最小值（约 |V|）。现实世界中的图通常是稀疏的，而密度决定了应采用哪种表示。

### 4.4 邻接矩阵

一个 **|V| × |V| 的布尔二维数组**；对于每条边 v-w，令 `adj[v][w] = adj[w][v] = true`。对于边 A-B、A-C、A-D、B-D：

```viz graph-search
{"title": "边 A-B、A-C、A-D、B-D", "edges": "0-1, 0-2, 0-3, 1-3", "names": "0:A 1:B 2:C 3:D", "layout": "0:0,0 1:2,0 2:0,1.4 3:2,1.4", "figure": true}
```

| | A | B | C | D |
|---|---|---|---|---|
| **A** | 0 | 1 | 1 | 1 |
| **B** | 1 | 0 | 0 | 1 |
| **C** | 1 | 0 | 0 | 0 |
| **D** | 1 | 1 | 0 | 0 |

查找或添加一条边为 **O(1)**，但遍历 v 的邻居需要 **O(V)**（即扫描整行），且无论 E 是多少都需要 **V² 的空间**——矩阵是对称的，因此在无向图中有一半是冗余的。适用于**稠密图**；实践中很少使用。

### 4.5 邻接表

一个以顶点为下标的**列表数组**：`adj[v]` 列出 v 的邻居。对于无向图，它占用 **V + 2E** 个列表项（每条边在两个列表中各出现一次；有向图则为 E 个）→ **O(V + E)**。添加一条边为 O(1)（插入列表头部）；查找一条边或遍历 v 的邻居需要 **degree(v)**。它适用于**稀疏图**——这是**现实世界中更常见的情况**——而且每种遍历算法都基于对邻居的遍历。

按**头插法**添加每个新邻居（与单链表的 `add` 相同），每个列表最终会按与边的输入顺序相反的顺序排列。对于 [4.1](#41-用整数-0--v1-表示顶点) 中的 13 个顶点的图：

| v | adj[v] | v | adj[v] |
|---|---|---|---|
| 0 | 6 2 1 5 | 7 | 8 |
| 1 | 0 | 8 | 7 |
| 2 | 0 | 9 | 11 10 12 |
| 3 | 5 4 | 10 | 9 |
| 4 | 5 6 3 | 11 | 9 12 |
| 5 | 3 4 0 | 12 | 11 9 |
| 6 | 0 4 | | |

C++ 中的表示方式是由列表组成的 `std::vector`（完整的 `Graph` 与 `Digraph` 类见[第 8 节](#8-完整实现)）：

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

> ⚠️ **易错点**: 在 C++ 中，数据成员与成员函数 `adj(v)` 不能同名为 `adj`，因此应把向量命名为别的名字（`adjList`）。对 `adj(v)` 使用范围 `for` 循环还要求其返回的列表类型提供 `begin()` / `end()`。

### 4.6 邻接矩阵与邻接表对比

对于 V 个顶点、E 条边（无平行边、无自环）：

| 操作 | 邻接表 | 邻接矩阵 |
|---|---|---|
| 空间 | **E + V** | **V²** |
| isAdj(v, w) | **deg(v)** | **1** |
| 遍历相邻顶点 | **deg(v)** | **V** |
| addEdge(v, w) | **1**（若要拒绝重复边则为 deg(v)） | **1** |
| addVertex | 均摊 O(1)（追加一个空列表） | O(V²)（分配 (V+1)² 个单元并复制） |
| removeVertex(v) | O(V + E)（丢弃其列表，并从其他每个列表中移除 v） | O(V²)（去掉第 v 行和第 v 列后重建） |
| removeEdge(v, w) | O(deg(v) + deg(w)) | O(1) |

### 4.7 练习

#### 7 个顶点图的邻接表与邻接矩阵

请写出该图的邻接表与邻接矩阵：

```viz graph-search
{"edges": "3-4, 4-5, 3-1, 4-2, 1-2, 5-6, 1-0, 2-0", "layout": "3:0,0 4:1,0 5:2,0 1:0,1 2:1,1 6:2,1 0:0.5,2", "figure": true}
```

<details>
<summary>解答</summary>

邻接表（按递增顺序列出；采用头插法构建时，每个列表会按插入顺序的逆序排列）：

| v | adj[v] | 度 |
|---|---|---|
| 0 | 1, 2 | 2 |
| 1 | 0, 2, 3 | 3 |
| 2 | 0, 1, 4 | 3 |
| 3 | 1, 4 | 2 |
| 4 | 2, 3, 5 | 3 |
| 5 | 4, 6 | 2 |
| 6 | 5 | 1 |

邻接矩阵（对称，对角线为零）：

| | 0 | 1 | 2 | 3 | 4 | 5 | 6 |
|---|---|---|---|---|---|---|---|
| **0** | 0 | 1 | 1 | 0 | 0 | 0 | 0 |
| **1** | 1 | 0 | 1 | 1 | 0 | 0 | 0 |
| **2** | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| **3** | 0 | 1 | 0 | 0 | 1 | 0 | 0 |
| **4** | 0 | 0 | 1 | 1 | 0 | 1 | 0 |
| **5** | 0 | 0 | 0 | 0 | 1 | 0 | 1 |
| **6** | 0 | 0 | 0 | 0 | 0 | 1 | 0 |

核对：共 8 条边 → 列表项总数（也即矩阵中 1 的个数）为 2E = 16，且各顶点的度之和同为 16。

</details>

#### 填写代价表

以下各操作的最坏情况时间复杂度分别是多少？（n 个顶点，m 条边，无平行边，无自环。）

| | 邻接表 | 邻接矩阵 |
|---|---|---|
| 空间 | | |
| isAdj(v, w) | | |
| 遍历相邻顶点 | | |
| addEdge(v, w) | | |

<details>
<summary>解答</summary>

| | 邻接表 | 邻接矩阵 |
|---|---|---|
| 空间 | E + V | V² |
| isAdj(v, w) | deg(v) | 1 |
| 遍历相邻顶点 | deg(v) | V |
| addEdge(v, w) | 1（若必须拒绝重复边则为 deg(v)） | 1 |

陷阱：在矩阵中遍历某个顶点的邻居，即使该顶点只有 2 个邻居，代价也是 V——因为整行都要被扫描。

</details>

#### 边数计算

**a.** 无平行边的无向图中，V 个顶点最多有多少条边？**b.** 无向图中，要使 V 个顶点都不是孤立点（度不为 0），最少需要多少条边？**c.** 无平行边的有向图中，V 个顶点最多有多少条边？**d.** 有向图中，要使 V 个顶点都不是孤立点，最少需要多少条边？

<details>
<summary>解答</summary>

假设无自环（简单图）：

- **a.** V(V − 1)/2 —— 每对顶点对应一条边。
- **b.** ⌈V/2⌉ —— 每条边最多使两个顶点脱离孤立状态，因此将顶点两两配对（V 为奇数时，有一个顶点需要与别的顶点共用一条边：V = 3 时需要 2 条）。
- **c.** V(V − 1) —— 每个有序对，两个方向各一条。
- **d.** ⌈V/2⌉ —— 只要顶点有任一入边或出边，它就不是孤立点，因此同样的配对方式适用，每对顶点只需一条箭头。

（若允许自环：a. V(V + 1)/2，c. V²。）

</details>

## 5. 深度优先搜索

### 5.1 迷宫策略

DFS 模仿了希腊神话中探索迷宫的一个经典策略：**忒修斯放出一根线，以便沿原路返回**。它也被称为 **Trémaux 算法**：标记每个被访问过的**路口（顶点）**，标记每条走过的**通道（边）**，并用一根**绳子——即递归栈——**记住回到入口（**起始顶点**）的路径。

访问顶点 v 的步骤：

1. **标记**顶点 v。
2. **递归地访问 v 的所有未标记的相邻顶点 w。**

两个数组：**`marked`**（初始为 false）和 **`edgeTo`**（初始为 −1）；`edgeTo[w] = v` 记录首次到达 w 的边 v-w。应用包括：**找出与给定顶点连通的所有顶点**、**找出两个顶点之间的一条路径**；在有向图上还可用于拓扑排序和有向环检测。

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

**同样的代码也可用于有向图**（传入 `const Digraph&`）：`G.adj(v)` 自然地把遍历限制在出边上。

> ⚠️ **易错点**: `if (!marked[w])` 这一判断是图上 DFS 正确运行的关键。若没有它，DFS 会重复访问那些可通过两条路径到达的顶点，并在环上无限递归（0 → 2 → 4 → 0 → …）。务必在递归调用**之前**设置 `edgeTo[w]`，使其记录首次到达 w 的那条边。

### 5.2 执行过程与寻找路径

对 [4.1](#41-用整数-0--v1-表示顶点) 中的 13 个顶点的图从 0 开始执行 DFS，邻接表见 [4.5](#45-邻接表)：

| v | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7–12 |
|---|---|---|---|---|---|---|---|---|
| marked[] | T | T | T | T | T | T | T | F |
| edgeTo[] | – | 0 | 0 | 5 | 6 | 4 | 0 | – |

- **在 DFS(start) 结束时，我们得到了所有与 start 连通的顶点——而且只有这些顶点**（7–12 位于其他连通分量中）。
- **从起点到某顶点的路径**：从目标顶点出发沿 `edgeTo` 回溯，再反转。pathTo(3)：3 ← 5 ← 4 ← 6 ← 0，因此得到 0 → 6 → 4 → 5 → 3——这是一条有效路径，但并不是最短的（0-5-3 只有 2 条边）。`edgeTo` 链接构成一棵以起点为根的树。

逐步查看执行过程；也可以切换到 BFS，或尝试自己的边（演示获得焦点时，← / → 键有效）：

```viz graph-search
{"title": "从 0 出发的 DFS（邻接表由头插法构建）", "edges": "0-5, 4-3, 0-1, 9-12, 6-4, 5-4, 0-2, 11-12, 9-10, 0-6, 7-8, 9-11, 5-3", "adj": "head", "layout": "0:0,0 1:0.7,0.9 2:1.6,0.9 6:2.6,0.4 3:0.6,1.8 4:1.6,2.1 5:0,2.5 7:3.5,0.4 8:4.5,0.4 9:3.5,1.4 10:4.5,1.4 11:3.5,2.4 12:4.5,2.4", "path": 3, "interactive": true}
```

概括一下：**目标**——找出与 s 连通的所有顶点，并为每个顶点找到一条路径；**思路**——模仿迷宫探索；**算法**——递归（"线团"），标记每个访问过的顶点以及到达它所走的边，无未访问选项时沿原路回退。**从 s 出发，DFS 恰好标记出与 s 连通的顶点。**

### 5.3 分析

**DFS 标记所有与 s 连通的顶点所需的时间与 |V| + |E| 成正比**——使用邻接表时为 **O(V + E)**：初始化 `marked` 和 `edgeTo` 需要 O(V)，而每个邻接表项恰好被检查一次——无向图中为 **2|E|** 项，有向图中为 **|E|** 项。之后：

| 查询 | 代价 |
|---|---|
| v 是否与 s 连通？ | **O(1)**——读取 `marked[v]` |
| s–v 路径（若存在） | **O(路径长度)**——沿 `edgeTo` 回溯 |

> 📘 **延伸阅读**: 在邻接矩阵上，查找 v 的邻居需要扫描整行，因此无论 E 是多少，完整遍历的代价都是 Θ(V²)。另外，在一条很长的链上递归深度可达 V 层，在超大图上可能耗尽调用栈；使用显式栈可以避免这一问题。

### 5.4 练习

#### 无向图上的 DFS

对下面的图从顶点 0 开始执行 DFS（假设 `adj` 按数值递增顺序返回相邻顶点）。

```viz graph-search
{"edges": "0-2, 0-4, 0-5, 1-4, 1-5, 2-3, 2-4, 4-5", "layout": "0:3,0 3:5,0.3 4:1.5,1 2:4,2.3 1:0,3.2 5:2.4,3.3", "figure": true}
```

**(a)** 哪些顶点与顶点 0 连通？**(b)** 根据 DFS 的结果，找出从顶点 0 到顶点 1 的路径。

<details>
<summary>解答</summary>

邻接表：0: 2 4 5 · 1: 4 5 · 2: 0 3 4 · 3: 2 · 4: 0 1 2 5 · 5: 0 1 4。

dfs(0) → 2（edgeTo[2] = 0）→ 3（edgeTo[3] = 2），3 是死胡同，回到 2 → 4（edgeTo[4] = 2）→ 1（edgeTo[1] = 4）→ 5（edgeTo[5] = 1）；其余顶点均已标记。

| v | 0 | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|---|
| marked[] | T | T | T | T | T | T |
| edgeTo[] | – | 4 | 0 | 2 | 2 | 1 |

**(a)** 全部：0、1、2、3、4、5。

**(b)** 从 1 沿 edgeTo 回溯：1 ← 4 ← 2 ← 0，因此路径为 **0 → 2 → 4 → 1**（3 条边，尽管 0-4-1 只有 2 条边——DFS 不保证找到最短路径）。

```viz graph-search
{"title": "DFS 检验", "edges": "0-4, 0-2, 0-5, 4-2, 4-1, 4-5, 1-5, 2-3", "layout": "0:3,0 3:5,0.3 4:1.5,1 2:4,2.3 1:0,3.2 5:2.4,3.3", "path": 1}
```

</details>

#### 给定邻接表的有向图上的 DFS

给定以下邻接表，画出对应的有向图，并从顶点 0 开始对其执行 DFS。

| v | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
|---|---|---|---|---|---|---|---|---|
| adj[v] | 3 | 6 | 4 | 1 → 5 | 2 → 7 | 6 → 7 | 2 → 7 | （空） |

<details>
<summary>解答</summary>

边：0→3、1→6、2→4、3→1、3→5、4→2、4→7、5→6、5→7、6→2、6→7（共 11 条边；2 与 4 之间是一对双向边，7 没有出边）。

从 0 出发 DFS，按各列表顺序展开：0 → 3 → 1 → 6 → 2 → 4（它的第一个邻居 2 已被标记）→ 7（7 没有边，返回）；回到 6，其邻居 7 已标记；回到 3 → 5（其邻居 6 和 7 均已标记）。**访问顺序：0, 3, 1, 6, 2, 4, 7, 5**——从 0 出发可到达每个顶点。

| v | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
|---|---|---|---|---|---|---|---|---|
| edgeTo[] | – | 3 | 6 | 0 | 2 | 3 | 1 | 4 |

```viz graph-search
{"title": "有向图 DFS 检验", "lists": "0: 3; 1: 6; 2: 4; 3: 1 5; 4: 2 7; 5: 6 7; 6: 2 7; 7:", "layout": "0:0,0 3:1,0 1:2,0 6:3,0 5:1,1.4 2:3,1.4 4:2,2.4 7:4,2.4"}
```

</details>

## 6. 广度优先搜索

### 6.1 算法

从源顶点 s 开始的 BFS：

1. 将 s 放入**队列**并标记为已访问。
2. 重复执行，直到队列为空：**出队**顶点 v；**将 v 的每个未标记的邻居入队并标记它们**。

**BFS 按照跳数距离遍历顶点**——先是 s，然后是距离为一条边的所有顶点，再是距离为两条边的顶点……这是因为先进先出的队列会先处理完当前距离的全部顶点，然后才开始下一个距离。BFS 结束后，我们知道**与 s 连通的顶点**以及到每个顶点的**跳数距离**（`distTo`）；沿 `edgeTo` 回溯即可得到一条边数**最少**的路径。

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

顶点是在**入队时**而非出队时被标记的，因此它绝不会两次进入队列；`distTo[w] = distTo[v] + 1` 记录跳数距离。在有向图上，同样的代码会把从 v **指出**的未标记顶点入队。

### 6.2 执行过程

对一个 6 个顶点的图（边 0-5、2-4、2-3、1-2、0-1、3-4、3-5、0-2，邻接表由头插法构建）从 0 出发执行 BFS：

| v | 0 | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|---|
| edgeTo[] | – | 0 | 0 | 2 | 2 | 0 |
| distTo[] | 0 | 1 | 1 | 2 | 2 | 1 |

```viz graph-search
{"title": "从 0 出发的 BFS", "algo": "bfs", "edges": "0-5, 2-4, 2-3, 1-2, 0-1, 3-4, 3-5, 0-2", "adj": "head", "layout": "0:0,0 1:1,0.8 2:3,0 3:1.4,1.6 4:3,2 5:0,2", "path": 4, "interactive": true}
```

在有向图上，BFS 只沿边的方向前进。例如，在有向图 0→2、0→1、1→2、2→4、4→3、3→2、3→5、5→0 上从 0 出发做 BFS，顶点 0–5 得到 edgeTo = – 0 0 4 2 3，distTo = 0 1 1 3 2 4：边 5→0 从 0 出发用不上，所以 5 距离 0 有 4 跳（0→2→4→3→5）。

### 6.3 代价，以及 DFS 与 BFS 的比较

BFS 的代价为 **O(E + V)**：每个顶点最多入队一次，每个邻接表项恰好被检查一次。

| 问题 | 使用 |
|---|---|
| 单源可达性（s 能到达哪些顶点？） | **DFS 或 BFS** |
| 最短路径（边数最少 / 跳数最少） | **BFS** |

DFS 到某顶点的路径可能很长（如 [5.2](#52-执行过程与寻找路径) 中的 0 → 6 → 4 → 5 → 3），而 BFS 的 `edgeTo` 总能给出边数最少的路径，因为顶点是按距离远近被发现的。

### 6.4 练习

#### 无向图上的 BFS

对这个图从顶点 0 开始执行 BFS（假设 `adj` 方法按数值递增顺序返回相邻顶点）：

```viz graph-search
{"edges": "0-2, 0-4, 0-5, 1-4, 1-5, 2-3, 2-4, 4-5", "layout": "0:3,0 3:5,0.3 4:1.5,1 2:4,2.3 1:0,3.2 5:2.4,3.3", "figure": true}
```

根据 BFS 的结果，找出从顶点 0 到顶点 1 的最短路径（跳数距离）。

<details>
<summary>解答</summary>

出队 0：将 2、4、5 入队（距离为 1）。出队 2：将 3 入队（距离为 2）。出队 4：将 1 入队（距离为 2）。出队 5、3、1：没有新顶点。

| v | 0 | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|---|
| edgeTo[] | – | 4 | 0 | 2 | 0 | 0 |
| distTo[] | 0 | 2 | 1 | 2 | 1 | 1 |

0 → 1 的最短路径：1 ← 4 ← 0，即 **0 → 4 → 1**，跳数距离为 **2**（DFS 找到的是 0 → 2 → 4 → 1）。

```viz graph-search
{"title": "BFS 检验", "algo": "bfs", "edges": "0-4, 0-2, 0-5, 4-2, 4-1, 4-5, 1-5, 2-3", "layout": "0:3,0 3:5,0.3 4:1.5,1 2:4,2.3 1:0,3.2 5:2.4,3.3", "path": 1}
```

</details>

#### 给定邻接表的有向图上的 BFS

给定以下邻接表，画出对应的有向图，并从顶点 0 开始对其执行 BFS。按什么顺序访问这些顶点？

| v | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
|---|---|---|---|---|---|---|---|---|
| adj[v] | 2 → 4 | 2 → 5 → 6 | 5 | 5 | 7 | （空） | （空） | 6 |

<details>
<summary>解答</summary>

边：0→2、0→4、1→2、1→5、1→6、2→5、3→5、4→7、7→6。

出队 0：将 2、4 入队。出队 2：将 5 入队。出队 4：将 7 入队。出队 5（无出边）。出队 7：将 6 入队。出队 6。

**访问顺序：0, 2, 4, 5, 7, 6。** 顶点 1 和 3 **永远不会被访问**：没有边指向它们，因此从 0 无法到达。distTo：2、4 → 1；5、7 → 2；6 → 3。

```viz graph-search
{"title": "有向图 BFS 检验", "algo": "bfs", "lists": "0: 2 4; 1: 2 5 6; 2: 5; 3: 5; 4: 7; 5:; 6:; 7: 6", "layout": "0:0,1 2:1,0 4:1,2 1:2,0.2 5:2.4,1 3:3.4,1 7:2,2.4 6:3.4,2.4"}
```

</details>

#### 12 个顶点图上的 DFS 与 BFS

假设给定一个有 12 个顶点的无向图的以下 16 条边；按此顺序把所有边插入邻接表：8-4、2-3、1-11、0-6、3-6、10-3、7-11、7-8、11-8、2-0、6-2、5-2、5-10、5-0、8-1、4-1。所有边插入完毕后，从顶点 0 开始对该无向图执行 DFS，遍历 v 的邻居时按递增顺序进行。所有边插入完毕后，再从顶点 0 开始对该无向图执行 BFS。

```viz graph-search
{"edges": "8-4, 2-3, 1-11, 0-6, 3-6, 10-3, 7-11, 7-8, 11-8, 2-0, 6-2, 5-2, 5-10, 5-0, 8-1, 4-1", "layout": "0:0,1 2:1,0 3:2,0 6:1,2 5:0,3 10:2,3 9:3,1.5 1:4,0 4:5,0 8:5,1.5 11:4,3 7:5,3", "figure": true}
```

<details>
<summary>解答</summary>

按递增顺序排列的邻接表：0: 2 5 6 · 1: 4 8 11 · 2: 0 3 5 6 · 3: 2 6 10 · 4: 1 8 · 5: 0 2 10 · 6: 0 2 3 · 7: 8 11 · 8: 1 4 7 11 · 9:（无）· 10: 3 5 · 11: 1 7 8。（若采用头插法构建，每个列表则按插入顺序的逆序排列，例如 0: 5 2 6。）

该图有三个连通分量：{0, 2, 3, 5, 6, 10}、{1, 4, 7, 8, 11} 和 {9}。从 0 出发，两种搜索都只能到达第一个分量。

- **DFS** 访问顺序：0, 2, 3, 6, 10, 5。edgeTo：2 ← 0，3 ← 2，6 ← 3，10 ← 3，5 ← 10。
- **BFS**（按递增顺序）出队顺序：0, 2, 5, 6, 3, 10。edgeTo：2、5、6 ← 0；3 ← 2；10 ← 5。distTo：0 → 0；2、5、6 → 1；3、10 → 2。

```viz graph-search
{"title": "12 个顶点的图（切换 DFS / BFS）", "edges": "8-4, 2-3, 1-11, 0-6, 3-6, 10-3, 7-11, 7-8, 11-8, 2-0, 6-2, 5-2, 5-10, 5-0, 8-1, 4-1", "layout": "0:0,1 2:1,0 3:2,0 6:1,2 5:0,3 10:2,3 9:3,1.5 1:4,0 4:5,0 8:5,1.5 11:4,3 7:5,3"}
```

</details>

#### 有向图上的 DFS 与 BFS

对以下有向图从顶点 0 开始执行 DFS 和 BFS：

```viz graph-search
{"edges": "0->1, 1->3, 2->1, 3->2, 3->4, 4->5, 5->7, 7->6, 6->4", "directed": true, "layout": "0:0,1 1:1,1 2:1.5,0 3:2,1 4:3,1 5:4,0 7:5,1 6:4,2", "figure": true}
```

<details>
<summary>解答</summary>

每个顶点最多只有两条出边，而且只有 3 有两条出边（3→2、3→4），因此两种顺序差别不大：

- **DFS** 访问顺序：0, 1, 3, 2（2→1 已被标记，返回 3），4, 5, 7, 6（6→4 已被标记）。edgeTo：1 ← 0，3 ← 1，2 ← 3，4 ← 3，5 ← 4，7 ← 5，6 ← 7。
- **BFS** 出队顺序：0, 1, 3, 2, 4, 5, 7, 6。顶点 0–7 的 distTo：0, 1, 3, 2, 3, 4, 6, 5（例如 6 距离 0 有 6 跳：0→1→3→4→5→7→6）。

从 0 出发可以到达全部 8 个顶点，但该有向图并非强连通：没有任何边指回 0。

```viz graph-search
{"edges": "0->1, 1->3, 2->1, 3->2, 3->4, 4->5, 5->7, 7->6, 6->4", "directed": true, "layout": "0:0,1 1:1,1 2:1.5,0 3:2,1 4:3,1 5:4,0 7:5,1 6:4,2", "title": "从 0 出发（可切换 DFS / BFS）", "algo": "dfs"}
```

</details>

## 7. 强连通性

我们如何判断一个有向图是否强连通（任意顶点都能到达任意其他顶点）？仅用 DFS/BFS：当且仅当**存在某个顶点 s 能到达每一个顶点，并且每一个顶点都能到达 s**（这样，任意 u 都可以经由 s 到达任意 v：u ⇝ s ⇝ v）。

1. 在 G 中从 s 运行 DFS（或 BFS）。若存在未被标记的顶点，则 s 无法到达它 → **不**强连通。
2. 构建**反向**有向图 Gᴿ（每条边反转：O(V + E)），并在 Gᴿ 中从 s 运行 DFS。Gᴿ 中的路径 s ⇝ v 即 G 中的路径 v ⇝ s。若存在未被标记的顶点 → **不**强连通。
3. 否则，它**是**强连通的。总代价：**O(V + E)**。

朴素的替代方案——从**每个**顶点出发运行 DFS，并检查每个顶点是否都能到达所有其他顶点——同样可行，但代价为 O(V·(V + E))。

> 📘 **延伸阅读**: 若要找出所有强连通分量（而不只是给出是或否的答案），可以使用 Kosaraju-Sharir 算法（两遍 DFS，同样为 O(V + E)）或 Tarjan 算法。有向无环图（DAG）的强连通分量就是它的各个单个顶点。

### 7.1 练习

#### 有向图是否强连通？

强连通有向图是指：从任意一个顶点出发，都可以沿边遍历到任何其他顶点的有向图。如何用 DFS 或 BFS 判断一个有向图是否强连通？请解释该方法的原理。

<details>
<summary>解答</summary>

任选一个顶点 s。在 G 中从 s 运行 DFS（或 BFS）：每个顶点都必须被标记（s 能到达所有顶点）。构建反向有向图 Gᴿ，并在其中从 s 再次运行 DFS：每个顶点都必须再次被标记（所有顶点都能到达 s，因为 Gᴿ 中的路径 s ⇝ v 即 G 中的路径 v ⇝ s）。若两者都成立，则任意 u 都可以经由 u ⇝ s ⇝ v 到达任意 v，因此 G 是强连通的；若任一搜索遗漏了某个顶点，则它不是强连通的。代价：两次搜索加上构建 Gᴿ，为 **O(V + E)**。[第 8 节](#8-完整实现)中的 `isStronglyConnected` 实现了这一方法。

</details>

## 8. 完整实现

基于邻接表实现的 `Graph` 与 `Digraph`（使用 `std::forward_list` 与 `push_front`，因此每个列表按插入顺序的逆序排列；`Digraph::reverse()` 用于强连通性检验），一个同时适用于两种图的 DFS 类模板，带跳数距离的 BFS，`hasPathTo` / `pathTo` / `dist` 查询，以及 `isStronglyConnected`。`main` 重现了无向图的 DFS / BFS 练习题以及有向图的 BFS 练习题。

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

输出（使用 `g++ -std=c++17 -Wall -fsanitize=address,undefined` 编译）:

```text
DFS path 0 to 1: 0 -> 2 -> 4 -> 1
BFS path 0 to 1: 0 -> 4 -> 1
distTo[1] = 2
reachable from 0: 0(d=0) 2(d=1) 4(d=1) 5(d=2) 6(d=3) 7(d=2)
cycle strongly connected: true
digraph d strongly connected: false
```

## 9. 速查表与五条必记要点

| 表示 | 空间 | 查找边 | 遍历 adj(v) | 添加边 |
|---|---|---|---|---|
| 邻接矩阵 | V² | O(1) | O(V) | O(1) |
| 邻接表 | V + E | degree(v) | degree(v) | O(1) |

| | DFS | BFS |
|---|---|---|
| 结构 | 递归（调用栈） | 先进先出队列 |
| 数组 | marked, edgeTo | marked, edgeTo, distTo |
| 顺序 | 尽可能深入，然后回溯 | 按距 s 的跳数由近到远 |
| 由 edgeTo 得到的路径 | *一条*路径 | **最短**（边数最少）路径 |
| 时间（邻接表） | O(V + E) | O(V + E) |
| 搜索之后 | 是否连通：O(1)；路径：O(长度) | 同左，另外 distTo[v] 为 O(1) |

| 有向图术语 | 含义 |
|---|---|
| 出度 / 入度 | 从该顶点出发 / 指向该顶点的边数 |
| w 从 v 可达 | 存在有向路径 v ⇝ w |
| 强连通有向图 | 每个顶点都能到达其他每个顶点 |
| 强连通分量 | 极大强连通子图 |
| DAG | 不含有向环 |

**必记的五件事**

1. 含 n 个顶点的简单图有 0 到 n(n − 1)/2 条边；邻接表（V + E 空间，遍历代价为 degree(v)）适合稀疏图，矩阵（V²，O(1) 查找边，O(V) 遍历一行）适合稠密图。
2. DFS：标记 v，然后递归访问每个未标记的邻居，并先设置 `edgeTo[w] = v`；它恰好标记与 s 连通的顶点，沿 `edgeTo` 从 t 回溯即可得到一条路径。
3. BFS 在顶点**入队**时将其标记，因此 `distTo` 即跳数距离，其 `edgeTo` 路径的边数最少；DFS 的路径可能更长。
4. 使用邻接表时两者的时间都是 O(V + E)（无向图为 2E 项，有向图为 E 项）；由于 `adj(v)` 只列出出边，同样的代码也适用于有向图。
5. 强连通 ⇔ 从 s 出发的 DFS 在 G **和**反向图中都能到达所有顶点——O(V + E)。
