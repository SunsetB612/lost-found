# 数据库表说明

数据库采用 MySQL 8，共 9 张核心表。系统只有一种用户角色，所有登录用户都可以发布失物、发布招领、提交认领、查看匹配线索和发送站内消息。

`item_matches` 保存遗失信息与招领信息之间的匹配分数、匹配原因和双方的已读、忽略状态。

## 表关系

```text
users 1 ── N items
items 1 ── N item_questions
items 1 ── N item_images
items（LOST）N ── N items（FOUND）通过 item_matches
items（FOUND）1 ── N claim_requests
users 1 ── N claim_requests
claim_requests 1 ── N claim_answers
item_questions 1 ── N claim_answers
claim_requests 1 ── N messages
users 1 ── N match_notifications
```

## users

保存平台用户。用户名唯一，系统不区分管理员和普通用户角色。

| 字段 | 类型 | 说明 |
|---|---|---|
| id | BIGINT | 用户 ID，主键 |
| email | VARCHAR(255) | 登录邮箱，唯一 |
| username | VARCHAR(50) | 展示名称，可重复 |
| password_hash | VARCHAR(100) | 加密后的密码 |
| avatar_url | VARCHAR(500) | 头像地址，可空 |
| status | VARCHAR(20) | 用户状态 |
| created_at | DATETIME | 创建时间 |
| updated_at | DATETIME | 更新时间 |

## items

保存丢失或捡到的物品。`type` 区分失物与招领，`user_id` 指向发布者。

| 字段 | 类型 | 说明 |
|---|---|---|
| id | BIGINT | 物品 ID，主键 |
| user_id | BIGINT | 发布者 ID，外键 |
| title | VARCHAR(50) | 物品标题 |
| description | TEXT | 公开描述 |
| type | VARCHAR(10) | `LOST` 或 `FOUND` |
| category | VARCHAR(50) | 物品类别 |
| color | VARCHAR(30) | 物品颜色，可空 |
| location | VARCHAR(100) | 丢失或拾取地点 |
| event_time | DATETIME | 丢失或拾取时间 |
| image_url | VARCHAR(500) | 物品主图地址，可空，对应图片列表第一张 |
| status | VARCHAR(20) | 物品状态 |
| created_at | DATETIME | 创建时间 |
| updated_at | DATETIME | 更新时间 |

## item_questions

保存招领发布者设置的认领验证问题。一个物品可以设置多个问题。

| 字段 | 类型 | 说明 |
|---|---|---|
| id | BIGINT | 问题 ID，主键 |
| item_id | BIGINT | 所属物品 ID，外键 |
| question_text | VARCHAR(500) | 验证问题 |
| sort_order | INT | 展示顺序 |
| created_at | DATETIME | 创建时间 |

## item_images

保存物品的多张图片，每条物品最多 5 张，`sort_order` 决定展示顺序。

| 字段 | 类型 | 说明 |
|---|---|---|
| id | BIGINT | 图片 ID，主键 |
| item_id | BIGINT | 所属物品 ID，外键 |
| image_url | VARCHAR(500) | 图片地址 |
| sort_order | INT | 展示顺序 |
| created_at | DATETIME | 上传时间 |

## item_matches

保存遗失信息与招领信息之间的匹配结果。只有相关帖子的发布者可以查看，关闭或完成帖子后不再展示对应匹配。

| 字段 | 类型 | 说明 |
|---|---|---|
| id | BIGINT | 匹配 ID，主键 |
| lost_item_id | BIGINT | 失物 ID，外键 |
| found_item_id | BIGINT | 招领物品 ID，外键 |
| total_score | DECIMAL(5,2) | 匹配总分，范围 0–100 |
| score_detail | JSON | 各维度分数和匹配原因 |
| lost_owner_seen_at | DATETIME | 失物发布者查看时间，可空 |
| found_owner_seen_at | DATETIME | 招领发布者查看时间，可空 |
| lost_owner_dismissed_at | DATETIME | 失物发布者忽略时间，可空 |
| found_owner_dismissed_at | DATETIME | 招领发布者忽略时间，可空 |
| created_at | DATETIME | 创建时间 |
| updated_at | DATETIME | 更新时间 |

唯一约束：`lost_item_id + found_item_id`。

匹配候选限定为相反类型、状态为进行中、最近 30 天且类别相同的信息。总分由类别、颜色、地点、时间和文本相似度组成，65 分以上进入候选列表，80 分以上标记为高度相关。

## match_notifications

保存匹配结果发生变化时需要通知用户的消息。用户进入匹配页后会将通知标记为已读。

