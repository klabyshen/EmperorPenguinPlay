/*
 * Donmuş çerçeve: .ice-frame kutularının üstüne kar, çevresine buz, altına seyrek sarkıtlar çizer.
 * Her kutunun kendi rastgele sayı dizisi vardır; boyut değişince desen zıplamaz, yalnızca uzar.
 */
(function (EPP) {
  'use strict';

  var ids = 0;

  function draw(box) {
    var w = box.offsetWidth, h = box.offsetHeight;
    if (!w || !h) return;
    var rand = EPP.Generator.rng(box.frostSeed), id = 'frost' + box.frostSeed;
    var between = function (a, b) { return a + rand() * (b - a); };
    var p = function (x, y) { return x.toFixed(1) + ' ' + y.toFixed(1); };
    var x, y, i, top = [], under = [], right = [], left = [], drops = [];

    for (x = between(12, 24); x < w - 12; x += between(10, 34)) {
      top.push([x, -between(2, 8)]);
      under.push([x + between(-4, 4), between(-1, 2)]);
    }
    for (y = between(40, 80); y < h - 20; y += between(50, 100)) {
      left.push([-between(2, 4), y]);
      right.push([w + between(2, 4), y]);
    }
    for (x = between(16, 70); x < w - 14; x += between(55, 150)) {
      var size = between(6, 13);
      drops.push([x, size, 6 + rand() * rand() * 20]);
      if (rand() < .35) drops.push([x + size + between(1, 4), between(4, 6), between(4, 10)]);
    }
    drops = drops.filter(function (d) { return d[0] + d[1] < w - 6; });

    var base = h + 3, line = function (a) { return a.map(function (q) { return 'L' + p(q[0], q[1]); }).join(''); };
    var ring = 'M' + p(4, -3) + line(top) + 'L' + p(w - 4, -3) + 'L' + p(w + 3, 4) + line(right) + 'L' + p(w + 3, h - 3) + 'L' + p(w - 3, base);
    for (i = drops.length - 1; i >= 0; i--) {
      var d = drops[i];
      ring += 'L' + p(d[0] + d[1], base) + 'L' + p(d[0] + d[1] * .55, base + d[2]) + 'L' + p(d[0], base);
    }
    ring += 'L' + p(3, base) + 'L' + p(-3, h - 3) + line(left.reverse()) + 'L' + p(-3, 4) + 'z';
    ring += 'M' + p(7, 2.5) + 'L' + p(w - 7, 2.5) + 'L' + p(w - 2.5, 7) + 'L' + p(w - 2.5, h - 7) + 'L' + p(w - 7, h - 2.5) +
      'L' + p(7, h - 2.5) + 'L' + p(2.5, h - 7) + 'L' + p(2.5, 7) + 'z';
    var snow = 'M' + p(4, -3) + line(top) + 'L' + p(w - 4, -3) + 'L' + p(w - 1, 1) + line(under.reverse()) + 'L' + p(1, 1) + 'z';
    var shade = drops.map(function (d) {
      return 'M' + p(d[0] + d[1] * .55, base) + 'V' + (base + d[2]).toFixed(1) + 'L' + p(d[0] + d[1], base) + 'z';
    }).join('');

    var svg = box.querySelector(':scope > .frost');
    if (!svg) {
      svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('class', 'frost');
      svg.setAttribute('aria-hidden', 'true');
      box.append(svg);
    }
    svg.innerHTML = '<linearGradient id="' + id + '" gradientUnits="userSpaceOnUse" x1="0" y1="' + h + '" x2="0" y2="' + (h + 34) + '">' +
      '<stop stop-color="#e9f7fd"/><stop offset="1" stop-color="#8fcdeb"/></linearGradient>' +
      '<path class="ring" fill-rule="evenodd" fill="url(#' + id + ')" d="' + ring + '"/>' +
      '<path class="shade" d="' + shade + '"/><path class="snow" d="' + snow + '"/>';
  }

  var observer = new ResizeObserver(function (entries) { entries.forEach(function (e) { draw(e.target); }); });
  document.querySelectorAll('.ice-frame').forEach(function (box) {
    box.frostSeed = 71 + 37 * ids++;
    observer.observe(box);
  });
})(EPP);
