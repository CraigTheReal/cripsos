/* CripsOS felület – közös segédek (Center és telepítő) */
window.CX = (() => {
  const SVG = 'http://www.w3.org/2000/svg';
  let bridge = null;
  let mock = {};

  // kapcsolat a Python háttérrel (QWebChannel); böngészőben minta adatokkal fut
  const ready = new Promise((resolve) => {
    if (window.qt && window.qt.webChannelTransport && window.QWebChannel) {
      new QWebChannel(qt.webChannelTransport, (ch) => { bridge = ch.objects.bridge; resolve(true); });
    } else {
      resolve(false);
    }
  });

  const call = async (name, ...args) => {
    await ready;
    if (!bridge) {
      const m = mock[name];
      const v = typeof m === 'function' ? m(...args) : m;
      return v === undefined ? { ok: true } : JSON.parse(JSON.stringify(v));
    }
    return new Promise((res) => bridge[name](...args, (r) => {
      try { res(r ? JSON.parse(r) : null); } catch (e) { res(null); }
    }));
  };

  const el = (tag, cls, txt) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (txt !== undefined && txt !== null) node.textContent = txt;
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
    const box = document.getElementById('msgs');
    if (!box) return;
    const msg = el('div', `msg${type === 'error' ? ' msg--error' : ''}`);
    msg.append(el('i', 'msg__dot'), el('span', '', message));
    box.append(msg);
    setTimeout(() => msg.classList.add('msg--out'), 2600);
    setTimeout(() => msg.remove(), 3000);
  };

  const button = (label, opts = {}) => {
    const b = el('button', 'pbtn' + (opts.accent ? ' pbtn--accent' : '') + (opts.danger ? ' pbtn--danger-solid' : '') + (opts.small ? ' pbtn--sm' : ''));
    b.type = 'button';
    if (opts.icon) b.append(icon(opts.icon));
    b.append(document.createTextNode(label));
    if (opts.disabled) b.disabled = true;
    if (opts.onClick) b.addEventListener('click', (e) => { e.stopPropagation(); if (!b.disabled) opts.onClick(); });
    return b;
  };

  return {
    ready, call, el, icon, val, toast, button,
    get bridge() { return bridge; },
    setMock(m) { mock = m; }
  };
})();
