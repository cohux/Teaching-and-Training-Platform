# 数据库 Schema 设计

基于 PostgreSQL 16，使用微服务按 Schema 隔离策略。同一数据库实例，每个微服务独立的 Schema。

## 通用约定

- 主键：`id BIGSERIAL` 或 `UUID`（分布式场景）
- 软删除：`deleted_at TIMESTAMP`（需要审计的表）
- 审计字段：`created_at`、`updated_at`、`created_by`、`updated_by`
- 枚举：PostgreSQL ENUM 或 VARCHAR + CHECK 约束
- 字符串：VARCHAR 明确长度；长文本用 TEXT
- JSON 字段：JSONB（支持索引）
- 时间：TIMESTAMP WITH TIME ZONE（统一 UTC 存储）

---

## Schema 1：auth（认证）

### users（用户）
```sql
CREATE TABLE auth.users (
  id            BIGSERIAL PRIMARY KEY,
  uid           VARCHAR(32) UNIQUE NOT NULL,        -- 对外展示 ID
  username      VARCHAR(64) UNIQUE NOT NULL,
  password_hash VARCHAR(128) NOT NULL,              -- bcrypt
  email         VARCHAR(128),
  phone         VARCHAR(20),
  real_name     VARCHAR(32),                        -- 加密存储
  id_card       VARCHAR(128),                       -- 加密存储
  avatar_url    TEXT,
  role          VARCHAR(20) NOT NULL,               -- student | teacher | admin
  status        VARCHAR(20) DEFAULT 'active',       -- active | locked | disabled
  failed_count  INT DEFAULT 0,
  locked_until  TIMESTAMPTZ,
  last_login_at TIMESTAMPTZ,
  last_login_ip INET,
  face_verified BOOLEAN DEFAULT false,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_users_email ON auth.users(email);
CREATE INDEX idx_users_phone ON auth.users(phone);
CREATE INDEX idx_users_role ON auth.users(role);
```

### user_sessions（会话）
```sql
CREATE TABLE auth.user_sessions (
  id            BIGSERIAL PRIMARY KEY,
  user_id       BIGINT NOT NULL REFERENCES auth.users(id),
  refresh_token VARCHAR(256) NOT NULL,
  device        VARCHAR(64),                        -- PC / Mobile / Web
  user_agent    TEXT,
  ip            INET,
  expires_at    TIMESTAMPTZ NOT NULL,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_sessions_user ON auth.user_sessions(user_id);
CREATE INDEX idx_sessions_token ON auth.user_sessions(refresh_token);
```

### permissions / roles（RBAC）
```sql
CREATE TABLE auth.permissions (
  id      BIGSERIAL PRIMARY KEY,
  code    VARCHAR(64) UNIQUE NOT NULL,              -- course:create
  name    VARCHAR(64) NOT NULL,
  module  VARCHAR(32) NOT NULL                      -- course | exam | lab
);

CREATE TABLE auth.role_permissions (
  role        VARCHAR(20) NOT NULL,
  permission_id BIGINT NOT NULL REFERENCES auth.permissions(id),
  PRIMARY KEY (role, permission_id)
);
```

---

## Schema 2：user（用户档案）

### student_profiles（学生）
```sql
CREATE TABLE user_profile.student_profiles (
  user_id        BIGINT PRIMARY KEY,
  student_no     VARCHAR(32) UNIQUE NOT NULL,       -- 学号
  college_id     BIGINT,
  major          VARCHAR(64),
  class_id       BIGINT,
  grade          VARCHAR(16),                       -- 2024
  enrollment_year INT,
  bio            TEXT,
  updated_at     TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_student_class ON user_profile.student_profiles(class_id);
```

### teacher_profiles（教师）
```sql
CREATE TABLE user_profile.teacher_profiles (
  user_id     BIGINT PRIMARY KEY,
  teacher_no  VARCHAR(32) UNIQUE,
  title       VARCHAR(32),                          -- 教授 / 副教授 / 讲师
  college_id  BIGINT,
  department  VARCHAR(64),
  bio         TEXT
);
```

