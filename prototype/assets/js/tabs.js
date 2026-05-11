/**
 * 通用 Tab/Filter 切换逻辑
 * 自动为所有 .filter-tabs, .tabs (toolbar内), .res-filter .tabs, .notes-toolbar .tabs,
 * .disc-toolbar .tabs, .mc-toolbar .filter-tabs 中的 button 添加点击切换 .on 类
 * 
 * 同时处理 .chips 中的 .chip 元素切换
 */
document.addEventListener('DOMContentLoaded', function() {
  // 处理 button 类型的 tabs
  var tabContainers = document.querySelectorAll(
    '.filter-tabs, .toolbar .tabs, .res-filter .tabs, .notes-toolbar .tabs, ' +
    '.disc-toolbar .tabs, .mc-toolbar .filter-tabs, .rl-toolbar .filter, ' +
    '.filter-bar .tabs, .list-tabs, .status-filter, .view-tabs'
  );
  
  tabContainers.forEach(function(container) {
    var buttons = container.querySelectorAll('button');
    buttons.forEach(function(btn) {
      btn.addEventListener('click', function() {
        // 移除同级所有 button 的 .on
        buttons.forEach(function(b) { b.classList.remove('on'); });
        // 给当前按钮加 .on
        btn.classList.add('on');
      });
    });
  });

  // 处理 .chips 中的 .chip 元素
  var chipContainers = document.querySelectorAll('.chips, .filter-pill .chips, .filter-chips');
  chipContainers.forEach(function(container) {
    var chips = container.querySelectorAll('.chip');
    chips.forEach(function(chip) {
      chip.addEventListener('click', function() {
        chips.forEach(function(c) { c.classList.remove('on', 'active'); });
        chip.classList.add('on');
        chip.classList.add('active');
      });
    });
  });

  // 处理 exam status tabs (my-exams 页面的特殊结构)
  var examTabs = document.querySelectorAll('.exam-tabs button, .status-tabs button');
  if (examTabs.length > 0) {
    examTabs.forEach(function(btn) {
      btn.addEventListener('click', function() {
        examTabs.forEach(function(b) { b.classList.remove('on', 'active'); });
        btn.classList.add('on');
        btn.classList.add('active');
      });
    });
  }

  // 处理 design-tabs 中的 button（非链接型）
  var designTabs = document.querySelectorAll('.design-tabs button:not([onclick])');
  if (designTabs.length > 0) {
    designTabs.forEach(function(btn) {
      btn.addEventListener('click', function() {
        var parent = btn.parentElement;
        parent.querySelectorAll('button').forEach(function(b) { b.classList.remove('active'); });
        btn.classList.add('active');
      });
    });
  }

  // 处理 side-nav 中的 a 标签切换
  var sideNavs = document.querySelectorAll('.side-nav');
  sideNavs.forEach(function(nav) {
    var links = nav.querySelectorAll('a');
    links.forEach(function(link) {
      if (link.getAttribute('href') === '#') {
        link.addEventListener('click', function(e) {
          e.preventDefault();
          links.forEach(function(l) { l.classList.remove('on'); });
          link.classList.add('on');
        });
      }
    });
  });

  // 处理 .tag-cloud 中的 span 切换
  var tagClouds = document.querySelectorAll('.tag-cloud');
  tagClouds.forEach(function(cloud) {
    var tags = cloud.querySelectorAll('span');
    tags.forEach(function(tag) {
      tag.addEventListener('click', function() {
        tags.forEach(function(t) { t.classList.remove('hot'); });
        tag.classList.add('hot');
      });
    });
  });

  // 通用：任何包含 button.on 或 button.active 的容器，自动添加切换逻辑
  document.querySelectorAll('button.on, button.active').forEach(function(activeBtn) {
    var parent = activeBtn.parentElement;
    if (!parent) return;
    // 避免重复绑定（已被上面的选择器处理过的跳过）
    if (parent.dataset.tabsBound) return;
    parent.dataset.tabsBound = 'true';
    var siblings = parent.querySelectorAll('button');
    if (siblings.length < 2) return;
    siblings.forEach(function(btn) {
      // 跳过有 onclick 属性的按钮（已有自定义行为）
      if (btn.getAttribute('onclick')) return;
      btn.addEventListener('click', function() {
        siblings.forEach(function(b) { b.classList.remove('on', 'active'); });
        btn.classList.add('on');
        btn.classList.add('active');
      });
    });
  });

  // 处理所有 href="#" 的 a 标签 — 阻止跳转，模拟点击反馈
  document.querySelectorAll('a[href="#"]').forEach(function(link) {
    link.addEventListener('click', function(e) {
      e.preventDefault();
    });
  });

  // 处理 sidebar menu-group 展开/折叠（由页面内 toggleMenu 函数处理，此处跳过）

  // 处理 .filter-tree 中的 li 切换
  document.querySelectorAll('.filter-tree ul').forEach(function(ul) {
    var items = ul.querySelectorAll('li');
    items.forEach(function(item) {
      item.style.cursor = 'pointer';
      item.addEventListener('click', function() {
        items.forEach(function(i) { i.classList.remove('active'); });
        item.classList.add('active');
      });
    });
  });

  // 处理视图切换按钮组（卡片/列表等相邻 button）
  document.querySelectorAll('[style*="display: flex"][style*="gap: 4px"]').forEach(function(group) {
    var btns = group.querySelectorAll('button.btn.sm, .btn.sm');
    if (btns.length >= 2) {
      btns.forEach(function(btn) {
        btn.addEventListener('click', function() {
          btns.forEach(function(b) {
            b.style.background = '';
            b.style.color = '';
          });
          btn.style.background = 'var(--primary-light)';
          btn.style.color = 'var(--primary)';
        });
      });
    }
  });
});


