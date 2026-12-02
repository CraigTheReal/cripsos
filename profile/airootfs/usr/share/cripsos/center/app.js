/* CripsOS Center – Windows 11 Gépház-szerű elrendezés a CripsOS stílusával.
   Bal oldalt navigáció, jobbra a kiválasztott oldal kártyái.
   Billentyűk: ↑↓ sorok, ←→ érték, Enter végrehajtás, Ctrl+PgUp/PgDn oldalak. */
(() => {
  const { call, el, icon, val, toast, button } = CX;
  const $ = (id) => document.getElementById(id);

  // ---------- minta adatok böngészős előnézethez ----------
  CX.setMock({
    sysinfo: {
      host: 'cripsos', user: 'craig', fullname: 'Craig', os: 'CripsOS (rolling)', kernel: '6.17.9-zen1-1-zen',
      cpu: 'AMD Ryzen 7 7800X3D (16 szál)', gpus: ['AMD Radeon RX 7800 XT'], desktop: 'KDE Plasma 6.5 · Wayland',
      ram: { used: 6.4, total: 31.2 }, disk: { used: 182, total: 953 }, uptime: '2 óra 14 perc', packages: '1284 (pacman) · 6 (flatpak)'
    },
    installed: ['steam', 'lutris', 'goverlay', 'gamescope', 'retroarch', 'retroarch-assets-ozone', 'libretro-core-info', 'dolphin-emu', 'ppsspp', 'mgba-qt', 'firefox', 'firefox-i18n-hu', 'libreoffice-fresh', 'libreoffice-fresh-hu', 'okular', 'vlc', 'vlc-plugins-all', 'elisa', 'gimp', 'code', 'git', 'github-cli', 'docker', 'docker-compose', 'docker-buildx', 'nodejs', 'npm', 'com.heroicgameslauncher.hgl', 'net.davidotek.pupgui2', 'net.pcsx2.PCSX2', 'net.kuribo64.melonDS'],
    settings: { mangohud: false, profile: 'balanced', profiles: ['power-saver', 'balanced', 'performance'] },
    gpu: { gpus: [{ vendor: 'amd', name: 'AMD Radeon RX 7800 XT', driver: 'amdgpu', recommended: 'Mesa (RADV) – nyílt forrású', ok: true }] },
    taskbar: 'win11',
    devTools: { claude: false },
    island: false,
    catalog: null
  });

  // ---------- állapot ----------
  const pages = [
    { id: 'home', title: 'Kezdőlap', sub: 'A géped és a rendszer áttekintése', icon: 'i-home' },
    { id: 'game', title: 'Játék', sub: 'Indítók, teljesítmény és Proton', icon: 'i-game' },
    { id: 'modes', title: 'Módok', sub: 'Konzol mód és fejlesztői mód', icon: 'i-layers' },
    { id: 'apps', title: 'Alkalmazások', sub: 'Telepítés és eltávolítás egy kattintással', icon: 'i-box' },
    { id: 'desktop', title: 'Asztal és megjelenés', sub: 'Tálca, téma, háttérkép, kijelzők', icon: 'i-brush' },
    { id: 'drivers', title: 'Driverek', sub: 'Videókártya és firmware', icon: 'i-gpu' },
    { id: 'update', title: 'Frissítés', sub: 'Rendszerfrissítés és karbantartás', icon: 'i-download' },
    { id: 'keys', title: 'Billentyűparancsok', sub: 'A leggyakoribb gyorsbillentyűk', icon: 'i-keyboard' }
  ];
  const state = {
    page: 'home', sys: {}, installed: new Set(), settings: {}, gpu: { gpus: [] }, updates: null, taskbar: 'win11', island: false,
    catalog: { categories: [] }, dev: {}, appCat: 'all', appQuery: '', task: null, confirmCb: null
  };

  // ---------- navigáció ----------
  const renderNav = () => {
    const nav = $('nav');
    nav.replaceChildren();
    pages.forEach((p) => {
      const b = el('button', 'navitem');
      b.type = 'button';
      if (p.id === state.page) b.setAttribute('aria-current', 'true');
      const ic = el('span', 'navitem__ic');
      ic.append(icon(p.icon));
      const txt = el('span', 'navitem__txt');
      txt.append(el('b', '', p.title));
      b.append(ic, txt);
      if (p.id === 'update' && state.updates) b.append(el('span', 'navitem__tag', String(state.updates)));
      b.addEventListener('click', () => showPage(p.id));
      nav.append(b);
    });
  };

  const showPage = (id, focus) => {
    const p = pages.find((x) => x.id === id) || pages[0];
    state.page = p.id;
    $('pageTitle').textContent = p.title;
    $('pageSub').textContent = p.sub;
    document.querySelectorAll('.page').forEach((s) => s.classList.toggle('is-active', s.dataset.page === p.id));
    renderNav();
    render(p.id);
    $('scroll').scrollTop = 0;
    if (focus) { const f = document.querySelector('.page.is-active [data-nav]'); if (f) f.focus({ preventScroll: true }); }
  };

  // ---------- építőelemek ----------
  const panel = (title, sub, ic) => {
    const p = el('div', 'panel');
    if (title) {
      const h = el('div', 'panel__head');
      const i = el('div', 'panel__ic');
      i.append(icon(ic || 'i-info'));
      const t = el('div', 'panel__titles');
      t.append(el('div', 'panel__title', title));
      if (sub) t.append(el('div', 'panel__sub', sub));
      h.append(i, t);
      p.append(h);
    }
    const rows = el('div', 'rows');
    p.append(rows);
    p.rows = rows;
    return p;
  };

  // egy sor: ikon, cím + leírás, jobb oldalt vezérlő (érték / kapcsoló / választó / gombok)
  const row = (d) => {
    const r = el('div', 'row');
    if (d.icon) { const ic = el('div', 'row__ic'); ic.append(icon(d.icon)); r.append(ic); }
    if (d.value !== undefined && !d.key && !d.choice) {
      r.append(el('span', 'row__k', d.label));
      r.append(el('b', `row__v${d.mono ? ' mono' : ''}`, val(d.value)));
      return r;
    }
    r.tabIndex = 0;
    r.dataset.nav = '1';
    const txt = el('div', 'row__txt');
    txt.append(el('b', '', d.label));
    if (d.sub) txt.append(el('span', 'row__sub', d.sub));
    r.append(txt);
    const ctl = el('div', 'row__ctl');
    r.append(ctl);
    if (d.badge) ctl.append(el('span', 'badge' + (d.badgeOn ? ' is-on' : ''), d.badge));

    if (d.key) {
      const pill = el('div', 'pill');
      const slide = el('i', 'pill__slide');
      const off = el('button', 'pill__opt', 'Ki');
      const on = el('button', 'pill__opt', 'Be');
      off.type = on.type = 'button';
      off.tabIndex = on.tabIndex = -1;
      pill.append(slide, off, on);
      ctl.append(pill);
      let cur = !!d.value;
      const paint = () => {
        slide.style.transform = `translateX(${cur ? 100 : 0}%)`;
        off.classList.toggle('pill__opt--on', !cur);
        on.classList.toggle('pill__opt--on', cur);
      };
      const set = (v) => { if (v === cur) return; cur = v; paint(); if (d.change) d.change(v); };
      off.addEventListener('click', (e) => { e.stopPropagation(); set(false); });
      on.addEventListener('click', (e) => { e.stopPropagation(); set(true); });
      r._step = (dir) => set(dir > 0);
      r._act = () => set(!cur);
      r.addEventListener('click', () => r._act());
      paint();
    } else if (d.choice) {
      const box = el('div', 'choice');
      const prev = el('button', 'choice__arrow', '‹');
      const cur = el('span', 'choice__val', '–');
      const next = el('button', 'choice__arrow', '›');
      prev.type = next.type = 'button';
      prev.tabIndex = next.tabIndex = -1;
      box.append(prev, cur, next);
      ctl.append(box);
      const opts = d.options || [];
      let idx = Math.max(0, opts.findIndex((o) => o.value === d.value));
      const paint = () => { cur.textContent = opts[idx] ? opts[idx].label : '–'; };
      const step = (dir) => {
        if (!opts.length) return;
        idx = (idx + dir + opts.length) % opts.length;
        paint();
        if (d.change) d.change(opts[idx].value);
      };
      prev.addEventListener('click', (e) => { e.stopPropagation(); step(-1); });
      next.addEventListener('click', (e) => { e.stopPropagation(); step(1); });
      r._step = step;
      r._act = () => step(1);
      paint();
    } else {
      const btns = (d.buttons || []).filter(Boolean);
      btns.forEach((b) => ctl.append(button(b.label, { ...b, small: true, onClick: b.run })));
      const act = d.action || (btns[0] || {}).run;
      if (act) r._act = act;
    }
    return r;
  };

  const copyText = (text) => call('copy', text).then(() => toast('Vágólapra másolva'));

  // ---------- feladatok ----------
  const confirmBox = (title, desc, cb, danger) => {
    $('confirmText').textContent = title;
    $('confirmDesc').textContent = desc || '';
    $('confirmTitle').classList.toggle('is-danger', !!danger);
    $('confirmYes').className = 'pbtn ' + (danger ? 'pbtn--danger-solid' : 'pbtn--accent');
    state.confirmCb = cb;
    $('confirm').hidden = false;
    $('confirmNo').focus({ preventScroll: true });
  };
  const closeConfirm = () => { $('confirm').hidden = true; state.confirmCb = null; };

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
    $('taskState').classList.add(code === 0 ? 'is-ok' : 'is-err');
    $('taskStateText').textContent = code === 0 ? 'Kész' : (code === 126 || code === 127 ? 'Megszakítva (nincs jogosultság)' : `Hiba történt (kód: ${code})`);
    $('taskClose').disabled = false;
    $('taskClose').focus({ preventScroll: true });
    toast(code === 0 ? `${t ? t.title : 'Feladat'}: kész` : 'A feladat nem sikerült', code === 0 ? '' : 'error');
    refresh();
  };
  const runTask = (task, args, title) => {
    if (state.task) { toast('Már fut egy feladat', 'error'); return; }
    state.task = { task, title };
    $('taskName').textContent = title;
    $('taskLog').textContent = '';
    $('taskState').className = 'term__state';
    $('taskStateText').textContent = 'Folyamatban… (a rendszer kérheti a jelszavad)';
    $('taskClose').disabled = true;
    $('task').hidden = false;
    if (!CX.bridge) {
      const lines = [':: Csomagadatbázisok szinkronizálása...', ' core                 117,4 KiB', ' extra                  7,9 MiB', ':: Telepítés...', 'kész.'];
      lines.forEach((l, i) => setTimeout(() => appendLog(l + '\n'), 300 * (i + 1)));
      setTimeout(() => taskDone(0), 300 * (lines.length + 1));
      return;
    }
    CX.bridge.runTask(task, JSON.stringify(args || []));
  };

  // ---------- katalógus ----------
  const isInstalled = (it) => it.pkgs.every((p) => state.installed.has(p));
  const findItem = (id) => {
    for (const c of state.catalog.categories) { const it = c.items.find((i) => i.id === id); if (it) return it; }
    return null;
  };
  const launch = (it) => { call('launch', it.desktop); toast(`${it.name} indítása…`); };
  const installItem = (it) => confirmBox(`${it.name} telepítése`, `${it.kind === 'flatpak' ? 'Forrás: Flathub' : 'Forrás: Arch Linux tároló'} · ${it.pkgs.join(', ')}`,
    () => runTask(it.kind === 'flatpak' ? 'install-flatpak' : 'install-pkg', it.pkgs, `${it.name} telepítése`));
  const removeItem = (it) => confirmBox(`${it.name} eltávolítása`, 'A program törlődik. A saját fájljaid (mentések, dokumentumok) megmaradnak.',
    () => runTask(it.kind === 'flatpak' ? 'remove-flatpak' : 'remove-pkg', it.pkgs, `${it.name} eltávolítása`), true);
  const appRow = (it, icn) => {
    const inst = isInstalled(it);
    return row({
      icon: icn || (inst ? 'i-check' : 'i-download'), label: it.name, sub: it.desc,
      badge: it.kind === 'flatpak' ? 'Flathub' : 'Arch',
      buttons: inst
        ? [it.desktop ? { label: 'Megnyitás', icon: 'i-play', accent: true, run: () => launch(it) } : null,
          { label: 'Eltávolítás', icon: 'i-trash', run: () => removeItem(it) }]
        : [{ label: 'Telepítés', icon: 'i-download', accent: true, run: () => installItem(it) }]
    });
  };

  // ---------- oldalak ----------
  const profileLabels = { 'power-saver': 'Energiatakarékos', balanced: 'Kiegyensúlyozott', performance: 'Teljesítmény' };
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
  const gpuOk = () => (state.gpu.gpus || []).every((g) => g.ok);

  const renderHome = (root) => {
    const s = state.sys;
    const hero = el('div', 'panel');
    const h = el('div', 'hero');
    const logo = el('img', 'hero__logo');
    logo.src = '../logo.svg';
    const t = el('div', 'hero__t');
    t.append(el('b', '', 'CripsOS'), el('span', '', `${val(s.os)} · ${val(s.desktop)}`));
    h.append(logo, t);
    const meters = el('div', 'meters');
    const up = el('div', 'meter');
    up.append(el('span', 'meter__k', 'Bekapcsolva'), el('span', 'meter__v', val(s.uptime)));
    meters.append(meter('Memória', s.ram ? s.ram.used : 0, s.ram ? s.ram.total : 0, 'GB'), meter('Lemez', s.disk ? s.disk.used : 0, s.disk ? s.disk.total : 0, 'GB'), up);
    hero.append(h, meters);
    root.append(hero);

    const quick = panel('Gyors műveletek', 'A leggyakoribb teendők', 'i-bolt');
    quick.rows.append(
      row({ icon: 'i-download', label: 'Rendszerfrissítés', sub: state.updates ? `${state.updates} csomaghoz érhető el frissítés` : 'A rendszer naprakész, vagy még keresem a frissítéseket', badge: state.updates ? `${state.updates}` : null, buttons: [{ label: 'Megnyitás', run: () => showPage('update', true) }] }),
      row({ icon: 'i-box', label: 'Alkalmazások telepítése', sub: 'Játékok, emulátorok, irodai és fejlesztői programok', buttons: [{ label: 'Megnyitás', run: () => showPage('apps', true) }] }),
      row({ icon: 'i-gpu', label: 'Driverek', sub: gpuOk() ? 'A videókártya drivere rendben van' : 'Driver telepítése javasolt', badge: gpuOk() ? 'Rendben' : 'Javasolt', badgeOn: gpuOk(), buttons: [{ label: 'Megnyitás', run: () => showPage('drivers', true) }] })
    );
    root.append(quick);

    const sys = panel('Rendszer', 'Hardver és szoftver', 'i-desktop');
    sys.rows.append(
      row({ icon: 'i-desktop', label: 'Rendszer', value: s.os }),
      row({ icon: 'i-chip', label: 'Kernel', value: s.kernel, mono: true }),
      row({ icon: 'i-layers', label: 'Asztal', value: s.desktop }),
      row({ icon: 'i-chip', label: 'Processzor', value: s.cpu }),
      ...(s.gpus || ['–']).map((g) => row({ icon: 'i-gpu', label: 'Videókártya', value: g })),
      row({ icon: 'i-box', label: 'Csomagok', value: s.packages }),
      row({ icon: 'i-server', label: 'Gépnév', value: s.host, mono: true })
    );
    root.append(sys);
  };

  const renderGame = (root) => {
    const st = state.settings;
    const launchers = panel('Indítók', 'Játékboltok és játékkezelők', 'i-play');
    ['steam', 'lutris', 'heroic', 'protonup', 'bottles', 'discord'].map(findItem).filter(Boolean)
      .forEach((it) => launchers.rows.append(appRow(it, 'i-game')));
    root.append(launchers);

    const perf = panel('Teljesítmény', 'Energia, FPS-fedvény, indítási opciók', 'i-bolt');
    perf.rows.append(
      row({
        choice: true, icon: 'i-bolt', label: 'Energiaprofil', value: st.profile,
        sub: 'Játékhoz: Teljesítmény. Hétköznapra: Kiegyensúlyozott. Laptopon, akkuról: Energiatakarékos.',
        options: (st.profiles || []).map((p) => ({ value: p, label: profileLabels[p] || p })),
        change: (v) => call('setPowerProfile', v).then((r) => (r && r.ok ? toast(`Energiaprofil: ${profileLabels[v] || v}`) : toast('Az energiaprofil nem állítható', 'error')))
      }),
      row({
        key: true, icon: 'i-signal', label: 'MangoHud minden játékban', value: !!st.mangohud,
        sub: 'FPS, CPU/GPU terhelés és hőmérséklet játék közben. Ki/be: Jobb Shift + F12. Újbóli belépés után él.',
        change: (v) => call('setMangohud', v).then((r) => toast(r && r.ok ? (v ? 'MangoHud bekapcsolva' : 'MangoHud kikapcsolva') : 'Nem sikerült menteni', r && r.ok ? '' : 'error'))
      }),
      row({ icon: 'i-copy', label: 'Steam indítási opció: GameMode + MangoHud', sub: 'gamemoderun mangohud %command%  —  Steam: jobb klikk a játékon → Tulajdonságok → Indítási opciók', buttons: [{ label: 'Másolás', icon: 'i-copy', run: () => copyText('gamemoderun mangohud %command%') }] }),
      row({ icon: 'i-copy', label: 'Gamescope + FSR felskálázás', sub: 'Kisebb felbontáson renderel és felskáláz: gyengébb gépen több FPS. A számokat igazítsd a monitorodhoz.', buttons: [{ label: 'Másolás', icon: 'i-copy', run: () => copyText('gamescope -W 2560 -H 1440 -w 1920 -h 1080 -F fsr -f -- %command%') }] })
    );
    root.append(perf);

    const proton = panel('Windowsos játékok (Proton)', 'Így indulnak a csak Windowsra kiadott játékok', 'i-info');
    proton.rows.append(
      row({ icon: 'i-info', label: 'Steam Play bekapcsolása', sub: 'Steam → Beállítások → Kompatibilitás → „Steam Play engedélyezése minden más címhez”.' }),
      row({ icon: 'i-download', label: 'Ha egy játék nem indul', sub: 'Telepíts Proton-GE-t a ProtonUp-Qt-val, majd a játék Tulajdonságok → Kompatibilitás menüjében válaszd ki.', buttons: [{ label: 'ProtonUp-Qt', run: () => { const it = findItem('protonup'); if (it && isInstalled(it)) launch(it); else if (it) installItem(it); } }] })
    );
    root.append(proton);
  };

  const startMode = (name, label) => call('mode', name).then((r) => toast(r && r.ok ? `${label} indul…` : `${label}: nem indítható`, r && r.ok ? '' : 'error'));
  const renderModes = (root) => {
    const steam = findItem('steam');
    const konzol = panel('Konzol mód', 'Steam Big Picture teljes képernyőn, kontrollerrel', 'i-game');
    konzol.rows.append(
      row({ icon: 'i-play', label: 'Konzol mód indítása', sub: 'Teljesítmény energiaprofillal indul. A Steam menüben a Kilépéssel visszakapod az asztalt.', buttons: [{ label: 'Indítás', icon: 'i-play', accent: true, run: () => startMode('konzol', 'Konzol mód') }] }),
      row({ icon: 'i-desktop', label: 'Konzol mód bejelentkezéskor', sub: 'A bejelentkező képernyőn jobb alul válaszd a „CripsOS Konzol mód” munkamenetet (vagy nyomd meg az F10-et). Ilyenkor az asztal be sem töltődik.' })
    );
    if (steam && !isInstalled(steam)) konzol.rows.append(appRow(steam, 'i-game'));
    root.append(konzol);

    const dev = panel('Fejlesztői mód', 'VS Code és Claude Code egy kattintással', 'i-keyboard');
    dev.rows.append(
      row({ icon: 'i-play', label: 'Fejlesztői mód indítása', sub: 'Megnyitja a VS Code-ot és egy terminált Claude Code-dal a ~/Projektek mappában.', buttons: [{ label: 'Indítás', icon: 'i-play', accent: true, run: () => startMode('fejleszto', 'Fejlesztői mód') }] }),
      row({ icon: 'i-job', label: 'Claude Code', sub: state.dev.claude ? 'Az Anthropic kódoló asszisztense, a terminálban fut (parancs: claude).' : 'Még nincs telepítve: a fejlesztői mód első indításakor a terminálban rákérdez, és a hivatalos telepítővel feltelepíti.', badge: state.dev.claude ? 'Telepítve' : 'Nincs fent', badgeOn: !!state.dev.claude })
    );
    ['code', 'git', 'node', 'python', 'docker'].map(findItem).filter(Boolean).forEach((it) => dev.rows.append(appRow(it)));
    root.append(dev);
  };

  const renderApps = (root) => {
    const cats = state.catalog.categories;
    const top = el('div', 'panel');
    const chips = el('div', 'chips');
    const mk = (id, label, ic, n) => {
      const c = el('button', 'chip');
      c.type = 'button';
      c.setAttribute('aria-pressed', String(state.appCat === id && !state.appQuery));
      if (ic) c.append(icon(ic));
      c.append(document.createTextNode(label), el('span', 'chip__n', String(n)));
      c.addEventListener('click', () => { state.appCat = id; state.appQuery = ''; $('globalSearch').value = ''; render('apps'); });
      return c;
    };
    chips.append(mk('all', 'Mind', 'i-box', cats.reduce((a, c) => a + c.items.length, 0)));
    cats.forEach((c) => chips.append(mk(c.id, c.title, c.icon, c.items.length)));
    top.append(chips);
    root.append(top);

    const q = state.appQuery.toLowerCase();
    let shown = 0;
    cats.forEach((c) => {
      if (state.appCat !== 'all' && state.appCat !== c.id && !q) return;
      const items = c.items.filter((i) => !q || (i.name + ' ' + i.desc).toLowerCase().includes(q));
      if (!items.length) return;
      const p = panel(c.title, `${items.filter(isInstalled).length} / ${items.length} telepítve`, c.icon);
      items.forEach((it) => p.rows.append(appRow(it)));
      root.append(p);
      shown += items.length;
    });
    if (!shown) root.append(el('p', 'empty', 'Nincs találat.'));
    $('pageSub').textContent = q ? `Keresés: „${state.appQuery}”` : 'Telepítés és eltávolítás egy kattintással';
  };

  const renderDesktop = (root) => {
    const tb = panel('Tálca', 'A Windows-szerű tálca elrendezése', 'i-taskbar');
    tb.rows.append(row({
      choice: true, icon: 'i-taskbar', label: 'Tálca stílusa', value: state.taskbar,
      sub: 'Windows 11: a Start és a programok középen. Windows 10: balra igazítva. Mindkettőnél jobb oldalt az óra és a tálcaikonok.',
      options: [{ value: 'win11', label: 'Windows 11' }, { value: 'win10', label: 'Windows 10' }],
      change: (v) => call('setTaskbar', v).then((r) => { if (r && r.ok) { state.taskbar = v; toast('Tálca átállítva'); } else toast('A tálca nem állítható át', 'error'); })
    }), row({
      key: true, icon: 'i-layers', label: 'Dynamic Island', value: state.island,
      sub: 'Fekete sziget a képernyő tetején: az órát mutatja, zenénél kinyílik a borítóval és a vezérlőkkel. A gyorsbeállítások panelből is ki/be kapcsolható.',
      change: (v) => call('setIsland', v).then((r) => { if (r && r.ok) { state.island = v; toast(v ? 'Dynamic Island bekapcsolva' : 'Dynamic Island kikapcsolva'); } else toast('Nem sikerült átállítani', 'error'); })
    }));
    root.append(tb);
    const look = panel('Megjelenés', 'Téma, színek, háttér, kijelzők', 'i-brush');
    look.rows.append(
      row({ icon: 'i-image', label: 'Háttérkép', sub: 'Az asztal és a zárolási képernyő háttere.', buttons: [{ label: 'Megnyitás', run: () => call('launch', 'kcm_wallpaper.desktop') }] }),
      row({ icon: 'i-brush', label: 'Globális téma', sub: 'A CripsOS téma bármikor visszaállítható itt.', buttons: [{ label: 'Megnyitás', run: () => call('launch', 'kcm_lookandfeel.desktop') }] }),
      row({ icon: 'i-sliders', label: 'Színek', sub: 'Színséma (alapból: CripsOS).', buttons: [{ label: 'Megnyitás', run: () => call('launch', 'kcm_colors.desktop') }] }),
      row({ icon: 'i-desktop', label: 'Kijelzők', sub: 'Felbontás, frissítési frekvencia (Hz), méretezés, több monitor.', buttons: [{ label: 'Megnyitás', run: () => call('launch', 'kcm_kscreen.desktop') }] })
    );
    root.append(look);
  };

  const gpuInstall = () => confirmBox('Driverek telepítése', 'A felismert videókártyákhoz telepíti az ajánlott drivert. Utána újraindítás szükséges.', () => runTask('gpu-driver', [], 'Driverek telepítése'));
  const renderDrivers = (root) => {
    const g = panel('Videókártya', 'Felismert eszközök', 'i-gpu');
    if (!(state.gpu.gpus || []).length) g.rows.append(el('p', 'empty', 'Nem található videókártya.'));
    (state.gpu.gpus || []).forEach((x) => g.rows.append(row({
      icon: 'i-gpu', label: x.name, sub: `Használt driver: ${val(x.driver)} · Ajánlott: ${x.recommended}`,
      badge: x.ok ? 'Rendben' : 'Javasolt', badgeOn: !!x.ok,
      buttons: x.ok ? [] : [{ label: 'Telepítés', icon: 'i-download', accent: true, run: gpuInstall }]
    })));
    root.append(g);
    const o = panel('Egyéb', 'Újratelepítés és firmware', 'i-chip');
    o.rows.append(
      row({ icon: 'i-reset', label: 'Driverek újratelepítése', sub: 'Újra felismeri a kártyákat, és felteszi a 32 és 64 bites Vulkan/OpenGL drivereket (a Steamhez mindkettő kell).', buttons: [{ label: 'Futtatás', run: gpuInstall }] }),
      row({ icon: 'i-chip', label: 'Firmware frissítések', sub: 'BIOS/UEFI, SSD, egér, billentyűzet firmware a gyártók hivatalos szolgáltatásából (fwupd), ha támogatott.', buttons: [{ label: 'Keresés', run: () => runTask('firmware', [], 'Firmware frissítés') }] })
    );
    root.append(o);
  };

  const renderUpdate = (root) => {
    const n = state.updates;
    const u = panel('Frissítések', n === null ? 'Frissítések keresése…' : (n ? `${n} csomaghoz érhető el frissítés` : 'A rendszer naprakész'), 'i-download');
    u.rows.append(
      row({ icon: 'i-download', label: 'Teljes rendszerfrissítés', sub: 'Kernel, driverek és minden program. Előtte automatikusan pillanatkép készül.', badge: n ? `${n} csomag` : (n === 0 ? 'Naprakész' : null), badgeOn: n === 0,
        buttons: [{ label: 'Frissítés', icon: 'i-download', accent: !!n, run: () => confirmBox('Rendszerfrissítés', 'Néhány percig tarthat. Közben ne kapcsold ki a gépet.', () => runTask('update', [], 'Rendszerfrissítés')) }] }),
      row({ icon: 'i-box', label: 'Flatpak alkalmazások', sub: 'A Flathubról telepített programok (Heroic, PCSX2, Discord…) frissítése.', buttons: [{ label: 'Frissítés', run: () => runTask('flatpak-update', [], 'Flatpak frissítés') }] }),
      row({ icon: 'i-signal', label: 'Leggyorsabb letöltőszerverek', sub: 'Megkeresi a hozzád legközelebbi gyors szervereket. Lassú letöltésnél segít.', buttons: [{ label: 'Keresés', run: () => runTask('mirrors', [], 'Tükörszerverek keresése') }] })
    );
    root.append(u);
    const m = panel('Karbantartás', 'Pillanatképek és takarítás', 'i-reset');
    m.rows.append(
      row({ icon: 'i-camera', label: 'Pillanatkép készítése', sub: 'Elmenti a rendszer állapotát. Baj esetén a rendszerbetöltő „CripsOS snapshots” menüjéből visszaállítható.', buttons: [{ label: 'Készítés', run: () => runTask('snapshot', [], 'Pillanatkép készítése') }] }),
      row({ icon: 'i-trash', label: 'Csomag-gyorsítótár takarítása', sub: 'Törli a régi letöltött csomagfájlokat. Akár több GB hely is felszabadulhat.', buttons: [{ label: 'Takarítás', run: () => runTask('clean-cache', [], 'Gyorsítótár takarítása') }] }),
      row({ icon: 'i-trash', label: 'Felesleges csomagok törlése', sub: 'A már nem használt függőségek eltávolítása.', buttons: [{ label: 'Törlés', run: () => confirmBox('Felesleges csomagok törlése', 'Csak a már nem használt függőségek törlődnek.', () => runTask('orphans', [], 'Felesleges csomagok törlése'), true) }] })
    );
    root.append(m);
  };

  const binds = [
    ['Általános', 'Start menü', 'Win'], ['Általános', 'Keresés (programok, fájlok, számológép)', 'Alt+Space'], ['Általános', 'Fájlkezelő', 'Win+E'],
    ['Általános', 'Terminál', 'Ctrl+Alt+T'], ['Általános', 'Képernyő zárolása', 'Win+L'], ['Általános', 'Kijelentkezés / leállítás', 'Ctrl+Alt+Del'],
    ['Általános', 'Vágólap előzmények', 'Win+V'], ['Általános', 'Emoji választó', 'Win+.'],
    ['Ablakok', 'Váltás az ablakok között', 'Alt+Tab'], ['Ablakok', 'Feladatnézet (minden ablak)', 'Win+W'], ['Ablakok', 'Ablak bezárása', 'Alt+F4'],
    ['Ablakok', 'Teljes méret', 'Win+PgUp'], ['Ablakok', 'Kis méret', 'Win+PgDown'], ['Ablakok', 'Bal félre / jobb félre', 'Win+←', 'Win+→'], ['Ablakok', 'Asztal megjelenítése', 'Win+D'],
    ['Képernyőkép', 'Képernyőkép', 'Print'], ['Képernyőkép', 'Terület kijelölése', 'Win+Shift+S'], ['Képernyőkép', 'Képernyő felvétele', 'Win+Shift+R'],
    ['Játék', 'MangoHud ki/be', 'Shift_R+F12'], ['Játék', 'Steam overlay', 'Shift+Tab'], ['Játék', 'Steam képernyőkép', 'F12'],
    ['Hang és kép', 'Némítás', 'Win+M'], ['Hang és kép', 'Kijelzők váltása', 'Win+P']
  ];
  const renderKeys = (root) => {
    [...new Set(binds.map((b) => b[0]))].forEach((c) => {
      const p = panel(c, null, 'i-keyboard');
      binds.filter((b) => b[0] === c).forEach((b) => {
        const r = el('div', 'row');
        r.append(el('span', 'row__k', b[1]));
        const ctl = el('div', 'row__ctl');
        ctl.append(el('b', 'keycap', b[2]));
        if (b[3]) ctl.append(el('b', 'keycap', b[3]));
        r.append(ctl);
        p.rows.append(r);
      });
      root.append(p);
    });
    $('pageActions').append(button('Módosítás', { icon: 'i-sliders', onClick: () => call('launch', 'kcm_keys.desktop') }));
  };

  const renderers = { home: renderHome, game: renderGame, modes: renderModes, apps: renderApps, desktop: renderDesktop, drivers: renderDrivers, update: renderUpdate, keys: renderKeys };
  const render = (id) => {
    const root = $(`page-${id}`);
    const sc = $('scroll').scrollTop;
    root.replaceChildren();
    $('pageActions').replaceChildren();
    renderers[id](root);
    $('scroll').scrollTop = sc;
  };

  // ---------- adatok ----------
  const setUpdates = (n) => {
    state.updates = typeof n === 'number' && n >= 0 ? n : null;
    renderNav();
    if (state.page === 'update' || state.page === 'home') render(state.page);
  };
  const refresh = async () => {
    const [sys, inst, settings, gpu, taskbar, dev, island] = await Promise.all([call('sysinfo'), call('installed'), call('settings'), call('gpu'), call('taskbar'), call('devTools'), call('island')]);
    state.dev = dev || {};
    state.island = !!island;
    state.sys = sys || {};
    state.installed = new Set(inst || []);
    state.settings = settings || {};
    state.gpu = gpu || { gpus: [] };
    state.taskbar = taskbar || 'win11';
    const name = state.sys.fullname || state.sys.user || '–';
    $('meName').textContent = name;
    $('meAv').textContent = (name.trim()[0] || 'C').toUpperCase();
    $('meHost').textContent = `Helyi fiók · ${val(state.sys.host)}`;
    render(state.page);
    if (CX.bridge) call('updates'); else setUpdates(12);
  };

  // ---------- események ----------
  $('confirmNo').addEventListener('click', closeConfirm);
  $('confirmYes').addEventListener('click', () => { const cb = state.confirmCb; closeConfirm(); if (cb) cb(); });
  $('taskClose').addEventListener('click', () => { if (!state.task) $('task').hidden = true; });
  $('taskCopy').addEventListener('click', () => copyText($('taskLog').textContent));
  $('globalSearch').addEventListener('input', (e) => {
    state.appQuery = e.target.value.trim();
    if (state.page !== 'apps') showPage('apps'); else render('apps');
  });

  const moveFocus = (step) => {
    const items = Array.from(document.querySelectorAll('.page.is-active [data-nav]'));
    if (!items.length) return;
    const idx = items.indexOf(document.activeElement);
    const next = idx === -1 ? (step > 0 ? 0 : items.length - 1) : (idx + step + items.length) % items.length;
    items[next].focus({ preventScroll: true });
    items[next].scrollIntoView({ block: 'nearest' });
  };
  document.addEventListener('keydown', (e) => {
    const typing = e.target && e.target.tagName === 'INPUT';
    if (e.key === 'Escape') {
      if (!$('confirm').hidden) closeConfirm();
      else if (!$('task').hidden) { if (!state.task) $('task').hidden = true; }
      else if (typing) { e.target.value = ''; e.target.dispatchEvent(new Event('input')); e.target.blur(); }
      return;
    }
    if (!$('confirm').hidden || !$('task').hidden || typing) return;
    if (e.ctrlKey && (e.key === 'PageDown' || e.key === 'PageUp')) {
      const i = pages.findIndex((p) => p.id === state.page);
      showPage(pages[(i + (e.key === 'PageDown' ? 1 : -1) + pages.length) % pages.length].id, true);
      e.preventDefault();
      return;
    }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); moveFocus(e.key === 'ArrowDown' ? 1 : -1); return; }
    const r = document.activeElement;
    if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && r && r._step) { e.preventDefault(); r._step(e.key === 'ArrowRight' ? 1 : -1); return; }
    if ((e.key === 'Enter' || e.key === ' ') && r && r._act && r.classList.contains('row')) { e.preventDefault(); r._act(); }
  });

  // ---------- indulás ----------
  CX.ready.then(async (connected) => {
    if (connected) {
      CX.bridge.taskOutput.connect((t) => appendLog(t));
      CX.bridge.taskDone.connect((c) => taskDone(c));
      CX.bridge.updatesReady.connect((n) => setUpdates(n));
    }
    state.catalog = (connected ? await call('catalog') : null)
      || (await fetch('catalog.json').then((r) => r.json()).catch(() => ({ categories: [] })));
    const start = new URLSearchParams(location.search).get('page');
    showPage(start && pages.some((p) => p.id === start) ? start : 'home');
    await refresh();
  });
})();