### colleges / classes
```sql
CREATE TABLE user_profile.colleges (
  id   BIGSERIAL PRIMARY KEY,
  name VARCHAR(64) NOT NULL,
  code VARCHAR(16) UNIQUE
);

CREATE TABLE user_profile.classes (
  id           BIGSERIAL PRIMARY KEY,
  name         VARCHAR(64) NOT NULL,
  college_id   BIGINT NOT NULL REFERENCES user_profile.colleges(id),
  major        VARCHAR(64),
  grade        VARCHAR(16),
  head_teacher_id BIGINT,                           -- 班主任
  student_count INT DEFAULT 0,
  created_at   TIMESTAMPTZ DEFAULT NOW()
);
```

---

## Schema 3：course（课程）

### courses
```sql
CREATE TABLE course.courses (
  id            BIGSERIAL PRIMARY KEY,
  code          VARCHAR(32) UNIQUE NOT NULL,        -- CS-2024-001
  name          VARCHAR(100) NOT NULL,
  description   TEXT,
  cover_url     TEXT,
  category_id   BIGINT,
  difficulty    VARCHAR(16),                        -- entry | advanced | expert
  teacher_id    BIGINT NOT NULL,
  status        VARCHAR(20) DEFAULT 'draft',        -- draft | published | archived
  total_hours   NUMERIC(5,2),
  published_at  TIMESTAMPTZ,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_courses_status ON course.courses(status);
CREATE INDEX idx_courses_teacher ON course.courses(teacher_id);
```

### chapters
```sql
CREATE TABLE course.chapters (
  id         BIGSERIAL PRIMARY KEY,
  course_id  BIGINT NOT NULL REFERENCES course.courses(id),
  title      VARCHAR(128) NOT NULL,
  description TEXT,
  order_num  INT NOT NULL,
  quiz_config JSONB,                                -- 章节测验配置
  UNIQUE(course_id, order_num)
);
```

### lessons
```sql
CREATE TABLE course.lessons (
  id          BIGSERIAL PRIMARY KEY,
  chapter_id  BIGINT NOT NULL REFERENCES course.chapters(id),
  title       VARCHAR(128) NOT NULL,
  type        VARCHAR(20) NOT NULL,                 -- video | doc | lab | quiz | exam
  duration    INT,                                  -- 秒
  order_num   INT NOT NULL,
  is_required BOOLEAN DEFAULT true,
  -- 实训课时字段
  resource_type     VARCHAR(20),                    -- single | topology | jupyter
  env_template_id   BIGINT,
  topology_id       BIGINT,
  connection_types  JSONB,                          -- ['terminal','vnc','web','jupyter']
  auto_grader_enabled BOOLEAN DEFAULT false,
  report_required     BOOLEAN DEFAULT false,
  max_attempts        INT,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_lessons_chapter ON course.lessons(chapter_id);
```

### lesson_resources（课时资源关联）
```sql
CREATE TABLE course.lesson_resources (
  id        BIGSERIAL PRIMARY KEY,
  lesson_id BIGINT NOT NULL,
  kind      VARCHAR(20) NOT NULL,                   -- video | doc | code
  ref_id    BIGINT NOT NULL,                        -- 指向 videos/docs 等
  order_num INT DEFAULT 1
);
```

### course_enrollments（学习关系）
```sql
CREATE TABLE course.course_enrollments (
  id          BIGSERIAL PRIMARY KEY,
  user_id     BIGINT NOT NULL,
  course_id   BIGINT NOT NULL,
  enrolled_at TIMESTAMPTZ DEFAULT NOW(),
  progress    NUMERIC(5,2) DEFAULT 0,
  completed_at TIMESTAMPTZ,
  UNIQUE(user_id, course_id)
);
CREATE INDEX idx_enroll_user ON course.course_enrollments(user_id);
```

