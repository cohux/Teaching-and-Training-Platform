# 实训虚拟化平台设计文档

> 技术方案：**Kubernetes + KubeVirt 混合架构**
>
> 本文档专门描述实训环境（Lab Environment）的底层虚拟化方案，是 `design.md` 的深度补充，后续 Phase 3 实训体系按此开发。

---

## 1. 设计目标与约束

### 1.1 功能目标

- 支持**容器 + 虚拟机**混合：容器用于 Web 应用/Jupyter/编程类，VM 用于网络安全/内核实验/多节点集群
- **按需创建**：学生点击"开始实训"→ 120 秒内可用
- **多节点拓扑**：单次实训可创建 1-10 个节点（Pod 或 VM）并建立内部网络
- **多种连接方式**：Web 终端 / VNC 桌面 / 浏览器预览 / Jupyter / 摄像头/麦克风
- **资源隔离**：学生间网络不互通，CPU/内存/磁盘硬限制
- **持久化工作区**：学生容器销毁后，工作文件保留 24 小时
- **弹性伸缩**：按在线学生数动态扩缩节点
- **GPU 支持**：AI 实验、视频转码

### 1.2 非功能目标

| 指标 | 目标 |
|---|---|
| 容器实例启动时间 | ≤ 30s（P95） |
| VM 实例启动时间 | ≤ 120s（P95） |
| 单节点容器密度 | ≥ 30 个 Pod |
| 单节点 VM 密度 | ≥ 8 个 VM（按 4C8G） |
| 集群可用性 | ≥ 99.9% |
| 学生间网络隔离 | 100% 隔离 |
| 实训会话持续时间 | 默认 2 小时，可配 30-480 分钟 |
| GPU 利用率 | ≥ 60% |

### 1.3 约束条件

- 私有化部署（学校数据中心）
- 开源方案为主（不依赖商业软件许可）
- Go + Kubernetes 原生技术栈
- 运维团队 1-2 人可 hold 住

---

## 2. 方案选型与对比

### 2.1 核心决策：为什么选 K8s + KubeVirt

| 方案 | 优势 | 劣势 | 选择 |
|---|---|---|---|
| **K8s + KubeVirt** | 容器 + VM 统一管理、云原生生态、开源 | 学习曲线中等 | ✅ 主方案 |
| OpenStack | 功能全面 | 30+ 组件运维极复杂、不适合中等规模 | ❌ |
| Proxmox VE | 部署简单、UI 友好 | 集群扩展性弱、无容器支持 | ❌（备选单点） |
| VMware vSphere | 商业级稳定 | 许可费贵、封闭 | ❌ |
| 纯 Docker Swarm | 简单 | 无 VM、调度弱、社区式微 | ❌ |
| oVirt | 开源 KVM 管理 | 无容器能力、社区活跃度下降 | ❌ |

### 2.2 补充技术选型

| 组件 | 选型 | 理由 |
|---|---|---|
| K8s 发行版 | **原生 K8s 1.28+** 或 **k3s** | k3s 单节点更轻量；中大规模用原生 |
| CNI | **Calico** | 成熟的 NetworkPolicy、支持 WireGuard 加密 |
| 多网卡 | **Multus CNI** | 网络实验必需（路由器多网口） |
| 存储 | **Longhorn** | 云原生分布式块存储，K8s CRD 管理 |
| 备选存储 | Rook-Ceph | 大规模、高性能场景 |
| Ingress | **Traefik** | 动态配置、原生 CRD |
| 镜像仓库 | **Harbor** | 私有镜像 + 漏洞扫描 |
| GPU | **NVIDIA GPU Operator** | 自动部署驱动、MIG 切分 |
| 虚拟机管理 | **KubeVirt 1.2+** | K8s 原生 VM CRD |
| 磁盘导入 | **CDI** (Containerized Data Importer) | KubeVirt 配套，ISO/qcow2 导入 |
| 安全沙箱 | **Kata Containers**（可选） | 高风险容器加一层 VM 隔离 |
| 策略引擎 | **Kyverno** | 集群准入控制、策略即代码 |
| 服务网格 | 暂不引入 | 教学场景复杂度不匹配 |

---

## 3. 架构总览

### 3.1 总体架构图

