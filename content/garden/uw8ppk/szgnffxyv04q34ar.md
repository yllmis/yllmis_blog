---
title: 改进中台文档
date: '2026-12-25'
summary: >-
  R1：旧系统隐患治理（消息可靠性底座）阶段目标：在升级为分布式长连接推送中台之前，先彻底补齐旧版 IM 的消息可靠性短板，围绕 不丢、不重、有序、不漏
  四条底线收口核心链路，为后续高并发中台化打好地基。隐患与改造总览编号隐患类别
yuqueUrl: 'https://www.yuque.com/yllmis/uw8ppk/szgnffxyv04q34ar'
---
# R1：旧系统隐患治理（消息可靠性底座）
:::info
**阶段目标**：在升级为分布式长连接推送中台之前，先彻底补齐旧版 IM 的消息可靠性短板，围绕 **不丢、不重、有序、不漏** 四条底线收口核心链路，为后续高并发中台化打好地基。

:::

## 隐患与改造总览
| **编号** | **隐患类别** | **旧系统问题** | **核心改进方案** | **状态** |
| --- | --- | --- | --- | --- |
| 1 | 消息防丢与乱序 | `kq.NewPusher` 异步攒批 + `acks=0` 假报 `sent`；默认按时间戳随机分分区导致同会话乱序 | 改用同步 `kafka.Writer`（`acks=all` + `BatchSize=1` + 超时控制）+ 按 `ConversationId` Hash 分区 + 单分区单协程手动 Commit | 已完成 |
| 2 | 端到端幂等缺失 | 客户端重试每次新生成 `ObjectID`，同一条消息重复落库并重复推送 | 双 ID 解耦（`clientMessageId` + `serverMessageId`）+ 长度前缀 `SHA-256` 确定性派生 + `(sendId, clientMessageId)` 唯一索引防碰撞与冲突 | 已完成 |
| 3 | 落库与会话摘要不一致（`REL-04`） | 先写 `chat_log` 再更新 `conversation`；摘要更新失败后重试因命中去重而永久跳过，强行重跑又会重复加 `total` | `conversation` 新增 `lastSeq` 水位 + MongoDB 4.2 单条原子聚合条件更新 + 重放正序号消息触发幂等自愈 | 已完成 |
| 4 | 跳号与断线漏消息 | 仅靠在线直推 + 按时间戳查历史，同毫秒分页易漏、弱网丢包或末尾漏推无感知 | 会话单调递增 `seq` + 客户端连续游标 `lastSeq` + 跳号/重连触发 `conversation.pull` + `Inbox.Sync()` 定期尾部兜底 | 已完成 |

---

## 一、消息防丢与防乱序 防丢 & 保序
### 1. 问题现象与根因
+ **假成功丢消息**：旧代码通过 `go-queue` 的 `kq.NewPusher` 发 Kafka，默认走**进程内存异步攒批**，消息刚进内存队列就给客户端回 `sent`；且底层 `kafka.Writer` 未设置 `RequiredAcks`（Go 零值为 `RequireNone = 0`），即使开启同步也不等 Broker 确认。
+ **同一会话乱序**：旧生产者默认使用 `LeastBytes` 分区器且按当前时间戳做 Key，同一会话的连续消息会被打散到不同 Partition 并行消费，无法保证先后顺序。

### 2. 改进方案
+ **生产端同步确认（**`im-ws` **→ Kafka）**：直接基于 `segmentio/kafka-go` 构造同步 `kafka.Writer`，显式设置 `Async: false`、`RequiredAcks: kafka.RequireAll`（`-1`）、`BatchSize: 1`（避免默认 1s `BatchTimeout` 带来聊天延迟尖刺）及 `WriteTimeout`（默认 5s）；只有 Broker 确认写入后才向客户端返回 `sent`，否则返回错误帧。
+ **生产端按会话固定分区**：将分区器改为 `&kafka.Hash{}`，消息 Key 固定为 `ConversationId`，保证同一会话的所有消息进入同一个 Partition 严格排队。
+ **Broker 线上高可用配套**：
    - `replication.factor = 3`（1 Leader + 2 Follower）
    - `min.insync.replicas = 2`（至少 2 个 ISR 副本同步才允许写入）
    - `unclean.leader.election.enable = false`（禁止非 ISR 落后副本竞选 Leader）
    - `RequiredAcks = all`（等待全部 ISR 落盘确认；单 Broker 开发环境下自动等价于等待唯一 Leader 确认）