### lesson_progress（课时进度）
```sql
CREATE TABLE course.lesson_progress (
  id            BIGSERIAL PRIMARY KEY,
  user_id       BIGINT NOT NULL,
  lesson_id     BIGINT NOT NULL,
  course_id     BIGINT NOT NULL,
  status        VARCHAR(20),                        -- not_started | in_progress | completed
  progress      NUMERIC(5,2) DEFAULT 0,
  position      INT,                                -- 视频秒数 / 文档章节 ID
  time_spent    INT DEFAULT 0,                      -- 累计秒
  completed_at  TIMESTAMPTZ,
  updated_at    TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, lesson_id)
);
CREATE INDEX idx_progress_user ON course.lesson_progress(user_id);
```

### course_reviews（评价）
```sql
CREATE TABLE course.course_reviews (
  id          BIGSERIAL PRIMARY KEY,
  course_id   BIGINT NOT NULL,
  user_id     BIGINT NOT NULL,
  rating      INT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  content     TEXT,
  tags        TEXT[],
  anonymous   BOOLEAN DEFAULT false,
  likes_count INT DEFAULT 0,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, course_id)
);
```

---

## Schema 4：video（视频）

### videos
```sql
CREATE TABLE video.videos (
  id             BIGSERIAL PRIMARY KEY,
  title          VARCHAR(128) NOT NULL,
  description    TEXT,
  duration       INT,                               -- 秒
  cover_url      TEXT,
  original_url   TEXT,                              -- MinIO 原文件
  status         VARCHAR(20) DEFAULT 'uploading',   -- uploading | transcoding | ready | failed
  transcode_info JSONB,                             -- 多码率结果
  subtitle_url   TEXT,                              -- WebVTT
  file_size      BIGINT,
  uploaded_by    BIGINT,
  created_at     TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE video.video_hls (
  video_id     BIGINT NOT NULL,
  quality      VARCHAR(16),                          -- 480p | 720p | 1080p
  m3u8_url     TEXT,
  bitrate      INT,
  PRIMARY KEY (video_id, quality)
);

CREATE TABLE video.watch_progress (
  user_id     BIGINT NOT NULL,
  video_id    BIGINT NOT NULL,
  position    INT DEFAULT 0,                         -- 秒
  play_count  INT DEFAULT 0,
  completed   BOOLEAN DEFAULT false,
  last_seen_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (user_id, video_id)
);
```

---

## Schema 5：doc（文档）

```sql
CREATE TABLE doc.documents (
  id            BIGSERIAL PRIMARY KEY,
  title         VARCHAR(128) NOT NULL,
  format        VARCHAR(16) NOT NULL,                -- pdf | markdown | richtext
  content_url   TEXT,                                -- MinIO
  content       TEXT,                                -- Markdown/富文本直接存储
  file_size     BIGINT,
  page_count    INT,
  uploaded_by   BIGINT,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE doc.read_progress (
  user_id  BIGINT NOT NULL,
  doc_id   BIGINT NOT NULL,
  position VARCHAR(64),                              -- 页码 or 章节ID
  read_pages INT DEFAULT 0,
  last_read_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (user_id, doc_id)
);
```

---

## Schema 6：lab（实训）

### env_templates（环境模板）
```sql
CREATE TABLE lab.env_templates (
  id             BIGSERIAL PRIMARY KEY,
  name           VARCHAR(64) UNIQUE NOT NULL,
  description    TEXT,
  category       VARCHAR(32),
  base_image     VARCHAR(128) NOT NULL,
  dockerfile     TEXT,
  compose_yaml   TEXT,
  startup_script TEXT,
  pre_install    JSONB,                              -- 软件列表
  cpu_limit      NUMERIC(4,1),
  memory_limit   INT,                                -- MB
  disk_limit     INT,                                -- GB
  gpu_enabled    BOOLEAN DEFAULT false,
  connection_types JSONB,
  visibility     VARCHAR(20) DEFAULT 'public',       -- public | college | private
  owner_id       BIGINT,
  created_at     TIMESTAMPTZ DEFAULT NOW()
);
```

### topologies（实验拓扑）
```sql
CREATE TABLE lab.topologies (
  id          BIGSERIAL PRIMARY KEY,
  name        VARCHAR(64) NOT NULL,
  description TEXT,
  category    VARCHAR(32),
  nodes       JSONB NOT NULL,                        -- 节点列表
  edges       JSONB NOT NULL,                        -- 连接列表
  total_cpu   NUMERIC(4,1),
  total_mem   INT,
  status      VARCHAR(20) DEFAULT 'draft',
  owner_id    BIGINT,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);
```