```
┌─────────────────────────────────────────────────────────────────┐
│                     应用层（lab-svc）                             │
│                                                                 │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐  │
│  │ Instance API │  │ Topology API │  │ Connection Proxy     │  │
│  │ (创建/销毁)  │  │ (拓扑编排)   │  │ (终端/VNC/Web)       │  │
│  └──────┬───────┘  └──────┬───────┘  └──────────┬───────────┘  │
└─────────┼─────────────────┼─────────────────────┼──────────────┘
          │                 │                     │
          ▼                 ▼                     ▼
┌─────────────────────────────────────────────────────────────────┐
│                   K8s API Server（统一入口）                      │
│                                                                 │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌────────────────────┐ │
│  │ Pods     │ │VirtualMachines│ │Services │ │ NetworkPolicies │ │
│  │ (CRD)    │ │(KubeVirt CRD) │ │         │ │                 │ │
│  └──────────┘ └──────────┘ └──────────┘ └────────────────────┘ │
│                                                                 │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │         Controller Manager（控制器）                      │   │
│  │  ┌────────────┐  ┌─────────────┐  ┌──────────────────┐ │   │
│  │  │ Scheduler  │  │ KubeVirt    │  │ Custom Lab       │ │   │
│  │  │            │  │ virt-operator│ │ Controller       │ │   │
│  │  └────────────┘  └─────────────┘  └──────────────────┘ │   │
│  └─────────────────────────────────────────────────────────┘   │
└─────────┬──────────────────────────────────────────────────────┘
          │
          ▼
┌─────────────────────────────────────────────────────────────────┐
│                          Worker 节点                              │
│                                                                 │
│  节点池 A (Container Pool)      节点池 B (VM Pool)               │
│  ┌─────────────────────┐       ┌─────────────────────┐          │
│  │ ▶ containerd        │       │ ▶ containerd        │          │
│  │ ▶ kubelet           │       │ ▶ kubelet           │          │
│  │ ▶ Pod: Lab-Python   │       │ ▶ virt-launcher     │          │
│  │ ▶ Pod: Lab-Jupyter  │       │   └─ KVM Qemu VM    │          │
│  │ ▶ Pod: DVWA         │       │ ▶ Pod: Kali Desktop │          │
│  └─────────────────────┘       └─────────────────────┘          │
│                                                                 │
│  节点池 C (GPU Pool)            节点池 D (Storage Pool)          │
│  ┌─────────────────────┐       ┌─────────────────────┐          │
│  │ ▶ NVIDIA Driver     │       │ ▶ Longhorn Engine   │          │
│  │ ▶ Pod: PyTorch      │       │ ▶ CSI Driver        │          │
│  │ ▶ Pod: Jupyter+GPU  │       │ ▶ 分布式存储卷       │          │
│  └─────────────────────┘       └─────────────────────┘          │
│                                                                 │
│   ┌─────────────────────────────────────────────────────────┐  │
│   │  Calico CNI + Multus   (Pod/VM 网络)                     │  │
│   │  NetworkPolicy         (学生间隔离)                      │  │
│   └─────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘

              ▲
              │
┌─────────────┴───────────────────────────────────────────────────┐
│                    学生浏览器                                     │
│  ┌────────────────────────────────────────────────────────┐    │
│  │ WebSocket: xterm.js (Terminal)                          │    │
│  │ WebSocket: noVNC (Desktop)                              │    │
│  │ HTTP/HTTPS: iframe (Web Preview)                        │    │
│  │ HTTP/HTTPS: Jupyter Lab                                 │    │
│  │ WebRTC: 摄像头/麦克风（双向透传到 Pod）                 │    │
│  └────────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────┘
```

### 3.2 核心组件职责

| 组件 | 职责 |
|---|---|
| **lab-svc** | 业务逻辑层，调用 K8s API 创建实例，管理元数据，代理 WS 连接 |
| **Lab Controller**（自研 Operator） | 监听 CRD `LabSession`，负责 Pod/VM 编排、网络注入、资源清理 |
| **KubeVirt virt-operator** | 管理 VM 生命周期 |
| **virt-launcher** | 每个 VM 对应一个 Pod，内含 qemu-kvm 进程 |
| **Calico + Multus** | Pod 网络 + 多网卡（网络实验） |
| **Longhorn** | 学生工作区持久化、VM 磁盘 |
| **Traefik** | 对外暴露 Web 服务（学生 Pod 的 5000/8080 等端口） |
| **Harbor** | 环境模板镜像、学生自定义镜像 |

---

## 4. 核心概念与 CRD 设计

### 4.1 自定义资源定义

引入 3 个核心 CRD，隐藏底层复杂度，为 lab-svc 提供高层抽象：

#### CRD-1：EnvTemplate（环境模板）

对应原型的 `env-template-edit.html`，教师创建。

```yaml
apiVersion: edu.local/v1
kind: EnvTemplate
metadata:
  name: python-datascience
  namespace: edu-templates
spec:
  displayName: "Python 数据分析环境"
  type: container                  # container | vm
  baseImage: harbor.edu.local/edu/python-datascience:v2
  resources:
    cpu: "4"
    memory: 8Gi
    disk: 20Gi
    gpu:
      enabled: false
  preInstall:
    - name: pandas
      manager: pip
    - name: jupyter
      manager: pip
  startupScript: |
    #!/bin/bash
    jupyter lab --generate-config
    ...
  connections:                      # 学生可以用的连接方式
    - terminal
    - jupyter
    - web                           # 暴露端口 8888
  exposedPorts:
    - port: 8888
      name: jupyter
      protocol: HTTP
  persistence:
    workspacePath: /workspace
    ttl: 24h
status:
  imageBuild: ready
  imageSize: 1.8Gi
```

#### CRD-2：LabSession（实训会话）

每次学生点击"开始实训"生成一个 LabSession 实例。

