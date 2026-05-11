# 开发任务清单

本清单基于 25 个需求和 64 个原型页面生成，按 6 个 Phase 分阶段推进。每个任务都关联到具体需求编号（Req #）和原型页面，可直接对照开发。

**总预估工期**：13-18 周 · 4-6 人团队并行

## Phase 0 · 项目启动（1 周）

### 0.1 团队与分工
- [ ] 确定技术负责人、前端负责人、后端负责人、测试负责人
- [ ] 确定开发分支策略（建议 GitFlow：main / develop / feature/*）
- [ ] 搭建 Jira / GitHub Projects / 飞书多维表作为任务管理
- [ ] 每日站会（15 分钟）+ 每周 review 机制

### 0.2 开发环境与规范
- [ ] 搭建开发机 / 测试机 / 预发布 / 生产四套环境
- [ ] 统一 IDE 规范：EditorConfig、Prettier（前端）、gofmt + golangci-lint（后端）
- [ ] 前端约定：TypeScript 严格模式 + ESLint + Stylelint
- [ ] 后端约定：Go 1.22+ + Clean Architecture 分层（handler/service/repository）
- [ ] Commit 规范：约定式提交 `feat:` `fix:` `docs:` `refactor:`
- [ ] 代码 review 规范：每 PR 至少 1 人 approve

### 0.3 CI/CD
- [ ] GitHub Actions / GitLab CI 流水线
- [ ] 前端：lint → test → build → 部署到开发环境
- [ ] 后端：lint → test → build → 容器镜像 → 部署到 Kubernetes
- [ ] 自动化测试覆盖率门槛 ≥ 60%，核心模块 ≥ 80%

---

## Phase 1 · 基础设施与认证（2 周）

### 1.1 基础设施搭建
- [ ] **数据库选型**：PostgreSQL（主业务库）+ Redis（缓存/会话）+ MinIO（对象存储）
- [ ] **Docker Compose 开发环境**：一键启动全部依赖服务
- [ ] **Kubernetes 集群**（生产）：至少 3 节点，资源按实训需求预留
- [ ] **MQ 选型**：RabbitMQ / Kafka，用于异步任务（转码、批阅、AI 生成）
- [ ] **日志聚合**：ELK 或 Loki + Grafana
- [ ] **指标监控**：Prometheus + Grafana，暴露 `/metrics`
- [ ] **链路追踪**：Jaeger / Zipkin

### 1.2 后端脚手架（Go）
- [ ] 选用框架：Gin / go-zero / Kratos（推荐 go-zero 或 Kratos 支持微服务）
- [ ] 项目分层：`cmd/ internal/ pkg/ api/ docs/`
- [ ] 统一响应结构、错误码、日志中间件
- [ ] 数据库访问层：GORM / sqlx，生成 mock
- [ ] OpenAPI 3.0 文档自动生成（Swagger UI）
- [ ] 健康检查 `/health` + 就绪检查 `/ready`

### 1.3 前端脚手架
- [ ] Vite + React 18 + TypeScript（推荐，生态最成熟）
- [ ] 或 Vite + Vue 3 + TypeScript + Pinia
- [ ] UI 库：Ant Design 5 / Arco Design
- [ ] 状态管理：Zustand / Pinia
- [ ] 路由：React Router v6 / Vue Router v4
- [ ] 请求封装：axios + 拦截器（统一错误处理、token 刷新）
- [ ] 从原型的 `common.css` 抽取设计 token 到主题系统

### 1.4 认证与权限（Req 1）
**对应原型：** `login.html × 2`、`forgot.html`、`register.html`、`face-auth.html`

- [ ] 用户表设计：users、roles、permissions、user_sessions
- [ ] JWT + Refresh Token，访问令牌 2 小时，刷新令牌 7 天
- [ ] 登录接口：支持学生 / 管理员 / 教师三种角色
- [ ] 注册接口：手机验证码 + 邀请码校验 + 班级自动识别
- [ ] 忘记密码：短信 / 邮箱双通道 + 限流 + 验证码
- [ ] 连续 5 次失败锁定 30 分钟
- [ ] 密码强度校验：长度 8-64、字母+数字组合
- [ ] RBAC 权限模型：角色→权限→资源
- [ ] 接口路由中间件：JWT 校验 + 权限校验
- [ ] （选做）人脸采集 + 活体检测（对接第三方 SDK 或本地 MediaPipe）

---

## Phase 2 · 核心学习闭环（3 周）

### 2.1 视频服务（Req 2）
**对应原型：** `video.html`、`admin/video-upload.html`

- [ ] 视频存储：MinIO / 阿里云 OSS
- [ ] 转码服务：FFmpeg worker，异步任务队列消费
- [ ] 多码率输出：480p / 720p / 1080p / 原画
- [ ] 字幕识别：调用 Whisper 生成中文字幕
- [ ] 播放：HLS 协议流式播放
- [ ] 播放进度 API：秒级保存、断点续播
- [ ] 支持暂停、10 秒快进快退、倍速播放（0.5x ~ 2x）
- [ ] 播放失败重试 3 次
- [ ] 视频上传：分片上传 + 断点续传（tus / resumable.js）

### 2.2 文档服务（Req 3）
**对应原型：** `document.html`

- [ ] 文档存储：MinIO（原文件）+ 数据库元数据
- [ ] 格式支持：PDF（PDF.js 渲染）、Markdown（markdown-it）、富文本（TipTap）
- [ ] 文档内搜索：关键词高亮跳转
- [ ] 目录导航：自动生成 TOC
- [ ] 阅读位置记录（PDF 页码 / Markdown 章节 ID）
- [ ] 单文件 ≤ 50MB 限制

### 2.3 课程服务（Req 8、13、20）
**对应原型：** `course-list.html`、`course-design.html`、`course-catalog.html`、`course-detail.html`、`course-syllabus.html`、`course-reviews.html`、`course-faq.html`、`course-progress.html`、`lesson-editor.html`

**数据模型**
- [ ] courses（课程）：id、name、desc、category、teacher_id、status(draft/published/archived)
- [ ] chapters（章节）：id、course_id、order、title
- [ ] lessons（课时）：id、chapter_id、type、resource_type(single/topology/jupyter)、connection_types
- [ ] lesson_resources（课时资源）：video / doc / lab / quiz 关联

**API**
- [ ] CRUD：课程 / 章节 / 课时
- [ ] 课程结构：最多 50 章节，每章节最多 30 课时，每课最多 200 资源
- [ ] 发布校验：至少 1 课时且每课时 ≥ 1 资源
- [ ] 状态流转：draft → published → archived
- [ ] 删除保护：有学习进度时拒绝删除
- [ ] 学生端课程中心：按分类 / 难度 / 关键字筛选，最近更新排序
- [ ] 评价系统：评分 + 评论 + 教师回复 + 标签
- [ ] 常见问题：分类 + 搜索 + 投票
- [ ] 学习进度：视频秒级 + 课时完成 + 章节完成

---

## Phase 3 · 实训体系（4-5 周，核心亮点）

### 3.1 实训环境基础（Req 4、9）
**对应原型：** `lab-env.html`、`env-template-edit.html`、`lab-instance.html`、`lab.html`

**基础能力**
- [ ] 虚拟化方案：Docker-in-Docker 或 Kubernetes Pod 隔离
- [ ] 资源调度器：按学生 / 课时分配资源配额
- [ ] 环境模板管理：Dockerfile、docker-compose、资源配额、预装软件
- [ ] 模板编辑器：镜像选择 + 预装软件标签输入 + Dockerfile 自动生成
- [ ] 实例生命周期：创建（120s 内）/ 运行 / 停止 / 销毁（60s 内）
- [ ] 网络中断 15 分钟内保留会话
- [ ] 超时自动回收 + 10 分钟确认窗口
- [ ] 资源使用率超 80% 告警（CPU / 内存 / 磁盘）

**学生端**
- [ ] Web 终端：xterm.js + WebSocket
- [ ] VNC 桌面：noVNC + websockify
- [ ] Web 浏览器预览：反向代理学生容器端口
- [ ] 实训提交：操作记录 + 环境快照

### 3.2 实验拓扑（Req 19）
**对应原型：** `topology-list.html`、`topology-edit.html`

- [ ] 拓扑数据模型：nodes + edges + connection_types
- [ ] 可视化编辑器：React Flow / Vue Flow 实现拖拽
- [ ] 节点类型：服务器 / 数据库 / 路由器 / 客户端 / 防火墙 / Kali / 靶机
- [ ] 连接类型：内网直连 / 路由转发 / 公网暴露
- [ ] 拓扑部署：按定义并行创建所有节点 + 建立 overlay 网络
- [ ] 节点切换：保留其他节点会话不中断
- [ ] YAML 导入导出
- [ ] 拓扑模板库（用户要求的场景：Web 渗透靶场、微服务、Ansible、OSPF、K8s）

### 3.3 Jupyter 实验（Req 23、24）
**对应原型：** `jupyter-lab.html`

- [ ] JupyterLab 镜像构建（Python 3.11 + pandas + scikit-learn + PyTorch + TensorFlow）
- [ ] Notebook 自动保存（30 秒）
- [ ] 工作区持久化 24 小时
- [ ] 摄像头/麦克风权限代理：WebRTC 桥接到容器
- [ ] 自定义依赖包：教师可在课程配置 requirements.txt
- [ ] AI 实验模板：人脸识别、语音识别、图像分类、物体检测

### 3.4 实验报告（Req 14）
**对应原型：** `lab-report.html`、`admin/report-review.html`

- [ ] 报告数据模型：6 个板块（目的/环境/步骤/结果/问题/总结）
- [ ] 富文本编辑器：TipTap + 自定义扩展
- [ ] 插入终端截图：从实训回放一键导入
- [ ] 30 秒自动保存草稿
- [ ] docx 模板下载 / 上传
- [ ] 批阅页：并排展示报告与实训操作记录
- [ ] 段落级批注：教师可在报告任一位置添加评论
- [ ] 5 维度评分模型

### 3.5 自动评测（Req 25）
**对应原型：** `student/auto-grade.html`

- [ ] 评测引擎：基于 Docker 沙箱隔离执行
- [ ] 测试用例类型：Notebook 单元输出 / 函数返回值 / Shell 退出码
- [ ] 执行超时：单用例 30 秒
- [ ] 流式返回进度：WebSocket 推送
- [ ] 评分规则：每用例分值 + 及格分
- [ ] 结果展示：通过用例 / 失败输出 diff / 错误堆栈
- [ ] 提交模式：允许多次 / 锁定次数
- [ ] 人工复核：教师可调整自动分（需填写原因）

### 3.6 实验批阅（Req 10）
**对应原型：** `admin/grading.html`、`admin/report-review.html`

- [ ] 待批阅队列（按提交时间）
- [ ] 批阅页：三栏（列表 / 详情 / 评分表单）
- [ ] 评分字段：0-100 整数 + 2000 字评语
- [ ] 历史评分保留（重新评分时）
- [ ] 筛选：课程 / 班级 / 提交时间
- [ ] 每页 20 条分页

---

## Phase 4 · 题库 · 试卷 · 考试（3 周）

### 4.1 题库（Req 11）
**对应原型：** `question-bank.html`、`question-edit.html`、`question-import.html`

- [ ] 题目模型：6 种题型、难度、标签（最多 10）、知识点、分值、课程
- [ ] 编辑器：富文本 + 代码块 + 公式 + 表格
- [ ] 编程题：起始代码 + 测试用例（公开/隐藏）
- [ ] 组合筛选：题型 / 难度 / 课程 / 标签 / 关键字（3 秒内响应）
- [ ] 批量导入：Excel / Word / JSON（单次 1000 题）
- [ ] 导入校验：错误条目跳过 + 明细返回
- [ ] 导入重复检测（相似度 ≥ 90% 标记）
- [ ] 批量导出：筛选结果 → Excel / JSON
- [ ] 引用保护：已被进行中考试引用的题目禁止删除

### 4.2 试卷（Req 12）
**对应原型：** `paper-list.html`、`paper-edit.html`

- [ ] 手动组卷：从题库选题 + 分值调整
- [ ] 随机组卷：按题型/难度/标签条件抽取
- [ ] 预览后调整
- [ ] 总分校验：题目总分 = 试卷总分
- [ ] 试卷版本管理（历史版本）

### 4.3 考试管理（Req 12）
**对应原型：** `exam-list.html`、`exam-create.html`、`exam-monitor.html`、`exam-result.html`

- [ ] 考试配置：关联试卷 / 开始时间 / 结束时间 / 时长 / 防作弊
- [ ] 参考学生：班级 / 学生名单 / Excel 导入
- [ ] 考试状态流转：草稿 → 未开始 → 进行中 → 已结束
- [ ] 实时监控：学生网格 + 答题进度 + 防作弊告警
- [ ] 自动阅卷：客观题 + 编程题（测试用例）
- [ ] 主观题进入 Grading_Service 队列
- [ ] 成绩汇总：分数段分布 + 题目正确率 + 排名
- [ ] Excel 导出：成绩单 + 题目分析
- [ ] 作废考试：填写原因 + 不计入画像

### 4.4 学生考试（Req 7、15）
**对应原型：** `exam.html`、`exam-prepare.html`、`score-report.html`、`chapter-quiz.html`、`quiz-result.html`、`my-exams.html`

- [ ] 考前说明页：规则 + 权限检查 + 倒计时
- [ ] 答题页：选择 / 填空 / 简答 / 编程
- [ ] 每 60 秒自动保存进度
- [ ] 倒计时归零自动提交
- [ ] 网络中断恢复：恢复最近保存
- [ ] 防作弊：随机题序 / 随机选项 / 切屏检测 / 摄像头监考 / 禁复制 / IP 限制
- [ ] 答题卡导航 + 标记功能
- [ ] 成绩单页：错题分析 + 学习建议 + 班级排名
- [ ] 章节测验：即时评分 + 错题跳转视频
- [ ] 我的考试记录：进行中 / 即将开始 / 已完成 / 缺考

---

## Phase 5 · AI 能力（2-3 周）

### 5.1 AI 助手（Req 6）
**对应原型：** `ai-assistant.html`

- [ ] 接入 DeepSeek API（带 Fallback 到通义千问 / Kimi）
- [ ] 课程上下文：自动拼接当前课程 / 章节 / 实训信息
- [ ] 单次提问 2000 字符上限
- [ ] 10 秒超时返回
- [ ] 流式输出（SSE）
- [ ] 对话历史：最近 100 条，按课程筛选
- [ ] 内容安全审核（避免越权回答）
- [ ] 引用来源展示

### 5.2 AI 出题（Req 17）
**对应原型：** `admin/ai-question.html`

- [ ] 配置表单：课程 / 知识点 / 题型 / 难度分布
- [ ] 调用 DeepSeek 批量生成（单次 20 题）
- [ ] 流式进度展示
- [ ] 审核页：每题可编辑 + 采用 / 弃用
- [ ] 批量入库 + "AI 辅助生成"溯源标签
- [ ] 相似题扩展
- [ ] 历史记录 50 条

### 5.3 AI 环境工坊（Req 18）
**对应原型：** `admin/ai-env.html`

- [ ] 自然语言描述 → Dockerfile + docker-compose + 指导书
- [ ] 流式四阶段进度（分析 → Dockerfile → Compose → 指导书）
- [ ] 在线编辑 + 语法校验
- [ ] 试构建：沙箱构建 + 失败自动修复建议
- [ ] 一键部署为环境模板
- [ ] 场景模板库
- [ ] 历史记录 30 条

### 5.4 教学科研助手（Req 22）
**对应原型：** `admin/research-assistant.html`

- [ ] 六大场景工作台
- [ ] 教案生成：章节 + 学时 + 授课对象 → 结构化教案
- [ ] 课程大纲：从零生成 + 基于现有优化
- [ ] 实验项目设计 + 跳转到 AI 环境工坊
- [ ] 申报书审查：6 维度评分 + 段落建议
- [ ] 论文润色：中英文 + 3 种风格
- [ ] 文献综述：DOI / BibTeX 导入
- [ ] 敏感信息自动脱敏
- [ ] Prompt 模板库

---

## Phase 6 · 数据洞察与扩展（2 周）

### 6.1 学生画像（Req 5）
**对应原型：** `student/profile.html`

- [ ] 行为数据采集（30 分钟内）：视频时长 / 文档页数 / 实训状态 / 考试得分
- [ ] 评分计算规则：
  - 知识掌握度 = 考试成绩 × 0.7 + 文档阅读 × 0.3
  - 实践能力 = 实训完成数 × 0.6 + 实训评分 × 0.4 + 证书加成
  - 学习活跃度 = 视频时长 + 近 30 天学习天数
- [ ] 雷达图展示（3 维度，0-100 分）
- [ ] 24 小时内更新
- [ ] 数据不足展示 0 分 + 提示

### 6.2 证书与获奖（Req 16）
**对应原型：** `certificates.html`、`cert-review.html`

- [ ] 证书上传：10MB 文件 + 元数据
- [ ] 职业证书 / 竞赛获奖两类
- [ ] 级别字段（国家级/省级/校级 + 一等奖/二等奖/三等奖）
- [ ] 审核流程：待审核 → 已认证 / 已拒绝
- [ ] 画像加成：职业证书 +2 分（上限 10）、竞赛 +8/+5/+3（上限 20）
- [ ] 时间轴展示
- [ ] 导出 PDF 清单

### 6.3 实验大屏（Req 21）
**对应原型：** `admin/dashboard-big.html`

- [ ] 全屏深色 + 霓虹动效
- [ ] 4 大 KPI：在线学生 / 实训 / AI 调用 / 完成课时
- [ ] 10 秒自动刷新（WebSocket）
- [ ] 学院在线分布柱状图
- [ ] 学习时长趋势折线
- [ ] AI 时序柱状图
- [ ] 实时会话滚动
- [ ] 告警弹窗
- [ ] 底部动态跑马灯
- [ ] 多视图轮播
- [ ] 一键截图导出

### 6.4 讨论区（扩展）
**对应原型：** `student/discussion.html`

- [ ] 分类（提问 / 经验 / BUG / 公告 / 求职）
- [ ] 发帖 + 回复 + 楼中楼
- [ ] 教师置顶 / 精华标记
- [ ] 已解决标记
- [ ] 活跃榜 + 热门标签
- [ ] 积分系统（优质回答加分）

### 6.5 系统管理
**对应原型：** `admin/user-list.html`、`class-list.html`、`class-detail.html`、`system-settings.html`、`notifications.html`

- [ ] 用户管理：学生 / 教师 / 管理员 / 班级
- [ ] 批量导入学生（Excel）
- [ ] 班级管理：学情预警 + 学霸榜 + 课程进度
- [ ] 系统设置：AI Key / 存储 / 实训资源 / 安全 / 通知 / 集成
- [ ] 通知服务：站内 + 邮件 + 短信 + 企业微信
- [ ] 审计日志

---

## Phase 7 · 测试、上线、运维（2 周）

### 7.1 测试
- [ ] 单元测试：核心业务逻辑覆盖 ≥ 80%
- [ ] 集成测试：关键 API 全覆盖
- [ ] E2E 测试：Playwright / Cypress 覆盖核心流程
  - 登录 → 选课 → 学习 → 实训 → 考试 → 看成绩
  - 教师：创建课程 → 发布考试 → 批阅
- [ ] 性能测试：Locust / k6 压测
  - 首页并发 1000 QPS
  - 视频并发 500 路
  - 实训实例创建 100 并发
- [ ] 安全测试：OWASP Top 10、XSS、CSRF、SQL 注入
- [ ] 兼容性测试：Chrome / Safari / Firefox / Edge

### 7.2 上线准备
- [ ] 灰度发布方案（按班级逐步放量）
- [ ] 回滚预案（数据库 / 镜像版本）
- [ ] 容量评估：按 3000 学生预估 CPU / 内存 / 存储
- [ ] 备份策略：数据库每日全量 + binlog，对象存储跨区域复制
- [ ] 运维文档：部署手册 / 故障排查 / 监控告警 Runbook
- [ ] 用户文档：学生使用手册 + 教师使用手册

### 7.3 运营
- [ ] 首批试点：1 个学院 / 3 个班级
- [ ] 收集反馈 + 快速迭代
- [ ] 全量推广（按 2-4 周节奏逐学院推广）

---

## 开发优先级建议

**MVP（最小可用产品，6-8 周）**：
Phase 0 + 1 + 2 + 部分 3（单机实训） + 部分 4（客观题考试） → 足以让学生完成基础学习闭环

**V1.0（完整版，12-15 周）**：
MVP + Phase 3（拓扑/Jupyter/实验报告/自动评测） + Phase 4（完整考试）→ 平台核心价值完整

**V1.5（AI 增强，17-19 周）**：
V1.0 + Phase 5（全部 AI 能力） + Phase 6（画像/证书/大屏）

**V2.0（生态化）**：
教师视图专属、移动端 APP、深色模式、多语言、开放 API

---

## 任务依赖关系

```
Phase 0 (基建)
    ↓
Phase 1 (认证)
    ↓
Phase 2 (核心学习) ── Phase 3 (实训体系) ── Phase 4 (考试)
    ↓                       ↓                       ↓
         Phase 5 (AI 能力) ──┴──── Phase 6 (数据洞察)
                                        ↓
                                   Phase 7 (测试上线)
```

Phase 2、3、4 可以并行推进（不同团队），共享 Phase 1 的基础。

---

## 团队分工建议（6 人）

| 角色 | 数量 | 负责 Phase |
|---|---|---|
| 技术负责人 | 1 | 架构 / 方案评审 / 0+7 |
| 后端工程师 | 2 | Phase 1 / 2 / 3 / 4（各 Service 分配） |
| 前端工程师 | 2 | 全部 Phase 的前端，按页面分配 |
| DevOps | 1 | Phase 0 / 实训基础设施 / Phase 7 |

## 关键风险点

1. **实训环境稳定性** — 容器化实训在高并发下的资源隔离和回收是最大挑战，建议 DevOps 提前 POC
2. **AI API 成本控制** — 设置月度调用预算 + 内容审核 + 本地缓存相似请求
3. **视频转码性能** — 建议引入专门的转码节点（GPU 加速）
4. **考试并发** — 大型考试 1000+ 并发的防作弊录像存储和审计
5. **数据合规** — 学生人脸、身份证等敏感信息的加密存储与访问审计