### lab_instances（运行实例）
```sql
CREATE TABLE lab.lab_instances (
  id              BIGSERIAL PRIMARY KEY,
  instance_code   VARCHAR(32) UNIQUE,                -- lab-3e9f2a
  user_id         BIGINT NOT NULL,
  lesson_id       BIGINT,
  template_id     BIGINT,
  topology_id     BIGINT,
  status          VARCHAR(20),                       -- creating | running | stopped | failed
  k8s_namespace   VARCHAR(64),
  pods            JSONB,                             -- Pod 名称列表
  endpoints       JSONB,                             -- WebSocket URL
  started_at      TIMESTAMPTZ,
  ended_at        TIMESTAMPTZ,
  runtime_seconds INT DEFAULT 0,
  resource_usage  JSONB,                             -- 最后一次资源快照
  created_at      TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_labs_user ON lab.lab_instances(user_id);
CREATE INDEX idx_labs_status ON lab.lab_instances(status);
```

### lab_submissions（实训提交）
```sql
CREATE TABLE lab.lab_submissions (
  id             BIGSERIAL PRIMARY KEY,
  user_id        BIGINT NOT NULL,
  lesson_id      BIGINT NOT NULL,
  instance_id    BIGINT,
  attempt_no     INT DEFAULT 1,                      -- 第几次提交
  operation_log  JSONB,                              -- 命令历史
  files_snapshot TEXT,                               -- MinIO 路径
  auto_score     NUMERIC(5,2),
  auto_result    JSONB,                              -- 测试用例结果
  final_score    NUMERIC(5,2),                       -- 人工调整后
  graded_by      BIGINT,
  grading_note   TEXT,
  status         VARCHAR(20),                        -- pending | auto_graded | graded
  submitted_at   TIMESTAMPTZ DEFAULT NOW(),
  graded_at      TIMESTAMPTZ
);
CREATE INDEX idx_sub_user ON lab.lab_submissions(user_id, submitted_at DESC);
```

### lab_reports（实验报告）
```sql
CREATE TABLE lab.lab_reports (
  id            BIGSERIAL PRIMARY KEY,
  submission_id BIGINT NOT NULL REFERENCES lab.lab_submissions(id),
  purpose       TEXT,                                -- 实验目的
  environment   TEXT,                                -- 实验环境
  steps         TEXT,                                -- 实验步骤
  results       TEXT,                                -- 实验结果
  issues        TEXT,                                -- 问题与分析
  summary       TEXT,                                -- 总结
  auto_saved_at TIMESTAMPTZ,
  submitted_at  TIMESTAMPTZ,
  version       INT DEFAULT 1,
  annotations   JSONB                                -- 教师批注
);
```

### auto_grader_cases（评测用例）
```sql
CREATE TABLE lab.auto_grader_cases (
  id          BIGSERIAL PRIMARY KEY,
  lesson_id   BIGINT NOT NULL,
  name        VARCHAR(128),
  script_type VARCHAR(20),                           -- pytest | junit | shell
  input_data  TEXT,
  expected    TEXT,
  score       NUMERIC(5,2) NOT NULL,
  is_public   BOOLEAN DEFAULT true,
  order_num   INT DEFAULT 0
);
```

---

## Schema 7：question（题库）