```yaml
apiVersion: edu.local/v1
kind: LabSession
metadata:
  name: lab-3e9f2a
  namespace: edu-labs-student-001        # 按学生隔离命名空间
spec:
  studentId: 2024001
  lessonId: 456
  duration: 7200                         # 秒
  topology:                              # 可选，多节点实训
    nodes:
      - name: build-host
        template: python-datascience
        connection: terminal
      - name: preview
        template: nginx-web
        connection: web
      - name: registry
        template: docker-registry
        connection: none
    edges:
      - from: build-host
        to: preview
        type: internal
        ports: [5000]
status:
  phase: Running                         # Pending | Creating | Running | Stopping | Failed
  createdAt: "2026-05-11T14:00:00Z"
  startedAt: "2026-05-11T14:00:45Z"
  endsAt: "2026-05-11T16:00:00Z"
  nodes:
    - name: build-host
      podName: lab-3e9f2a-build-host-xxx
      ip: 10.244.12.34
      endpoints:
        terminal: wss://labs.edu.local/terminal/lab-3e9f2a/build-host
    - name: preview
      podName: lab-3e9f2a-preview-xxx
      ip: 10.244.12.35
      endpoints:
        web: https://preview-lab-3e9f2a.labs.edu.local
```

#### CRD-3：LabTopology（可复用拓扑模板）

对应 `topology-edit.html` 保存的拓扑，可被多个 LabSession 引用。

```yaml
apiVersion: edu.local/v1
kind: LabTopology
metadata:
  name: web-pentest-sandbox
spec:
  displayName: "Web 渗透攻防靶场"
  nodes:
    - name: kali
      template: kali-desktop
      connection: vnc
      icon: 💀
    - name: firewall
      template: ubuntu-firewall
      connection: terminal
      icon: 🛡
    - name: dvwa
      template: dvwa-target
      connection: web
      icon: 🎯
  edges:
    - from: kali
      to: firewall
      type: external
      label: "攻击流量"
    - from: firewall
      to: dvwa
      type: internal
      ports: [80, 443]
  totalResources:
    cpu: "10"
    memory: 12Gi
```

### 4.2 命名空间策略

**按学生动态创建命名空间**，实现原生隔离：

```
edu-system              # 系统服务
edu-data                # 数据库、存储
edu-prod                # 业务服务
edu-templates           # 环境模板定义
edu-labs-student-001    # 学生 2024001 的实训资源（动态创建）
edu-labs-student-015    # 学生 2024015 的实训资源
edu-labs-student-*      # 过期自动清理
```

好处：
- NetworkPolicy 默认拒绝跨 ns
- ResourceQuota 按学生限制总资源
- 删除学生 = 删除整个 ns

---

## 5. 核心流程设计

### 5.1 容器实训启动流程（常规场景）

```
[学生] 点击"开始实训"
          │
          ▼
[lab-svc]
  1. 校验权限（是否加入课程）
  2. 配额检查（当前学生并发 ≤ 3）
  3. 创建 LabSession CRD
          │
          ▼
[Lab Controller]（监听 CRD）
  1. 确保学生 ns 存在（edu-labs-student-001）
  2. 注入默认 NetworkPolicy
  3. 为每个节点创建：
     - PVC（持久化工作区，24h TTL）
     - Pod（从 EnvTemplate 派生）
     - Service（暴露端口）
     - Ingress Route（web 类型节点）
  4. 等待 Pod Ready（<30s）
          │
          ▼
[Lab Controller]
  5. 更新 LabSession.status.nodes.endpoints
  6. 启动 session 倒计时定时器
          │
          ▼
[lab-svc] 监听 LabSession → Running
  7. 返回连接信息给前端
          │
          ▼
[学生浏览器]
  8. 建立 WebSocket 连接
  9. 开始操作
```

### 5.2 VM 实训启动流程（安全/内核实验）

与容器流程类似，但多两步：

```
...
[Lab Controller]
  3. 为每个 VM 节点创建：
     - DataVolume（CDI 从 Harbor 拉取 qcow2 镜像）
     - VirtualMachine（KubeVirt CRD）
     - virt-launcher Pod 自动创建（由 KubeVirt 管理）
  4. 等待 VM VirtualMachineInstance Ready（<120s）
     （首次拉取镜像需要 2-5 分钟，后续启动 30-60s）
...
```

### 5.3 多节点拓扑启动（关键难点）

```
[Lab Controller]
  1. 解析 topology.nodes + topology.edges
  2. 创建 NetworkAttachmentDefinition（Multus）
     - internal-net-{sessionId}: 内网 10.10.x.x
     - external-net-{sessionId}: 边界网络
  3. 按依赖顺序创建节点：
     - 无前置依赖的节点先启动（如数据库）
     - 有 depends_on 的节点等前置节点 Ready
  4. 注入 /etc/hosts 和 DNS
     - 让节点间可通过名称互访（firewall.lab → dvwa.lab）
  5. 应用 NetworkPolicy 白名单
     - 只允许拓扑内定义的连接
```

示例 Pod 定义片段（带多网卡）：

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: firewall
  namespace: edu-labs-student-001
  annotations:
    k8s.v1.cni.cncf.io/networks: |
      [
        {"name": "external-net-lab-3e9f2a"},
        {"name": "internal-net-lab-3e9f2a"}
      ]
