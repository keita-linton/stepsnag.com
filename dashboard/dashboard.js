// Owner dashboard for stepsnag.com. Everything shown is written as text, never as markup.
(function () {
  if (window.top !== window.self) { document.documentElement.textContent = ''; return; }     // never usable inside another page
  var local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  var DAYS = 7;                                                                              // the saved code is forgotten after a week
  function remember(k) { try { if (!k) return localStorage.removeItem('ss_dash'); var old = JSON.parse(localStorage.getItem('ss_dash') || 'null');
    localStorage.setItem('ss_dash', JSON.stringify({ k: k, until: old && old.k === k ? old.until : Date.now() + DAYS * 864e5 })); } catch (e) {} }
  function recall() { try { var o = JSON.parse(localStorage.getItem('ss_dash') || 'null'); if (o && o.k && o.until > Date.now()) return o.k; localStorage.removeItem('ss_dash'); } catch (e) { try { localStorage.removeItem('ss_dash'); } catch (x) {} } return ''; }
  var API = (local && new URLSearchParams(location.search).get('api')) || 'https://stepsnag.fly.dev/w/stats';
  var $ = function (id) { return document.getElementById(id); };
  var stale = false, range = '7d', key = '', timer = 0, seenLive = null, sound = false;
  key = recall();
  try { range = localStorage.getItem('ss_range') || '7d'; } catch (e) {}
  function el(tag, text, cls) { var n = document.createElement(tag); if (text != null) n.textContent = text; if (cls) n.className = cls; return n; }
  function fill(id, nodes, empty) { var box = $(id); box.textContent = ''; if (!nodes.length) box.appendChild(el('li', empty || 'Nothing yet.', 'empty')); nodes.forEach(function (n) { box.appendChild(n); }); }
  function bars(id, rows, name) {
    var max = rows.reduce(function (m, r) { return Math.max(m, r.count); }, 0) || 1;
    fill(id, rows.map(function (r) { var li = el('li'), i = el('i'); i.style.width = (100 * r.count / max) + '%'; li.append(i, el('span', name ? name(r.name) : r.name), el('b', String(r.count))); return li; }));
  }
  function place(z) { return z ? z.split('/').slice(-1)[0].replace(/_/g, ' ') + ' (' + z.split('/')[0] + ')' : 'Unknown'; }
  function time(s) { return s < 60 ? s + 's' : Math.floor(s / 60) + 'm ' + (s % 60) + 's'; }
  var PAGE = { '/': 'Home', '/support/': 'Support', '/privacy/': 'Privacy', '/terms': 'Terms' };
  var ACT = { button: 'Pressed a button', email: 'Emailed you', menu: 'Used the menu', outbound: 'Left to another site', search: 'Searched', saw_how: 'Saw How it works', saw_devices: 'Saw the devices', saw_pricing: 'Saw the plans', used_slider: 'Moved the device slider' };
  function page(p) { return PAGE[p] || p; }
  function chime() {
    try { var a = new (window.AudioContext || window.webkitAudioContext)(), o = a.createOscillator(), g = a.createGain(); o.connect(g); g.connect(a.destination);
      o.frequency.value = 880; g.gain.setValueAtTime(0.12, a.currentTime); g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + 0.5); o.start(); o.stop(a.currentTime + 0.5); } catch (e) {}
  }
  function draw(d) {
    var t = d.totals, k = $('kpis'); k.textContent = '';
    [[t.visitors, 'People'], [t.views, 'Page views'], [d.live.length, 'On the site now'], [t.engaged, 'Engaged people'], [time(t.avg_seconds), 'Average time'], [t.left_quickly + '%', 'Left within 10s'], [t.bot_views, 'Bot views (not counted)']]
      .forEach(function (x) { var c = el('div', null, 'card kpi'); c.append(el('b', String(x[0])), el('span', x[1])); k.appendChild(c); });
    $('livecount').textContent = d.live.length;
    fill('live', d.live.map(function (v) { return el('li', page(v.page) + ' · ' + place(v.place) + ' · ' + v.device); }), 'Nobody on the site this moment.');
    var c = $('chart'); c.textContent = '';
    var max = d.series.reduce(function (m, s) { return Math.max(m, s.views, s.visitors); }, 0) || 1;
    d.series.forEach(function (s) { var col = el('div', null, 'col'), v = el('i', null, 'v'), p = el('i', null, 'p'); col.title = s.t + ': ' + s.visitors + ' people, ' + s.views + ' views'; v.style.height = (100 * s.views / max) + '%'; p.style.height = (100 * s.visitors / max) + '%'; col.append(v, p); c.appendChild(col); });
    var old = c.nextElementSibling; if (old && old.className === 'axis') old.remove();
    if (d.series.length) { var ax = el('div', null, 'axis'); ax.append(el('span', d.series[0].t), el('span', 'peak ' + max), el('span', d.series[d.series.length - 1].t)); c.after(ax); }
    bars('journey', d.journey);
    bars('sources', d.sources); bars('pages', d.pages, page); bars('searches', d.searches); bars('buttons', d.buttons); bars('places', d.places, place);
    bars('languages', d.languages); bars('devices', d.devices); bars('systems', d.systems); bars('browsers', d.browsers); bars('campaigns', d.campaigns); bars('referrers', d.referrers);
    bars('actions', d.actions, function (n) { return ACT[n] || n; });
    var body = $('recent'); body.textContent = '';
    d.recent.forEach(function (r) { var tr = el('tr'); [new Date(r.ts * 1000).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }), r.source, page(r.page), place(r.place), r.device + ', ' + r.browser, r.pages, time(r.seconds)].forEach(function (x) { tr.appendChild(el('td', String(x))); }); body.appendChild(tr); });
    if (sound && seenLive !== null && d.live.length > seenLive) chime();
    seenLive = d.live.length;
    $('stamp').textContent = 'Updated ' + new Date().toLocaleTimeString() + ' · refreshes every 15 seconds';
  }
  function gate(msg) { clearInterval(timer); $('app').hidden = true; $('out').hidden = true; $('gate').hidden = false; $('err').textContent = msg || ''; }
  function load() {
    return fetch(API + '?range=' + range, { headers: { 'X-Dash-Key': key }, cache: 'no-store' }).then(function (r) {
      return r.json().then(function (j) {
        if (r.status === 401 || r.status === 429 || r.status === 503) { key = ''; remember(''); gate(j.error); return; }
        $('gate').hidden = true; $('app').hidden = false; $('out').hidden = false; if (!recall() && stale) { key = ''; gate('Enter your code again.'); return; } remember(key); stale = true; draw(j);
      });
    }).catch(function () { $('stamp').textContent = 'Couldn’t reach the server. Trying again…'; if ($('app').hidden) gate('Couldn’t reach the server.'); });
  }
  function start() { clearInterval(timer); document.querySelectorAll('[data-r]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.r === range); }); load(); timer = setInterval(function () { if (document.visibilityState === 'visible') load(); }, 15000); }
  $('gate').addEventListener('submit', function (e) { e.preventDefault(); key = $('key').value.trim(); $('key').value = ''; if (key) start(); });
  $('out').addEventListener('click', function () { key = ''; stale = false; remember(''); gate(); });
  $('sound').addEventListener('click', function () { sound = !sound; this.setAttribute('aria-pressed', sound); this.textContent = sound ? 'Sound on' : 'Sound off'; if (sound) chime(); });
  document.querySelectorAll('[data-r]').forEach(function (b) { b.addEventListener('click', function () { range = b.dataset.r; try { localStorage.setItem('ss_range', range); } catch (e) {} seenLive = null; start(); }); });
  if (key) start(); else gate();
})();
