# 需求文档

## 简介

本文档定义了在线教学视频平台的功能需求。该平台为学生提供视频学习、文档学习、虚拟化实训操作、在线考试、AI 助手和学生画像等功能，同时为管理员提供课程管理、实训环境管理和实验批阅等后台管理能力。后端采用 Go 语言开发，实训环境基于虚拟化技术实现。

## 术语表

- **Platform（平台）**: 在线教学视频平台系统整体
- **Student_Portal（学生端）**: 面向学生用户的前端界面，提供学习、实训、考试等功能
- **Admin_Portal（管理后台）**: 面向管理员的后台管理界面，提供课程管理、环境管理、批阅等功能
- **Auth_Service（认证服务）**: 负责用户身份认证和授权的服务模块
- **Video_Service（视频服务）**: 负责视频内容存储、转码和流式播放的服务模块
- **Document_Service（文档服务）**: 负责文档内容管理和展示的服务模块
- **Lab_Service（实训服务）**: 负责虚拟化实训环境创建、管理和销毁的服务模块
- **Lab_Environment（实训环境）**: 基于虚拟化技术为学生提供的独立操作环境实例
- **Student_Profile（学生画像）**: 基于学生学习行为数据生成的综合能力评估模型
- **AI_Assistant（AI 助手）**: 为学生提供智能问答和学习辅导的 AI 服务模块
- **Exam_Service（考试服务）**: 负责在线考试创建、答题、评分的服务模块
- **Course_Service（课程服务）**: 负责课程创建、编辑、设计和发布的服务模块
- **Grading_Service（批阅服务）**: 负责实验报告和考试答卷批阅的服务模块
- **Question_Bank（题库）**: 存储和管理各类题目的数据集合
- **Question_Service（题库服务）**: 负责题目的创建、编辑、检索、导入导出的服务模块
- **Paper（试卷）**: 由一组题目按顺序组织而成的考试模板
- **Paper_Service（试卷服务）**: 负责试卷的组卷、编辑和复用的服务模块
- **Exam（考试）**: 基于某份试卷创建的、面向指定学生群体的一次考试实例
- **Exam_Admin_Service（考试管理服务）**: 负责考试创建、参考学生分配、考试监控的服务模块
- **Course_Catalog（课程中心）**: 面向学生展示平台全部可选课程的导航页面
- **Lab_Report（实验报告）**: 学生在完成实训后提交的结构化实验总结文档
- **Chapter_Quiz（章节测验）**: 绑定到课程章节的轻量在线测验，完成后即时反馈
- **Certificate（证书/获奖）**: 学生上传的职业技能证书或竞赛获奖证书记录
- **Certificate_Service（证书服务）**: 负责证书上传、审核、展示和画像关联的服务模块
- **AI_Question_Generator（AI 出题器）**: 基于 DeepSeek 大模型按教师设定的知识点、题型和难度批量生成题目的服务模块
- **AI_Env_Workshop（AI 环境工坊）**: 基于 DeepSeek 大模型，根据教师的自然语言环境描述自动生成 Dockerfile、docker-compose 以及配套实验指导书，并一键部署为实训环境模板的服务模块
- **Lab_Topology（实验拓扑）**: 由多个实训环境节点和节点之间的网络连接组成的多机实验场景定义
- **Topology_Service（拓扑服务）**: 负责实验拓扑的创建、编辑、预览和部署的服务模块
- **Topology_Node（拓扑节点）**: 实验拓扑中的一个服务器节点，关联一个实训环境模板并指定连接方式（Web 终端 / VNC 桌面 / 浏览器预览）
- **Lab_Dashboard（实验大屏）**: 面向学校门厅、会议室等公共场景的可视化大屏，实时聚合平台运行数据用于展示与监控
- **Teaching_Research_Assistant（教学科研助手）**: 面向教师群体的 AI 工作台，覆盖教案生成、大纲设计、实验项目设计、科研申报书审查、论文润色、文献综述等教学与科研全流程
- **Jupyter_Lab_Env（Jupyter 实验环境）**: 基于 JupyterLab / Notebook 的交互式在线实验环境，支持浏览器中编写并执行 Python、R 等代码单元
- **AI_Lab（AI 能力实验）**: 支持调用浏览器摄像头、麦克风等硬件能力的 AI 类实验（如人脸识别、语音识别、图像分类）
- **Auto_Grader（自动评测引擎）**: 针对学生提交的 Notebook 或代码进行自动化评分的引擎，按预设测试用例和评分规则运行学生代码并输出得分与反馈

## 需求

### 需求 1：用户认证

**用户故事：** 作为学生或管理员，我希望通过安全的认证机制登录平台，以便访问对应权限的功能。

#### 验收标准

1. WHEN 用户提交有效的用户名和密码, THE Auth_Service SHALL 验证凭据并返回认证令牌，令牌有效期为 2 小时
2. WHEN 用户提交无效的凭据, THE Auth_Service SHALL 返回认证失败的错误信息且不授予访问权限；IF 同一用户连续 5 次认证失败, THEN THE Auth_Service SHALL 锁定该账户 30 分钟并返回账户锁定提示信息
3. WHILE 用户持有有效认证令牌, THE Platform SHALL 允许学生角色访问 Student_Portal 的学习、实训、考试和 AI 助手功能，允许管理员角色访问 Admin_Portal 的课程管理、环境管理和批阅功能
4. WHEN 认证令牌过期, THE Auth_Service SHALL 拒绝请求并返回令牌过期的错误指示，要求用户重新认证
5. THE Auth_Service SHALL 区分学生角色和管理员角色，学生角色仅可访问 Student_Portal 功能模块，管理员角色仅可访问 Admin_Portal 功能模块
6. WHEN 用户提交登录请求, THE Auth_Service SHALL 验证用户名长度为 4 至 32 个字符且密码长度为 8 至 64 个字符；IF 用户名或密码格式不符合要求, THEN THE Auth_Service SHALL 拒绝请求并返回格式校验失败的错误信息