spec:
  containers:
    - name: firewall
      image: harbor.edu.local/edu/ubuntu-firewall:latest
      securityContext:
        capabilities:
          add: ["NET_ADMIN"]   # 网络实验需要
      resources:
        requests: { cpu: 1, memory: 2Gi }
        limits:   { cpu: 2, memory: 4Gi }
```

### 5.4 会话超时与回收

```
定时任务（每分钟）：
  遍历所有 Running 状态的 LabSession
  ├── endsAt < now → 触发 Stopping 流程
  ├── endsAt - now < 10min → 推送"即将超时"通知给学生
  └── 学生无活跃 > 60min → 标记 idle，等待用户确认或强制回收

Stopping 流程：
  1. 保存工作区快照（PVC → MinIO 归档）
  2. 保存操作日志（operation_log → 数据库）
  3. 删除 Pod / VM
  4. 保留 PVC 24h（学生可再次启动恢复）
  5. 更新 LabSession.status.phase = Ended
```

---

## 6. 网络隔离设计

### 6.1 隔离层级

```
Layer 1: Namespace 级（粗粒度）
  每个学生独占一个 namespace
  跨 ns 默认不通（NetworkPolicy 默认拒绝）

Layer 2: NetworkPolicy（精细控制）
  学生 ns 内部：
  - 允许同拓扑内节点互通
  - 允许访问 DNS / 镜像仓库
  - 允许受限的外网访问（限速 1Mbps）
  - 拒绝访问其他学生 ns
  - 拒绝访问系统 ns

Layer 3: Multus + macvlan（网络实验）
  OSPF / VLAN / 路由实验场景
  每个节点多网卡，模拟真实拓扑

Layer 4: Pod 内部
  容器禁用 privileged
  SecurityContext: runAsNonRoot
  AppArmor + Seccomp profile
```

### 6.2 NetworkPolicy 示例

**默认拒绝所有流量**（学生 ns 初始化时创建）：

```yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: default-deny-all
  namespace: edu-labs-student-001
spec:
  podSelector: {}
  policyTypes: [Ingress, Egress]
```

**允许 DNS**：
```yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: allow-dns
spec:
  podSelector: {}
  policyTypes: [Egress]
  egress:
    - to:
        - namespaceSelector:
            matchLabels: {name: kube-system}
      ports:
        - port: 53
          protocol: UDP
```

**允许镜像仓库**、**允许拓扑内节点通信** 等按需叠加。

### 6.3 出网限速

使用 Calico 的 `bandwidth` 注解：

```yaml
annotations:
  kubernetes.io/egress-bandwidth: "1M"
  kubernetes.io/ingress-bandwidth: "10M"
```

或在 Pod 出口加 traffic control（tc）。

### 6.4 高风险场景加强隔离

对于渗透测试、漏洞利用等课程：

1. **Kata Containers**：将 Pod 跑在轻量 VM 里（基于 KVM）
2. **单独节点组**：打 taint，渗透课 Pod 独占物理机
3. **额外监控**：采集 syscall + 网络流量到 SIEM

```yaml
# 渗透课 Pod 使用 Kata runtime
spec:
  runtimeClassName: kata-clh
  containers:
    - name: kali
      image: ...
```

---

## 7. 存储设计

### 7.1 存储类型

| 类型 | 用途 | 实现 |
|---|---|---|
| **Workspace PV** | 学生工作目录（代码、数据） | Longhorn Volume，按学生隔离 |
| **VM 根盘** | KubeVirt VM 操作系统盘 | Longhorn + ReadWriteOnce |
| **镜像缓存** | 基础镜像本地缓存 | 节点本地 NVMe SSD |
| **归档存储** | 已结束实训的快照 | MinIO 对象存储 |
| **临时存储** | Pod 临时文件 | emptyDir（内存或本地） |

### 7.2 工作区生命周期

```
学生首次启动实训
  → 创建 PVC (10GB, ReadWriteOnce, Longhorn)
  → 挂载到 Pod /workspace
  → 预置课程初始文件（git clone 或从 template volume 拷贝）

学生操作期间
  → 实时写入 PVC
  → Longhorn 自动同步到 2 个副本

学生结束/超时
  → Pod 销毁，PVC 保留
  → 24 小时内再次启动 → 自动挂载恢复
  → 超过 24 小时 → 快照归档到 MinIO + PVC 删除

学生提交实训
  → 触发快照：Longhorn Snapshot → MinIO
  → operation_log 写入数据库
```

### 7.3 VM 镜像管理

```
[教师上传 ISO/qcow2 → Harbor]
       ↓
[CDI DataVolume 导入]
       ↓
[DataSource 作为 Template]
       ↓
[每个 VM 实例 copy-on-write 克隆]
  速度：秒级克隆
  存储：仅保存 delta
```

---

## 8. 连接方式实现

### 8.1 Web 终端（最常用）

```
[学生浏览器 xterm.js]
       │ WebSocket
       ▼
[lab-svc Terminal Proxy]
       │ exec API
       ▼
[K8s API Server]
       │ CRI streaming
       ▼
