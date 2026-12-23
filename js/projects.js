// Every project on the desktop, read from the Projects folder and its info windows.
// A project with a "Live" link runs as an app: opening it loads the real site in the Browser.
(function () {
  const list = [];

  document.addEventListener('DOMContentLoaded', () => {
    let group = '';
    document.querySelectorAll('#win-sideprojects .folder-grid > *').forEach((el) => {
      if (el.classList.contains('folder-group-label')) { group = el.textContent.trim(); return; }
      const id = el.dataset.app;
      const win = document.getElementById(`win-${id}`);
      if (!win) return;
      const live = Array.from(win.querySelectorAll('.project-links a')).find((a) => /^(live|visit)/i.test(a.textContent.trim()));
      const preview = win.querySelector('.project-preview img');
      const project = {
        id,
        group,
        name: el.querySelector('span').textContent.trim(),
        icon: el.querySelector('img').getAttribute('src'),
        preview: preview ? preview.getAttribute('src') : '',
        url: live ? live.href : '',
      };
      list.push(project);
      if (!live) return;

      window.WM.handlers[id] = () => window.Browser.open(id);
      win.querySelectorAll('a').forEach((a) => {
        if (a.href !== project.url) return;
        a.addEventListener('click', (e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey) return; // let people open a real tab
          e.preventDefault();
          window.Browser.open(id);
        });
      });
      live.textContent = 'Open app';
    });
    document.dispatchEvent(new CustomEvent('projects:ready'));
  });

  const plain = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
  window.Projects = {
    all: list,
    get: (id) => list.find((p) => p.id === id),
    find(text) {
      const q = plain(text);
      if (!q) return undefined;
      return list.find((p) => plain(p.name) === q) || list.find((p) => plain(p.name).startsWith(q));
    },
    open(id) { window.WM.launch(id); },
  };
})();
