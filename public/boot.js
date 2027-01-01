// Apply the saved theme before first paint so the splash and the app
// never flash a mismatched background.
try {
  var t = localStorage.getItem('tab_theme');
  if (t === 'dark' || (t !== 'light' && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
    document.documentElement.classList.add('dark');
  }
} catch { /* ignore */ }
// A service-worker update reloads the page; tell the splash to say so.
try {
  if (sessionStorage.getItem('tab_boot_mode') === 'updating') {
    document.addEventListener('DOMContentLoaded', function () {
      var s = document.getElementById('boot-splash-status');
      if (s) s.textContent = 'Applying update…';
    });
  }
} catch { /* ignore */ }