[目标 Pod 的 bash]
```

实现要点：
- 前端：xterm.js
- 后端：go-client 的 `PodExecOptions` + WebSocket 透传
- 鉴权：校验 JWT → 验证 userId 对应 LabSession

### 8.2 VNC 桌面

```
[学生浏览器 noVNC]
       │ WebSocket
       ▼
[lab-svc VNC Proxy]
       │ TCP
       ▼
[Pod sidecar: websockify]
       │ TCP 5900
       ▼
[Pod 主容器: xvnc + xfce4]
```

VNC 容器典型镜像：
- Kali: `kasmweb/kali-rolling-desktop`
- Ubuntu 桌面: `consol/ubuntu-xfce-vnc`

### 8.3 Web 预览（学生 Web 服务对外）

```
[学生浏览器] → GET https://preview-lab-3e9f2a.labs.edu.local
       │
       ▼
[Traefik Ingress]
       │ 按 hostname 路由
       ▼
[Service: lab-3e9f2a-preview]
       │
       ▼
[Pod:5000]
```

通过通配 DNS + wildcard TLS 证书：
```
*.labs.edu.local → Traefik Ingress VIP
```

### 8.4 Jupyter 接入

JupyterLab 原生支持多用户，但我们用**单人 Pod 独占**方案（更简单）：

```
[学生浏览器]
       │ HTTPS + WebSocket
       ▼
[Traefik Ingress]
       │ 路径路由
       ▼
[Pod: jupyter/scipy]
       └─ 环境变量注入 Token
       └─ 挂载 /workspace PVC
```

### 8.5 摄像头/麦克风（AI 实验）

**方案 A（推荐）：浏览器直连 WebRTC**
- Pod 内运行 WebRTC server（如 `aiortc`）
- 学生浏览器 getUserMedia → 通过信令服务器协商 → 建立 P2P 连接
- Pod 内的 Notebook 从 WebRTC 流读取帧

**方案 B：WebSocket 流**
- 浏览器 MediaRecorder → WebSocket 上传视频帧
- Pod 内持续读取解码
- 延迟略高但实现简单

建议采用 B 方案，原型已按此设计。

---

## 9. 资源调度与配额

### 9.1 节点池分组（Taints + Tolerations）

```yaml
# 节点打标签
kubectl taint node worker-1 lab-pool=container:NoSchedule
kubectl taint node worker-10 lab-pool=vm:NoSchedule
kubectl taint node worker-20 lab-pool=gpu:NoSchedule

# 容器类实训 Pod 必须带 toleration
spec:
  tolerations:
    - key: lab-pool
      value: container
      effect: NoSchedule
  nodeSelector:
    lab-pool: container
```

### 9.2 资源配额（ResourceQuota）

按学生限制：

```yaml
apiVersion: v1
kind: ResourceQuota
metadata:
  name: student-quota
  namespace: edu-labs-student-001
spec:
  hard:
    requests.cpu: "8"
    requests.memory: 16Gi
    requests.storage: 40Gi
    pods: "5"
    count/virtualmachines.kubevirt.io: "3"
```

### 9.3 优先级与抢占

```
高优先级：正在进行的考试实训
中优先级：课程实训
低优先级：预发布测试、临时 Pod
```

```yaml
apiVersion: scheduling.k8s.io/v1
kind: PriorityClass
metadata:
  name: exam-priority
value: 10000
globalDefault: false
```

### 9.4 自动扩缩

**Cluster Autoscaler**：节点数量弹性
- 高峰期（考试 / 课程高峰）自动增加节点
- 低谷期（晚上/周末）缩减节点

**HPA**：应用服务水平扩展
- lab-svc、Ingress 按 CPU 自动扩缩

**预留策略**：
- 工作日白天保持 80% 节点在线
- 低谷期最少保留 30%

---

## 10. GPU 支持

### 10.1 GPU Operator 安装

```bash
helm install --wait --generate-name \
  -n gpu-operator --create-namespace \
  nvidia/gpu-operator
```

自动部署：
- Driver DaemonSet
- Container Toolkit
- Device Plugin
- DCGM Exporter（监控）

### 10.2 GPU 共享

**方案 A：整卡独占（简单）**
```yaml
resources:
  limits:
    nvidia.com/gpu: "1"
```
适合：训练大模型

**方案 B：MIG 切分（Ampere/Hopper）**
- A100 可切 7 份独立实例
- 硬件级隔离

**方案 C：Time-slicing（共享）**
- 多个 Pod 共享一张卡
- 轮转调度
- 适合：推理、教学演示

教学平台推荐 B + C 组合：AI 训练课用 MIG，AI 推理/演示用 Time-slicing。

### 10.3 GPU 模板示例

```yaml
apiVersion: edu.local/v1
kind: EnvTemplate
metadata:
  name: pytorch-training
spec:
  baseImage: harbor.edu.local/edu/pytorch:2.2-cuda12
  resources:
    cpu: "8"
    memory: 32Gi
    gpu:
      enabled: true
      count: 1
      type: "nvidia.com/mig-1g.10gb"   # MIG 切分