```sql
CREATE TABLE question.questions (
  id          BIGSERIAL PRIMARY KEY,
  stem        TEXT NOT NULL,                         -- 题干（富文本）
  type        VARCHAR(20) NOT NULL,                  -- single | multi | tf | blank | essay | code
  options     JSONB,                                 -- [{label:A, content:...}]
  correct_answer JSONB,                              -- ['A'] / ['A','B'] / '答案文本'
  explanation TEXT,
  difficulty  VARCHAR(16) NOT NULL,                  -- easy | medium | hard
  score       INT NOT NULL DEFAULT 4,
  course_id   BIGINT,
  knowledge   VARCHAR(64),                           -- 知识点
  tags        TEXT[],
  source      VARCHAR(20) DEFAULT 'manual',          -- manual | ai | import
  source_meta JSONB,                                 -- AI 生成时的 prompt
  creator_id  BIGINT,
  usage_count INT DEFAULT 0,                         -- 被引用次数
  correct_rate NUMERIC(5,2),                         -- 历史正确率
  avg_time    INT,                                   -- 平均用时秒
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_q_type_diff ON question.questions(type, difficulty);
CREATE INDEX idx_q_course ON question.questions(course_id);
CREATE INDEX idx_q_tags ON question.questions USING GIN(tags);

CREATE TABLE question.code_test_cases (
  id          BIGSERIAL PRIMARY KEY,
  question_id BIGINT NOT NULL REFERENCES question.questions(id),
  input_data  TEXT,
  expected    TEXT,
  is_public   BOOLEAN DEFAULT true,
  score       INT
);
```

---

## Schema 8：exam（试卷与考试）

### papers（试卷）
```sql
CREATE TABLE exam.papers (
  id          BIGSERIAL PRIMARY KEY,
  name        VARCHAR(128) NOT NULL,
  course_id   BIGINT,
  total_score INT NOT NULL,
  duration    INT NOT NULL,                          -- 分钟
  difficulty_dist JSONB,                             -- {easy:40,medium:35,hard:25}
  strategy    VARCHAR(20),                           -- manual | random
  strategy_config JSONB,
  status      VARCHAR(20) DEFAULT 'draft',
  creator_id  BIGINT,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE exam.paper_questions (
  id          BIGSERIAL PRIMARY KEY,
  paper_id    BIGINT NOT NULL,
  question_id BIGINT NOT NULL,
  section     VARCHAR(32),                           -- 一、单选题
  order_num   INT NOT NULL,
  score       INT NOT NULL,                          -- 该题在本卷分值
  UNIQUE(paper_id, order_num)
);
```

### exams（考试实例）
```sql
CREATE TABLE exam.exams (
  id            BIGSERIAL PRIMARY KEY,
  name          VARCHAR(128) NOT NULL,
  course_id     BIGINT,
  paper_id      BIGINT NOT NULL,
  type          VARCHAR(20),                         -- midterm | final | quiz | chapter_quiz
  start_time    TIMESTAMPTZ,
  end_time      TIMESTAMPTZ,
  duration      INT,                                 -- 分钟
  late_allowed  INT DEFAULT 15,                      -- 迟到允许分钟
  anti_cheat    JSONB,                               -- 防作弊配置
  status        VARCHAR(20) DEFAULT 'draft',         -- draft | upcoming | ongoing | ended
  participant_config JSONB,                          -- 参考学生配置
  creator_id    BIGINT,
  published_at  TIMESTAMPTZ,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE exam.exam_participants (
  id           BIGSERIAL PRIMARY KEY,
  exam_id      BIGINT NOT NULL,
  user_id      BIGINT NOT NULL,
  class_id     BIGINT,
  UNIQUE(exam_id, user_id)
);
```

### exam_sessions（学生答题会话）
```sql
CREATE TABLE exam.exam_sessions (
  id           BIGSERIAL PRIMARY KEY,
  exam_id      BIGINT NOT NULL,
  user_id      BIGINT NOT NULL,
  started_at   TIMESTAMPTZ,
  submitted_at TIMESTAMPTZ,
  time_spent   INT,                                  -- 秒
  status       VARCHAR(20),                          -- not_started | in_progress | submitted | missed
  score        NUMERIC(5,2),
  rank_in_class INT,
  auto_graded  BOOLEAN DEFAULT false,
  cheat_events JSONB,                                -- 切屏、人脸异常等
  UNIQUE(exam_id, user_id)
);

CREATE TABLE exam.exam_answers (
  id           BIGSERIAL PRIMARY KEY,
  session_id   BIGINT NOT NULL,
  question_id  BIGINT NOT NULL,
  answer       JSONB,                                -- 答案
  marked       BOOLEAN DEFAULT false,                -- 学生标记
  time_spent   INT,                                  -- 秒
  is_correct   BOOLEAN,
  score        NUMERIC(5,2),
  grader_note  TEXT,                                 -- 教师批注（主观题）
  saved_at     TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(session_id, question_id)
);
```

