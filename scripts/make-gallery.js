// 生成原型图册 Markdown，方便预览所有截图
const fs = require('fs');
const path = require('path');

const IMG_DIR = path.join(__dirname, '../prototype-images');
const OUT = path.join(__dirname, '../prototype-images/GALLERY.md');

// 分组规则
const GROUPS = {
  '📱 导航': [/^index\.png$/, /^error-pages\.png$/],
  '🔐 认证': [/^auth__/],
  '🎓 学生端': [/^student__/],
  '🛡 管理后台': [/^admin__/],
};

const files = fs.readdirSync(IMG_DIR).filter(f => f.endsWith('.png')).sort();

let md = `# 在线教学实训平台 · 原型图册\n\n`;
md += `共 ${files.length} 张截图。每张图都是完整页面（含滚动部分）。\n\n`;

for (const [group, patterns] of Object.entries(GROUPS)) {
  const matched = files.filter(f => patterns.some(p => p.test(f)));
  if (matched.length === 0) continue;

  md += `## ${group}（${matched.length} 张）\n\n`;

  for (const f of matched) {
    const name = f.replace('.png', '').replace(/__/g, ' / ');
    md += `### ${name}\n\n`;
    md += `![${name}](./${f})\n\n`;
    md += `---\n\n`;
  }
}

fs.writeFileSync(OUT, md);
console.log(`✓ 画册已生成：${OUT}`);
console.log(`  共 ${files.length} 张图片`);