```

---

## 11. 镜像管理

### 11.1 Harbor 镜像仓库

```
harbor.edu.local/
├── edu/                        # 内置模板镜像
│   ├── ubuntu-base:22.04
│   ├── python-datascience:v2
│   ├── kali-desktop:latest
│   ├── dvwa-target:latest
│   └── pytorch:2.2-cuda12
├── teacher/                    # 教师自建镜像
│   └── wang-prof/cloud-native:v1
└── cache/                      # 外部镜像缓存
    └── docker.io/library/nginx
```

### 11.2 镜像构建流水线

**AI 环境工坊生成的 Dockerfile 如何进入 Harbor**：

```
[AI 环境工坊] 生成 Dockerfile
       ↓
[lab-svc] 推送到 Git 仓库（GitLab）
       ↓
[Tekton / ArgoCD] 监听 Git 变化
       ↓
[Kaniko] 无特权构建镜像
       ↓
[Trivy] 漏洞扫描（阻断 CRITICAL 级别）
       ↓
[Harbor] 签名 + 推送
       ↓
[EnvTemplate] 更新 imageRef
```

### 11.3 镜像缓存加速

- 节点本地 Pull Through 缓存（dragonfly / kraken）
- 预热常用镜像（课程前自动预拉取）
- P2P 分发（大镜像如 Kali 5GB+）

---

## 12. 监控与可观测性

### 12.1 监控指标

| 指标 | 说明 | 告警阈值 |
|---|---|---|
| LabSession 创建成功率 | 过去 5min | < 95% |
| LabSession 创建时长 P99 | | > 180s |
| 节点 CPU 利用率 | | > 85% 持续 10min |
| 节点内存利用率 | | > 90% |
| Longhorn Volume 健康 | | 任一 degraded |
| VM Ready 时间 | | > 300s |
| GPU 使用率 | | 日均 < 30%（资源浪费） |
| 跨学生网络流量 | | > 0（告警） |
| 实训超时未回收 | | 存在 idle > 2h |

### 12.2 日志收集

```
[Pod stdout] → [Promtail] → [Loki] → [Grafana]
[VM console] → serial console → 同上
[Audit] → [Kubernetes audit log] → [Loki] → [SIEM]
```

### 12.3 追踪

lab-svc 的创建实例操作接入 Jaeger，可看到完整链路：
```
POST /lab/sessions
  ├── authz.check (12ms)
  ├── quota.check (8ms)
  ├── k8s.createNS (45ms)
  ├── k8s.createPVC (120ms)
  ├── k8s.createPod (80ms)
  └── wait.podReady (28s)
  Total: 28.3s
```

---

## 13. 安全基线

### 13.1 Pod 安全基线

使用 Kyverno 强制策略：

```yaml
apiVersion: kyverno.io/v1
kind: ClusterPolicy
metadata:
  name: lab-pod-security
spec:
  validationFailureAction: Enforce
  rules:
    - name: no-privileged
      match:
        resources:
          kinds: [Pod]
          namespaces: ["edu-labs-*"]
      validate:
        message: "不允许特权容器"
        pattern:
          spec:
            containers:
              - =(securityContext):
                  =(privileged): false
    - name: must-have-limits
      match:
        resources:
          kinds: [Pod]
          namespaces: ["edu-labs-*"]
      validate:
        message: "必须设置资源限制"
        pattern:
          spec:
            containers:
              - resources:
                  limits:
                    cpu: "?*"
                    memory: "?*"
```

### 13.2 准入控制策略

- 禁用 `hostNetwork` / `hostPID` / `hostIPC`
- 禁用 `hostPath` 挂载（少数系统组件例外）
- 禁用 root 容器（除非 `runAsNonRoot: false` 显式声明）
- 必须声明 requests/limits
- 禁止 `privileged: true`

### 13.3 镜像签名

- 使用 Cosign 签名镜像
- Kyverno 强制只允许签名镜像运行

### 13.4 机密管理

- 数据库密码、API Key 存 Vault
- 注入 Pod 用 External Secrets Operator
- 绝不硬编码

### 13.5 审计

所有关键操作入审计日志：
- 学生创建/销毁 LabSession
- 管理员修改 EnvTemplate
- 跨学生网络访问尝试
- 资源配额触碰

---

## 14. 灾备与高可用

### 14.1 控制平面 HA

```
3 × master 节点
  ├── etcd（3 副本）
  ├── kube-apiserver（Active-Active）
  ├── kube-controller-manager（主备）
  └── kube-scheduler（主备）