---

## Schema 9：profile（学生画像）

```sql
CREATE TABLE profile.student_profiles (
  user_id            BIGINT PRIMARY KEY,
  knowledge_score    NUMERIC(5,2) DEFAULT 0,
  practice_score     NUMERIC(5,2) DEFAULT 0,
  activity_score     NUMERIC(5,2) DEFAULT 0,
  cert_bonus         NUMERIC(5,2) DEFAULT 0,
  total_study_hours  NUMERIC(8,2) DEFAULT 0,
  total_labs_done    INT DEFAULT 0,
  last_active_at     TIMESTAMPTZ,
  updated_at         TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE profile.behavior_events (
  id         BIGSERIAL PRIMARY KEY,
  user_id    BIGINT NOT NULL,
  event_type VARCHAR(32) NOT NULL,                   -- video_watch | doc_read | lab_submit | exam_submit
  event_data JSONB,
  score      NUMERIC(5,2),
  created_at TIMESTAMPTZ DEFAULT NOW()
) PARTITION BY RANGE (created_at);                   -- 按月分区
CREATE INDEX idx_behavior_user_time ON profile.behavior_events(user_id, created_at DESC);

CREATE TABLE profile.daily_activities (
  user_id      BIGINT NOT NULL,
  date         DATE NOT NULL,
  video_sec    INT DEFAULT 0,
  doc_pages    INT DEFAULT 0,
  labs_count   INT DEFAULT 0,
  exams_count  INT DEFAULT 0,
  PRIMARY KEY (user_id, date)
);
```

---

## Schema 10：certificate（证书）

```sql
CREATE TABLE certificate.certificates (
  id               BIGSERIAL PRIMARY KEY,
  user_id          BIGINT NOT NULL,
  category         VARCHAR(20) NOT NULL,             -- professional | contest
  name             VARCHAR(128) NOT NULL,
  issuer           VARCHAR(128),
  issue_date       DATE,
  cert_no          VARCHAR(64),
  verify_url       TEXT,
  level            VARCHAR(32),                      -- 国家级 | 省级 | 校级
  award            VARCHAR(16),                      -- 一等奖 | 二等奖 | 三等奖
  image_url        TEXT NOT NULL,
  file_size        INT,
  status           VARCHAR(20) DEFAULT 'pending',    -- pending | verified | rejected
  reject_reason    TEXT,
  reviewed_by      BIGINT,
  reviewed_at      TIMESTAMPTZ,
  profile_bonus    NUMERIC(5,2),
  created_at       TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_cert_user_status ON certificate.certificates(user_id, status);
```

---

## Schema 11：ai（AI 能力）

```sql
CREATE TABLE ai.conversations (
  id         BIGSERIAL PRIMARY KEY,
  user_id    BIGINT NOT NULL,
  course_id  BIGINT,
  title      VARCHAR(128),
  context    JSONB,                                  -- 课程上下文
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE ai.messages (
  id              BIGSERIAL PRIMARY KEY,
  conversation_id BIGINT NOT NULL,
  role            VARCHAR(16),                       -- user | assistant | system
  content         TEXT,
  model           VARCHAR(32),                       -- deepseek-v3
  tokens_used     INT,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE ai.ai_tasks (
  id          BIGSERIAL PRIMARY KEY,
  user_id     BIGINT,
  type        VARCHAR(32),                           -- question_gen | env_gen | teaching_assistant
  status      VARCHAR(20),                           -- running | completed | failed
  params      JSONB,
  result      JSONB,
  error       TEXT,
  tokens_used INT,
  duration_ms INT,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE ai.usage_stats (
  date       DATE NOT NULL,
  model      VARCHAR(32) NOT NULL,
  service    VARCHAR(32) NOT NULL,                   -- assistant | question | env | research
  calls      INT DEFAULT 0,
  tokens     BIGINT DEFAULT 0,
  errors     INT DEFAULT 0,
  PRIMARY KEY (date, model, service)
);
```

