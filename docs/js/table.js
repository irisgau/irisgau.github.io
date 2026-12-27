// The homepage is a table: drag the pictures, keep the ball up.
(function () {
  var table = document.getElementById('table');
  var ball = document.getElementById('ball');
  var note = document.getElementById('ball-note');
  var more = document.getElementById('table-more');
  var pieces = Array.prototype.slice.call(table.querySelectorAll('.table-piece'));
  var extras = pieces.filter(function (el) { return el.hidden; });
  // Where each moved piece is. x is a share of the window's width. y is a share
  // of its height on wide windows, and px from the starting place on phones.
  var spots = { phone: new Map(), wide: new Map() };
  var homes = new Map(); // where each piece starts, in px
  var top = 10;
  var drag = null;
  var wide = 0, tall = 0; // the window size the layout was made for

  // ---- Pictures ----

  // Wide windows: the art fills the first screen beside the text.
  // Phones, upright or sideways: the art fills the gaps between the sections.
  var phone = window.matchMedia('(max-width: 639px), (max-width: 950px) and (max-height: 480px)');
  var gaps = document.querySelectorAll('.desk-gap');
  var words = document.querySelector('.desk-text');
  var court = document.getElementById('court');
  var line = document.querySelector('.table-notes');
  var starters = pieces.filter(function (el) { return !el.hidden; });
  var BALL = 176; // clear space for the ball and its note

  function shape(el) {
    var img = el.firstElementChild;
    return img.naturalWidth / img.naturalHeight;
  }

  // Fill rows from the bottom up. The bottom row leaves `inset` free on its left.
  function rows(list, width, h, inset) {
    var gap = 10 + h * 0.07;
    var out = [{ items: [], used: 0, left: inset }];
    list.slice().reverse().forEach(function (el) {
      var row = out[out.length - 1];
      var w = h * shape(el);
      if (row.items.length && row.used + gap + w > width - row.left) {
        row = { items: [], used: 0, left: 0 };
        out.push(row);
      }
      row.used += (row.items.length ? gap : 0) + w;
      row.items.unshift(el);
    });
    out.gap = gap;
    out.fits = out.every(function (row) { return row.used <= width - row.left; });
    out.height = out.length * h + (out.length - 1) * gap;
    return out;
  }

  function put(el, left, top, h) {
    homes.set(el, { left: left, top: top, w: h * shape(el), h: h });
    el.style.width = h * shape(el) + 'px';
    el.style.left = left + 'px';
    el.style.top = top + 'px';
    el.classList.add('ready');
  }

  function fill(list, box, h, inset) {
    var plan = rows(list, box.width, h, inset);
    var spareY = Math.max(0, box.height - plan.height) / plan.length;
    var bottom = box.top + box.height;
    plan.forEach(function (row, r) {
      var spare = Math.max(0, box.width - row.left - row.used) / (row.items.length + 1);
      var x = box.left + row.left + spare;
      row.items.forEach(function (el, i) {
        var nudge = (i + r) % 2 ? Math.min(spareY, h * 0.12) : 0;
        put(el, x, bottom - h - nudge, h);
        x += h * shape(el) + plan.gap + spare;
      });
      bottom -= h + plan.gap + spareY;
    });
  }

  // Phones: extra pieces get their own rows under the last starters, so each one
  // appears just above the ball. Returns the height of the rows in use.
  function shelve(left, top, width, h) {
    var gap = 10 + h * 0.15;
    var list = [], used = 0, height = 0, y = top;
    function close() {
      var spare = Math.max(0, width - used) / (list.length + 1);
      var x = left + spare;
      list.forEach(function (el) {
        put(el, x, y, h);
        x += h * shape(el) + gap + spare;
        if (!el.hidden) height = y + h + gap - top;
      });
      y += h + gap;
      list = [];
      used = 0;
    }
    extras.forEach(function (el) {
      var w = h * shape(el);
      if (list.length && used + gap + w > width) close();
      used += (list.length ? gap : 0) + w;
      list.push(el);
    });
    if (list.length) close();
    return height;
  }

  // Measured fresh each time, since changing a height can scroll the page.
  function topOf(el) { return el.getBoundingClientRect().top - table.getBoundingClientRect().top; }

  var placeBall = null; // set once the ball is ready

  function layout() {
    if (pieces.some(function (el) { return !el.firstElementChild.complete; })) return;
    starters = starters.filter(shape); // skip any picture that failed to load
    extras = extras.filter(shape);
    var w = table.clientWidth;
    var boxes, h;
    wide = window.innerWidth;
    tall = window.innerHeight;

    if (phone.matches) {
      h = Math.max(105, Math.min(170, w * 0.34));
      boxes = Array.prototype.map.call(gaps, function (gap, g) {
        var list = starters.filter(function (el, i) { return (i < 3 ? 0 : i < 5 ? 1 : 2) === g; });
        var height = rows(list, w - 32, h, 0).height + 24;
        if (g < 2) gap.style.height = height + 16 + 'px';
        return { list: list, height: height };
      });
      boxes.forEach(function (box, g) {
        box.left = 16;
        box.width = w - 32;
        box.top = topOf(gaps[g]) + 8;
        fill(box.list, box, h, 0);
      });
      var last = boxes[2];
      gaps[2].style.height = last.height + shelve(16, last.top + last.height + 12, last.width, h) + 120 + 'px';
      court.style.removeProperty('--ball');
    } else {
      gaps.forEach(function (gap) { gap.style.height = ''; });
      var side = words.getBoundingClientRect();
      var box = { left: side.right + 28, top: topOf(words) - 14 };
      var foot = line.offsetHeight + 40;
      box.width = w - box.left - 20;
      box.height = window.innerHeight - foot - box.top;
      // The largest size at which everything still fits.
      var low = 84, high = Math.max(84, Math.min(280, window.innerHeight * 0.27));
      for (var n = 0; n < 14; n++) {
        h = (low + high) / 2;
        var plan = rows(starters, box.width, h, BALL);
        if (plan.fits && plan.height <= box.height && (plan.length === 1 || h + plan.gap + foot > BALL)) low = h; else high = h;
      }
      h = low;
      box.height = Math.max(box.height, rows(starters, box.width, h, BALL).height);
      fill(starters, box, h, BALL);
      court.style.setProperty('--ball', box.left + 34 + 'px');
      extras.forEach(function (el, i) {
        var ew = h * shape(el);
        put(el, box.left + (box.width - ew) * [0.3, 0.8, 0.55, 0.05, 0.95, 0.42, 0.15, 0.68, 0.25, 0.9][i % 10], box.top + Math.max(0, box.height * 0.7 - h) * [0.5, 0.25, 0.9, 0.7, 0.75, 0.1, 0.3, 0.55, 0.95, 0.45][i % 10], h);
      });
    }
    pieces.forEach(show);
    if (placeBall) placeBall();
  }

  function moved() { return phone.matches ? spots.phone : spots.wide; }

  // Middle of a piece, in px.
  function middle(el) {
    var at = moved().get(el);
    var home = homes.get(el);
    var x = home.left + home.w / 2, y = home.top + home.h / 2;
    if (!at) return { x: x, y: y };
    return { x: at.x * table.clientWidth, y: phone.matches ? y + at.y : at.y * tall };
  }

  // Put a moved piece where it was left.
  function show(el) {
    var home = homes.get(el);
    if (!home || !moved().has(el)) { el.style.translate = ''; return; }
    var at = middle(el);
    el.style.translate = at.x - home.left - home.w / 2 + 'px ' + (at.y - home.top - home.h / 2) + 'px';
  }

  // Keep the middle of every piece on the table.
  function move(el, x, y) {
    var home = homes.get(el);
    x = Math.max(0, Math.min(table.clientWidth, x));
    y = Math.max(0, Math.min(table.clientHeight, y));
    moved().set(el, { x: x / table.clientWidth, y: phone.matches ? y - home.top - home.h / 2 : y / tall });
    show(el);
  }

  function lift() {
    clearTimeout(drag.hold);
    drag.up = true;
    drag.el.style.zIndex = ++top;
    drag.el.classList.add('held');
  }

  function drop(e) {
    if (!drag || drag.id !== e.pointerId) return;
    clearTimeout(drag.hold);
    drag.el.classList.remove('held');
    drag = null;
  }

  pieces.forEach(function (el) {
    var img = el.firstElementChild;
    img.addEventListener('load', layout);
    img.addEventListener('error', layout);

    // A mouse picks a piece up right away. A finger picks it up by going sideways
    // or holding still for a moment, so swiping up or down still scrolls the page.
    el.addEventListener('pointerdown', function (e) {
      if (e.button || drag) return;
      var at = middle(el);
      drag = { el: el, id: e.pointerId, dx: at.x - e.clientX, dy: at.y - e.clientY, x: e.clientX, y: e.clientY };
      if (e.pointerType === 'touch') {
        drag.hold = setTimeout(lift, 180);
      } else {
        el.setPointerCapture(e.pointerId);
        lift();
      }
    });
    el.addEventListener('pointermove', function (e) {
      if (!drag || drag.id !== e.pointerId) return;
      if (!drag.up) {
        var across = Math.abs(e.clientX - drag.x), down = Math.abs(e.clientY - drag.y);
        if (Math.max(across, down) < 6) return;
        if (down > across) { drop(e); return; }
        lift();
      }
      move(el, drag.dx + e.clientX, drag.dy + e.clientY);
    });
    el.addEventListener('pointerup', drop);
    el.addEventListener('pointercancel', drop);
    // Once a piece is picked up, the page holds still.
    el.addEventListener('touchmove', function (e) {
      if (drag && drag.up && e.cancelable) e.preventDefault();
    }, { passive: false });
    el.addEventListener('contextmenu', function (e) { if (drag) e.preventDefault(); });
    el.addEventListener('keydown', function (e) {
      var step = { ArrowLeft: [-24, 0], ArrowRight: [24, 0], ArrowUp: [0, -24], ArrowDown: [0, 24] }[e.key];
      if (!step) return;
      e.preventDefault();
      var at = middle(el);
      el.style.zIndex = ++top;
      move(el, at.x + step[0], at.y + step[1]);
    });
  });

  function showMore() { more.hidden = !extras.some(function (el) { return el.hidden; }); }

  // Lay out again without the buttons moving from under the finger.
  function refit() {
    var before = line.getBoundingClientRect().top;
    layout();
    window.scrollBy(0, line.getBoundingClientRect().top - before);
  }

  document.getElementById('table-add').addEventListener('click', function () {
    var next = extras.find(function (el) { return el.hidden; });
    if (next) {
      next.hidden = false;
      next.style.zIndex = ++top;
    }
    showMore();
    refit();
  });
  document.getElementById('table-reset').addEventListener('click', function () {
    spots.phone.clear();
    spots.wide.clear();
    pieces.forEach(function (el) { el.style.translate = ''; el.style.zIndex = ''; });
    extras.forEach(function (el) { el.hidden = true; });
    showMore();
    refit();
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

  // Phones: a ball in play bounces between the top and bottom of the screen,
  // wherever the page is scrolled. At rest it belongs to the end of the page.
  function play(on) {
    function top() { return court.getBoundingClientRect().top + ball.offsetTop; }
    if (court.classList.contains('playing') === on) return;
    var before = top();
    court.classList.toggle('playing', on);
    y += before - top();
  }

  function hit(offset) {
    if (phone.matches) play(true);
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
        if (resting) {
          x = 0;
          vx = 0;
          play(false);
          if (y < -1) resting = false; // scrolled up: it drops to the end of the page
          else y = 0;
        }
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

  var touch = window.matchMedia('(pointer: coarse)');
  window.addEventListener('resize', function () {
    // On phones the address bar hides and shows while scrolling. Leave the art alone then.
    if (window.innerWidth !== wide || !(phone.matches || touch.matches)) layout();
    if (!phone.matches) play(false);
    x = Math.max(-ball.offsetLeft, Math.min(x, court.clientWidth - ball.offsetWidth - ball.offsetLeft));
    place();
  });
  placeBall = place;
  place();
})();
