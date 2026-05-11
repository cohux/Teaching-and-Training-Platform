# API 接口规范

基于 RESTful + gRPC 混合架构。对外提供 HTTP/JSON（OpenAPI 3.0），服务间使用 gRPC。

## 通用规范

### Base URL
```
开发：http://api-dev.edu.local/v1
预发：http://api-staging.edu.local/v1
生产：https://api.edu.school.edu.cn/v1
```

### 通用响应格式
```json
{
  "code": 0,
  "message": "success",
  "data": { ... },
  "request_id": "req_8f3a9e2c"
}
```

失败：
```json
{
  "code": 40001,
  "message": "用户名或密码错误",
  "errors": [
    { "field": "password", "detail": "密码长度需 ≥ 8" }
  ],
  "request_id": "req_8f3a9e2c"
}
```

### 错误码规范

| 范围 | 含义 |
|---|---|
| 0 | 成功 |
| 10xxx | 通用错误（10001 参数错误、10002 未授权） |
| 20xxx | 认证模块 |
| 30xxx | 课程模块 |
| 40xxx | 实训模块 |
| 50xxx | 考试模块 |
| 60xxx | AI 模块 |
| 90xxx | 系统错误（500/503） |

### HTTP 状态码

| 状态码 | 场景 |
|---|---|
| 200 | 成功 |
| 201 | 创建成功 |
| 204 | 删除成功（无返回体） |
| 400 | 请求参数错误 |
| 401 | 未认证 / 令牌失效 |
| 403 | 无权限 |
| 404 | 资源不存在 |
| 409 | 冲突（如重复提交） |
| 429 | 请求过多 |
| 500 | 服务器错误 |

### 认证

所有接口（除登录、注册、忘记密码）均要求：

```
Header: Authorization: Bearer <access_token>
```

### 分页

```
GET /api/xxx?page=1&page_size=20&sort=-created_at
```

响应：
```json
{
  "data": {
    "items": [...],
    "total": 325,
    "page": 1,
    "page_size": 20
  }
}
```

### 请求 ID / 追踪

所有请求生成 `X-Request-Id`，全链路透传。

---

## 1. 认证模块（/auth）

### POST /auth/register · 注册
```json
// 请求
{
  "phone": "13888888801",
  "sms_code": "284915",
  "invite_code": "2024158",
  "password": "My$ecurePwd123"
}
// 响应
{
  "user_id": 12345,
  "access_token": "eyJ...",
  "refresh_token": "eyJ...",
  "expires_in": 7200,
  "need_face_auth": true
}
```

### POST /auth/login · 登录
```json
// 请求
{
  "username": "student2024",
  "password": "xxx",
  "role": "student"          // student | teacher | admin
}
// 响应同上
```

### POST /auth/refresh · 刷新令牌
```json
{ "refresh_token": "..." }
```

### POST /auth/logout · 登出
### POST /auth/forgot-password · 找回密码
### POST /auth/verify-face · 提交人脸采集
### POST /auth/sms-code · 发送短信验证码
### GET /auth/me · 当前用户信息

```json
{
  "id": 12345,
  "username": "student2024",
  "role": "student",
  "real_name": "陈小明",
  "class": { "id": 1, "name": "2024 级 1 班" },
  "avatar_url": "https://...",
  "permissions": ["course:view", "exam:take"]
}
```

---

## 2. 用户模块（/users）

### GET /users · 用户列表（管理员）
查询参数：`role`、`college_id`、`class_id`、`status`、`keyword`

### GET /users/:id · 用户详情
### PUT /users/:id · 修改用户
### POST /users/batch-import · 批量导入（Excel）
### POST /users/:id/reset-password · 重置密码
### POST /users/:id/disable · 禁用账号

### GET /classes · 班级列表
### GET /classes/:id · 班级详情（含学生名单、学情）
### POST /classes · 创建班级
### GET /classes/:id/students · 班级学生
### GET /classes/:id/statistics · 班级统计

---

## 3. 课程模块（/courses）

