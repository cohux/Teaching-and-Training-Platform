// 批量截图脚本
// 用法：
//   cd 项目根目录
//   npm init -y
//   npm install puppeteer
//   node scripts/screenshot-all.js

const puppeteer = require('puppeteer');
const fs = require('fs');
const path = require('path');

const PROTOTYPE_DIR = path.join(__dirname, '../prototype');
const OUTPUT_DIR = path.join(__dirname, '../prototype-images');

// 不同页面使用不同视口尺寸
const VIEWPORT_RULES = [
  { pattern: /dashboard-big\.html$/, width: 1920, height: 1080 },
  { pattern: /jupyter-lab\.html$/, width: 1600, height: 1000 },
  { pattern: /(topology-edit|paper-edit|research-assistant)\.html$/, width: 1600, height: 1000 },
  { pattern: /.*/, width: 1440, height: 900 }, // 默认
];

function getViewport(filePath) {
  for (const rule of VIEWPORT_RULES) {
    if (rule.pattern.test(filePath)) return { width: rule.width, height: rule.height };
  }
  return { width: 1440, height: 900 };
}

// 递归找所有 HTML
function findHtmlFiles(dir, fileList = []) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);
    if (stat.isDirectory()) {
      findHtmlFiles(filePath, fileList);
    } else if (file.endsWith('.html')) {
      fileList.push(filePath);
    }
  }
  return fileList;
}

(async () => {
  if (!fs.existsSync(OUTPUT_DIR)) fs.mkdirSync(OUTPUT_DIR, { recursive: true });

  const htmlFiles = findHtmlFiles(PROTOTYPE_DIR);
  console.log(`发现 ${htmlFiles.length} 个 HTML 文件`);

  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  for (let i = 0; i < htmlFiles.length; i++) {
    const htmlPath = htmlFiles[i];
    const relativePath = path.relative(PROTOTYPE_DIR, htmlPath);
    const outputName = relativePath.replace(/[\/\\]/g, '__').replace('.html', '.png');
    const outputPath = path.join(OUTPUT_DIR, outputName);

    const viewport = getViewport(htmlPath);

    console.log(`[${i + 1}/${htmlFiles.length}] ${relativePath} → ${viewport.width}x${viewport.height}`);

    const page = await browser.newPage();
    await page.setViewport(viewport);
    await page.goto(`file://${htmlPath}`, { waitUntil: 'networkidle0', timeout: 30000 });
    // 等动画稳定
    await new Promise(r => setTimeout(r, 500));

    await page.screenshot({
      path: outputPath,
      fullPage: true,  // 截取完整页面（含滚动部分）
      type: 'png',
    });

    await page.close();
  }

  await browser.close();
  console.log(`\n✓ 完成！图片保存在：${OUTPUT_DIR}`);
  console.log(`  共生成 ${htmlFiles.length} 张截图`);
})();
