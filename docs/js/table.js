// The homepage is a table: drag the pictures, keep the ball up.
(function () {
  var table = document.getElementById('table');
  var ball = document.getElementById('ball');
  var note = document.getElementById('ball-note');
  var more = document.getElementById('table-more');
  var pieces = Array.prototype.slice.call(table.querySelectorAll('.table-piece'));
  var extras = pieces.filter(function (el) { return el.hidden; });
  var spots = new Map(); // how far each piece has been moved, in px
  var top = 10;
  var drag = null;

  // ---- Pictures ----

  // Each piece has a spot for wide screens (x%, y) and one for phones (gap, x%, y).
  var phone = window.matchMedia('(max-width: 899px)');
  var gaps = document.querySelectorAll('.desk-gap');
  var words = document.querySelector('.desk-text');
  var court = document.getElementById('court');

  function layout() {
    var w = table.clientWidth;
    var scale = phone.matches ? 0.6 : Math.max(0.75, Math.min(1.15, w / 1280));
    var pageTop = table.getBoundingClientRect().top;
    var floor = Math.max(window.innerHeight, 570); // bottom of the first screen
    var strip = floor - 176; // from here to the floor is kept clear for the ball
    var placed = [];

    pieces.forEach(function (el) {
      var img = el.firstElementChild;
      if (!img.naturalWidth) return;
      var limit = img.naturalWidth > img.naturalHeight ? 324 : 220;
      var width = Math.min(img.naturalWidth / 2, limit) * scale;
      var spot = (phone.matches ? el.dataset.phone : el.dataset.wide).split(',').map(Number);
      placed.push({
        el: el,
        width: width,
        height: width * img.naturalHeight / img.naturalWidth,
        left: phone.matches ? spot[1] : spot[0],
        y: phone.matches ? gaps[spot[0]].getBoundingClientRect().top - pageTop + spot[2] : spot[1]
      });
    });

    if (!phone.matches) {
      // Whatever would sit in the ball's strip starts below it instead.
      var low = placed.filter(function (p) { return p.y + p.height + 12 > strip; });
      var first = Math.min.apply(null, low.filter(function (p) { return extras.indexOf(p.el) < 0; })
        .map(function (p) { return p.y; }));
      var shift = isFinite(first) ? Math.max(0, floor + 24 - first) : 0;
      low.forEach(function (p) { p.y = Math.max(floor + 24, p.y + shift); });
    }

    var end = 0;
    placed.forEach(function (p) {
      p.el.style.width = p.width + 'px';
      p.el.style.left = Math.max(0, Math.min(w * p.left / 100, w - p.width - 8)) + 'px';
      p.el.style.top = p.y + 'px';
      p.el.classList.add('ready');
      if (extras.indexOf(p.el) < 0) end = Math.max(end, p.y + p.height);
    });
    court.style.height = phone.matches ? '' : floor + 'px';
    words.style.minHeight = phone.matches ? '' : end + 20 - (words.getBoundingClientRect().top - pageTop) + 'px';

    placed.forEach(function (p) {
      var at = spots.get(p.el);
      if (at) move(p.el, at.x, at.y);
    });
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
    img.addEventListener('load', layout);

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
  layout();

  // ---- Ball ----

  var x = 0, y = 0, vx = 0, vy = 0, spin = 0, last = 0, frame = 0;
  var count = 0, best = 0;

  function say(text) {
    note.textContent = text;
    note.classList.toggle('counting', count > 0);
  }

  // The note stays under the ball, and inside the page.
  function place() {
    var middle = ball.offsetLeft + ball.offsetWidth / 2 + x;
    var half = note.offsetWidth / 2 + 8;
    middle = Math.max(half, Math.min(court.clientWidth - half, middle));
    ball.style.transform = 'translate(' + x + 'px, ' + y + 'px) rotate(' + spin + 'deg)';
    note.style.transform = 'translate(' + (middle - note.offsetWidth / 2) + 'px, ' + y + 'px)';
  }

  function hit(offset) {
    vy = -760;
    vx = vx * 0.3 - offset * 620;
    count += 1;
    best = Math.max(best, count);
    say(count);
    if (!frame) { last = performance.now(); frame = requestAnimationFrame(tick); }
  }

  function tick(now) {
    var dt = Math.min(0.032, Math.max(0, now - last) / 1000);
    var minX = -ball.offsetLeft;
    var maxX = court.clientWidth - ball.offsetWidth - ball.offsetLeft;
    var minY = -ball.offsetTop;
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
      if (count) { count = 0; say('Dropped it. Best so far: ' + best + '.'); }
      vy *= -0.62;
      vx *= 0.8;
      if (vy > -60) {
        // Done bouncing: roll back to where it started.
        vy = 0;
        vx = -x * 3;
        resting = Math.abs(x) < 0.5;
        if (resting) { x = 0; vx = 0; }
      }
    }
    place();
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
    layout();
    x = Math.max(-ball.offsetLeft, Math.min(x, court.clientWidth - ball.offsetWidth - ball.offsetLeft));
    place();
  });
  place();
})();
