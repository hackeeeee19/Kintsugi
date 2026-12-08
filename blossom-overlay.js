/* Kintsugi cherry-blossom petals: calm, slow, single-petal drift */
(function () {
  "use strict";
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  var canvas = document.createElement("canvas");
  canvas.className = "blossom-canvas";
  canvas.setAttribute("aria-hidden", "true");
  document.body.appendChild(canvas);
  var ctx = canvas.getContext("2d");
  var dpr = Math.min(2, window.devicePixelRatio || 1);
  var width = 0, height = 0, petals = [];
  var last = performance.now(), running = true;
  var lastY = window.scrollY, lastT = last;
  /* Scroll feel. SCROLL_BOTH_DOWN = true makes petals fall faster whichever way you scroll;
     false makes scrolling up lift them instead. */
  var SCROLL_BOTH_DOWN = false;
  var SCROLL_GAIN = 0.55;      /* how strongly scroll speed pushes petals */
  var MAX_KICK = 520;          /* max extra px/s from scrolling */
  var scrollTarget = 0, scrollKick = 0;

  function rand(a, b) { return Math.random() * (b - a) + a; }

  /* Pre-render a few petal sprites (soft gradient, notched tip) once. */
  var PALETTES = [
    ["#f7c6d3", "#e58fa9", "#c9587f"],
    ["#f4b8c9", "#e07a9a", "#bf4a72"],
    ["#f9cdd8", "#e99ab1", "#d0678b"]
  ];
  function makeSprite(p) {
    var w = 40, h = 52, c = document.createElement("canvas");
    c.width = w * 2; c.height = h * 2;
    var g = c.getContext("2d");
    g.scale(2, 2);
    g.translate(w / 2, h / 2);
    g.beginPath();
    g.moveTo(0, -22);                                  /* pointed base */
    g.bezierCurveTo(16, -18, 20, 8, 9, 21);            /* right side */
    g.quadraticCurveTo(4, 23, 0, 16);                  /* right lobe to notch */
    g.quadraticCurveTo(-4, 23, -9, 21);                /* left lobe */
    g.bezierCurveTo(-20, 8, -16, -18, 0, -22);         /* left side */
    g.closePath();
    var grad = g.createLinearGradient(0, -22, 0, 22);
    grad.addColorStop(0, p[2]);
    grad.addColorStop(.45, p[1]);
    grad.addColorStop(1, p[0]);
    g.fillStyle = grad;
    g.fill();
    /* faint centre vein */
    g.strokeStyle = "rgba(150,50,85,.3)";
    g.lineWidth = 1;
    g.beginPath(); g.moveTo(0, -18); g.quadraticCurveTo(1, 0, 0, 14); g.stroke();
    return c;
  }
  var sprites = PALETTES.map(makeSprite);

  function makePetal(initial) {
    var depth = rand(.55, 1.1);                        /* far = small, slow, faint */
    return {
      sprite: sprites[(Math.random() * sprites.length) | 0],
      x: rand(-30, width + 30),
      y: initial ? rand(-20, height) : rand(-60, -20),
      depth: depth,
      scale: rand(.3, .55) * depth,
      fall: rand(22, 38) * depth,
      swayAmp: rand(14, 34) * depth,
      swayPhase: rand(0, 6.28),
      swaySpeed: rand(.35, .75),
      flipPhase: rand(0, 6.28),
      flipSpeed: rand(.6, 1.2),
      tilt: rand(-.6, .6),
      tiltSpeed: rand(.25, .55),
      tiltPhase: rand(0, 6.28),
      alpha: rand(.55, .9) * (.65 + depth * .35)
    };
  }

  function resize() {
    width = window.innerWidth; height = window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = width + "px";
    canvas.style.height = height + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function seed() {
    petals.length = 0;
    var n = Math.min(16, Math.max(7, Math.round(width / 110)));
    for (var i = 0; i < n; i++) petals.push(makePetal(true));
  }

  window.addEventListener("scroll", function () {
    var now = performance.now(), dy = window.scrollY - lastY;
    var v = dy / Math.max(8, now - lastT) * 1000;       /* px per second, signed */
    lastY = window.scrollY; lastT = now;
    if (SCROLL_BOTH_DOWN) v = Math.abs(v);
    var kick = Math.max(-MAX_KICK, Math.min(MAX_KICK, v * SCROLL_GAIN));
    /* keep the strongest recent push so quick flicks register */
    if (Math.abs(kick) > Math.abs(scrollTarget)) scrollTarget = kick;
  }, { passive: true });

  var windT = 0;
  function frame(now) {
    if (!running) return;
    var dt = Math.min(.05, Math.max(0, (now - last) / 1000));
    last = now; windT += dt;
    /* ease toward the push (accelerate), then let it fade (coast back to calm) */
    scrollKick += (scrollTarget - scrollKick) * Math.min(1, dt * 6);
    scrollTarget *= Math.pow(.02, dt);
    var energy = 1 + Math.min(1.2, Math.abs(scrollKick) / 300);
    /* slow, soft breeze that drifts left-to-right and back */
    var wind = 10 + Math.sin(windT * .25) * 8 + Math.sin(windT * .09) * 6;

    ctx.clearRect(0, 0, width, height);
    for (var i = 0; i < petals.length; i++) {
      var p = petals[i];
      p.swayPhase += p.swaySpeed * dt * energy;
      p.flipPhase += p.flipSpeed * dt * energy;
      p.tiltPhase += p.tiltSpeed * dt;
      p.y += (p.fall + scrollKick * p.depth) * dt;
      p.x += (Math.cos(p.swayPhase) * p.swayAmp + wind * (1 + (energy - 1) * .6)) * dt;

      if (p.y > height + 40 || p.y < -80 || p.x > width + 60 || p.x < -80) {
        var np = makePetal(false);
        if (p.y < -80) np.y = height + rand(20, 60);     /* lifted off the top: re-enter at the bottom */
        else if (p.x > width + 60) np.x = rand(-60, width * .6);
        petals[i] = p = np;
      }

      /* tumble: flip like a real petal catching the light, never a full spin */
      var flip = Math.cos(p.flipPhase);
      var sy = .35 + Math.abs(flip) * .65;
      var angle = p.tilt + Math.sin(p.tiltPhase) * .7 + Math.cos(p.swayPhase) * .25;

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(angle);
      ctx.scale(p.scale, p.scale * sy);
      ctx.globalAlpha = p.alpha * (.82 + .18 * Math.abs(flip));
      ctx.drawImage(p.sprite, -20, -26, 40, 52);
      ctx.restore();
    }
    requestAnimationFrame(frame);
  }

  document.addEventListener("visibilitychange", function () {
    if (document.hidden) { running = false; }
    else if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); }
  });

  var rt;
  window.addEventListener("resize", function () {
    clearTimeout(rt);
    rt = setTimeout(function () { resize(); seed(); }, 150);
  }, { passive: true });

  resize(); seed();
  requestAnimationFrame(frame);
})();