/* ===== 深色模式切换 ===== */
(function() {
  var saved = localStorage.getItem('theme');
  if (saved === 'dark') document.documentElement.setAttribute('data-theme', 'dark');

  // 自动给 topbar 或 portal-actions 区域加主题切换按钮
  var actions = document.querySelector('.portal-actions') || document.querySelector('.topbar .actions');
  if (actions && !document.querySelector('.theme-toggle')) {
    var btn = document.createElement('button');
    btn.className = 'theme-toggle';
    btn.title = '切换深色/浅色模式';
    btn.textContent = document.documentElement.getAttribute('data-theme') === 'dark' ? '☀️' : '🌙';
    btn.addEventListener('click', function() {
      var isDark = document.documentElement.getAttribute('data-theme') === 'dark';
      if (isDark) {
        document.documentElement.removeAttribute('data-theme');
        localStorage.setItem('theme', 'light');
        btn.textContent = '🌙';
      } else {
        document.documentElement.setAttribute('data-theme', 'dark');
        localStorage.setItem('theme', 'dark');
        btn.textContent = '☀️';
      }
    });
    actions.insertBefore(btn, actions.firstChild);
  }
})();

/* ===== Toast 通知系统 ===== */
function showToast(message, type) {
  type = type || 'info';
  var container = document.querySelector('.toast-container');
  if (!container) {
    container = document.createElement('div');
    container.className = 'toast-container';
    document.body.appendChild(container);
  }
  var toast = document.createElement('div');
  toast.className = 'toast ' + type;
  var icons = { success: '✓', error: '✕', info: 'ℹ' };
  toast.innerHTML = '<span style="font-size: 16px;">' + (icons[type] || 'ℹ') + '</span><span>' + message + '</span>';
  container.appendChild(toast);
  setTimeout(function() {
    toast.style.animation = 'toastOut 0.3s ease-in forwards';
    setTimeout(function() { toast.remove(); }, 300);
  }, 3000);
}

