// Devices carousel: glides by itself; the slider appears only when a visitor scrolls, swipes, drags or uses the arrow keys.
(function () {
  var box = document.querySelector('.carousel');
  if (!box) return;
  var wrap = document.createElement('div');
  wrap.className = 'scrubber';
  wrap.innerHTML = '<input type="range" min="0" max="1000" value="0" step="1" aria-label="Scroll through the devices">';
  box.after(wrap);
  var bar = wrap.firstChild;
  box.classList.add('live');

  var still = matchMedia('(prefers-reduced-motion: reduce)');
  var phase = 0, last = 0, hovering = false, holding = false, onScreen = true, idle = 0, byUs = -1;

  function room() { return Math.max(0, box.scrollWidth - box.clientWidth); }
  function ratio() { return room() ? box.scrollLeft / room() : 0; }
  function sync() {                                     // glide on from the current spot, keeping its direction
    var p = Math.acos(1 - 2 * Math.min(1, Math.max(0, ratio()))) / Math.PI;
    phase = phase > 1 ? 2 - p : p;
  }
  function measure() {                                  // thumb size = how much of the row is on screen, on every screen size
    var w = bar.clientWidth, total = box.scrollWidth, seen = box.clientWidth;
    if (!w || !total) return;
    bar.style.setProperty('--thumb', Math.round(Math.max(44, Math.min(w, w * seen / total))) + 'px');
    paint();
  }
  function paint() {
    var r = ratio(), w = bar.clientWidth, t = parseFloat(bar.style.getPropertyValue('--thumb')) || 44;
    bar.value = Math.round(r * 1000);                   // 0 = first device at the left edge, 1000 = last device at the right edge
    bar.style.setProperty('--at', Math.round(t / 2 + r * (w - t)) + 'px');
  }
  function manual() {                                   // the visitor is steering: show the slider, rest the glide
    wrap.classList.add('on');
    clearTimeout(idle);
    idle = setTimeout(rest, 3500);
  }
  function rest() {
    if (holding || document.activeElement === bar) { idle = setTimeout(rest, 1500); return; }
    wrap.classList.remove('on');
    // carry on gliding from wherever the visitor left it
    sync();
    idle = 0;
  }
  function frame(now) {
    var dt = last ? Math.min(100, now - last) : 0;
    last = now;
    if (!idle && !hovering && !holding && onScreen && !still.matches && room()) {
      phase = (phase + dt / (room() / 0.06)) % 2;       // out and back, easing at both ends, same pace however many devices
      byUs = (1 - Math.cos(Math.PI * phase)) / 2 * room();
      box.scrollLeft = byUs;
    }
    requestAnimationFrame(frame);
  }

  box.addEventListener('scroll', function () {
    paint();
    if (idle || Math.abs(box.scrollLeft - byUs) > 3) manual();
  }, { passive: true });
  box.addEventListener('wheel', function (e) {
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.shiftKey) manual();   // sideways only: scrolling down the page does nothing
  }, { passive: true });
  var x0 = 0, y0 = 0, s0 = 0;
  box.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; holding = true; }, { passive: true });
  box.addEventListener('touchmove', function (e) {
    if (Math.abs(e.touches[0].clientX - x0) > Math.abs(e.touches[0].clientY - y0)) manual();
  }, { passive: true });
  ['touchend', 'touchcancel'].forEach(function (n) { box.addEventListener(n, function () { holding = false; if (!idle) sync(); }, { passive: true }); });
  box.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') hovering = true; });
  box.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') { hovering = false; if (!idle) sync(); } });
  box.addEventListener('pointerdown', function (e) {
    if (e.pointerType !== 'mouse' || e.button) return;
    e.preventDefault(); holding = true; x0 = e.clientX; s0 = box.scrollLeft;
    box.setPointerCapture(e.pointerId); box.classList.add('dragging');
  });
  box.addEventListener('pointermove', function (e) {
    if (!holding || e.pointerType !== 'mouse') return;
    if (Math.abs(e.clientX - x0) > 4) { manual(); box.scrollLeft = s0 - (e.clientX - x0); }
  });
  ['pointerup', 'pointercancel'].forEach(function (n) { box.addEventListener(n, function (e) { if (e.pointerType === 'mouse') { holding = false; box.classList.remove('dragging'); } }); });
  box.addEventListener('keydown', function (e) {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault(); manual(); box.scrollLeft += e.key === 'ArrowRight' ? 140 : -140;
  });
  bar.addEventListener('input', function () { manual(); box.scrollLeft = bar.value / 1000 * room(); });
  if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { onScreen = es[0].isIntersecting; }).observe(box);
  measure();
  if ('ResizeObserver' in window) { var ro = new ResizeObserver(measure); ro.observe(box); ro.observe(box.querySelector('.track')); }
  addEventListener('resize', measure);
  addEventListener('orientationchange', function () { setTimeout(measure, 300); });
  addEventListener('load', measure);
  requestAnimationFrame(frame);
})();
