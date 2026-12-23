// The parts around the windows: menu bar, Launchpad, search and the Projects folder's sidebar.
(function () {
  const $ = (s, root = document) => root.querySelector(s);
  const make = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  };
  const RESUME = 'assets/resume.pdf';
  const openLink = (url) => window.open(url, '_blank', 'noopener');

  // ---- Menu bar ----
  const app = (id, label) => [label, () => window.WM.launch(id)];
  const menus = {
    logo: () => [app('about', 'About Tim Zhang'), ['Download Résumé', () => openLink(RESUME)], null,
      ['GitHub', () => openLink('https://github.com/nothing17777')],
      ['LinkedIn', () => openLink('https://www.linkedin.com/in/tim-zhang-ucla/')],
      app('contact', 'Contact'), null, ['Restart', () => window.location.reload()]],
    file: () => [['New Browser Tab', () => window.Browser.newTab()], ['Search…', openSearch, '⌘K'], null,
      ['Close Window', () => window.WM.close(window.WM.active()), '', !window.WM.active()]],
    view: () => [['Zoom Window', () => window.WM.zoom(window.WM.active()), '', !window.WM.active()],
      ['Launchpad', toggleLaunchpad], ['Show Desktop', () => window.WM.opened().forEach(window.WM.minimize)]],
    go: () => [app('sideprojects', 'Projects'), app('experience', 'Experience'), app('academics', 'Academics'),
      app('certs', 'Certificates'), app('tools', 'Tools and Framework')],
    window: () => {
      const opened = window.WM.opened();
      const front = window.WM.active();
      return [['Minimize', () => window.WM.minimize(front), '', !front], null,
        ...opened.map((id) => [window.WM.title(id), () => window.WM.focus(id), id === front ? '✓' : ''])];
    },
    help: () => [app('claude', 'Ask the AI Assistant'), app('terminal', 'Open Terminal')],
  };
  let openMenu = null;

  function closeMenu() {
    if (!openMenu) return;
    openMenu.list.remove();
    openMenu.button.setAttribute('aria-expanded', 'false');
    openMenu = null;
  }

  function showMenu(button) {
    closeMenu();
    const list = make('div', 'mac-menu');
    menus[button.dataset.menu]().forEach((entry) => {
      if (!entry) { list.append(make('hr')); return; }
      const [label, action, hint, disabled] = entry;
      const item = make('button', '', label);
      item.type = 'button';
      item.disabled = Boolean(disabled);
      if (hint) item.append(make('span', '', hint));
      item.addEventListener('click', () => { closeMenu(); action(); });
      list.append(item);
    });
    const box = button.getBoundingClientRect();
    document.body.append(list);
    list.style.left = `${Math.min(box.left, window.innerWidth - list.offsetWidth - 8)}px`;
    button.setAttribute('aria-expanded', 'true');
    openMenu = { button, list };
  }

  function initMenus() {
    const buttons = Array.from(document.querySelectorAll('[data-menu]'));
    buttons.forEach((button) => {
      button.setAttribute('aria-expanded', 'false');
      button.addEventListener('click', () => (openMenu && openMenu.button === button ? closeMenu() : showMenu(button)));
      button.addEventListener('mouseenter', () => { if (openMenu && openMenu.button !== button) showMenu(button); });
    });
    document.addEventListener('keydown', (e) => {
      if (!openMenu) return;
      const items = Array.from(openMenu.list.querySelectorAll('button:not(:disabled)'));
      const at = items.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') { e.preventDefault(); items[(at + 1) % items.length].focus(); }
      if (e.key === 'ArrowUp') { e.preventDefault(); items[(at - 1 + items.length) % items.length].focus(); }
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        const next = buttons.indexOf(openMenu.button) + (e.key === 'ArrowRight' ? 1 : -1);
        const button = buttons[(next + buttons.length) % buttons.length];
        button.focus();
        showMenu(button);
      }
    });
    document.addEventListener('mousedown', (e) => {
      if (openMenu && !openMenu.list.contains(e.target) && !e.target.closest('[data-menu]')) closeMenu();
    });
    window.addEventListener('blur', closeMenu);

    const name = $('#menubar-app');
    const showName = () => { const id = window.WM.active(); name.textContent = id ? window.WM.title(id) : 'Desktop'; };
    document.addEventListener('wm:change', showName);
    showName();
  }

  // ---- Everything that can be opened, for Launchpad and search ----
  function everything() {
    const seen = new Set();
    const items = [];
    document.querySelectorAll('.dock > [data-app], .desktop > [data-app]').forEach((node) => {
      const id = node.dataset.app;
      if (id === 'launchpad' || seen.has(id)) return;
      seen.add(id);
      items.push({ id, name: $('span', node).textContent, icon: $('img', node).getAttribute('src'), kind: 'App' });
    });
    window.Projects.all.forEach((p) => items.push({ id: p.id, name: p.name, icon: p.icon, kind: p.url ? 'Project, opens in Browser' : 'Project' }));
    return items;
  }

  const matches = (items, query) => {
    const q = query.trim().toLowerCase();
    return q ? items.filter((i) => i.name.toLowerCase().includes(q)) : items;
  };

  // ---- Launchpad ----
  let launchpad = null;
  function closeLaunchpad() { if (launchpad) { launchpad.remove(); launchpad = null; } }

  function toggleLaunchpad() {
    if (launchpad) { closeLaunchpad(); return; }
    launchpad = make('div', 'launchpad');
    launchpad.setAttribute('role', 'dialog');
    launchpad.setAttribute('aria-label', 'Launchpad');
    const input = make('input', 'launchpad-search');
    input.type = 'search';
    input.placeholder = 'Search';
    input.setAttribute('aria-label', 'Search apps and projects');
    const grid = make('div', 'launchpad-grid');
    // Projects first: they are what visitors come for.
    const items = everything().sort((a, b) => (a.kind === 'App') - (b.kind === 'App'));
    const draw = () => {
      grid.textContent = '';
      matches(items, input.value).forEach((item) => {
        const button = make('button', 'launchpad-app');
        button.type = 'button';
        const img = make('img');
        img.src = item.icon;
        img.alt = '';
        button.append(img, make('span', '', item.name));
        button.addEventListener('click', () => { closeLaunchpad(); window.WM.launch(item.id); });
        grid.append(button);
      });
    };
    input.addEventListener('input', draw);
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && grid.firstChild) grid.firstChild.click(); });
    launchpad.addEventListener('click', (e) => { if (e.target === launchpad || e.target === grid) closeLaunchpad(); });
    launchpad.append(input, grid);
    document.body.append(launchpad);
    draw();
    if (window.innerWidth > 768) input.focus();
  }

  // ---- Search (⌘K) ----
  let search = null;
  function closeSearch() { if (search) { search.remove(); search = null; } }

  function openSearch() {
    closeLaunchpad();
    if (search) { closeSearch(); return; }
    search = make('div', 'spotlight');
    search.setAttribute('role', 'dialog');
    search.setAttribute('aria-label', 'Search');
    const box = make('div', 'spotlight-box');
    const input = make('input');
    input.type = 'text';
    input.placeholder = 'Search projects and apps';
    input.setAttribute('aria-label', 'Search projects and apps');
    const results = make('div', 'spotlight-results');
    const items = everything();
    let at = 0;
    const choose = (item) => { closeSearch(); window.WM.launch(item.id); };
    const draw = () => {
      results.textContent = '';
      const hits = input.value.trim() ? matches(items, input.value).slice(0, 7) : [];
      at = Math.min(at, Math.max(0, hits.length - 1));
      hits.forEach((item, i) => {
        const row = make('button', i === at ? 'is-current' : '');
        row.type = 'button';
        const img = make('img');
        img.src = item.icon;
        img.alt = '';
        row.append(img, make('strong', '', item.name), make('span', '', item.kind));
        row.addEventListener('click', () => choose(item));
        results.append(row);
      });
      if (input.value.trim() && !hits.length) results.append(make('p', '', 'Nothing found'));
    };
    input.addEventListener('input', () => { at = 0; draw(); });
    input.addEventListener('keydown', (e) => {
      const count = results.querySelectorAll('button').length;
      if (e.key === 'ArrowDown' && count) { e.preventDefault(); at = (at + 1) % count; draw(); }
      if (e.key === 'ArrowUp' && count) { e.preventDefault(); at = (at - 1 + count) % count; draw(); }
      if (e.key === 'Enter' && count) results.children[at].click();
    });
    search.addEventListener('mousedown', (e) => { if (e.target === search) closeSearch(); });
    box.append(input, results);
    search.append(box);
    document.body.append(search);
    input.focus();
  }

  // ---- Projects folder: groups in a sidebar, like Finder ----
  function initFinder() {
    const win = $('#win-sideprojects');
    const content = $('.window-content', win);
    const grid = $('.folder-grid', win);
    const side = make('div', 'finder-side');
    const labels = Array.from(grid.querySelectorAll('.folder-group-label'));
    const icons = Array.from(grid.querySelectorAll('.folder-icon'));
    const groups = [['All projects', null], ...labels.map((l) => [l.textContent.trim(), l.textContent.trim()])];
    const groupOf = (icon) => (window.Projects.get(icon.dataset.app) || {}).group;
    const show = (key, button) => {
      icons.forEach((icon) => { icon.hidden = key !== null && groupOf(icon) !== key; });
      labels.forEach((l) => { l.hidden = key !== null; });
      side.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
      content.scrollTop = 0;
    };
    groups.forEach(([label, key]) => {
      const button = make('button', '', (label.charAt(0).toUpperCase() + label.slice(1)).replace(/^Ai\b/, 'AI'));
      button.type = 'button';
      button.append(make('span', '', String(icons.filter((i) => key === null || groupOf(i) === key).length)));
      button.addEventListener('click', () => show(key, button));
      side.append(button);
    });
    const body = make('div', 'finder-body');
    content.before(body);
    body.append(side, content);
    show(null, side.firstChild);
  }

  document.addEventListener('projects:ready', () => {
    window.WM.handlers.launchpad = toggleLaunchpad;
    initMenus();
    initFinder();
    $('#menubar-search').addEventListener('click', openSearch);
    document.addEventListener('keydown', (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openSearch(); }
      if (e.key === 'Escape') { closeMenu(); closeSearch(); closeLaunchpad(); }
    });
  });
})();