### GET /courses · 课程列表（课程中心）
查询参数：`category`、`difficulty`、`teacher`、`keyword`、`status`（默认 published）

```json
{
  "items": [
    {
      "id": 1,
      "name": "云原生与容器技术",
      "cover": "https://...",
      "teacher": { "id": 8, "name": "王教授" },
      "category": "云计算",
      "difficulty": "advanced",
      "hours": 4.5,
      "lessons_count": 16,
      "students_count": 526,
      "rating": 4.9,
      "is_enrolled": true       // 当前用户是否已加入
    }
  ]
}
```

### GET /courses/:id · 课程详情
### POST /courses · 创建课程（教师/管理员）
### PUT /courses/:id · 修改课程
### POST /courses/:id/publish · 发布课程
### POST /courses/:id/archive · 归档课程
### DELETE /courses/:id · 删除课程

### POST /courses/:id/enroll · 加入课程（学生）
### GET /courses/:id/progress · 我的学习进度
### GET /courses/:id/chapters · 章节目录
### POST /courses/:id/chapters · 创建章节
### PUT /chapters/:id · 修改章节
### POST /chapters/:id/lessons · 创建课时
### PUT /lessons/:id · 修改课时
### DELETE /lessons/:id · 删除课时

### POST /lessons/:id/complete · 标记课时完成
### GET /lessons/:id/progress · 课时进度

### GET /courses/:id/reviews · 评价列表
### POST /courses/:id/reviews · 发布评价
### POST /reviews/:id/like · 点赞

---

## 4. 视频模块（/videos）

### POST /videos/upload-init · 初始化分片上传
```json
// 请求
{ "filename": "xxx.mp4", "size": 450000000, "md5": "..." }
// 响应
{
  "upload_id": "upld_8f3a",
  "chunk_size": 5242880,
  "chunks_total": 86,
  "upload_urls": ["https://minio/...?chunk=1", ...]
}
```

### POST /videos/upload-complete · 完成分片上传
### GET /videos/:id · 视频详情（含播放 URL 列表）
```json
{
  "id": 1,
  "title": "...",
  "duration": 1163,
  "cover_url": "...",
  "subtitles": [{"lang":"zh","url":"..."}],
  "sources": [
    { "quality": "1080p", "url": "https://cdn/.../1080p.m3u8", "bitrate": 4000000 },
    { "quality": "720p", "url": "..." },
    { "quality": "480p", "url": "..." }
  ]
}
```

### POST /videos/:id/progress · 上报播放进度
### GET /videos/:id/progress · 获取进度

---

## 5. 文档模块（/documents）

### POST /documents/upload
### GET /documents/:id
### POST /documents/:id/read-progress

---

## 6. 实训模块（/labs）

### 环境模板
### GET /lab/templates · 模板列表
### POST /lab/templates · 创建模板
### GET /lab/templates/:id
### PUT /lab/templates/:id
### DELETE /lab/templates/:id
### POST /lab/templates/:id/build-test · 试构建

### 拓扑
### GET /lab/topologies · 拓扑列表
### POST /lab/topologies · 创建拓扑
### GET /lab/topologies/:id
### PUT /lab/topologies/:id
### POST /lab/topologies/:id/export · 导出 YAML

### 实训会话（学生）
### POST /lab/sessions · 启动实训
```json
// 请求
{ "lesson_id": 123 }
// 响应
{
  "instance_id": "lab-3e9f2a",
  "status": "creating",
  "estimated_wait": 60
}
```

### GET /lab/sessions/:id · 查询实例状态
```json
{
  "status": "running",              // creating | running | stopped | failed
  "endpoints": {
    "terminal": "wss://.../terminal/lab-3e9f2a",
    "vnc": "wss://.../vnc/lab-3e9f2a",
    "preview": "https://5000-lab-3e9f2a.labs.edu.local"
  },
  "runtime_seconds": 2342,
  "remaining_seconds": 5458,
  "nodes": [
    { "name": "build-host", "status": "running", "cpu": 0.34, "memory_mb": 1234 }
  ]
}
```

