/* CripsOS grafikus telepítő – Windows telepítőhöz hasonló lépések, CripsOS stílusban.
   A tényleges munkát a /usr/local/bin/cripsos-install --auto végzi. */
(() => {
  const { call, el, icon, toast, button } = CX;
  const $ = (id) => document.getElementById(id);

  CX.setMock({
    env: { bootmode: 'uefi', online: true, live: true },
    disks: [
      { name: '/dev/nvme0n1', size: '953,9 GB', model: 'Samsung SSD 980 PRO 1TB', tran: 'nvme', parts: 3 },
      { name: '/dev/sda', size: '2 TB', model: 'WDC WD20EZBX', tran: 'sata', parts: 1 }
    ],
    checkOnline: { online: true }
  });

  const steps = [
    { id: 'welcome', title: 'Üdv a CripsOS-ben!', desc: 'Néhány lépésben telepítjük a rendszert a gépedre. Az egész kb. 15–30 perc, a letöltési sebességtől függően.' },
    { id: 'network', title: 'Internetkapcsolat', desc: 'A telepítő a legfrissebb csomagokat tölti le, ezért internet kell (kb. 4–6 GB).' },
    { id: 'disk', title: 'Hova telepítsük?', desc: 'Válaszd ki a lemezt. A kiválasztott lemezen minden adat törlődik.' },
    { id: 'account', title: 'Ki fogja használni ezt a gépet?', desc: 'Ezzel a névvel és jelszóval lépsz be. A jelszót a rendszer telepítéskor és frissítéskor is kéri.' },
    { id: 'summary', title: 'Minden készen áll', desc: 'Nézd át a beállításokat. A Telepítés gombbal a lemez törlődik, és elindul a telepítés.' },
    { id: 'install', title: 'Telepítés folyamatban', desc: 'Ez eltarthat egy ideig. Közben ne kapcsold ki a gépet, és ne húzd ki a pendrive-ot.' },
    { id: 'done', title: 'Kész!', desc: 'A CripsOS felkerült a gépedre.' }
  ];
  const st = {
    i: 0, env: {}, disks: [], disk: null, wipeOk: false,
    fullname: '', username: '', userTouched: false, pw1: '', pw2: '', hostname: 'cripsos',
    online: null, pct: 0, phase: '', log: '', code: null, showLog: false
  };

  const slug = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9_-]/g, '');
  const validUser = (u) => /^[a-z_][a-z0-9_-]{0,31}$/.test(u) && !['root', 'bin', 'daemon', 'nobody', 'cripsos'].includes(u);
  const validHost = (h) => /^[a-z0-9][a-z0-9-]{0,62}$/.test(h);

  const field = (label, input, hint, err) => {
    const f = el('label', 'field');
    f.append(el('span', 'field__k', label), input);
    if (err) f.append(el('span', 'field__err', err));
    else if (hint) f.append(el('span', 'field__hint', hint));
    return f;
  };
  const textInput = (value, opts = {}) => {
    const wrap = el('div', 'search');
    if (opts.icon) wrap.append(icon(opts.icon));
    const inp = el('input');
    inp.type = opts.type || 'text';
    inp.value = value;
    inp.placeholder = opts.placeholder || '';
    inp.autocomplete = 'off';
    inp.spellcheck = false;
    inp.addEventListener('input', () => opts.onInput(inp.value));
    wrap.append(inp);
    wrap.input = inp;
    return wrap;
  };
  const row = (ic, label, value) => {
    const r = el('div', 'row');
    const i = el('div', 'row__ic');
    i.append(icon(ic));
    r.append(i, el('span', 'row__k', label), el('b', 'row__v', value));
    return r;
  };

  // ---------- lépések ----------
  const canNext = () => {
    const s = steps[st.i].id;
    if (s === 'network') return st.online === true;
    if (s === 'disk') return !!st.disk && st.wipeOk;
    if (s === 'account') return st.fullname.trim() && validUser(st.username) && st.pw1.length >= 1 && st.pw1 === st.pw2 && validHost(st.hostname);
    return true;
  };

  const views = {
    welcome(body) {
      const p = el('div', 'panel');
      p.append(el('div', 'subtitle', 'Mi kerül a gépre?'));
      const rows = el('div', 'rows');
      [
        ['i-desktop', 'Asztal', 'Windows-szerű KDE Plasma'],
        ['i-download', 'Játék', 'Steam, Proton, Lutris, Heroic'],
        ['i-disk', 'Programok', 'Firefox, LibreOffice, VLC, emulátorok'],
        ['i-reset', 'Biztonság', 'automatikus pillanatképek frissítés előtt']
      ].forEach(([i, k, v]) => rows.append(row(i, k, v)));
      p.append(rows);
      body.append(p);
      const n = el('div', 'panel');
      n.append(el('div', 'subtitle', 'Nyelv és billentyűzet'));
      const r2 = el('div', 'rows');
      r2.append(row('i-info', 'Nyelv', 'Magyar'), row('i-info', 'Billentyűzet', 'Magyar (QWERTZ)'), row('i-info', 'Indítási mód', (st.env.bootmode || '–').toUpperCase()));
      n.append(r2);
      body.append(n);
    },
    network(body) {
      const p = el('div', 'panel');
      const r = el('div', 'rows');
      const ok = st.online === true;
      r.append(row('i-signal', 'Állapot', st.online === null ? 'Ellenőrzés…' : (ok ? 'Csatlakozva' : 'Nincs internet')));
      p.append(r);
      body.append(p);
      if (!ok && st.online !== null) {
        body.append(el('p', 'notice', 'Csatlakozz a hálózathoz: Wi-Fi-hez kattints a tálca jobb oldalán a hálózat ikonra, vagy dugd be a hálózati kábelt. Utána kattints az Újra gombra.'));
        const br = el('div', 'btnrow');
        br.append(button('Újra', { icon: 'i-reset', onClick: checkNet }), button('Hálózati beállítások', { onClick: () => call('launch', 'kcm_networkmanagement.desktop') }));
        body.append(br);
      }
    },
    disk(body) {
      if (!st.disks.length) { body.append(el('p', 'notice notice--danger', 'Nem találtam lemezt, amire telepíteni lehetne.')); return; }
      const p = el('div', 'panel');
      p.append(el('div', 'subtitle', 'Lemezek'));
      const rows = el('div', 'rows');
      st.disks.forEach((d) => {
        const r = el('div', 'row' + (st.disk === d.name ? ' is-sel' : ''));
        r.tabIndex = 0;
        r.dataset.nav = '1';
        const i = el('div', 'row__ic');
        i.append(icon(st.disk === d.name ? 'i-check' : 'i-disk'));
        const t = el('div', 'row__txt');
        t.append(el('b', '', d.model || d.name), el('span', 'row__sub', `${d.name} · ${(d.tran || '').toUpperCase() || 'lemez'}${d.parts ? ` · ${d.parts} partíció van rajta` : ' · üres'}`));
        const c = el('div', 'row__ctl');
        c.append(el('span', 'badge' + (st.disk === d.name ? ' is-on' : ''), d.size));
        r.append(i, t, c);
        const pick = () => { st.disk = d.name; st.wipeOk = false; draw(); };
        r.addEventListener('click', pick);
        r.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
        rows.append(r);
      });
      p.append(rows);
      body.append(p);
      if (st.disk) {
        body.append(el('p', 'notice notice--danger', `A(z) ${st.disk} lemezen MINDEN adat (fájlok, más rendszerek, pl. Windows) véglegesen törlődik.`));
        const lab = el('label', 'check');
        const cb = el('input');
        cb.type = 'checkbox';
        cb.checked = st.wipeOk;
        cb.addEventListener('change', () => { st.wipeOk = cb.checked; drawFoot(); });
        lab.append(cb, document.createTextNode('Megértettem: a kiválasztott lemez teljesen törlődik.'));
        body.append(lab);
      }
    },
    account(body) {
      const p = el('div', 'panel');
      const g = el('div', 'grid2');
      const name = textInput(st.fullname, { icon: 'i-user', placeholder: 'pl. Kovács Péter', onInput: (v) => {
        st.fullname = v;
        if (!st.userTouched) { st.username = slug(v.split(' ').slice(-1)[0] || v); userInp.input.value = st.username; }
        drawFoot();
      } });
      const userInp = textInput(st.username, { placeholder: 'pl. peter', onInput: (v) => { st.username = v; st.userTouched = true; drawFoot(); } });
      g.append(field('Teljes név', name, 'A bejelentkezésnél ez látszik.'), field('Felhasználónév', userInp, 'Kisbetű, ékezet és szóköz nélkül.'));
      const pw1 = textInput(st.pw1, { type: 'password', placeholder: 'Jelszó', onInput: (v) => { st.pw1 = v; drawFoot(); } });
      const pw2 = textInput(st.pw2, { type: 'password', placeholder: 'Jelszó még egyszer', onInput: (v) => { st.pw2 = v; drawFoot(); } });
      g.append(field('Jelszó', pw1), field('Jelszó megerősítése', pw2));
      const host = textInput(st.hostname, { placeholder: 'cripsos', onInput: (v) => { st.hostname = v; drawFoot(); } });
      g.append(field('Gépnév', host, 'A gép neve a hálózaton.'));
      p.append(g);
      body.append(p);
      setTimeout(() => name.input.focus(), 30);
    },
    summary(body) {
      const p = el('div', 'panel');
      const r = el('div', 'rows');
      const d = st.disks.find((x) => x.name === st.disk) || {};
      r.append(
        row('i-disk', 'Lemez (törlődik)', `${d.model || st.disk} · ${d.size || ''}`),
        row('i-user', 'Felhasználó', `${st.fullname} (${st.username})`),
        row('i-desktop', 'Gépnév', st.hostname),
        row('i-info', 'Rendszerbetöltő', `GRUB · ${(st.env.bootmode || '').toUpperCase()}`),
        row('i-info', 'Fájlrendszer', 'btrfs + pillanatképek'),
        row('i-info', 'Nyelv / időzóna', 'Magyar · Europe/Budapest')
      );
      p.append(r);
      body.append(p);
    },
    install(body) {
      const p = el('div', 'panel');
      p.append(el('div', 'subtitle', st.phase || 'Előkészítés…'));
      const bar = el('div', 'bigbar');
      const fill = el('i');
      fill.style.width = `${st.pct}%`;
      bar.append(fill);
      p.append(bar, el('span', 'field__hint', `${st.pct}%`));
      body.append(p);
      if (st.code !== null && st.code !== 0) {
        body.append(el('p', 'notice notice--danger', 'A telepítés nem sikerült. A részletek lent láthatók; a napló a /var/log/cripsos-install.log fájlban is megvan.'));
      }
      const tog = button(st.showLog ? 'Részletek elrejtése' : 'Részletek', { small: true, onClick: () => { st.showLog = !st.showLog; draw(); } });
      body.append(tog);
      if (st.showLog || (st.code !== null && st.code !== 0)) {
        const log = el('pre', 'term__log', st.log);
        body.append(log);
        setTimeout(() => { log.scrollTop = log.scrollHeight; }, 0);
      }
    },
    done(body) {
      const ic = el('div', 'done-ic');
      ic.append(icon('i-check'));
      body.append(ic);
      body.append(el('p', 'hint', 'Az újraindítás előtt húzd ki a telepítő pendrive-ot. Az első indításkor a háttérben még települ néhány alkalmazás a Flathubról (Heroic, ProtonUp-Qt, emulátorok).'));
    }
  };

  const drawSteps = () => {
    const ul = $('steps');
    ul.replaceChildren();
    steps.slice(0, 6).forEach((s, i) => {
      const li = el('li', i < st.i ? 'is-done' : (i === st.i ? 'is-cur' : ''));
      li.append(el('i'), document.createTextNode(['Üdvözlés', 'Hálózat', 'Lemez', 'Fiók', 'Összegzés', 'Telepítés'][i]));
      ul.append(li);
    });
  };

  const drawFoot = () => {
    const f = $('foot');
    f.replaceChildren();
    const s = steps[st.i].id;
    if (s === 'install') {
      if (st.code !== null && st.code !== 0) f.append(el('div', 'spacer'), button('Bezárás', { onClick: () => call('quit') }));
      return;
    }
    if (s === 'done') {
      f.append(el('div', 'spacer'), button('Később', { onClick: () => call('quit') }), button('Újraindítás most', { accent: true, icon: 'i-reset', onClick: () => call('reboot') }));
      return;
    }
    if (st.i > 0) f.append(button('Vissza', { onClick: () => go(-1) }));
    else f.append(button('Kipróbálom előbb', { onClick: () => call('quit') }));
    f.append(el('div', 'spacer'));
    const next = s === 'summary'
      ? button('Telepítés', { danger: true, icon: 'i-download', onClick: start })
      : button('Tovább', { accent: true, disabled: !canNext(), onClick: () => go(1) });
    f.append(next);
  };

  const draw = () => {
    const s = steps[st.i];
    $('stepTitle').textContent = s.title;
    $('stepDesc').textContent = s.desc;
    drawSteps();
    const body = $('body');
    body.replaceChildren();
    views[s.id](body);
    drawFoot();
  };

  const go = (dir) => {
    st.i = Math.max(0, Math.min(steps.length - 1, st.i + dir));
    if (steps[st.i].id === 'network') checkNet();
    if (steps[st.i].id === 'disk') loadDisks();
    draw();
  };

  const checkNet = async () => {
    st.online = null;
    draw();
    const r = await call('checkOnline');
    st.online = !!(r && r.online);
    draw();
  };
  const loadDisks = async () => {
    st.disks = (await call('disks')) || [];
    if (st.disk && !st.disks.some((d) => d.name === st.disk)) st.disk = null;
    draw();
  };

  const start = () => {
    st.i = steps.findIndex((x) => x.id === 'install');
    st.pct = 0; st.phase = 'Előkészítés…'; st.log = ''; st.code = null;
    draw();
    const cfg = { disk: st.disk, fullname: st.fullname.trim(), username: st.username, password: st.pw1, hostname: st.hostname, timezone: 'Europe/Budapest' };
    st.pw1 = st.pw2 = '';
    if (!CX.bridge) {
      // előnézet
      let p = 0;
      const t = setInterval(() => { p += 7; onProgress(Math.min(p, 100), 'Csomagok telepítése'); onLog('pacstrap...\n'); if (p >= 100) { clearInterval(t); onDone(0); } }, 250);
      return;
    }
    CX.bridge.startInstall(JSON.stringify(cfg));
  };
  const onProgress = (pct, text) => { st.pct = pct; st.phase = text; if (steps[st.i].id === 'install') draw(); };
  const onLog = (t) => { st.log += t; if (st.log.length > 300000) st.log = st.log.slice(-200000); if (st.showLog && steps[st.i].id === 'install') { const l = document.querySelector('.term__log'); if (l) { l.textContent = st.log; l.scrollTop = l.scrollHeight; } } };
  const onDone = (code) => {
    st.code = code;
    if (code === 0) { st.i = steps.findIndex((x) => x.id === 'done'); toast('A telepítés sikerült'); }
    else toast('A telepítés nem sikerült', 'error');
    draw();
  };

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.tagName === 'INPUT' && canNext() && steps[st.i].id === 'account') go(1);
  });

  CX.ready.then(async (connected) => {
    if (connected) {
      CX.bridge.taskOutput.connect(onLog);
      CX.bridge.installProgress.connect(onProgress);
      CX.bridge.taskDone.connect(onDone);
    }
    st.env = (await call('env')) || {};
    draw();
  });
})();
