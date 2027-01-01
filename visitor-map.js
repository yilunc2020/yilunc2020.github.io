(() => {
  'use strict';

  const origin = 'https://yilunc2020.github.io';
  const repo = 'yilunc2020/yilunc2020.github.io';
  const button = document.getElementById('visitors');
  const dialog = document.getElementById('visitor-map');
  const summary = document.getElementById('visitors-summary');
  const ranking = dialog.querySelector('.visitors-ranking');
  const list = ranking.querySelector('ol');
  const note = dialog.querySelector('.visitors-note');
  const svg = dialog.querySelector('svg[role="img"]');
  const tip = dialog.querySelector('.visitors-tip');
  const mapError = dialog.querySelector('.visitors-map-error');
  const names = typeof Intl.DisplayNames === 'function'
    ? new Intl.DisplayNames('en', {type: 'region'}) : null;

  const format = value => value.toLocaleString('en-US');
  const views = n => format(n) + (n === 1 ? ' view' : ' views');
  function percentage(count, total) {
    const pct = 100 * count / total;
    if (pct < .1) return '<0.1%';
    if (count < total && pct > 99.9) return '>99.9%';
    return Number(pct.toFixed(1)) + '%';
  }

  // Only one impression per visible page load, regardless of internal navigation.
  // Send the canonical URL only. Never include the incoming query or fragment.
  if (location.origin === origin && ['/', '/index.html'].includes(location.pathname)) {
    function record() {
      if (document.visibilityState !== 'visible') return;
      document.removeEventListener('visibilitychange', record);
      fetch('https://librecounter.org/count?url=' + encodeURIComponent(origin + '/'), {
        mode: 'no-cors', credentials: 'omit', cache: 'no-store',
        referrerPolicy: 'no-referrer', keepalive: true
      }).catch(() => {}); // Do not retry a write that may already have succeeded.
    }
    document.addEventListener('visibilitychange', record);
    record();
  }

  async function readJSON(url, headers) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);
    try {
      const res = await fetch(url, {
        headers, signal: controller.signal, credentials: 'omit', referrerPolicy: 'no-referrer'
      });
      if (!res.ok) throw Error('Unavailable');
      return await res.json();
    } finally {
      clearTimeout(timer);
    }
  }

  async function totals() {
    // The data branch is independent of the GitHub Pages build.
    // Share a five-minute cache window across readers, including long-lived tabs.
    const windowId = Math.floor(Date.now() / 300000);
    const raw = 'https://raw.githubusercontent.com/' + repo + '/visitor-stats/views.json?v=' + windowId;
    const api = 'https://api.github.com/repos/' + repo + '/contents/views.json?ref=visitor-stats';
    const data = await readJSON(raw).catch(() => readJSON(api, {Accept: 'application/vnd.github.raw+json'}));
    if (!Number.isSafeInteger(data.total) || data.total < 0) throw Error('Invalid total');
    const entries = Object.entries(data.byCountry)
      .filter(([code, n]) => /^[A-Z]{2}$/.test(code) && Number.isSafeInteger(n) && n > 0)
      .sort(([a, x], [b, y]) => y - x || a.localeCompare(b));
    const unknown = data.total - entries.reduce((sum, [, n]) => sum + n, 0);
    if (unknown < 0) throw Error('Invalid country counts');
    return {total: data.total, entries, unknown};
  }

  let stats, geometry, readingStats, readingMap, lastRead = 0;
  const shapes = new Map();
  const markers = new Map();
  const detail = new Map();
  const countryName = code => names?.of(code) || code;

  function shape(tag, attrs) {
    const el = document.createElementNS(svg.namespaceURI, tag);
    for (const [name, value] of Object.entries(attrs)) el.setAttribute(name, value);
    svg.append(el);
    return el;
  }

  function loadMap() {
    if (geometry || readingMap) return;
    mapError.hidden = true;
    readingMap = readJSON('assets/visitor-world.json').then(world => {
      geometry = world;
      for (const [code, [, , path]] of Object.entries(world)) {
        if (path) shapes.set(code, shape('path', {d: path}));
      }
      paintMap();
    }).catch(() => { mapError.hidden = false; })
      .finally(() => { readingMap = null; });
  }

  function paintMap() {
    if (!geometry || !stats) return;
    dismissTip();
    for (const item of markers.values()) item.remove();
    markers.clear();
    for (const path of shapes.values()) {
      path.removeAttribute('class');
      path.removeAttribute('data-country');
    }
    const {entries} = stats;
    for (const [code, n] of entries) {
      if (!Object.hasOwn(geometry, code)) continue;
      const [x, y] = geometry[code];
      const strength = Math.sqrt(n / entries[0][1]);
      const path = shapes.get(code);
      if (path) {
        path.dataset.country = code;
        path.classList.add('visited');
        path.style.setProperty('--intensity', (30 + 55 * strength) + '%');
      }
      // Country label points, including islands too small for a polygon at this scale.
      markers.set(code, shape('circle', {
        cx: x, cy: y, r: 7 + 8 * strength, class: 'pin', 'data-country': code
      }));
    }
  }

  function render() {
    const {total, entries, unknown} = stats;
    const count = entries.length;
    button.querySelector('span').textContent = views(total);
    button.setAttribute('aria-label', views(total) + ', open visitor map');
    summary.textContent = views(total) + ' · ' + count + (count === 1 ? ' country' : ' countries');
    note.textContent = total === 0 ? 'The first views will appear after the next update.'
      : unknown ? 'Location unavailable for ' + views(unknown) + '.' : '';
    detail.clear();
    list.replaceChildren();
    entries.forEach(([code, n], i) => {
      const name = countryName(code);
      const share = percentage(n, total);
      detail.set(code, name + ' · ' + views(n) + ' · ' + share);
      if (i >= 5) return;
      const row = document.createElement('li');
      row.dataset.country = code;
      for (const label of [name, format(n), share]) {
        const cell = document.createElement('span');
        cell.textContent = label;
        row.append(cell);
      }
      const bar = document.createElement('i');
      bar.setAttribute('aria-hidden', 'true');
      bar.style.setProperty('--share', (100 * n / total) + '%');
      row.firstChild.append(bar);
      row.setAttribute('aria-label', detail.get(code));
      list.append(row);
    });
    ranking.hidden = !count;
    paintMap();
  }

  function refresh() {
    if (readingStats || (stats && Date.now() - lastRead < 60000)) return;
    readingStats = totals().then(data => {
      if (stats && data.total < stats.total) return;
      stats = data;
      lastRead = Date.now();
      render();
    }).catch(() => {
      if (!stats) summary.textContent = 'Page views are temporarily unavailable.';
    }).finally(() => { readingStats = null; });
  }

  let current;
  function dismissTip() {
    shapes.get(current)?.classList.remove('highlight');
    markers.get(current)?.classList.remove('highlight');
    current = undefined;
    tip.hidden = true;
  }

  function highlight(event) {
    const code = event.target.closest('[data-country]')?.dataset.country;
    if (code === current) return;
    dismissTip();
    const pin = markers.get(code);
    if (!pin) return;
    current = code;
    shapes.get(code)?.classList.add('highlight');
    pin.classList.add('highlight');
    const box = svg.parentElement.getBoundingClientRect();
    const point = pin.getBoundingClientRect();
    tip.textContent = detail.get(code);
    tip.hidden = false;
    const x = point.left - box.left + (point.width - tip.offsetWidth) / 2;
    const y = point.top - box.top - tip.offsetHeight - 6;
    tip.style.left = Math.max(4, Math.min(x, box.width - tip.offsetWidth - 4)) + 'px';
    tip.style.top = (y < 0 ? point.bottom - box.top + 6 : y) + 'px';
  }
  for (const region of [svg, list]) {
    region.addEventListener('pointerover', highlight);
    region.addEventListener('click', highlight);
    region.addEventListener('pointerleave', event => {
      if (event.pointerType !== 'touch') dismissTip();
    });
  }
  window.addEventListener('resize', dismissTip);

  function open() {
    if (!dialog.showModal) {
      location.assign(dialog.querySelector('.visitors-source a').href);
      return;
    }
    if (!dialog.open) dialog.showModal();
    loadMap();
    refresh();
  }
  button.hidden = false;
  button.addEventListener('click', open);
  dialog.querySelector('.visitors-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => {
    dismissTip();
    if (location.hash === '#visitors') {
      history.replaceState(history.state, '', location.pathname + location.search);
      button.focus({preventScroll: true});
    }
  });

  // A shareable deep link to the same footer control.
  function openFromURL() {
    if (location.hash !== '#visitors') return;
    button.scrollIntoView({block: 'end', behavior: 'instant'});
    open();
  }
  // Update the display when a reader returns without recording another view.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && Date.now() - lastRead >= 300000) refresh();
  });
  window.addEventListener('hashchange', openFromURL);
  openFromURL();
  refresh();
})();