### POST /lab/sessions/:id/stop · 结束实训
### POST /lab/sessions/:id/submit · 提交实训
```json
// 请求
{ "lesson_id": 123 }
// 响应
{
  "submission_id": 456,
  "auto_graded": false             // 后台异步评测
}
```

### GET /lab/submissions · 我的实训记录
### GET /lab/submissions/:id · 提交详情
### GET /lab/submissions/:id/reports · 实验报告

### WebSocket 终端
```
wss://.../terminal/{instance_id}?token=<jwt>
```
消息格式：
```json
// 输入
{"type":"input","data":"ls -la\n"}
// 输出
{"type":"output","data":"..."}
// 调整大小
{"type":"resize","cols":80,"rows":24}
```

### 实验报告
### POST /lab/reports · 创建/保存草稿
### PUT /lab/reports/:id · 更新
### POST /lab/reports/:id/submit · 提交
### GET /lab/reports/:id

### 自动评测
### POST /lab/submissions/:id/auto-grade · 触发评测
### GET /lab/submissions/:id/grade-result · 查询结果
```json
{
  "status": "completed",
  "score": 80,
  "max_score": 100,
  "test_cases": [
    { "name": "测试 1", "passed": true, "score": 10 },
    { "name": "测试 4", "passed": false, "score": 0, "error": "AssertionError: ..." }
  ],
  "log": "..."
}
```

---

## 7. 题库模块（/questions）

### GET /questions · 题库列表
查询参数：`type`、`difficulty`、`course_id`、`tags`、`keyword`

### GET /questions/:id
### POST /questions
### PUT /questions/:id
### DELETE /questions/:id

### POST /questions/import · 批量导入
multipart/form-data，返回解析后的校验结果：
```json
{
  "total": 128,
  "valid": 122,
  "errors": [
    { "row": "Sheet1/L45", "reason": "必填字段 correct_answer 为空" }
  ],
  "warnings": [...]
}
```

### POST /questions/import/commit · 确认导入
### POST /questions/export · 导出（异步）

### POST /questions/ai-generate · AI 出题
```json
// 请求
{
  "course_id": 1,
  "knowledge_points": ["Dockerfile", "镜像分层"],
  "question_types": ["single", "multi", "tf"],
  "difficulty_dist": { "easy": 3, "medium": 5, "hard": 2 },
  "tags": ["AI 生成", "2026 春"],
  "extra": "贴近企业场景"
}
// 响应（流式 SSE）
event: generate
data: { "progress": "3/10", "question": { ... } }

event: done
data: { "task_id": "gen_xxx", "total": 10 }
```

### POST /questions/batch-save · 批量存入
```json
{ "question_ids": [101, 102, ...], "action": "adopt" }
```

---

## 8. 试卷与考试模块（/papers, /exams）

### 试卷
### GET /papers · 试卷列表
### POST /papers · 创建试卷
### GET /papers/:id · 试卷详情
### PUT /papers/:id · 修改
### POST /papers/random-generate · 随机组卷

### 考试（管理端）
### GET /exams · 考试列表
### POST /exams · 创建考试
```json
{
  "name": "Python 期中",
  "paper_id": 12,
  "start_time": "2026-05-18T14:00:00Z",
  "end_time": "2026-05-18T15:30:00Z",
  "duration": 90,
  "late_allowed": 15,
  "anti_cheat": {
    "random_questions": true,
    "random_options": true,
    "screen_detection": true,
    "camera_monitor": true,
    "disable_copy": true,
    "ip_restriction": []
  },
  "participants": {
    "type": "class",
    "class_ids": [1, 2]
  }
}
```

