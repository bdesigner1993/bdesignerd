/* Borislav Knežević – interactive effects. No libraries.
   1. scroll progress bar   2. hero particle galaxy (reacts to mouse and scroll)
   3. 3D tilt + glare on works, videos and the slot machine   4. custom cursor
   5. velocity marquee, then a scroll-driven 3D slot showcase   6. magnetic buttons   7. image wipe on videos */
(function () {
  "use strict";
  var doc = document, root = doc.documentElement;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var here = doc.currentScript && doc.currentScript.src;
  var fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var sr = (root.lang || "").indexOf("sr") === 0;
  var $ = function (s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };

  /* ---------- shared pointer + scroll state ---------- */
  var mx = innerWidth / 2, my = innerHeight / 2, sy = scrollY, vel = 0, lastSy = scrollY;
  addEventListener("pointermove", function (e) { mx = e.clientX; my = e.clientY; }, { passive: true });

  /* ---------- 1. progress bar ---------- */
  var bar = doc.createElement("div"); bar.className = "fx-progress"; bar.setAttribute("aria-hidden", "true");
  doc.body.appendChild(bar);

  /* ---------- 2. galaxy ---------- */
  var hero = doc.querySelector(".hero"), cv, ctx, stars = [], gW = 0, gH = 0, dpr = 1, heroVisible = true, t0 = performance.now();
  if (hero) {
    cv = doc.createElement("canvas"); cv.className = "fx-galaxy"; cv.setAttribute("aria-hidden", "true");
    hero.insertBefore(cv, hero.firstChild);
    ctx = cv.getContext("2d");
    var N = innerWidth < 700 ? 900 : 2200;
    for (var i = 0; i < N; i++) {
      var arm = i % 3, r = Math.pow(Math.random(), 0.7);
      stars.push({
        r: r, a: arm * (Math.PI * 2 / 3) + r * 5.2 + (Math.random() - 0.5) * (0.55 - r * 0.25),
        y: (Math.random() - 0.5) * 0.08 * (1 - r),
        s: Math.random() * 1.9 + 0.9, red: Math.random() < 0.28 + (1 - r) * 0.3, tw: Math.random() * 6.28
      });
    }
    var size = function () {
      dpr = Math.min(devicePixelRatio || 1, 2);
      gW = hero.clientWidth; gH = hero.clientHeight;
      cv.width = gW * dpr; cv.height = gH * dpr;
    };
    size(); addEventListener("resize", size);
    if ("IntersectionObserver" in window) new IntersectionObserver(function (en) { heroVisible = en[0].isIntersecting; }).observe(hero);
    requestAnimationFrame(function () { cv.classList.add("is-on"); });
  }
  var tiltX = 0, tiltY = 0;
  function drawGalaxy(now) {
    var t = (now - t0) / 1000;
    var wide = gW > 900;
    var cx = wide ? gW * 0.56 : gW * 0.5, cy = wide ? gH * 0.6 : gH * 0.62;
    var R = wide ? Math.min(gW * 0.58, 1050) : gW * 0.95;
    tiltX += (((my / innerHeight) - 0.5) * 0.5 - tiltX) * 0.05;
    tiltY += (((mx / innerWidth) - 0.5) * 0.6 - tiltY) * 0.05;
    var incl = 0.42 + tiltX * 0.6 + clamp(scrollY / gH, 0, 1) * 0.5;
    var spin = t * 0.06 + tiltY + scrollY * 0.0012;
    var ci = Math.cos(incl), si = Math.sin(incl);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, gW, gH);
    var g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 0.55);
    g.addColorStop(0, "rgba(242,31,12,.22)"); g.addColorStop(0.5, "rgba(120,30,60,.08)"); g.addColorStop(1, "rgba(13,14,36,0)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, gW, gH);
    ctx.globalCompositeOperation = "lighter";
    for (var k = 0; k < stars.length; k++) {
      var p = stars[k], ang = p.a + spin * (1.3 - p.r * 0.6);
      var x = Math.cos(ang) * p.r * R, z = Math.sin(ang) * p.r * R, y = p.y * R;
      var py = y * ci - z * si, pz = y * si + z * ci;
      var persp = 1800 / (1800 + pz);
      var sx = cx + x * persp, syy = cy + py * persp;
      var al = (0.45 + 0.55 * (1 - p.r)) * (0.6 + 0.4 * Math.sin(t * 2 + p.tw)) * persp;
      ctx.fillStyle = p.red ? "rgba(255,74,54," + al.toFixed(3) + ")" : "rgba(235,238,255," + (al * 0.85).toFixed(3) + ")";
      var s = p.s * persp;
      ctx.fillRect(sx - s / 2, syy - s / 2, s, s);
    }
    ctx.globalCompositeOperation = "source-over";
  }

  /* ---------- 3. 3D tilt ---------- */
  function tilt(el, max) {
    var glare = doc.createElement("span"); glare.className = "fx-glare"; glare.setAttribute("aria-hidden", "true");
    el.classList.add("fx-tilt"); el.appendChild(glare);
    el.addEventListener("pointermove", function (e) {
      var b = el.getBoundingClientRect(), px = (e.clientX - b.left) / b.width, py = (e.clientY - b.top) / b.height;
      el.classList.add("is-tilting");
      el.style.transform = "perspective(900px) rotateX(" + ((0.5 - py) * max).toFixed(2) + "deg) rotateY(" + ((px - 0.5) * max).toFixed(2) + "deg) scale(1.02)";
      el.style.setProperty("--gx", (px * 100).toFixed(1) + "%"); el.style.setProperty("--gy", (py * 100).toFixed(1) + "%");
    });
    el.addEventListener("pointerleave", function () { el.classList.remove("is-tilting"); el.style.transform = ""; });
  }
  if (fine) {
    $(".work-btn, .vid-btn").forEach(function (el) { tilt(el, 10); });
    var machine = doc.querySelector(".machine"); if (machine) tilt(machine, 6);
  }

  /* ---------- 4. cursor ---------- */
  var cur, dot, cx2 = mx, cy2 = my;
  if (fine) {
    cur = doc.createElement("div"); cur.className = "fx-cursor"; cur.setAttribute("aria-hidden", "true");
    cur.innerHTML = "<span></span>";
    dot = doc.createElement("div"); dot.className = "fx-dot"; dot.setAttribute("aria-hidden", "true");
    doc.body.appendChild(cur); doc.body.appendChild(dot);
    var label = cur.firstChild;
    doc.addEventListener("pointerover", function (e) {
      var t = e.target.closest ? e.target.closest(".work-btn, .vid-btn, .reel, .fx-card, a, button, input, textarea") : null;
      cur.classList.remove("is-big", "is-link");
      if (!t) return;
      if (t.matches("input, textarea")) { cur.classList.add("is-hidden"); dot.classList.add("is-hidden"); return; }
      cur.classList.remove("is-hidden"); dot.classList.remove("is-hidden");
      if (t.matches(".vid-btn")) { label.textContent = sr ? "Pusti" : "Play"; cur.classList.add("is-big"); }
      else if (t.matches(".work--link .work-btn, .fx-card.is-active")) { label.textContent = "Behance ↗"; cur.classList.add("is-big"); }
      else if (t.matches(".work-btn, .reel")) { label.textContent = sr ? "Pogledaj" : "View"; cur.classList.add("is-big"); }
      else cur.classList.add("is-link");
    });
    doc.addEventListener("pointerout", function (e) { if (!e.relatedTarget) { cur.classList.add("is-hidden"); dot.classList.add("is-hidden"); } });
    doc.addEventListener("pointerdown", function () { cur.style.scale = "0.85"; });
    doc.addEventListener("pointerup", function () { cur.style.scale = ""; });
  }

  /* ---------- 5. marquee ---------- */
  var words = sr
    ? [["iGaming", "Sport", "Slot igre", "Brending", "Social media", "Video"], ["Photoshop", "AI", "Kampanje", "Baneri", "Posteri", "Logotipi"]]
    : [["iGaming", "Sports", "Slot games", "Branding", "Social media", "Video"], ["Photoshop", "AI", "Campaigns", "Banners", "Posters", "Logos"]];
  var anchor = doc.querySelector(".clients"), rows = [], mq, mqVisible = true;
  if (anchor) {
    mq = doc.createElement("div"); mq.className = "fx-marquee"; mq.setAttribute("aria-hidden", "true");
    words.forEach(function (list) {
      var row = doc.createElement("div"); row.className = "row";
      var html = list.map(function (w) { return "<span>" + w + "</span>"; }).join("");
      row.innerHTML = html + html + html + html;
      mq.appendChild(row); rows.push({ el: row, x: 0, w: 0 });
    });
    anchor.parentNode.insertBefore(mq, anchor.nextSibling);
    var measure = function () { rows.forEach(function (r) { r.w = r.el.scrollWidth / 4; }); };
    measure(); addEventListener("resize", measure); addEventListener("load", measure);
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(measure);
    if ("IntersectionObserver" in window) new IntersectionObserver(function (en) { mqVisible = en[0].isIntersecting; }).observe(mq);
  }
  function drawMarquee() {
    rows.forEach(function (r, i) {
      var half = r.w;
      var dir = i === 0 ? -1 : 1;
      r.x += dir * (0.6 + Math.min(Math.abs(vel), 60) * 0.25);
      if (r.x <= -half) r.x += half; if (r.x >= 0) r.x -= half;
      r.el.style.transform = "translate3d(" + r.x.toFixed(1) + "px,0,0) skewX(" + clamp(-vel * 0.15, -10, 10).toFixed(2) + "deg)";
    });
  }

  /* ---------- 5b. scroll-driven 3D slot showcase ---------- */
  var GAMES = [
    { k: "s1", n: "Blade of Olympus", c: "#7A0F0C", v: "slot-olympus.mp4" }, { k: "s3", n: "Book of Anubis", c: "#0B3A52", v: "slot-anubis.mp4" },
    { k: "s5", n: "Jelly Bonanza", c: "#A62F7E", v: "slot-jelly.mp4" }, { k: "s9", n: "Crystal Cherries", c: "#B3271B", v: "slot-cherries.mp4" },
    { k: "s10", n: "Retro Spin", c: "#4A1D4F", v: "slot-retro.mp4" }
  ];
  /* On a computer the games play as a film driven by scroll: the card grows to full screen,
     scrolling moves the scene forward and back, then it shrinks into the original cover with its link.
     Phones, small windows and data-saver keep the light picture version. */
  var film = fine && innerWidth >= 1000 && !!here && !!window.fetch && !!window.URL &&
    !(navigator.connection && navigator.connection.saveData);
  var REST = 0.12, GROW = 0.3, PLAY = 0.95, SHRINK = 0.3, HOLD = 0.28, MOVE = 0.42, STILL = 0.3;
  var show = null, showEl, stick, stage, title, cards = [], names = [], dots = [], active = -1, dragged = false, tl = null, total = 0;
  var ease = function (x) { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  (function () {
    var at = mq || anchor; if (!at) return;
    var games = GAMES.map(function (g) {
      var li = doc.querySelector('.work[data-key="' + g.k + '"]'); if (!li) return null;
      g.a = li.querySelector("a").href; g.img = li.querySelector("img").src; return g;
    }).filter(Boolean);
    if (games.length < 3) return;
    /* timeline, in screen heights */
    games.forEach(function (g, i) {
      g.film = film && !!g.v; g.t0 = total;
      if (g.film) { g.play = total + REST + GROW; g.end = g.play + PLAY; g.card = g.end + SHRINK; g.out = g.card + HOLD; }
      else { g.card = total; g.out = total + STILL; }
      total = g.out + (i < games.length - 1 ? MOVE : 0);
    });
    showEl = doc.createElement("section"); showEl.className = "fx-show";
    showEl.setAttribute("aria-label", sr ? "Slot igre koje sam dizajnirao" : "Slot games I designed");
    if (film) showEl.style.height = Math.round(100 + total * 100) + "vh"; else showEl.classList.add("is-flat");
    stick = doc.createElement("div"); stick.className = "fx-stick";
    title = doc.createElement("p"); title.className = "fx-show-t";
    title.textContent = sr ? "Slot igre koje sam dizajnirao" : "Slot games I designed";
    var nameBox = doc.createElement("div"); nameBox.className = "fx-names"; nameBox.setAttribute("aria-hidden", "true");
    stage = doc.createElement("div"); stage.className = "fx-stage";
    var nav = doc.createElement("div"); nav.className = "fx-dots";
    games.forEach(function (g, i) {
      var n = doc.createElement("span"); n.textContent = g.n; nameBox.appendChild(n); names.push(n);
      var a = doc.createElement("a"); a.className = "fx-card"; a.href = g.a; a.target = "_blank"; a.rel = "noopener"; a.draggable = false;
      a.setAttribute("aria-label", g.n + (sr ? ", ceo projekat na Behance-u (otvara se u novom tabu)" : ", full project on Behance (opens in a new tab)"));
      a.innerHTML = '<img src="' + g.img + '" width="1320" height="733" alt="" loading="lazy" decoding="async" draggable="false">';
      if (g.film) {
        g.el = doc.createElement("video"); g.el.muted = true; g.el.playsInline = true; g.el.preload = "auto";
        g.el.setAttribute("muted", ""); g.el.setAttribute("aria-hidden", "true"); g.el.tabIndex = -1;
        a.appendChild(g.el);
      }
      a.addEventListener("click", function (e) { if (dragged || !a.classList.contains("is-active")) { e.preventDefault(); if (!dragged) { if (film) go(g.card + 0.1); else settle(i); } } });
      a.addEventListener("focus", function () { if (a.matches(":focus-visible") && !a.classList.contains("is-active")) { if (film) go(g.card + 0.1); else settle(i); } });
      stage.appendChild(a); cards.push(a);
      var b = doc.createElement("button"); b.type = "button"; b.textContent = g.n;
      b.addEventListener("click", function () { if (film) go(g.t0 + 0.02); else settle(i); });
      nav.appendChild(b); dots.push(b);
    });
    var next = doc.querySelector("#radovi, #work, .works") || (doc.querySelector(".grid") || {}).parentNode;
    stick.appendChild(title); stick.appendChild(nameBox); stick.appendChild(stage); stick.appendChild(nav);
    if (next) {
      var skip = doc.createElement("button"); skip.type = "button"; skip.className = "fx-skip";
      skip.textContent = sr ? "Preskoči na radove" : "Skip to my work";
      skip.addEventListener("click", function () { next.scrollIntoView({ behavior: "auto" }); });
      stick.appendChild(skip);
    }
    showEl.appendChild(stick);
    at.parentNode.insertBefore(showEl, at.nextSibling);
    show = games;
    /* drag left or right with the mouse to change the game */
    var dx = null;
    if (film) {
      stage.addEventListener("pointerdown", function (e) { dx = e.clientX; dragged = false; });
      addEventListener("pointerup", function (e) {
        if (dx === null) return;
        var d = e.clientX - dx; dx = null;
        if (Math.abs(d) < 60) return;
        dragged = true; setTimeout(function () { dragged = false; }, 50);
        var to = show[clamp(active + (d < 0 ? 1 : -1), 0, show.length - 1)];
        go(to.t0 + (to.film ? 0.02 : 0.1));
      });
    } else {
      /* phones and tablets: the cards follow the finger, then settle on the next or previous game */
      var tip = doc.createElement("p"); tip.className = "fx-tip";
      tip.textContent = sr ? "Prevuci levo ili desno" : "Swipe left or right";
      stick.insertBefore(tip, nav);
      stick.classList.add("fx-swipe");
      var sx = null, st0 = 0;
      stick.addEventListener("pointerdown", function (e) {
        if (!e.isPrimary || e.target.closest("button")) return;
        sx = e.clientX; st0 = e.timeStamp; dragged = false;
      });
      addEventListener("pointermove", function (e) {
        if (sx === null || !e.isPrimary) return;
        var d = e.clientX - sx;
        if (Math.abs(d) > 8) dragged = true;
        /* resist at the first and the last game */
        if ((active === 0 && d > 0) || (active === show.length - 1 && d < 0)) d *= 0.3;
        swipe = -d / (cards[0].offsetWidth * 0.75); swiping = true;
      });
      var end = function (e) {
        if (sx === null || !e.isPrimary) return;
        var d = e.clientX - sx, quick = e.timeStamp - st0 < 300; sx = null; swiping = false;
        setTimeout(function () { dragged = false; }, 60);
        if (e.type === "pointercancel" || Math.abs(d) < (quick ? 25 : 60)) return;
        tip.classList.add("is-done");
        settle(clamp(from + (d < 0 ? 1 : -1), 0, show.length - 1));
      };
      addEventListener("pointerup", end); addEventListener("pointercancel", end);
      stick.addEventListener("dragstart", function (e) { e.preventDefault(); });
    }
  })();
  /* phones: the games change only by swiping, so scrolling down goes straight past them */
  var swipe = 0, swiping = false, from = 0, base = 0, at = 0;
  function settle(i) { swipe += base - i; at = i; }
  function go(t) {
    scrollTo({ top: showEl.getBoundingClientRect().top + scrollY + (showEl.offsetHeight - innerHeight) * (t / total), behavior: "smooth" });
  }
  function load(g) {
    if (!g || !g.film || g.asked) return;
    g.asked = true;
    fetch(new URL("../video/" + g.v, here).href).then(function (r) { if (!r.ok) throw 0; return r.blob(); }).then(function (b) {
      g.el.addEventListener("loadeddata", function () { g.ready = true; }, { once: true });
      g.el.src = URL.createObjectURL(b);
    }).catch(function () { /* the picture stays */ });
  }
  function drawShow() {
    var b = showEl.getBoundingClientRect();
    if (b.top < innerHeight * 2 && b.bottom > -innerHeight) load(show[Math.max(active, 0)]);
    if (b.bottom < -50 || b.top > innerHeight + 50) { root.classList.remove("fx-film"); return; }
    var want = clamp(-b.top / (b.height - innerHeight), 0, 1) * total;
    if (!film) tl = show[at].card + STILL / 2;
    else tl = tl === null || Math.abs(want - tl) > 2.5 ? want : tl + (want - tl) * 0.14;
    /* where are we: which card is in front, how large it is, how far the film is */
    var pos = 0, big = 0, now = 0;
    show.forEach(function (g, i) {
      if (tl < g.t0 && i) return;
      pos = i + (i < show.length - 1 ? ease((tl - g.out) / MOVE) : 0);
      big = 0;
      if (g.film) big = ease((tl - g.t0 - REST) / GROW) * (1 - ease((tl - g.end) / SHRINK));
    });
    base = pos; if (!swiping) { from = Math.round(pos); swipe = Math.abs(swipe) < 0.002 ? 0 : swipe * 0.84; }
    pos = clamp(pos + swipe, -0.35, show.length - 0.65);
    now = clamp(Math.round(pos), 0, show.length - 1);
    var w = cards[0].offsetWidth, h = cards[0].offsetHeight, sw = stick.clientWidth, sh = stick.clientHeight;
    var cover = Math.max(sw / w, sh / h) * 1.01, off = sh / 2 - (stage.offsetTop + h / 2);
    var my2 = fine ? (my / innerHeight - 0.5) : 0, mx2 = fine ? (mx / innerWidth - 0.5) : 0;
    cards.forEach(function (c, i) {
      var d = i - pos, ad = Math.abs(d), s = clamp(d, -1, 1), e = i === now ? big : 0, tl2 = (1 - Math.min(ad, 1)) * (1 - e);
      c.style.transform = "translate3d(" + (s * w * 0.62 + (d - s) * w * 0.3).toFixed(1) + "px," + (off * e).toFixed(1) + "px," + (-Math.min(ad, 2.5) * 340).toFixed(1) + "px) rotateY(" +
        (-s * 48 + tl2 * mx2 * 16).toFixed(2) + "deg) rotateX(" + (tl2 * -my2 * 12).toFixed(2) + "deg) scale(" + (1 + (cover - 1) * e).toFixed(4) + ")";
      c.style.opacity = clamp(2.3 - ad, 0, 1).toFixed(3);
      c.style.zIndex = String(10 - Math.round(ad * 2));
      c.style.borderRadius = (16 * (1 - e)).toFixed(1) + "px";
      c.style.filter = ad < 0.01 ? "none" : "brightness(" + (1 - Math.min(ad, 1) * 0.5).toFixed(2) + ")";
      c.classList.toggle("is-active", i === now && e < 0.15);
      names[i].style.transform = "translate3d(" + (d * -60).toFixed(1) + "vw,0,0)";
      names[i].style.opacity = clamp(1 - ad * 1.6, 0, 1).toFixed(3);
      var g = show[i];
      if (!g.film) return;
      var q = clamp((tl - g.play + GROW * 0.6) / (PLAY + GROW * 0.6), 0, 1);
      dots[i].style.setProperty("--p", q.toFixed(3));
      if (!g.ready || ad > 1) return;
      /* fade back to the original cover while the card shrinks */
      g.el.style.opacity = (1 - ease((tl - g.end) / SHRINK)).toFixed(3);
      var t = q * (g.el.duration - 0.06);
      if (!g.el.seeking && Math.abs(g.el.currentTime - t) > 0.02) g.el.currentTime = t;
    });
    title.style.opacity = (1 - big).toFixed(3);
    stick.classList.toggle("is-big", big > 0.5); root.classList.toggle("fx-film", big > 0.1);
    if (now !== active) {
      active = now; load(show[now]); load(show[now + 1]);
      stick.style.setProperty("--c", show[now].c);
      dots.forEach(function (d, i) { d.setAttribute("aria-current", String(i === now)); });
    }
  }
  /* the new sections push everything below down: let GSAP recalculate */
  if (window.ScrollTrigger) window.ScrollTrigger.refresh();
  if (location.hash) { var target = doc.getElementById(location.hash.slice(1)); if (target) target.scrollIntoView(); }

  /* ---------- 6. magnetic buttons ---------- */
  if (fine) $(".hero-cta .btn, .header-cv, .socials a").forEach(function (b) {
    b.addEventListener("pointermove", function (e) {
      var r = b.getBoundingClientRect();
      b.style.transform = "translate(" + ((e.clientX - r.left - r.width / 2) * 0.18).toFixed(1) + "px," + ((e.clientY - r.top - r.height / 2) * 0.25).toFixed(1) + "px)";
    });
    b.addEventListener("pointerleave", function () { b.style.transform = ""; });
  });

  /* ---------- 7. wipe-in for video thumbnails ---------- */
  var vids = $(".vid");
  if ("IntersectionObserver" in window && vids.length) {
    vids.forEach(function (v) { v.classList.add("fx-wipe"); });
    var wio = new IntersectionObserver(function (en) {
      en.forEach(function (e) {
        if (!e.isIntersecting) return;
        var i = vids.indexOf(e.target);
        setTimeout(function () { e.target.classList.add("is-in"); }, (i % 6) * 110);
        wio.unobserve(e.target);
      });
    }, { threshold: 0.25 });
    vids.forEach(function (v) { wio.observe(v); });
  }

  /* ---------- main loop ---------- */
  function frame(now) {
    sy = scrollY; vel = vel * 0.85 + (sy - lastSy) * 0.15; lastSy = sy;
    var max = root.scrollHeight - innerHeight;
    bar.style.transform = "scaleX(" + (max > 0 ? sy / max : 0).toFixed(4) + ")";
    if (cv && heroVisible) drawGalaxy(now);
    if (rows.length && mqVisible) drawMarquee();
    if (show) drawShow();
    if (cur) {
      cx2 += (mx - cx2) * 0.2; cy2 += (my - cy2) * 0.2;
      cur.style.transform = "translate3d(" + cx2.toFixed(1) + "px," + cy2.toFixed(1) + "px,0)";
      dot.style.transform = "translate3d(" + mx + "px," + my + "px,0)";
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