### 需求 2：视频学习

**用户故事：** 作为学生，我希望在线观看教学视频，以便学习课程内容。

#### 验收标准

1. WHEN 学生选择一个视频课程, THE Video_Service SHALL 在 5 秒内开始以流式方式播放该视频内容
2. WHILE 视频正在播放, THE Student_Portal SHALL 显示当前播放时间和总时长的播放进度条，并支持暂停、以 10 秒为步长的快进和快退、以及 0.5x/1.0x/1.5x/2.0x 的播放速率调节操作
3. WHEN 学生退出视频播放页面, THE Video_Service SHALL 记录当前播放进度（精确到秒）
4. WHEN 学生重新进入已观看过的视频, THE Video_Service SHALL 从上次记录的进度位置继续播放
5. IF 视频在 15 秒内未能成功加载, THEN THE Student_Portal SHALL 显示加载失败的错误提示并提供重试选项，最多允许连续重试 3 次
6. IF 视频播放过程中因网络中断导致播放停止, THEN THE Video_Service SHALL 保留当前播放进度，且 WHEN 网络恢复后, THE Student_Portal SHALL 自动尝试从中断位置恢复播放

### 需求 3：文档学习

**用户故事：** 作为学生，我希望在线阅读教学文档，以便辅助学习课程知识。

#### 验收标准

1. WHEN 学生选择一个文档资源, THE Document_Service SHALL 在 10 秒内加载并展示该文档内容
2. THE Document_Service SHALL 支持 PDF、Markdown 和富文本格式的文档展示，单个文档大小不超过 50MB
3. WHILE 学生处于文档阅读页面, THE Student_Portal SHALL 提供文档内关键词搜索功能（搜索结果高亮显示并支持逐条跳转）和目录导航功能（点击目录项跳转至对应章节）
4. WHEN 学生退出文档阅读页面, THE Document_Service SHALL 记录当前阅读位置（PDF 记录页码，Markdown 和富文本记录章节标识）
5. IF 文档加载失败, THEN THE Student_Portal SHALL 显示包含失败原因的错误提示信息并提供重试按钮
6. WHEN 学生重新打开已阅读过的文档, THE Document_Service SHALL 从上次记录的阅读位置恢复展示

### 需求 4：虚拟化实训操作

**用户故事：** 作为学生，我希望在虚拟化环境中进行实训操作，以便通过实践掌握技术技能。

#### 验收标准

1. WHEN 学生启动一个实训任务, THE Lab_Service SHALL 在 120 秒内基于虚拟化技术创建一个独立的 Lab_Environment 实例，并在创建完成后将学生连接至该环境
2. WHILE Lab_Environment 处于运行状态, THE Student_Portal SHALL 提供 Web 终端界面供学生操作
3. WHEN 学生完成实训并提交结果, THE Lab_Service SHALL 保存实训操作记录（包括命令执行历史、文件变更记录）和结果数据
4. WHEN 实训会话超过管理员预设的时间限制（默认值 120 分钟，可配置范围 30 至 480 分钟）, THE Lab_Service SHALL 通知学生剩余时间已到期，并等待学生确认后释放 Lab_Environment 资源
5. IF Lab_Environment 创建失败, THEN THE Lab_Service SHALL 返回错误信息，指明失败原因并建议学生重试
6. WHEN 学生主动结束实训, THE Lab_Service SHALL 在 60 秒内销毁对应的 Lab_Environment 实例并释放资源
7. IF 学生在收到超时通知后 10 分钟内未确认, THEN THE Lab_Service SHALL 自动保存当前实训操作记录并强制释放 Lab_Environment 资源
8. IF 学生与 Lab_Environment 的网络连接中断超过 15 分钟, THEN THE Lab_Service SHALL 保留 Lab_Environment 实例运行状态，并在学生重新连接后恢复至断开前的会话状态

### 需求 5：学生画像

**用户故事：** 作为学生，我希望查看自己的学习画像，以便了解自身学习情况和能力分布。

#### 验收标准

1. WHEN 学生完成视频观看、文档阅读、实训提交或考试提交活动, THE Platform SHALL 在 30 分钟内采集并记录该活动对应的学习行为数据（视频观看时长、文档阅读页数、实训完成状态和考试得分）
2. WHEN 学生访问学生画像页面, THE Student_Profile SHALL 在 3 秒内展示包含以下三个维度的雷达图：知识掌握度、实践能力、学习活跃度，每个维度的评分范围为 0 到 100 分
3. THE Student_Profile SHALL 按以下规则计算各维度能力评分：知识掌握度基于考试成绩和文档阅读完成率计算，实践能力基于实训完成数量和实训评分计算，学习活跃度基于视频观看时长和近 30 天内的学习天数计算
4. WHEN 学生完成新的学习活动（视频观看、文档阅读、实训提交或考试提交）, THE Student_Profile SHALL 在 24 小时内更新对应维度的能力评分
5. IF 学生的某一维度学习行为数据不足（该维度关联的活动完成数量为 0）, THEN THE Student_Profile SHALL 将该维度评分显示为 0 分并提示学生尚无相关学习记录

### 需求 6：AI 助手

**用户故事：** 作为学生，我希望通过 AI 助手获得学习辅导，以便在遇到问题时及时获得帮助。

#### 验收标准

1. WHEN 学生向 AI_Assistant 发送问题, THE AI_Assistant SHALL 在 10 秒内返回与学生当前所在课程内容相关的回答，且学生单次提问长度不超过 2000 个字符
2. WHILE 学生处于某课程的学习页面中, THE AI_Assistant SHALL 自动关联该课程的上下文信息，使回答内容限定在该课程的知识范围内
3. WHILE 学生处于实训操作中, THE AI_Assistant SHALL 接受与当前实训任务相关的提问并返回包含操作指导的回答
4. IF AI_Assistant 未能生成与课程上下文相关的回答, THEN THE AI_Assistant SHALL 向学生显示无法回答的提示信息并提供联系教师的入口
5. THE AI_Assistant SHALL 保存每次对话的问题和回答记录，保留最近 100 条对话历史
6. WHEN 学生访问对话历史页面, THE AI_Assistant SHALL 按时间倒序展示历史问答记录，并支持按课程筛选
7. IF 学生发送的问题超过 2000 个字符, THEN THE AI_Assistant SHALL 拒绝该请求并提示学生缩短问题长度