+ **消费端串行保序与手动提交**：`task-mq` 的 `ChatConsumer` 保持**单 Partition 单协程串行消费**，按 `FetchMessage → 业务持久化与推送（含重试/死信队列）→ 手动 CommitMessages` 顺序执行，处理完成才推进 Offset。

---

## 二、端到端幂等与双 ID 设计 幂等去重
### 1. 问题现象与根因
+ 弱网重试或确认回执超时（结果未知）时，客户端会重发同一条消息；旧系统每次接入或消费都会重新调用 `bson.NewObjectID()` 生成全新的随机 ID，导致数据库落入两条重复聊天记录，接收端收到两条相同消息。

### 2. 改进方案
+ **双 ID 职责拆分**：
    - `clientMessageId`（请求幂等键）：客户端为每次新发送生成的唯一请求 ID，重试时沿用原值，用于关联客户端本地「发送中」状态与服务端回执。
    - `serverMessageId`（全局消息主键）：服务端在 `im-ws` 本地根据认证后的 `senderId` 与 `clientMessageId` 确定性派生，贯穿 Kafka、`chat_log._id`、推送与已读全链路，不再依赖额外映射集合。
+ **确定性哈希派生算法**：
    - 输入拼接为：`uint64 大端字节长度(len(senderId)) || senderId || clientMessageId`（用长度前缀消除 `"ab"+"c"` 与 `"a"+"bc"` 的边界歧义）。
    - 计算 `SHA-256` 并取前 12 字节转 24 位十六进制，直接兼容 MongoDB `bson.ObjectID` 格式（注意：该 ID 不再携带前 4 字节时间戳语义）。
+ **回执关联与存储层兜底**：
    - `im-ws` 等待 Kafka 确认后返回 `{msgId: clientMessageId, serverMessageId, status: "sent"}`，客户端靠 `msgId` 匹配本地消息气泡并绑定 `serverMessageId`。
    - MongoDB `chat_log` 同时持久化原始 `clientMessageId`，并建立 `(sendId, clientMessageId)` 部分唯一索引（仅覆盖非空字符串）。消费重放时校验请求键与消息内容：
        * 内容一致 → 复用原 `serverMessageId` 与原 `seq`；
        * 同 `_id` 但 `(sendId, clientMessageId)` 不同 → 拦截为哈希碰撞（`ErrMessageIDCollision`）；
        * 同 `(sendId, clientMessageId)` 但会话/收件人/正文不同 → 拦截为请求 ID 误用冲突（`ErrMessageRequestConflict`）。

:::tips
**为什么不能省掉 clientMessageId、全程只用一个 ID？**

1. **端云解耦**：客户端发消息时不知道（也不应耦合）服务端主键算法；未来服务端可随时将 `serverMessageId` 从哈希切换为雪花算法或原生 `ObjectID`，客户端零改动。
2. **发送态匹配**：弱网并发连发多条消息时，客户端必须靠回包里的 `clientMessageId` 把本地转圈气泡与服务端确认对上号。
3. **碰撞验身**：96-bit 截断哈希不可逆且存在理论碰撞可能，只有持久化原始 `clientMessageId`，服务端才能在冲突时区分「正常重试」还是「哈希撞车」。
4. **全局唯一与安全边界**：客户端传入的任意字符串不能直接当数据库主键；跨用户已读、撤回、查询统一认服务端全局唯一的 `serverMessageId`。

:::

---