| 字段 | 类型 | 说明 |
|---|---|---|
| id | BIGINT | 通知 ID，主键 |
| recipient_user_id | BIGINT | 接收用户 ID，外键 |
| source_item_id | BIGINT | 触发变化的帖子 ID |
| content | VARCHAR(255) | 通知内容 |
| read_at | DATETIME | 已读时间，可空 |
| created_at | DATETIME | 创建时间 |
| updated_at | DATETIME | 更新时间 |

用户删除前需要同步清理其通知记录。

## claim_requests

保存用户对某条招领物品发起的认领申请。

| 字段 | 类型 | 说明 |
|---|---|---|
| id | BIGINT | 认领申请 ID，主键 |
| found_item_id | BIGINT | 被认领的招领物品 ID，外键 |
| claimant_user_id | BIGINT | 认领者 ID，外键 |
| note | TEXT | 认领说明，可空 |
| status | VARCHAR(20) | 认领状态 |
| reviewed_at | DATETIME | 审核时间，可空 |
| reject_reason | VARCHAR(255) | 拒绝原因，可空 |
| created_at | DATETIME | 创建时间 |
| updated_at | DATETIME | 更新时间 |

## claim_answers

保存认领者对每道验证问题的回答。同一份认领申请对同一道问题只能有一条答案。

| 字段 | 类型 | 说明 |
|---|---|---|
| id | BIGINT | 答案 ID，主键 |
| claim_request_id | BIGINT | 认领申请 ID，外键 |
| item_question_id | BIGINT | 问题 ID，外键 |
| answer_text | TEXT | 回答内容 |
| created_at | DATETIME | 创建时间 |

唯一约束：`claim_request_id + item_question_id`。

## messages

保存认领双方在认领通过后的站内消息。发送者和接收者必须属于同一条已通过的认领申请。

| 字段 | 类型 | 说明 |
|---|---|---|
| id | BIGINT | 消息 ID，主键 |
| claim_request_id | BIGINT | 所属认领申请，外键 |
| sender_user_id | BIGINT | 发送者 ID，外键 |
| receiver_user_id | BIGINT | 接收者 ID，外键 |
| content | TEXT | 消息内容 |
| image_url | VARCHAR(500) | 图片消息地址，可空 |
| message_type | VARCHAR(20) | 消息类型 |
| read_at | DATETIME | 阅读时间，可空 |
| created_at | DATETIME | 发送时间 |

## 枚举状态

### ItemType

| 值 | 含义 |
|---|---|
| LOST | 用户丢失的物品 |
| FOUND | 用户捡到或发现的物品 |

### ItemStatus

| 值 | 含义 |
|---|---|
| OPEN | 正常发布，可搜索和申请认领 |
| CLAIMING | 正在处理认领申请 |
| RESOLVED | 认领已通过，平台流程已完成 |
| CLOSED | 发布者关闭或内容失效 |

建议流转：

```text
OPEN → CLAIMING → RESOLVED
OPEN / CLAIMING → CLOSED
```

### ClaimStatus

| 值 | 含义 |
|---|---|
| PENDING | 等待招领发布者审核 |
| APPROVED | 认领已通过 |
| REJECTED | 认领被拒绝 |
| CANCELLED | 认领者主动取消 |

建议流转：

```text
PENDING → APPROVED
PENDING → REJECTED
PENDING → CANCELLED
```

### MessageType

| 值 | 含义 |
|---|---|
| TEXT | 用户发送的普通文本消息 |
| IMAGE | 用户发送的图片消息 |
| SYSTEM | 系统生成的状态通知 |

### UserStatus

| 值 | 含义 |
|---|---|
| ACTIVE | 账号正常使用 |
| DISABLED | 账号被禁用 |

## 业务约束

- 同一个用户可以同时发布 `LOST` 和 `FOUND` 物品。
- 每条物品最多上传 5 张图片，第一张作为列表主图。
- 同一对失物和招领物品只能有一条匹配记录。
- 只有 `FOUND` 物品的发布者需要设置认领验证问题。
- 同一用户对同一物品最多提交 3 次认领申请；待审核时可直接修改，申请被拒绝或取消后可以立即重新提交。
- 一个招领物品可以收到多份认领申请，但最终只能批准一份。
- `LOST` 发布者可以手动标记为已找回；`FOUND` 在认领通过后自动变为已完成。
- 已关闭物品仅发布者本人可见，不会出现在公开搜索或非发布者的详情接口中。
- 发布者可以恢复已关闭信息；存在待审核认领时恢复为认领中，否则恢复为进行中。
- 只有状态为 `APPROVED` 的认领双方可以发送个人会话消息。
- 认领提交、修改和审核结果通过独立系统通知展示，不进入个人聊天会话。
- 消息接收方由服务端根据认领关系确定，客户端不能指定接收者。
- 标记已读只影响当前用户作为接收方的消息。
- 不单独设置管理员表，违规数据通过数据库直接调整状态或清理。