### 需求 7：在线考试

**用户故事：** 作为学生，我希望参加在线考试，以便检验自己的学习成果。

#### 验收标准

1. WHEN 学生进入考试页面, THE Exam_Service SHALL 在 5 秒内加载试卷内容并启动倒计时，倒计时总时长为管理员创建考试时设定的考试时长
2. WHILE 考试进行中, THE Exam_Service SHALL 每 60 秒自动保存学生的答题进度，并在页面上显示剩余考试时间
3. WHEN 考试倒计时归零, THE Exam_Service SHALL 自动提交学生当前的答卷并将答卷状态标记为已提交
4. WHEN 学生主动提交答卷, THE Exam_Service SHALL 记录提交时间并将答卷状态标记为已提交，提交后学生不可再修改答卷内容
5. THE Exam_Service SHALL 支持选择题、填空题、简答题和编程题四种题型
6. IF 考试过程中网络中断, THEN THE Exam_Service SHALL 在网络恢复后允许学生继续答题且恢复最近一次自动保存的答题进度，考试倒计时在网络中断期间继续计算
7. IF 试卷内容加载失败, THEN THE Exam_Service SHALL 向学生显示错误提示信息并提供重试选项，考试倒计时不启动直至试卷加载成功

### 需求 8：课程管理

**用户故事：** 作为管理员，我希望管理平台上的课程内容，以便为学生提供结构化的学习资源。

#### 验收标准

1. WHEN 管理员提交包含课程名称（不超过100个字符）和课程描述的创建请求, THE Course_Service SHALL 生成课程记录并将状态设置为草稿
2. WHEN 管理员为草稿或已发布状态的课程添加学习资源, THE Course_Service SHALL 将视频、文档或实训任务关联至指定课时，每门课程最多支持200个学习资源
3. WHEN 管理员设计课程结构, THE Course_Service SHALL 支持按章节和课时组织学习内容，每门课程最多包含50个章节，每个章节最多包含30个课时
4. WHEN 管理员对包含至少一个课时且每个课时至少关联一个学习资源的草稿课程执行发布操作, THE Course_Service SHALL 将课程状态变更为已发布并对学生可见
5. IF 管理员对不满足发布条件的课程执行发布操作, THEN THE Course_Service SHALL 拒绝发布并返回错误信息指明缺少的内容
6. WHEN 管理员编辑已发布的课程, THE Course_Service SHALL 保存修改内容，且已记录的学生学习进度（已完成的课时标记和视频播放位置）保持不变
7. WHEN 管理员归档已发布的课程, THE Course_Service SHALL 将课程状态变更为已归档，已归档课程对学生保持只读可见但不可开始新的学习活动
8. IF 管理员对仍有学生学习进度记录的课程执行删除操作, THEN THE Course_Service SHALL 拒绝删除并提示需先归档该课程
9. WHEN 管理员对草稿状态或已归档且无学生学习记录的课程执行删除操作, THE Course_Service SHALL 永久移除该课程及其关联的资源引用

### 需求 9：实训环境管理

**用户故事：** 作为管理员，我希望管理实训环境的配置和资源，以便为学生提供稳定的实训条件。

#### 验收标准

1. WHEN 管理员创建实训环境模板, THE Lab_Service SHALL 保存环境配置信息，包括操作系统镜像、资源配额（CPU 核数上限、内存上限、磁盘空间上限）和预装软件列表（最多 50 项）
2. THE Lab_Service SHALL 每 30 秒刷新一次所有 Lab_Environment 实例的运行状态及资源使用情况，包括 CPU 使用率、内存使用率和磁盘使用率
3. WHEN 管理员修改实训环境模板, THE Lab_Service SHALL 保存新配置且已运行的 Lab_Environment 实例继续使用修改前的配置运行
4. WHEN 任一 Lab_Environment 实例的 CPU 使用率、内存使用率或磁盘使用率超过 80%, THE Lab_Service SHALL 在 60 秒内向管理员发送告警通知
5. WHEN 管理员对指定的 Lab_Environment 实例执行启动或停止操作, THE Admin_Portal SHALL 在 30 秒内完成操作并更新实例状态显示
6. IF 管理员停止一个存在活跃学生会话的 Lab_Environment 实例, THEN THE Lab_Service SHALL 提示管理员确认操作并在确认后通知相关学生后再执行停止
7. IF 实训环境模板创建或修改失败, THEN THE Lab_Service SHALL 返回错误信息指明失败原因且不保存无效配置

### 需求 10：实验批阅

**用户故事：** 作为管理员，我希望批阅学生提交的实验报告，以便评估学生的实践能力。

#### 验收标准

1. WHEN 学生提交实训结果, THE Grading_Service SHALL 将提交记录按提交时间先后顺序加入待批阅队列，并将该提交状态标记为"待批阅"
2. WHEN 管理员打开批阅页面, THE Grading_Service SHALL 在 5 秒内加载并展示学生的实训操作记录、提交结果和实训环境快照（包括环境配置信息和最终文件状态）
3. WHEN 管理员完成批阅并提交评分, THE Grading_Service SHALL 保存评分（整数，范围 0 至 100）和评语（最多 2000 字符）并通过平台站内消息通知对应学生
4. THE Grading_Service SHALL 支持按课程、班级和提交时间筛选待批阅的实验报告，每页默认展示 20 条记录
5. IF 管理员对已批阅的实验进行重新评分, THEN THE Grading_Service SHALL 保留原始评分记录作为历史版本，更新为新评分并重新通知学生
6. IF 管理员提交的评分不在 0 至 100 范围内或评语超过 2000 字符, THEN THE Grading_Service SHALL 拒绝提交并显示相应的输入校验错误信息

