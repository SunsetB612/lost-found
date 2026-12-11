# Lost & Found

校园失物招领平台。用户可以发布丢失或捡到的物品，通过关键词、类别、地点和时间主动搜索线索，并通过认领验证问题确认物品归属。

## 技术栈

- Java 17、Spring Boot 4、Spring Data JPA
- MySQL 8
- React 19、TypeScript、Vite
- Ant Design、Axios、React Router
- Lombok

## 项目结构

```text
lost-found/
├── docs/                 数据库与业务文档
├── frontend/             React 前端
├── src/main/java/        Spring Boot 后端
├── src/main/resources/   后端配置
└── pom.xml
```

## 本地运行

1. 创建 MySQL 数据库：

```sql
CREATE DATABASE lost_found
CHARACTER SET utf8mb4
COLLATE utf8mb4_unicode_ci;
```

2. 根据 `.env.example` 创建本地 `.env`，填写数据库账号和密码。

3. 启动后端：

```bash
./mvnw spring-boot:run
```

Windows CMD 或 PowerShell：

```powershell
.\mvnw.cmd spring-boot:run
```

4. 启动前端：

```bash
cd frontend
npm install
npm run dev
```

访问：

```text
React:  http://localhost:5173

Spring: http://localhost:8080
```

智能匹配演示账号与预期结果见 [docs/demo-data.md](docs/demo-data.md)。

## 当前进度

- 9 张 MySQL 表和 8 个 JPA Repository
- 7 个 Spring Data JPA Repository
- React 页面结构、路由和 Vite API 代理
- Spring Security Session 登录
- BCrypt 密码加密
- 注册、登录、当前用户、退出接口
- 前端登录状态、登录保护和退出菜单
- 登录认证集成测试
- 物品发布、最多 5 张图片上传、分页搜索、详情和关闭
- 我的发布与编辑自己的物品
- 直接认领、验证问题回答和发布者审核
- 我的认领、收到的申请和认领状态流转
- 个人中心、发布统计和认领概况
- 认领通过后的站内消息、会话列表、未读状态和 SSE 实时推送
- 基于类别、颜色、地点、时间和描述的综合匹配与候选线索

## 认证接口

```text
POST /api/auth/register
POST /api/auth/login
GET  /api/auth/me
POST /api/auth/logout
```

## 物品接口

```text
POST /api/items
GET  /api/items
GET  /api/items/{id}
GET  /api/items/mine
PUT  /api/items/{id}
POST /api/items/{id}/resolve
POST /api/items/{id}/reopen
POST /api/items/{id}/close
```

## 认领接口

```text
GET  /api/items/{id}/claim-questions
POST /api/items/{id}/claims
GET  /api/claims/mine
GET  /api/claims/received
GET  /api/claims/{id}
PUT  /api/claims/{id}
POST /api/claims/{id}/approve
POST /api/claims/{id}/reject
POST /api/claims/{id}/cancel
```

## 个人中心接口

```text
GET /api/profile
```

## 智能匹配接口

```text
GET  /api/matches
GET  /api/matches/unread-count
GET  /api/matches/notifications
POST /api/matches/read
POST /api/matches/{matchId}/dismiss
```

发布或修改物品后，系统会与最近 30 天内的相反类型信息计算匹配分数。匹配结果只向相关帖子发布者展示，不包含认领验证问题或联系方式。帖子关闭或完成后，匹配更新会持久化通知受影响的用户。

## 站内消息接口

```text
GET  /api/messages/conversations
GET  /api/messages/unread-count
GET  /api/messages/system
POST /api/messages/system/read
GET  /api/realtime/events
GET  /api/claims/{claimId}/messages
POST /api/claims/{claimId}/messages
POST /api/claims/{claimId}/messages/images
POST /api/claims/{claimId}/messages/read
```

只有认领双方可以进入会话，且认领状态必须为 `APPROVED`。支持文本和图片消息，消息接收方由服务端根据认领关系确定。`GET /api/realtime/events` 通过 SSE 推送新消息、系统通知和未读状态更新。