```

VIP + Keepalived 或外部 LB。

### 14.2 数据备份

| 数据 | 策略 |
|---|---|
| etcd | 每小时快照 + 每日完整备份到 MinIO |
| Longhorn Volume | 每日快照，保留 7 天 |
| VM 镜像 | Harbor 跨区域复制 |
| 学生工作区 | 每 2 小时增量快照 |
| 审计日志 | 实时写入独立存储 |

### 14.3 故障演练

- 每月一次：杀掉一个 master，验证集群正常
- 每季度一次：整节点断电演练
- 每半年一次：机房级灾备演练

### 14.4 RTO / RPO 目标

- 单节点故障：RTO 0（自动迁移）、RPO 0
- 控制平面故障：RTO < 5min、RPO < 1min
- 机房灾备：RTO < 2h、RPO < 15min

---

## 15. 容量规划

### 15.1 起步规模（500 学生）

| 组 | 数量 | 规格 |
|---|---|---|
| Master | 3 | 8C 32G SSD 200G |
| Container Pool | 4 | 16C 64G SSD 500G |
| VM Pool | 3 | 32C 128G NVMe 1T |
| GPU | 1 | 32C 128G + RTX 4090 × 2 |
| Storage (Longhorn) | 3 | 16C 32G NVMe 4T |
| Total | 14 | 约 220 核 / 720G 内存 |

### 15.2 测算公式

**容器实训密度**：
```
单容器平均 4C 8G
节点 16C 64G × 0.7（预留）= 11C 45G
  → 单节点约 3 个容器（按内存）
4 个容器节点 → 12 个并发容器实训
```

**VM 实训密度**：
```
单 VM 平均 4C 8G
节点 32C 128G × 0.6（KVM 开销大）= 19C 77G
  → 单节点约 9 个 VM
3 个 VM 节点 → 27 个并发 VM 实训
```

**总计并发**：约 40 个同时实训，考虑到不是所有学生同时在线，支撑 500 学生规模足够。

### 15.3 扩容方案

```
500 → 1500 学生：
  增加 2 × Container Pool + 1 × VM Pool
  加装 1 节 GPU
  约 +¥80 万硬件
```

---

## 16. 部署步骤（Runbook）

### 16.1 集群初始化（Day 1）

```bash
# 1. 安装 K8s（kubeadm）
sudo kubeadm init --control-plane-endpoint=lb.k8s.edu.local \
  --upload-certs \
  --pod-network-cidr=10.244.0.0/16

# 2. 安装 Calico
kubectl apply -f https://.../calico.yaml

# 3. 安装 Multus
kubectl apply -f https://.../multus-daemonset.yml

# 4. 安装 Longhorn
helm install longhorn longhorn/longhorn \
  -n longhorn-system --create-namespace

# 5. 安装 KubeVirt
export VERSION=v1.2.0
kubectl apply -f https://github.com/kubevirt/kubevirt/releases/download/${VERSION}/kubevirt-operator.yaml
kubectl apply -f https://github.com/kubevirt/kubevirt/releases/download/${VERSION}/kubevirt-cr.yaml

# 6. 安装 CDI
export VERSION=v1.58.0
kubectl apply -f https://github.com/kubevirt/containerized-data-importer/releases/download/${VERSION}/cdi-operator.yaml
kubectl apply -f https://github.com/kubevirt/containerized-data-importer/releases/download/${VERSION}/cdi-cr.yaml

# 7. 安装 Harbor
helm install harbor harbor/harbor \
  -n harbor --create-namespace

# 8. 安装 Traefik
helm install traefik traefik/traefik \
  -n traefik --create-namespace

# 9. 安装 Kyverno
helm install kyverno kyverno/kyverno \
  -n kyverno --create-namespace

# 10. 安装监控
helm install kube-prometheus-stack prometheus-community/kube-prometheus-stack \
  -n monitoring --create-namespace
helm install loki grafana/loki-stack \
  -n monitoring
```

### 16.2 部署自研 Lab Controller（Day 2）

```bash
# 1. CRD 定义
kubectl apply -f manifests/crds/envtemplate-crd.yaml
kubectl apply -f manifests/crds/labsession-crd.yaml
kubectl apply -f manifests/crds/labtopology-crd.yaml

# 2. Controller 部署
kubectl apply -f manifests/lab-controller/

# 3. 默认模板
kubectl apply -f manifests/templates/
```

### 16.3 部署业务服务（Day 3）

```bash
kubectl apply -f manifests/lab-svc/
kubectl apply -f manifests/connection-proxy/
```

### 16.4 冒烟测试

```bash
# 创建一个测试 LabSession
kubectl apply -f tests/smoke-session.yaml

# 等待 Ready
kubectl wait --for=condition=Ready labsession/test-001 --timeout=180s

# 验证连接
curl https://labs.edu.local/terminal/test-001
```

---

## 17. 与 lab-svc 的对接

`lab-svc`（Go 服务）操作 K8s 的方式：

```go
// 创建实训会话
package lab

import (
    "context"
    "k8s.io/client-go/dynamic"
    metav1 "k8s.io/apimachinery/pkg/apis/meta/v1"
    "k8s.io/apimachinery/pkg/apis/meta/v1/unstructured"
    "k8s.io/apimachinery/pkg/runtime/schema"
)

var labSessionGVR = schema.GroupVersionResource{
    Group:    "edu.local",
    Version:  "v1",
    Resource: "labsessions",
}

