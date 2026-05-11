#!/usr/bin/env node
/**
 * 将学生端所有页面从 sidebar 布局改为顶部导航门户布局
 * 
 * 旧结构：
 *   <div class="app">
 *     <aside class="sidebar">...</aside>
 *     <div class="main">
 *       <div class="topbar">...</div>
 *       <div class="content">...</div>
 *     </div>
 *   </div>
 *
 * 新结构：
 *   <div class="portal">
 *     <header class="portal-nav">...</header>
 *     <main class="portal-main">
 *       <div class="portal-content">...</div>
 *     </main>
 *   </div>
 */
const fs = require('fs');
const path = require('path');

const studentDir = path.join(__dirname, '..', 'prototype', 'student');

// 页面到导航高亮的映射
const navMap = {
  'dashboard.html': 'home',
  'course-catalog.html': 'courses',
  'course-detail.html': 'courses',
  'course-syllabus.html': 'courses',
  'course-reviews.html': 'courses',
  'course-faq.html': 'courses',
  'course-progress.html': 'courses',
  'course-notes.html': 'courses',
  'course-resources.html': 'courses',
  'course-discussion.html': 'courses',
  'my-courses.html': 'my',
  'my-notes.html': 'my',
  'my-labs.html': 'lab',
  'my-exams.html': 'exam',
  'lab.html': 'lab',
  'lab-report.html': 'lab',
  'auto-grade.html': 'lab',
  'jupyter-lab.html': 'lab',
  'exam.html': 'exam',
  'exam-prepare.html': 'exam',
  'chapter-quiz.html': 'exam',
  'quiz-result.html': 'exam',
  'score-report.html': 'exam',
  'video.html': 'my',
  'document.html': 'my',
  'discussion.html': 'discuss',
  'ai-assistant.html': 'ai',
  'profile.html': 'profile',
  'certificates.html': 'profile',
  'notifications.html': 'home',
  'settings.html': 'profile',
};

function renderNav(file) {
  const active = navMap[file] || 'home';
  const items = [
    { id: 'home', href: 'dashboard.html', label: '首页' },
    { id: 'my', href: 'my-courses.html', label: '我的学习' },
    { id: 'courses', href: 'course-catalog.html', label: '课程中心' },
    { id: 'lab', href: 'my-labs.html', label: '实训' },
    { id: 'exam', href: 'my-exams.html', label: '考试' },
    { id: 'discuss', href: 'discussion.html', label: '讨论' },
    { id: 'ai', href: 'ai-assistant.html', label: 'AI 助手' },
  ];

  const navLinks = items.map(it => {
    const cls = it.id === active ? ' class="on"' : '';
    return `<a href="./${it.href}"${cls}>${it.label}</a>`;
  }).join('\n        ');

  return `  <header class="portal-nav">
    <div class="portal-nav-inner">
      <a href="./dashboard.html" class="portal-brand">
        <div class="portal-logo">E</div>
        <span>EDU Platform</span>
      </a>
      <nav class="portal-links">
        ${navLinks}
      </nav>
      <div class="portal-actions">
        <a href="./notifications.html" class="portal-icon-btn" title="消息">🔔</a>
        <a href="./profile.html" class="portal-avatar">明</a>
      </div>
    </div>
  </header>`;
}

// Regex to match the old sidebar + topbar structure
// We need to replace: <aside class="sidebar">...</aside> and the wrapping <div class="app"> / <div class="main"> / <div class="topbar">...</div>
const sidebarRegex = /<aside class="sidebar">[\s\S]*?<\/aside>/;
const appOpenRegex = /<div class="app">\s*/;
const mainOpenRegex = /\s*<div class="main">\s*/;
const topbarRegex = /\s*<div class="topbar">[\s\S]*?<\/div>\s*(?=\s*<div class="content">)/;
const contentOpenRegex = /<div class="content">/;

const files = fs.readdirSync(studentDir).filter(f => f.endsWith('.html'));
let changed = 0;

for (const file of files) {
  // Skip login and special full-screen pages
  if (file === 'login.html' || file === 'jupyter-lab.html' || file === 'exam.html' || file === 'exam-prepare.html') continue;

  const full = path.join(studentDir, file);
  let content = fs.readFileSync(full, 'utf8');

  // Skip if already converted
  if (content.includes('portal-nav')) continue;
  // Skip if no sidebar
  if (!sidebarRegex.test(content)) continue;

  const original = content;

  // 1. Remove sidebar
  content = content.replace(sidebarRegex, '');

  // 2. Replace <div class="app"> with <div class="portal">
  content = content.replace(appOpenRegex, '<div class="portal">\n');

  // 3. Replace <div class="main"> with the nav + <main class="portal-main">
  content = content.replace(mainOpenRegex, '\n' + renderNav(file) + '\n  <main class="portal-main">\n');

  // 4. Remove topbar (we'll keep the page-title info in a breadcrumb if needed)
  // Extract page title first
  const topbarMatch = content.match(/<div class="topbar">([\s\S]*?)<\/div>\s*(?=\s*<div class="(?:content|portal-content)">)/);
  if (topbarMatch) {
    content = content.replace(topbarMatch[0], '');
  }

  // 5. Replace <div class="content"> with <div class="portal-content">
  content = content.replace(/<div class="content">/, '<div class="portal-content">');

  // 6. Fix closing tags: </div></div></div> at end → </div></main></div>
  // The old structure had: </div><!--content--> </div><!--main--> </div><!--app-->
  // New structure needs: </div><!--portal-content--> </main> </div><!--portal-->
  // Replace the last three closing divs
  const closingPattern = /(<\/div>\s*)<\/div>\s*<\/div>\s*(<script|$)/;
  content = content.replace(closingPattern, '$1</main>\n</div>\n$2');

  if (content !== original) {
    fs.writeFileSync(full, content);
    changed++;
  }
}

console.log(`Converted ${changed} student pages to portal layout`);