### 需求 11：题库管理

**用户故事：** 作为管理员或教师，我希望管理平台的题库内容，以便为试卷和考试提供可复用的题目资源。

#### 验收标准

1. WHEN 管理员创建新题目, THE Question_Service SHALL 支持单选题、多选题、判断题、填空题、简答题和编程题六种题型，并将题目保存至 Question_Bank
2. THE Question_Service SHALL 为每个题目记录以下字段：题干、题型、选项（仅选择与判断题）、参考答案、答案解析、分值、难度（简单/中等/困难）、所属课程、所属知识点和自定义标签
3. WHEN 管理员为题目添加标签, THE Question_Service SHALL 支持同一题目关联多个标签（最多 10 个），每个标签长度不超过 20 个字符
4. WHILE 管理员处于题库列表页面, THE Question_Service SHALL 支持按题型、难度、所属课程、知识点、标签和关键字进行组合筛选，并在 3 秒内返回结果
5. WHEN 管理员执行题目导入, THE Question_Service SHALL 支持 Excel（.xlsx）、Word（.docx）和 JSON 格式的批量导入，单次导入上限 1000 题
6. IF 导入文件中存在格式错误或必填字段缺失的题目, THEN THE Question_Service SHALL 跳过错误条目并返回包含错误位置和原因的失败明细，合法题目正常导入
7. WHEN 管理员执行题目导出, THE Question_Service SHALL 支持将筛选结果以 Excel 或 JSON 格式导出，导出字段与导入字段保持一致
8. WHEN 管理员编辑已被试卷引用的题目, THE Question_Service SHALL 提示当前题目被 N 份试卷引用，并在管理员确认后更新所有引用
9. IF 管理员删除已被进行中考试引用的题目, THEN THE Question_Service SHALL 拒绝删除并返回占用考试列表
10. THE Question_Service SHALL 为编程题记录至少一组测试用例（输入数据和期望输出），用于自动判分

### 需求 12：试卷与考试管理

**用户故事：** 作为管理员或教师，我希望创建试卷并发起考试，以便组织学生统一参加在线测评。

#### 验收标准

1. WHEN 管理员创建试卷, THE Paper_Service SHALL 支持手动组卷（从题库选题）和随机组卷（按题型、难度和标签条件从题库抽取）两种方式
2. WHEN 管理员使用随机组卷, THE Paper_Service SHALL 按设定的题型数量、难度分布和标签范围自动从 Question_Bank 抽取题目，并支持管理员预览后调整
3. THE Paper_Service SHALL 为每份试卷记录名称、关联课程、总分、题目列表（含每题分值）、难度分布和创建时间
4. WHEN 管理员保存试卷, THE Paper_Service SHALL 校验试卷至少包含 1 道题且题目总分等于试卷总分，校验失败时返回具体错误
5. WHEN 管理员基于某份试卷创建考试, THE Exam_Admin_Service SHALL 记录考试名称、关联试卷、开始时间、结束时间、考试时长、参考学生范围（班级或学生名单）以及防作弊选项（随机题序、切屏检测等）
6. WHILE 考试尚未开始, THE Exam_Admin_Service SHALL 允许管理员修改考试配置；WHEN 考试已开始或已结束, THE Exam_Admin_Service SHALL 仅允许查看不允许修改试卷和时间
7. WHILE 考试正在进行中, THE Exam_Admin_Service SHALL 实时展示已进入考试的学生数、提交答卷数、平均用时，并支持管理员查看每名学生的实时答题状态
8. WHEN 考试结束, THE Exam_Admin_Service SHALL 自动汇总所有答卷并触发自动阅卷（选择、判断、填空和编程题按标准答案或测试用例评分），主观题（简答题）进入 Grading_Service 待批阅队列
9. IF 管理员需要作废某次考试, THEN THE Exam_Admin_Service SHALL 要求填写作废原因并保留操作记录，作废后的考试成绩不计入学生画像
10. THE Exam_Admin_Service SHALL 支持导出考试的学生成绩、正确率统计和题目分析报告为 Excel 格式

### 需求 13：课程中心

**用户故事：** 作为学生，我希望在课程中心浏览平台上的全部课程，以便选择感兴趣的课程加入学习。

#### 验收标准

1. WHEN 学生访问课程中心页面, THE Course_Catalog SHALL 在 3 秒内展示所有状态为"已发布"的课程，默认按最近更新时间倒序排列
2. THE Course_Catalog SHALL 支持按课程分类、授课教师、难度（入门/进阶/高级）和关键字进行筛选，并支持切换列表视图与卡片视图
3. THE Course_Catalog SHALL 为每门课程展示课程封面、名称、授课教师、课程时长、已加入人数、平均评分和简介摘要
4. WHEN 学生点击课程封面或标题, THE Course_Catalog SHALL 跳转至课程详情页，展示完整介绍、章节目录、学习目标和评价
5. WHEN 学生在课程详情页点击"加入学习", THE Course_Catalog SHALL 将该课程添加至学生的"我的课程"并跳转至首个课时
6. IF 学生已经加入该课程, THEN THE Course_Catalog SHALL 在该课程卡片上显示"继续学习"按钮，替代"加入学习"
7. THE Course_Catalog SHALL 在首页推荐区展示热门课程和新上线课程各不超过 8 门

### 需求 14：实验报告

**用户故事：** 作为学生，我希望在完成实训后提交实验报告，以便记录实训过程和总结学习成果；作为管理员，我希望审阅学生提交的实验报告。

#### 验收标准

