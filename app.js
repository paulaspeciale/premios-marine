(function () {
  var CATS = [];
  var N = 0;

  // Los datos viven en categorias.json (nombre, cantidadNominados, nominados y ganador).
  fetch("categorias.json")
    .then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    })
    .then(function (data) {
      CATS = data.categorias.map(function (c) {
        return {
          id: c.id,
          name: c.nombre,
          winner: c.ganador,
          count: c.cantidadNominados != null ? c.cantidadNominados : c.nominados.length,
          cands: c.nominados.map(function (n) {
            return { name: n.nombre, desc: n.descripcion || "", src: n.video || "", fmt: n.formato || "vertical" };
          })
        };
      });
      N = CATS.length;
      start();
    })
    .catch(function () {
      document.getElementById("stage").innerHTML =
        '<p class="error">No se pudo cargar categorias.json. Abre el sitio desde un servidor local (por ejemplo: python3 -m http.server) y no directamente como archivo.</p>';
    });

  function start() {
  var icon = '<svg viewBox="0 0 64 64" fill="none" stroke="#2a1d08" stroke-width="3" stroke-linejoin="round"><path d="M32 6l7 16 17 2-13 11 4 17-15-9-15 9 4-17L8 24l17-2z"/></svg>';

  // ---------- CARRUSEL ----------
  var stage = document.getElementById("stage");
  var dots = document.getElementById("dots");
  var lname = document.getElementById("lname");
  var cur = 0, timer, cards = [];

  CATS.forEach(function (c, i) {
    var b = document.createElement("button");
    b.className = "card";
    b.innerHTML = icon + "<span>" + c.name + "</span><small>" + c.count + " nominados</small>";
    b.addEventListener("click", function () {
      if (i === cur) location.hash = c.id; else go(i);
    });
    stage.appendChild(b);
    cards.push(b);

    var d = document.createElement("i");
    d.addEventListener("click", function () { go(i); });
    dots.appendChild(d);
  });

  function offset(i) {
    var o = (i - cur + N) % N;
    if (o > N / 2) o -= N;
    return o;
  }

  function render() {
    var gap = stage.clientWidth < 600 ? 120 : 200;
    cards.forEach(function (el, i) {
      var o = offset(i), a = Math.abs(o);
      el.style.transform = "translateX(" + (o * gap) + "px) translateZ(" + (-a * 80) + "px) rotateY(" + (-o * 12) + "deg) scale(" + (o === 0 ? 1.08 : 1) + ")";
      el.style.opacity = a > 2 ? 0 : 1 - a * 0.15;
      el.style.zIndex = 10 - a;
      el.style.pointerEvents = a > 2 ? "none" : "auto";
      el.classList.toggle("c", o === 0);
      el.tabIndex = o === 0 ? 0 : -1;
    });
    [].forEach.call(dots.children, function (d, i) { d.classList.toggle("on", i === cur); });
    lname.textContent = CATS[cur].name;
  }

  function go(i) { cur = (i + N) % N; render(); auto(); }

  function auto() {
    clearInterval(timer);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    timer = setInterval(function () { cur = (cur + 1) % N; render(); }, 3200);
  }

  document.getElementById("prev").onclick = function () { go(cur - 1); };
  document.getElementById("next").onclick = function () { go(cur + 1); };
  stage.addEventListener("mouseenter", function () { clearInterval(timer); });
  stage.addEventListener("mouseleave", auto);
  document.addEventListener("keydown", function (e) {
    if (!document.getElementById("home").classList.contains("on")) return;
    if (e.key === "ArrowLeft") go(cur - 1);
    else if (e.key === "ArrowRight") go(cur + 1);
  });
  window.addEventListener("resize", render);
  document.getElementById("start").onclick = function () {
    document.getElementById("cats").scrollIntoView({ behavior: "smooth" });
  };

  // ---------- PÁGINA DE CATEGORÍA ----------
  var currentCat = null, sel = 0;
  var player = document.getElementById("player");
  var thumbs = document.getElementById("thumbs");

  // Muestra el nominado i arriba. Con play=true el video arranca solo.
  function select(i, play) {
    var list = currentCat.cands;
    sel = (i + list.length) % list.length;
    var p = list[sel];
    document.getElementById("pname").textContent = p.name;
    document.getElementById("pdesc").textContent = p.desc;

    [].forEach.call(thumbs.children, function (t, n) {
      t.setAttribute("aria-pressed", n === sel);
    });
    // Centra la miniatura elegida sin mover la página.
    var t = thumbs.children[sel];
    thumbs.scrollTo({ left: t.offsetLeft - (thumbs.clientWidth - t.offsetWidth) / 2, behavior: "smooth" });

    player.innerHTML = "";
    if (p.src && play) return playVideo(p);
    var v = document.createElement("button");
    v.className = "vid";
    v.setAttribute("aria-label", "Reproducir video de " + p.name);
    v.innerHTML = '<span class="play"></span>' + (p.src ? "" : '<span class="soon">Video próximamente</span>');
    v.onclick = function () { if (p.src) playVideo(p); };
    player.appendChild(v);
  }

  // Los enlaces de Google Drive son páginas, no archivos de video: van en un iframe.
  function driveId(src) {
    var m = src.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:.*&)?id=)([\w-]+)/);
    return m && m[1];
  }

  function playVideo(p) {
    var id = driveId(p.src), el;
    if (id) {
      el = document.createElement("iframe");
      el.src = "https://drive.google.com/file/d/" + id + "/preview";
      el.title = "Video de " + p.name;
      el.allow = "autoplay; fullscreen";
      el.allowFullscreen = true;
    } else {
      el = document.createElement("video");
      el.src = p.src; el.controls = true; el.autoplay = true; el.playsInline = true;
    }
    player.innerHTML = "";
    player.appendChild(el);
  }

  function showCat(c) {
    currentCat = c;
    document.getElementById("ctitle").textContent = c.name;
    thumbs.innerHTML = "";
    c.cands.forEach(function (p, i) {
      var b = document.createElement("button");
      b.className = "thumb";
      b.textContent = p.name;
      b.onclick = function () { select(i, true); };
      thumbs.appendChild(b);
    });
    select(0, false);
  }

  document.getElementById("tprev").onclick = function () { select(sel - 1, true); };
  document.getElementById("tnext").onclick = function () { select(sel + 1, true); };
  document.addEventListener("keydown", function (e) {
    if (!currentCat || !modal.hidden || e.target.tagName === "VIDEO") return;
    if (!document.getElementById("cat").classList.contains("on")) return;
    if (e.key === "ArrowLeft") select(sel - 1, true);
    else if (e.key === "ArrowRight") select(sel + 1, true);
  });

  // ---------- MODAL DEL GANADOR ----------
  var modal = document.getElementById("modal");
  var winnerBtn = document.getElementById("winnerBtn");

  function openModal() {
    if (!currentCat) return;
    var playing = player.querySelector("video");
    if (playing) playing.pause();
    if (player.querySelector("iframe")) select(sel, false); // un iframe no se puede pausar: se quita
    document.getElementById("mcat").textContent = currentCat.name;
    document.getElementById("mname").textContent = currentCat.winner;
    modal.hidden = false;
    document.getElementById("mclose").focus();
    startConfetti();
  }
  function closeModal() {
    stopConfetti();
    modal.hidden = true;
    winnerBtn.focus();
  }
  // ---------- CONFETI ----------
  var cv = document.getElementById("confetti"), cx = cv.getContext("2d");
  var bits = [], raf = null, spawnUntil = 0, last = 0;
  var VELOCIDAD = 1.8; // 1 = como antes; más alto = confeti más rápido
  var COLORS = ["#f3dfae", "#d9b877", "#c99a4e", "#a9803f", "#ffffff", "#e9c98a"];

  function sizeCanvas() {
    var r = window.devicePixelRatio || 1;
    cv.width = cv.clientWidth * r;
    cv.height = cv.clientHeight * r;
    cx.setTransform(r, 0, 0, r, 0, 0);
  }
  function addBit(x, y, vx, vy) {
    bits.push({
      x: x, y: y, vx: vx, vy: vy,
      w: 6 + Math.random() * 6, h: 10 + Math.random() * 8,
      rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.35,
      c: COLORS[(Math.random() * COLORS.length) | 0],
      sway: Math.random() * 6.28
    });
  }
  function burst() {
    var W = cv.clientWidth, H = cv.clientHeight;
    for (var i = 0; i < 90; i++) {
      var a = -Math.PI / 2 + (Math.random() - 0.5) * 1.1, v = 9 + Math.random() * 9;
      addBit(0, H, Math.cos(a) * v * 0.7 + 3, Math.sin(a) * v);       // cañón izquierdo
      addBit(W, H, Math.cos(a) * v * 0.7 - 3, Math.sin(a) * v);       // cañón derecho
    }
  }
  function frame(t) {
    var W = cv.clientWidth, H = cv.clientHeight;
    cx.clearRect(0, 0, W, H);
    // Según el tiempo real, para que no vaya lento en equipos con pocos cuadros por segundo.
    var k = VELOCIDAD * (last ? Math.min(t - last, 50) / 16.7 : 1);
    last = t;
    if (t < spawnUntil && Math.random() < 0.6) {                      // lluvia suave desde arriba
      addBit(Math.random() * W, -12, (Math.random() - 0.5) * 2, 2 + Math.random() * 2);
    }
    bits = bits.filter(function (b) { return b.y < H + 30; });
    bits.forEach(function (b) {
      b.vy += 0.22 * k; b.vx *= Math.pow(0.985, k); b.vy *= Math.pow(0.985, k);
      b.sway += 0.08 * k; b.x += (b.vx + Math.sin(b.sway) * 0.8) * k; b.y += b.vy * k; b.rot += b.vr * k;
      cx.save();
      cx.translate(b.x, b.y); cx.rotate(b.rot);
      cx.scale(1, Math.abs(Math.cos(b.sway)) * 0.8 + 0.2);            // efecto de giro 3D
      cx.fillStyle = b.c; cx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h);
      cx.restore();
    });
    if (bits.length || t < spawnUntil) raf = requestAnimationFrame(frame); else raf = null;
  }
  function startConfetti() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    sizeCanvas(); bits = [];
    last = 0;
    burst();
    spawnUntil = performance.now() + 3500;
    if (!raf) raf = requestAnimationFrame(frame);
  }
  function stopConfetti() {
    if (raf) cancelAnimationFrame(raf);
    raf = null; bits = [];
    cx.clearRect(0, 0, cv.clientWidth, cv.clientHeight);
  }

  winnerBtn.onclick = openModal;
  document.getElementById("mclose").onclick = closeModal;
  modal.addEventListener("click", function (e) { if (e.target === modal) closeModal(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !modal.hidden) closeModal(); });

  document.getElementById("back").onclick = function () { location.hash = "inicio"; };

  // ---------- RUTAS (#categoria-N) ----------
  function route() {
    stopConfetti();
    modal.hidden = true;
    player.innerHTML = "";   // corta el video al cambiar de página
    var h = location.hash.slice(1);
    var c = CATS.filter(function (x) { return x.id === h; })[0];
    document.getElementById("home").classList.toggle("on", !c);
    document.getElementById("cat").classList.toggle("on", !!c);
    window.scrollTo(0, 0);
    if (c) { showCat(c); clearInterval(timer); } else { auto(); }
  }
  window.addEventListener("hashchange", route);

  render();
  route();
  }
})();
