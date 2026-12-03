// StepSnag's own visit counter. No cookies, nothing stored on your device, no advertising or third-party services.
(function () {
  if (navigator.doNotTrack === '1' || navigator.globalPrivacyControl || navigator.webdriver) return;
  if (!/(^|\.)stepsnag\.com$/.test(location.hostname) && !window.SS_STATS) return;
  var URL_ = window.SS_STATS || 'https://stepsnag.fly.dev/w/hit';
  var q = new URLSearchParams(location.search), page = Math.random().toString(36).slice(2, 12), done = {};
  var zone = ''; try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
  function send(t, e, d) {
    var body = JSON.stringify({ t: t, i: page, p: location.pathname, r: document.referrer, s: q.get('utm_source') || q.get('ref') || '',
      c: q.get('utm_campaign') || '', w: innerWidth, z: zone, l: navigator.language || '', e: e || '', d: (d || '').slice(0, 60) });
    try { fetch(URL_, { method: 'POST', body: body, keepalive: true, mode: 'no-cors', credentials: 'omit' }); } catch (x) {}
  }
  function once(e, d) { if (!done[e]) { done[e] = 1; send('event', e, d); } }
  window.ssTrack = function (e, d) { send('event', e, d); };
  send('view');
  setInterval(function () { if (document.visibilityState === 'visible') send('beat'); }, 15000);
  addEventListener('pagehide', function () { send('beat'); });
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a');
    if (!a) return;
    var label = (a.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 40);
    if (a.classList.contains('btn')) send('event', 'button', label);
    else if (/^mailto:/.test(a.href)) send('event', 'email', '');
    else if (a.closest('header nav')) send('event', 'menu', label);
    else if (a.host && a.host !== location.host) send('event', 'outbound', a.host);
  }, true);
  if ('IntersectionObserver' in window) {
    var see = new IntersectionObserver(function (es) { es.forEach(function (x) { if (x.isIntersecting) once('saw_' + x.target.id); }); }, { threshold: 0.2 });
    ['how', 'devices', 'pricing'].forEach(function (id) { var el = document.getElementById(id); if (el) see.observe(el); });
  }
  var car = document.querySelector('.carousel');
  if (car) ['pointerdown', 'touchstart'].forEach(function (n) { car.addEventListener(n, function () { once('used_slider'); }, { passive: true }); });
})();