1. WHEN 学生完成实训操作并进入提交流程, THE Lab_Service SHALL 引导学生填写 Lab_Report，包含实验目的、实验环境、实验步骤、实验结果、问题与分析和总结六个必填板块
2. THE Lab_Report SHALL 支持富文本编辑，允许插入图片、代码片段、表格和实训环境自动截图
3. WHEN 学生在报告中引用实训终端截图, THE Lab_Service SHALL 支持从实训操作回放记录中一键选取截图附加到报告
4. WHILE 学生编辑实验报告, THE Lab_Service SHALL 每 30 秒自动保存草稿，支持随时暂存与下次继续编辑
5. WHEN 学生提交 Lab_Report, THE Lab_Service SHALL 校验全部必填板块均已填写，未填写完整时拒绝提交并标记缺失项
6. THE Lab_Service SHALL 支持学生下载实验报告模板（docx 格式），并在提交时支持上传填写完成的本地文档作为备选
7. WHEN 管理员批阅实验报告, THE Grading_Service SHALL 在批阅页面并排展示报告内容与实训操作记录，便于对照核验
8. WHEN 学生查看已批阅的实验报告, THE Lab_Service SHALL 展示教师的评分、评语和批注标记

### 需求 15：章节测验

**用户故事：** 作为学生，我希望在学习完章节后完成对应的章节测验，以便及时检验学习效果。

#### 验收标准

1. WHEN 管理员在课程设计中为某章节启用 Chapter_Quiz, THE Course_Service SHALL 支持关联一份试卷或从题库随机抽取题目（5 至 20 题）作为测验内容
2. WHEN 学生完成该章节的最后一个课时, THE Student_Portal SHALL 引导学生进入对应的 Chapter_Quiz
3. THE Chapter_Quiz SHALL 支持选择题、判断题和填空题三种题型，不包含需人工批阅的主观题
4. WHEN 学生提交 Chapter_Quiz 的答卷, THE Exam_Service SHALL 立即完成自动评分并在 3 秒内展示成绩、每题正误和答案解析
5. IF 学生章节测验成绩低于 60 分, THEN THE Student_Portal SHALL 推荐学生复习本章内容，并支持一键跳转到错题相关的视频或文档片段
6. THE Chapter_Quiz SHALL 允许学生重复作答，保留最高成绩记录并作为章节完成标识
7. WHEN 学生完成 Chapter_Quiz 并达到及格分数, THE Student_Profile SHALL 将该章节成绩纳入知识掌握度评分的计算

### 需求 16：证书与竞赛获奖

**用户故事：** 作为学生，我希望上传并管理自己获得的职业技能证书和竞赛获奖记录，让它们成为个人学习画像的一部分；作为管理员，我希望审核学生提交的证书真实性，以便维护平台的可信度。

#### 验收标准

1. WHEN 学生进入证书管理页面, THE Certificate_Service SHALL 展示学生已上传的全部 Certificate 记录，按获取时间倒序排列，并按"职业证书"和"竞赛获奖"两类分组
2. WHEN 学生上传一份 Certificate, THE Certificate_Service SHALL 要求填写以下字段：证书名称、颁发机构、获取时间、类别（职业证书/竞赛获奖）、级别（竞赛证书必填：国家级/省级/校级 + 一等奖/二等奖/三等奖/优秀奖）、证书编号（选填）、验证链接（选填）和证书图片或扫描件（必填，单文件 ≤ 10MB，支持 JPG/PNG/PDF）
3. WHEN 学生提交 Certificate, THE Certificate_Service SHALL 将证书状态设置为"待审核"并通知管理员
4. WHEN 管理员进入证书审核列表, THE Certificate_Service SHALL 按提交时间展示所有"待审核"的 Certificate，支持按学生、证书类别和班级筛选
5. WHEN 管理员审核通过一份 Certificate, THE Certificate_Service SHALL 将证书状态变更为"已认证"并通知学生；WHEN 管理员审核拒绝一份 Certificate, THE Certificate_Service SHALL 要求管理员填写拒绝原因，将状态变更为"已拒绝"并通知学生
6. IF Certificate 状态为"已拒绝", THEN THE Student_Portal SHALL 允许学生修改内容后重新提交审核
7. THE Student_Profile SHALL 将状态为"已认证"的 Certificate 展示在学生画像页面的"证书与成就"板块，并在实践能力维度评分中纳入加成：每份已认证的职业证书加 2 分（上限 10 分），每份竞赛获奖按级别加分（国家级 +8、省级 +5、校级 +3，上限 20 分）
8. THE Certificate_Service SHALL 在学生画像中按时间轴形式展示所有已认证证书，点击单项可查看证书图片与详细信息
9. WHEN 管理员查看某学生的画像, THE Admin_Portal SHALL 支持导出该学生的证书清单为 PDF，便于线下归档
10. IF 学生尝试删除"已认证"状态的证书, THEN THE Certificate_Service SHALL 要求二次确认并提示该操作将同步扣减实践能力评分

### 需求 17：AI 辅助出题

**用户故事：** 作为管理员或教师，我希望通过 AI 按指定知识点和难度批量生成题目候选，在人工审核后快速入库，以便大幅降低命题工作量。

#### 验收标准

1. WHEN 管理员在题库管理页面点击"AI 出题", THE AI_Question_Generator SHALL 打开出题配置界面，支持设置以下参数：所属课程、知识点（一个或多个）、题型（可多选，支持单选/多选/判断/填空/简答/编程）、难度分布（简单/中等/困难的题目数量）、自定义标签和补充说明
2. WHEN 管理员提交 AI 出题请求, THE AI_Question_Generator SHALL 调用 DeepSeek 大模型 API 按设定参数生成题目，单次生成数量不超过 20 题，且在 60 秒内返回生成结果
3. THE AI_Question_Generator SHALL 为每道生成的题目自动输出题干、选项（选择/判断题）、参考答案、答案解析、建议分值和建议难度，并标记该题目为"AI 生成 · 待审核"状态
4. WHILE AI 正在生成题目, THE AI_Question_Generator SHALL 以流式方式实时展示生成进度（已完成数量/总数量）和预计剩余时间
5. WHEN 生成完成, THE Question_Service SHALL 在审核列表中展示所有生成题目，支持管理员对每道题进行预览、修改题干和选项、调整参考答案、打标签以及标记"采用/弃用"
6. WHEN 管理员对审核通过的题目点击"存入题库", THE Question_Service SHALL 将"采用"状态的题目批量写入 Question_Bank 并移除"AI 生成 · 待审核"标记，保留"AI 辅助生成"溯源标签供后续筛选
7. IF DeepSeek API 调用失败或超时, THEN THE AI_Question_Generator SHALL 返回包含失败原因的错误提示，保留管理员当前的出题配置参数，支持一键重试
8. THE AI_Question_Generator SHALL 在出题配置页展示历史出题任务列表，显示每次任务的参数、生成数量、采用数量和执行时间，最多保留最近 50 条历史记录
9. WHEN 管理员查看某道 AI 生成题目的详情, THE Question_Service SHALL 展示该题目的生成提示词摘要和生成时间，作为审计依据
10. THE AI_Question_Generator SHALL 支持基于已有的一道或多道题目进行"相似题扩展"，按指定数量生成知识点一致但表述不同的变体题目

