---
title: "图的搜索：DFS 与 BFS"
summary: "邻接表与邻接矩阵的代价，有向图（入度、出度、可达性、强连通性与 DAG），深度优先搜索（Trémaux 迷宫策略、marked/edgeTo、路径、无向与有向代码，O(V + E)），广度优先搜索（队列、distTo、最短跳数路径），DFS 与 BFS 的比较，以及强连通性的检测。"
topics:
  - graphs
---

# Information and Computer Science 46 — Lecture 17：图

## 目录

- [1. 图表示的效率](#1-图表示的效率)
- [2. 有向图](#2-有向图)
- [3. 有向图术语与可达性](#3-有向图术语与可达性)
- [4. 图的处理：DFS 与 BFS](#4-图的处理dfs-与-bfs)
- [5. 深度优先搜索：迷宫策略](#5-深度优先搜索迷宫策略)
- [6. DFS 的执行过程与寻找路径](#6-dfs-的执行过程与寻找路径)
- [7. DFS 的实现：无向与有向](#7-dfs-的实现无向与有向)
- [8. DFS 分析](#8-dfs-分析)
- [9. 广度优先搜索](#9-广度优先搜索)
- [10. BFS 的实现](#10-bfs-的实现)
- [11. DFS 与 BFS 对比](#11-dfs-与-bfs-对比)
- [12. 强连通性](#12-强连通性)
- [13. 完整实现](#13-完整实现)
- [14. 课堂活动（含解答）](#14-课堂活动含解答)
- [15. 速查表与五条必记要点](#15-速查表与五条必记要点)

> UCI ICS 46：数据结构的实现与分析 — Tom Yeh 教授，2026 年秋季，12/1/26
> 本笔记基于第 17 讲幻灯片编写（这些幻灯片重复了第 16 讲课件的结尾部分——其关于性能的活动 3 在幻灯片 5 上有解答，其深度优先搜索部分的“活动 4”也在此一并覆盖），并以 algs4 §4.1 无向图、§4.2 有向图，以及 Thornton 的 ICS 46 图遍历与图连通性笔记作为补充。按概念组织，而非按来源组织。

> 📅 **课程安排**：期末考试 周二 12/8，下午 4:00–6:00——重点是期中之后的内容（BST、红黑 BST、哈希表 1–2、图 1–3）；期末复习材料已上传（往年期末题、测验解答、作业解答）；助教将在周五的讨论课上举行期末复习
> 作业 8 与实验 7 于周五 12/4 截止（对期末复习很有帮助）· 测验 5：满分 100%，平均分 78%
> 期中重新评分请求需要在助教答疑时间向助教说明理由 · 课程评估于 12/4/26 关闭（额外学分 0.5%）

---

## 1. 图表示的效率

对于一个有 V 个顶点、E 条边、没有重边也没有自环的图，幻灯片 5 补全了[Lecture 16](lec-16.zh-CN.md#14-邻接矩阵)中的比较表：

| 操作 | 邻接表 | 邻接矩阵 | 原因 |
|---|---|---|---|
| 空间 | **E + V** | **V²** | 邻接表只存真实存在的边；矩阵存储每一对可能的顶点 |
| isAdj(v, w) | **deg(v)** | **1** | 扫描 v 的表 对比 读取 `adj[v][w]` |
| 遍历相邻顶点 | **deg(v)** | **V** | 链表恰好保存所有邻居；矩阵的一行有 V 个单元 |
| addEdge(v, w) | **1**，若要检查重复则为 **deg(v)** | **1** | 分别在两个链表的表头插入 对比 设置两个单元 |

幻灯片还列出了 addVertex、removeVertex 和 removeEdge，但未给出答案；按幻灯片的布局（`std::vector` 存放链表，对比 V × V 数组），它们的代价如下：

| 操作 | 邻接表 | 邻接矩阵 |
|---|---|---|
| addVertex | O(1) 摊还（压入一个空链表） | O(V²)（分配 (V+1)² 个单元并复制） |
| removeVertex(v) | O(V + E)（删除它的链表，并从其他每个链表中移除 v） | O(V²)（去掉第 v 行和第 v 列后重建） |
| removeEdge(v, w) | O(deg(v) + deg(w))（在两个链表中查找） | O(1) |

真实图是稀疏的（E ≪ V²），因此邻接表在空间和遍历上更占优，而 DFS 与 BFS 恰恰一直在做遍历。

> 📝 **练习**：[活动 0](#141-活动-0图表示的效率lecture-16-幻灯片-36)——需要填写的第 16 讲表格。

## 2. 有向图

**有向图（digraph）**（幻灯片 6）是一种**边有方向**的图：边 v → w 从 v *指向* w，与 w → v 不同。

- 顶点的**出度**是从它**出发**的边数。
- 顶点的**入度**是**指向**它的边数。
- 若存在从 v 到 w 的**有向路径**，则称 w 从 v **可达**。
- 若 v 与 w **互相可达**，则称 v 和 w **强连通**。

幻灯片的“有向图解剖”标出了一条有向边、一个**长度为 3 的有向环**、一条**长度为 4 的有向路径**，以及一个**入度为 3、出度为 2 的顶点**。其第二幅图用阴影标出一个 13 顶点有向图的**强连通分量**（互相可达的顶点组）。其表示方式与之前相同：按顶点索引的链表数组，只是 `addEdge(v, w)` **只**把 w 加入 `adj[v]`（algs4 §4.2）。

```viz graph-search
{"title": "有向图的组成", "edges": "0->1, 1->2, 2->0, 2->3, 4->3, 5->3, 3->6, 3->7, 7->8, 8->9, 9->10, 10->11", "directed": true, "layout": "0:0,0 1:1,0.6 2:0,1.2 4:1.5,2.4 5:2.6,2.4 3:2,1.3 6:3,0.3 7:3.2,1.4 8:4.2,0.8 9:5,1.6 10:5.8,0.8 11:6.6,1.6", "figure": true, "mark": "directed cycle of length 3 | 长度为 3 的有向环: 0->1, 1->2, 2->0; directed path of length 4 | 长度为 4 的有向路径: 7->8, 8->9, 9->10, 10->11; indegree 3, outdegree 2 | 入度 3、出度 2: 3"}
```

```viz graph-search
{"title": "强连通分量", "edges": "0->1, 1->2, 2->0, 2->3, 3->4, 4->3, 4->5, 1->5, 5->6, 6->7, 7->5", "directed": true, "layout": "0:0,0 1:1.4,0 2:0.7,1.2 3:0,2.6 4:1.4,2.6 5:3,1 6:4.2,0.3 7:4.2,1.8", "figure": true, "mark": "strong component {0, 1, 2} | 强连通分量 {0, 1, 2}: 0, 1, 2; strong component {3, 4} | 强连通分量 {3, 4}: 3, 4; strong component {5, 6, 7} | 强连通分量 {5, 6, 7}: 5, 6, 7"}
```

## 3. 有向图术语与可达性

幻灯片 8：

- 若从每个顶点到每个其他顶点都存在有向路径，则该有向图**强连通**。
- 不强连通的有向图由若干**强连通分量**组成——即**极大强连通子图**。
- **有向无环图（DAG）**是**没有有向环**的有向图。

幻灯片 7 的“W 能从 V 到达吗？”画了一个 8 × 8 的网格，所有边都带箭头，v 在左下角，w 在右上角。靠目测沿箭头追踪毫无希望；这正是图搜索以机械方式回答的问题：从 v 运行 DFS 或 BFS，然后检查 `marked[w]`。

```viz graph-search
{"title": "w 能否从 v 到达？", "edges": "1->0, 2->1, 2->3, 4->5, 5->6, 7->6, 8->9, 10->9, 10->11, 0->4, 5->1, 6->2, 3->7, 4->8, 9->5, 10->6, 11->7", "directed": true, "names": "8:v 3:w", "layout": "0:0,0 1:1,0 2:2,0 3:3,0 4:0,1 5:1,1 6:2,1 7:3,1 8:0,2 9:1,2 10:2,2 11:3,2", "figure": true, "mark": "start v | 起点 v: 8; target w | 目标 w: 3"}
```

在这个较小的单向网格中，从 v 出发的 DFS 确实会标记 w，路径是 v → 9 → 5 → 6 → 2 → w。

> 📘 **课外补充**：如果忽略所有箭头，一个有向图可能“看起来连通”，但并不强连通；Thornton 称之为**弱连通**（其底层无向图是连通的）。每个强连通有向图都是弱连通的，反过来则不一定。（Thornton, Graph Connectedness）

## 4. 图的处理：DFS 与 BFS

本讲的两个图处理算法（幻灯片 9）是**深度优先搜索**和**广度优先搜索**，二者**既适用于无向图，也适用于有向图**——唯一的区别在于 `adj(v)` 返回什么。幻灯片 9 链接了一个并排的演示：https://cs.stanford.edu/people/abisee/tutorial/bfsdfs.html

## 5. 深度优先搜索：迷宫策略

DFS（幻灯片 10）模仿希腊神话中探索迷宫的经典策略：**忒修斯借助线团来记录自己的足迹，以便循原路返回**。它也被称为 **Trémaux 算法**：

- 标记访问过的每个**交叉点（顶点）**；
- 标记走过的每条**通道（边）**；
- 借助一根**绳子——递归调用栈**——记住回到入口（**起始顶点**）的路。

该算法（幻灯片 11）的目标是：**系统地遍历一个图**。访问顶点 v 的步骤为：

1. **标记**顶点 v。
2. **递归地访问 v 的每个未标记的相邻顶点 w。**

它维护两个数组：**`marked`**（初始化为 false）和 **`edgeTo`**（初始化为 null，在 C++ 中为 −1）。典型应用包括：**查找与某给定顶点连通的所有顶点**、**查找两个顶点之间的路径**；在有向图上还包括**拓扑排序**和**有向环检测**。

## 6. DFS 的执行过程与寻找路径

幻灯片 12–14 在[Lecture 16 §11](lec-16.zh-CN.md#11-用整数-0--v1-表示顶点)的 13 顶点图上运行 algs4 的 DFS 演示，其邻接表以边的逆序排列（幻灯片 34 的 `addEdge` 使用头插法）。在 `dfs(0)` 结束时：

| v | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7–12 |
|---|---|---|---|---|---|---|---|---|
| marked[] | T | T | T | T | T | T | T | F |
| edgeTo[] | – | 0 | 0 | 5 | 6 | 4 | 0 | – |

- **DFS(start) 结束时，我们得到所有与 start 连通的顶点**（即被标记的顶点）——而且只有这些：7–12 位于其他连通分量中。
- **如何确定从 start 到这些顶点的路径？** **从终点出发反向追溯**：`edgeTo[w] = v` 表示边 v-w 是 DFS 第一次到达 w 时所走的边，因此从任意已标记的顶点沿 `edgeTo` 回溯，就能回到起点。`edgeTo` 链接构成一棵以起点为根的树。

单步执行演示；也可以切换为 BFS，或用自己的边选择一个 `path` 目标（演示获得焦点时，← / → 键可用）。

```viz graph-search
{"title": "幻灯片 12–14：algs4 DFS 演示（邻接表由头插法构建）", "edges": "0-5, 4-3, 0-1, 9-12, 6-4, 5-4, 0-2, 11-12, 9-10, 0-6, 7-8, 9-11, 5-3", "adj": "head", "layout": "0:0,0 1:0.7,0.9 2:1.6,0.9 6:2.6,0.4 3:0.6,1.8 4:1.6,2.1 5:0,2.5 7:3.5,0.4 8:4.5,0.4 9:3.5,1.4 10:4.5,1.4 11:3.5,2.4 12:4.5,2.4", "path": 3, "interactive": true}
```

pathTo(3)：3 ← edgeTo[3] = 5 ← edgeTo[5] = 4 ← edgeTo[4] = 6 ← edgeTo[6] = 0，因此路径为 0 → 6 → 4 → 5 → 3——这是一条有效路径，但不是最短的（0-5-3 只有 2 条边）。

**DFS 小结**（幻灯片 16）：**目标**：找出与 s 连通的所有顶点（以及相应的路径）。**思路**：模仿走迷宫。**算法**：使用递归（线团）；标记每个访问过的顶点（并记录访问它所走的边）；当没有未访问的选项时返回（沿原路退回）。**从顶点 s 开始时，DFS 标记所有与 s 连通的顶点（且只有这些）。**

幻灯片 15 是 algs4 的**有向 DFS 演示**：在有向图上执行同样的过程，只沿边的方向前进。

> 📝 **练习**：[活动 1](#142-活动-1从顶点-0-开始的无向-dfs幻灯片-17)（无向 DFS）和[活动 2](#143-活动-2由邻接表给出的有向图-dfs幻灯片-18)（有向 DFS）。

## 7. DFS 的实现：无向与有向

幻灯片 19，无向图：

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

幻灯片 20 的 `DirectedDFS` 与之**相同**，只是它接受 `const Digraph&`。正如其注释所说，两者的 DFS 逻辑相同：**`G.adj(v)` 在 Digraph 中自然地把遍历限制为出边**。区别在于 `addEdge`：

- 无向 `Graph`：把 w 加入 `adj[v]` **且** 把 v 加入 `adj[w]`（双向连接）；
- 有向 `Digraph`：只把 w 加入 `adj[v]`（单向箭头 v → w）。

> ⚠️ **易错点**：正是 `if (!marked[w])` 的检查使其在图上可行。树的遍历没有这样的检查；在图上若没有它，DFS 会重复访问经由两条路径可达的顶点，并沿着一个环无限递归（0 → 2 → 4 → 0 → …）。务必在递归调用**之前**设置 `edgeTo[w]`，使其记录首次到达 w 的那条边。

> 📘 **课外补充**：递归深度与最长的 DFS 路径一样深——在很长的链上可达 V 层栈帧，在巨大的图上可能导致调用栈溢出。显式栈可以避免这一点，但“用栈代替队列的 BFS”**并不是** DFS：入栈时标记会以不同的顺序访问顶点。（algs4 §4.1 网上习题）

## 8. DFS 分析

幻灯片 21：**DFS 在最坏情况下以与 |V| + |E| 成正比的时间标记所有与 s 连通的顶点**——使用邻接表时为 **O(V + E)**：

- **数组初始化**：设置 `marked` 和 `edgeTo` 需要 O(|V|)。
- **邻接表遍历**：每个链表项恰好被检查一次——无向图中为 **2|E|** 项（每条边出现在两个链表中），有向图中为 **|E|** 项。

DFS 运行之后，查询会很快：

| 查询 | 代价 |
|---|---|
| v 与 s 是否连通？ | **O(1)**——读取 `marked[v]` |
| v–s 路径（若存在） | **O(路径长度)**——沿 `edgeTo` 回溯 |

> 📘 **课外补充**：O(V + E) 需要邻接表。在邻接矩阵上，查找 v 的邻居需要扫描整行，因此无论 E 为多少，一次完整遍历都需要 Θ(V²)。（Thornton, Graph Traversals）

## 9. 广度优先搜索

BFS（幻灯片 23），从源顶点 s 出发：

1. 把 s 放入**队列**，并将其标记为已访问。
2. 重复直到队列为空：**出队**顶点 v；**将 v 的每个未标记邻居入队并标记**为已访问。

**基本思想：BFS 按照与 s 的跳数距离顺序遍历顶点**——先是 s，然后是距离一条边的所有顶点，再是距离两条边的，依此类推，因为 FIFO 队列会先完成一个距离，再开始下一个。

BFS 之后，我们对图有哪些了解（幻灯片 25）？**与起点连通的顶点**，以及从起点到每个顶点的**跳数距离**（`distTo`）。幻灯片 24–25 在一个 6 顶点图上运行 algs4 的 BFS 演示（边为 0-5、2-4、2-3、1-2、0-1、3-4、3-5、0-2，邻接表由头插法构建）：

| v | 0 | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|---|
| edgeTo[] | – | 0 | 0 | 2 | 2 | 0 |
| distTo[] | 0 | 1 | 1 | 2 | 2 | 1 |

```viz graph-search
{"title": "幻灯片 24–25：algs4 BFS 演示", "algo": "bfs", "edges": "0-5, 2-4, 2-3, 1-2, 0-1, 3-4, 3-5, 0-2", "adj": "head", "layout": "0:0,0 1:1,0.8 2:3,0 3:1.4,1.6 4:3,2 5:0,2", "path": 4, "interactive": true}
```

幻灯片 26–27 运行**有向** BFS 演示（将所有从 v *指出*的未标记顶点加入队列）：其结果为，对于顶点 0–5，edgeTo = – 0 0 4 2 3，distTo = 0 1 1 3 2 4。

> 📝 **练习**：[活动 3](#144-活动-3从顶点-0-开始的-bfs-搜索幻灯片-28)（无向 BFS）和[活动 4](#145-活动-4由邻接表给出的有向图-bfs幻灯片-29)（有向 BFS）。

## 10. BFS 的实现

幻灯片 30：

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

顶点是在**入队时**被标记的，而不是出队时，因此它绝不会两次进入队列；`distTo[w] = distTo[v] + 1` 记录跳数距离。

> ⚠️ **易错点**：幻灯片的错误逐行说明：`std::vector<bool>] marked` 多了一个 `]`；幻灯片在 `q.push(w);` 之后只显示了两个右大括号，因此 `if`、`for`、`while` 和类并未全部闭合；`edgeTo[v]` 保存的是路径上的前一个**顶点**（而不是边）；它还需要 `<queue>`、`<vector>` 和 `<limits>`。§13 给出了一个可以通过编译的版本。

## 11. DFS 与 BFS 对比

BFS 小结（幻灯片 31）：将 s 放入队列并标记；重复直到队列为空：出队 v，将从 v 出发的所有相邻且未标记的顶点入队并标记。典型应用：**两个顶点之间的最短路径（跳数）**。**时间复杂度 O(E + V)**——与 DFS 一样，每个顶点至多入队一次，每个邻接表项至多检查一次。

| 问题 | 用法 |
|---|---|
| 单源可达性（s 能到达哪些顶点？） | **DFS 或 BFS** |
| 最短路径（边数最少 / 跳数最少） | **BFS** |

DFS 到某顶点的路径可能很长（§6：0 → 6 → 4 → 5 → 3），而 BFS 的 `edgeTo` 总能给出边数最少的路径，因为顶点是按距离顺序被发现的。

## 12. 强连通性

活动 5（幻灯片 32）：**强连通有向图**是指：通过沿边行走，可以从任意其他顶点到达任意一个顶点的图。基于我们目前所学，**如何判断一个有向图是否强连通？**

仅使用 DFS/BFS：当且仅当某个顶点 s 能到达每个顶点，并且每个顶点都能到达 s 时，该有向图强连通（于是任意 u 都可以经由 s 到达任意 v：u ⇝ s ⇝ v）。

1. 在 G 中从 s 运行 DFS（或 BFS）。若某个顶点未被标记，说明 s 无法到达它 → **不**强连通。
2. 构造**反向**有向图 Gᴿ（每条边都翻转：O(V + E)），并在 Gᴿ 中从 s 运行 DFS。Gᴿ 中的路径 s ⇝ v 即 G 中的路径 v ⇝ s。若某个顶点未被标记 → **不**强连通。
3. 否则它**是**强连通的。总代价：**O(V + E)**。

朴素的替代方法——从**每个**顶点都运行 DFS，并检查每个顶点都能到达所有其他顶点——同样可行，但代价为 O(V·(V + E))。

> 📘 **课外补充**：求出所有强连通分量（而不仅仅是是/否的答案），需要 Kosaraju-Sharir 算法（两次 DFS 遍历，同样为 O(V + E)）或 Tarjan 算法；这两者都不在本课程范围之内。DAG 的强连通分量就是它的每个单独顶点。（algs4 §4.2）

### 12.1 练习

#### 作业 8，第 3 题

**a.** 在没有重边的无向图中，V 个顶点最多有多少条边？**b.** 在没有孤立点（度为 0 的顶点）的无向图中，V 个顶点至少有多少条边？**c.** 在没有重边的有向图中，V 个顶点最多有多少条边？**d.** 在没有孤立点的有向图中，V 个顶点至少有多少条边？

<details>
<summary>解答</summary>

假设没有自环（简单图）：

- **a.** V(V − 1)/2——每一对顶点一条边。
- **b.** ⌈V/2⌉——每条边最多能使两个顶点脱离孤立，因此两两配对即可（V 为奇数时，有一个顶点需与他人共用一条边：V = 3 需要 2 条）。
- **c.** V(V − 1)——每一有序对，两个方向都要。
- **d.** ⌈V/2⌉——只要顶点有任何入边或出边，它就不是孤立的，因此同样的配对方法适用，每对只需一条箭头。

（允许自环时：a. V(V + 1)/2，c. V²。）

</details>

#### 作业 8，第 4 题

假设给定一个有 12 个顶点的无向图的以下 16 条边；按此顺序将所有边插入邻接表：8-4, 2-3, 1-11, 0-6, 3-6, 10-3, 7-11, 7-8, 11-8, 2-0, 6-2, 5-2, 5-10, 5-0, 8-1, 4-1。所有边插入之后，从顶点 0 开始对该无向图运行 DFS。按递增顺序遍历 v 的邻居。所有边插入之后，从顶点 0 开始对该无向图运行 BFS。

```viz graph-search
{"edges": "8-4, 2-3, 1-11, 0-6, 3-6, 10-3, 7-11, 7-8, 11-8, 2-0, 6-2, 5-2, 5-10, 5-0, 8-1, 4-1", "layout": "0:0,1 2:1,0 3:2,0 6:1,2 5:0,3 10:2,3 9:3,1.5 1:4,0 4:5,0 8:5,1.5 11:4,3 7:5,3", "figure": true}
```

<details>
<summary>解答</summary>

按递增顺序排列的邻接表：0: 2 5 6 · 1: 4 8 11 · 2: 0 3 5 6 · 3: 2 6 10 · 4: 1 8 · 5: 0 2 10 · 6: 0 2 3 · 7: 8 11 · 8: 1 4 7 11 · 9:（无）· 10: 3 5 · 11: 1 7 8。（若使用头插法构建，每个链表则为插入的逆序，例如 0: 5 2 6。）

该图有三个连通分量：{0, 2, 3, 5, 6, 10}、{1, 4, 7, 8, 11} 和 {9}。从 0 出发，两种搜索都只能到达第一个分量。

- **DFS** 访问顺序：0, 2, 3, 6, 10, 5。edgeTo：2 ← 0，3 ← 2，6 ← 3，10 ← 3，5 ← 10。
- **BFS**（递增顺序）出队顺序：0, 2, 5, 6, 3, 10。edgeTo：2、5、6 ← 0；3 ← 2；10 ← 5。distTo：0 → 0；2、5、6 → 1；3、10 → 2。

```viz graph-search
{"title": "作业 8 第 4 题（切换 DFS / BFS）", "edges": "8-4, 2-3, 1-11, 0-6, 3-6, 10-3, 7-11, 7-8, 11-8, 2-0, 6-2, 5-2, 5-10, 5-0, 8-1, 4-1", "layout": "0:0,1 2:1,0 3:2,0 6:1,2 5:0,3 10:2,3 9:3,1.5 1:4,0 4:5,0 8:5,1.5 11:4,3 7:5,3"}
```

</details>

#### 作业 8，第 5 题

从顶点 0 开始，对这个有向图运行 DFS 和 BFS：

```viz graph-search
{"edges": "0->1, 1->3, 2->1, 3->2, 3->4, 4->5, 5->7, 7->6, 6->4", "directed": true, "layout": "0:0,1 1:1,1 2:1.5,0 3:2,1 4:3,1 5:4,0 7:5,1 6:4,2", "figure": true}
```

<details>
<summary>解答</summary>

每个顶点至多有两条出边，而且只有 3 有两条（3→2、3→4），因此访问顺序差别不大：

- **DFS** 访问顺序：0, 1, 3, 2（2→1 已标记，回到 3），4, 5, 7, 6（6→4 已标记）。edgeTo：1 ← 0，3 ← 1，2 ← 3，4 ← 3，5 ← 4，7 ← 5，6 ← 7。
- **BFS** 出队顺序：0, 1, 3, 2, 4, 5, 7, 6。顶点 0–7 的 distTo：0, 1, 3, 2, 3, 4, 6, 5（例如 6 距离 6 跳：0→1→3→4→5→7→6）。

从 0 可以到达全部 8 个顶点，但该有向图并不强连通：没有任何边指回 0。

```viz graph-search
{"edges": "0->1, 1->3, 2->1, 3->2, 3->4, 4->5, 5->7, 7->6, 6->4", "directed": true, "layout": "0:0,1 1:1,1 2:1.5,0 3:2,1 4:3,1 5:4,0 7:5,1 6:4,2", "title": "从 0 出发（可切换 DFS / BFS）", "algo": "dfs"}
```

</details>

## 13. 完整实现

`Graph` 与 `Digraph`（幻灯片 34 的设计，以 `std::forward_list` 代替 `SinglyLinkedList`，其中 `push_front` 即 `add`，并为活动 5 增加了 `reverse()`），一个同时服务于幻灯片 19–20 的 DFS 的模板，修正了错误的幻灯片 30 BFS，`hasPathTo` / `pathTo` / `dist` 查询，以及强连通性检测。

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

输出（使用 `g++ -std=c++17 -Wall -fsanitize=address,undefined` 编译）：

```text
DFS path 0 to 1: 0 -> 2 -> 4 -> 1
BFS path 0 to 1: 0 -> 4 -> 1
distTo[1] = 2
Activity 4 reachable from 0: 0(d=0) 2(d=1) 4(d=1) 5(d=2) 6(d=3) 7(d=2)
cycle strongly connected: true
Activity 4 digraph strongly connected: false
```

## 14. 课堂活动（含解答）

### 14.1 活动 0：图表示的效率（Lecture 16 幻灯片 36）

对于每种操作，最坏情况的时间复杂度是多少？（n 个顶点，m 条边，没有重边，没有自环；幻灯片展示了 13 顶点图及其邻接表，以及 4 顶点 A–D 图及其矩阵。）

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

陷阱：在矩阵中遍历一个顶点的邻居，即使该顶点只有 2 个邻居，代价也是 V——因为整行都要被扫描。addVertex、removeVertex 和 removeEdge 见 [§1](#1-图表示的效率)。

</details>

### 14.2 活动 1：从顶点 0 开始的无向 DFS（幻灯片 17）

从顶点 0 开始，对以下图运行 DFS（假设 `adj` 按数值递增顺序返回相邻顶点）。幻灯片的表格从 marked[0] = T、其余为 F、edgeTo 全为 – 开始。

```viz graph-search
{"edges": "0-2, 0-4, 0-5, 1-4, 1-5, 2-3, 2-4, 4-5", "layout": "0:3,0 3:5,0.3 4:1.5,1 2:4,2.3 1:0,3.2 5:2.4,3.3", "figure": true}
```

**(a)** 哪些顶点与顶点 0 连通？

**(b)** 根据 DFS 的结果，找出从顶点 0 到顶点 1 的路径。

<details>
<summary>解答</summary>

邻接表：0: 2 4 5 · 1: 4 5 · 2: 0 3 4 · 3: 2 · 4: 0 1 2 5 · 5: 0 1 4。

dfs(0) → 2（edgeTo[2] = 0）→ 3（edgeTo[3] = 2），3 是死胡同，回到 2 → 4（edgeTo[4] = 2）→ 1（edgeTo[1] = 4）→ 5（edgeTo[5] = 1）；其余顶点均已标记。

| v | 0 | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|---|
| marked[] | T | T | T | T | T | T |
| edgeTo[] | – | 4 | 0 | 2 | 2 | 1 |

**(a)** 全部：0, 1, 2, 3, 4, 5。

**(b)** 从 1 沿 edgeTo 回溯：1 ← 4 ← 2 ← 0，因此路径为 **0 → 2 → 4 → 1**（3 条边，尽管 0-4-1 只有 2 条边——DFS 不保证找到最短路径）。

```viz graph-search
{"title": "活动 1 核对", "edges": "0-4, 0-2, 0-5, 4-2, 4-1, 4-5, 1-5, 2-3", "layout": "0:3,0 3:5,0.3 4:1.5,1 2:4,2.3 1:0,3.2 5:2.4,3.3", "path": 1}
```

</details>

### 14.3 活动 2：由邻接表给出的有向图 DFS（幻灯片 18）

给定以下邻接表，画出所得的有向图，并从顶点 0 开始对其运行 DFS。

| v | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
|---|---|---|---|---|---|---|---|---|
| adj[v] | 3 | 6 | 4 | 1 → 5 | 2 → 7 | 6 → 7 | 2 → 7 | （空） |

<details>
<summary>解答</summary>

边：0→3, 1→6, 2→4, 3→1, 3→5, 4→2, 4→7, 5→6, 5→7, 6→2, 6→7（共 11 条边；2 ⇄ 4 是双向的一对，且 7 没有出边）。

从 0 出发，按链表顺序：0 → 3 → 1 → 6 → 2 → 4（它的第一个邻居 2 已标记）→ 7（7 没有边，返回）；回到 6，其 7 已标记；回到 3 → 5（其 6 和 7 已标记）。**访问顺序：0, 3, 1, 6, 2, 4, 7, 5**——从 0 出发可以到达每个顶点。

| v | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
|---|---|---|---|---|---|---|---|---|
| edgeTo[] | – | 3 | 6 | 0 | 2 | 3 | 1 | 4 |

```viz graph-search
{"title": "活动 2 核对", "lists": "0: 3; 1: 6; 2: 4; 3: 1 5; 4: 2 7; 5: 6 7; 6: 2 7; 7:", "layout": "0:0,0 3:1,0 1:2,0 6:3,0 5:1,1.4 2:3,1.4 4:2,2.4 7:4,2.4"}
```

</details>

### 14.4 活动 3：从顶点 0 开始的 BFS 搜索（幻灯片 28）

在活动 1 的图上从顶点 0 开始运行 BFS（假设 `adj` 方法按数值递增顺序返回相邻顶点）。幻灯片的表格包含 queue、edgeTo[]、distTo[]（distTo[0] = 0）和 marked。

```viz graph-search
{"edges": "0-2, 0-4, 0-5, 1-4, 1-5, 2-3, 2-4, 4-5", "layout": "0:3,0 3:5,0.3 4:1.5,1 2:4,2.3 1:0,3.2 5:2.4,3.3", "figure": true}
```

根据 BFS，找出从顶点 0 到顶点 1 的最短路径（跳数）。

<details>
<summary>解答</summary>

出队 0：将 2、4、5 入队（距离 1）。出队 2：将 3 入队（距离 2）。出队 4：将 1 入队（距离 2）。出队 5、3、1：没有新的顶点。

| v | 0 | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|---|
| edgeTo[] | – | 4 | 0 | 2 | 0 | 0 |
| distTo[] | 0 | 2 | 1 | 2 | 1 | 1 |

最短路径 0 → 1：1 ← 4 ← 0，即 **0 → 4 → 1**，跳数距离为 **2**（DFS 找到的是 0 → 2 → 4 → 1）。

```viz graph-search
{"title": "活动 3 核对", "algo": "bfs", "edges": "0-4, 0-2, 0-5, 4-2, 4-1, 4-5, 1-5, 2-3", "layout": "0:3,0 3:5,0.3 4:1.5,1 2:4,2.3 1:0,3.2 5:2.4,3.3", "path": 1}
```

</details>

### 14.5 活动 4：由邻接表给出的有向图 BFS（幻灯片 29）

给定以下邻接表，画出所得的有向图，并从顶点 0 开始对其运行 BFS。你以什么顺序访问了这些顶点？

| v | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
|---|---|---|---|---|---|---|---|---|
| adj[v] | 2 → 4 | 2 → 5 → 6 | 5 | 5 | 7 | （空） | （空） | 6 |

<details>
<summary>解答</summary>

边：0→2, 0→4, 1→2, 1→5, 1→6, 2→5, 3→5, 4→7, 7→6。

出队 0：将 2、4 入队。出队 2：将 5 入队。出队 4：将 7 入队。出队 5（没有边）。出队 7：将 6 入队。出队 6。

**访问顺序：0, 2, 4, 5, 7, 6。** 顶点 1 和 3 **从未被访问**：没有边指向它们，因此从 0 无法到达。distTo：2、4 → 1；5、7 → 2；6 → 3。

```viz graph-search
{"title": "活动 4 核对", "algo": "bfs", "lists": "0: 2 4; 1: 2 5 6; 2: 5; 3: 5; 4: 7; 5:; 6:; 7: 6", "layout": "0:0,1 2:1,0 4:1,2 1:2,0.2 5:2.4,1 3:3.4,1 7:2,2.4 6:3.4,2.4"}
```

</details>

### 14.6 活动 5：强连通分量（幻灯片 32）

强连通有向图是指：通过沿边行走，可以从任意一个顶点到达任何其他顶点的有向图。基于你目前所学，我们如何判断一个有向图是否强连通？请解释该方法的原理。

<details>
<summary>解答</summary>

任选一个顶点 s。在 G 中从 s 运行 DFS（或 BFS）：每个顶点都必须被标记（s 能到达所有人）。构造反向有向图 Gᴿ，并在其中从 s 运行 DFS：每个顶点必须再次被标记（所有人都能到达 s，因为 Gᴿ 中的路径 s ⇝ v 就是 G 中的路径 v ⇝ s）。若两者都成立，则任意 u 都可以经由 u ⇝ s ⇝ v 到达任意 v，因此 G 强连通；若任一搜索遗漏了某个顶点，则不强连通。代价：两次搜索加上构造 Gᴿ，为 **O(V + E)**。（对每个顶点都运行 DFS 也可行，代价为 O(V(V + E))。）参见 [§12](#12-强连通性) 以及 [§13](#13-完整实现) 中的 `isStronglyConnected`。

</details>

## 15. 速查表与五条必记要点

| | DFS | BFS |
|---|---|---|
| 结构 | 递归（调用栈） | FIFO 队列 |
| 数组 | marked, edgeTo | marked, edgeTo, distTo |
| 访问顺序 | 尽可能深入，然后回溯 | 按与 s 的跳数距离 |
| 由 edgeTo 得到的路径 | *一条*路径 | **最短**（边数最少）路径 |
| 时间（邻接表） | O(V + E) | O(V + E) |
| 检查的项数 | 无向 2E，有向 E | 相同 |
| 搜索之后 | 是否连通？O(1)；路径 O(长度) | 同左，另加 distTo[v] 的 O(1) |

| 有向图术语 | 含义 |
|---|---|
| 出度 / 入度 | 从该顶点出发 / 指向该顶点的边数 |
| w 从 v 可达 | 存在有向路径 v ⇝ w |
| 强连通 (v, w) | 互相可达 |
| 强连通有向图 | 每个顶点都能到达其他每个顶点 |
| 强连通分量 | 极大强连通子图 |
| DAG | 没有有向环 |

**必记的 5 条要点**

1. DFS：标记 v，然后递归访问每个未标记的邻居，并先设置 `edgeTo[w] = v`；它恰好标记与 s 连通的顶点。
2. 路径来自从终点沿 `edgeTo` 反向回溯到 s，然后再反转。
3. BFS 在顶点**入队**时标记它，因此 `distTo` 即跳数距离，其 `edgeTo` 路径边数最少；DFS 的路径可能更长。
4. 两者在邻接表上的时间均为 O(V + E)（无向为 2E 项，有向为 E 项）；同样的代码也适用于有向图，因为 `adj(v)` 只列出出边。
5. 强连通 ⇔ 在 G 中**以及**在反向图中，从 s 出发的 DFS 都能到达所有顶点——O(V + E)。
