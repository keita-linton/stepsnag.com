// Site search: reads the site's own pages in the browser. Nothing is sent anywhere to search.
(function () {
  var nav = document.querySelector('header.top nav');
  if (!nav || !window.HTMLDialogElement) return;
  var PAGES = [['/', 'Home'], ['/support/', 'Support'], ['/privacy/', 'Privacy'], ['/terms', 'Terms']];
  var open = document.createElement('button');
  open.type = 'button'; open.className = 'find'; open.setAttribute('aria-label', 'Search this website');
  open.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M16.5 16.5L21 21" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
  nav.appendChild(open);
  var box = document.createElement('dialog');
  box.className = 'search';
  box.innerHTML = '<form method="dialog"><input type="search" placeholder="Search StepSnag: plans, iPhone Duo, privacy…" aria-label="Search" autocomplete="off" enterkeyhint="search"><button aria-label="Close">Close</button></form><p class="hint" role="status"></p><ol></ol>';
  document.body.appendChild(box);
  var input = box.querySelector('input'), list = box.querySelector('ol'), hint = box.querySelector('.hint');
  var index = null, loading = null, picked = 0, timer = 0;

  function clean(s) { return (s || '').replace(/\s+/g, ' ').trim(); }
  function read(html, url, page) {
    var doc = new DOMParser().parseFromString(html, 'text/html'), main = doc.querySelector('main') || doc.body, out = [], head = page, seen = {};
    main.querySelectorAll('h1,h2,h3,p,li,td,figcaption').forEach(function (el) {
      var text = clean(el.textContent);
      if (!text || (el.tagName === 'LI' && el.querySelector('figure'))) return;
      var isHead = /^H[123]$/.test(el.tagName);
      if (isHead) head = text;
      var anchor = el.closest('[id]');
      var hash = anchor && anchor.id !== 'main' ? '#' + anchor.id : (head !== page ? '#:~:text=' + encodeURIComponent(head.slice(0, 60)).replace(/-/g, '%2D') : '');
      var key = head + '|' + text;
      if (seen[key]) return; seen[key] = 1;
      out.push({ page: page, head: head, text: text, url: url + hash, isHead: isHead });
    });
    return out;
  }
  function load() {
    if (loading) return loading;
    loading = Promise.all(PAGES.map(function (p) {
      return fetch(p[0], { credentials: 'omit' }).then(function (r) { return r.ok ? r.text() : ''; }).then(function (t) { return read(t, p[0], p[1]); }).catch(function () { return []; });
    })).then(function (all) { index = [].concat.apply([], all); if (!index.length) loading = null; });
    return loading;
  }
  function mark(el, text, words) {
    var re = new RegExp('(' + words.map(function (w) { return w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|') + ')', 'ig');
    text.split(re).forEach(function (part, i) {
      if (!part) return;
      if (i % 2) { var m = document.createElement('mark'); m.textContent = part; el.appendChild(m); } else el.appendChild(document.createTextNode(part));
    });
  }
  function find(q) {
    var words = clean(q).toLowerCase().split(' ').filter(Boolean);
    list.textContent = ''; picked = 0;
    if (!words.length) { hint.textContent = 'Type to search every page.'; return; }
    if (!index) { hint.textContent = 'Loading…'; load().then(function () { find(input.value); }); return; }
    var hits = [], used = {};
    index.forEach(function (r) {
      var all = (r.head + ' ' + r.text + ' ' + r.page).toLowerCase(), score = 0;
      for (var i = 0; i < words.length; i++) {
        if (all.indexOf(words[i]) < 0) return;
        score += (r.head.toLowerCase().indexOf(words[i]) >= 0 ? 3 : 0) + (r.text.toLowerCase().indexOf(words[i]) >= 0 ? 2 : 0);
      }
      hits.push([score + (r.page === 'Home' ? 1 : 0) + (r.isHead ? 1 : 0), r]);
    });
    hits.sort(function (a, b) { return b[0] - a[0]; });
    hits.forEach(function (h) {
      var r = h[1];
      if (used[r.url] || list.children.length >= 12) return; used[r.url] = 1;
      var li = document.createElement('li'), a = document.createElement('a'), t = document.createElement('b'), s = document.createElement('span'), p = document.createElement('small');
      a.href = r.url; p.textContent = r.page; mark(t, r.head, words);
      var at = r.text.toLowerCase().indexOf(words[0]), from = Math.max(0, at - 50);
      mark(s, (from ? '…' : '') + r.text.slice(from, from + 140) + (r.text.length > from + 140 ? '…' : ''), words);
      a.append(p, t, s); li.appendChild(a); list.appendChild(li);
      a.addEventListener('click', function () { box.close(); });
    });
    hint.textContent = list.children.length ? '' : 'Nothing found. Try another word, or visit Support.';
    select(0);
    clearTimeout(timer);
    timer = setTimeout(function () { if (window.ssTrack) window.ssTrack('search', clean(q).slice(0, 60) + (list.children.length ? '' : ' (no result)')); }, 1500);
  }
  function select(i) {
    var items = list.querySelectorAll('a'); if (!items.length) return;
    picked = (i + items.length) % items.length;
    items.forEach(function (a, n) { a.classList.toggle('on', n === picked); });
    items[picked].scrollIntoView({ block: 'nearest' });
  }
  function show() { if (box.open) return; box.showModal(); input.focus(); input.select(); load(); find(input.value); }
  open.addEventListener('click', show);
  input.addEventListener('input', function () { find(input.value); });
  box.querySelector('form').addEventListener('submit', function (e) {
    if (document.activeElement === input) { e.preventDefault(); var a = list.querySelectorAll('a')[picked]; if (a) a.click(); }
  });
  input.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown') { e.preventDefault(); select(picked + 1); }
    if (e.key === 'ArrowUp') { e.preventDefault(); select(picked - 1); }
  });
  box.addEventListener('click', function (e) { if (e.target === box) box.close(); });
  addEventListener('keydown', function (e) {
    var typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
    if ((e.key === '/' && !typing) || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k')) { e.preventDefault(); show(); }
  });
})();