### 需求 18：AI 环境工坊

**用户故事：** 作为管理员或教师，我希望通过自然语言描述实训场景，AI 自动生成 Dockerfile、docker-compose 配置以及配套实验指导书，让我能够一键创建完整的实训任务。

#### 验收标准

1. WHEN 管理员进入 AI_Env_Workshop, THE Admin_Portal SHALL 提供环境描述表单，包含以下字段：实训名称、关联课程、场景描述（自然语言文本，最多 2000 字符）、技术栈（可选标签，如 Python/Node.js/Java/MySQL/Redis 等）、资源规格（CPU 核数、内存、磁盘）以及学生预期操作目标（文本描述）
2. WHEN 管理员提交环境生成请求, THE AI_Env_Workshop SHALL 调用 DeepSeek 大模型按描述生成以下内容：Dockerfile（主环境）、docker-compose.yml（多服务场景可选）、预装软件清单、启动脚本和实验指导书（Markdown 格式），并在 90 秒内返回结果
3. THE AI_Env_Workshop SHALL 为生成的实验指导书包含以下结构化板块：实验背景、学习目标、前置知识、环境说明、操作步骤（分步指引）、验收标准和参考答案提示
4. WHILE AI 正在生成内容, THE AI_Env_Workshop SHALL 以流式方式分阶段展示进度：分析场景 → 生成 Dockerfile → 生成 compose → 生成指导书，每一阶段完成后立即在界面上显示对应内容
5. WHEN 生成完成, THE AI_Env_Workshop SHALL 支持管理员对 Dockerfile、compose 文件和指导书进行在线编辑和语法校验，编辑后可重新调用 AI 基于修改内容继续完善
6. WHEN 管理员点击"试构建", THE Lab_Service SHALL 在沙箱环境中构建生成的 Dockerfile，并在 5 分钟内返回构建结果、镜像大小和构建日志；IF 构建失败, THEN THE AI_Env_Workshop SHALL 将错误日志回传 AI 并自动生成修复建议
7. WHEN 管理员对生成内容确认无误并点击"一键部署", THE AI_Env_Workshop SHALL 将 Dockerfile 保存为一个新的实训环境模板（复用需求 9 的模板数据结构），将指导书保存为关联的实训任务说明文档，并在课程设计页面可直接选用
8. THE AI_Env_Workshop SHALL 提供"场景模板库"，内置常见实训场景模板（如 Web 开发、数据分析、容器编排、网络安全靶场等），管理员可选择模板作为生成起点进行二次修改
9. THE AI_Env_Workshop SHALL 记录每次生成任务的历史，包括输入描述、生成内容、构建结果和部署状态，最多保留最近 30 条记录，支持基于历史记录克隆新任务
10. IF DeepSeek API 调用失败、超时或生成内容不符合 Dockerfile 语法规范, THEN THE AI_Env_Workshop SHALL 返回包含错误原因的提示并保留管理员输入，支持一键重试

### 需求 19：实验拓扑

**用户故事：** 作为管理员或教师，我希望通过可视化方式编排多台服务器的实验拓扑（如前端 + 后端 + 数据库、攻击机 + 靶机），并为每个节点指定连接方式（Web 终端或 VNC 桌面），让学生直观理解实验结构并快速进入对应环境。

#### 验收标准

1. WHEN 管理员创建 Lab_Topology, THE Topology_Service SHALL 提供画布式编辑器，允许管理员通过拖拽添加 Topology_Node 和节点之间的网络连接
2. THE Topology_Node SHALL 记录以下字段：节点名称、关联的实训环境模板、连接方式（终端 / VNC / Web 浏览器 / 纯后端无连接）、网络 IP 或主机名、资源规格、在拓扑中的坐标位置和节点图标类型（服务器 / 数据库 / 路由器 / 客户端 / 防火墙等）
3. THE Topology_Service SHALL 支持节点之间绘制三类连接：内网直连、路由转发和公网暴露，并可在连线上标注协议与端口
4. WHEN 管理员保存 Lab_Topology, THE Topology_Service SHALL 校验每个节点均已关联环境模板、至少存在一个节点和拓扑名称不为空，校验失败时返回具体错误
5. WHEN 学生启动关联了 Lab_Topology 的实训任务, THE Lab_Service SHALL 按拓扑定义并行创建所有节点实例并建立节点间网络，并将整个拓扑视为一次实训会话统一计时
6. WHILE 学生处于多节点实训, THE Student_Portal SHALL 在界面上展示拓扑缩略图并允许学生通过点击节点切换当前连接的机器，切换时保留其他节点的会话不中断
7. THE Topology_Service SHALL 支持导出拓扑为图片和 YAML 配置文件，便于教学交付和跨环境迁移

### 需求 20：课程实训资源关联

**用户故事：** 作为管理员，我希望在课程设计中为每个实训课时灵活关联单个环境模板或完整的实验拓扑，并明确标注学生连接方式，让学生在课程列表中就能一眼识别实验类型。

