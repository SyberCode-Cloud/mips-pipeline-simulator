// آیکون‌های SVG (بدون وابستگی به اینترنت)
(function () {
  const PATHS = {
    chip: '<rect x="6" y="6" width="12" height="12" rx="2"/><rect x="10" y="10" width="4" height="4"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/>',
    fetch: '<path d="M12 3v12m-5-5 5 5 5-5M4 21h16"/>',
    decode: '<circle cx="11" cy="11" r="7"/><path d="m21 21-5-5M8 11h6"/>',
    execute: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
    memory: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
    write: '<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16zM13 7l4 4"/>',
    play: '<path d="M7 4v16l13-8z"/>',
    pause: '<path d="M8 4v16M16 4v16"/>',
    next: '<path d="M5 4v16l11-8zM19 4v16"/>',
    prev: '<path d="M19 4v16L8 12zM5 4v16"/>',
    end: '<path d="M3 4v16l9-8zM12 4v16l9-8z"/>',
    reset: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5"/>',
    code: '<path d="m8 6-6 6 6 6M16 6l6 6-6 6"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/>',
    check: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
    gauge: '<path d="M4 19a10 10 0 1 1 16 0M12 14l4-5"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14"/>',
    forward: '<path d="M4 18v-3a6 6 0 0 1 6-6h10m-5-5 5 5-5 5"/>',
    table: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M3 15h18M9 4v16"/>',
    grid: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>'
  };
  window.icon = name => '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">' + PATHS[name] + '</svg>';
  document.querySelectorAll('[data-icon]').forEach(node => node.insertAdjacentHTML('afterbegin', window.icon(node.dataset.icon)));
})();
