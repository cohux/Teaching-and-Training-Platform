#!/usr/bin/env node
/**
 * 替换所有后台页面的 sidebar 为分组可展开版本
 */
const fs = require('fs');
const path = require('path');

const adminDir = path.join(__dirname, '..', 'prototype', 'admin');

// 新的分组 sidebar HTML
function renderSidebar(activeHref) {
  const groups = [
    {
      label: '工作台',
      items: [
        { href: 'dashboard.html', icon: '📈', label: '数据总览' },
        { href: 'dashboard-big.html', icon: '🖥', label: '实验大屏' },
      ]
    },
    {
      label: '教学管理',
      items: [
        { href: 'course-list.html', icon: '📚', label: '课程管理' },
        { href: 'course-design.html', icon: '🧩', label: '课程设计' },
        { href: 'class-list.html', icon: '🏫', label: '班级管理' },
        { href: 'video-upload.html', icon: '📹', label: '视频管理' },
      ]
    },
    {
      label: '考试题库',
      items: [
        { href: 'question-bank.html', icon: '🗂', label: '题库管理' },
        { href: 'paper-list.html', icon: '📋', label: '试卷管理' },
        { href: 'exam-list.html', icon: '🎯', label: '考试管理' },
        { href: 'ai-question.html', icon: '✨', label: 'AI 出题' },
      ]
    },
    {
      label: '实训环境',
      items: [
        { href: 'lab-env.html', icon: '⚙️', label: '环境管理' },
        { href: 'ai-env.html', icon: '🪄', label: 'AI 环境工坊' },
        { href: 'topology-list.html', icon: '🕸', label: '实验拓扑' },
        { href: 'grading.html', icon: '✏️', label: '实验批阅' },
      ]
    },
    {
      label: 'AI 与科研',
      items: [
        { href: 'research-assistant.html', icon: '📚', label: '教学科研助手' },
      ]
    },
    {
      label: '学生管理',
      items: [
        { href: 'user-list.html', icon: '👥', label: '用户管理' },
        { href: 'cert-review.html', icon: '🏅', label: '证书审核' },
      ]
    },
    {
      label: '系统',
      items: [
        { href: 'system-settings.html', icon: '⚙️', label: '系统设置' },
      ]
    },
  ];

  // 确定哪个 group 包含 active 项
  let activeGroup = -1;
  groups.forEach((g, gi) => {
    g.items.forEach(it => {
      if (it.href === activeHref) activeGroup = gi;
    });
  });

  let html = `  <aside class="sidebar">
    <div class="brand">
      <div class="logo">E</div>
      <div class="name">EDU Platform<small>管理后台</small></div>
    </div>\n`;

  groups.forEach((group, gi) => {
    const isOpen = gi === activeGroup || gi === 0; // 工作台始终展开 + 当前组展开
    html += `    <div class="menu-group" onclick="this.classList.toggle('collapsed')" style="cursor: pointer; user-select: none;">${group.label} <span style="float: right; font-size: 10px; opacity: 0.5;">${isOpen ? '▼' : '▶'}</span></div>\n`;
    html += `    <ul class="menu"${!isOpen ? ' style="display: none;"' : ''}>\n`;
    group.items.forEach(it => {
      const cls = it.href === activeHref ? ' class="active"' : '';
      html += `      <li><a href="./${it.href}"${cls}>${it.icon} ${it.label}</a></li>\n`;
    });
    html += `    </ul>\n`;
  });

  html += `  </aside>`;
  return html;
}

// 从文件名推断 active href
function getActiveHref(filename) {
  // 子页面映射到父菜单
  const map = {
    'course-design.html': 'course-design.html',
    'course-students.html': 'course-design.html',
    'course-discussion-admin.html': 'course-design.html',
    'course-settings.html': 'course-design.html',
    'resource-library.html': 'course-design.html',
    'lesson-editor.html': 'course-design.html',
    'env-template-edit.html': 'lab-env.html',
    'lab-instance.html': 'lab-env.html',
    'topology-edit.html': 'topology-list.html',
    'question-edit.html': 'question-bank.html',
    'question-import.html': 'question-bank.html',
    'paper-edit.html': 'paper-list.html',
    'exam-create.html': 'exam-list.html',
    'exam-monitor.html': 'exam-list.html',
    'exam-result.html': 'exam-list.html',
    'report-review.html': 'grading.html',
    'class-detail.html': 'class-list.html',
    'user-detail.html': 'user-list.html',
  };
  return map[filename] || filename;
}

const sidebarRegex = /<aside class="sidebar">[\s\S]*?<\/aside>/;

const files = fs.readdirSync(adminDir).filter(f => f.endsWith('.html'));
let changed = 0;

for (const file of files) {
  // Skip special pages
  if (file === 'login.html' || file === 'dashboard-big.html' || file === 'exam-monitor.html') continue;

  const full = path.join(adminDir, file);
  let content = fs.readFileSync(full, 'utf8');

  if (!sidebarRegex.test(content)) continue;

  const activeHref = getActiveHref(file);
  const newSidebar = renderSidebar(activeHref);
  const newContent = content.replace(sidebarRegex, newSidebar);

  if (newContent !== content) {
    fs.writeFileSync(full, newContent);
    changed++;
  }
}

console.log(`Updated admin sidebar in ${changed} files`);