#### 验收标准

1. WHEN 管理员在课程设计中创建一个实训课时, THE Course_Service SHALL 要求管理员在"单环境模板"与"实验拓扑"两种资源类型中二选一进行关联
2. WHEN 管理员选择单环境模板, THE Course_Service SHALL 要求管理员同时指定该课时的默认连接方式（Web 终端 / VNC 桌面 / Web 浏览器预览 / 多种可选）
3. WHEN 管理员选择实验拓扑, THE Course_Service SHALL 沿用拓扑中各节点预设的连接方式，不再单独设置
4. THE Course_Service SHALL 为每个实训课时在课程目录和课时列表中展示以下标识：资源类型图标（🖥 单机 / 🕸 拓扑）、连接方式图标（⌨ 终端 / 🖼 VNC / 🌐 浏览器）和实验类型颜色条（编程 / 运维 / 安全 / 数据分析）
5. WHEN 学生在课程目录中查看课时, THE Student_Portal SHALL 高亮展示实训课时的实验类型图标及节点数量（如"🕸 3 节点 · ⌨ 终端 + 🖼 VNC"）
6. IF 管理员关联的实验拓扑中任一节点的环境模板被删除或失效, THEN THE Course_Service SHALL 在课程发布检查中标记该课时为"资源不完整"并拒绝发布
7. WHEN 管理员修改已关联到课时的环境模板或拓扑, THE Course_Service SHALL 同步更新所有引用位置，并在课程设计页面提示"影响 N 个课时"

### 需求 21：实验大屏

**用户故事：** 作为学校管理者，我希望在门厅或会议室的大屏上实时展示平台的学生活跃度、实训运行、AI 调用与学情分析数据，以便对外宣传教学成果并直观感知平台运营状态。

#### 验收标准

1. WHEN 管理员打开 Lab_Dashboard, THE Admin_Portal SHALL 以全屏沉浸式深色风格展示平台核心运营数据，适配 1920×1080 及以上大屏分辨率
2. THE Lab_Dashboard SHALL 在首屏展示以下四个核心实时指标：在线学生数、进行中实训数、今日 AI 调用次数、今日完成课时数，并以大号数字配合趋势百分比展示
3. THE Lab_Dashboard SHALL 按每 10 秒的频率自动刷新数据，数据变化时以数字滚动或脉冲动效提示
4. THE Lab_Dashboard SHALL 展示学院或班级维度的学生在线分布（柱状图或热力图）、本周学习时长趋势（折线图）、课程学习热度排行榜（Top 10）和 AI 助手调用时序分布（按小时）
5. THE Lab_Dashboard SHALL 实时滚动展示最近的实训会话列表，包含学生姓名、班级、实训任务、所用环境类型（单机/拓扑）、连接方式和运行时长
6. THE Lab_Dashboard SHALL 在底部以跑马灯形式展示最近的学习动态（完成课时、提交实验、通过考试、获得证书等），并以彩色图标区分事件类型
7. WHEN 某项指标触发预设告警阈值（如在线学生数突降、实训失败率过高、AI 调用失败等）, THE Lab_Dashboard SHALL 在大屏右上角以闪烁图标提示，并在侧栏展示近 10 条告警
8. THE Lab_Dashboard SHALL 支持全屏显示、自动轮播多个视图页面（如总览 / 学情分析 / 基础设施）和一键截图导出
9. THE Lab_Dashboard SHALL 展示当前日期、时间、平台总学生数、总课程数和总实训完成次数作为背景统计

### 需求 22：教学科研助手

**用户故事：** 作为教师，我希望通过统一的 AI 工作台完成教案生成、课程大纲设计、实验项目设计、科研申报书审查、论文润色和文献综述等教学与科研任务，以便大幅降低文案类工作的时间成本，把精力集中到教学与研究本身。

#### 验收标准

1. WHEN 教师打开 Teaching_Research_Assistant, THE Admin_Portal SHALL 展示以下六类场景工作台：教案生成、课程大纲、实验项目设计、科研申报书审查、论文润色、文献综述，并支持按教学场景和科研场景分组筛选
2. WHEN 教师选择"教案生成"工作台, THE Teaching_Research_Assistant SHALL 提供结构化输入表单：课程名称、章节标题、学时、授课对象、教学目标、重难点（选填）和参考教材，并在提交后调用 DeepSeek 生成包含教学目标、知识点分解、教学流程、板书设计、课堂活动和习题的完整教案
3. WHEN 教师选择"课程大纲"工作台, THE Teaching_Research_Assistant SHALL 支持从零生成和基于现有大纲优化两种模式，生成内容包含课程简介、教学目标、学时分配、章节结构、考核方式和参考书目
4. WHEN 教师选择"实验项目设计"工作台, THE Teaching_Research_Assistant SHALL 支持根据教学目标推荐实验项目清单并生成每个项目的实训指导书初稿，并提供一键跳转到"AI 环境工坊"继续创建配套实训环境
5. WHEN 教师选择"科研申报书审查"工作台, THE Teaching_Research_Assistant SHALL 支持上传申报书（Word/PDF/TXT，单文件 ≤ 20MB），在 3 分钟内完成以下维度的分析并给出 0-100 评分：选题前沿性、创新点清晰度、研究路线可行性、预期成果合理性、经费使用合理性和文字表达；同时输出具体段落级的修改建议与风险提示
6. WHEN 教师选择"论文润色"工作台, THE Teaching_Research_Assistant SHALL 支持中英文两种语言以及"学术严谨/表达流畅/简洁凝练"三种润色风格，输出前后对比视图并逐段标注修改说明
7. WHEN 教师选择"文献综述"工作台, THE Teaching_Research_Assistant SHALL 支持导入 DOI 列表或 BibTeX 文件，按研究主题分类整理文献要点并生成结构化的综述初稿，保留每个结论对应的文献引用
8. THE Teaching_Research_Assistant SHALL 在每个工作台右侧保留历史会话记录，支持继续编辑、导出为 Word/PDF、复制到剪贴板和一键发送到课程设计或实训环境模块
9. THE Teaching_Research_Assistant SHALL 提供 Prompt 模板库（如"生成期末试题双向细目表""生成学生成绩分析报告""生成教学法研究论文摘要"），教师可在模板基础上微调后使用
10. IF 教师上传的申报书或论文包含个人敏感信息, THEN THE Teaching_Research_Assistant SHALL 在发送给 AI 前自动识别并提示脱敏处理，教师确认后再继续处理

