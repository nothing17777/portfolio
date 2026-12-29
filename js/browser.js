// The Browser window: tabs, history and a start page. Sites run in sandboxed iframes.
(function () {
  const BEST = [
    ['side-idx', 'Home search over 55,212 listings, 69× faster'],
    ['side-swipeahead', 'Swipe two phones, see which one waits'],
    ['side-adsignal', 'Spend a budget, find the ads that work'],
    ['side-privatematch', 'Match two lists, then try to steal them'],
  ];
  const TRY = [
    ['proj-rge', 'Two real photos joined as you watch'],
    ['proj-cnn', 'Draw, and train a network in the page'],
    ['proj-fd', 'Computer vision on your own camera'],
    ['proj-llm', 'Can you beat two models?'],
    ['oss-meltmap', 'School heat days across California'],
  ];
  const START = 'start';
  let win, tabsEl, panes, address, back, forward, reload, details, external;
  let tabs = [];
  let current = null;
  let nextId = 1;

  const place = (tab) => tab.history[tab.at];
  const site = (tab) => window.Projects.get(place(tab));
  const pretty = (url) => url.replace(/^https?:\/\//, '').replace(/\/$/, '');

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function tile(project, note) {
    const button = el('button', 'site-tile');
    button.type = 'button';
    const picture = el('span', 'site-picture');
    const img = el('img', project.preview ? '' : 'is-icon');
    img.src = project.preview || project.icon;
    img.alt = '';
    picture.append(img);
    const text = el('span', 'site-text');
    text.append(el('strong', '', project.name));
    if (note) text.append(el('span', '', note));
    button.append(picture, text);
    button.addEventListener('click', () => (project.url ? go(project.id) : window.WM.open(project.id)));
    return button;
  }

  function startPage(query) {
    const page = el('div', 'browser-start');
    const add = (title, items) => {
      if (!items.length) return;
      const grid = el('div', 'site-grid');
      grid.append(...items);
      page.append(el('h2', '', title), grid);
    };
    const all = window.Projects.all;
    if (query) {
      const q = query.toLowerCase();
      const hits = all.filter((p) => p.name.toLowerCase().includes(q));
      if (hits.length) add(`Projects matching “${query}”`, hits.map((p) => tile(p)));
      else page.append(el('p', 'browser-none', `No project is called “${query}”. This browser opens Tim’s projects.`));
      if (hits.length) return page;
    }
    const picked = (group) => group.filter(([id]) => window.Projects.get(id)).map(([id, note]) => tile(window.Projects.get(id), note));
    add('Best projects', picked(BEST));
    add('Try it live', picked(TRY));
    add('More apps to try', all.filter((p) => p.url && ![...BEST, ...TRY].some(([id]) => id === p.id)).map((p) => tile(p)));
    const more = el('button', 'about-btn', 'All projects and open source');
    more.type = 'button';
    more.addEventListener('click', () => window.WM.open('sideprojects'));
    page.append(more);
    return page;
  }

  function render(tab, query) {
    const project = site(tab);
    tab.pane.textContent = '';
    tab.pane.classList.toggle('is-loading', Boolean(project));
    if (!project) { tab.pane.append(startPage(query)); return; }
    const frame = el('iframe');
    frame.title = project.name;
    frame.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-forms allow-modals allow-downloads allow-popups allow-popups-to-escape-sandbox');
    frame.addEventListener('load', () => tab.pane.classList.remove('is-loading'));
    frame.allow = 'camera; fullscreen'; // Image Filters can use the camera, if the visitor agrees
    frame.src = project.url;
    tab.pane.append(frame);
  }

  function update() {
    tabsEl.textContent = '';
    tabs.forEach((tab) => {
      const project = site(tab);
      const item = el('div', `browser-tab${tab === current ? ' is-current' : ''}`);
      const pick = el('button', 'browser-tab-pick');
      pick.type = 'button';
      pick.setAttribute('aria-pressed', String(tab === current));
      if (project) {
        const icon = el('img');
        icon.src = project.icon;
        icon.alt = '';
        pick.append(icon);
      }
      pick.append(el('span', '', project ? project.name : 'Start page'));
      pick.addEventListener('click', () => select(tab));
      const close = el('button', 'browser-tab-close', '×');
      close.type = 'button';
      close.setAttribute('aria-label', `Close ${project ? project.name : 'Start page'} tab`);
      close.addEventListener('click', () => closeTab(tab));
      item.append(pick, close);
      tabsEl.append(item);
      tab.pane.hidden = tab !== current;
    });
    const project = site(current);
    address.value = project ? pretty(project.url) : '';
    back.disabled = current.at === 0;
    forward.disabled = current.at === current.history.length - 1;
    reload.disabled = !project;
    details.hidden = external.hidden = !project;
    if (project) external.href = project.url;
  }

  function select(tab) { current = tab; update(); }

  function newTab(where = START) {
    const tab = { id: nextId++, history: [where], at: 0, pane: el('div', 'browser-pane') };
    tabs.push(tab);
    panes.append(tab.pane);
    current = tab;
    render(tab);
    update();
    return tab;
  }

  function closeTab(tab) {
    const index = tabs.indexOf(tab);
    tabs.splice(index, 1);
    tab.pane.remove();
    if (!tabs.length) { newTab(); window.WM.close('browser'); return; }
    if (tab === current) current = tabs[Math.min(index, tabs.length - 1)];
    update();
  }

  function go(where) {
    current.history = current.history.slice(0, current.at + 1).concat(where);
    current.at += 1;
    render(current);
    update();
    if (where !== START) makeRoom();
  }

  function step(by) {
    current.at += by;
    render(current);
    update();
  }

  // Sites need more space than the start page, so the window grows once for the first one.
  function makeRoom() {
    if (window.innerWidth <= 768 || win.classList.contains('is-maximized') || win.dataset.roomy) return;
    win.dataset.roomy = '1';
    const top = document.querySelector('.menubar').offsetHeight + 12;
    const bottom = document.querySelector('.dock').getBoundingClientRect().top - 12;
    const width = Math.min(1180, window.innerWidth - 48);
    win.classList.add('is-maximize-animating');
    win.style.width = `${width}px`;
    win.style.height = `${bottom - top}px`;
    win.style.top = `${top}px`;
    win.style.left = `${(window.innerWidth - width) / 2}px`;
    setTimeout(() => win.classList.remove('is-maximize-animating'), 350);
  }

  function open(id) {
    window.WM.open('browser');
    if (!id) return;
    const already = tabs.find((tab) => place(tab) === id);
    if (already) select(already);
    else if (place(current) === START) go(id);
    else newTab(id);
    makeRoom();
  }

  function submit() {
    const text = address.value.trim();
    if (!text) return;
    const known = window.Projects.all.find((p) => p.url && pretty(p.url) === pretty(text)) || window.Projects.find(text);
    if (known && known.url) go(known.id);
    else if (known) window.WM.open(known.id);
    else if (/^(https?:\/\/)?[\w-]+(\.[\w-]+)+(\/|$)/i.test(text)) {
      // Most other sites refuse to load inside a page, so give them a real tab.
      window.open(/^https?:/i.test(text) ? text : `https://${text}`, '_blank', 'noopener');
    } else {
      if (place(current) !== START) go(START);
      render(current, text);
      address.value = text;
    }
  }

  document.addEventListener('projects:ready', () => {
    win = document.getElementById('win-browser');
    const get = (name) => win.querySelector(`.browser-${name}`);
    tabsEl = get('tabs'); panes = get('panes'); address = get('address');
    back = get('back'); forward = get('forward'); reload = get('reload');
    details = get('details'); external = get('external');
    back.addEventListener('click', () => step(-1));
    forward.addEventListener('click', () => step(1));
    reload.addEventListener('click', () => render(current));
    get('new').addEventListener('click', () => { newTab(); address.focus(); });
    details.addEventListener('click', () => window.WM.open(place(current)));
    address.addEventListener('focus', () => address.select());
    get('bar').addEventListener('submit', (e) => { e.preventDefault(); submit(); });
    newTab();

    // Clicks inside an iframe never reach this page, but they do move focus into it.
    window.addEventListener('blur', () => setTimeout(() => {
      if (win.contains(document.activeElement) && document.activeElement.tagName === 'IFRAME') window.WM.focus('browser');
    }));
  });

  window.Browser = { open, newTab: () => { window.WM.open('browser'); newTab(); } };
})();
