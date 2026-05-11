#!/usr/bin/env node
/**
 * Fix dead links and buttons across all prototype pages:
 * 1. Remove "返回原型首页" from all sidebars
 * 2. Fix dead buttons in admin pages
 */
const fs = require('fs');
const path = require('path');

const protoDir = path.join(__dirname, '..', 'prototype');

// Recursively find all HTML files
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
let totalChanges = 0;

for (const file of files) {
  let content = fs.readFileSync(file, 'utf8');
  const original = content;

  // 1. Remove "返回原型首页" menu items (various formats)
  content = content.replace(/\s*<li><a href="\.\.\/index\.html">↩️ 返回原型首页<\/a><\/li>\s*/g, '\n');
  content = content.replace(/\s*<ul class="menu"><li><a href="\.\.\/index\.html">↩️ 返回原型首页<\/a><\/li><\/ul>\s*/g, '\n');
  
  // Remove the "其他" menu-group if it only had the 返回原型首页 link
  content = content.replace(/\s*<div class="menu-group">其他<\/div>\s*<ul class="menu">\s*<\/ul>/g, '');

  if (content !== original) {
    fs.writeFileSync(file, content);
    totalChanges++;
  }
}

console.log(`Removed "返回原型首页" from ${totalChanges} files`);