## 三、消息落库与会话摘要一致性自愈（`REL-04`） 一致性自愈
### 1. 问题现象与根因
+ `task-mq` 消费消息时分两步写 MongoDB（单实例无多文档事务）：先写 `chat_log`，再调 `ConversationModel.UpdateMsg` 更新会话最新消息与 `total`。
+ **漏更新**：若 `chat_log` 写入成功但 `UpdateMsg` 失败触发 Kafka 重试，旧逻辑在 `AppendSequenced` 命中重放（`inserted == false`）时直接跳过 `UpdateMsg`，导致会话摘要与 `total` 永远落后。
+ **重复计数**：若重试时简单粗暴地无条件重跑 `UpdateMsg`，原有逻辑会无条件执行 `total + 1`，导致同一条消息重试几次就多加几次计数。

### 2. 改进方案
+ **新增水位字段**：`Conversation` 结构体新增 `LastSeq int64`（`bson:"lastSeq,omitempty"`），记录已计入会话摘要和 `total` 的最高消息序号，不改变原有 `Seq` 字段语义。
+ **MongoDB 4.2 单条原子条件更新**：
    - 对正序号消息（`chatLog.Seq > 0`），通过嵌套两参数 `$ifNull`（兼容 MongoDB 4.2）计算当前水位：`currentSeq = $ifNull("$lastSeq", $ifNull("$msg.seq", 0))`。
    - 仅当 `chatLog.Seq > currentSeq` 时，在同一条聚合管道中原子执行：`total + 1`、`lastSeq = chatLog.Seq`、`msg = $literal(chatLog)`；否则三字段保持原值（幂等 no-op，既不重复加 `total` 也不让旧消息覆盖新摘要）。
    - 对无序号旧消息（`chatLog.Seq <= 0`），完整保留原有按 `sendTime` 比较的兼容更新逻辑。
+ **消费端重放自愈**：`addChatLog` 将触发条件由 `err == nil && inserted` 改为 `err == nil && (inserted || chatLog.Seq > 0)`。
    - 上次 `UpdateMsg` 失败 → 重试命中重放并回填库中完整消息（含原 `Seq`）→ `Seq > lastSeq` 成立，**自动补更新自愈**；
    - 上次 `UpdateMsg` 已成功（后续推送失败导致重试）→ `Seq <= lastSeq` → **安全幂等忽略，绝不重复计数**。

---

## 四、在线跳号与断线漏消息兜底（推拉结合） 推拉结合
### 1. 问题现象与根因
+ 仅有在线 WebSocket 推送和按时间戳分页的历史查询时，同毫秒多条消息容易分页漏读，且在线期间丢包、客户端重连或末尾消息漏推时，客户端既无法感知缺口，也无法精准补齐。

### 2. 改进方案
+ **服务端单调序号分配**：`task-mq` 在持久化 `chat_log` 时为每条消息分配会话内严格递增的 `seq`（从 1 开始），并在 `(conversationId, chatType, seq)` 上建立部分唯一索引（覆盖 `seq > 0`），推送帧中一并下发 `seq`。
+ **客户端连续游标与推拉合并（**`ws.Inbox`**）**：接收端按 `(账号, chatType, conversationId)` 持久化最后一条连续交付成功的序号 `lastSeq`：
    - **正常直推**：收到 `seq == lastSeq + 1` → 直接交付并推进 `lastSeq`；收到 `seq <= lastSeq` → 幂等丢弃。
    - **跳号补洞**：例如本地 `lastSeq = 102` 却收到 `seq = 105` → 暂不展示 `105`，记录所见最大值并从 `lastSeq = 102` 发起 `conversation.pull`，按升序连续拉齐 `103 ~ 105`。
    - **重连同步与尾部兜底**：登录/重连时调用 `Resume()` 从本地持久化 `lastSeq` 拉取离线消息；针对「末尾消息（如 `104`）漏推且后续暂无新消息触发跳号」的场景，在切回前台、打开会话或定时通过 `Inbox.Sync()` 对比服务端 `latestSeq` 主动补拉。

# R2: 高并发和外接业务支持（中台）
###