### 需求 23：Jupyter 交互式实验环境

**用户故事：** 作为学生，我希望在浏览器中直接使用 JupyterLab 或 Notebook 进行交互式的数据分析和算法实验，代码与运行结果可以即时反馈，为后续的自动评测打下基础。

#### 验收标准

1. WHEN 管理员在课程设计中添加实训课时并选择"Jupyter 环境"类型, THE Lab_Service SHALL 支持教师上传 ipynb 起始文件或粘贴 Notebook 模板作为学生初始工作区
2. WHEN 学生启动 Jupyter_Lab_Env, THE Lab_Service SHALL 在 90 秒内创建独立的 Jupyter 容器实例并将学生连接至 JupyterLab 界面
3. THE Jupyter_Lab_Env SHALL 内置 Python 3.11、R、常用数据分析库（pandas、numpy、matplotlib、scikit-learn）和深度学习库（PyTorch、TensorFlow），并允许教师为特定课程追加自定义依赖
4. WHILE 学生处于 Jupyter_Lab_Env 内, THE Student_Portal SHALL 支持代码单元、Markdown 单元和富文本输出（图片、表格、交互图表），并支持保存、导入、导出 ipynb 文件
5. THE Lab_Service SHALL 每 30 秒自动保存学生的 Notebook 变更，学生重新打开环境时恢复到最后保存状态
6. WHEN 学生在 Notebook 中上传数据文件, THE Lab_Service SHALL 将文件存储在该学生的实训工作区内，容器销毁后仍可在 24 小时内再次启动时恢复

### 需求 24：AI 能力实验（摄像头 / 麦克风）

**用户故事：** 作为学生，我希望在实验环境中直接调用电脑摄像头、麦克风完成人脸识别、语音识别等 AI 实验，在真实场景下验证模型效果。

#### 验收标准

1. WHEN 管理员创建实训任务并选择"AI 能力实验"类型, THE Lab_Service SHALL 允许管理员从以下硬件能力中勾选所需权限：摄像头、麦克风、本地文件读写、GPU 推理
2. WHEN 学生首次进入需要硬件权限的 AI_Lab, THE Student_Portal SHALL 弹出权限申请提示，明确告知将访问的硬件类型与用途，经学生授权后方可继续
3. WHEN 学生在 AI_Lab 中调用摄像头, THE Student_Portal SHALL 在 Notebook 或自定义 Web 界面中实时展示视频画面和模型推理结果（如人脸检测框、关键点、识别身份）
4. WHEN 学生在 AI_Lab 中调用麦克风, THE Student_Portal SHALL 实时展示录音波形和语音识别结果（如语音转文本、关键词识别、情感分析）
5. THE AI_Lab SHALL 支持教师预置常见 AI 实验模板，包括人脸检测、人脸识别、图像分类、物体检测、语音识别、语音合成、情感分析等
6. IF 学生所在浏览器不支持硬件权限 API 或权限被拒绝, THEN THE Student_Portal SHALL 展示明确的失败原因提示和处理指引（如切换浏览器、打开系统权限）
7. THE AI_Lab SHALL 默认在本地容器内完成推理，不向外部服务上传学生的原始媒体数据，保护学生隐私

### 需求 25：自动化评测

**用户故事：** 作为管理员或教师，我希望为 Jupyter 实验和代码实训配置自动评测规则，学生提交后系统自动运行测试用例给出分数和反馈，大幅提高批阅效率；作为学生，我希望提交后能立即看到自己的得分与失败原因，便于及时改进。

#### 验收标准

1. WHEN 管理员为某个实训任务启用 Auto_Grader, THE Lab_Service SHALL 允许管理员上传测试脚本（Python pytest / JUnit / Shell 脚本）、每条测试用例的分值和及格分，评测规则总分为 100 分
2. THE Auto_Grader SHALL 支持三种测试形式：Notebook 单元输出匹配、函数返回值匹配和 Shell 命令退出码匹配
3. WHEN 学生在 Jupyter_Lab_Env 中点击"提交评测", THE Auto_Grader SHALL 在 60 秒内执行教师预设的测试脚本并返回每条用例的通过状态、得分和失败时的错误信息
4. WHILE Auto_Grader 正在评测, THE Student_Portal SHALL 以流式方式展示评测进度（已运行 N / 总 M 条用例）和实时日志
5. WHEN 评测完成, THE Student_Portal SHALL 展示最终得分、每条用例的通过明细、失败用例的错误输出和预期值对比，并将成绩写入学生的实训记录
6. IF 学生在评测过程中存在代码执行超时（单条用例超过 30 秒）或抛出异常, THEN THE Auto_Grader SHALL 将该条用例标记为失败并在反馈中说明原因，其他用例正常执行
7. THE Auto_Grader SHALL 支持"允许多次提交"和"锁定提交次数"两种模式，后者达到次数后不再接受提交并以最后一次成绩计入学生画像
8. WHEN 教师查看实训提交列表, THE Grading_Service SHALL 同时展示自动评测得分和教师人工复核得分，并支持教师对自动分数进行调整（需填写调整原因）
9. THE Auto_Grader SHALL 支持将评测结果与实训报告在同一批阅页面并排展示，便于教师核对

## 技术约束

1. THE Platform SHALL 使用 Go 语言开发后端服务
2. THE Lab_Service SHALL 基于虚拟化技术（如容器化或虚拟机）实现实训环境的创建和管理
3. THE Platform SHALL 采用前后端分离架构
