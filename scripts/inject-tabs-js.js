#!/usr/bin/env node
/**
 * 注入 tabs.js 到所有原型页面的 </body> 前
 */
const fs = require('fs');
const path = require('path');

const protoDir = path.join(__dirname, '..', 'prototype');

function findHtml(dir) {
  let results = [];
  for (const f of fs.readdirSync(dir)) {
    const full = path.join(dir, f);
    if (fs.statSync(full).isDirectory()) results = results.concat(findHtml(full));
    else if (f.endsWith('.html')) results.push(full);
  }
  return results;
}

const files = findHtml(protoDir);
const scriptTag = '<script src="../assets/js/tabs.js"></script>';
const scriptTagRoot = '<script src="./assets/js/tabs.js"></script>';

let injected = 0;
for (const file of files) {
  let content = fs.readFileSync(file, 'utf8');
  
  // Skip if already has tabs.js
  if (content.includes('tabs.js')) continue;
  
  // Skip special pages (login, index redirect, error-pages, dashboard-big, exam-monitor)
  const basename = path.basename(file);
  if (basename === 'index.html') continue;
  
  // Determine relative path
  const relDir = path.relative(protoDir, path.dirname(file));
  const tag = relDir ? scriptTag : scriptTagRoot;
  
  // Inject before </body>
  if (content.includes('</body>')) {
    content = content.replace('</body>', `${tag}\n</body>`);
    fs.writeFileSync(file, content);
    injected++;
  }
}

console.log(`Injected tabs.js into ${injected} files`);
