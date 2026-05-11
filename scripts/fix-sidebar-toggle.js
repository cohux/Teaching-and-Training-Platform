#!/usr/bin/env node
/**
 * 修复后台 sidebar 的展开/折叠逻辑：
 * 把 onclick="this.classList.toggle('collapsed')" 改为调用 toggleMenu(this)
 * 同时移除 tabs.js 中的 menu-group 处理（避免冲突）
 */
const fs = require('fs');
const path = require('path');

const adminDir = path.join(__dirname, '..', 'prototype', 'admin');

const files = fs.readdirSync(adminDir).filter(f => f.endsWith('.html'));
let changed = 0;

for (const file of files) {
  if (file === 'login.html' || file === 'dashboard-big.html' || file === 'exam-monitor.html') continue;
  
  const full = path.join(adminDir, file);
  let content = fs.readFileSync(full, 'utf8');
  const original = content;

  // 替换 onclick 为 toggleMenu 调用
  content = content.replace(
    /onclick="this\.classList\.toggle\('collapsed'\)"/g,
    'onclick="toggleMenu(this)"'
  );

  if (content !== original) {
    // 在 </body> 前注入 toggleMenu 函数（如果还没有）
    if (!content.includes('function toggleMenu')) {
      content = content.replace(
        '<script src="../assets/js/tabs.js"></script>',
        `<script>
function toggleMenu(el) {
  var menu = el.nextElementSibling;
  if (!menu) return;
  var arrow = el.querySelector('span');
  if (menu.style.display === 'none') {
    menu.style.display = '';
    if (arrow) arrow.textContent = '▼';
  } else {
    menu.style.display = 'none';
    if (arrow) arrow.textContent = '▶';
  }
}
</script>
<script src="../assets/js/tabs.js"></script>`
      );
    }
    fs.writeFileSync(full, content);
    changed++;
  }
}

console.log(`Fixed sidebar toggle in ${changed} files`);
