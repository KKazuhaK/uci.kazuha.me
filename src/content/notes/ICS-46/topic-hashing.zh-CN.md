---
title: "哈希表"
summary: "哈希表：桶、哈希码与压缩（以及用于复合键的 31x + y）、冲突、拉链法（负载因子、重新哈希）、线性探测（墓碑、一次聚集、探测次数、扩容）、二次探测，以及布谷鸟哈希（两个巢、踢出、环与重新哈希）。"
topics:
  - hashing
kind: "topic"
order: 508
---

# Information and Computer Science 46 — 话题：哈希表

## 目录

- [1. 哈希表的思想](#1-哈希表的思想)
- [2. 哈希函数：哈希码 + 压缩](#2-哈希函数哈希码--压缩)
- [3. 冲突](#3-冲突)
- [4. 拉链法（Separate Chaining）](#4-拉链法separate-chaining)
- [5. 线性探测（Linear Probing）](#5-线性探测linear-probing)
- [6. 二次探测（Quadratic Probing）](#6-二次探测quadratic-probing)
- [7. 布谷鸟哈希（Cuckoo Hashing）](#7-布谷鸟哈希cuckoo-hashing)
- [8. 完整实现](#8-完整实现)
- [9. 速查与五个要点](#9-速查与五个要点)

> 本章从思想出发逐步构建哈希表：哈希函数、冲突，以及冲突解决策略（拉链法、使用线性探测和二次探测的开放寻址，以及布谷鸟哈希），并附有完整的 C++ 代码。阅读本章需要先掌握数组和链表（[线性结构](topic-linear.zh-CN.md)）、大 O 分析（[分析](topic-analysis.zh-CN.md)），并以平衡搜索树的字典操作作为比较对象（[搜索树](topic-search-trees.zh-CN.md)）。

## 1. 哈希表的思想

平衡 BST 的查找、插入和删除都是 O(log n)，并且按序保存键（[搜索树](topic-search-trees.zh-CN.md)）。**哈希表**的目标是让键值对的查找、插入和删除达到**平均 O(1)**；代价是键不再有序。

打个比方：要在一堆衣服里找一件衬衫，可以逐件翻找这堆无序的衣服（无序列表），也可以把衣服两两比较并建成一棵树（BST）。而实际做法是**把衣服放进抽屉**。物品自身的信息告诉你**放到哪里**，之后也告诉你**去哪里找**：哈希表在每次操作中都利用数据本身的线索来决定位置。

它的结构由大量称为**桶**（`[0] … [m-1]`）的小集合组成，它们共同构成哈希表；此外还有一条**规则，即哈希函数**，把每个元素映射到它所在的桶（衬衫 → 哈希函数 → 3，即衬衫抽屉；毛衣 0、夹克 1、裤子 2、衬衫 3、袜子 4）。要找某个东西，只需查看它所在的桶。

## 2. 哈希函数：哈希码 + 压缩

- **哈希函数**：生成哈希表的索引。目标：**均匀哈希**，即键被均匀分散，从而尽量减少冲突。
- **第一步，哈希码**：把输入的键转换为整数，并把数据尽量均匀地分散开。
- **第二步，压缩（取模）**：把哈希码映射为合法的桶索引，即 `hash_code % num_buckets`。

第一次尝试：把字符串的长度当作它的哈希值。问题在于 "banana" 的长度为 6，而只有 5 个桶的表只有索引 0–4，因此这个值必须被压缩到桶的范围之内。于是分成两部分：

1. `hashCode()` 把输入映射为一个整数（**哈希码**）；
2. **压缩**把哈希码映射到桶的范围内：**`hash = hashCode(input) % numBuckets`**。

插入和查找使用同一个函数。取 5 个桶，并以 `len` 作为哈希码：

| 输入 | hashCode = len | % 5 | 桶 |
|---|---|---|---|
| "banana" | 6 | 6 % 5 | 1 |
| "cherry" | 6 | 6 % 5 | 1 |

好的哈希函数应当是**确定性的**（相等的键总是得到相同的哈希值）、**快速的**，并且把键**均匀分布**到 0 … m−1 上。`len` 在最后一条性质上表现极差：长度相同的字符串全部冲突。对于整数键，常用的选择是**取模哈希** `k % m`，其中 **m 为素数**，这样键中的规律就不会与 m 对齐。

> 📘 **延伸阅读**：algs4 §3.4 深入讨论了哈希码，Thornton 的笔记则用一个信用卡号的例子说明，有偏的数字如何破坏哈希函数。

> ⚠️ **易错点**：在 C++ 中，**负数**的 `%` 结果仍是负数，因此对有符号整数计算的 `hashCode(key) % m` 可能得到 −2 这样的索引。应使用无符号哈希（`std::hash` 返回 `size_t`），或在用作索引之前先修正符号。

**多字段的键。** C++ 为基本类型（以及 `std::string`）开箱即提供 `std::hash<T>`；对于复合键，需要分别对每个字段取哈希，再把各字段的哈希码**合并**为一个结果。常用做法是 **31x + y**：累加器从 1 开始，对每个字段，先把累加器乘以 31 这样的质数，再加上该字段的哈希值。质数把取值分散到整个哈希空间，而乘法使字段的顺序产生影响：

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

对于 `Date{12, 3, 2026}`（此处 `std::hash<int>` 如 GCC 那样直接返回 int 本身）：31·1 + 12 = 43 → 31·43 + 3 = 1336 → 31·1336 + 2026 = **43442**；3/12/2026 会得到另一个值，而若直接把各字段相加，这两个日期就会发生冲突。只对 `==` 比较的字段取哈希，这样相等的键总能得到相等的哈希码。

## 3. 冲突

当多个元素哈希到同一个桶时，就发生了**冲突**："banana" 与 "cherry" 都落入桶 1（就像找到自己的座位时，发现座位已被别人占了）。一般情况下冲突无法避免：可能的键远多于桶的数量，即使在均匀哈希假设下也会发生冲突。因此哈希表需要冲突解决策略。基本问题是：如何让一个桶容纳多个元素，以及哪种结构能使插入很快：为每个桶配一个链表。共有三种方法：

| 方法 | 思路 | 技术 |
|---|---|---|
| 1 | 允许每个桶内存放多个元素 | **拉链法** |
| 2 | 溢出到其他桶 | **线性探测**（以及二次探测） |
| 3 | 把已有的数据踢出去 | **布谷鸟哈希**（[第 7 节](#7-布谷鸟哈希cuckoo-hashing)） |

第 4–7 节分别介绍拉链法、线性探测、二次探测和布谷鸟哈希。

## 4. 拉链法（Separate Chaining）

### 4.1 结构与跟踪

结构是一个**链表数组**（或数组列表的数组）。哈希值直接索引到正确的桶，每个数组元素（即桶）保存一个链表的**头指针**。设共有 b 个桶：

1. **哈希**：把键映射为 0 到 b − 1 之间的整数 i。
2. **插入**：若第 i 条链中**还不存在**该项，则把它加入。这需要先扫描该链以检查是否重复（若键已存在，则更新其值）。
3. **查找**：只在第 i 条链中查找。

下面是 b = 5 个桶的跟踪过程，其中"值"为插入序号，新节点加在所在链的**头部**：

| 键 | S | E | A | R | C | H | E | X | A | M | P | L | E |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 哈希 | 2 | 0 | 0 | 4 | 4 | 4 | 0 | 2 | 0 | 4 | 3 | 3 | 0 |
| 值 | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 |

第二个 E（值 6）、第二个 A（值 8）和第三个 E（值 12）是**更新**，而不是新节点。最终的表为：0: A,8 → E,12 · 1: 空 · 2: X,7 → S,0 · 3: L,11 → P,10 · 4: M,9 → H,5 → C,4 → R,3。你可以逐步查看，也可以输入自己的键，或切换到探测（演示区域获得焦点时，← / → 键可用）：

```viz hash-table
{"title": "拉链法，m = 5", "m": 5, "hashes": "S:2, E:0, A:0, R:4, C:4, H:4, X:2, M:4, P:3, L:3", "ops": "put(S); put(E); put(A); put(R); put(C); put(H); put(E); put(X); put(A); put(M); put(P); put(L); put(E)", "interactive": true}
```

### 4.2 实现

幻灯片 24 中的类：该表是由 `m` 个头指针组成的数组 `dict`（`static const int m = 128`）。幻灯片没有给出 `hashFunction`；它就是对哈希码取 `% m` 压缩的结果。标有 *added*（新增）的行不在幻灯片上：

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

`get` 和 `put`（幻灯片 24）各自只对键做一次哈希，并且只遍历链 i：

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

`put` 先扫描链（若找到则更新），然后把新节点链接到头部：它的 `next` 指向旧的头 `dict[i]`，随后 `dict[i]` 指向它。扫描之后，这一步是 O(1)。

> ⚠️ **易错点**：有两个常见错误。第一，幻灯片声明 `Node* dict[m];` 时没有初始化：若用局部变量 `SeparateChaining<K, V> t;` 或 `new SeparateChaining<K, V>` 创建表，头指针是垃圾值而不是 `nullptr`，因此第一次扫描任何链都会崩溃。应写成 `Node* dict[m] = {};`（或在构造函数中初始化）。第二，`Node` 是没有构造函数的聚合类型，因此必须用花括号创建，即 `new Node{key, val, dict[i]}`；`new Node(key, val, dict[i])` 在 C++17 中无法编译。

幻灯片只写到 `get` 和 `put`。使用拉链法删除很简单：在链 i 中找到节点，并像链表一样把它摘下；其他部分都不会移动。用 `x` 遍历链，同时用 `prev` 记住它前面的节点。要摘下 `x`，指向它的指针必须跳过它：若 `x` 是头节点（此时 `prev` 仍为 `nullptr`），就改 `dict[i]`；否则改 `prev->next`：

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

因为表拥有堆上分配的节点，析构函数必须删除每一条链，并且禁止拷贝（见 [第 8 节](#8-完整实现)）。

### 4.3 分析：负载因子

**最坏情况 O(n)**：所有键都哈希到同一个桶，查找时就要遍历那一条链。**平均情况取决于哈希函数的强度**。若哈希函数足够强，能把 n 个元素均匀分布到 m 个桶中：

- 平均每个桶中有 **n / m** 个元素；
- 查找和插入的平均代价为 **n / m**：与对单个列表做顺序查找相比，每次查找检查的键大约少了 m 倍。

**n / m 就是负载因子**：它告诉我们哈希表有多满。要使查找和插入达到 **O(1)**，应选择与 n 成正比的 m，使 n / m 保持为常数（随着 n 增长而调整数组大小）。这样，平均查找和插入时间就是常数。

- 负载因子过高（m 过小）→ 链很长，操作变慢；
- 负载因子过低（m 过大）→ 内存浪费，大量空链。

扩容就是**重新哈希**：每个键所在的桶都取决于 m（`hash % m`），因此每个键都必须在新的、更大的数组中按新的 m 重新插入。（幻灯片中固定的 `static const int m` 无法增长；可扩容的表会把数组放在堆上，就像 Lab 7 的类那样。）这一步的代价是 O(n)；由于表按几何级数增长，它平摊到每次插入上为均摊 O(1)。Lab 7 中用于探测的 `rehash` 见 [5.4 节](#54-时间分析与扩容)；拉链法的表以同样的方式重新插入每个节点。

**有序操作**（最小值、最大值、按序输出所有键、区间查询）**不被支持**；这些操作请使用（平衡的）BST（见 [搜索树](topic-search-trees.zh-CN.md)）。插入、查找和删除的平均情况为 O(1)，最坏情况为 O(n)。

> 📘 **延伸阅读**：负载因子在两类方法中的含义不同。在拉链法中，α = n/m 是平均链长，可以大于 1（每个桶 10 个键仍然可用，只是更慢）。在线性探测或二次探测中，每个键都需要自己的槽位，因此 α 是数组中被占用的比例，**必须保持在 1 以下**。（algs4 §3.4）

### 4.4 练习

#### 拉链法，m = 7

对整数键使用拉链法，桶数 **m = 7**，哈希函数为 **h(k) = k % m**。新节点加在链的头部。

- **任务 A**：按顺序插入键值对 (47, 0)、(3, 1)、(28, 2)、(14, 3)、(9, 4)、(47, 5)，并给出得到的表。
- **任务 B**：查找键 28 和键 47 各需要多少次比较？
- **任务 C**：删除键 14，并给出该表。

> 提示：47 出现了两次。

<details>
<summary>解答</summary>

哈希值：47 % 7 = 5，3 % 7 = 3，28 % 7 = 0，14 % 7 = 0，9 % 7 = 2。

**任务 A 之后**：第二个 (47, 5) 在链 5 中找到 47，并**更新**其值；14 放在 28 前面：

| 桶 | 链（头部在前） |
|---|---|
| 0 | (14, 3) → (28, 2) |
| 1 | — |
| 2 | (9, 4) |
| 3 | (3, 1) |
| 4 | — |
| 5 | (47, 5) |
| 6 | — |

**任务 B**：查找 28 → 链 0，先与 14 比较，再与 28 比较：**2 次比较**。查找 47 → 链 5，与 47 比较：**1 次比较**。

**任务 C 之后**：链 0 变为 (28, 2)，其他部分不变。可以这样验证：

```viz hash-table
{"title": "拉链法检查", "m": 7, "ops": "put(47, 0); put(3, 1); put(28, 2); put(14, 3); put(9, 4); put(47, 5); get(28); get(47); remove(14)"}
```

[第 8 节](#8-完整实现)中编译后的程序会打印相同的表。

</details>

## 5. 线性探测（Linear Probing）

### 5.1 插入与查找

**线性探测**把所有键都保存在数组本身中：当某个桶被占用时，就**溢出到下一个位置**（这一类方法称为*开放寻址*）。每个槽最多保存一个键，键的探测序列为 h, h+1, h+2, …（模 m）：

- **插入**：要插入 x，计算 h(x) 并尝试把 x 放在那里。若该位置已满，则逐个位置在数组中移动，**绕过末尾回到开头**，直到找到空位。
- **查找**：计算 h(x) 并从那里开始查找。沿环移动，**直到找到该元素或检测到空位**。空位证明 x 不在表中，因为插入 x 时它本应被放在那里。
- 使用负载因子 n/m 防止表被填满到容量上限。

设想这张表是一个由 m = 16 个槽组成的环，槽中依次存放 z（2）、x（7）、w（8）、r（9）和 y（14），其中 w 的本位槽为 7，r 的本位槽为 8（它们各自被顺移了一格）。**查找 h(a) = 8 的 a**：槽 8（w）、9（r），10 为空 → a 不在表中。**插入 h(b) = 7 的 b**：槽 7、8、9 都已占用，因此 b 放入槽 10：

```viz hash-table
{"title": "环形 16 槽上的线性探测", "mode": "linear", "m": 16, "hashes": "z:2, x:7, w:7, r:8, y:14, b:7, a:8", "ops": "put(z); put(x); put(w); put(r); put(y); get(a); put(b); remove(w); get(r)", "interactive": true}
```

讲义中没有探测的代码；Lab 7 的 `LinearProbing` 就是实现。每个槽都有一个状态：`EMPTY`、`OCCUPIED` 或 `DELETED`（墓碑，见下一节）。实验把槽保存在自己的 `ArrayList<Slot>` 中（`table_.get(index)`）；这些笔记使用 `std::vector<Slot>`（`table_[index]`），以便代码可以独立编译：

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

`find` 从本位槽出发，执行 `index = (index + 1) % capacity_`（绕回）逐个前进，直到找到该键或遇到 `EMPTY` 槽为止：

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

`insert` 会记住第一个可复用的槽（`EMPTY` 或 `DELETED`），但会继续扫描直到遇到 `EMPTY` 槽，这样已排在更后面的键会被更新，而不是重复插入。若插入会使表过满，或扫描后没有找到空闲槽，它会先进行重新哈希（见 [5.4 节](#54-时间分析与扩容)）：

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

### 5.2 删除：墓碑

删除比拉链法更棘手。若只是查找到元素并清空其槽位，就会出问题：**先删除 w，再查找 r**。r 被放在槽 9，是因为槽 8 当时已被 w 占用；如果现在槽 8 变为空，那么从 8 开始查找 r 就会在这里停下，并错误地报告 r 不存在。

解决办法是**墓碑**，它用来区分*已删除*与*空*：

- 删除元素时，把该单元标记为**空但曾被占用**（墓碑）。
- 查找时**不要在墓碑处停止**，继续向下查找。
- 插入时可以**替换墓碑**（复用该槽）。

在上面的演示中，最后两个操作先删除 w（槽 8 变为 †），然后越过墓碑查找 r。在代码中，删除只会改变槽位的状态：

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

> ⚠️ **易错点**：墓碑对*查找*而言不是空的，但对*插入*而言是可用的。若在墓碑处停止查找，就会丢失键；若从不复用墓碑，表就会被墓碑填满（重新哈希到新数组会清除它们）。

### 5.3 实际表现：速度与主聚集

线性探测是**最快的通用哈希策略之一**：

- **内存开销低**：只需要一个数组和一个哈希函数（没有节点，没有 `next` 指针）；
- **局部性极好**：查找访问的是相邻的位置；
- **缓存性能出色**：上述两点的结合。

它的弱点是**主聚集**。**聚集**是一段连续被占用的槽位。新键很可能哈希到**大聚集的中部**（大聚集就是大靶子），而每个这样的键都被放在聚集的末端，使聚集变得更大，因此冲突的数量会随着已有的冲突而增长。

### 5.4 时间分析与扩容

在均匀哈希假设下，设负载因子为 **α = n/m**（n 为键的数量，m 为表的大小），平均探测次数为（Knuth 1963）：

- 查找命中：½ (1 + 1 / (1 − α))
- 查找未命中与插入：½ (1 + 1 / (1 − α)²)

这些公式仅在 α < 1 时有意义。在 α = ½ 以及接近 1 时：

| α | 查找命中 | 查找未命中 / 插入 |
|---|---|---|
| 1/2 | 1.5 次探测 | 2.5 次探测 |
| 0.9 | 5.5 次探测 | 50.5 次探测 |

表接近满时，未命中的探测次数急剧增长。**典型选择是 n/m = ½**，这样每次操作的平均工作量为常数。通过在 n/m ≥ ½ 时**加倍**表的大小、在 n/m ≤ ⅛ 时**减半**，把它维持在这一水平。

改变哈希表大小的代价是多少？每个键的槽位都取决于 m（`hash % m`），因此扩容必须把**每个键都重新哈希**到新数组中，这一次操作为 O(n)。由于大小每次加倍或减半（与 ArrayList 相同），这一代价被分摊到导致它的那些操作上：每次操作**均摊 O(1)**。

Lab 7 的 `insert` 在再加入一个键会使 n/m 超过 `LOAD_FACTOR`（实验中为 0.7；讲义的典型取值是 ½）时调用 `rehash`，或在探测序列中找不到空闲槽时调用。`rehash` 把容量加倍（实验从不减半），并重新插入每个 `OCCUPIED` 槽：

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

> 📘 **延伸阅读**：你不能把旧数组逐个槽位地复制到更大的数组中：键仍停留在它们旧的 `% m` 位置上，而用新的 m 进行的查找会漏掉它们。重新哈希还会丢弃所有墓碑。（Thornton, Hash Tables）Thornton 的笔记还会**向后**探测（i − 1、i − 2、……）；只要插入、查找和删除使用相同的探测序列，哪个方向都可以，而 algs4 与本章相同，向前移动，即 (h + i) % m。

### 5.5 练习

#### 带删除的线性探测

一张表有 m = 13 个槽（索引 0–12），h(x) = x mod 13，使用带墓碑的线性探测。依次插入键 18、3、16、22、21、8；然后删除 16 和 21；然后查找 8；然后插入 20 和 7。请分别给出插入之后、删除之后以及最终的表。

> 提示：删除会留下墓碑，而查找 8 必须越过其中一个墓碑。

<details>
<summary>解答</summary>

插入：18 → 5；3 → 3；16 → 3 已占用 → **4**；22 → 9；21 → 8；8 → 8 已占用，9 已占用 → **10**。

| 槽 | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 插入后 | | | | 3 | 16 | 18 | | | 21 | 22 | 8 | | |
| 删除后 | | | | 3 | † | 18 | | | † | 22 | 8 | | |
| 最终 | | | | 3 | † | 18 | | 20 | 7 | 22 | 8 | | |

删除 16 和 21 → 在槽 4 和槽 8 留下墓碑（†）。**查找 8**：槽 8 是墓碑（继续查找），9 中是 22，10 中是 8 → **3 次探测后找到**。若没有墓碑，查找会在空槽 8 处停止，并错误地判定未找到。

插入 20 → 槽 7（空）。插入 7 → 槽 7 中是 20；槽 8 是墓碑，因此 **7 复用槽 8**。（稳妥的做法是在使用墓碑之前，先检查 7 是否已存在于更后面的位置（9、10，然后是空的 11）；结果相同。）

```viz hash-table
{"title": "线性探测检查", "mode": "linear", "m": 13, "ops": "put(18); put(3); put(16); put(22); put(21); put(8); remove(16); remove(21); get(8); put(20); put(7)"}
```

[第 8 节](#8-完整实现)中编译后的程序会重现这些表（`X` 标记墓碑）。

</details>

## 6. 二次探测（Quadratic Probing）

### 6.1 探测序列

修改探测序列，使得

**h(k, i) = (h(k) + c₁·i + c₂·i²) % m，其中 c₂ ≠ 0**，i 是该键迄今为止发生的冲突次数（i = 0 为第一次尝试）。

当 c₂ = 0 时，二次探测退化为线性探测。跳跃的步长逐渐增大（在 c₁ = 0、c₂ = 1 时，相对于本位槽的偏移依次为 1、4、9、……），因此发生冲突的键不会全部堆到同一段连续的聚集上。查找和删除使用**相同的探测序列**和**墓碑**，与线性探测完全一样。在第 5 节的代码中只有探测步骤会改变：不再用 `index = (index + 1) % capacity_` 前进，而是由本位槽计算第 i 次尝试，即 `(home + i * i) % capacity_`（c₁ = 0，c₂ = 1）。`insert` 和 `remove` 的改法相同（[第 8 节](#8-完整实现)有完整的 `QuadraticProbing` 类）：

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

> ⚠️ **易错点**：探测序列不一定会访问每一个槽位。当 h(k, i) = (h(k) + i²) % 13 时，偏移量 i² % 13 只取 7 个不同的值（0, 1, 3, 4, 9, 10, 12），因此即使表中仍有空槽，插入也可能失败。在编译后的程序中，7 个本位槽都是 0 的键放入之后，第 8 个键找不到空闲槽，而 `insert` 在负载因子仅为 0.54 时就进行了重新哈希。这是保持低负载因子的又一个理由。

### 6.2 练习

#### 带删除的二次探测

使用 h(k) = k % m，探测序列为 h(k, i) = (h(k) + i²) % m，其中 m = 13，并使用墓碑。依次插入键值对 (17,0)、(33,1)、(18,2)、(20,3)、(44,4)、(11,5)、(19,6)、(7,7)（17 落在槽 4）；这里 i 是该键迄今为止发生的冲突次数。然后删除 44，查找 19，并插入 5。

> 提示：19 和 7 各自需要不止一次冲突；对于 7，第四次尝试（i = 3）会绕回。

<details>
<summary>解答</summary>

| 键 | h(k) | 探测（i = 0, 1, 2, …） | 槽 |
|---|---|---|---|
| 17 | 4 | 4 | 4 |
| 33 | 7 | 7 | 7 |
| 18 | 5 | 5 | 5 |
| 20 | 7 | 7 ✗, 8 | 8 |
| 44 | 5 | 5 ✗, 6 | 6 |
| 11 | 11 | 11 | 11 |
| 19 | 6 | 6 ✗, 7 ✗, 10 | 10 |
| 7 | 7 | 7 ✗, 8 ✗, 11 ✗, 16 % 13 = 3 | 3 |

插入之后：3: (7,7) · 4: (17,0) · 5: (18,2) · 6: (44,4) · 7: (33,1) · 8: (20,3) · 10: (19,6) · 11: (11,5)。

- **删除 44**：探测 5（18）、6（44）→ 槽 6 变为**墓碑**。
- **查找 19**：6 是墓碑（继续查找），7（33），10（19）→ **3 次探测后找到**。
- **插入 5**：h = 5 处为 18；i = 1 → 槽 6 是墓碑 → **5 放入槽 6**。

```viz hash-table
{"title": "二次探测检查", "mode": "quadratic", "m": 13, "ops": "put(17, 0); put(33, 1); put(18, 2); put(20, 3); put(44, 4); put(11, 5); put(19, 6); put(7, 7); remove(44); get(19); put(5)"}
```

</details>

## 7. 布谷鸟哈希（Cuckoo Hashing）

到目前为止的每种策略，最坏情况都是 **O(n)**：所有键都可能落进同一条链或同一个聚集区。

| 结构 | 查找（最坏） | 插入（最坏） | 删除（最坏） | 查找 / 插入 / 删除（平均） |
|---|---|---|---|---|
| BST | n | n | n | log n |
| 2-3 树 / 红黑 BST | log n | log n | log n | log n |
| 拉链法 | n | n | n | 1 |
| 开放寻址（探测） | n | n | n | 1 |
| **布谷鸟哈希** | **1** | **n** | **1** | 1 |

布谷鸟哈希采用处理冲突的第三种思路——**踢出已有的条目**——并获得**最坏 O(1)** 的查找和删除。（这个名字来自布谷鸟：它把蛋产在别的鸟巢里，并把原主的蛋挤出去。）

### 7.1 两张表，两个巢

1. **双表结构**：两张哈希表 T₁ 和 T₂，每张有 m 个槽。
2. **双哈希函数**：两个相互独立的函数 h₁ 与 h₂。
3. **严格的放置规则**：每个元素 x 总是存放在 **T₁ 中的 h₁(x)** 或 **T₂ 中的 h₂(x)** 之一，别无他处。

这两个槽就是 x 的两个可能的**巢**，而这条规则让其他操作变得十分简单：

- **查找**：检查 T₁[h₁(x)] 和 T₂[h₂(x)]，**至多两次探测，最坏 O(1)**。若两处都没有 x，则它不在表中。
- **删除**：在 x 的两个巢之一中找到 x，并清空该槽，**最坏 O(1)**。没有墓碑：查找永远不需要越过任何槽。

### 7.2 插入：踢出与来回弹跳

要插入 x：

1. **先检查两个巢**；若 x 已在其中，则停止。
2. 若 T₁[h₁(x)] **为空**，则把 x 放在那里。
3. **否则**，仍把 x 放在那里，并**踢出原有元素 y**；把 y 插入 T₂ 的 h₂(y) 处。
4. 若该槽也已被占用，则把其中的元素用 h₁ 踢回 T₁，如此反复，**在两张表之间来回弹跳，直到每个元素都有槽位**。

每次踢出都会把一个键移到它的*另一个*巢中，因此放置规则始终成立。例如：两张大小为 11 的表，h₁(k) = k mod 11（即 k % 11），h₂(k) = ⌊k / 11⌋ mod 11；依次插入 12、26、92、23、28，随后插入 92 时把 26 踢到 T₂[2]，插入 23 时把 12 踢到 T₂[1]。可以逐步演示、切换布局，或尝试你自己的键（演示获得焦点时，← / → 键可用）：

```viz cuckoo-hash
{"title": "带踢出的插入，m = 11", "m": 11, "hashes": "12:1/1, 26:4/2, 92:4/8, 23:1/2, 28:6/2, 94:6/8, 15:4/1, 17:6/1", "ops": "insert(12); insert(26); insert(92); insert(23); insert(28)", "interactive": true}
```

**只要负载因子保持较低，插入的均摊复杂度为 O(1)**（高概率成立），但一次插入仍可能引发一长串踢出。

### 7.3 环与重新哈希

插入可能陷入**无限循环**：踢出会在同样的槽之间永远打转。这时表必须**重新哈希**：选择新的哈希函数 h₁ 和 h₂（通常同时换成更大的表），并把所有元素重新插入，代价为 **O(n)**。当检测到**无法解决的踢出环**，或出现**过长的踢出链**时，就需要重新哈希。检测环的方法如下：

| 方法 | 思路 |
|---|---|
| 踢出次数阈值 | 每次插入最多允许一定次数的踢出，例如 O(log n) |
| 记录踢出 | 若某个元素被踢出 **3 次**，则存在环（需要踢出历史） |
| 图的视角 | 槽是顶点，每个键是连接其两个巢的一条边：含**一个环**的连通分量仍能放下，**两个相连的环**则永远放不下 |

接着上面的例子：删除 26，插入 94 和 15，查找 92（经两次探测在 T₂[8] 中找到），然后插入 17。此时七个键（12、23、92、15、28、94、17）的两个巢都落在仅有的**六**个槽（T₁[1]、T₁[4]、T₁[6]、T₂[1]、T₂[2]、T₂[8]）之中：键比槽还多，因此踢出必然循环，直到某个键第三次被踢出：

```viz cuckoo-hash
{"title": "insert(17) 出现环 → 重新哈希", "m": 11, "hashes": "12:1/1, 26:4/2, 92:4/8, 23:1/2, 28:6/2, 94:6/8, 15:4/1, 17:6/1", "ops": "insert(12); insert(26); insert(92); insert(23); insert(28); delete(26); insert(94); insert(15); search(92); insert(17)", "start": 23}
```

[完整实现](#8-完整实现)会重新哈希到大小为 23 的表，此时七个键都能放下。

### 7.4 一张表，两个哈希函数

一种变体是用**一张表、两个哈希函数**代替两张表：每个键可以位于同一张表中的 h₁(x) 或 h₂(x) 处，被踢出的键会移动到它**不在**其中的那个位置。查找和删除仍然只检查两个槽。把 [7.2 节](#72-插入踢出与来回弹跳)中的演示切换为“一张表（One table）”即可观察这一过程。

Lab 7 的 `CuckooHash` 即为这一变体，它使用 [7.3 节](#73-环与重新哈希)中的第一种方法检测环：经过 `maxKick_` 次踢出后，它放弃并重新哈希（容量加倍）。其 `insert` 的主体如下：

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

### 7.5 代价

| 操作 | 代价 | 原因 |
|---|---|---|
| 查找 | **最坏 O(1)** | 至多两个位置 |
| 删除 | **最坏 O(1)** | 直接从已知槽中移除 |
| 插入 | **均摊 O(1)** | 负载因子较低时高概率成立 |
| 重新哈希 | **最坏 O(n)** | 检测到踢出环时 |

> ⚠️ **易错点**：“最坏 O(1)”只适用于查找和删除。插入的最坏情况是 O(n)（需要重新哈希），而且布谷鸟表必须保持较低的负载因子。即便表有一半是空的，只要少数几个键共享同一对巢，插入仍可能失败。

### 7.6 练习

#### 所有表都总能插入吗？

在不扩容的情况下，线性探测哈希表是否总能为插入找到位置？为什么？拉链法哈希表是否总能找到插入位置？为什么？布谷鸟哈希表在不扩容的情况下是否总能找到插入位置？为什么？用 > 或 < 1 描述拉链法、线性探测和布谷鸟哈希的负载因子。在什么条件下，使用拉链法、线性探测和布谷鸟哈希的表需要重新哈希？为什么？重新哈希后，一个条目能否回到它原来的位置？为什么或为什么不能？

<details>
<summary>解答</summary>

- **线性探测**：只有在仍存在空槽时才能插入。探测序列 (h + i) % m 会访问每个槽，因此任何空槽都能被找到；但满表（n = m）时已没有空槽，而且远在那之前，聚集就会让插入变慢。
- **拉链法**：可以。链是一个链表，总能继续增长；表只是会随着链变长而越来越慢。
- **布谷鸟哈希**：不能。每个键只有两个巢，因此即使别处还有空槽，踢出也可能循环（三个两个巢都相同的键永远放不下），表必须重新哈希。
- **负载因子** α = n/m：拉链法可以有 **α > 1**（一条链上有多个键）；线性探测需要 **α < 1**（每槽一个键；实践中保持 ≤ ½）；布谷鸟哈希同样有 **α < 1**，即每槽至多一个键，并且实际保持在远未满的水平（约一半），使插入很少陷入循环。
- **何时重新哈希**：拉链法在 α 超过某个阈值时（链太长，查找变慢）；线性探测在 α ≥ ½ 时（接近满表时探测次数急剧增加；重新哈希还会清除墓碑），并在 α ≤ ⅛ 时缩小一半；布谷鸟哈希在检测到踢出环或踢出链过长时（或 α 过高时）。
- **重新哈希后会回到同一位置吗？** 可能巧合地发生，但不能保证：索引取决于表的大小或新的哈希函数（k = 3：3 % 7 = 3 且 3 % 14 = 3；而 k = 10：10 % 7 = 3，10 % 14 = 10）。因此重新哈希时必须为每个键重新计算索引，而不能直接复制槽位。

</details>

#### 线性、二次与布谷鸟探测处理同一组键

给定以下键及其对应的哈希值，把这些键插入线性探测哈希表和二次探测哈希表。两张表的大小都是 7。对于二次探测，使用此哈希函数：h(x, i) = h(x) + i²。

| 键 | A | D | L | M | N | S | X |
|---|---|---|---|---|---|---|---|
| 哈希值 | 1 | 5 | 6 | 0 | 1 | 6 | 4 |

将这些键插入一个由 2 张表（每张大小为 4）组成的布谷鸟哈希表。假设该哈希函数用作 h₁(x)。h₂(x) = h₁(x)²。哈希索引需要在 [0, 3] 范围内。

<details>
<summary>解答</summary>

按 A、D、L、M、N、S、X 的顺序插入。

**线性探测**（m = 7）：A→1，D→5，L→6，M→0；N：1 已占用，→ 2；S：6、0、1、2 均已占用，→ 3；X→4。

**二次探测**（m = 7）：A→1，D→5，L→6，M→0；N：1 已占用，(1 + 1) % 7 = 2；S：6 已占用，(6 + 1) % 7 = 0 已占用，(6 + 4) % 7 = 3；X→4。

| 槽位 | 0 | 1 | 2 | 3 | 4 | 5 | 6 |
|---|---|---|---|---|---|---|---|
| 线性 | M | A | N | S | X | D | L |
| 二次 | M | A | N | S | X | D | L |

两者在这里的最终结果相同，但 S 到达槽 3 的方式不同：5 次探测（6、0、1、2、3）对比 3 次探测（6、0、3）。

**布谷鸟**（h₁ = hash % 4，h₂ = hash² % 4）：A 1/1，D 1/1，L 2/0，M 0/0，N 1/1，S 2/0，X 0/0。

A → T₁[1]；D 把 A 踢到 T₂[1]；L → T₁[2]；M → T₁[0]。然后 **N 失败**：A、D 和 N 的两个巢都是 T₁[1] 和 T₂[1]，即三个键、两个槽，因此踢出循环（D 第三次被踢出），表必须用新的函数或更大的表**重新哈希**。S 和 X 也会失败：L、M、S、X 都落在 T₁[0]、T₁[2]、T₂[0] 之中，即四个键、三个槽。这些哈希函数在任何表状态下都无法容纳这些键。

```viz cuckoo-hash
{"title": "布谷鸟，2 张表，每张 4 个槽", "m": 4, "hashes": "A:1/1, D:1/1, L:2/0, M:0/0, N:1/1, S:2/0, X:0/0", "ops": "insert(A); insert(D); insert(L); insert(M); insert(N); insert(S); insert(X)"}
```

</details>

## 8. 完整实现

第 4–6 节涵盖三个类模板：`SeparateChaining`（幻灯片 24 的类，加上 `remove`、析构函数，以及为练习题设定的 `m = 7`），以及 Lab 7 的 `LinearProbing` 和它的二次探测版本 `QuadraticProbing`（两者除探测步骤外完全相同）。`main` 重演三道练习题。`X` 标记墓碑，`.` 标记空槽。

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

输出（使用 `g++ -std=c++17 -Wall -Wextra -fsanitize=address,undefined` 编译）：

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

`CuckooHash` 遵循讲义的版本（两张表 T₁ 和 T₂，以及“被踢出 3 次”的环规则），采用 Lab 7 的风格（`Slot`、`insert` / `find` / `remove` / `rehash`），键为整数，并使用示例中的 h₁(k) = k % m 和 h₂(k) = (k / m) % m。它的重新哈希把两张表扩大到 2m + 1，这也会改变两个哈希函数，因为它们都依赖 m。`main` 重演 [7.3 节](#73-环与重新哈希)中的布谷鸟示例。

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

输出：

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

## 9. 速查与五个要点

| | 拉链法 | 线性探测 | 二次探测 | 布谷鸟哈希 |
|---|---|---|---|---|
| 存储 | m 个链表组成的数组 | 一个数组，键放在槽中 | 一个数组 | 两个数组（或一个数组加两个哈希函数） |
| 冲突处理 | 加入链中（链头） | 尝试 (h + i) % m | 尝试 (h + i²) % m | 把占用者踢到它的另一个巢 |
| 查找检查 | 链 i | 直到找到该键或一个**空**槽为止的各槽 | 同左 | 恰好 2 个槽 |
| 删除 | 摘除节点 | 墓碑 | 墓碑 | 清空该槽 |
| 负载因子 α = n/m | 平均链长，可能 > 1 | 必须 < 1；保持 ≈ ½ | 必须 < 1 | < 1，保持较低 |
| 查找最坏情况 | O(n) | O(n) | O(n) | **O(1)** |
| 插入 | 平均 O(1) | 平均 O(1) | 平均 O(1) | 均摊 O(1)；出现环 → 重新哈希 O(n) |

**必记的五个要点**

1. 拉链法：`i = hash(key) % m`，扫描链 i（若键已存在则更新），否则在头部插入新节点；查找只在链 i 中进行。
2. 平均代价与负载因子 n/m 成正比；通过随 n 增长而增大 m 来保持其为常数（探测时在 ½ 处加倍、在 ⅛ 处减半）；扩容意味着对每个键重新哈希：一次性 O(n)，均摊 O(1)。
3. 线性探测的查找只在该键或空槽处停止，因此删除必须留下墓碑；查找会跳过墓碑，插入可以复用它们。
4. 线性探测在实践中很快（内存、局部性、缓存），但存在主聚集的问题；命中的探测次数约为 ½(1 + 1/(1−α))，未命中约为 ½(1 + 1/(1−α)²)，因此应保持 α ≈ ½。
5. 二次探测使用 (h(k) + c₁i + c₂i²) % m，其中 c₂ ≠ 0（c₂ = 0 即线性探测）；布谷鸟哈希让每个键恰好位于两个巢之一，因此查找和删除的最坏情况为 O(1)，而踢出环则会迫使一次 O(n) 的重新哈希。没有哈希表支持有序操作。
