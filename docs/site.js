(function () {
  'use strict';

  var root = document.documentElement;
  var themeBtn = document.getElementById('themeBtn');
  var menuBtn = document.getElementById('menuBtn');
  var nav = document.getElementById('nav');
  var year = document.getElementById('year');
  var LS_THEME = 'morseLab.site.theme.v1';

  function applyTheme(theme) {
    root.dataset.theme = theme;
    var light = theme === 'light';
    if (themeBtn) {
      themeBtn.textContent = light ? '☾' : '☀';
      themeBtn.setAttribute('aria-label', light ? 'Включить тёмную тему' : 'Включить светлую тему');
      themeBtn.setAttribute('title', light ? 'Тёмная тема' : 'Светлая тема');
    }
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', light ? '#f3f6fb' : '#0b111c');
    try { localStorage.setItem(LS_THEME, theme); } catch (e) {}
  }

  var saved = null;
  try { saved = localStorage.getItem(LS_THEME); } catch (e) {}
  if (saved === 'light' || saved === 'dark') {
    applyTheme(saved);
  } else {
    applyTheme('dark');
  }

  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      applyTheme(root.dataset.theme === 'light' ? 'dark' : 'light');
    });
  }

  if (menuBtn && nav) {
    menuBtn.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      menuBtn.textContent = open ? '✕' : '☰';
    });
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) {
        nav.classList.remove('open');
        menuBtn.setAttribute('aria-expanded', 'false');
        menuBtn.textContent = '☰';
      }
    });
  }

  if (year) year.textContent = String(new Date().getFullYear());
})();
