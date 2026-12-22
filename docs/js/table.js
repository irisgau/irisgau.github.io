// The drawing table on the homepage: drag the pictures, keep the ball up.
(function () {
  var table = document.getElementById('table');
  var ball = document.getElementById('ball');
  var score = document.getElementById('score');
  var more = document.getElementById('table-more');
  var pieces = Array.prototype.slice.call(table.querySelectorAll('.table-piece'));
  var extras = pieces.filter(function (el) { return el.hidden; });
  var spots = new Map(); // how far each piece has been moved, in px
  var top = 10;
  var drag = null;

  // ---- Pictures ----

  function fit(el) {
    var img = el.firstElementChild;
    if (!img.naturalWidth) return;
    var w = table.clientWidth;
    var scale = Math.max(0.6, w / 1080);
    var limit = img.naturalWidth > img.naturalHeight ? 324 : 220;
    var width = Math.min(img.naturalWidth / 2, limit) * scale;
    el.style.width = width + 'px';
    el.style.left = Math.max(0, Math.min(w * el.dataset.left / 100, w - width - 6)) + 'px';
    el.classList.add('ready');
    var at = spots.get(el);
    if (at) move(el, at.x, at.y);
  }

  // Keep the middle of every piece on the table.
  function move(el, x, y) {
    var midX = el.offsetLeft + el.offsetWidth / 2;
    var midY = el.offsetTop + el.offsetHeight / 2;
    x = Math.max(-midX, Math.min(table.clientWidth - midX, x));
    y = Math.max(-midY, Math.min(table.clientHeight - midY, y));
    spots.set(el, { x: x, y: y });
    el.style.translate = x + 'px ' + y + 'px';
  }

  pieces.forEach(function (el) {
    var img = el.firstElementChild;
    img.addEventListener('load', function () { fit(el); });
    if (img.complete) fit(el);

    el.addEventListener('pointerdown', function (e) {
      if (e.button) return;
      var at = spots.get(el) || { x: 0, y: 0 };
      drag = { el: el, dx: at.x - e.clientX, dy: at.y - e.clientY };
      el.setPointerCapture(e.pointerId);
      el.style.zIndex = ++top;
    });
    el.addEventListener('pointermove', function (e) {
      if (drag && drag.el === el) move(el, drag.dx + e.clientX, drag.dy + e.clientY);
    });
    el.addEventListener('pointerup', function () { drag = null; });
    el.addEventListener('pointercancel', function () { drag = null; });
    el.addEventListener('keydown', function (e) {
      var step = { ArrowLeft: [-24, 0], ArrowRight: [24, 0], ArrowUp: [0, -24], ArrowDown: [0, 24] }[e.key];
      if (!step) return;
      e.preventDefault();
      var at = spots.get(el) || { x: 0, y: 0 };
      el.style.zIndex = ++top;
      move(el, at.x + step[0], at.y + step[1]);
    });
  });

  function showMore() { more.hidden = !extras.some(function (el) { return el.hidden; }); }

  document.getElementById('table-add').addEventListener('click', function () {
    var next = extras.find(function (el) { return el.hidden; });
    if (next) {
      next.hidden = false;
      next.style.zIndex = ++top;
      fit(next);
    }
    showMore();
  });
  document.getElementById('table-reset').addEventListener('click', function () {
    spots.clear();
    pieces.forEach(function (el) { el.style.translate = ''; el.style.zIndex = ''; });
    extras.forEach(function (el) { el.hidden = true; });
    showMore();
  });
  showMore();

  // ---- Ball ----

  var x = 0, y = 0, vx = 0, vy = 0, spin = 0, last = 0, frame = 0;
  var count = 0, best = 0;

  function hit(offset) {
    vy = -760;
    vx = vx * 0.3 - offset * 620;
    count += 1;
    best = Math.max(best, count);
    score.textContent = count;
    if (!frame) { last = performance.now(); frame = requestAnimationFrame(tick); }
  }

  function tick(now) {
    var dt = Math.min(0.032, Math.max(0, now - last) / 1000);
    var minX = -ball.offsetLeft;
    var maxX = table.clientWidth - ball.offsetWidth - ball.offsetLeft;
    var minY = ball.offsetHeight - table.clientHeight;
    var resting = false;
    last = now;
    vy += 1500 * dt;
    x += vx * dt;
    y += vy * dt;
    spin += vx * dt * 0.9;
    if (x < minX) { x = minX; vx = Math.abs(vx) * 0.85; }
    if (x > maxX) { x = maxX; vx = -Math.abs(vx) * 0.85; }
    if (y < minY) { y = minY; vy = Math.abs(vy) * 0.4; }
    if (y >= 0 && vy > 0) {
      y = 0;
      if (count) { score.textContent = 'Dropped it. Best so far: ' + best + '.'; count = 0; }
      vy *= -0.62;
      vx *= 0.8;
      if (vy > -60) { vy = 0; resting = Math.abs(vx) < 14; }
    }
    ball.style.transform = 'translate(' + x + 'px, ' + y + 'px) rotate(' + spin + 'deg)';
    frame = resting ? 0 : requestAnimationFrame(tick);
  }

  ball.addEventListener('pointerdown', function (e) {
    if (e.button) return;
    var box = ball.getBoundingClientRect();
    hit((e.clientX - box.left) / box.width - 0.5);
  });
  // Enter or Space. Mouse and touch are already handled above.
  ball.addEventListener('click', function (e) { if (e.detail === 0) hit(Math.random() - 0.5); });

  window.addEventListener('resize', function () {
    pieces.forEach(fit);
    x = Math.max(-ball.offsetLeft, Math.min(x, table.clientWidth - ball.offsetWidth - ball.offsetLeft));
    ball.style.transform = 'translate(' + x + 'px, ' + y + 'px) rotate(' + spin + 'deg)';
  });
})();
