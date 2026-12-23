// Al inicio sale una sola mosca. Madriguera: cada toque suelta una mosca de otra especie, hasta un límite. También salen las moscas marcadas con data-m al tocarlas.
// Vuelan hacia el cursor y lo golpean por turnos; al pasar sobre ellas sale la mira y un clic las mata. En el celular se matan tocándolas. Solas se van.
// Nunca tapan enlaces ni botones. Con menos movimiento no se activa nada. Cuadros: FMR-Promo/fuente/mob_web.py
(function () {
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  var COL = 7, N = 14, FILA = { mueve: 0, pega: 2, muere: 4 }, FPS = { mueve: 20, pega: 20, muere: 20 };   // hojas de 7 columnas; 14 cuadros por movimiento
  var BOCA = [[.143, .832], [.792, .446]], ALTA = { kamikaze: 1, salivex: 1, bombardera: 1, iman: 1, prisma: 1, hifera: 1 };   // dónde queda la mosca al salir de cada agujero
  var GRANDE = { prisma: 1.4, iman: 1.3, pelotera: 1.3 };
  var INTER = 'a,button,video[controls],input,dialog,summary', VIDA = 24000;
  var tacto = matchMedia('(pointer:coarse)').matches, T = tacto ? 104 : 128, MAX = tacto ? 4 : 6;
  var vivas = [], saliendo = 0, cuenta = 0, corre = false, ant = 0, px = innerWidth / 2, py = innerHeight / 2, raton = false, ocupado = false, turno = null, sigTurno = 0, cache = {};

  function svg(s) { return 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" ' + s + '</svg>') + '")'; }
  var css = document.createElement('style');
  css.textContent = '.mosca-c,.mosca-s{position:fixed;left:0;top:0;pointer-events:none;will-change:transform}' +
    '.mosca-c{z-index:60;width:' + T + 'px;height:' + T + 'px;background:0 0/700% 600%;filter:drop-shadow(0 12px 8px rgba(0,0,0,.45));cursor:' +
    svg('width="52" height="52" fill="none"><g stroke="#000" stroke-width="7" opacity=".6"><circle cx="26" cy="26" r="16"/><path d="M26 2v14M26 36v14M2 26h14M36 26h14"/></g><g stroke="#ff3b2f" stroke-width="3.5"><circle cx="26" cy="26" r="16"/><path d="M26 2v14M26 36v14M2 26h14M36 26h14"/></g><circle cx="26" cy="26" r="2.5" fill="#ff3b2f"/>') + ' 26 26,crosshair}' +
    '.mosca-s{z-index:59;width:190px;height:190px;margin:-95px}.mosca-s i{display:block;width:100%;height:100%;background:center/contain no-repeat}' +
    '.mosca-s.mancha i{background-image:url(img/mosca-mancha.webp);animation:mosca-mancha 1.5s cubic-bezier(.2,.8,.2,1) both}' +
    '.mosca-s.golpe{width:70px;height:70px;margin:-35px}.mosca-s.golpe i{background-image:' +
    svg('viewBox="0 0 70 70"><path d="M35 2l7 19 18-10-9 18 18 6-18 7 9 18-18-9-7 18-7-18-18 9 9-18L1 35l18-6-9-18 18 10z" fill="#f2c832" stroke="#2a1202" stroke-width="3" stroke-linejoin="round"/>') + ';animation:mosca-golpe .32s ease-out both}' +
    '@keyframes mosca-mancha{0%{transform:scale(.2)}14%{transform:scale(1.08)}22%,60%{transform:none;opacity:1}100%{transform:translateY(26px);opacity:0}}' +
    '@keyframes mosca-golpe{from{transform:scale(.3) rotate(-20deg)}60%{transform:scale(1.1);opacity:1}to{transform:scale(1);opacity:0}}' +
    '.madriguera i{position:absolute;inset:0;background:0 0/700% 200%;pointer-events:none}' +
    '[data-m]{cursor:pointer}[data-m].fuera{opacity:.12;transition:opacity .2s}';
  document.head.appendChild(css);

  function carga(f) { return cache[f] || (cache[f] = new Promise(function (ok) { var i = new Image(); i.onload = function () { (i.decode ? i.decode() : Promise.resolve()).then(ok, ok); }; i.onerror = function () { cache[f] = null; ok(false); }; i.src = 'img/mob/' + f + '.webp'; })); }
  function cuadro(el, fila, n, filas) { el.style.backgroundPosition = (n % COL) / (COL - 1) * 100 + '% ' + (fila + Math.floor(n / COL)) / (filas - 1) * 100 + '%'; }
  function efecto(clase, a, b) { var s = document.createElement('div'); s.className = 'mosca-s ' + clase; s.setAttribute('aria-hidden', 'true'); s.style.transform = 'translate(' + a + 'px,' + b + 'px)'; s.appendChild(document.createElement('i')); document.body.appendChild(s); setTimeout(function () { s.remove(); }, 1600); }
  function lleno() { return vivas.length + saliendo >= MAX; }

  function suelta(k, x, y, escala, mira, alIrse) {
    var el = document.createElement('div'), t = performance.now(), m = { k: k, el: el, x: x, y: y, vx: 0, vy: -120, e: escala, est: 'mueve', desde: t, nace: t, mira: mira, fase: (cuenta++ * 2.4) % 6.3, radio: .85 + cuenta % 3 * .3, meta: 0, mx: x, my: y, revisa: 0, sobre: false, fin: alIrse };
    el.className = 'mosca-c'; el.setAttribute('aria-hidden', 'true'); el.style.backgroundImage = 'url(img/mob/hoja-' + k + '.webp)';
    el.addEventListener('pointerenter', function (e) { m.sobre = e.pointerType !== 'touch'; });
    el.addEventListener('pointerleave', function () { m.sobre = false; });
    el.addEventListener('pointerdown', function (e) { if (e.pointerType === 'mouse' && e.button === 0) { e.preventDefault(); mata(m); } });
    el.addEventListener('click', function () { mata(m); });   // con el dedo: solo un toque, no al desplazar la página
    document.body.appendChild(el); vivas.push(m); if (sigTurno < t + 900) sigTurno = t + 900;
    if (!corre) { corre = true; ant = t; requestAnimationFrame(paso); }
  }
  function mata(m) { if (m.est === 'muere') return; if (turno === m) turno = null; m.est = 'muere'; m.desde = performance.now(); m.el.style.pointerEvents = 'none'; efecto('mancha', m.x, m.y); }
  function quita(m) { if (turno === m) turno = null; m.el.remove(); vivas.splice(vivas.indexOf(m), 1); if (m.fin) m.fin(); avisa(); }
  function estado(m, e, t) { if (m.est !== e) { m.est = e; m.desde = t; } }

  addEventListener('pointermove', function (e) { if (e.pointerType === 'touch') return; raton = true; px = e.clientX; py = e.clientY; if (!e.target.classList || !e.target.classList.contains('mosca-c')) ocupado = !!(e.target.closest && e.target.closest(INTER)); }, { passive: true });
  document.documentElement.addEventListener('pointerleave', function () { raton = false; });

  function paso(t) {
    if (!vivas.length) { corre = false; return; }
    requestAnimationFrame(paso);
    var dt = Math.min(.05, (t - ant) / 1000); ant = t;
    if (!turno && t > sigTurno && !(raton && ocupado)) {   // ataca una a la vez
      var listas = vivas.filter(function (m) { return m.est === 'mueve' && !m.sobre && t - m.nace > 900 && t - m.nace < VIDA; });
      if (listas.length) { turno = listas[Math.floor(Math.random() * listas.length)]; turno.ataque = t; if (!raton) { turno.mx = innerWidth * (.15 + Math.random() * .7); turno.my = innerHeight * (.2 + Math.random() * .6); } }
    }
    vivas.slice().forEach(function (m) {
      var n = Math.floor((t - m.desde) / 1000 * FPS[m.est]), ataca = turno === m;
      if (m.est === 'muere') { m.vy += 1500 * dt; m.y += m.vy * dt * .5; if (n >= N) return quita(m); }
      else {
        var seVa = t - m.nace > VIDA, ox, oy, a = m.fase + t / 1000 * 1.05, r = (ocupado ? 220 : 150) * m.radio;
        if (seVa) { if (ataca) turno = null; ox = m.x + m.mira * 300; oy = -T * 3; if (m.y < -T) return quita(m); }
        else if (ataca) {
          ox = raton ? px : m.mx; oy = raton ? py : m.my;
          if (raton && ocupado || t - m.ataque > 1700) { turno = null; sigTurno = t + 900; }
          else if (Math.hypot(ox - m.x, oy - m.y) < 34) { efecto('golpe', ox, oy); turno = null; sigTurno = t + 1300 + Math.random() * 1500; if (m.k === 'kamikaze') return mata(m); m.vx = (m.x < ox ? -1 : 1) * 620; m.vy = -420; }
        } else if (raton) { ox = px + Math.cos(a) * r; oy = py - 30 + Math.sin(a * 1.6) * r * .7; }
        else { if (t > m.meta) { m.meta = t + 2200 + Math.random() * 2400; m.mx = innerWidth * (.12 + Math.random() * .76); m.my = innerHeight * (.14 + Math.random() * .7); } ox = m.mx + Math.sin(t / 420 + m.fase) * 26; oy = m.my + Math.cos(t / 310 + m.fase) * 18; }
        if (!seVa) { ox = Math.max(T * .4, Math.min(innerWidth - T * .4, ox)); oy = Math.max(T * .4, Math.min(innerHeight - T * .4, oy)); }
        estado(m, turno === m && Math.hypot(ox - m.x, oy - m.y) < 260 ? 'pega' : 'mueve', t);
        var fuerza = ataca ? 34 : 9, roce = Math.exp(-dt * (m.sobre ? 14 : ataca ? 6 : 4.2));
        m.vx = (m.vx + (ox - m.x) * fuerza * dt) * roce; m.vy = (m.vy + (oy - m.y) * fuerza * dt) * roce; m.x += m.vx * dt; m.y += m.vy * dt; m.e += ((GRANDE[m.k] || 1) - m.e) * Math.min(1, dt * 5);
        var hacia = raton && !seVa ? px - m.x : m.vx; if (Math.abs(hacia) > 24) m.mira = hacia < 0 ? -1 : 1;
        if (t > m.revisa) { m.revisa = t + 90; var libre = !document.elementsFromPoint(m.x, m.y).concat(m.sobre ? document.elementsFromPoint(px, py) : []).some(function (e) { return e.closest(INTER); }); m.el.style.pointerEvents = libre ? 'auto' : 'none'; if (!libre) m.sobre = false; }   // si tiene un enlace o botón debajo, deja pasar el clic
      }
      n = Math.floor((t - m.desde) / 1000 * FPS[m.est]); cuadro(m.el, FILA[m.est], m.est === 'muere' ? Math.min(n, N - 1) : n % N, 6);
      m.el.style.transform = 'translate(' + (m.x - T / 2) + 'px,' + (m.y - T / 2) + 'px) rotate(' + Math.max(-16, Math.min(16, m.vx * .03)) + 'deg) scale(' + m.mira * m.e + ',' + m.e + ')';
    });
  }

  // una sola mosca de bienvenida por visita; las demás salen de la madriguera
  addEventListener('load', function () { setTimeout(function () { carga('hoja-mosca').then(function (r) { if (r !== false && !vivas.length && !document.hidden) suelta('mosca', innerWidth + T, innerHeight * .3, 1, -1); }); }, 2500); });

  var nido = document.querySelector('.madriguera'), nota = document.querySelector('.madriguera-nota'), texto = nota && nota.textContent;
  function avisa() { if (nota) { var s = lleno() ? 'Ya no caben más. Mata una para que salga otra.' : texto; if (nota.textContent !== s) nota.textContent = s; } }
  if (nido) {
    var orden = nido.dataset.moscas.split(','), sig = 0; nido.disabled = false;
    var prepara = function (i) { var k = orden[i % orden.length]; carga('sale-' + k); carga('hoja-' + k); };
    new IntersectionObserver(function (e, o) { if (e[0].isIntersecting) { o.disconnect(); prepara(0); prepara(1); prepara(2); } }, { rootMargin: '300px' }).observe(nido);
    nido.addEventListener('click', function () {
      nido.animate([{ transform: 'none' }, { transform: 'scale(1.05,.93)' }, { transform: 'scale(.97,1.05)' }, { transform: 'none' }], { duration: 360, easing: 'ease-out' });
      if (lleno()) return avisa();
      var k = orden[sig++ % orden.length]; saliendo++; avisa(); prepara(sig); prepara(sig + 1); prepara(sig + 2);
      Promise.all([carga('sale-' + k), carga('hoja-' + k)]).then(function (r) {
        if (r[0] === false || r[1] === false) { saliendo--; return avisa(); }
        var i = document.createElement('i'), t0 = performance.now(); i.style.backgroundImage = 'url(img/mob/sale-' + k + '.webp)'; nido.appendChild(i);
        (function sale(t) {
          var n = Math.max(0, Math.floor((t - t0) / 1000 * 17));
          if (n < N) { cuadro(i, 0, n, 2); return requestAnimationFrame(sale); }
          var b = nido.getBoundingClientRect(), f = BOCA[ALTA[k] || 0]; i.remove(); saliendo--; suelta(k, b.left + b.width * f[0], b.top + b.height * f[1], b.width * .3636 / T, 1);
        })(t0);
      });
    });
  }
  document.querySelectorAll('[data-m]').forEach(function (img) {
    var k = img.dataset.m, nombre = img.dataset.nombre || img.alt; img.setAttribute('role', 'button'); img.tabIndex = 0; img.setAttribute('aria-label', 'Soltar: ' + nombre);
    function sale() {
      if (img.classList.contains('fuera') || lleno()) return; img.classList.add('fuera'); saliendo++;
      carga('hoja-' + k).then(function (r) {
        saliendo--; if (r === false) return img.classList.remove('fuera');
        var b = img.getBoundingClientRect(); suelta(k, b.left + b.width / 2, b.top + b.height / 2, Math.min(b.width, b.height) * 1.5 / T, -1, function () { img.classList.remove('fuera'); }); avisa();
      });
    }
    img.addEventListener('pointerenter', function () { carga('hoja-' + k); }); img.addEventListener('click', sale);
    img.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); sale(); } });
  });
})();
