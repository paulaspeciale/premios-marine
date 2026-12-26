(function () {
  var CATS = [];
  var N = 0;
  var CANCION = "";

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
          winner: c.ganador || "",
          winnerSrc: c.videoGanador || "",
          count: c.cantidadNominados != null ? c.cantidadNominados : c.nominados.length,
          cands: c.nominados.map(function (n) {
            return { name: n.nombre, desc: /^\s*bre[vb]e descripci[oó]n/i.test(n.descripcion || "") ? "" : n.descripcion || "", src: n.video || "", fmt: n.formato || "vertical" };
          })
        };
      });
      N = CATS.length;
      CANCION = data.cancion || "";
      start();
    })
    .catch(function () {
      document.getElementById("stage").innerHTML =
        '<p class="error">No se pudo cargar categorias.json. Abre el sitio desde un servidor local (por ejemplo: python3 -m http.server) y no directamente como archivo.</p>';
    });

  function start() {
  var icon = '<svg aria-hidden="true" focusable="false" viewBox="0 0 64 64" fill="none" stroke="#0e0e10" stroke-width="3" stroke-linejoin="round"><path d="M32 6l7 16 17 2-13 11 4 17-15-9-15 9 4-17L8 24l17-2z"/></svg>';

  // Corona de laurel: dos ramas en espejo, con las hojas repartidas sobre un arco.
  function laurel() {
    var leaf = "M0 0C4 -6 12 -6 18 0C12 6 4 6 0 0Z", rama = "";
    for (var k = 0; k < 8; k++) {
      var deg = 108 + k * 18, a = deg * Math.PI / 180;
      var x = (80 + 52 * Math.cos(a)).toFixed(1), y = (68 + 52 * Math.sin(a)).toFixed(1);
      var s = (1 - k * 0.04).toFixed(2);
      [deg + 90 - 38, deg + 90 + 38].forEach(function (r) {
        rama += '<path d="' + leaf + '" transform="translate(' + x + ' ' + y + ') rotate(' + r + ') scale(' + s + ')"/>';
      });
    }
    rama += '<path d="M80 120C47 122 27 97 28 68C28 46 39 29 55 21" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/>';
    return '<svg class="laurel" viewBox="0 0 160 132" fill="currentColor" aria-hidden="true" focusable="false">' +
      '<g>' + rama + '</g><g transform="matrix(-1 0 0 1 160 0)">' + rama + '</g></svg>';
  }

  // ---------- CARRUSEL ----------
  var stage = document.getElementById("stage");
  var dots = document.getElementById("dots");
  var lname = document.getElementById("lname");
  var cur = 0, timer, cards = [], paused = false, touchX = null;
  var pauseBtn = document.getElementById("pause");

  CATS.forEach(function (c, i) {
    var b = document.createElement("button");
    b.className = "card";
    b.type = "button";
    b.innerHTML = '<div class="wreath">' + laurel() + icon + '<strong>' + c.count + '</strong></div><span' +
      (c.name.length > 30 ? ' class="long"' : '') + '>' + c.name + '</span>';
    b.setAttribute("aria-label", c.name + ", " + c.count + " nominados");
    b.addEventListener("click", function () {
      if (i === cur) location.hash = c.id; else go(i);
    });
    stage.appendChild(b);
    cards.push(b);

    var d = document.createElement("button");
    d.type = "button";
    d.setAttribute("aria-label", "Ir a " + c.name);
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
      el.setAttribute("aria-hidden", a > 2);
      el.tabIndex = o === 0 ? 0 : -1;
    });
    [].forEach.call(dots.children, function (d, i) { d.classList.toggle("on", i === cur);
      if (i === cur) d.setAttribute("aria-current", "true"); else d.removeAttribute("aria-current");
    });
    lname.textContent = CATS[cur].name;
  }

  function go(i) {
    var onCard = cards.indexOf(document.activeElement) > -1;
    cur = (i + N) % N;
    lname.setAttribute("aria-live", "polite"); // solo anuncia cambios pedidos por la persona
    render();
    if (onCard) cards[cur].focus({ preventScroll: true });
    auto();
  }

  function auto() {
    clearInterval(timer);
    if (paused || stage.querySelector(":focus-visible")) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    timer = setInterval(function () { lname.setAttribute("aria-live", "off"); cur = (cur + 1) % N; render(); }, 3200);
  }

  document.getElementById("prev").onclick = function () { go(cur - 1); };
  document.getElementById("next").onclick = function () { go(cur + 1); };
  stage.addEventListener("mouseenter", function () { clearInterval(timer); });
  stage.addEventListener("mouseleave", auto);
  stage.addEventListener("focusin", function (e) { if (e.target.matches(":focus-visible")) clearInterval(timer); });
  stage.addEventListener("focusout", function () { setTimeout(auto); });
  // Deslizar con el dedo
  stage.addEventListener("touchstart", function (e) { touchX = e.touches[0].clientX; }, { passive: true });
  stage.addEventListener("touchend", function (e) {
    var dx = e.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 40) go(cur + (dx < 0 ? 1 : -1));
  }, { passive: true });
  pauseBtn.hidden = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  pauseBtn.onclick = function () {
    paused = !paused;
    pauseBtn.textContent = paused ? "Reanudar carrusel" : "Pausar carrusel";
    auto();
  };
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

    player.classList.remove("full");
    player.innerHTML = "";
    if (p.src && play) return playVideo(p);
    var v = document.createElement("button");
    v.className = "vid";
    v.setAttribute("aria-label", p.src ? "Reproducir video de " + p.name : "Video de " + p.name + " próximamente");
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
      el.setAttribute("aria-label", "Video de " + p.name);
      el.src = p.src; el.controls = true; el.autoplay = true; el.playsInline = true;
    }
    player.innerHTML = "";
    player.appendChild(el);

    // Pantalla completa mientras se reproduce; al terminar vuelve a la página.
    var salir = function () {
      var actual = document.fullscreenElement || document.webkitFullscreenElement;
      if (actual === player) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    };
    var entrar = player.requestFullscreen || player.webkitRequestFullscreen;
    if (entrar) {
      var r = entrar.call(player);
      if (r && r.catch) r.catch(function () {});
    } else if (id) { // iPhone con Drive
      player.classList.add("full");
    } else if (el.webkitEnterFullscreen) { // iPhone
      el.addEventListener("loadedmetadata", function () { el.webkitEnterFullscreen(); });
    }
    if (id) { // Drive no avisa cuando termina: botón para volver
      var x = document.createElement("button");
      x.type = "button"; x.className = "salir"; x.textContent = "✕ Volver";
      x.onclick = function () { salir(); select(sel, false); };
      player.appendChild(x);
    } else {
      el.addEventListener("ended", function () {
        if (el.webkitDisplayingFullscreen) el.webkitExitFullscreen();
        salir();
        select(sel, false);
      });
    }
  }

  // Enlaces circulares: la categoría 1 lleva a la 11 (anterior) y a la 2 (siguiente).
  function catLinks(c) {
    var i = CATS.indexOf(c);
    var prev = CATS[(i - 1 + N) % N], next = CATS[(i + 1) % N];
    var a = document.getElementById("catPrev"), b = document.getElementById("catNext");
    a.href = "#" + prev.id; a.textContent = "‹ " + prev.name;
    b.href = "#" + next.id; b.textContent = next.name + " ›";
  }

  // Reproductor de la página principal. Se quita al salir para que no suene sobre los videos.
  function music(on) {
    var box = document.getElementById("music");
    if (!box) return;
    if (!on) { box.innerHTML = ""; return; }
    if (box.firstChild) return;
    var id = driveId(CANCION);
    if (!id) { box.textContent = "Canción próximamente"; return; }
    var f = document.createElement("iframe");
    f.src = "https://drive.google.com/file/d/" + id + "/preview";
    f.title = "Canción de la gala";
    f.allow = "autoplay";
    box.appendChild(f);
  }

  function showCat(c) {
    currentCat = c;
    catLinks(c);
    document.getElementById("ctitle").textContent = c.name;
    thumbs.innerHTML = "";
    c.cands.forEach(function (p, i) {
      var b = document.createElement("button");
      b.className = "thumb";
      b.type = "button";
      b.textContent = p.name;
      b.onclick = function () { select(i, true); };
      thumbs.appendChild(b);
    });
    var solo = !c.cands.length;
    player.hidden = solo;
    document.querySelector("#cat .strip").hidden = solo;
    if (solo) {
      document.getElementById("pname").textContent = "";
      document.getElementById("pdesc").textContent = "";
    } else select(0, false);
  }

  document.getElementById("tprev").onclick = function () { select(sel - 1, true); };
  document.getElementById("tnext").onclick = function () { select(sel + 1, true); };
  document.addEventListener("keydown", function (e) {
    if (!currentCat || !currentCat.cands.length || !modal.hidden || e.target.tagName === "VIDEO") return;
    if (!document.getElementById("cat").classList.contains("on")) return;
    if (e.key === "ArrowLeft") select(sel - 1, true);
    else if (e.key === "ArrowRight") select(sel + 1, true);
  });

  // ---------- MODAL DEL GANADOR ----------
  var modal = document.getElementById("modal");
  var winnerBtn = document.getElementById("winnerBtn");

  // Mientras el modal está abierto, el resto de la página no recibe foco.
  function lock(on) {
    [].forEach.call(document.querySelectorAll("body > header, body > main, body > footer, .skip"), function (el) { el.inert = on; });
  }

  var mvideo = document.getElementById("mvideo");

  // Palabras de un texto, sin mayúsculas, tildes ni signos.
  function palabras(s) {
    return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").split(/[^a-z0-9]+/).filter(Boolean);
  }

  // Video del ganador: "videoGanador" si está en el JSON; si no, el del nominado que coincide.
  function winnerVideo(c) {
    if (c.winnerSrc) return c.winnerSrc;
    var w = palabras(c.winner);
    if (!w.length) return "";
    var iguales = c.cands.filter(function (p) { return palabras(p.name).join(" ") === w.join(" "); });
    // Admite nombres abreviados ("Cheba"), siempre que coincida un solo nominado.
    if (!iguales.length) iguales = c.cands.filter(function (p) {
      var n = palabras(p.name);
      return w.every(function (x) { return n.indexOf(x) > -1; });
    });
    return iguales.length === 1 ? iguales[0].src : "";
  }

  function showWinnerVideo(c) {
    var src = winnerVideo(c), id = driveId(src), el;
    mvideo.innerHTML = "";
    mvideo.hidden = !src;
    mvideo.parentNode.classList.toggle("con-video", !!src);
    if (!src) return;
    if (id) {
      el = document.createElement("iframe");
      el.src = "https://drive.google.com/file/d/" + id + "/preview";
      el.allow = "autoplay; fullscreen";
      el.allowFullscreen = true;
      el.title = "Video del ganador: " + c.winner;
    } else {
      el = document.createElement("video");
      el.src = src; el.controls = true; el.autoplay = true; el.playsInline = true;
      el.setAttribute("aria-label", "Video del ganador: " + c.winner);
    }
    mvideo.appendChild(el);
  }

  function openModal() {
    if (!currentCat) return;
    var playing = player.querySelector("video");
    if (playing) playing.pause();
    if (player.querySelector("iframe")) select(sel, false); // un iframe no se puede pausar: se quita
    document.getElementById("mcat").textContent = currentCat.name;
    document.getElementById("mname").textContent = currentCat.winner || "Por anunciar";
    showWinnerVideo(currentCat);
    modal.hidden = false;
    lock(true);
    document.getElementById("mclose").focus();
    startConfetti();
  }
  function closeModal() {
    stopConfetti();
    mvideo.innerHTML = ""; // corta el video al cerrar
    modal.hidden = true;
    lock(false);
    winnerBtn.focus();
  }
  // ---------- CONFETI ----------
  var cv = document.getElementById("confetti"), cx = cv.getContext("2d");
  var bits = [], raf = null, spawnUntil = 0, last = 0;
  var VELOCIDAD = 1.8; // 1 = como antes; más alto = confeti más rápido
  var COLORS = ["#d7c9ec", "#b79ddc", "#b79ddc", "#7a3ba9", "#ffffff", "#b79ddc"];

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
  function route(e) {
    if (location.hash === "#cats") return; // enlace para saltar a las categorías
    stopConfetti();
    lock(false);
    modal.hidden = true;
    document.getElementById("mvideo").innerHTML = "";
    player.classList.remove("full");
    player.innerHTML = "";   // corta el video al cambiar de página
    var h = location.hash.slice(1);
    var c = CATS.filter(function (x) { return x.id === h; })[0];
    document.getElementById("home").classList.toggle("on", !c);
    document.getElementById("cat").classList.toggle("on", !!c);
    window.scrollTo(0, 0);
    music(!c);
    if (c) { showCat(c); clearInterval(timer); } else { auto(); }
    document.title = (c ? c.name + " · " : "") + "Premios Marine 2026";
    if (e) (c ? document.getElementById("ctitle") : cards[cur]).focus({ preventScroll: true });
  }
  window.addEventListener("hashchange", route);
  document.querySelector(".skip").onclick = function (e) {
    e.preventDefault();
    if (location.hash && location.hash !== "#inicio") location.hash = "inicio";
    setTimeout(function () {
      var h = document.getElementById("cats");
      h.scrollIntoView(); h.focus({ preventScroll: true });
    }, 50);
  };

  render();
  route();
  }
})();
