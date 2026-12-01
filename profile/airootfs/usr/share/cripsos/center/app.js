/* CripsOS Center – kezelőfelület
   A RyneX menü logikájára épül: Q/E fülek, ↑↓ navigáció, ←→ érték, Enter végrehajtás. */
(() => {
  const SVG = 'http://www.w3.org/2000/svg';
  const $ = (id) => document.getElementById(id);

  /* ---------- kapcsolat a Python háttérrel (QWebChannel) ---------- */
  let bridge = null;
  const ready = new Promise((resolve) => {
    if (window.qt && window.qt.webChannelTransport && window.QWebChannel) {
      new QWebChannel(qt.webChannelTransport, (ch) => { bridge = ch.objects.bridge; resolve(true); });
    } else {
      resolve(false); // böngészős előnézet: minta adatok
    }
  });

  const MOCK = {
    sysinfo: {
      host: 'cripsos', user: 'craig', os: 'CripsOS (rolling)', kernel: '6.17.9-zen1-1-zen',
      cpu: 'AMD Ryzen 7 7800X3D (16 szál)', gpus: ['AMD Radeon RX 7800 XT'], desktop: 'KDE Plasma 6.5 · Wayland',
      ram: { used: 6.4, total: 31.2 }, disk: { used: 182, total: 953 }, uptime: '2 óra 14 perc', packages: '1284 (pacman) · 6 (flatpak)'
    },
    installed: ['steam', 'lutris', 'goverlay', 'gamescope', 'retroarch', 'retroarch-assets-ozone', 'libretro-core-info', 'dolphin-emu', 'ppsspp', 'mgba-qt', 'firefox', 'firefox-i18n-hu', 'libreoffice-fresh', 'libreoffice-fresh-hu', 'okular', 'vlc', 'vlc-plugins-all', 'elisa', 'gimp', 'code', 'git', 'github-cli', 'docker', 'docker-compose', 'docker-buildx', 'nodejs', 'npm', 'com.heroicgameslauncher.hgl', 'net.davidotek.pupgui2', 'net.pcsx2.PCSX2', 'net.kuribo64.melonDS'],
    settings: { mangohud: false, profile: 'balanced', profiles: ['power-saver', 'balanced', 'performance'] },
    gpu: { gpus: [{ vendor: 'amd', name: 'AMD Radeon RX 7800 XT', driver: 'amdgpu', recommended: 'Mesa (RADV) – nyílt forrású', ok: true }] },
    updates: 12,
    taskbar: 'win10',
    catalog: null
  };

  const call = async (name, ...args) => {
    await ready;
    if (!bridge) {
      if (name === 'catalog') return fetch('catalog.json').then((r) => r.json()).catch(() => ({ categories: [] }));
      return MOCK[name] !== undefined ? JSON.parse(JSON.stringify(MOCK[name])) : { ok: true };
    }
    return new Promise((res) => bridge[name](...args, (r) => {
      try { res(r ? JSON.parse(r) : null); } catch (e) { res(null); }
    }));
  };

  /* ---------- segédek ---------- */
  const el = (tag, cls, txt) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (txt !== undefined) node.textContent = txt;
    return node;
  };
  const icon = (id) => {
    const svg = document.createElementNS(SVG, 'svg');
    svg.setAttribute('class', 'ic');
    const use = document.createElementNS(SVG, 'use');
    use.setAttribute('href', `#${id}`);
    svg.append(use);
    return svg;
  };
  const val = (v) => (v === undefined || v === null || String(v).trim() === '' ? '–' : String(v));
  const toast = (message, type) => {
    const msg = el('div', `msg${type === 'error' ? ' msg--error' : ''}`);
    msg.append(el('i', 'msg__dot'), el('span', '', message));
    $('msgs').append(msg);
    setTimeout(() => msg.classList.add('msg--out'), 2200);
    setTimeout(() => msg.remove(), 2600);
  };

  /* ---------- állapot ---------- */
  const pages = {
    overview: { title: 'Áttekintés' },
    game: { title: 'Játék' },
    apps: { title: 'Alkalmazások' },
    drivers: { title: 'Driverek' },
    update: { title: 'Frissítés' },
    keys: { title: 'Billentyűk' }
  };
  const order = Object.keys(pages);
  const state = {
    page: 'overview', toggles: {}, detail: null,
    sys: null, installed: new Set(), settings: null, gpu: null, updates: null,
    catalog: { categories: [] }, appCat: 'games', task: null, confirmCb: null,
    keyCat: null
  };
  const pageEls = Array.from(document.querySelectorAll('.page'));
  const pageEl = (name) => pageEls.find((p) => p.dataset.page === name);
  const activePage = () => pageEl(state.page);

  /* ---------- részletpanel ---------- */
  const showDetail = (page, def) => {
    const p = pageEl(page);
    if (!p || !p.querySelector('.dp__title')) return;
    state.detail = def;
    p.querySelector('.dp__title').textContent = def.label;
    p.querySelectorAll('.dp__ic, .dp__hic').forEach((u) => u.setAttribute('href', `#${def.icon || 'i-info'}`));
    p.querySelector('.dp__desc').textContent = def.desc || '';
    const chip = p.querySelector('.dp__state');
    chip.classList.remove('is-on');
    if (def.key && state.toggles[def.key]) {
      const on = state.toggles[def.key].value;
      chip.hidden = false;
      chip.textContent = on ? 'Bekapcsolva' : 'Kikapcsolva';
      chip.classList.toggle('is-on', on);
    } else if (def.choice && def._cur) {
      chip.hidden = false;
      chip.textContent = def._cur.label;
      chip.classList.add('is-on');
    } else if (def.tag) {
      chip.hidden = false;
      chip.textContent = def.tag;
      chip.classList.toggle('is-on', !!def.tagOn);
    } else {
      chip.hidden = true;
    }
    const box = p.querySelector('.dp__extra');
    box.replaceChildren();
    if ((def.rows || []).length) {
      const list = el('div', 'rows');
      def.rows.forEach((r) => {
        const row = el('div', 'row');
        row.append(el('span', 'row__k', r.k), el('b', 'row__v' + (r.mono ? ' mono' : ''), val(r.v)));
        list.append(row);
      });
      box.append(list);
    }
    const acts = (def.buttons || []).filter(Boolean);
    if (acts.length) {
      const br = el('div', 'btnrow');
      acts.forEach((a) => {
        const b = el('button', 'pbtn' + (a.accent ? ' pbtn--accent' : '') + (a.danger ? ' pbtn--danger-solid' : ''));
        b.type = 'button';
        if (a.icon) b.append(icon(a.icon));
        b.append(document.createTextNode(a.label));
        if (a.disabled) b.disabled = true;
        b.addEventListener('click', () => { if (!a.disabled) a.run(); });
        br.append(b);
      });
      box.append(br);
    }
  };

  /* ---------- sor típusok: érték, kapcsoló, választó, művelet ---------- */
  const setToggle = (key, value) => {
    const t = state.toggles[key];
    if (!t) return;
    t.value = value;
    t.slide.style.transform = `translateX(${value ? 100 : 0}%)`;
    t.off.classList.toggle('pill__opt--on', !value);
    t.on.classList.toggle('pill__opt--on', value);
    if (state.detail && state.detail.key === key) showDetail(t.page, t.def);
  };

  const makeRow = (page, def) => {
    const row = el('div', 'row');
    row.tabIndex = 0;
    row.dataset.nav = '1';
    const ic = el('div', 'row__ic');
    ic.append(icon(def.icon || 'i-info'));
    row.append(ic);
    row.addEventListener('focus', () => showDetail(page, def));
    row.addEventListener('mouseenter', () => row.focus({ preventScroll: true }));

    if (def.key) {
      const txt = el('div', 'row__txt');
      txt.append(el('b', '', def.label));
      const pill = el('div', 'pill');
      const slide = el('i', 'pill__slide');
      const off = el('button', 'pill__opt', 'Ki');
      const on = el('button', 'pill__opt', 'Be');
      off.type = on.type = 'button';
      off.tabIndex = on.tabIndex = -1;
      pill.append(slide, off, on);
      row.append(txt, pill);
      state.toggles[def.key] = { slide, off, on, value: false, def, page };
      const change = (v) => {
        if (state.toggles[def.key].value === v) return;
        setToggle(def.key, v);
        if (def.change) def.change(v);
      };
      off.addEventListener('click', (e) => { e.stopPropagation(); change(false); });
      on.addEventListener('click', (e) => { e.stopPropagation(); change(true); });
      row._step = (dir) => change(dir > 0);
      row._act = () => change(!state.toggles[def.key].value);
      row.addEventListener('click', () => row._act());
      setToggle(def.key, !!def.value);
    } else if (def.choice) {
      const txt = el('div', 'row__txt');
      txt.append(el('b', '', def.label));
      const box = el('div', 'choice');
      const prev = el('button', 'choice__arrow', '‹');
      const cur = el('span', 'choice__val', '–');
      const next = el('button', 'choice__arrow', '›');
      prev.type = next.type = 'button';
      prev.tabIndex = next.tabIndex = -1;
      box.append(prev, cur, next);
      row.append(txt, box);
      const opts = def.options || [];
      let idx = Math.max(0, opts.findIndex((o) => o.value === def.value));
      const paint = () => {
        def._cur = opts[idx];
        cur.textContent = def._cur ? def._cur.label : '–';
        if (state.detail === def) showDetail(page, def);
      };
      const step = (dir) => {
        if (!opts.length) return;
        idx = (idx + dir + opts.length) % opts.length;
        paint();
        if (def.change) def.change(opts[idx].value);
      };
      prev.addEventListener('click', (e) => { e.stopPropagation(); step(-1); });
      next.addEventListener('click', (e) => { e.stopPropagation(); step(1); });
      row._step = step;
      row._act = () => step(1);
      paint();
    } else if (def.action) {
      const txt = el('div', 'row__txt');
      txt.append(el('b', '', def.label));
      if (def.sub) txt.append(el('span', 'row__sub', def.sub));
      row.append(txt);
      if (def.badge) row.append(el('span', 'badge' + (def.badgeOn ? ' is-on' : ''), def.badge));
      row.append(el('span', 'row__go', def.go || 'Megnyitás'));
      row._act = def.action;
      row.addEventListener('click', () => row._act());
    } else {
      row.append(el('span', 'row__k', def.label));
      row.append(el('b', `row__v${def.mono ? ' mono' : ''}`, val(def.value)));
    }
    return row;
  };

  const fillRows = (page, defs, keepFocus) => {
    const box = $(`rows-${page}`);
    const items = Array.from(box.querySelectorAll('[data-nav]'));
    const idx = items.indexOf(document.activeElement);
    Object.keys(state.toggles).forEach((k) => { if (state.toggles[k].page === page) delete state.toggles[k]; });
    box.replaceChildren();
    defs.forEach((def) => box.append(def.group ? el('div', 'subtitle', def.group) : makeRow(page, def)));
    if (keepFocus !== false && idx >= 0 && state.page === page) {
      const now = box.querySelectorAll('[data-nav]');
      const target = now[Math.min(idx, now.length - 1)];
      if (target) target.focus({ preventScroll: true });
    } else {
      const first = defs.find((d) => !d.group);
      if (first) showDetail(page, first);
    }
  };

  /* ---------- feladatok (root műveletek naplóval) ---------- */
  const confirmBox = (title, desc, cb, danger) => {
    $('confirmText').textContent = title;
    $('confirmDesc').textContent = desc || '';
    const yes = $('confirmYes');
    yes.className = 'pbtn ' + (danger ? 'pbtn--danger-solid' : 'pbtn--accent');
    $('confirmTitle').classList.toggle('is-danger', !!danger);
    state.confirmCb = cb;
    $('confirm').hidden = false;
    $('confirmNo').focus({ preventScroll: true });
  };
  const closeConfirm = () => { $('confirm').hidden = true; state.confirmCb = null; };

  const runTask = (task, args, title, after) => {
    if (state.task) { toast('Már fut egy feladat', 'error'); return; }
    state.task = { task, after, title };
    $('taskName').textContent = title;
    $('taskLog').textContent = '';
    const st = $('taskState');
    st.className = 'term__state';
    $('taskStateText').textContent = 'Folyamatban… (a rendszer kérheti a jelszavad)';
    $('taskClose').disabled = true;
    $('task').hidden = false;
    if (!bridge) {
      // előnézet: szimulált kimenet
      const lines = [':: Csomagadatbázisok szinkronizálása...', ' core                 117,4 KiB', ' extra                  7,9 MiB', ':: Rendszerfrissítés indítása...', 'kész.'];
      lines.forEach((l, i) => setTimeout(() => appendLog(l + '\n'), 300 * (i + 1)));
      setTimeout(() => taskDone(0), 300 * (lines.length + 1));
      return;
    }
    bridge.runTask(task, JSON.stringify(args || []));
  };
  const appendLog = (text) => {
    const log = $('taskLog');
    const atBottom = log.scrollTop + log.clientHeight >= log.scrollHeight - 4;
    log.textContent += text;
    if (log.textContent.length > 200000) log.textContent = log.textContent.slice(-150000);
    if (atBottom) log.scrollTop = log.scrollHeight;
  };
  const taskDone = (code) => {
    const t = state.task;
    state.task = null;
    const st = $('taskState');
    st.classList.add(code === 0 ? 'is-ok' : 'is-err');
    $('taskStateText').textContent = code === 0 ? 'Kész' : (code === 126 || code === 127 ? 'Megszakítva (nincs jogosultság)' : `Hiba történt (kód: ${code})`);
    $('taskClose').disabled = false;
    $('taskClose').focus({ preventScroll: true });
    toast(code === 0 ? `${t ? t.title : 'Feladat'}: kész` : 'A feladat nem sikerült', code === 0 ? '' : 'error');
    refreshAll();
    if (t && t.after) t.after(code);
  };

  /* ---------- ÁTTEKINTÉS ---------- */
  const meter = (k, used, total, unit) => {
    const m = el('div', 'meter');
    const pct = total ? Math.round((used / total) * 100) : 0;
    m.append(el('span', 'meter__k', k), el('span', 'meter__v', total ? `${used} / ${total} ${unit}` : '–'));
    const bar = el('div', 'xpbar');
    const fill = el('i');
    fill.style.width = `${pct}%`;
    if (pct >= 90) fill.classList.add('is-hot');
    bar.append(fill);
    m.append(bar);
    return m;
  };
  const buildOverview = () => {
    const s = state.sys || {};
    const meters = $('meters');
    meters.replaceChildren(
      meter('Memória', s.ram ? s.ram.used : 0, s.ram ? s.ram.total : 0, 'GB'),
      meter('Lemez /', s.disk ? s.disk.used : 0, s.disk ? s.disk.total : 0, 'GB'),
      (() => { const m = el('div', 'meter'); m.append(el('span', 'meter__k', 'Bekapcsolva'), el('span', 'meter__v', val(s.uptime))); return m; })()
    );
    fillRows('overview', [
      { group: 'Rendszer' },
      { label: 'Rendszer', value: s.os, icon: 'i-desktop', desc: 'A CripsOS folyamatosan frissülő (rolling) rendszer: nincs nagy verzióváltás, a Frissítés fülön mindig a legújabb csomagokat kapod.' },
      { label: 'Kernel', value: s.kernel, mono: true, icon: 'i-chip', desc: 'A linux-zen kernel alacsonyabb késleltetésre van hangolva, ami játéknál simább képet ad. A rendszerbetöltőben a sima linux kernel is választható tartaléknak.' },
      { label: 'Asztal', value: s.desktop, icon: 'i-layers', desc: 'KDE Plasma CripsOS témával. A kinézet a Rendszerbeállítások → Színek és témák alatt módosítható.' },
      { label: 'Csomagok', value: s.packages, icon: 'i-box', desc: 'A telepített csomagok száma a pacman és a Flatpak szerint.' },
      { group: 'Asztal' },
      {
        choice: true, label: 'Tálca stílusa', icon: 'i-desktop', value: state.taskbar,
        options: [{ value: 'win10', label: 'Windows 10' }, { value: 'win11', label: 'Windows 11' }],
        desc: 'Windows 10: a Start gomb és a programok balra igazítva. Windows 11: a Start gomb és a programok a tálca közepén. A tálca mindkét esetben teljes szélességű, jobb oldalt az órával és a tálcaikonokkal.',
        change: (v) => call('setTaskbar', v).then((r) => { if (r && r.ok) { state.taskbar = v; toast('Tálca átállítva'); } else toast('A tálca nem állítható át', 'error'); })
      },
      { label: 'Megjelenés beállításai', icon: 'i-sliders', go: 'Megnyitás', action: () => call('launch', 'kcm_lookandfeel.desktop'), desc: 'A KDE beállításai: témák, színek, betűk, ikonok, kurzor. A CripsOS téma bármikor visszaállítható a Globális téma oldalon.' },
      { group: 'Hardver' },
      { label: 'Processzor', value: s.cpu, icon: 'i-chip', desc: 'A processzor típusa és a szálak száma.' },
      ...(s.gpus || ['–']).map((g, i) => ({ label: (s.gpus || []).length > 1 ? `Videókártya ${i + 1}` : 'Videókártya', value: g, icon: 'i-gpu', desc: 'A felismert videókártya. A driver állapotát a Driverek fülön látod.' })),
      { label: 'Gépnév', value: s.host, mono: true, icon: 'i-server', desc: 'A gép neve a helyi hálózaton.' }
    ], false);
    $('heroSub').textContent = `${val(s.os)} · ${val(s.desktop)}`;
  };

  /* ---------- JÁTÉK ---------- */
  const profileLabels = { 'power-saver': 'Energiatakarékos', balanced: 'Kiegyensúlyozott', performance: 'Teljesítmény' };
  const isInstalled = (item) => item.pkgs.every((p) => state.installed.has(p));
  const findItem = (id) => {
    for (const c of state.catalog.categories) { const it = c.items.find((i) => i.id === id); if (it) return it; }
    return null;
  };
  const launchOrInstall = (id) => {
    const it = findItem(id);
    if (!it) return;
    if (isInstalled(it) && it.desktop) { call('launch', it.desktop); toast(`${it.name} indítása…`); return; }
    if (isInstalled(it)) { toast(`${it.name} telepítve van`); return; }
    installItem(it);
  };
  const buildGame = () => {
    const st = state.settings || {};
    const launcher = (id, icn) => {
      const it = findItem(id);
      if (!it) return null;
      const inst = isInstalled(it);
      return {
        label: it.name, icon: icn, sub: it.kind === 'flatpak' ? 'Flathub' : 'Arch tároló',
        badge: inst ? 'Telepítve' : 'Nincs telepítve', badgeOn: inst, go: inst ? 'Indítás' : 'Telepítés',
        desc: it.desc, tag: inst ? 'Telepítve' : 'Nincs telepítve', tagOn: inst,
        action: () => launchOrInstall(id)
      };
    };
    const defs = [
      { group: 'Indítók' },
      launcher('steam', 'i-play'),
      launcher('lutris', 'i-game'),
      launcher('heroic', 'i-game'),
      launcher('protonup', 'i-download'),
      { group: 'Teljesítmény' },
      {
        choice: true, label: 'Energiaprofil', icon: 'i-bolt', value: st.profile,
        options: (st.profiles || []).map((p) => ({ value: p, label: profileLabels[p] || p })),
        desc: 'Teljesítmény: a processzor és a videókártya a legmagasabb órajelen jár (játékhoz). Kiegyensúlyozott: hétköznapi használatra. Energiatakarékos: laptopon, akkuról.',
        change: (v) => call('setPowerProfile', v).then((r) => { if (!r || !r.ok) toast('Az energiaprofil nem állítható', 'error'); else toast(`Energiaprofil: ${profileLabels[v] || v}`); })
      },
      {
        key: 'mangohud', label: 'MangoHud minden játékban', icon: 'i-signal', value: !!st.mangohud,
        desc: 'Teljesítményfedvény (FPS, CPU/GPU terhelés és hőmérséklet) minden Vulkan/OpenGL játékban. Játék közben a Jobb Shift + F12 kapcsolja ki/be. A változás a következő bejelentkezéstől él.',
        change: (v) => call('setMangohud', v).then((r) => toast(r && r.ok ? (v ? 'MangoHud bekapcsolva (újbóli belépés után)' : 'MangoHud kikapcsolva') : 'Nem sikerült menteni', r && r.ok ? '' : 'error'))
      },
      {
        label: 'Steam indítási opció', icon: 'i-copy', go: 'Másolás', action: () => copyText('gamemoderun mangohud %command%'),
        sub: 'gamemoderun mangohud %command%',
        desc: 'Steamben: jobb klikk a játékon → Tulajdonságok → Indítási opciók. Ezzel a játék GameMode-dal (CPU-gyorsítás) és MangoHud-dal indul.'
      },
      {
        label: 'Gamescope + FSR opció', icon: 'i-copy', go: 'Másolás', action: () => copyText('gamescope -W 2560 -H 1440 -w 1920 -h 1080 -F fsr -f -- %command%'),
        sub: 'gamescope -F fsr -f -- %command%',
        desc: 'Alacsonyabb felbontáson rendereli a játékot, és FSR-rel felskálázza a monitorod felbontására. Gyengébb gépen több FPS. A számokat a saját monitorodhoz igazítsd (-W/-H: monitor, -w/-h: játék).'
      },
      { group: 'Proton' },
      {
        label: 'Proton bekapcsolása minden játékhoz', icon: 'i-info', go: 'Útmutató', action: () => toast('Steam → Beállítások → Kompatibilitás → Steam Play minden játékhoz'),
        desc: 'Steamben: Beállítások → Kompatibilitás → „Steam Play engedélyezése minden más címhez”. Így a csak Windowsra kiadott játékok is telepíthetők és indíthatók. Ha egy játék nem indul, a ProtonUp-Qt-val telepíts Proton-GE-t, és válaszd ki a játék tulajdonságainál.'
      }
    ].filter(Boolean);
    fillRows('game', defs);
  };
  const copyText = (text) => {
    const done = () => toast('Vágólapra másolva');
    if (bridge) { call('copy', text).then(done); return; }
    if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, done); else done();
  };

  /* ---------- ALKALMAZÁSOK ---------- */
  const installItem = (it) => {
    const task = it.kind === 'flatpak' ? 'install-flatpak' : 'install-pkg';
    confirmBox(`${it.name} telepítése`, `${it.kind === 'flatpak' ? 'Forrás: Flathub' : 'Forrás: Arch Linux tároló'} · ${it.pkgs.join(', ')}`, () => {
      runTask(task, it.pkgs, `${it.name} telepítése`);
    });
  };
  const removeItem = (it) => {
    const task = it.kind === 'flatpak' ? 'remove-flatpak' : 'remove-pkg';
    confirmBox(`${it.name} eltávolítása`, 'A program törlődik. A saját fájljaid (mentések, dokumentumok) megmaradnak.', () => {
      runTask(task, it.pkgs, `${it.name} eltávolítása`);
    }, true);
  };
  const appDef = (it) => {
    const inst = isInstalled(it);
    return {
      label: it.name, icon: inst ? 'i-check' : 'i-download', desc: it.desc,
      sub: it.kind === 'flatpak' ? 'Flathub' : 'Arch tároló',
      badge: inst ? 'Telepítve' : null, badgeOn: inst,
      go: inst ? (it.desktop ? 'Megnyitás' : 'Telepítve') : 'Telepítés',
      tag: inst ? 'Telepítve' : 'Nincs telepítve', tagOn: inst,
      rows: [{ k: 'Forrás', v: it.kind === 'flatpak' ? 'Flathub (Flatpak)' : 'Arch Linux tároló' }, { k: 'Csomag', v: it.pkgs.join(', '), mono: true }],
      buttons: inst
        ? [it.desktop ? { label: 'Megnyitás', icon: 'i-play', accent: true, run: () => { call('launch', it.desktop); toast(`${it.name} indítása…`); } } : null,
          { label: 'Eltávolítás', icon: 'i-trash', run: () => removeItem(it) }]
        : [{ label: 'Telepítés', icon: 'i-download', accent: true, run: () => installItem(it) }],
      action: () => (inst ? (it.desktop ? (call('launch', it.desktop), toast(`${it.name} indítása…`)) : toast(`${it.name} telepítve van`)) : installItem(it))
    };
  };
  const renderApps = () => {
    const cats = state.catalog.categories;
    const nav = $('appNav');
    nav.replaceChildren();
    const q = $('appSearch').value.trim().toLowerCase();
    cats.forEach((c) => {
      const btn = el('button', 'navitem');
      btn.type = 'button';
      btn.dataset.nav = '1';
      if (c.id === state.appCat && !q) btn.setAttribute('aria-current', 'true');
      const ic = el('span', 'navitem__ic');
      ic.append(icon(c.icon));
      const txt = el('span', 'navitem__txt');
      const n = c.items.filter(isInstalled).length;
      txt.append(el('b', '', c.title), el('span', '', `${n} / ${c.items.length} telepítve`));
      btn.append(ic, txt);
      btn.addEventListener('click', () => { state.appCat = c.id; $('appSearch').value = ''; renderApps(); const cur = nav.querySelector('[aria-current]'); if (cur) cur.focus({ preventScroll: true }); });
      btn.addEventListener('mouseenter', () => btn.focus({ preventScroll: true }));
      nav.append(btn);
    });
    const cat = cats.find((c) => c.id === state.appCat) || cats[0];
    if (!cat) return;
    let items;
    if (q) {
      items = [];
      cats.forEach((c) => c.items.forEach((i) => { if ((i.name + ' ' + i.desc).toLowerCase().includes(q)) items.push(i); }));
      $('appTitle').textContent = 'Keresés';
    } else {
      items = cat.items;
      $('appTitle').textContent = cat.title;
      $('appCatIc').setAttribute('href', `#${cat.icon}`);
    }
    $('appSub').textContent = `${items.length} alkalmazás`;
    if (!items.length) {
      $('rows-apps').replaceChildren(el('p', 'empty', 'Nincs találat.'));
      return;
    }
    fillRows('apps', items.map(appDef));
  };

  /* ---------- DRIVEREK ---------- */
  const buildDrivers = () => {
    const g = state.gpu || { gpus: [] };
    const defs = [{ group: 'Videókártya' }];
    if (!g.gpus || !g.gpus.length) defs.push({ label: 'Nem található videókártya', value: '–', icon: 'i-info', desc: 'Az lspci nem talált kijelző-vezérlőt.' });
    (g.gpus || []).forEach((x) => {
      defs.push({
        label: x.name, icon: 'i-gpu', sub: `Driver: ${val(x.driver)}`, badge: x.ok ? 'Rendben' : 'Javasolt', badgeOn: !!x.ok,
        go: x.ok ? 'Részletek' : 'Telepítés', tag: x.ok ? 'Rendben' : 'Driver telepítése javasolt', tagOn: !!x.ok,
        desc: x.ok ? `A kártya a megfelelő driverrel működik. Ajánlott: ${x.recommended}.` : `Ajánlott driver: ${x.recommended}. A telepítés után indítsd újra a gépet.`,
        rows: [{ k: 'Gyártó', v: { amd: 'AMD', nvidia: 'NVIDIA', intel: 'Intel' }[x.vendor] || x.vendor }, { k: 'Használt driver', v: x.driver, mono: true }, { k: 'Ajánlott', v: x.recommended }],
        buttons: [{ label: 'Ajánlott driver telepítése', icon: 'i-download', accent: !x.ok, run: () => gpuInstall() }],
        action: () => (x.ok ? toast('A driver rendben van') : gpuInstall())
      });
    });
    defs.push(
      { group: 'Egyéb' },
      {
        label: 'Driverek újratelepítése', icon: 'i-reset', go: 'Futtatás', action: () => gpuInstall(),
        desc: 'Újra felismeri a videókártyákat, és telepíti hozzájuk a 32 és 64 bites Vulkan/OpenGL drivereket (a Steamhez mindkettő kell). NVIDIA kártyánál a zárt drivert is beállítja.'
      },
      {
        label: 'Firmware frissítések (fwupd)', icon: 'i-chip', go: 'Keresés', action: () => runTask('firmware', [], 'Firmware frissítés'),
        desc: 'BIOS/UEFI, SSD, egér, billentyűzet és dokkoló firmware frissítése a gyártók hivatalos LVFS szolgáltatásából, ha a gyártó támogatja.'
      }
    );
    fillRows('drivers', defs);
  };
  const gpuInstall = () => confirmBox('Driverek telepítése', 'A felismert videókártyákhoz telepíti az ajánlott drivert. Utána újraindítás szükséges.', () => runTask('gpu-driver', [], 'Driverek telepítése'));

  /* ---------- FRISSÍTÉS ---------- */
  const buildUpdate = () => {
    const n = state.updates;
    fillRows('update', [
      { group: 'Frissítés' },
      {
        label: 'Teljes rendszerfrissítés', icon: 'i-download', go: 'Frissítés', badge: n === null ? null : (n ? `${n} csomag` : 'Naprakész'), badgeOn: n === 0,
        desc: 'Minden csomagot (kernel, driverek, programok) a legújabb verzióra frissít. Előtte automatikusan pillanatkép készül, így baj esetén a rendszerbetöltőből vissza tudsz állni.',
        action: () => confirmBox('Rendszerfrissítés', 'A frissítés néhány percig tarthat. Közben ne kapcsold ki a gépet.', () => runTask('update', [], 'Rendszerfrissítés'))
      },
      { label: 'Flatpak alkalmazások frissítése', icon: 'i-box', go: 'Frissítés', desc: 'A Flathubról telepített alkalmazások (Heroic, PCSX2, Discord…) frissítése.', action: () => runTask('flatpak-update', [], 'Flatpak frissítés') },
      { label: 'Leggyorsabb tükörszerverek', icon: 'i-signal', go: 'Keresés', desc: 'Megkeresi a hozzád legközelebbi, leggyorsabb letöltőszervereket (Magyarország és a szomszédos országok). Lassú letöltésnél segít.', action: () => runTask('mirrors', [], 'Tükörszerverek keresése') },
      { group: 'Karbantartás' },
      { label: 'Pillanatkép készítése', icon: 'i-camera', go: 'Készítés', desc: 'Elmenti a rendszer jelenlegi állapotát (a saját fájljaidat nem). Ha valami elromlik, a rendszerbetöltőből vissza lehet állni.', action: () => runTask('snapshot', [], 'Pillanatkép készítése') },
      { label: 'Csomag-gyorsítótár takarítása', icon: 'i-trash', go: 'Takarítás', desc: 'Törli a régi, letöltött csomagfájlokat; csak a legutóbbi verziót tartja meg. Akár több GB helyet is felszabadíthat.', action: () => runTask('clean-cache', [], 'Gyorsítótár takarítása') },
      { label: 'Felesleges csomagok törlése', icon: 'i-trash', go: 'Törlés', desc: 'Eltávolítja azokat a függőségeket, amelyekre már egyik program sem hivatkozik.', action: () => confirmBox('Felesleges csomagok törlése', 'Csak a már nem használt függőségek törlődnek.', () => runTask('orphans', [], 'Felesleges csomagok törlése'), true) }
    ]);
  };

  /* ---------- BILLENTYŰK ---------- */
  const binds = [
    { cat: 'Általános', action: 'Alkalmazásindító', key: 'Meta' },
    { cat: 'Általános', action: 'KRunner (keresés, számológép)', key: 'Alt+Space' },
    { cat: 'Általános', action: 'Terminál', key: 'Ctrl+Alt+T' },
    { cat: 'Általános', action: 'Fájlkezelő', key: 'Meta+E' },
    { cat: 'Általános', action: 'Képernyő zárolása', key: 'Meta+L' },
    { cat: 'Általános', action: 'Kijelentkezés', key: 'Ctrl+Alt+Del' },
    { cat: 'Általános', action: 'Vágólap előzmények', key: 'Meta+V' },
    { cat: 'Általános', action: 'Emoji választó', key: 'Meta+.' },
    { cat: 'Ablakok', action: 'Ablakváltás', key: 'Alt+Tab' },
    { cat: 'Ablakok', action: 'Áttekintés', key: 'Meta+W' },
    { cat: 'Ablakok', action: 'Ablak bezárása', key: 'Alt+F4' },
    { cat: 'Ablakok', action: 'Teljes méret', key: 'Meta+PgUp' },
    { cat: 'Ablakok', action: 'Kis méret', key: 'Meta+PgDown' },
    { cat: 'Ablakok', action: 'Bal félre', key: 'Meta+←' },
    { cat: 'Ablakok', action: 'Jobb félre', key: 'Meta+→' },
    { cat: 'Ablakok', action: 'Asztal megjelenítése', key: 'Meta+D' },
    { cat: 'Ablakok', action: 'Következő virtuális asztal', key: 'Meta+Ctrl+→' },
    { cat: 'Képernyőkép', action: 'Képernyőkép (Spectacle)', key: 'Print' },
    { cat: 'Képernyőkép', action: 'Terület kijelölése', key: 'Meta+Shift+S' },
    { cat: 'Képernyőkép', action: 'Aktív ablak', key: 'Meta+Print' },
    { cat: 'Képernyőkép', action: 'Képernyő felvétele', key: 'Meta+Shift+R' },
    { cat: 'Játék', action: 'MangoHud ki/be', key: 'Shift_R+F12' },
    { cat: 'Játék', action: 'Steam overlay', key: 'Shift+Tab' },
    { cat: 'Játék', action: 'Steam képernyőkép', key: 'F12' },
    { cat: 'Játék', action: 'Teljes képernyő ki/be (gamescope)', key: 'Meta+F' },
    { cat: 'Hang és kép', action: 'Hangerő fel / le', key: 'Hangerő gombok' },
    { cat: 'Hang és kép', action: 'Némítás', key: 'Meta+M', alt: 'Mute' },
    { cat: 'Hang és kép', action: 'Kijelzők beállítása', key: 'Meta+P' }
  ];
  const catIcons = { 'Általános': 'i-sliders', 'Ablakok': 'i-layers', 'Képernyőkép': 'i-camera', 'Játék': 'i-game', 'Hang és kép': 'i-signal' };
  const cats = [];
  binds.forEach((b) => { if (!cats.includes(b.cat)) cats.push(b.cat); });
  state.keyCat = cats[0];
  const renderCats = () => {
    const box = $('kCats');
    box.replaceChildren();
    cats.forEach((cat) => {
      const btn = el('button', 'navitem');
      btn.type = 'button';
      btn.dataset.nav = '1';
      if (cat === state.keyCat) btn.setAttribute('aria-current', 'true');
      const ic = el('span', 'navitem__ic');
      ic.append(icon(catIcons[cat] || 'i-keyboard'));
      const txt = el('span', 'navitem__txt');
      txt.append(el('b', '', cat), el('span', '', `${binds.filter((b) => b.cat === cat).length} kiosztás`));
      btn.append(ic, txt);
      btn.addEventListener('click', () => {
        state.keyCat = cat; $('kSearch').value = ''; renderCats(); renderKeys();
        const cur = box.querySelector('[aria-current]'); if (cur) cur.focus({ preventScroll: true });
      });
      btn.addEventListener('mouseenter', () => btn.focus({ preventScroll: true }));
      box.append(btn);
    });
  };
  const renderKeys = () => {
    const q = $('kSearch').value.trim().toLowerCase();
    const list = $('kList');
    list.replaceChildren();
    $('kTitle').textContent = q ? 'Keresés' : state.keyCat;
    const items = binds.filter((b) => (!q ? b.cat === state.keyCat : [b.action, b.key, b.alt].some((s) => s && s.toLowerCase().includes(q))));
    if (!items.length) { list.append(el('p', 'hint', 'Nincs találat.')); return; }
    const rows = el('div', 'rows');
    let section = null;
    items.forEach((b) => {
      if (b.cat !== section) { section = b.cat; rows.append(el('div', 'subtitle', section)); }
      const row = el('div', 'row');
      row.append(el('span', 'row__k', b.action), el('b', 'keycap', b.key));
      if (b.alt) row.append(el('b', 'keycap keycap--alt', b.alt));
      rows.append(row);
    });
    list.append(rows);
  };

  /* ---------- fülek ---------- */
  const tabList = $('tabList');
  const buildTabs = () => {
    tabList.replaceChildren();
    order.forEach((name) => {
      const btn = el('button', 'chip chip--btn chip--tab', pages[name].title);
      btn.type = 'button';
      btn.dataset.page = name;
      btn.setAttribute('role', 'tab');
      btn.addEventListener('click', () => showPage(name, true));
      tabList.append(btn);
    });
  };
  const focusFirst = () => {
    const first = activePage().querySelector('[data-nav]');
    if (first) first.focus({ preventScroll: true });
  };
  const showPage = (name, focus) => {
    if (!pages[name]) name = 'overview';
    state.page = name;
    tabList.querySelectorAll('.chip--tab').forEach((t) => t.setAttribute('aria-selected', String(t.dataset.page === name)));
    pageEls.forEach((p) => p.classList.toggle('is-active', p.dataset.page === name));
    if (focus) focusFirst();
  };
  const stepPage = (dir) => showPage(order[(order.indexOf(state.page) + dir + order.length) % order.length], true);

  /* ---------- adatok betöltése ---------- */
  const refreshAll = async () => {
    const [sys, inst, settings, gpu, taskbar] = await Promise.all([call('sysinfo'), call('installed'), call('settings'), call('gpu'), call('taskbar')]);
    state.taskbar = taskbar || 'win10';
    state.sys = sys || {};
    state.installed = new Set(inst || []);
    state.settings = settings || {};
    state.gpu = gpu || { gpus: [] };
    $('chipHost').textContent = val(state.sys.host);
    $('chipUser').textContent = val(state.sys.user);
    $('chipKernel').textContent = val(state.sys.kernel);
    buildOverview();
    buildGame();
    renderApps();
    buildDrivers();
    buildUpdate();
    if (bridge) call('updates'); else setUpdates(MOCK.updates);
  };
  const setUpdates = (n) => {
    state.updates = typeof n === 'number' && n >= 0 ? n : null;
    $('chipUpdates').textContent = state.updates === null ? '–' : (state.updates ? `${state.updates} frissítés` : 'Naprakész');
    buildUpdate();
  };

  /* ---------- események ---------- */
  $('closeBtn').addEventListener('click', () => (bridge ? call('quit') : window.close()));
  $('confirmNo').addEventListener('click', closeConfirm);
  $('confirmYes').addEventListener('click', () => { const cb = state.confirmCb; closeConfirm(); if (cb) cb(); });
  $('taskClose').addEventListener('click', () => { if (!state.task) $('task').hidden = true; });
  $('taskCopy').addEventListener('click', () => copyText($('taskLog').textContent));
  $('kSearch').addEventListener('input', renderKeys);
  $('appSearch').addEventListener('input', renderApps);
  $('kOpen').addEventListener('click', () => call('launch', 'kcm_keys.desktop'));

  const moveFocus = (step) => {
    const items = Array.from(activePage().querySelectorAll('[data-nav]'));
    if (!items.length) return;
    const idx = items.indexOf(document.activeElement);
    const next = idx === -1 ? (step > 0 ? 0 : items.length - 1) : (idx + step + items.length) % items.length;
    items[next].focus({ preventScroll: true });
    items[next].scrollIntoView({ block: 'nearest' });
  };

  document.addEventListener('keydown', (event) => {
    const target = event.target;
    const typing = target && target.tagName === 'INPUT';
    const modalOpen = !$('confirm').hidden || !$('task').hidden;
    if (event.key === 'Escape') {
      event.preventDefault();
      if (!$('confirm').hidden) closeConfirm();
      else if (!$('task').hidden) { if (!state.task) $('task').hidden = true; }
      else if (typing && target.value) { target.value = ''; target.dispatchEvent(new Event('input')); }
      else if (typing) target.blur();
      return;
    }
    if (modalOpen || typing) return;
    const key = event.key.toLowerCase();
    if (key === 'q') { stepPage(-1); return; }
    if (key === 'e') { stepPage(1); return; }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); moveFocus(event.key === 'ArrowDown' ? 1 : -1); return; }
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      const row = document.activeElement;
      if (row && row._step) { event.preventDefault(); row._step(event.key === 'ArrowRight' ? 1 : -1); }
      return;
    }
    if (event.key === 'Enter' || event.key === ' ') {
      const row = document.activeElement;
      if (row && row._act) { event.preventDefault(); row._act(); }
    }
  });

  /* ---------- indulás ---------- */
  buildTabs();
  renderCats();
  renderKeys();
  showPage('overview', false);
  ready.then(async (connected) => {
    if (connected) {
      bridge.taskOutput.connect((text) => appendLog(text));
      bridge.taskDone.connect((code) => taskDone(code));
      bridge.updatesReady.connect((n) => setUpdates(n));
    }
    state.catalog = (await call('catalog')) || { categories: [] };
    await refreshAll();
    const start = new URLSearchParams(location.search).get('page');
    showPage(start && pages[start] ? start : 'overview', true);
  });
})();