/* ===== 数字滚动动画 ===== */
(function() {
  var statValues = document.querySelectorAll('.stat-card .value');
  statValues.forEach(function(el) {
    var text = el.textContent.trim();
    var num = parseInt(text.replace(/[^0-9]/g, ''));
    if (isNaN(num) || num === 0) return;
    var suffix = text.replace(/[0-9,.]/g, '');
    var hasComma = text.includes(',');
    el.textContent = '0' + suffix;
    var start = performance.now();
    var duration = 1200;
    function animate(now) {
      var progress = Math.min((now - start) / duration, 1);
      var eased = 1 - Math.pow(1 - progress, 3);
      var current = Math.floor(num * eased);
      el.textContent = (hasComma ? current.toLocaleString() : current) + suffix;
      if (progress < 1) requestAnimationFrame(animate);
    }
    requestAnimationFrame(animate);
  });
})();

/* ===== 头像下拉菜单 ===== */
(function() {
  var avatars = document.querySelectorAll('.topbar .avatar, .portal-avatar');
  avatars.forEach(function(avatar) {
    if (avatar.closest('.session-item')) return; // 跳过大屏中的头像
    avatar.style.cursor = 'pointer';
    avatar.style.position = 'relative';

    var dropdown = document.createElement('div');
    dropdown.style.cssText = 'display:none;position:absolute;top:calc(100% + 8px);right:0;background:var(--surface,#fff);border:1px solid var(--border,#E2E8F0);border-radius:10px;box-shadow:0 10px 30px rgba(0,0,0,0.12);padding:6px;min-width:160px;z-index:999;';
    dropdown.innerHTML = '<div style="padding:10px 12px;border-bottom:1px solid var(--border,#E2E8F0);margin-bottom:4px;"><div style="font-weight:600;font-size:13px;">管理员</div><div style="font-size:12px;color:var(--text-3,#94A3B8);">admin@edu.cn</div></div>'
      + '<a href="' + (avatar.classList.contains('portal-avatar') ? './settings.html' : './system-settings.html') + '" style="display:block;padding:8px 12px;border-radius:6px;font-size:13px;color:var(--text-2,#475569);">👤 个人中心</a>'
      + '<a href="' + (avatar.classList.contains('portal-avatar') ? './settings.html' : './system-settings.html') + '" style="display:block;padding:8px 12px;border-radius:6px;font-size:13px;color:var(--text-2,#475569);">⚙️ 账号设置</a>'
      + '<div style="border-top:1px solid var(--border,#E2E8F0);margin-top:4px;padding-top:4px;"></div>'
      + '<a href="' + (avatar.classList.contains('portal-avatar') ? './login.html' : '../student/login.html') + '" style="display:block;padding:8px 12px;border-radius:6px;font-size:13px;color:#EF4444;">🚪 退出登录</a>';

    avatar.parentElement.style.position = 'relative';
    avatar.parentElement.appendChild(dropdown);

    avatar.addEventListener('click', function(e) {
      e.stopPropagation();
      dropdown.style.display = dropdown.style.display === 'none' ? 'block' : 'none';
    });

    document.addEventListener('click', function() {
      dropdown.style.display = 'none';
    });
  });
})();
(function() {
  var sidebar = document.querySelector('.sidebar');
  var topbar = document.querySelector('.topbar');
  if (!sidebar || !topbar) return;

  // 创建汉堡按钮（仅后台 sidebar 布局需要）
  var hamburger = document.createElement('button');
  hamburger.className = 'hamburger';
  hamburger.textContent = '☰';
  hamburger.addEventListener('click', function() {
    sidebar.classList.toggle('open');
    overlay.classList.toggle('show');
  });
  topbar.insertBefore(hamburger, topbar.firstChild);

  // 创建遮罩
  var overlay = document.createElement('div');
  overlay.className = 'sidebar-overlay';
  overlay.addEventListener('click', function() {
    sidebar.classList.remove('open');
    overlay.classList.remove('show');
  });
  document.body.appendChild(overlay);
})();