### GET /exams/:id · 考试详情
### PUT /exams/:id · 修改（仅未开始时）
### DELETE /exams/:id · 作废
### POST /exams/:id/publish · 发布
### GET /exams/:id/monitor · 实时监控数据
```json
{
  "total_participants": 120,
  "entered": 116,
  "submitted": 74,
  "answering": 42,
  "alerts": [
    { "user_id": 19, "type": "screen_switch", "count": 3 }
  ],
  "submit_trend": [{ "minute": 0, "count": 0 }, ...]
}
```

### WebSocket 监控大屏
```
wss://.../exams/:id/monitor
推送:
{ "type": "new_submission", "user_id": 1 }
{ "type": "cheat_alert", "user_id": 19, "detail": "..." }
```

### GET /exams/:id/results · 成绩单（Excel 导出）
### GET /exams/:id/analysis · 题目分析

### 考试（学生端）
### GET /me/exams · 我的考试
查询参数：`status=ongoing|upcoming|ended|missed`

### POST /exams/:id/enter · 进入考试（考前说明确认）
```json
// 响应
{
  "session_id": 789,
  "paper": { "questions": [ ... ] },            // 随机后的题目
  "duration": 5400,                             // 秒
  "remaining": 5400,
  "started_at": "..."
}
```

### POST /sessions/:id/save-answer · 保存答题（自动保存）
```json
{ "question_id": 1, "answer": ["B"] }
```

### POST /sessions/:id/submit · 提交答卷
### GET /sessions/:id/result · 答卷结果
### POST /sessions/:id/cheat-event · 上报可疑行为
```json
{ "type": "screen_switch", "timestamp": "..." }
```

### 章节测验
### GET /quiz/:lesson_id · 获取章节测验
### POST /quiz/:lesson_id/submit · 提交答案（即时评分）

---

## 9. 批阅模块（/grading）

### GET /grading/tasks · 待批阅列表
查询参数：`type=lab|exam|report`、`course_id`、`class_id`

### GET /grading/tasks/:id · 待批详情
### POST /grading/tasks/:id/grade · 提交评分
```json
{
  "score": 88,
  "comment": "完成度高...",
  "rubric": {
    "purpose": 14,
    "steps": 22,
    "analysis": 20,
    "technical": 22,
    "formatting": 10
  },
  "annotations": [
    { "section": "steps", "text": "建议补充 .dockerignore" }
  ]
}
```

### POST /grading/tasks/:id/regrade · 重新评分

---

## 10. 学生画像（/profile）

### GET /me/profile · 我的画像
```json
{
  "dimensions": {
    "knowledge": 90,
    "practice": 85,
    "activity": 78
  },
  "courses": [
    { "id": 1, "name": "...", "mastery": 92 }
  ],
  "achievements": [ ... ],
  "updated_at": "..."
}
```

### GET /users/:id/profile · 查看学生画像（管理员/教师）
### GET /me/activities · 我的学习活动
### GET /me/study-heatmap · 学习热力图

---

## 11. 证书模块（/certificates）

### GET /me/certificates · 我的证书
### POST /certificates · 上传证书
```json
// multipart/form-data
{
  "name": "AWS Cloud Practitioner",
  "category": "professional",
  "issuer": "AWS",
  "issue_date": "2025-11-01",
  "cert_no": "...",
  "verify_url": "https://...",
  "file": <binary>
}
```

### PUT /certificates/:id · 修改
### DELETE /certificates/:id · 删除

### GET /admin/certificates/pending · 待审核列表
### POST /certificates/:id/approve · 通过审核
### POST /certificates/:id/reject · 拒绝审核

---

## 12. AI 网关（/ai）

### POST /ai/chat · 对话（流式 SSE）
```json
// 请求
{
  "conversation_id": 12,
  "message": "Dockerfile 层缓存如何生效？",
  "context": {
    "course_id": 1,
    "lesson_id": 34
  }
}
// SSE 响应
event: message
data: { "content": "Docker" }

event: message
data: { "content": " 的层缓存..." }

event: done
data: { "tokens_used": 156, "citations": [...] }
```

### GET /ai/conversations · 对话列表
### GET /ai/conversations/:id/messages · 对话详情
### DELETE /ai/conversations/:id · 删除对话

