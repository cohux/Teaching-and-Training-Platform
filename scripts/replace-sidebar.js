#!/usr/bin/env node
/**
 * 批量替换学生端 sidebar：
 * 旧菜单有"视频学习 / 文档资料 / 实训中心 / 在线考试"——这些是从课程内部进入的学习场景，
 * 不应该出现在全局导航。新 sidebar 改为业务系统菜单。
 *
 * 用法：node scripts/replace-sidebar.js
 */
const fs = require('fs');
const path = require('path');

const studentDir = path.join(__dirname, '..', 'prototype', 'student');

const menuItems = [
  { href: 'dashboard.html',       icon: '🏠', label: '工作台' },
  { href: 'course-catalog.html',  icon: '🧭', label: '课程中心' },
  { href: 'my-courses.html',      icon: '📚', label: '我的课程' },
  { href: 'my-labs.html',         icon: '💻', label: '我的实训' },
  { href: 'my-exams.html',        icon: '📝', label: '我的考试' },
  { href: 'certificates.html',    icon: '🏅', label: '我的证书' },
  { href: 'my-notes.html',        icon: '📓', label: '我的笔记' },
  { href: 'discussion.html',      icon: '💬', label: '讨论广场' },
  { href: 'ai-assistant.html',    icon: '🤖', label: 'AI 助手' },
  { href: 'profile.html',         icon: '📊', label: '学习画像' },
  { href: 'notifications.html',   icon: '🔔', label: '消息通知' },
  { href: 'settings.html',        icon: '⚙️', label: '个人设置' },
];

// 不同页面应该高亮哪个菜单项
const activeMap = {
  'dashboard.html':           'dashboard.html',
  'course-catalog.html':      'course-catalog.html',
  'course-detail.html':       'course-catalog.html',
  'course-syllabus.html':     'my-courses.html',
  'course-reviews.html':      'course-catalog.html',
  'course-faq.html':          'course-catalog.html',
  'course-progress.html':     'my-courses.html',
  'my-courses.html':          'my-courses.html',
  // 课程内的学习场景 —— 高亮"我的课程"
  'video.html':               'my-courses.html',
  'document.html':            'my-courses.html',
  'course-notes.html':        'my-notes.html',
  'course-resources.html':    'my-courses.html',
  'course-discussion.html':   'discussion.html',
  // 实训
  'my-labs.html':             'my-labs.html',
  'lab.html':                 'my-labs.html',
  'jupyter-lab.html':         'my-labs.html',
  'lab-report.html':          'my-labs.html',
  'auto-grade.html':          'my-labs.html',
  // 考试
  'my-exams.html':            'my-exams.html',
  'exam.html':                'my-exams.html',
  'exam-prepare.html':        'my-exams.html',
  'score-report.html':        'my-exams.html',
  'chapter-quiz.html':        'my-courses.html',
  'quiz-result.html':         'my-courses.html',
  // 其他
  'certificates.html':        'certificates.html',
  'my-notes.html':            'my-notes.html',
  'discussion.html':          'discussion.html',
  'ai-assistant.html':        'ai-assistant.html',
  'profile.html':             'profile.html',
  'notifications.html':       'notifications.html',
  'settings.html':            'settings.html',
};

function renderSidebar(file) {
  const active = activeMap[file] || file;
  const menus = menuItems.map(it => {
    const cls = it.href === active ? ' class="active"' : '';
    return `      <li><a href="./${it.href}"${cls}>${it.icon} ${it.label}</a></li>`;
  }).join('\n');
  return `  <aside class="sidebar">
    <div class="brand">
      <div class="logo">E</div>
      <div class="name">EDU Platform<small>学生端</small></div>
    </div>
    <ul class="menu">
${menus}
    </ul>
    <div class="menu-group">其他</div>
    <ul class="menu">
      <li><a href="../index.html">↩️ 返回原型首页</a></li>
    </ul>
  </aside>`;
}

// 匹配 <aside class="sidebar"> ... </aside>（非贪婪，但要匹配到对应的闭合标签）
const sidebarRegex = /<aside class="sidebar">[\s\S]*?<\/aside>/;

const files = fs.readdirSync(studentDir)
  .filter(f => f.endsWith('.html'));

let changed = 0, skipped = 0;
for (const file of files) {
  // login 不需要 sidebar；jupyter-lab 有专属 IDE 侧栏；不替换
  if (file === 'login.html' || file === 'jupyter-lab.html') {
    console.log(`  skip (special): ${file}`);
    skipped++;
    continue;
  }
  const full = path.join(studentDir, file);
  let content = fs.readFileSync(full, 'utf8');
  if (!sidebarRegex.test(content)) {
    console.log(`  skip (no sidebar): ${file}`);
    skipped++;
    continue;
  }
  const newContent = content.replace(sidebarRegex, renderSidebar(file));
  if (newContent !== content) {
    fs.writeFileSync(full, newContent);
    console.log(`✓ updated: ${file}`);
    changed++;
  } else {
    skipped++;
  }
}
console.log(`\nDone. changed=${changed}, skipped=${skipped}`);