func (s *Service) CreateLabSession(ctx context.Context, req *CreateReq) (*Session, error) {
    // 1. 校验权限、配额
    if err := s.checkQuota(req.UserID); err != nil {
        return nil, err
    }

    // 2. 确保 namespace 存在
    ns := fmt.Sprintf("edu-labs-student-%d", req.UserID)
    s.ensureNamespace(ctx, ns)

    // 3. 生成 LabSession CRD
    session := &unstructured.Unstructured{}
    session.SetAPIVersion("edu.local/v1")
    session.SetKind("LabSession")
    session.SetName(generateSessionID())
    session.SetNamespace(ns)
    session.Object["spec"] = map[string]interface{}{
        "studentId": req.UserID,
        "lessonId":  req.LessonID,
        "duration":  req.Duration,
        "topology":  req.Topology,
    }

    // 4. 提交到 K8s
    created, err := s.k8sClient.Resource(labSessionGVR).
        Namespace(ns).
        Create(ctx, session, metav1.CreateOptions{})
    if err != nil {
        return nil, err
    }

    // 5. 写入 DB（便于查询/统计）
    s.db.Save(&LabSessionRecord{...})

    return &Session{...}, nil
}
```

Controller 反向推送事件：

```go
// Watch LabSession 变化，推送给前端
func (s *Service) WatchSession(ctx context.Context, sessionID string, out chan<- *Event) {
    watcher, _ := s.k8sClient.Resource(labSessionGVR).
        Namespace(...).
        Watch(ctx, metav1.ListOptions{
            FieldSelector: fmt.Sprintf("metadata.name=%s", sessionID),
        })
    for event := range watcher.ResultChan() {
        // 解析 phase 变化，推送到前端
        out <- &Event{Phase: ..., Endpoints: ...}
    }
}
```

---

## 18. 风险与应对

| 风险 | 影响 | 应对 |
|---|---|---|
| KubeVirt 虚拟机首次启动慢（5 分钟） | 学生体验差 | 预拉取镜像 + 镜像预热 |
| 多节点拓扑创建失败 | 实训无法开始 | 原子操作，一失败全回滚 |
| NetworkPolicy 规则过多导致性能下降 | 网络延迟 | 使用 Calico eBPF 模式 |
| Longhorn 单节点故障数据不可用 | 学生工作丢失 | 3 副本 + 频繁快照 |
| GPU 资源争抢 | 训练任务饿死 | 优先级 + 排队 |
| 学生容器逃逸 | 安全事故 | Kata 隔离 + 审计 + Kyverno |
| Kali 镜像滥用攻击外部 | 法律风险 | 出网白名单 + 流量审计 |
| 集群规模扩大到 100 节点 | 控制面压力 | etcd 拆分 + 分片 |

---

## 19. Phase 3 开发任务关联

本设计对应 `tasks.md` Phase 3 的任务清单：

- [ ] **3.1.1** 集群搭建与基础组件（Week 1-2，OP）
- [ ] **3.1.2** Lab Controller（CRD + Operator）开发（Week 2-4，BE-2）
- [ ] **3.1.3** EnvTemplate 管理 API（Week 3，BE-2）
- [ ] **3.1.4** LabSession 创建/查询/销毁 API（Week 3-4，BE-2）
- [ ] **3.1.5** Connection Proxy（Terminal/VNC/Web）（Week 4，BE-2）
- [ ] **3.2.1** LabTopology CRD 设计（Week 4，BE-2）
- [ ] **3.2.2** 多节点拓扑编排逻辑（Week 5，BE-2）
- [ ] **3.2.3** Multus 多网卡方案验证（Week 5，OP）
- [ ] **3.3.1** KubeVirt VM 模板支持（Week 5-6，BE-2 + OP）
- [ ] **3.3.2** 安全隔离策略（Week 6，OP）
- [ ] **3.4.1** 工作区持久化（Longhorn）（Week 3，OP）
- [ ] **3.4.2** 会话超时与回收（Week 4，BE-2）
- [ ] **3.5.1** GPU 调度接入（Week 6，OP）
- [ ] **3.6.1** 监控告警对接（Week 7，OP）

---

## 附录 A：术语表

| 术语 | 说明 |
|---|---|
| CRD | Custom Resource Definition，K8s 自定义资源 |
| Operator | 监听 CRD 并调谐的控制器 |
| Pod | K8s 最小调度单元 |
| KubeVirt | 让 K8s 能管理虚拟机的扩展 |
| virt-launcher | KubeVirt 中每个 VM 对应的 Pod |
| Multus | 支持 Pod 多网卡的 CNI 插件 |
| Longhorn | 云原生分布式块存储 |
| CDI | KubeVirt 镜像导入工具 |
| Kyverno | K8s 策略引擎，准入控制 |
| MIG | NVIDIA Multi-Instance GPU |
| Kata Containers | 基于轻量 VM 的容器运行时 |
| eBPF | Linux 内核可编程技术，Calico 用于加速 |
| NetworkPolicy | K8s 网络隔离策略 |
| PVC / PV | 持久卷声明 / 持久卷 |

## 附录 B：参考资料

- KubeVirt 官方文档：https://kubevirt.io/user-guide/
- Longhorn 文档：https://longhorn.io/docs/
- Calico NetworkPolicy：https://docs.tigera.io/calico/latest/network-policy/
- Kyverno Policies：https://kyverno.io/policies/
- Multus CNI：https://github.com/k8snetworkplumbingwg/multus-cni
- NVIDIA GPU Operator：https://docs.nvidia.com/datacenter/cloud-native/gpu-operator/