### POST /ai/env-workshop/generate · AI 环境工坊
```json
{
  "scene": "搭建 Flask + Redis 留言板",
  "tech_stack": ["python", "flask", "redis"],
  "resources": { "cpu": 2, "memory": 2, "disk": 10 },
  "goal": "完成增删查功能"
}
// 流式返回
event: dockerfile
data: { "content": "FROM python:3.11-slim..." }

event: compose
data: { "content": "..." }

event: guide
data: { "content": "# 实验指导..." }

event: done
data: { "task_id": "env_xxx" }
```

### POST /ai/env-workshop/:task_id/deploy · 部署为模板

### POST /ai/research/lesson-plan · 生成教案
### POST /ai/research/syllabus · 生成大纲
### POST /ai/research/review-paper · 申报书审查
### POST /ai/research/polish · 论文润色
### POST /ai/research/literature-review · 文献综述

---

## 13. 大屏（/dashboard）

### GET /dashboard/overview · 管理员概览
### WebSocket /dashboard/big-screen · 大屏实时数据
```
推送:
{ "type": "kpi", "data": { "online": 1459, "labs": 387, ... } }
{ "type": "new_session", "data": { ... } }
{ "type": "alert", "data": { "level": "high", ... } }
```

---

## 14. 通知（/notifications）

### GET /me/notifications · 我的通知
查询参数：`type`、`is_read`

### POST /notifications/:id/read · 标记已读
### POST /notifications/read-all · 全部已读
### GET /me/notification-settings · 通知偏好
### PUT /me/notification-settings · 修改偏好

---

## 15. 讨论区（/forum）

### GET /forum/threads · 帖子列表
### POST /forum/threads · 发帖
### GET /forum/threads/:id · 帖子详情
### POST /forum/threads/:id/replies · 回复
### POST /forum/threads/:id/like · 点赞
### POST /forum/replies/:id/accept · 标记最佳答案

---

## 16. 系统管理（/system）

### GET /system/settings · 系统配置（管理员）
### PUT /system/settings · 更新配置
### GET /system/ai-providers · AI 模型列表
### PUT /system/ai-providers/:id · 配置 AI 模型
### GET /system/audit-log · 审计日志
### GET /system/health · 健康检查（各服务）
### GET /system/metrics · 指标（Prometheus 格式）

---

## 限流规则

| 接口 | 限流 |
|---|---|
| /auth/login | 5 次/分钟/IP |
| /auth/sms-code | 1 次/60 秒/手机号 |
| /ai/chat | 20 次/分钟/用户 |
| /questions/ai-generate | 5 次/小时/用户 |
| /ai/env-workshop | 3 次/小时/用户 |
| 其他读接口 | 120 次/分钟/IP |
| 其他写接口 | 60 次/分钟/用户 |

---

## gRPC 接口（服务间）

示例 Proto 文件结构：
```proto
// course.proto
service CourseService {
  rpc GetCourse(GetCourseReq) returns (Course);
  rpc ListLessons(ListLessonsReq) returns (ListLessonsResp);
  rpc CheckEnrollment(CheckEnrollReq) returns (CheckEnrollResp);
}

// lab.proto
service LabService {
  rpc CreateInstance(CreateInstanceReq) returns (Instance);
  rpc GetInstance(GetInstanceReq) returns (Instance);
  rpc StopInstance(StopInstanceReq) returns (Empty);
}
```

---

## Webhook 与 Event（事件总线）

平台内部通过 Kafka 发布事件，部分事件也可对外 Webhook 通知（教务系统对接）。

| Event | Payload |
|---|---|
| `user.registered` | { user_id, role } |
| `course.enrolled` | { user_id, course_id } |
| `lesson.completed` | { user_id, lesson_id, course_id } |
| `lab.submitted` | { user_id, submission_id } |
| `exam.submitted` | { session_id, user_id, exam_id } |
| `cert.verified` | { cert_id, user_id } |
| `ai.called` | { service, tokens, user_id } |