---

## Schema 12：grading（批阅）

```sql
CREATE TABLE grading.grading_tasks (
  id             BIGSERIAL PRIMARY KEY,
  type           VARCHAR(20),                        -- lab | exam | report
  source_id      BIGINT NOT NULL,                    -- 对应 submission / session
  user_id        BIGINT NOT NULL,
  assigned_to    BIGINT,                             -- 教师
  priority       INT DEFAULT 5,
  status         VARCHAR(20) DEFAULT 'pending',      -- pending | in_progress | done
  auto_score     NUMERIC(5,2),
  final_score    NUMERIC(5,2),
  comment        TEXT,
  rubric         JSONB,                              -- 维度评分
  annotations    JSONB,                              -- 段落批注
  version        INT DEFAULT 1,
  graded_at      TIMESTAMPTZ,
  created_at     TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_grading_status ON grading.grading_tasks(status, created_at);
```

---

## Schema 13：notify（通知）

```sql
CREATE TABLE notify.notifications (
  id         BIGSERIAL PRIMARY KEY,
  user_id    BIGINT NOT NULL,
  type       VARCHAR(32),                            -- grade | course | exam | cert | system
  title      VARCHAR(128),
  content    TEXT,
  action_url TEXT,
  icon       VARCHAR(32),
  is_read    BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_notif_user_unread ON notify.notifications(user_id, is_read, created_at DESC);

CREATE TABLE notify.delivery_logs (
  id              BIGSERIAL PRIMARY KEY,
  notification_id BIGINT,
  channel         VARCHAR(16),                       -- in_app | email | sms | wework
  target          VARCHAR(128),
  status          VARCHAR(20),                       -- pending | sent | failed
  error           TEXT,
  sent_at         TIMESTAMPTZ
);
```

---

## Schema 14：forum（讨论区）

```sql
CREATE TABLE forum.threads (
  id          BIGSERIAL PRIMARY KEY,
  course_id   BIGINT,
  user_id     BIGINT NOT NULL,
  category    VARCHAR(20),                           -- question | experience | bug | announce
  title       VARCHAR(128),
  content     TEXT,
  tags        TEXT[],
  is_pinned   BOOLEAN DEFAULT false,
  is_solved   BOOLEAN DEFAULT false,
  is_featured BOOLEAN DEFAULT false,
  views       INT DEFAULT 0,
  likes       INT DEFAULT 0,
  reply_count INT DEFAULT 0,
  last_reply_at TIMESTAMPTZ,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_threads_course ON forum.threads(course_id, created_at DESC);

CREATE TABLE forum.replies (
  id          BIGSERIAL PRIMARY KEY,
  thread_id   BIGINT NOT NULL,
  parent_id   BIGINT,                                -- 楼中楼
  user_id     BIGINT NOT NULL,
  content     TEXT,
  is_accepted BOOLEAN DEFAULT false,                 -- 最佳答案
  likes       INT DEFAULT 0,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);
```

---

## 关键索引与优化

### 分区表
- `profile.behavior_events` 按 `created_at` 月分区，保留 6 个月
- `ai.messages` 按月分区，归档到冷存储

### 全文检索
- `question.questions.stem` 创建 GIN 索引支持关键字搜索
- 题库搜索量大时，索引到 Elasticsearch

### 缓存键命名
```
course:{id}                — 课程详情（1h）
user:{id}:progress         — 学习进度（10min）
hot:courses                — 热门课程（5min）
ranking:{class}:{course}   — 班级排行（每日计算）
session:{user_id}:{token}  — JWT 会话黑名单
```

### 数据保留策略

| 类型 | 热数据 | 冷归档 |
|---|---|---|
| 视频播放进度 | 永久 | - |
| 实训实例 | 活跃 + 30 天 | 1 年后删除 |
| 考试答卷 | 永久 | 毕业后归档 |
| 行为事件 | 6 个月 | 2 年归档 |
| 通知 | 90 天 | 归档 |
| AI 对话历史 | 每用户最近 100 条 | 其他删除 |
