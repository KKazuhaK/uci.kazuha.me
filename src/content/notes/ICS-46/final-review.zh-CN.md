---
title: "期末复习"
summary: "期中之后内容的期末复习：真题与样卷有何不同及其预示，已解答的期末样卷（哈希、BFS/DFS、最短路径、判断题、BST 代码、查找代价、选择数据结构），从零讲解的第 18 讲 Dijkstra 与 Bellman-Ford，LLRB、堆、HW 6–8、Quiz 4–5、第 17–18 讲课堂活动、Lab 5–7、代码识别练习，以及带解答的预测模拟期末卷。"
kind: "review"
---

# Information and Computer Science 46 — 期末复习

## 目录

- [1. 范围与形式](#1-范围与形式)
- [2. 树、堆与堆排序](#2-树堆与堆排序)
- [3. 二叉搜索树](#3-二叉搜索树)
- [4. 平衡查找树：2-3 树与 LLRB](#4-平衡查找树2-3-树与-llrb)
- [5. 哈希表](#5-哈希表)
- [6. 图：表示、DFS 与 BFS](#6-图表示dfs-与-bfs)
- [7. 最短路径：Dijkstra 与 Bellman-Ford（第 18 讲）](#7-最短路径dijkstra-与-bellman-ford第-18-讲)
- [8. 实验代码必背（Lab 5–7）](#8-实验代码必背lab-57)
- [9. 速查表](#9-速查表)
- [10. 期中的经验：样卷与真题对比](#10-期中的经验样卷与真题对比)
- [11. 期末样卷逐题解答](#11-期末样卷逐题解答)
- [12. 作业、测验与课堂活动](#12-作业测验与课堂活动)
- [13. 需要练习的变体](#13-需要练习的变体)
- [14. 代码识别练习](#14-代码识别练习)
- [15. 预测期末卷：模拟考试](#15-预测期末卷模拟考试)
- [16. 考前最后检查清单](#16-考前最后检查清单)

> UCI ICS 46：数据结构实现与分析 — Tom Yeh 教授，2026 年秋季。期末考试：**周二 12/8，下午 4:00–6:00，BS3 1200**。
> 基于期末样卷（"ics46_final_practice_problems"）、助教的期末复习课件（12/4）、期中样卷和真题、第 10–18 讲、HW 6–8 以及 Lab 5–7 编写。每个主题都链接到对应的主题笔记以获得完整讲解；本页是建立在其上的考试层。第 18 讲的最短路径目前还没有讲义笔记，因此 [§7](#7-最短路径dijkstra-与-bellman-ford第-18-讲) 会完整讲解。
> 这里每个完整程序都用 `g++ -std=c++17 -Wall -Wextra -fsanitize=address,undefined` 编译并运行过；打印的结果均为真实输出。
> **本页结构**：第一部分（§2–9）按讲课顺序复习每个主题；第二部分（§10–16）做题——期末样卷、作业、测验、课堂活动、变体练习和模拟期末卷。
> 同样的题目也收进了 [ICS 46 期末题库](../../question-bank/final/)，可以逐题练习并记录进度。

---

## 1. 范围与形式

第 17 讲的 "Final Info" 幻灯片说明，期末**重点考查期中之后的内容**，并给出以下这部分课程安排：

| 期末主题 | 讲次 | 主题笔记 |
|---|---|---|
| 树、二叉树、遍历、堆、优先队列、堆排序 | 10–12 | [树](topic-trees.zh-CN.md)、[堆](topic-heaps.zh-CN.md) |
| 二叉搜索树 | 12 | [搜索树 §1–5](topic-search-trees.zh-CN.md) |
| 平衡 BST（2-3 树、左倾红黑树） | 14 | [搜索树 §6–8](topic-search-trees.zh-CN.md) |
| 哈希表 1：拉链法、线性与二次探测 | 14–15 | [哈希 §1–6](topic-hashing.zh-CN.md) |
| 哈希表 2：布谷鸟哈希 | 16 | [哈希 §7](topic-hashing.zh-CN.md) |
| 图 1：表示、DFS、BFS、连通性 | 16–17 | [图](topic-graphs.zh-CN.md) |
| 图 2：最短路径（Dijkstra、Bellman-Ford） | 18 | 下文 [§7](#7-最短路径dijkstra-与-bellman-ford第-18-讲) |

- **树、堆和 BST 都在考试范围内。** 它们在期中之前就讲过，但期中从未考过，因此就评分而言，它们属于"期中之后"的内容。样卷有一道 BST 编程题（Q8），还有两道需要用到堆和 LLRB 的题（Q9、Q10）。
- **排序：只考堆排序。** 有人在 Ed 上问期末是否考排序（练习卷里有，但讨论课的考点幻灯片里没有），Yeh 回答：唯一涉及的排序是**堆排序**，因为堆是在排序单元之后讲的。选择、插入、Shell、归并和快速排序都不考；堆排序见 [§2.3](#23-堆排序)。所以期末实际上从**第 10 讲（树）**开始。
- **"重点"不等于"只考"。** 样卷 Q9 和 Q10 会把有序 ArrayList、栈、队列与新结构进行比较。前半部分结构的大 O 复杂度请随手备好（[§9](#9-速查表)）；[期中复习](midterm-review.zh-CN.md)中有这些内容。
- **备考材料**在 Final Prep 文件夹中：期末样卷、测验解答（Quiz 4）和作业解答（HW 5）。HW 8 和 Lab 7 被称为"期末的良好准备"。之后又发布了带解答的第 17、18 讲课件（课堂活动见 [§12.6](#126-第-17-讲课堂活动)–[§12.7](#127-第-18-讲课堂活动与-hw-8-第-6-题)），Quiz 5 的解答见 [§12.5](#125-quiz-5ver-b112026bst-与-llrb)。助教的复习课（12/4 周五讨论课）讲解了期末样卷 Q1–Q5 和 Q8–Q10；他们的答案已并入下文各节，凡是他们的约定与讲义代码不同之处，先给出助教版本（[§1.1](#11-助教复习课的约定)）。
- **考场信息**（助教复习课）：12/8 周二下午 4–6 点，**BS3 1200**；闭卷、不可带笔记、不可使用电子设备；**带好证件**（UCI 学生证、驾照、州 ID 或电子证件），交卷时会核对。助教列出的范围是第 6–10 周的课堂内容（树、二叉树、遍历、堆、优先队列、BST、红黑树、哈希表、图）**加上 Lab 和作业**。
- **考试形式**（与期中相同）：在纸上手写作答自由作答题，C++ 代码手写，有附加分题，**只有答题框内的内容会被评分**。期末时长 2 小时（期中为 80 分钟），因此预计题量约为期中的一倍半：样卷共 8 题（编号为 1–5 和 8–10）。

### 1.1 助教复习课的约定

助教对期末样卷的解答把题目没有说死的几处选择定了下来。除非题目另有说明，就按这些来，并且无论用哪种都用一句话写明约定：

| 选择 | 助教复习课 | 讲义代码 |
|---|---|---|
| 每个邻接表的顺序 | 按顶点**递增**（0: 1, 5；4: 1, 2, 3, 5） | `addEdge` 插在头部（与文件相反） |
| 拉链法 | 新键**追加到链尾**（1: 11 → 16） | `add` 插在头部 |
| BFS 的 distTo 表 | 初值为 **INF**，赋值时划掉一次（~~INF~~ 1） | 标记 / distTo 只写一次 |
| edgeTo 的写法 | 写成**边**：0→1、4→2 | 父顶点 |
| "高效"的 graph.txt | 先 V，再 E，然后按**源顶点分组**列出边（先 0 的所有边，再 1 的……） | — |
| 墓碑 | 画成 **X** | DELETED 标记 |
| Dijkstra 的代价 | O((E + V) log V)，简写 O(E log V) | 相同 |
| Bellman-Ford 每轮的边顺序 | 第 18 讲发布的解答：每一轮都按**给出的边列表顺序** | 代码：逐个顶点，每个顶点的邻接表按顺序 |

---

## 2. 树、堆与堆排序

> 📗 **第一部分：复习（§2–9）。** 按讲课顺序，每个主题一节：需要掌握的定义、操作、代价和代码，完整内容见各主题笔记的链接。先读这一部分，第二部分以此为基础。

完整内容见：[树](topic-trees.zh-CN.md)、[堆](topic-heaps.zh-CN.md)，堆排序见 [排序 §7](topic-sorting.zh-CN.md)。

### 2.1 二叉树

- 每个节点最多有两个孩子（左、右）。节点的**深度** = 从根到它的边数；树的**高度** = 最长的根到叶路径上的边数：**空树为 −1，单节点为 0**（Lab 5 的约定）；**大小** = 节点个数。
- **满二叉树（full）**：每个节点有 0 个或 2 个孩子。**完全二叉树（complete）**：除最后一层外每层都是满的，最后一层**从左到右**填（堆的形状）。**完美二叉树（perfect）**：每层都满，n = 2^(h+1) − 1。n 个节点的完全二叉树高度为 ⌊lg n⌋。
- **遍历**：前序（节点、左、右）、**中序**（左、节点、右——在 BST 中就是有序顺序）、后序（左、右、节点；删除整棵树时用）、**层序**（用队列，从上到下、从左到右）。每种都访问每个节点一次：O(n)。
- 大多数树代码就是对两棵子树做一次递归：size = 1 + size(left) + size(right)；height = 1 + max(height(left), height(right))；基本情况是空指针。

### 2.2 二叉堆与优先队列

- **优先队列**支持插入和删除最大值（或最小值）。无序数组：插入 O(1)，delMax O(n)；有序数组：O(n) / O(1)；**二叉堆：O(log n) / O(log n)**。
- 二叉堆是一棵满足**堆序**（最大堆中每个父节点 ≥ 其孩子）的**完全**二叉树，存放在从**下标 1** 开始的数组中：i 的孩子在 2i 和 2i + 1，父节点在 i/2。不需要指针。
- **insert** = 放到位置 n + 1，然后**上浮**（比父节点大就交换）。**delMax** = 保存 a[1]，把 a[1] 与 a[n] 交换，缩小堆，然后让 a[1] **下沉**（比**较大**的孩子小就交换）。两者都是 O(log n)；最大值是 a[1]，O(1)。
- **自底向上建堆**：依次下沉 k = n/2, n/2 − 1, …, 1——**O(n)**（大多数节点在底部，只下沉一点点）。逐个插入建堆是 O(n log n)。
- **最小堆**把每个比较反过来；以 distTo 为键的最小优先队列正是 Dijkstra 用的（[§7.3](#73-dijkstra-算法)）。
- 堆**不是**查找结构：找任意一个键是 O(n)（Lab 5 的 `findHeap` 只能剪掉根比目标小的子树）。

### 2.3 堆排序

期末唯一考的排序（[§1](#1-范围与形式)）。在同一个数组上分两个阶段：**（1）建堆**——自底向上建最大堆，O(n)；**（2）下沉排序（sortdown）**——反复把最大值（位置 1）与堆的最后一个位置交换，堆缩小 1，再让新的根下沉，O(n log n)。每次取出的最大值都停放在缩小后的堆末尾之后，所以数组最终是**升序**。堆的位置为 1 … n，存放在 `a[k - 1]` 中（讲义中可以排序任意 `T* a` 的版本）：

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

| | 堆排序 |
|---|---|
| 最坏 / 平均 / 最好 | **O(n log n)**（最好情况也是：有序数组不是堆，sortdown 总要做 n − 1 次下沉） |
| 额外空间 | **O(1)**——原地 |
| 稳定 | **否**（远距离交换） |
| 实际表现 | 比快速排序慢：内层循环更长，**缓存局部性差**（下沉从 k 跳到 2k） |

第一阶段用哪种建堆方法不影响最坏情况：自顶向下是 O(n log n)，自底向上是 O(n)，但 sortdown 无论如何都是 O(n log n)（HW 6 2a，[§12.2](#122-hw-6-第-2-题)）。演示依次运行两个阶段：

```viz binary-heap
{"title": "对 [2, 9, 7, 6, 5, 8] 堆排序：先第一阶段，再第二阶段", "heap": "2, 9, 7, 6, 5, 8", "ops": "heapsort()"}
```

---

## 3. 二叉搜索树

完整内容见：[查找树 §1–5](topic-search-trees.zh-CN.md)。

- **对称序**：左子树的每个键 < 节点 < 右子树的每个键。**中序遍历得到有序序列**（Lab 5 的 `bstSort`）。
- **查找 / 插入**：比较后向左或向右走，直到匹配或遇到空指针；插入就把新节点挂在走到的那个空位置。代价 = 深度：**O(h)**，h 介于 ⌊lg n⌋（平衡）和 **n − 1**（按有序顺序插入 → 一条链）之间。随机插入顺序下平均 O(log n)。
- **最小 / 最大**：沿左 / 右链接走到底。**floor / ceiling、范围查询**利用顺序剪枝：某节点小于 `low`，则它的整棵左子树也小于 `low`（[§11.6](#116-q8-二叉搜索树)）。
- **Hibbard 删除**：没有孩子 → 直接删；一个孩子 → 用孩子替代；两个孩子 → 用**后继**（右子树的最小值）替代，再从右子树中删掉这个最小值。O(h)。
- Lab 5 的插入和查找（忽略重复键）：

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

## 4. 平衡查找树：2-3 树与 LLRB

完整内容见：[搜索树 §6–8](topic-search-trees.zh-CN.md)。期末样卷中**没有** LLRB 的追踪题——真正的期末很可能会有（样卷早于当前讲次，而 Quiz 5 和 Lab 6 都涉及这部分；Quiz 5 的解答见 [§12.5](#125-quiz-5ver-b112026bst-与-llrb)）。要点：

- **2-3 树**：2-节点（1 个键、2 个子节点）和 3-节点（2 个键、3 个子节点）；插入时先形成一个临时的 4-节点并**分裂**它，把中间的键向上推；只有根节点分裂才会使高度增加，因此**每个叶子都在同一深度**：高度介于 log₃ n 与 lg n 之间。
- **LLRB** = 画成 BST 形式的 2-3 树：**红链接**把两个 2-节点粘合成一个 3-节点。规则：**没有节点同时有两条红链接；红链接向左倾斜；从根到空链接的每条路径上黑链接数相同**（完美黑平衡）。
- 插入 = 对一个**红色**节点做 BST 插入，然后在回溯过程中按以下顺序处理：若右子为红而左子不为红，则 **rotateLeft**；若左子和左-左子都为红，则 **rotateRight**；若两个子节点都为红，则 **flipColors**。最后把根着黑色。
- 高度 ≤ 2 lg n（黑高度 ≤ lg n，每个黑节点至多一个红节点）→ **查找、插入最坏 O(log n)**。

三个修复操作（Lab 6 的代码，依据讲义中的逻辑）：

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

## 5. 哈希表

完整内容见：[哈希](topic-hashing.zh-CN.md)。要点如下：

- **负载因子 α = n / m**（键数 / 槽数或链数）。
- **拉链法**：α 可以大于 1（它就是平均链长）；不存在"满"的说法；删除就是普通的链表删除。
- **线性探测**：α 必须保持小于 1；把它维持在约 ½ 附近（当 n/m ≥ ½ 时翻倍，降到 ⅛ 时减半）；会产生**一次聚集**；删除需要**墓碑**；只有遇到*空*槽时查找才会停止。
- **二次探测**（h(k) + i²）% m：能打散一次聚集，但探测序列可能无法遍历所有槽。
- **扩容 = 重新哈希**：每个键的槽位都取决于 m，因此每个键都要用新的 m 重新插入；不能像 ArrayList 那样逐槽复制。
- 在哈希函数均匀且 α 保持恒定时：两种方法的查找和插入平均都是 **O(1)**；最坏情况 **O(n)**（所有元素都在同一条链或同一个聚集中）。
- **哈希函数 → 下标**：`hashCode` 给出一个整数；用 `(hash & 0x7fffffff) % m` 压缩（先清掉符号位再取模；m 取素数分布更均匀）。复合键（字符串、`StringPair`）把各部分组合起来：对每一部分 h = 31·h + hash(part)，这样顺序有影响，且每一部分都起作用。

### 5.1 布谷鸟哈希

样卷早于第 16 讲，而期中真题加入了样卷中没有的内容。布谷鸟哈希是最可能出现的考点。需要掌握的内容（[哈希 §7](topic-hashing.zh-CN.md)）：

- 两张表 T₁、T₂（或者像 Lab 7 那样，用一张表和两个哈希函数）；每个键都存放在 **T₁[h₁(k)] 或 T₂[h₂(k)]** 中，别无其他位置。
- **查找和删除：至多 2 次探测，最坏 O(1)**；没有墓碑。
- **插入**：把 k 放入 T₁[h₁(k)]；若该位置已被占用，就把原来的键踢到它的*另一个*位置，那个键可能又会踢走另一个键，依此类推。在较低的负载因子（约 ½）下均摊 O(1)；出现**环**（某个键被踢出第三次，或踢出次数达到上限）就需要用新的哈希函数或更大的表进行**重新哈希**，代价 O(n)。
- 可能在仍有空槽的情况下插入失败（三个键共享同样的两个位置），这与拉链法（永不失败）和线性探测（仅在表满时失败）不同。

HW 8 第 2 题已经展示过一个环（[哈希 §7.6](topic-hashing.zh-CN.md)）。下面是一个能成功的追踪：两张大小为 5 的表，h₁(k) = k mod 5，h₂(k) = ⌊k / 5⌋ mod 5，依次插入 7、12、22、3、17、32。除 3 以外，每个新键都哈希到 T₁[2]，因此每次插入都会把前一个键踢到 T₂ 中。

| 键 | 7 | 12 | 22 | 3 | 17 | 32 |
|---|---|---|---|---|---|---|
| h₁ / h₂ | 2 / 1 | 2 / 2 | 2 / 4 | 3 / 0 | 2 / 3 | 2 / 1 |

最终结果：T₁[2] = 32，T₁[3] = 3；T₂[1] = 7，T₂[2] = 12，T₂[3] = 17，T₂[4] = 22。逐步查看：

```viz cuckoo-hash
{"title": "布谷鸟哈希：两张大小为 5 的表", "m": 5, "ops": "insert(7); insert(12); insert(22); insert(3); insert(17); insert(32)", "interactive": true}
```

---

## 6. 图：表示、DFS 与 BFS

完整内容见：[图](topic-graphs.zh-CN.md)。要点如下：

- 邻接**表**：O(V + E) 空间，加边 O(1)，遍历 adj(v) 的代价为 degree(v)。邻接**矩阵**：O(V²) 空间，判断"v-w 是否为边"为 O(1)，遍历 adj(v) 为 O(V)。
- **稠密图**：E 接近 V(V − 1)/2。**稀疏图**：E 接近 V。实际中的图大多是稀疏的 → 用邻接表。
- 讲义中的 `Graph::addEdge(v, w)` 把 w 加到 adj[v] 的**头部**，并把 v 加到 adj[w] 的头部，因此每个表都是输入顺序的*反向*。助教复习课（以及 HW 8）则把邻居按**递增**顺序列出；除非另有说明，就用这种。
- **DFS**（递归 = 隐式栈）：找出从 s 可达的每个顶点，以及到每个顶点的*一条*路径（edgeTo），O(V + E)。**BFS**（队列）：结果相同，另外还给出按边数计算的**最短路径**（distTo），O(V + E)。
- 两种算法中，每个顶点只标记一次，其 edgeTo / distTo 只赋值一次。助教的 BFS 表里唯一被划掉的是 distTo 的初值 **INF**（~~INF~~ 1）；与 Dijkstra 不同，一个值一旦设定就不会再变。

讲义中的 DFS 和 BFS（用邻接表时都是 O(V + E)）：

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

## 7. 最短路径：Dijkstra 与 Bellman-Ford（第 18 讲）

本讲（12/3）还没有笔记，而期末样卷在它上面占了 15 分，并占去了 Q4 和 Q5 的大部分。以下内容全部来自第 18 讲的幻灯片，以及它们所依据的 algs4 §4.4 背景知识。

### 7.1 问题与 API

**带权有向图**为每条有向边 v→w 赋予一个权值（距离、时间、成本）。从 s 到 t 的**最短路径**是总权值最小的有向路径。幻灯片中的变体有：单源（从 s 到每个顶点——我们计算的就是这个）、源–汇（一对顶点）、全源对。导航软件用非负权值（时间或距离）回答源–汇查询：它从 s 运行 Dijkstra（或 A\* 改进版），并在 t 被确定后停止。

假设（幻灯片 "Shortest Paths Assumptions"）：

1. **可达性**：并非每个顶点都必须可达（其 distTo 保持为 ∞）。
2. **权值**：只允许非负权值 → 用 Dijkstra；允许负权值 → 用 Bellman-Ford。
3. **唯一性与简单性**：最短路径不一定唯一，但一定是简单路径（不重复经过顶点），因此最短路径至多有 V − 1 条边。

API：

| `DirectedEdge` | |
|---|---|
| `DirectedEdge(int v, int w, double weight)` | 权值为 weight 的边 v → w |
| `int from()` / `int to()` | 尾 v / 头 w |
| `double weight()` | 权值 |

| `SP`（单源最短路径） | |
|---|---|
| `SP(const EdgeWeightedDigraph& G, int s)` | G 中从 s 出发的最短路径 |
| `double distTo(int v)` | 从 s 到 v 的最短路径长度（若不存在则为 ∞） |
| `SinglyLinkedList<DirectedEdge> pathTo(int v)` | 沿该路径的各条边 |
| `bool hasPathTo(int v)` | 从 s 到 v 是否存在路径？ |

`EdgeWeightedDigraph` 就是第 16 讲的 `Graph`，只是邻接表中存放的是 `DirectedEdge`：`addEdge(e)` 只把 e 放到 adj[e.from()] 的头部。

数据结构：**`distTo[v]`** = 目前找到的从 s 到 v 的最短路径长度；**`edgeTo[v]`** = 该路径上的最后一条边。所有 edgeTo 边构成**最短路径树**，pathTo(v) 沿它们回溯到 s。

### 7.2 边松弛

两种算法都建立在同一个操作之上：经过有向边 v→w，能否得到比目前已知的最优路径更短的、到达 w 的路径？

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

松弛只会**降低** distTo[w]（或保持不变）：数值永远不会升高。初始时 distTo[s] = 0，其余所有 distTo = ∞。当再也没有边可以松弛时——即对每条边都有 distTo[w] ≤ distTo[v] + weight(v→w)——distTo 的值就是最短距离（即*最优性条件*）。

### 7.3 Dijkstra 算法

1. distTo[s] = 0，其余均为 ∞；把 s 放入以 distTo 为键的**最小优先队列**。
2. 反复从优先队列中**删除 distTo 最小的顶点 v**；它的距离此时已经确定。**松弛从 v 出发的每条边**：当 distTo[w] 下降时，把 w 插入优先队列；若 w 已在其中，则**减小其键值**。
3. 优先队列为空时停止。

**用什么数据结构存放顶点？**（幻灯片上的问题）：**索引最小优先队列——以顶点当前 distTo 为键的二叉最小堆**，并配有索引数组（顶点 → 堆中位置），这样 `decreaseKey(w, d)` 才能找到 w 并将其上浮。插入、delMin 和 decreaseKey 的代价都是 O(log V)。

**代价**（幻灯片对活动 2 的解答）：每个顶点至多插入和删除一次 → V 次 delMin，O(V log V)；每条边松弛一次，而一次松弛可能使某个键减小 → O(E log V)。总计 **O(E log V + V log V)** = O((E + V) log V)（助教复习课的写法），对连通图记为 **O(E log V)**（E ≥ V − 1）。额外空间：distTo、edgeTo 和优先队列，**O(V)**。

> 📘 **课外补充**：代价取决于优先队列的实现。若用无序数组代替堆，delMin 为 O(V)，decrease-key 为 O(1)：总计 O(V²)——对稠密图（E ≈ V²）更好，因为堆版本为 O(V² log V)。（algs4 §4.4）

**为什么不能用负权值？** Dijkstra 在顶点从优先队列中被删除的那一刻就把它视为已完成：之后不可能出现更短的路径，因为其他任何路径都要经过一个至少同样远的顶点，并且只会增加非负权值。负边打破了这一点：之后找到的路径可能绕回一个已删除的顶点，并且更短。例：0→1 (2)，0→2 (5)，2→1 (−4)，1→3 (3)。Dijkstra 先删除 0，再删除 1（距离 2）并松弛 1→3（距离 5），然后是 2（距离 5）：松弛 2→1 会把 distTo[1] 降到 1，但 1 已经被移出，因此 1→3 不会再被松弛——Dijkstra 报告 distTo[3] = 5，而 0→2→1→3 的代价是 4。

在 [§11.4](#114-q3-最短路径) 的样卷图上运行 Dijkstra；按考试要求，表格会保留每个被覆盖的值并将其划掉。切换开关可以在同一张图上运行 Bellman-Ford：

```viz shortest-path
{"title": "样卷期末有向图上的 Dijkstra（Q3）", "edges": "0->1:1, 0->2:7, 1->5:15, 1->3:9, 1->4:3, 2->4:4, 3->5:5, 3->4:10, 4->5:3", "algo": "dijkstra", "path": 5, "layout": "0:1,1 1:2.5,0 5:5,0 3:3.5,1 2:0,2.5 4:3.5,2.5", "interactive": true}
```

### 7.4 Bellman-Ford 算法

1. distTo[s] = 0，其余均为 ∞。
2. **重复 V − 1 次：松弛每一条边**（每一轮中边的顺序任意——幻灯片的说明；活动 3 的官方解答按给出的边列表顺序，见 [§12.7](#127-第-18-讲课堂活动与-hw-8-第-6-题)）。顺序会改变中间的表，但不改变最终距离。
3. 通常再多运行**一轮**（共 V 轮）：若此时仍有某个 distTo 下降，则说明从 s 可达的某处存在**负环**，最短路径无定义（可以绕着这个环无限地走下去）。

为什么 V − 1 轮就足够（幻灯片 "Bellman-Ford Summary"）：最短路径是简单路径，因此至多有 V − 1 条边，并且**每一轮都会确定沿 s 出发的每条最短路径上多出的一跳**（第 k 轮之后，所有最短路径边数 ≤ k 的顶点都得到了最终的 distTo）。若某一轮没有任何改变，可以**提前停止**。

| | Dijkstra | Bellman-Ford |
|---|---|---|
| 最坏时间 | O(E log V)（二叉堆） | O(E · V) |
| 额外空间 | O(V) | O(V) |
| 环 | 可以处理 | 可以处理 |
| 负权值 | **不行** | **可以**，只要没有任何环的权值和为负；第 V 轮能检测出这样的环 |
| 工作方式 | 贪心：先处理最近的未完成顶点 | 暴力：每轮遍历每一条边 |

把演示切换为 Bellman-Ford（逐个顶点处理，每个顶点的边按输入顺序）。下面的演示把 1→3 设为 −3，并保持图为有向：第 1 轮找到所有结果，第 2 轮没有任何改变，于是停止。

```viz shortest-path
{"title": "带负边的 Bellman-Ford（1→3 = −3）", "edges": "0->1:1, 0->2:7, 1->5:15, 1->3:-3, 1->4:3, 2->4:4, 3->5:5, 3->4:10, 4->5:3", "algo": "bellman-ford", "path": 5, "layout": "0:1,1 1:2.5,0 5:5,0 3:3.5,1 2:0,2.5 4:3.5,2.5"}
```

> ⚠️ **易错点**：在**无向**图中，一条负边 u-v *本身就是*一个负环：u → v → u 的代价为 2·w < 0。此时 Bellman-Ford 永远不会收敛（第 V 轮会指出这一点）；Dijkstra 也无法使用。样卷 Q3(g)–(h) 正是这个陷阱（[§11.4](#114-q3-最短路径)）。

### 7.5 完整实现

这里的 Dijkstra 使用 `std::priority_queue`，采用"惰性"做法：不做 decrease-key，而是把顶点以新键值再次压入，出队时跳过过时的条目。复杂度相同，仍为 O(E log V)（堆中至多有 E 个条目，且 log E ≤ 2 log V）。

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

输出：

```text
0 1 7 10 4 7 
path to 5: 0->1 1->4 4->5
BF: 0 1 7 10 4 7 passes 2
undirected, -3: negative cycle? true
Dijkstra refuses: negative edge
```

---

## 8. 实验代码必背（Lab 5–7）

"实验实现会被考到"这一说法适用于期中，几乎可以肯定也适用于期末。我们自己编写的部分（TODO）比提供的代码更重要。

### 8.1 Lab 5：二叉树、堆与 BST

- `calculateSize` = 1 + size(left) + size(right)；`calculateHeight`：空为 −1，否则为 1 + max(两个子树高度)。
- 堆存放在 `heapArray_` 中，**从 1 开始编号**，`heapArray_[0]` 不使用，子节点为 2i / 2i + 1，父节点为 i/2。
- `swimArray`：`while (index > 1 && a[index] > a[index/2])` 交换并减半。
- `sinkArray`：选取较大的子节点（`child < n && a[child] < a[child+1]`），当 `a[index] >= a[child]` 时停止。
- `deleteMaxArray`：保存 a[1]，与最后一个元素交换，`pop_back`，然后 sink(1)。
- `heapSort`（非破坏性）：复制数组，反复 delMax，然后反转 → 升序。
- `arrayToTreeHelper(i)`：若 i > size 则为空，否则为节点 a[i]，其子节点由 2i 和 2i + 1 构建。
- `findHeap`：当 `item > node->item` 时剪枝（在最大堆中，其下方的所有值都更小）；否则搜索两个子节点——最坏 O(n)，这与 BST 不同。
- BST：`insertBST` 忽略重复键；`findBST` 根据比较结果向左或向右；`bstSortHelper` = 中序遍历。

### 8.2 Lab 6：骑士巡游，BST 与 LLRB

- Warnsdorff 规则：为每个合法走法计算其后续合法走法的数量，并取**最小**者（贪心，不回溯）。
- `ScoredMove::operator<`：先按分数，再按行、再按列比较（打破并列，使键互不相同）。
- 两棵树接收相同的带分数走法；`findMin` = 沿左链接走到底。
- LLRB 代码：[§4](#4-平衡查找树2-3-树与-llrb)（insert、rotateLeft、rotateRight、flipColors，以及每次插入后根着黑色）。
- 为什么 LLRB 的平均高度和最大高度更低：BST 的形状取决于插入顺序（分数往往接近有序 → 路径很长），而 LLRB 的高度无论顺序如何都 ≤ 2 lg n。由于每一步至多 8 个走法，时间上的差别很小——设计题可能会问，最小堆（或对 8 个元素做线性扫描）是否更简单：是的，AI 只需要 findMin。

### 8.3 Lab 7：文本生成器，哈希表

- `FreqList::add`：`++flist_[word]; ++totalFreq_;`（一次查找覆盖两种情况）。`get(p)`：为空 → `""`（先于边界检查），p 不在 [0, 1) 内 → `std::invalid_argument`，否则沿 map 遍历并累加计数，直到 p × total < 运行和。
- `SeparateChaining`：桶为链表的 ArrayList；`insert` 更新已存在的键或在头部添加；`remove` 摘除节点；实验中没有墓碑，也没有扩容。
- `LinearProbing`：槽位状态为 EMPTY / OCCUPIED / DELETED；`find` 只在 EMPTY 处停止；`insert` 在检查键不在后面的同时记住**第一个空闲槽**（EMPTY 或 DELETED），当 `count + 1 > capacity × 0.7`（或没有空闲槽）时重新哈希；`rehash` 将容量翻倍，且只**重新插入**已占用的槽（墓碑随之消失）。
- `CuckooHash`：一张表，两个哈希函数；`find` / `remove` 先检查 `hash1` 再检查 `hash2`；`insert` 把占用者踢到它的另一个下标，最多 `maxKick` 次，然后重新哈希（翻倍）并重试；负载因子保持 ≤ 0.5。
- `operator[]`（三者皆是）：`find`；若不存在，则 `insert(key, Value())` 并返回新值。
- `TextGenerator::enter(a, b, c)`：查找该词对的 FreqList，若不存在则插入一个空的，然后 `add(c)`。`getNextWord(a, b)`：查找该词对，不存在则返回 `""`，否则以 [0, 1) 中均匀分布的 p 调用 `get(p)`。

---

## 9. 速查表

| 结构／算法 | 查找 | 插入 | 删除 | 备注 |
|---|---|---|---|---|
| 有序 ArrayList | log n | n | n | 二分查找；需要移动元素 |
| BST | n（平均 log n） | n（平均 log n） | n | 有序插入 → 退化为链 |
| LLRB | log n | log n | log n | 高度 ≤ 2 lg n |
| 二叉堆 | n（查找任意元素） | log n | log n（最大值） | 最大值 O(1)；构建 O(n) |
| 拉链法 | n（平均 1） | n（平均 1） | n（平均 1） | α 可以 > 1 |
| 线性／二次探测 | n（平均 1） | n（平均 1） | n（平均 1） | α < 1，保持 ≤ ½；墓碑 |
| 布谷鸟哈希 | **1** | n（摊还 1） | **1** | 两个位置；成环 → 重新哈希 |

| 图算法 | 时间 | 空间 | 得到 |
|---|---|---|---|
| DFS | V + E | V | 可达性、一条路径、连通分量 |
| BFS | V + E | V | 边数最少的路径（distTo） |
| Dijkstra（二叉堆） | E log V | V | 带权最短路径，权值 ≥ 0 |
| Bellman-Ford | E · V | V | 负权值；可检测负环 |
| 邻接矩阵／表 | 边的判断 1／degree；adj(v) V／degree | V² / V + E | |

---

## 10. 期中的经验：样卷与真题对比

> 📕 **第二部分：考题练习（§10–16）。** Yeh 的真题与样卷有何不同、期末样卷逐题解答、作业与课堂题、变体练习、认代码练习，以及一套预测的模拟期末卷。

期中样卷有五道题；真题保留了五个主题，但每道题都重新改写了。并排对比如下：

| 期中样卷 | 期中真题 | 变化 |
|---|---|---|
| Q1–Q2：化简大 O 表达式；数出四个循环中 `method()` 的调用次数 | Q1：四段代码样例（选择排序、`merge`、插入排序、`partition`）；**写出函数名**，给出最坏和最好情况，然后是"解释／改进"部分 | 识别代码而不是数循环；每个小问都要求**说明原因**或**如何改进**（双重选择排序、反向一半的 merge、希尔排序、partition 中的 `<=`） |
| Q3：在带 `tail` 指针的循环单链表上实现 `removeLast` | Q2：在带 `head` 指针的**反向**循环单链表（节点带 `prev`）上实现 `removeThird` | 结构相同（特殊情况 → 代码 → 大 O，然后"如果有另一个指针会怎样"），但链接方向和位置变了 |
| Q4：用一个队列实现的栈，任意设计 | Q3：用一个队列实现的栈，其中 **pop 承担主要工作**；画出 push A、push B、pop 之后的队列；最坏情况；说出两种能做到 O(1) **最坏情况**入队／出队的结构 | 设计受到约束，后续小问检验的正是这一约束 |
| Q5：把中间数组状态与五种排序对应起来；有序输入上的比较次数 | Q4：选择排序方法的因素；为什么别人的快速排序比归并排序慢；为什么你的会**更快**；归并排序递归的层数；一次 partition | 机械的追踪变成了**解释**；只保留了一个小规模追踪 |
| — | Q5（12 分，最大的一题）：设计 "IndexedList"，即一个由 SLL 组成的 ArrayList，其 `get` 为 O(log n)，**扩展 Lab 2 的 BalancedList**；画出各层，写出 `get`，说明有多少层 | 一道**基于实验的新设计题**，样卷中完全没有 |

期中之后的题目预计会再次出现以下六种模式：

1. **骨架相同，细节翻转。** 对每道样卷题，都要问："如果指针、方向、起点、探测规则或顺序不同，会怎样？"——并练习那个版本。
2. **约束写在题干里。** "pop 承担大部分工作"、"最坏情况 O(1)"、"不改变排序方法"。把它们划出来；忽略约束的答案即使能运行，也会像错误答案一样失分。
3. **"解释为什么"胜过"计算"。** 现实中关于速度的问题需要的是常数因子层面的原因（缓存局部性、原地操作、内存分配、负载因子），而不是输入顺序方面的原因。
4. **单个函数与整个算法。** `merge` 和 `partition` 每次调用都是 O(n)；归并排序和快速排序是 O(n log n)。在期末中：`relax` 为 O(1)（使用堆更新时为 O(log V)），Dijkstra 为 O(E log V)；`sink` 为 O(log n)，堆排序为 O(n log n)；一次 LLRB 旋转为 O(1)，`put` 为 O(log n)。
5. **实验会变成设计题。** Lab 2 变成了跳表题。期中之后的实验有 Lab 5（堆 + BST，数组 ↔ 树）、Lab 6（骑士巡游，BST 与 LLRB 对比）和 Lab 7（使用三个哈希表的文本生成器）。[§13.7](#157-m7-设计扩展-lab-7) 预测了一种可能的扩展形式。
6. **加分题要求下一步的思路。** 每道加分题都要求对题目所展示的内容做标准的改进。期末的候选题目列在 [§15.8](#158-额外加分题候选) 中。

期中失分主要因为：回答了题目并未要求的设计；留空而不是写出思路；混淆了最好和最坏情况；忘记更新大小（`--count`）；画图时题目写着"画出数据"却漏掉了数据；以及在答题框外的草稿纸上完成计算。每个问题对应一个修正习惯：

- 动笔前，在答题框顶部用一行重述约束条件。
- 对每个最坏／最好情况的答案，都要指出导致它的输入（"已经排好序"、"所有键哈希到同一个槽"、"按递增顺序插入的键"）。
- 每个改变结构的方法都以同一份检查清单收尾：链接、大小、`delete`、返回值。
- 在框内作图，每个节点和每条箭头都要标出值。
- 绝不留空：写出思路加上目标复杂度可以拿到部分分。

---

## 11. 期末样卷逐题解答

按样卷题序。每道题的背景知识见第一部分；助教复习课的约定见 [§1.1](#11-助教复习课的约定)。

### 11.1 Q1. 哈希表

**(a)** 把 11、13、3、4、9、16、12、15 依次插入 m = 13 的表中，哈希函数 h(k) = k mod 13，线性探测为 (h(k) + i) mod 13。

| 键 | 11 | 13 | 3 | 4 | 9 | 16 | 12 | 15 |
|---|---|---|---|---|---|---|---|---|
| h(k) | 11 | 0 | 3 | 4 | 9 | 3 | 12 | 2 |
| 探测位置 | 11 | 0 | 3 | 4 | 9 | 3, 4, **5** | 12 | 2 |

| 槽 | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 键 | 13 | | 15 | 3 | 4 | 16 | | | | 9 | | 11 | 12 |

只有 16 发生冲突（3 和 4 已被占用）。下面的演示依次执行 (a)，然后 (f)–(g)：删除 3，查找 16（演示获得焦点时可用 ← / → 键）：

```viz hash-table
{"title": "期末样卷 Q1 (a)、(f)、(g)：线性探测，m = 13", "m": 13, "mode": "linear", "ops": "put(11); put(13); put(3); put(4); put(9); put(16); put(12); put(15); remove(3); get(16)", "interactive": true}
```

**(b)** α = 8 / 13 ≈ **0.62**。

**(c)** 已占用槽位的比例。在线性探测中，它决定了代价：查找命中的平均探测次数 ≈ ½(1 + 1/(1 − α))，未命中／插入的平均探测次数 ≈ ½(1 + 1/(1 − α)²)。当 α ≈ 0.62 时，一次未命中的查找已需约 3.9 次探测；随着 α → 1，聚集会合并，代价急剧上升。α 必须小于 1，因为每个键都需要自己的槽。

**(d)** 当 α 超过约 ½ 时（将 m 翻倍；这里 8/13 已经超过了），以及当表中充满墓碑时（重新哈希以清除它们）。当 α 降到约 ⅛ 时减半，以节省内存。

**(e)** 不能。键的槽位是 h(k) mod m，因此在新的 m 下，大多数键都属于别的位置（15 mod 13 = 2，但 15 mod 26 = 15）。逐槽复制之后，用新 m 查找会错过它们。扩容需要**重新哈希**：分配新数组并重新插入每个键，一次性代价 O(n)；因为 m 翻倍，每次插入的摊还代价为 O(1)。

**(f)** 删除 3 会清空槽 3。查找 16 从 h(16) = 3 开始，遇到一个**空**槽就停止，返回"未找到"，尽管 16 实际位于槽 5。清空一个槽会破坏所有经过它的探测序列。

**(g)** **用墓碑做惰性删除**：把槽 3 标记为"已删除"而不是空。查找时跳过墓碑（继续探测），插入时可以复用墓碑。（另一种修复方法来自 algs4：清空槽位后，把该聚集中其余的每个键重新插入。）

**(h)** **一次聚集**：在线性探测中，冲突的键会落在聚集的末尾，因此大聚集增长得更快（大聚集本身就是一个大目标）。二次探测会从初始槽位跳开 1、4、9……，因此发生冲突的键不会都堆在一段连续的区域上。

**(i)** 拉链法，m = 5，h(k) = k mod 5。助教复习课把每个键**追加**到链尾：

| 链 | 0 | 1 | 2 | 3 | 4 |
|---|---|---|---|---|---|
| 键（按插入顺序） | 15 | 11 → 16 | 12 | 13 → 3 | 4 → 9 |

（若按讲义的 `add` 插在头部，每条链都反过来：16 → 11、3 → 13、9 → 4。只要写明采用哪种，两种都对。）

**(j)** α = 8 / 5 = **1.6**：平均每条链上有 1.6 个键，因此一次未命中的查找平均要查看约 1.6 个节点。拉链法中 α 大于 1 是正常的；它表明何时应当扩大数组（保持在一个较小的常数附近）。

**(k)** （题目写的是"(h) 中的键"，实际指的是 (i)。）没有问题：3 从链 3 中被摘下，16 仍像之前一样在链 1 中找到。拉链法不需要墓碑——从一条链中删除不会影响其他链上的查找，而同一条链中的链表始终保持连通。

**(l)** 哈希函数均匀且 α 保持恒定时：两种方法的查找和插入平均都是 **O(1)**（拉链法中期望为 1 + α 个节点；探测法在 α ≤ ½ 时探测次数为常数）。两者的最坏情况都是 O(n)。

**(m)** 一次聚集（见上文），高负载因子会让它更严重。修复方法：通过扩容保持 α ≤ ½；使用二次探测或双重哈希；使用更好的哈希函数。

### 11.2 Q1 草稿页提示

样卷的草稿页上有助教的三条提示：*用二次探测尝试插入；用线性探测和拉链法分别尝试删除；删除 15，插入 5，查找 5*。这些就是他们预期的变体。

**二次探测**，同样的键，m = 13：除 16 以外，其余都与之前一样落位：h = 3 已被占用，3 + 1 = 4 也被占用，3 + 4 = **7**。

| 槽 | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 键 | 13 | | 15 | 3 | 4 | | | 16 | | 9 | | 11 | 12 |

**删除 15，插入 5，查找 5。**

- *线性探测*：槽 2 变成墓碑 †。5 哈希到 5，而槽 5 中是 16，因此放到 6。查找 5：检查槽 5、6 → 找到。
- *二次探测*：槽 2 变成 †。5 哈希到 5（此处为空）→ 放入槽 5。查找 5 → 立即找到。
- *拉链法*（m = 5）：15 从链 0 中摘下，因此链 0 为空；5 mod 5 = 0 → 链 0 = [5]。查找 5 遍历链 0 → 找到。

这条提示所指向的道理是：对于探测法，*删除的东西会留下痕迹*（墓碑），后续查找必须跨过它，而后续插入可以复用它；而拉链法不会留下任何痕迹。

### 11.3 Q2. 图、BFS 与 DFS

graph.txt（每行一条无向边）：3-1, 4-2, 1-4, 0-5, 3-4, 4-5, 1-0。

**(a)** 助教复习课把每个顶点的邻居按递增顺序列出：

| v | adj[v] |
|---|---|
| 0 | 1, 5 |
| 1 | 0, 3, 4 |
| 2 | 4 |
| 3 | 1, 4 |
| 4 | 1, 2, 3, 5 |
| 5 | 0, 4 |

每条边都出现两次（7 条边共 14 项）。若用讲义的 `addEdge` 头插法构建，每个表与文件顺序相反：1: 0, 4, 3；3: 4, 1；4: 5, 3, 1, 2；5: 4, 0。请说明你用的是哪一种。

**(b)** 稠密：边数接近最大值 V(V − 1)/2（量级为 V²）。稀疏：边数接近 V（每个顶点只有少量邻居）。

**(c)** 稠密图用邻接矩阵（反正要用 V² 空间，而且判断一条边为 O(1)）；稀疏图用邻接表（V + E 空间，只遍历真实的邻居）。

**(d)** **稀疏**（道路地图、网页、社交网络：与 V 相比，每个顶点的邻居都很少）。

**(e)** 从 0 出发做 BFS（递增邻接表）：出队 0 → 设定 1、5（距离 1，边来自 0）；出队 1 → 0 已标记，设定 3、4（距离 2，边 1→3、1→4）；出队 5 → 没有新顶点；出队 3 → 没有新顶点；出队 4 → 设定 2（距离 3，边 4→2）；出队 2 → 没有新顶点。在助教的表里，每个 distTo 都从 INF 开始，被划掉一次：

| V | edgeTo | distTo |
|---|---|---|
| 0 | – | 0 |
| 1 | 0→1 | ~~INF~~ 1 |
| 2 | 4→2 | ~~INF~~ 3 |
| 3 | 1→3 | ~~INF~~ 2 |
| 4 | 1→4 | ~~INF~~ 2 |
| 5 | 0→5 | ~~INF~~ 1 |

**(f)** 从 0 出发做 DFS（递增邻接表）：dfs(0) → 1 → dfs(1)：0 已标记，→ 3 → dfs(3)：1 已标记，→ 4 → dfs(4)：1，→ 2 → dfs(2)：4 已标记，返回；3 已标记，→ 5 → dfs(5)：0、4 已标记，返回；全部返回。访问顺序 0, 1, 3, 4, 2, 5。

| V | 已标记 | edgeTo |
|---|---|---|
| 0 | T | – |
| 1 | T | 0→1 |
| 2 | T | 4→2 |
| 3 | T | 1→3 |
| 4 | T | 3→4 |
| 5 | T | 4→5 |

若改用讲义的头插法邻接表，DFS 的顺序为 0 → 1 → 4 → 5，回到 4 → 3，再到 2：edgeTo 为 1 = 0→1，4 = 1→4，5 = 4→5，3 = 4→3，2 = 4→2。此处 BFS 得到的表无论哪种顺序都相同。在演示中可以切换 DFS 与 BFS：

```viz graph-search
{"title": "期末样卷 Q2：graph.txt，邻接表按递增顺序", "edges": "3-1, 4-2, 1-4, 0-5, 3-4, 4-5, 1-0", "adj": "sorted", "layout": "3:0,0 4:2,0 5:4,0 1:0,1 2:2,1 0:1,2", "interactive": true}
```

**(g)** BFS 使用**队列**。 **(h)** DFS 使用**栈**（递归的调用栈，或显式的栈）。

**(i)** **可以**（助教的答案）——队列可以用栈实现，准确地说是用**两个**栈。只用*一个*栈不行：栈是后进先出的，因此下一个取出的顶点是最新加入的，而不是最早加入的，BFS 就不再按距离顺序访问（它会表现得像 DFS）。用两个栈就可以——这就是经典的"用两个栈实现队列"（入队时压入 `in`；出队时，若 `out` 为空，就把 `in` 中的所有元素移到 `out`，然后弹出 `out`）：每个顶点至多被移动两次，因此入队与出队为**摊还 O(1)**，BFS 仍为 O(V + E)。

### 11.4 Q3. 最短路径

有向图：0→1 (1)，0→2 (7)，1→3 (9)，1→4 (3)，1→5 (15)，2→4 (4)，3→4 (10)，3→5 (5)，4→5 (3)。

**(a) 写出一个能高效生成这一邻接表的 graph.txt。** 助教的答案：先 V，再 E，然后每条边一行 `source destination weight`，**按源顶点分组**、按邻接表顺序排列：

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

为什么说"高效"：开头给出 V 和 E，程序可以一次性分配顶点数组（无需扩容），并知道要读多少行；边按邻接表顺序给出，解析器只需把每条边加入 adj[source] 一次——每行 O(1)，总计 O(V + E)，无需查找或重新排序。（如果 `addEdge` 像讲义代码那样插在头部，每个顶点的表会与文件顺序相反。）

**(b) 从 0 出发的 Dijkstra。** 删除顺序：0 (0)，1 (1)，4 (4)，2 (7)，5 (7)，3 (10)。

| 顶点 | distTo[] | edgeTo[] |
|---|---|---|
| 0 | 0 | – |
| 1 | 1 | 0→1 |
| 2 | 7 | 0→2 |
| 3 | 10 | 1→3 |
| 4 | 4 | 1→4 |
| 5 | ~~16~~ 7 | ~~1→5~~ 4→5 |

删除 1 时松弛了 1→5（16）、1→3（10）、1→4（4）；删除 4 时把 4→5 松弛为 7。之后的松弛（2→4：11，3→5：15，3→4：20）都没有改进任何值。（2 和 5 并列为 7，谁先出队都可以。）

**(c)** 0 → 1 → 4 → 5，距离为 **7**（从 5 沿 edgeTo 回溯：4→5，1→4，0→1）。

**(d)** **不是。** 强连通意味着每个顶点都能到达其他所有顶点。没有边指向 0，因此没有任何顶点能到达 0；而 5 没有出边，因此它无法到达任何顶点。

**(e) 能否用哈希表存放邻接表？** 可以：用**顶点作为键**、**该顶点的边表作为值**的哈希表（例如 `unordered_map<int, list<DirectedEdge>>`）。当顶点不是 0 … V − 1（如名称、稀疏编号、动态添加的顶点）时它很有用；此时 adj(v) 是平均 O(1) 的查找，而不再是 O(1) 的数组下标访问。它必须把每个键映射到*它自己的*表：若使用拉链法、链中直接存放边，就会把发生冲突的顶点的邻居混在一起。若顶点编号为 0 … V − 1，普通数组更简单也更快。

**(f)** 用一个**哈希表**（符号表）把交叉路口名称映射为整数编号（平均 O(1) 查找），再用一个数组把编号映回名称（algs4 的"符号图"）。平衡 BST（LLRB）也可以，代价为 O(log V)，并且能保持名称有序。

**(g)** 把 1→3 改为 −3，并让每条边都变为无向：即同样的 9 条连接去掉箭头后的图（0-1 1，0-2 7，1-3 −3，1-4 3，1-5 15，2-4 4，3-4 10，3-5 5，4-5 3）。

**(h) 无向图上的 Bellman-Ford。** 权值为 −3 的无向边就是一个**负环**：1 → 3 → 1 的代价为 −6。每一轮都会继续降低距离（第 1 轮时，经由 1→3→1，distTo[1] 就从 1 降到了 −5），第 6 轮（V = 6）仍在改变数值，因此 Bellman-Ford 报告存在负环：**不存在最短路径**。请写出几轮来展示数值的下降，然后给出这一结论。（助教复习课先把每条无向边 u-v 换成 u→v 和 v→u，再"照样跑一遍 Bellman-Ford 来确认"。）

每个顶点的边按另一端递增的顺序松弛，各轮结果如下：

| v | 初值 | 第 1 轮 | 第 2 轮 | 第 3 轮 | 第 4 轮 | 第 5 轮 |
|---|---|---|---|---|---|---|
| 0 | 0 | 0 | −4 | −10 | −16 | −22 |
| 1 | ∞ | −5 | −11 | −17 | −23 | −29 |
| 2 | ∞ | 7 | 2 | −4 | −10 | −16 |
| 3 | ∞ | −2 | −8 | −14 | −20 | −26 |
| 4 | ∞ | 4 | −2 | −8 | −14 | −20 |
| 5 | ∞ | 3 | −3 | −9 | −15 | −21 |

连源点也会下降（从第 2 轮起经由 1→0）：在负环上没有什么是安全的。第 1 轮与助教的表完全一致。他们后面几列不同（顶点 0 一直是 0；顶点 2 依次为 7, 5, 3, 1, −1），而这些数值不可能来自任何一种固定的边顺序：第 1 轮之后，distTo[2] 只能经由 4→2 下降，需要 distTo[4] + 4，而他们第 2 轮的 distTo[4] 从未低于 2。每一列在第 V − 1 = 5 轮之后仍在下降，所以结论——存在负环、没有最短路径——不受影响。

```viz shortest-path
{"title": "样卷 Q3 (g)–(h)：无向图，1-3 = −3", "edges": "0-1:1, 0-2:7, 1-3:-3, 1-4:3, 1-5:15, 2-4:4, 3-4:10, 3-5:5, 4-5:3", "algo": "bellman-ford", "detail": "pass", "layout": "0:1,1 1:2.5,0 5:5,0 3:3.5,1 2:0,2.5 4:3.5,2.5"}
```

> 💡 **关键洞见**：如果题目只指 −3 的改动（有向图），Bellman-Ford 一轮即可结束，得到 distTo = 0, 1, 7, −2, 4, 3（5 经由 3→5 得到）——即 [§7.4](#74-bellman-ford-算法) 中的第二个演示。若题意不清楚，两种都写上：这能说明你注意到了这个陷阱。

### 11.5 Q4–Q5. 判断题与简答题

**Q4. 判断对错**（如有说明，权值为正）。

| | 陈述 | 答案 | 理由 |
|---|---|---|---|
| a | Bellman-Ford 中松弛 v → w 可能使 distTo[w] 保持不变、减小，或增大 | **错** | 松弛只在新距离更小时才赋值：永远不会增大 |
| b | 同一个 s 出发的不同最短路径算法得到相同的 distTo[] | **对** | 最短*距离*是唯一的 |
| c | ……得到相同的 edgeTo[] | **错** | 两条不同的路径可能并列；算法可能选择不同的路径 |
| d | ……在所有边权互不相同时得到相同的 edgeTo[] | **错** | 不同的边仍可能给出相等的路径和（1 + 4 = 2 + 3） |
| e | Dijkstra 无法处理含负权值的图 | **对** | 它可能过早地确定某个顶点（[§7.3](#73-dijkstra-算法)） |

**Q5. 简答题**（以 V 和 E 表示）。

| | 问题 | 答案 |
|---|---|---|
| a | Bellman-Ford 中对所有边的遍历轮数；最坏时间 | **V − 1** 轮（若加上负环检查则为 V 轮）；**O(E·V)** |
| b | 从 s 出发做完 DFS 后你知道什么；最坏时间 | 从 s 可以**到达**哪些顶点（已标记），以及到每个顶点的**一条路径**（edgeTo；在无向图中即 s 所在的连通分量）；**O(V + E)** |
| c | 一个星形图：A 与其他每个顶点相连，没有其他边。用矩阵／用表时的空间 | 矩阵 **O(V²)**；表 **O(V)**：V − 1 条边，2(V − 1) 个表项 + V 个表头 |
| d | 判断 "u → v 是否为边"：矩阵 vs 表 | 矩阵**更快**：O(1)，而表为 O(degree(u))，最多 O(V) |
| e | 判断 "u 是否有任何出边"：矩阵 vs 表 | 矩阵**更慢**：要扫描第 u 行，O(V)；而表只需检查 adj[u] 是否为空，O(1) |

### 11.6 Q8. 二叉搜索树

> 编写一个递归静态方法 `countSumInRange`，接收 BST 的根节点，返回落在 [low, high] 区间内的节点之和。对于树 39 (21 (14 (–, 18)), 77 (60, 84))，low = 14，high = 30 时返回 53。高效的解法可获满分。

"高效"意味着**利用 BST 的顺序进行剪枝**：若节点小于 `low`，则它的整个左子树也都小于 `low`——只向右走；若大于 `high`，则只向左走。这样代价为 O(h + k)（h 为高度，k 为区间内的键数），而不是 O(n)。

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

在样卷的树上：39 > 30 → 向左；21 在区间内 → 21 + 左 + 右；14 在区间内 → 14 +（18 在区间内 → 18）；21 的右子树为空。21 + 14 + 18 = **53**。若区间为 [50, 80]，则返回 60 + 77 = 137。

### 11.7 Q9. 排序/查找的代价

> 一个电话簿，有大量查找，以及添加和删除：有序 ArrayList 与 BST（以及 LLRB），存放 `ComparableAssociation<String, Integer>`。以 n 表示的最坏情况大 O。

| | 有序 ArrayList | BST | LLRB |
|---|---|---|---|
| 查找 | **O(log n)**——二分查找 | **O(n)**——退化（链状）的树 | **O(log n)**——高度 ≤ 2 lg n |
| 添加并保持有序 | **O(n)**——用 O(log n) 找到位置，但移动元素为 O(n) | **O(n)**——沿路径走到底，再用 O(1) 挂接 | **O(log n)**——下降加上每层 O(1) 的修复 |

（哈希表可以让查找与添加平均为 O(1)，但会失去有序性——这正是题目选择有序结构的原因。）

### 11.8 Q10. 选择数据结构

选项：(0) 栈，(1) 队列，(2) 二叉树，(3) BST，(4) 二叉堆，(5) 哈希表。

| | 情境 | 选择 | 原因 |
|---|---|---|---|
| a | 学校通讯录：按姓名排序打印每位学生，并能查找某位学生 | **3，BST** | 中序遍历可在 O(n) 内按序打印；平衡时查找为 O(log n)（LLRB）。哈希表查找更快，但若不排序就无法按序打印 |
| b | 按用户名查询某用户是免费还是付费 | **5，哈希表** | 按键精确查找，平均 O(1)；不需要排序 |
| c | 打印机优先打印页数最少的文档 | **4，二叉堆** | 以页数为键的最小优先队列：插入和 delMin 均为 O(log n) |
| d | 双人游戏的 AI，每回合两步，跟踪每个局面可以走的步法 | **2，二叉树** | 博弈树：每个局面有两个子节点（两步棋），层与层之间交替对手 |
| e | 文本编辑器：可撤销任意多次命令 | **0，栈** | 最后执行的命令最先撤销（LIFO） |

类似的题目，很可能作为替换题出现："按到达顺序处理请求" → 队列；"查找某个单词是否出现过" → 哈希表；"总是删除最早的截止时间" → 最小堆；"找出位于两个值之间的所有键" → BST（区间查找）；"两个交叉路口之间的最短路线" → 图 + Dijkstra（最小堆）；"经过最少跳数" → 图 + BFS（队列）。

---

## 12. 作业、测验与课堂活动

### 12.1 HW 6 第 1 题

**(a) 给定指向由 `Node` 构成的结构根节点的指针，如何判断它是否为二叉树？** 遍历它（前序或层序），并维护一个已访问节点地址的集合；若有任何节点被访问两次，就说明存在环或共享的子节点，因此它不是树。每个 `Node` 至多有两个子指针，所以"二叉"由类型保证。时间 O(n)，集合的空间 O(n)（即上面的 `isTree`）。

**(b) 如何判断一棵二叉树是否为满二叉树？** 每个节点都有 0 或 2 个子节点：递归地拒绝恰好有一个子节点的节点（`isFull`）。O(n)。

**(c) 如何验证最大堆的序？它足以保证是最大堆吗？** 检查每个节点都 ≥ 其子节点（`isMaxHeapOrdered`），O(n)。**并不充分**：堆还必须是**完全**二叉树（除最后一层外每层都已填满，且最后一层从左到右填充），否则它无法以子节点位于 2i 和 2i + 1 的方式存放在数组中。样卷中的树既不满足堆序，也不是完全树；一条沿左侧下降的路径 9 → 8 → 7 满足堆序，但不完全。

### 12.2 HW 6 第 2 题

**(a) 堆的构建方式会影响堆排序的最坏情况吗？** 不会。自底向上构建为 O(n)，自顶向下为 O(n log n)，但排序阶段要做 n 次 delMax，每次 O(log n)——即 O(n log n)——无论哪种方式都由它主导。最坏情况仍为 **O(n log n)**；自底向上只节省常数因子。

**(b) 插入 O(log n)，求中位数 O(1)，删除中位数 O(log n)。** 使用两个堆：

- 一个**最大堆 `lo`** 存放较小的一半，一个**最小堆 `hi`** 存放较大的一半；
- 不变式：`lo` 中的每个键 ≤ `hi` 中的每个键，且 |lo| = |hi| 或 |lo| = |hi| + 1。
- **insert(x)**：若 x ≤ lo.top()，则压入 lo，否则压入 hi；若某个堆变得过大，就把它的堆顶移到另一个堆。只需常数次堆操作：O(log n)。
- **median()**：n 为奇数时为 lo.top()；n 为偶数时为 (lo.top() + hi.top()) / 2。O(1)。
- **removeMedian()**：n 为奇数时弹出 lo；n 为偶数时，中位数是平均值而非某个存储的键，因此需要声明一个假设——例如删除较小的中间值 lo.top()——然后重新平衡。O(log n)。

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

输出：

```text
4 5
```

**(c) 使用 delete-2max 的堆排序。** (i) 两个最大值分别是**根**（a[1]）和**根的两个子节点中较大的那个**（a[2] 或 a[3]）——第二大的值必须是最大值的子节点，因为其他每个键在根之下都有一个更大的祖先。(ii) 把它们与**最后两个**堆元素 a[n] 和 a[n − 1] 交换（它们被放到末尾，这正是堆排序存放已排序部分的地方），并把 n 减 2。(iii) 重新堆化：**先下沉子节点的位置，再下沉根**——下沉假设下方的两棵子树已经是堆，因此下层被破坏的位置必须先修复。每次下沉为 O(log n)。边界情况：当第二大值位于 n 或 n − 1 处（n ≤ 3）时，直接对最后几个元素排序即可。示例：对 90 80 70 50 60 30 20 10 40，删除 90 和 80，得到 40 10 70 50 60 30 20 → 下沉位置 2（10 ↔ 60）→ 下沉根（40 ↔ 70）→ **70 60 40 50 10 30 20**。

### 12.3 HW 7

**1. 向 LLRB 中依次插入递增和递减的键，高度有何不同？为什么？** 递增插入会使树保持**完美平衡**：高度恰好为 ⌊lg n⌋（1 … 15 的高度为 3，在 2ᵏ − 1 个键时是一棵完美树）。递减插入则得到一棵**更高**的树（1 … 14 递增时高度为 3；递减时为 5；1 … 30 时为 4 对 7）。两者的黑高度相同——两者都是合法的 2-3 树——但 BST 的高度还计入了红链接。递增时，每个新键都落在最右侧，立即左旋，而翻转颜色会均匀地把中间的键向上推。递减时，每个新键都落在**左脊**的底部，3-节点（左倾红链接）沿着同一条路径堆积，因此这条路径上的红链接最多。高度仍然 ≤ 2 lg n。

**2a. 颜色翻转在 2-3 树中从逻辑上意味着什么？** 它**分裂一个临时的 4-节点**：一个带有两个红色子节点的节点就是 4-节点（三个键粘合在一起）。(i) 两条红链接变黑：左、右两个键成为独立的 2-节点。(ii) 指向中间键的链接变红：中间键向上移动并并入其父节点——正是 2-3 树分裂中"把中间键向上推"的操作。

**2b. 旋转如何保持对称序？** 旋转只是把一棵子树重新挂到两个节点之间，而这两个节点之间的顺序在旋转前已经成立，旋转后仍然保持。以 rotateLeft(h) 为例，x = h→right：x 左子树中的键位于 h 与 x 之间；旋转后它们成为 h 的右子树——仍在 h 的右侧、x 的左侧。中序序列不变。例：h = 20，x = 40，x→left = 30（来自默认的 `rb-rotation` 演示）：旋转前中序为 10 20 30 40 50；rotateLeft 之后，40 成为根，20 为其左子节点，30 为 20 的右子节点：中序仍为 10 20 30 40 50。

**3. 红黑树能否改为右倾？** 可以——镜像形式（右倾红黑树）同样有效：它仍是 2-3 树的一一编码。所需的三种操作也做镜像：当左链接为红而右链接不为红时 rotateRight，当右链接和右-右链接都为红时 rotateLeft，flipColors 保持不变。定义从"红链接向左倾斜"变为"红链接向右倾斜"；查找、黑平衡规则以及 O(log n) 的界都不变。

### 12.4 Quiz 4：遍历、堆与堆排序

Quiz 4 Ver A（2026 年冬季），取自 Final Prep 文件夹，附官方解答。其第一题关于快速排序，已不在期末考试范围内（[§1](#1-范围与形式)）；其余三题仍在范围内。

**Q2. 堆排序。(a)** 对于从 1 开始编号的数组堆，写出节点 i 的父节点、左子节点和右子节点的下标公式。**(b)** 对于 n 个元素，优化的（自底向上的）堆构建从哪个下标开始下沉？**(c)** 其最坏情况时间复杂度是多少？**(d)** 如果堆排序使用**最小**堆，数组从左到右最终呈什么顺序？

<details>
<summary>解答</summary>

**(a)** 父节点 = i / 2（整数除法），左子节点 = 2i，右子节点 = 2i + 1。**(b)** n / 2，即最后一个有子节点的节点。**(c)** O(n)。**(d)** **从大到小**：sortdown 把根（此时是最小值）交换到收缩中的堆的末尾，因此最小的键集中在右侧。

</details>

**Q3. 树。** 前序：50, 36, 17, 2, 0, 3, 28, 30, 1。中序：2, 17, 0, 36, 3, 50, 30, 28, 1。重建并画出这棵二叉树。前序遍历和中序遍历的顺序分别是什么？

<details>
<summary>解答</summary>

前序遍历是**根、左、右**：其第一个键是根。中序遍历是**左、根、右**：根把序列分成左子树和右子树。

- 根 **50**。50 的中序左部：2, 17, 0, 36, 3；右部：30, 28, 1。
- 左部，前序 36, 17, 2, 0, 3：根 **36**；中序 2, 17, 0 | 36 | 3 → 左子树以 **17** 为根（子节点 **2**、**0**），右子节点 **3**。
- 右部，前序 28, 30, 1：根 **28**；中序 30 | 28 | 1 → 子节点 **30**、**1**。

```text
          50
        /    \
      36      28
     /  \    /  \
   17    3  30   1
  /  \
 2    0
```

（它不是 BST，0 位于 17 的右侧，因此中序序列并不有序；该方法并不要求它有序。）

</details>

**Q4. 堆。** 从数组 50, 36, 17, 2, 0, 3, 28, 30, 1 出发，画出用优化构建方法得到的最大堆。然后调用 delete max：画出初始交换，再画出最终的堆。

<details>
<summary>解答</summary>

n = 9，下沉 k = 4, 3, 2, 1。k = 4：2 与子节点 30、1 比较 → 与 30 交换。k = 3：17 与 3、28 比较 → 与 28 交换。k = 2：36 ≥ 30、0 → 不动。k = 1：50 ≥ 36、28 → 不动。

堆：**50 36 28 30 0 3 17 2 1**。

delMax：交换 a[1] ↔ a[9] → 1 36 28 30 0 3 17 2 | 50（官方解答接受画或不画索引 9 处的 50）。n = 8，将 1 下沉：先与 36 交换，再与 30 交换，最后与 2 交换 → **36 30 28 2 0 3 17 1**。

```viz binary-heap
{"title": "Quiz 4 Q4: bottom-up construction, then delMax", "heap": "50, 36, 17, 2, 0, 3, 28, 30, 1", "ops": "heapify(); delMax()"}
```

</details>

### 12.5 Quiz 5（Ver B，11/20/26）：BST 与 LLRB

Quiz 5（平均分 78%）是唯一一次考查期中后搜索树内容的测验，因此其题型很可能是期末 LLRB 题的原型。未公布官方解答；下面每个答案都经过运行 LLRB 代码检验。

**Q1. (a)** 用数字 {2, 23, 8, 33, 21, 19, 41} 为这棵二叉树的节点编号，使其成为合法的 BST。**(b)** 然后为每条边标注 R 或 B（红或黑），使其成为合法的左倾红黑树。

```viz binary-tree
{"title": "The tree to label", "tree": "*, *, *, *, *, -, *, -, -, *", "figure": true}
```

<details>
<summary>解答</summary>

**(a)** 中序遍历按有序访问节点，因此按中序依次填入 2, 8, 19, 21, 23, 33, 41：根 **23**；左子节点 **8**，其子节点为 **2** 和 **21**，而 **19** 是 21 的左子节点；右子节点 **41**，其左子节点为 **33**。

**(b)** 右链接必须为黑：23–41 和 8–21。然后每条从根到空指针的路径都需要相同数量的黑链接。41 的空右侧有 1 条（23–41），因此 41–33 必须为 **R**；21 的空右侧包含 23–8 和 8–21，因此 23–8 必须为 **R**；随后 8–2 必须为 **B**，21–19 为 **R**。

| 边 | 23–8 | 23–41 | 8–2 | 8–21 | 21–19 | 41–33 |
|---|---|---|---|---|---|---|
| 颜色 | **R** | B | B | B | **R** | **R** |

没有任何节点同时连接两条红链接，并且每条通向空链接的路径上都恰好有一条黑链接。

```viz llrb
{"title": "Quiz 5 Q1: the answer, checked", "tree": "23, *8, 41, 2, 21, *33, -, -, -, *19", "ops": "check()"}
```

</details>

**Q2.** 一棵以 A–Z 为键的左倾红黑 BST（红线 = 红链接，虚线 = 颜色未给出）：

```viz llrb
{"title": "Quiz 5 Q2: red links in red, dashed = color not shown", "tree": "O, *F, ?, B, L, ?S, Z, A, D, *J, M, ?Q, ?T, *Y, -, -, -, *C, -, I, K, -, -, *P, -, -, -, -, -, -, -, -, -, -, -, -, -, -, -, *H", "figure": true}
```

**(a)** 圈出所有可能出现在标记为 "?" 的节点（O 的右子节点）中的键（一个或多个）。**(b)** P、Q、S、Z、T、Y 中，哪些**必须**为红色（即它与父节点之间的链接为红）？**(c)** 对原树分别插入 **E**、**N**、**G**（始终从原始 LLRB 出发），各需要多少次 rotateLeft、rotateRight 和 flipColors 操作？**(d)** 当我们向 LLRB 中初始插入一个值时，它等价于 2-3 树中的什么操作？**(e)** 颜色翻转等价于 2-3 树中的什么操作？

<details>
<summary>解答</summary>

**(a)** **U, V, W, X。** "?" 位于 O 的右子树中，因此它大于 O；其左子树包含 P、Q、S、T，所以它大于 T；其右子树包含 Y 和 Z，所以它小于 Y。

**(b)** **P, S, Y。** 统计每条通向空指针的路径上的黑链接。O 的左侧处处为 2（O–F 为红）。在右侧，O–? 是右链接，因此为黑（1）。?–Z 是右链接，为黑（2），因此 Z–Y 必须为红（Z 的空右侧已经有 2）。S–T 是右链接，为黑；T 的空指针需要总共 2，因此 ?–S 必须为 **红**；然后 S–Q 必须为黑（Q 的空右侧：O–?、S–Q = 2），且 Q–P 为红。Q、Z 和 T 为黑。

**(c)** 取 ? = U（U–X 中任一个给出相同的计数）：

| | E | N | G |
|---|---|---|---|
| flipColors() | 1 | 0 | 3 |
| rotateLeft() | 1 | 1 | 1 |
| rotateRight() | 0 | 0 | 3 |

- **E** 作为红色节点插入 D 的右侧。D 现在有两个红子节点 → **翻转**（D 的链接变红）。在 B 处，红链接现在向右倾斜 → **rotateLeft(B)**：D 上移，并接收 B 的黑链接。完成。
- **N** 作为红色节点插入 M 的右侧 → **rotateLeft(M)**。完成。
- **G** 插入 H 的左侧，因此 I 连续有两条左侧红链接（H、G）→ **rotateRight(I)**，**flip(H)**。现在 H 的链接在 J 之下为红，而 J 的链接在 L 之下为红 → **rotateRight(L)**，**flip(J)**。J 的链接现在位于 F 的右侧为红 → **rotateLeft(F)**。然后 O 连续有两条左侧红链接（J、F）→ **rotateRight(O)**，**flip(J)**，根被染成黑色：树长高一层（黑高 2 → 3）。

**(d)** 将键加入 2-3 树中**已有的叶节点**：新节点为红，因此它被粘合进其父节点，使一个 2-节点变成 3-节点，或使一个 3-节点变成临时的 4-节点。（底层从不会新建一个 2-3 节点。）

**(e)** **分裂临时的 4-节点**：左、右键各自成为独立的 2-节点（它们的链接变为黑），中间键上移进入父节点（它的链接变为红）。

```viz llrb
{"title": "Quiz 5 Q2 (c): insert G into the original tree (? = U)", "tree": "O, *F, U, B, L, *S, Z, A, D, *J, M, Q, T, *Y, -, -, -, *C, -, I, K, -, -, *P, -, -, -, -, -, -, -, -, -, -, -, -, -, -, -, *H", "ops": "check(); put(G)"}
```

将 `put(G)` 改为 `put(E)` 或 `put(N)`（使用 ✎ 按钮）即可查看另外两种情况。

</details>

**Q3. (a)** 完成 `findBST`，它在 BST 中查找保存 `item` 的节点：

```cpp
BinaryTree::Node* BinaryTree::findBST(Node* x, int item) const {
    if (!x) ______;
    if (item == x->item) ______;
    if (item < x->item) ______;
    ______;
}
```

**(b)** 一个有 9 个节点的 BST 能否满足最大堆的序？如果能，需要什么条件？如果不能，为什么？

<details>
<summary>解答</summary>

**(a)** Lab 5 的 `findBST`：

```cpp
BinaryTree::Node* BinaryTree::findBST(Node* x, int item) const {
    if (!x) return nullptr;
    if (item == x->item) return x;
    if (item < x->item) return findBST(x->left, item);
    return findBST(x->right, item);
}
```

**(b)** **能，但仅当没有任何节点拥有右子节点。** 右子节点必须大于其父节点（BST 的序），又必须小于其父节点（堆的序），这是不可能的，因此每个节点都只能有左子节点：树是一条向左下降的路径，键值递减——例如 9, 8, 7, …, 1。高度为 8，因此查找为 O(n)。（如果"堆"还指堆的形状，即完全二叉树，那么不能：一棵有 9 个节点的完全树一定有右子节点。）

</details>

### 12.6 第 17 讲课堂活动

发布的解答幻灯片与 [第 17 讲 §14](lec-17.zh-CN.md#14-课堂活动含解答) 中的每个答案一致（邻接表均按递增顺序排列）。需要记住的结果如下：

| 活动 | 官方答案 |
|---|---|
| 1. 从 0 出发的 DFS，无向图（边 0-2, 0-4, 0-5, 1-4, 1-5, 2-3, 2-4, 4-5） | 每个顶点都与 0 连通；edgeTo：1 ← 4，2 ← 0，3 ← 2，4 ← 2，5 ← 1；路径 0 → 2 → 4 → 1 |
| 2. 从 0 出发、在有向图上的 DFS：0: 3 · 1: 6 · 2: 4 · 3: 1 5 · 4: 2 7 · 5: 6 7 · 6: 2 7 | edgeTo：1 ← 3，2 ← 6，3 ← 0，4 ← 2，5 ← 3，6 ← 1，7 ← 4 |
| 3. 从 0 出发、在活动 1 的图上的 BFS | 标记顺序为 0, 2, 4, 5, 3, 1；edgeTo：1 ← 4，2 ← 0，3 ← 2，4 ← 0，5 ← 0；distTo 1 = 2，2 = 1，3 = 2，4 = 1，5 = 1；最短路径 0 → 4 → 1 |
| 4. 从 0 出发、在有向图上的 BFS：0: 2 4 · 1: 2 5 6 · 2: 5 · 3: 5 · 4: 7 · 7: 6 | 访问顺序 0, 2, 4, 5, 7, 6；1 和 3 保持未标记；distTo 2 = 1，4 = 1，5 = 2，7 = 2，6 = 3 |
| 5. 有向图是否强连通？ | 从任意 s 出发的 DFS/BFS 必须到达每个顶点（s 可达所有点）；反转所有边并再次从 s 搜索，也必须到达所有点（所有点都能到达 s）；O(V + E) |

幻灯片中的表格将 edgeTo 写成父顶点（1 ← 4 即"4"）；助教复习材料写的是边（4→1）。两者信息相同。

### 12.7 第 18 讲课堂活动与 HW 8 第 6 题

**活动 1：从顶点 0 运行 Dijkstra 算法**，填写 distTo[] 和 edgeTo[]。

```viz shortest-path
{"edges": "0->1:8, 0->3:5, 0->2:2, 1->5:13, 3->1:2, 3->5:6, 2->3:2, 2->4:5, 3->4:1, 3->6:3, 4->6:1, 5->7:3, 5->6:2, 6->7:6", "layout": "0:0,1.2 1:1.5,0 3:2.5,1.2 2:1.5,2.4 5:3.6,0 4:3.6,2.4 7:5,0.6 6:5,1.8", "figure": true}
```

<details>
<summary>解答</summary>

删除顺序（按距离）：0（0）、2（2）、3（4）、4（5）、1（6）、6（6）、5（10）、7（12）。官方表格，其中被运行覆盖的旧值划去：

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

捷径经由 2 和 3：0 → 2 → 3（4）优于 0 → 3（5），随后 3 又改进了 1、4 和 6。1 和 6 同为 6（两者谁先被删除都可以）。1→5（19）、5→7（13）和 5→6（12）都没有带来改进。

```viz shortest-path
{"title": "Lecture 18 Activity 1: Dijkstra from 0", "edges": "0->1:8, 0->3:5, 0->2:2, 1->5:13, 3->1:2, 3->5:6, 2->3:2, 2->4:5, 3->4:1, 3->6:3, 4->6:1, 5->7:3, 5->6:2, 6->7:6", "algo": "dijkstra", "path": 7, "layout": "0:0,1.2 1:1.5,0 3:2.5,1.2 2:1.5,2.4 5:3.6,0 4:3.6,2.4 7:5,0.6 6:5,1.8"}
```

</details>

**活动 2：Dijkstra 的时间复杂度是多少？为什么 Dijkstra 不能处理负边？**

<details>
<summary>解答</summary>

使用二叉堆实现优先队列时为 O(E log V)（一般情况下为 O(E log V + V log V)；共有 V 次 delMin，以及至多 E 次 decrease-key，每次为 O(log V)）；额外空间 O(V)。它不能处理负边，因为它在顶点离开优先队列时就确定了该顶点；之后发现的负边仍可能缩短该顶点的路径（示例见 [§7.3](#73-dijkstra-算法)）。

</details>

**活动 3：从顶点 1 运行 Bellman-Ford 算法。** 边按给定顺序列出（格式为 `from to weight`）：1 2 10 · 3 2 1 · 3 4 1 · 4 5 3 · 5 6 −1 · 7 6 −1 · 8 7 1 · 1 8 8 · 7 2 −4 · 2 6 2 · 6 3 −2 · 9 5 −10 · 9 4 7。

```viz shortest-path
{"edges": "0->1:10, 2->1:1, 2->3:1, 3->4:3, 4->5:-1, 6->5:-1, 7->6:1, 0->7:8, 6->1:-4, 1->5:2, 5->2:-2, 8->4:-10, 8->3:7", "names": "1 2 3 4 5 6 7 8 9", "layout": "0:1,0 1:2.6,0 2:3.6,1 3:3.6,2.2 4:2.6,3.2 5:1,3.2 6:0,2.2 7:0,1 8:4.6,3.4", "figure": true}
```

<details>
<summary>解答</summary>

官方解答按边**列出的顺序**松弛边，每一轮都如此。下表为每轮之后的结果（括号内为该轮设定该值所用的边）：

| v | 第 1 轮 | 第 2 轮 | 第 3 轮 | 第 4 轮 |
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

第 4 轮没有任何改变，因此**提前停止**（V = 9 时本应允许 8 轮，再加上第 9 次检查）。

- 顺序在一轮之内很重要。第 1 轮中，8→7 出现在 1→8 *之前*，因此在松弛 8→7 时 7 仍为 ∞，要到第 2 轮才被设定。但 2→6 以及随后的 6→3 出现在 1→2 之后，因此 6 和 3 在同一轮（第 1 轮）中被设定。
- 这里允许负边：不存在负环。环 2 → 6 → 3 → 2 的代价为 2 − 2 + 1 = 1。
- 9 没有入边，因此它保持为 ∞，它的 −10 永远不会产生影响。

从 1 出发的最短路径为：2 = 5（1 → 8 → 7 → 2），3 = 5，4 = 6，5 = 9，6 = 7，7 = 9，8 = 8。

演示使用相同的边顺序（`order: "input"`），每一步对应一轮：

```viz shortest-path
{"title": "Lecture 18 Activity 3: Bellman-Ford from 1", "edges": "0->1:10, 2->1:1, 2->3:1, 3->4:3, 4->5:-1, 6->5:-1, 7->6:1, 0->7:8, 6->1:-4, 1->5:2, 5->2:-2, 8->4:-10, 8->3:7", "names": "1 2 3 4 5 6 7 8 9", "algo": "bellman-ford", "order": "input", "detail": "pass", "layout": "0:1,0 1:2.6,0 2:3.6,1 3:3.6,2.2 4:2.6,3.2 5:1,3.2 6:0,2.2 7:0,1 8:4.6,3.4"}
```

</details>

**Bellman-Ford 小结：再多运行一轮（共 V 轮）能说明什么？**

<details>
<summary>解答</summary>

说明从 s 可达的地方是否存在负环。经过 V − 1 轮之后，每条简单最短路径都已确定；若第 V 轮仍能降低某个 distTo，则存在一条边数至少为 V 的更短路径，而这只有负环才可能造成。若第 V 轮没有任何改变，则这些距离就是最终值。

</details>

**HW 8 第 6 题：从顶点 A 出发，在这个带权有向图上运行 Dijkstra 算法。**

```viz shortest-path
{"edges": "0->1:2, 0->2:7, 0->4:12, 1->3:2, 2->1:3, 2->3:1, 2->4:2, 3->5:2, 4->0:4, 4->6:7, 5->6:2, 6->3:1", "names": "A B C D E F G", "layout": "0:0,1 1:1,0 2:1.6,1.2 3:3,1.2 4:1.6,2.3 5:3,2.3 6:2.3,3.2", "figure": true}
```

<details>
<summary>解答</summary>

删除顺序（距离）：A 0，B 2，D 4，F 6，C 7，G 8，E 9。

| v | distTo | edgeTo |
|---|---|---|
| A | 0 | – |
| B | 2 | A→B |
| C | 7 | A→C |
| D | 4 | B→D |
| E | ~~12~~ 9 | ~~A→E~~ C→E |
| F | 6 | D→F |
| G | 8 | F→G |

只有 E 被覆盖过：A→E 先设为 12，然后 C（在 7 时被删除）把 C→E 松弛为 9。C→B（10）和 C→D（8）没有改进 B（2）或 D（4）；G→D（9）没有改进 D；E→A 和 E→G 出现得太晚，已无影响。

```viz shortest-path
{"title": "HW 8 第 6 题：从 A 出发的 Dijkstra", "edges": "0->1:2, 0->2:7, 0->4:12, 1->3:2, 2->1:3, 2->3:1, 2->4:2, 3->5:2, 4->0:4, 4->6:7, 5->6:2, 6->3:1", "names": "A B C D E F G", "algo": "dijkstra", "layout": "0:0,1 1:1,0 2:1.6,1.2 3:3,1.2 4:1.6,2.3 5:3,2.3 6:2.3,3.2"}
```

</details>

---

## 13. 需要练习的变体

### 13.1 哈希

- 不同的键、m 或探测规则；会在仍有空槽时**失败**的二次探测（m = 13 时只能到达 7 个偏移量：0、1、3、4、9、10、12）。
- 删除 → 插入 → 查找的序列，使插入**复用墓碑**，并使查找必须**跨过**墓碑（[§15.1](#151-m1-哈希)）。
- "哪种哈希表总能在不扩容的情况下插入？"（HW 8 第 1 题，[哈希 §7.6](topic-hashing.zh-CN.md)）：拉链法可以；线性探测只有在仍存在空槽时可以；布谷鸟哈希不行。
- 相对于 1 的负载因子：拉链法可以 > 1；探测法和布谷鸟哈希 < 1。
- Lab 7 代码：为带墓碑的线性探测编写 `find` / `remove`，或为布谷鸟哈希编写 `insert`（[§8.3](#83-lab-7文本生成器哈希表)）。

### 13.2 图

- **有向图**：`addEdge(v, w)` 只加入 adj[v]；可达性是单向的。HW 8 第 4–5 题的解答见 [第 17 讲 §12.1](lec-17.zh-CN.md)。
- **强连通性**：有向图强连通，当且仅当从任一顶点 s 出发的 DFS 能到达每个顶点，**并且**在*反向*图中从 s 出发的 DFS 也能到达每个顶点。若某顶点没有入边（或没有出边），即可立即判定为"否"。
- **无向图的连通分量**：从每个未标记的顶点出发运行 DFS；每次运行得到一个分量，O(V + E)。
- **边数**（HW 8 第 3 题）：无向图、无平行边：最多 V(V − 1)/2；无孤立点：最少 ⌈V/2⌉。有向图：最多 V(V − 1)；无孤立点：同样最少 ⌈V/2⌉（无论方向如何，一条边都连接两个顶点）。
- **pathTo(t)**：从 t 沿 edgeTo 回溯到 s，再反转。若来自 BFS，它就是按边数计算的最短路径；若来自 DFS，则只是*一条*路径。

### 13.3 树代码（已编译）

同样的剪枝模式可以解答大多数"递归 BST 方法"类题目；形状与顺序的检查则参照 HW 6 的题目。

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

输出：

```text
3 true false false false true 3
```

> ⚠️ **易错点**：只在每个节点上检查 `left->item < item < right->item` **并不能**判断 BST：在 39 (21 (–, 45), …) 中，45 与 21 相比是对的，但它位于 39 的左子树里。应当像 `isBST` 那样，向下传递允许的取值区间。

### 13.4 LLRB

- 插入一个序列，并在**每次插入后**画出 LLRB，标明每次旋转和翻转（[§15.4](#154-m4-llrb)）。
- "以下哪些树是合法的 LLRB？"——检查三条规则（不能有两条连续的红链接，不能有右倾的红链接，黑链接数相等），再加上 BST 的序。
- 把 LLRB 转换为对应的 2-3 树（拉平红链接），再转换回来。
- Lab 6：为什么在骑士巡游的测试结果中，LLRB 的平均高度和最大高度都比 BST 低（[§8.2](#82-lab-6骑士巡游bst-与-llrb)）。

---

## 14. 代码识别练习

真期中的第一题给出了代码，要求**写出函数名，给出最坏和最好情况，然后解释或改进它**。期末版本会使用期中之后的代码。对下面的每个代码段：写出函数名、它的代价以及后续问题。

**代码段 1**

```cpp
while (k > 1 && pq[k/2] < pq[k]) {
    std::swap(pq[k/2], pq[k]);
    k = k/2;
}
```

<details>
<summary>解答</summary>

**swim**（堆插入的后半部分）。最坏 O(log n)（新的最大值一路上浮到根），最好 O(1)（已经 ≤ 其父节点）。后续问题：在*最小*堆中，比较变为 `pq[k/2] > pq[k]`；插入 = 追加到位置 n + 1，然后上浮。

</details>

**代码段 2**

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
<summary>解答</summary>

**sink**（delMax、堆化、堆排序）。最坏 O(log n)，最好 O(1)。后续问题：去掉 `j < n &&` 会在 k 只有左子节点时越过堆的范围读取数据；选择*较小*的子节点会破坏堆序（较大的子节点会落到较小的父节点之下）。

</details>

**代码段 3**

```cpp
Node* x = h->right;
h->right = x->left;
x->left = h;
x->red = h->red;
h->red = true;
return x;
```

<details>
<summary>解答</summary>

**rotateLeft**（LLRB）。O(1)——固定数量的指针修改。后续问题：在红链接向右倾斜时使用；它保持对称序和黑平衡；`x->red = h->red` 保留了从 h 的父节点指向它的那条链接的颜色。

</details>

**代码段 4**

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
<summary>解答</summary>

带墓碑的线性探测哈希表中的 **find**（Lab 7）。当 α ≤ ½ 时平均 O(1)；最坏 O(n)（一个大聚集）。后续问题：它只在 EMPTY 处停止，并跨过 DELETED 槽——若在墓碑处停止就会丢失键；改为尝试 `(home + i * i) % capacity_` 而不是下一个槽，就得到二次探测。

</details>

**代码段 5**

```cpp
double nd = distTo[v] + e.weight();
if (distTo[w] > nd) {
    distTo[w] = nd;
    edgeTo[w] = e;
}
```

<details>
<summary>解答</summary>

**边松弛**（Dijkstra 与 Bellman-Ford）。本身为 O(1)（若同时在 Dijkstra 的优先队列中减小键值，则为 O(log V)）。后续问题：distTo 只会减小；整个算法的代价：Dijkstra 为 O(E log V)，Bellman-Ford 为 O(EV)。

</details>

**代码段 6**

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
<summary>解答</summary>

**BFS**。使用邻接表时为 O(V + E)（每个顶点入队一次，每个表扫描一次）；使用矩阵时为 O(V²)。后续问题：若把队列换成栈，就失去了最短路径的性质；若边带权，则需要改用 Dijkstra，其"队列"是以距离为键的最小优先队列。

</details>

**代码段 7**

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
<summary>解答</summary>

使用一张表和两个哈希函数的**布谷鸟插入**（Lab 7）。在低负载因子下均摊 O(1)；最坏 O(n)（经过 `maxKick_` 次踢出后重新哈希——即环的防护）。后续问题：被踢出的键移动到它的*另一个*位置；查找和删除只检查两个槽，最坏 O(1)。

</details>

---

## 15. 预测期末卷：模拟考试

[§10](#10-期中的经验样卷与真题对比) 中的比较对每道题给出了以下推测：

| 样卷期末题目 | 真期末最可能的变化 |
|---|---|
| Q1 哈希，线性探测与拉链法 | 不同的键和 m；**二次探测**（助教的提示）；通过**墓碑**完成删除 → 插入 → 查找；**布谷鸟**追踪（样卷中没有）；负载因子 > 1 与 < 1 的比较；何时重新哈希 |
| Q2 来自 graph.txt 的无向图 BFS/DFS | **有向图**，邻接表在头部构建；另一个起点；是否强连通？；用两个栈实现队列 |
| Q3 Dijkstra + Bellman-Ford | 另一张图或字母（HW 8）；用一条具体的负边说明**为什么 Dijkstra 会失败**；第 V 轮说明了什么；优先队列的选择与代价 |
| Q4–Q5 判断题与简答题 | 相同的知识点，换一种说法；矩阵与表的代价比较 |
| Q8 BST 递归方法 | 另一种区间／剪枝方法，或一道 LLRB 题（插入追踪、旋转、是否合法？）——样卷中没有 |
| Q9–Q10 代价与选择数据结构 | 同样的表格，但加入哈希表与 LLRB |
| （新增） | 一道**扩展实验的设计题**（Lab 7 或 Lab 5），以及"说出这段代码"（[§14](#14-代码识别练习)） |

下面的模拟题依照该表格设计。请先在纸上独立完成每一题。

### 15.1 M1. 哈希

将 22、9、35、14、48、3、61、27 插入 m = 13 的表中，哈希函数 h(k) = k mod 13，**(a)** 使用线性探测，**(b)** 使用二次探测 (h(k) + i²) mod 13。**(c)** 在每张表中删除 35，再插入 74，然后查找 61：列出所探测的槽。**(d)** 这些表说明了关于聚集的什么？

<details>
<summary>解答</summary>

初始槽：22 → 9，9 → 9，35 → 9，14 → 1，48 → 9，3 → 3，61 → 9，27 → 1。有五个键共享初始槽 9。

**(a) 线性探测**：22 → 9；9 → 10；35 → 11；14 → 1；48 → 9, 10, 11, **12**；3 → 3；61 → 9, 10, 11, 12, **0**（绕回）；27 → 1, **2**。

| 槽 | 0 | 1 | 2 | 3 | 4–8 | 9 | 10 | 11 | 12 |
|---|---|---|---|---|---|---|---|---|---|
| 键 | 61 | 14 | 27 | 3 | | 22 | 9 | 35 | 48 |

**(b) 二次探测**：35 → 9, 10, (9 + 4) % 13 = **0**；48 → 9, 10, 0, (9 + 9) % 13 = **5**；61 → 9, 10, 0, 5, (9 + 16) % 13 = **12**；其余同前。

| 槽 | 0 | 1 | 2 | 3 | 4 | 5 | 6–8 | 9 | 10 | 11 | 12 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 键 | 35 | 14 | 27 | 3 | | 48 | | 22 | 9 | | 61 |

**(c)** 线性探测：槽 11 中的 35 变为 †。插入 74（74 mod 13 = 9）：9, 10, 11 † → **复用槽 11**。查找 61：9, 10, 11（74）, 12, **0 找到**——共 5 次探测。二次探测：槽 0 中的 35 变为 †；74 → 9, 10, 0 † → **复用槽 0**；查找 61：9, 10, 0, 5, **12 找到**。

（复用第一个墓碑的插入，仍应确认该键不在更靠后的位置：这里的 74 是新键。）

**(d)** 线性探测形成了一个由 8 个连续槽组成的聚集（9 … 3，绕回），因此任何哈希进入其中的键都要为整段付出代价：一次聚集。二次探测把相同的键分散到了槽 9、10、0、5、12 上——但初始槽相同的键仍遵循同一序列（二次聚集），因此 61 在两种方法下都需要 5 次探测。

```viz hash-table
{"title": "M1 (a)、(c)：线性探测，m = 13", "m": 13, "mode": "linear", "ops": "put(22); put(9); put(35); put(14); put(48); put(3); put(61); put(27); remove(35); put(74); get(61)"}
```

</details>

### 15.2 M2. 有向图搜索

graph.txt（V = 6，E = 8，每行一条有向边）：0 1, 0 2, 1 3, 2 3, 3 4, 4 1, 4 5, 5 2。**(a)** 用头插法 `addEdge` 构建的邻接表。**(b)** 从 0 出发的 DFS：标记与 edgeTo。**(c)** 从 0 出发的 BFS：edgeTo 与 distTo。**(d)** 这个有向图是否强连通？它的强连通分量是什么？

```viz graph-search
{"edges": "0->1, 0->2, 1->3, 2->3, 3->4, 4->1, 4->5, 5->2", "directed": true, "layout": "0:0,1 1:1,0 2:1,2 3:2,1 4:3,0 5:3,2", "figure": true}
```

<details>
<summary>解答</summary>

**(a)** adj[0] = 2, 1；adj[1] = 3；adj[2] = 3；adj[3] = 4；adj[4] = 5, 1；adj[5] = 2。

**(b)** dfs(0) → 2 → 3 → 4 → 5（5 唯一的邻居 2 已被标记；返回）→ 回到 4：1 → dfs(1)：3 已标记；全部返回。0 的下一个邻居 1 已被标记。

| v | 0 | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|---|
| marked | T | T | T | T | T | T |
| edgeTo | – | 4 | 0 | 2 | 3 | 4 |

**(c)** 出队 0 → 2、1（距离 1）；出队 2 → 3（2）；出队 1 → 3 已标记；出队 3 → 4（3）；出队 4 → 5（4），1 已标记；出队 5 → 2 已标记。

| v | 0 | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|---|
| edgeTo | – | 0 | 0 | 2 | 3 | 4 |
| distTo | 0 | 1 | 1 | 2 | 3 | 4 |

**(d)** **否**：没有边指向 0，因此从任何其他顶点出发的 DFS 都不会到达 0。强连通分量：**{0}** 和 **{1, 2, 3, 4, 5}**（1 → 3 → 4 → 1 以及 4 → 5 → 2 → 3 → 4 把它们连在一起）。

```viz graph-search
{"title": "M2：有向图上的 DFS / BFS", "edges": "0->1, 0->2, 1->3, 2->3, 3->4, 4->1, 4->5, 5->2", "directed": true, "adj": "head", "layout": "0:0,1 1:1,0 2:1,2 3:2,1 4:3,0 5:3,2"}
```

</details>

### 15.3 M3. 带负边的最短路径

```viz shortest-path
{"edges": "0->1:2, 0->2:5, 2->1:-4, 1->3:3", "layout": "0:0,1 1:1.5,0 2:1.5,2 3:3,1", "figure": true}
```

边的顺序（Bellman-Ford 用）：0→1 (2)，0→2 (5)，2→1 (−4)，1→3 (3)。**(a)** 按讲义写法从 0 运行 Dijkstra（已删除的顶点永远不会被重新插入）。它对顶点 3 报告什么？**(b)** 运行 Bellman-Ford（按列出的顺序松弛边）。**(c)** 解释两者的差异。

<details>
<summary>解答</summary>

**(a)** 删除 0：distTo[1] = 2，distTo[2] = 5。删除 1（2）：distTo[3] = 5。删除 2（5）：松弛 2→1 得到 1 < 2，因此 distTo[1] 变为 ~~2~~ 1，edgeTo 变为 ~~0→1~~ 2→1——但 1 已经被删除，不会再被处理。删除 3（5）。报告：**distTo[3] = 5（错误）**。

**(b)** 第 1 轮：0→1：2；0→2：5；2→1：1；1→3：4。第 2 轮：无变化 → 停止。distTo = 0, 1, 5, **4**；路径 0 → 2 → 1 → 3。

**(c)** Dijkstra 假设已删除的顶点是最终值；负边 2→1 在 1 被删除之后才把它降低，而这一改进永远没有传到 3。Bellman-Ford 每一轮都松弛每条边，因此变化会继续传播。

```viz shortest-path
{"title": "M3：Dijkstra 出错（切换为 Bellman-Ford 查看）", "edges": "0->1:2, 0->2:5, 2->1:-4, 1->3:3", "algo": "dijkstra", "path": 3, "layout": "0:0,1 1:1.5,0 2:1.5,2 3:3,1"}
```

</details>

### 15.4 M4. LLRB

依次将 10、20、30、40、50、25 插入一棵空的 LLRB。每次插入后，画出树（标出红链接），并说明每一次旋转和颜色翻转。然后画出对应的 2-3 树。

<details>
<summary>解答</summary>

- 放入 10：根为 10。
- 放入 20：红色右链接 → **rotateLeft(10)**：根为 20，左子为红色的 10。
- 放入 30：20 的两个子节点都为红 → **flipColors(20)**（根重新着为黑色）：20（10, 30），全部为黑。
- 放入 40：30 的红色右子 → **rotateLeft(30)**：40 带红色左子 30。
- 放入 50：在 40 处，两个子节点都为红 → **flipColors(40)**（40 变为红）；在 20 处，有红色右链接、黑色左链接 → **rotateLeft(20)**：根为 40，左子为红色的 20（子节点 10、30），右子为 50。
- 放入 25：40 → 20 → 30 → 30 的红色左子 25。无需修复。

最终结果（堆式位置，`*` = 红链接）：40, \*20, 50, 10, 30, –, –, –, –, \*25。高度 3，黑高度 2。

2-3 树：根 **[20 40]**，子节点 **[10]**、**[25 30]**、**[50]**。

```viz llrb
{"title": "M4：依次 put 10、20、30、40、50、25", "ops": "put(10); put(20); put(30); put(40); put(50); put(25)"}
```

</details>

### 15.5 M5. 递归 BST 方法

编写一个递归方法 `int countLeaves(Node* t)`，以及一个方法 `int rangeMin(Node* t, int low)`，返回不小于 low 的最小键（若不存在则返回 `INT_MAX`），要求时间为 O(h)。

<details>
<summary>解答</summary>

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

在样卷 Q8 的树上，`countLeaves` 返回 **3**（18、60、84——14 有一个子节点，因此不是叶子）；`rangeMin(t, 22)` = 39，`rangeMin(t, 19)` = 21，`rangeMin(t, 85)` = `INT_MAX`。每次调用只沿一条路径向下走：O(h)。

</details>

### 15.6 M6. 堆

**(a)** 从 3, 9, 2, 7, 5, 8（数组位置 1–6）自底向上构建一个最大堆。**(b)** 对结果应用 delete-2max（[§12.2](#122-hw-6-第-2-题)）。**(c)** 为什么自底向上构建是 O(n)？

<details>
<summary>解答</summary>

**(a)** n = 6，下沉 k = 3、2、1。k = 3：2 与子节点 8 比较 → 交换：3 9 8 7 5 2。k = 2：9 ≥ 7、5 → 不动。k = 1：3 与 9、8 比较 → 与 9 交换：9 3 8 7 5 2；然后 3 与 7、5 比较 → 与 7 交换：**9 7 8 3 5 2**。

**(b)** 最大值 9（根）和 8（较大的子节点，位置 3）。交换 a[1] ↔ a[6] 以及 a[3] ↔ a[5]：2 7 5 3 | 8 9；n = 4。下沉位置 3：没有子节点。下沉根：2 与 7、5 比较 → 与 7 交换：7 2 5 3；2 与 3 比较 → 交换：**7 3 5 2**。

**(c)** 大多数节点都在底部，下沉的距离很短：约 n/4 个节点最多下沉 1 层，n/8 个最多下沉 2 层，……总计为 n·Σ k/2ᵏ⁺¹ < n。下沉的代价取决于节点*以下*的高度，而不是以上。

```viz binary-heap
{"title": "M6 (a)：自底向上构建", "heap": "3, 9, 2, 7, 5, 8", "ops": "heapify()"}
```

</details>

### 15.7 M7. 设计：扩展 Lab 7

在 Lab 7 中，`TextGenerator` 把每一对词（`StringPair`）映射到一个 `FreqList`（从词到计数的 `std::map`，外加 `totalFreq_`）；`FreqList::get(p)` 沿 map 累加计数，直到运行和超过 p × total 为止。**(a)** 若一对词至多有 k 个后继，生成 m 个词的代价是多少？**(b)** 重新设计 `FreqList`，使 `get(p)` 为 O(log k)，同时对"先读入后生成"的工作流不会渐近地拖慢 `add`。**(c)** 推广到 n-gram（下一个词取决于前 n − 1 个词）：键是什么，应如何哈希？**(d)** 对于三元组表，你会在 Lab 的三个哈希表中选哪一个？为什么？

<details>
<summary>解答</summary>

**(a)** 每个词：对词对做一次哈希查找，平均 O(1)，再加上 `get(p)` 的 O(k) 遍历。总计 O(m·k)。

**(b)** 用一个（词, 计数）数组保存计数，再加一个**前缀和数组** cum[i] = count₀ + … + countᵢ。`get(p)`：目标 = p × total；对第一个满足 cum[i] > 目标 的位置做**二分查找**（`std::upper_bound`）→ O(log k)。`add` 仍为平均 O(1)：在哈希表中查出该词的下标，增加其计数，并把列表标记为*脏*；在修改之后的第一次 `get` 时重建一次前缀和（O(k)）。所有 add 都发生在读入阶段，所有 get 都发生在生成阶段，因此每个词对只重建一次。（以累计计数为键的 BST 是另一种 O(log k) 的答案。）

**(c)** 键是 n − 1 个词的序列（一个 vector 或拼接的字符串）。像组合键一样哈希（第 16 讲）：h = 0；对每个词，h = 31·h + hash(word)，然后用 mod m 压缩——这样词的顺序有影响，且每个词都参与计算。

**(d)** 查找占主导，而且表只会增长。**拉链法**：从不会插入失败，容忍 α > 1，没有墓碑（实验从不删除），重新哈希简单。**线性探测**：实践中最快（缓存友好），但必须保持 α ≤ ½。**布谷鸟**：O(1) 的最坏查找对生成阶段很有吸引力，但插入可能成环并需要重新哈希。任何选择只要有理由都可以辩护；实验中计量的性能问题其实在于计时本身（计时器必须在表构建之前启动，这样每个表都要为自己的构建付出代价）。

</details>

### 15.8 额外加分题候选

每个主题的标准"下一步"思路——每条一两行，足以写进加分题的框中：

- **线性探测的无墓碑删除**：清空一个槽位后，把该聚集中其余的每个键重新插入（algs4）。
- **哈希表的最坏情况**：把每个桶改为平衡 BST，而不是链表 → 每条链的最坏情况为 O(log n)（Java 8 的 `HashMap` 就是这样做的）。
- **布谷鸟**：使用两个以上的哈希函数（或每个桶有 2–4 个槽位），可以在成环之前容忍高得多的负载因子。
- **稠密图上的 Dijkstra**：用无序数组作优先队列得到 O(V²)，当 E ≈ V² 时优于 O(E log V)。
- **导航**：当目标被删除时停止 Dijkstra；从两端同时搜索（双向）；A\* 为键加上一个剩余距离的下界估计。
- **Bellman-Ford 加速**：只松弛那些在上一轮中 distTo 发生了变化的顶点出发的边（一个由变化顶点组成的队列）。
- **负环**：第 V 轮之后，从某个发生了变化的顶点沿 edgeTo 回溯，即可找出环。
- **LLRB 删除**是存在的（通过把红链接下移实现 delete-min），代价仍为 O(log n)；右倾红黑树是其镜像。
- **中位数堆**（两个堆）可得到 O(1) 的中位数；**d 叉堆**（每个节点有更多子节点）使插入和 decrease-key 更便宜，这适合 Dijkstra。

---

## 16. 考前最后检查清单

考前最后一晚：

- [ ] 不看答案，从一串键出发，填写线性探测表、二次探测表和拉链法表；通过墓碑完成删除 → 插入 → 查找。
- [ ] 完整追踪一次带踢出的布谷鸟插入，并说明何时必须重新哈希。
- [ ] 从 graph.txt 构建邻接表（递增顺序，以及头插法）；针对图和有向图，写出从 0 出发的 BFS 和 DFS 表（edgeTo 写成边，划掉 INF）。
- [ ] 写出带划线值的 Dijkstra 表；删除顺序；通过 edgeTo 实现 pathTo。
- [ ] Bellman-Ford：轮数、提前停止、第 V 轮，以及无向图负边陷阱。
- [ ] LLRB 插入，写明每一次旋转和翻转；2-3 树的等价关系。
- [ ] 堆：上浮、下沉、delMax、自底向上构建、中位数堆、delete-2max。
- [ ] 凭记忆写出 `countSumInRange`、`isBST`、`height`、`rotateLeft`、`relax` 和线性探测的 `find`。

### 最需要记住的 5 件事

1. **Dijkstra 在顶点离开优先队列时确定它的值**——因此不能有负边；使用二叉堆时为 O(E log V)；Bellman-Ford 是对所有边做 V − 1 轮（再加一轮用于检测负环），O(EV)。
2. **无向图中的负边就是负环**：不存在最短路径。
3. **线性探测用墓碑删除**（查找跳过它们，插入可以复用它们）；扩容时会**重新哈希**每个键；拉链法的 α 可以超过 1，而探测法的 α 不能。
4. **LLRB 插入 = 红色叶子 + 回溯时的 rotateLeft / rotateRight / flipColors**；翻转颜色就是 4-节点的分裂；高度 ≤ 2 lg n。
5. **回答所问的问题**：划出约束，指出每个最坏／最好情况背后的输入，即使代码写不出来，也要写下思路。
