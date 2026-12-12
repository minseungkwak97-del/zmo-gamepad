// 메인 히어로: 돌을 누르면 카라비너가 사방으로 당겨지고, 돌이 조각나서 조각마다 작업이 들어 있다.
// 모든 좌표는 돌 이미지(547x1050) 픽셀 기준이고, 화면 크기에 맞게 통째로 scale 한다.
(function () {
  var root = document.querySelector("[data-stone-hero]");
  if (!root) return;

  var W = 547, H = 1050, CX = 273, CY = 525;
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // 돌 윤곽 (이미지 픽셀). 화면에서 확인하며 다듬는 값.
  var STONE = [[372,46],[420,62],[470,95],[506,130],[527,200],[529,262],[524,335],[510,420],[496,500],[490,560],[482,640],[470,705],[448,800],[432,880],[440,945],[420,985],[392,1000],[352,998],[300,975],[240,940],[175,905],[128,880],[78,830],[40,780],[8,700],[3,640],[22,598],[48,560],[52,470],[46,382],[60,330],[92,292],[145,258],[190,205],[245,160],[300,110],[345,60]];
  // 조각의 중심점. 이 점들로 돌을 보로노이 방식으로 나눈다.
  var SEEDS = [[340,150],[165,330],[385,420],[205,560],[360,650],[275,850]];
  // 조각마다 들어갈 작업. 첫 번째 값은 가장 큰 조각에 배정된다.
  var WORKS = [
    { title: "ZMO", sub: "Adjustable Modular Gamepad", href: "zmo.html", img: "img/c_float.png" },
    { title: "COMING SOON", sub: "Next work 01" },
    { title: "COMING SOON", sub: "Next work 02" },
    { title: "COMING SOON", sub: "Next work 03" },
    { title: "COMING SOON", sub: "Next work 04" },
    { title: "COMING SOON", sub: "Next work 05" }
  ];
  // 카라비너 4개 (이미지 픽셀)
  var CARABINERS = [[115,327],[440,337],[138,820],[420,896]];

  var fit = root.querySelector(".sstage-fit");
  var inner = root.querySelector(".sstage-inner");
  var img = root.querySelector(".stone-img");
  var hit = root.querySelector(".hit");
  var shardsBox = root.querySelector(".shards");
  var cracksSvg = root.querySelector(".cracks");
  var cablesSvg = root.querySelector(".cables");
  var allLink = root.querySelector(".sstage-all");
  var resetBtn = root.querySelector(".sstage-reset");
  var tag = document.querySelector(".cursor-tag");
  var NS = "http://www.w3.org/2000/svg";

  // ---------- 기하 ----------
  function clipHalf(poly, a, b, c) {
    var out = [];
    for (var i = 0; i < poly.length; i++) {
      var p = poly[i], q = poly[(i + 1) % poly.length];
      var fp = a * p[0] + b * p[1] - c, fq = a * q[0] + b * q[1] - c;
      if (fp <= 0) out.push(p);
      if ((fp < 0 && fq > 0) || (fp > 0 && fq < 0)) {
        var t = fp / (fp - fq);
        out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
      }
    }
    return out;
  }
  function cellOf(i) {
    var poly = STONE, xi = SEEDS[i][0], yi = SEEDS[i][1];
    for (var j = 0; j < SEEDS.length; j++) {
      if (j === i) continue;
      var xj = SEEDS[j][0], yj = SEEDS[j][1];
      poly = clipHalf(poly, xj - xi, yj - yi, (xj * xj + yj * yj - xi * xi - yi * yi) / 2);
    }
    return poly;
  }
  // 두 조각이 공유하는 변이 똑같이 울퉁불퉁해지도록, 끝점 순서를 고정해서 쪼개고 같은 함수로 흔든다.
  function wobble(x, y) {
    return [
      4.2 * Math.sin(x * 0.07 + y * 0.045) + 2.4 * Math.sin(y * 0.11 - x * 0.03),
      4.2 * Math.sin(y * 0.065 - x * 0.05) + 2.4 * Math.sin(x * 0.09 + y * 0.12)
    ];
  }
  function jag(poly) {
    var out = [];
    for (var i = 0; i < poly.length; i++) {
      var p = poly[i], q = poly[(i + 1) % poly.length];
      var flip = p[0] > q[0] || (p[0] === q[0] && p[1] > q[1]);
      var a = flip ? q : p, b = flip ? p : q;
      var len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      var n = Math.max(1, Math.ceil(len / 20)), pts = [];
      for (var k = 0; k <= n; k++) {
        var t = k / n, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, w = wobble(x, y);
        pts.push([x + w[0], y + w[1]]);
      }
      if (flip) pts.reverse();
      pts.pop(); // 끝점은 다음 변의 시작점이 된다
      for (var m = 0; m < pts.length; m++) out.push(pts[m]);
    }
    return out;
  }
  function area(poly) {
    var s = 0;
    for (var i = 0; i < poly.length; i++) { var p = poly[i], q = poly[(i + 1) % poly.length]; s += p[0] * q[1] - q[0] * p[1]; }
    return s / 2;
  }
  function centroid(poly) {
    var a = area(poly), cx = 0, cy = 0;
    for (var i = 0; i < poly.length; i++) {
      var p = poly[i], q = poly[(i + 1) % poly.length], f = p[0] * q[1] - q[0] * p[1];
      cx += (p[0] + q[0]) * f; cy += (p[1] + q[1]) * f;
    }
    return a ? [cx / (6 * a), cy / (6 * a)] : poly[0];
  }
  function bbox(poly) {
    var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    poly.forEach(function (p) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); });
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  }
  function polyCss(poly) { return "polygon(" + poly.map(function (p) { return p[0].toFixed(1) + "px " + p[1].toFixed(1) + "px"; }).join(",") + ")"; }
  function polyPath(poly) { return "M" + poly.map(function (p) { return p[0].toFixed(1) + " " + p[1].toFixed(1); }).join("L") + "Z"; }

  // ---------- 돌 윤곽으로 클릭 영역 ----------
  hit.style.clipPath = polyCss(STONE);

  // ---------- 조각 만들기 ----------
  var cells = SEEDS.map(function (_, i) { return jag(cellOf(i)); }).filter(function (c) { return c.length > 2; });
  var order = cells.map(function (c, i) { return { i: i, a: Math.abs(area(c)) }; }).sort(function (u, v) { return v.a - u.a; });
  var workOf = {};
  order.forEach(function (o, rank) { workOf[o.i] = WORKS[rank] || { title: "COMING SOON", sub: "" }; });

  var shards = cells.map(function (poly, i) {
    var w = workOf[i], b = bbox(poly), c = centroid(poly);
    var el = document.createElement(w.href ? "a" : "div");
    el.className = "shard" + (w.href ? "" : " ph");
    if (w.href) { el.href = w.href; el.setAttribute("aria-label", w.title + " — " + w.sub); }
    else el.setAttribute("aria-hidden", "true");
    el.style.clipPath = polyCss(poly);
    var tex = document.createElement("span"); tex.className = "tex";
    var work = document.createElement("span"); work.className = "work";
    work.style.cssText = "left:" + b.x + "px;top:" + b.y + "px;width:" + b.w + "px;height:" + b.h + "px";
    if (w.img) { var pic = document.createElement("span"); pic.className = "pic"; pic.style.backgroundImage = "url(" + w.img + ")"; work.appendChild(pic); }
    var lab = document.createElement("span"); lab.className = "lab";
    lab.style.left = (c[0] - b.x) + "px"; lab.style.top = (c[1] - b.y) + "px";
    lab.innerHTML = "<b></b><small></small>"; lab.firstChild.textContent = w.title; lab.lastChild.textContent = w.sub;
    work.appendChild(lab);
    el.append(tex, work);
    shardsBox.appendChild(el);
    return { el: el, tex: tex, work: work, poly: poly, box: b, c: c, w: w };
  });

  // 균열선 (조각 윤곽)
  var cracks = shards.map(function (s) {
    var p = document.createElementNS(NS, "path"); p.setAttribute("d", polyPath(s.poly)); cracksSvg.appendChild(p); return p;
  });

  // 카라비너 + 케이블
  var cb = CARABINERS.map(function (pt) {
    var dx = pt[0] - CX, dy = pt[1] - CY, d = Math.hypot(dx, dy) || 1;
    var o = { x0: pt[0], y0: pt[1], ux: dx / d, uy: dy / d, p: 0, line: document.createElementNS(NS, "line"), g: document.createElementNS(NS, "g") };
    var r = document.createElementNS(NS, "rect");
    r.setAttribute("x", -11); r.setAttribute("y", -23); r.setAttribute("width", 22); r.setAttribute("height", 46); r.setAttribute("rx", 11);
    o.g.appendChild(r);
    o.g.setAttribute("transform", "translate(" + pt[0] + " " + pt[1] + ") rotate(" + (Math.atan2(dy, dx) * 180 / Math.PI + 90) + ")");
    o.g.style.opacity = 0; o.line.style.opacity = 0;
    cablesSvg.append(o.line, o.g);
    return o;
  });
  function drawCables() {
    var far = Math.max(innerWidth, innerHeight) / (curScale || 1) * 1.2;
    cb.forEach(function (o) {
      var x = o.x0 + o.ux * o.p, y = o.y0 + o.uy * o.p;
      var ax = o.x0 + o.ux * far, ay = o.y0 + o.uy * far;
      o.line.setAttribute("x1", x); o.line.setAttribute("y1", y); o.line.setAttribute("x2", ax); o.line.setAttribute("y2", ay);
      var rot = Math.atan2(o.uy, o.ux) * 180 / Math.PI + 90;
      o.g.setAttribute("transform", "translate(" + x + " " + y + ") rotate(" + rot + ")");
    });
  }

  // ---------- 배치 ----------
  var curScale = 1;
  function layout() {
    curScale = Math.min(innerHeight * 0.9 / H, innerWidth * 0.9 / W);
    if (window.gsap) gsap.set(fit, { scale: curScale }); else fit.style.transform = "scale(" + curScale + ")";
  }
  // 열렸을 때 각 조각이 놓일 자리 (그리드)
  function targets() {
    var vw = innerWidth / curScale, vh = innerHeight / curScale;
    var portrait = innerWidth / innerHeight < 0.85;
    var n = shards.length, cols = portrait ? 2 : 3, rows = Math.ceil(n / cols);
    var colW = Math.min(vw * 0.92 / cols, portrait ? 270 : 360);
    var rowH = Math.min(vh * 0.78 / rows, portrait ? 330 : 470);
    var sorted = shards.map(function (s, i) { return i; }).sort(function (a, b) { return shards[a].c[1] - shards[b].c[1]; });
    var res = [];
    for (var r = 0; r < rows; r++) {
      var row = sorted.slice(r * cols, r * cols + cols).sort(function (a, b) { return shards[a].c[0] - shards[b].c[0]; });
      var off = (cols - row.length) / 2;
      row.forEach(function (idx, k) {
        var s = shards[idx];
        var tx = CX + (k + off - (cols - 1) / 2) * colW, ty = CY + (r - (rows - 1) / 2) * rowH;
        var sc = Math.max(0.7, Math.min(colW * 0.94 / s.box.w, rowH * 0.94 / s.box.h, 2.1));
        res[idx] = { x: tx - s.c[0], y: ty - s.c[1], sc: sc, rot: ((idx * 37) % 7 - 3) * 0.7 };
      });
    }
    return res;
  }

  // ---------- 타임라인 ----------
  var tl = null, isOpen = false, idle = null;
  function build() {
    if (tl) { tl.progress(0).kill(); tl = null; }
    var T = targets(), D = reduce ? 0.001 : 1;
    shards.forEach(function (s) { gsap.set(s.el, { x: 0, y: 0, rotation: 0, scale: 1, transformOrigin: s.c[0] + "px " + s.c[1] + "px" }); gsap.set(s.tex, { opacity: 1 }); gsap.set(s.work, { opacity: 0 }); });
    cracks.forEach(function (p) { var L = p.getTotalLength(); p.style.strokeDasharray = L; p.style.strokeDashoffset = L; p.style.opacity = 0; });
    cb.forEach(function (o) { o.p = 0; });
    var far = Math.max(innerWidth, innerHeight) / curScale * 1.1;
    drawCables();

    tl = gsap.timeline({
      paused: true,
      onComplete: function () { root.classList.add("open"); shards.forEach(function (s) { if (s.el.href) s.el.tabIndex = 0; }); },
      onReverseComplete: function () { root.classList.remove("open"); hit.tabIndex = 0; hit.focus({ preventScroll: true }); }
    });
    tl.set(shardsBox, { autoAlpha: 1 }, 0);
    tl.to(img, { autoAlpha: 0, duration: 0.25 * D }, 0.04 * D);
    // 1) 카라비너가 당겨져 케이블이 팽팽해지고 돌이 떨린다
    cb.forEach(function (o) { tl.to([o.g, o.line], { opacity: 1, duration: 0.15 * D }, 0); tl.to(o, { p: 26, duration: 0.55 * D, ease: "power2.in", onUpdate: drawCables }, 0); });
    if (!reduce) tl.to(inner, { x: "+=3", y: "-=2", duration: 0.045, repeat: 11, yoyo: true, ease: "none" }, 0.05);
    tl.to(cracks, { opacity: 1, strokeDashoffset: 0, duration: 0.5 * D, ease: "power1.out", stagger: 0.04 * D }, 0.12 * D);
    // 2) 조각이 사방으로 터지듯 벌어졌다가 자리를 잡는다
    shards.forEach(function (s, i) {
      var t = T[i], dx = s.c[0] - CX, dy = s.c[1] - CY, d = Math.hypot(dx, dy) || 1;
      tl.to(s.el, { x: dx / d * 80, y: dy / d * 80, rotation: (i % 2 ? 1 : -1) * (6 + i * 1.5), duration: 0.38 * D, ease: "power3.out" }, 0.62 * D);
      tl.to(s.el, { x: t.x, y: t.y, scale: t.sc, rotation: t.rot, duration: 0.9 * D, ease: "power3.inOut" }, 1.0 * D);
    });
    tl.to(cracks, { opacity: 0, duration: 0.4 * D }, 1.0 * D);
    cb.forEach(function (o) {
      tl.to(o, { p: far, duration: 1.0 * D, ease: "power3.out", onUpdate: drawCables }, 0.62 * D);
      tl.to([o.g, o.line], { opacity: 0, duration: 0.35 * D }, 1.25 * D);
    });
    // 3) 돌의 겉면이 작업 이미지로 바뀐다
    tl.to(shards.filter(function (s) { return s.w.href; }).map(function (s) { return s.tex; }), { opacity: 0, duration: 0.6 * D }, 1.2 * D);
    tl.to(shards.map(function (s) { return s.work; }), { opacity: 1, duration: 0.6 * D, stagger: 0.07 * D }, 1.25 * D);
    tl.to([allLink, resetBtn], { autoAlpha: 1, duration: 0.4 * D }, 1.9 * D);
    tl.timeScale(1);
    if (isOpen) tl.progress(1);
  }

  function open() {
    if (isOpen) return;
    isOpen = true;
    if (idle) idle.pause();
    hit.tabIndex = -1;
    hide();
    tl.timeScale(1).play();
  }
  function close() {
    if (!isOpen) return;
    isOpen = false;
    root.classList.remove("open");
    shards.forEach(function (s) { s.el.tabIndex = -1; });
    gsap.to([allLink, resetBtn], { autoAlpha: 0, duration: 0.2 });
    tl.timeScale(1.6).reverse();
    gsap.to(img, { autoAlpha: 1, duration: 0.3, delay: tl.duration() / 1.6 - 0.2 });
    if (idle) idle.resume();
  }

  // ---------- 커서 말풍선 ----------
  var qx = null, qy = null;
  function show() { if (!tag || !window.gsap) return; gsap.to(tag, { opacity: 1, duration: 0.2 }); }
  function hide() { if (!tag || !window.gsap) return; gsap.to(tag, { opacity: 0, duration: 0.2 }); }

  // ---------- 시작 ----------
  function sampleBg() {
    try {
      var c = document.createElement("canvas"), s = 16; c.width = s; c.height = s;
      var x = c.getContext("2d"); x.drawImage(img, 0, 0, s, s);
      var R = [], G = [], B = [];
      for (var i = 2; i < s - 2; i++) {          // 가장자리 안쪽 띠의 중앙값 (돌과 케이블이 걸친 칸은 평균을 끌어내리므로 중앙값)
        [[i, 1], [i, s - 2], [1, i], [s - 2, i]].forEach(function (p) { var d = x.getImageData(p[0], p[1], 1, 1).data; R.push(d[0]); G.push(d[1]); B.push(d[2]); });
      }
      var med = function (a) { a.sort(function (u, v) { return u - v; }); return a[Math.floor(a.length * 0.65)]; };
      root.style.setProperty("--stone-bg", "rgb(" + med(R) + "," + med(G) + "," + med(B) + ")");
    } catch (e) { /* file:// 등에서는 기본 색 사용 */ }
  }
  if (img.complete) sampleBg(); else img.addEventListener("load", sampleBg);

  if (!window.gsap) {
    // 라이브러리가 없으면 조각 대신 바로 Works 로 이동
    hit.addEventListener("click", function () { location.href = "works.html"; });
    return;
  }

  layout();
  build();
  if (!reduce) idle = gsap.to(inner, { rotation: 0.6, y: 6, duration: 5, ease: "sine.inOut", yoyo: true, repeat: -1 });

  hit.addEventListener("click", open);
  hit.addEventListener("mouseenter", show);
  hit.addEventListener("mouseleave", hide);
  hit.addEventListener("mousemove", function (e) {
    if (!tag) return;
    if (!qx) { qx = gsap.quickTo(tag, "x", { duration: 0.25, ease: "power3" }); qy = gsap.quickTo(tag, "y", { duration: 0.25, ease: "power3" }); }
    qx(e.clientX + 18); qy(e.clientY + 14);
  });
  resetBtn.addEventListener("click", close);
  addEventListener("keydown", function (e) { if (e.key === "Escape" && isOpen) close(); });

  var rt;
  addEventListener("resize", function () {
    clearTimeout(rt);
    rt = setTimeout(function () { layout(); build(); }, 150);
  });

  // 디버깅/미리보기용: ?stone=open 이면 바로 열린 상태로 시작
  if (/[?&]stone=open/.test(location.search)) { isOpen = true; build(); tl.progress(1); root.classList.add("open"); gsap.set(img, { autoAlpha: 0 }); }
})();
