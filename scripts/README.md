# 原型截图批量生成

使用 Puppeteer 把所有 `prototype/*.html` 渲染为 PNG 图片。

## 前置要求

- Node.js 16+

## 一键执行

```bash
# 在项目根目录执行
cd /Users/ya/app/codex/教学实训平台

# 初始化 package.json（第一次）
npm init -y

# 安装 puppeteer（会自动下载 Chromium，约 300MB）
npm install puppeteer

# 执行截图
node scripts/screenshot-all.js
```

## 输出

所有图片保存到 `prototype-images/` 目录，文件名使用 `__` 连接路径：

```
prototype-images/
├── index.png
├── error-pages.png
├── auth__login.png
├── student__dashboard.png
├── student__course-catalog.png
├── admin__dashboard-big.png           （1920×1080 大屏尺寸）
├── admin__topology-edit.png           （1600×1000）
├── admin__paper-edit.png              （1600×1000）
├── student__jupyter-lab.png           （1600×1000）
└── ... 共 64 张
```

## 视口尺寸规则

- `dashboard-big.html` → **1920×1080**（大屏沉浸式）
- `topology-edit / paper-edit / research-assistant / jupyter-lab` → **1600×1000**（三栏布局）
- 其他 → **1440×900**（默认桌面尺寸）
- 所有页面都开启 `fullPage: true`，会截取完整滚动内容

## 预计耗时

- 64 张截图约 3-5 分钟（取决于机器性能）
- 每张图约 100-500KB，合计约 20-40 MB

## 常见问题

**Q：截图内容缺失 / 动画未加载完**
A：调大 `scripts/screenshot-all.js` 里的等待时间（第 56 行 `500` 改为 `1500`）

**Q：想生成 JPG 减小体积**
A：修改脚本中 `type: 'png'` → `type: 'jpeg', quality: 85`

**Q：截图过大想压缩**
A：批量压缩可用：
```bash
npm install -g tinypng-cli  # 需要 API Key
# 或者用 ImageMagick
brew install imagemagick
mogrify -resize 80% prototype-images/*.png
```

**Q：想生成 PDF 文档**
A：Puppeteer 同样支持：把 `page.screenshot` 改为 `page.pdf({ path: ..., format: 'A4' })`

## 进阶：生成 Figma / Sketch 导入的画板

如果要给设计师交付：

```bash
# 1. 先截图为 PNG
node scripts/screenshot-all.js

# 2. 整理成 Markdown 画册
# 见下方 make-gallery.js
```

## 进阶：生成原型画册

见 `scripts/make-gallery.js`（如需）。
