/* ECLIPSE — comportamiento de la web
   Índice: estado del evento · utilidades · carga · textos y revelados · cursor y botones
           · cabecera y menú · cinta · tarjetas y ventana de detalle · semanas
           · estado (odómetros, puntos) · preguntas · inscripción · pie · bucle de scroll */
(() => {
  'use strict';

  /* ============================================================
     Configuración y estado del evento
     ============================================================ */
  const cfg = Object.assign({
    startDate: null, totalDays: 35, endpoint: '', alive: null, total: null,
    placeholderDots: 150, allowPreview: false
  }, window.ECLIPSE_CONFIG || {});

  const qs = new URLSearchParams(location.search);
  const isLocal = ['localhost', '127.0.0.1', '[::1]', ''].includes(location.hostname);
  const preview = isLocal || cfg.allowPreview;
  const demo = preview && qs.has('demo');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const start = cfg.startDate ? new Date(cfg.startDate) : null;
  const hasStart = start && !isNaN(start);
  const YEAR = cfg.year || 2027;

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const fmtDate = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'long' });
  const fmtTime = new Intl.DateTimeFormat('es-ES', { hour: '2-digit', minute: '2-digit' });
  const EASE_OUT = 'cubic-bezier(.23,1,.32,1)';
  const EASE_DRAWER = 'cubic-bezier(.32,.72,0,1)';

  // Los nombres de las fases son provisionales.
  const WEEKS = [
    { n: 1, name: 'Eclipse original', color: '#FFFFFF', tone: 'Blanco y negro',
      text: 'El mundo todavía se parece mucho al Minecraft vanilla, pero aparecen las primeras anomalías y las primeras señales de que algo está cambiando.' },
    { n: 2, name: 'Eclipse de hielo', color: '#55B9F2', tone: 'Azul',
      text: 'El frío, el hielo y las bajas temperaturas llegan al mundo.' },
    { n: 3, name: 'Eclipse del vacío', color: '#A66BE8', tone: 'Morado',
      text: 'Misterio, lo desconocido y anomalías ligadas al End y a fuerzas extrañas.' },
    { n: 4, name: 'Eclipse de sangre', color: '#E34B58', tone: 'Rojo',
      text: 'El mundo se vuelve agresivo y peligroso. La violencia deja de ser la excepción.' },
    { n: 5, name: 'Eclipse final', color: '#FFE27A', tone: 'Blanco luminoso con matices dorados',
      text: 'La culminación del fenómeno. La dificultad llega a su punto máximo y todas las influencias anteriores convergen antes del desafío final.' }
  ];

  function computeState() {
    const total = cfg.totalDays;
    let day = 0;
    if (preview && qs.has('dia')) day = clamp(parseInt(qs.get('dia'), 10) || 0, 0, total + 1);
    else if (preview && qs.has('semana')) {
      const w = clamp(parseInt(qs.get('semana'), 10) || 0, 0, 5);
      day = w <= 0 ? 0 : (w - 1) * 7 + 3;
    } else if (hasStart) {
      const ms = Date.now() - start.getTime();
      day = ms < 0 ? 0 : Math.floor(ms / 864e5) + 1;
    }
    const phase = day <= 0 ? 'pre' : day > total ? 'ended' : 'live';
    const week = phase === 'live' ? Math.min(5, Math.ceil(day / 7)) : phase === 'ended' ? 5 : 0;
    return { phase, day: phase === 'ended' ? total : Math.max(0, day), week };
  }
  let ev = computeState();
  document.documentElement.dataset.week = String(ev.phase === 'live' ? ev.week : 0);

  const stats = { applications: null, alive: cfg.alive, total: cfg.total, failed: false };
  const DEMO_KEY = 'eclipse_demo_apps';
  if (demo) {
    let extra = 0; try { extra = parseInt(localStorage.getItem(DEMO_KEY) || '0', 10) || 0; } catch (_) {}
    stats.applications = 128 + extra; stats.alive = 87; stats.total = 142;
    $('#demo-note').hidden = false;
  }

  /* ============================================================
     Bucle único de animación
     ============================================================ */
  const frameFns = [];
  const onFrame = fn => frameFns.push(fn);
  let lastY = scrollY, vel = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    if (document.hidden) return;
    const y = scrollY;
    vel += ((y - lastY) - vel) * 0.18;
    for (const fn of frameFns) fn(now, y, vel, y - lastY);
    lastY = y;
  }

  /* ============================================================
     Pantalla de carga
     ============================================================ */
  function runLoader() {
    return new Promise(resolve => {
      const el = $('#loader');
      let seen = null; try { seen = sessionStorage.getItem('ec-seen'); } catch (_) {}
      if (!el || seen || reduce) { if (el) el.remove(); resolve(); return; }
      const root = document.documentElement;
      root.style.overflow = 'hidden';
      const num = $('#loader-num'), fill = $('#loader-fill');
      const dur = 1500, t0 = performance.now();
      let finished = false;
      const finish = () => {
        if (finished) return; finished = true;
        root.style.overflow = '';
        try { sessionStorage.setItem('ec-seen', '1'); } catch (_) {}
        setTimeout(() => {
          el.classList.add('leave');
          setTimeout(resolve, 380);
          setTimeout(() => el.remove(), 1100);
        }, 180);
      };
      (function step(now) {
        const p = clamp((now - t0) / dur, 0, 1);
        const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
        num.textContent = Math.round(e * 100);
        fill.style.strokeDashoffset = String(100 - e * 100);
        el.style.setProperty('--p', e.toFixed(3));
        if (p < 1) requestAnimationFrame(step); else finish();
      })(t0);
      setTimeout(finish, 6000);
    });
  }

  /* ============================================================
     Textos y revelados
     ============================================================ */
  function splitWords(el) {
    const text = el.textContent.trim().replace(/\s+/g, ' ');
    el.setAttribute('aria-label', text);
    el.textContent = '';
    text.split(' ').forEach((word, i) => {
      const o = document.createElement('span'); o.className = 'w'; o.setAttribute('aria-hidden', 'true');
      const inn = document.createElement('span'); inn.className = 'wi'; inn.textContent = word;
      inn.style.setProperty('--i', Math.min(i, 12));
      o.appendChild(inn); el.appendChild(o); el.appendChild(document.createTextNode(' '));
    });
    el.classList.add('is-split');
  }
  $$('[data-split]').forEach(splitWords);

  // Titular principal letra a letra, con retardos que se acortan (ola orgánica)
  (function splitWordmark() {
    const wm = $('#wordmark');
    const text = wm.textContent.trim();
    const delays = [0, 0.07, 0.13, 0.18, 0.22, 0.25, 0.27];
    wm.setAttribute('aria-label', text);
    wm.textContent = '';
    [...text].forEach((c, i) => {
      const ch = document.createElement('span'); ch.className = 'ch'; ch.setAttribute('aria-hidden', 'true');
      const inn = document.createElement('span'); inn.className = 'chi'; inn.textContent = c;
      inn.style.setProperty('--dly', (delays[i] ?? 0.27) + 's');
      ch.appendChild(inn); wm.appendChild(ch);
    });
  })();

  // Las tarjetas con revelado "clip" empiezan recortadas a cero y el observador no las ve:
  // se observa su contenedor y, cuando entra en pantalla, se revelan todas.
  const clipGroups = new Map();
  const revealIO = new IntersectionObserver((entries) => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      const t = en.target;
      revealIO.unobserve(t);
      const kids = clipGroups.get(t) || [t];
      kids.forEach(k => {
        k.classList.add('in');
        if (k.matches('.card')) setTimeout(() => playDraw(k), 450 + (parseInt(getComputedStyle(k).getPropertyValue('--d')) || 0) * 110);
      });
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
  const observeReveals = () => {
    $$('[data-split], [data-reveal]').forEach(el => {
      if (el.classList.contains('in')) return;
      if (el.dataset.reveal === 'clip') {
        const parent = el.parentElement;
        if (!clipGroups.has(parent)) { clipGroups.set(parent, []); revealIO.observe(parent); }
        clipGroups.get(parent).push(el);
      } else revealIO.observe(el);
    });
  };

  /* ============================================================
     Cursor, botones magnéticos y relleno de botones
     ============================================================ */
  if (fine && !reduce) {
    const ring = $('#cursor'), label = $('#cursor-label');
    document.documentElement.classList.add('has-cursor');
    let x = -100, y = -100, tx = -100, ty = -100, sc = 1, tsc = 1;
    addEventListener('pointermove', e => { tx = e.clientX; ty = e.clientY; ring.classList.add('on'); }, { passive: true });
    document.addEventListener('pointerleave', () => ring.classList.remove('on'));
    document.addEventListener('pointerover', e => {
      const t = e.target.closest ? e.target : e.target.parentElement;
      if (!t) return;
      if (t.closest('input[type="text"], textarea')) { ring.classList.add('text'); label.classList.remove('on'); return; }
      ring.classList.remove('text');
      const cur = t.closest('[data-cursor]');
      const hot = t.closest('a, button, select, label.choice, label.check, [data-cursor]');
      const txt = cur ? cur.getAttribute('data-cursor') : '';
      ring.classList.toggle('big', !!txt);
      label.textContent = txt; label.classList.toggle('on', !!txt);
      tsc = txt ? 2.1 : hot ? 1.5 : 1;
    });
    let shown = '';
    onFrame(() => {
      x += (tx - x) * 0.2; y += (ty - y) * 0.2; sc += (tsc - sc) * 0.18;
      // Solo escribe si se ha movido: sin movimiento no toca el DOM
      const key = x.toFixed(1) + ',' + y.toFixed(1) + ',' + sc.toFixed(3);
      if (key === shown) return;
      shown = key;
      ring.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%) scale(${sc.toFixed(3)})`;
      label.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, calc(-50% + 38px))`;
    });

    $$('[data-magnetic]').forEach(b => {
      b.addEventListener('pointermove', e => {
        const r = b.getBoundingClientRect();
        const dx = clamp((e.clientX - (r.left + r.width / 2)) * 0.22, -10, 10);
        const dy = clamp((e.clientY - (r.top + r.height / 2)) * 0.3, -8, 8);
        b.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
      });
      b.addEventListener('pointerleave', () => { b.style.transform = ''; });
    });
  }
  $$('.btn').forEach(b => {
    const set = e => { const r = b.getBoundingClientRect(); b.style.setProperty('--bx', (e.clientX - r.left) + 'px'); b.style.setProperty('--by', (e.clientY - r.top) + 'px'); };
    b.addEventListener('pointerenter', set); b.addEventListener('pointerleave', set);
  });

  /* ============================================================
     Cabecera, menú móvil y navegación activa
     ============================================================ */
  const header = $('#top'), burger = $('#burger'), menu = $('#menu');
  function setMenu(open) {
    menu.classList.toggle('open', open);
    menu.toggleAttribute('inert', !open);
    menu.setAttribute('aria-hidden', String(!open));
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    document.documentElement.classList.toggle('menu-open', open);
    if (open) header.classList.remove('hide');
    if (window.__lenis) (open ? window.__lenis.stop() : window.__lenis.start());
  }
  burger.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
  $$('a', menu).forEach(a => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape' && menu.classList.contains('open')) setMenu(false); });

  const progress = $('#progress');
  onFrame((now, y, v, dy) => {
    header.classList.toggle('scrolled', y > 24);
    if (!menu.classList.contains('open')) {
      if (y > 320 && dy > 6) header.classList.add('hide');
      else if (dy < -4 || y < 320) header.classList.remove('hide');
    }
    const max = document.documentElement.scrollHeight - innerHeight;
    progress.style.transform = `scaleX(${max > 0 ? clamp(y / max, 0, 1).toFixed(4) : 0})`;
  });

  const navLinks = new Map($$('.site-nav a').map(a => [a.dataset.nav, a]));

  /* ============================================================
     Portada: línea de estado y eclipse
     ============================================================ */
  function renderHeroStatus() {
    const el = $('#hero-status');
    if (ev.phase === 'live') {
      const w = WEEKS[ev.week - 1];
      el.innerHTML = `<b>Día ${ev.day} de ${cfg.totalDays}</b> · Semana ${ev.week}: ${w.name}`;
    } else if (ev.phase === 'ended') {
      el.textContent = 'El evento ha terminado.';
    } else if (hasStart) {
      const ms = start.getTime() - Date.now();
      const d = Math.floor(ms / 864e5), h = Math.floor((ms % 864e5) / 36e5);
      const left = ms > 0 ? ` · faltan ${d > 0 ? d + ' d ' : ''}${h} h` : '';
      el.innerHTML = `Empieza el <b>${fmtDate.format(start)}</b> a las ${fmtTime.format(start)}${left}`;
    } else {
      el.textContent = `Empieza en ${YEAR}. Fecha exacta por anunciar.`;
    }
  }

  const hero = $('#inicio');
  const sky = window.EclipseSky.init({ sky: $('#sky'), stars: $('#stars'), hero });
  onFrame((now, y) => { sky.sp = clamp(y / (hero.offsetHeight * 0.9), 0, 1); });

  /* ============================================================
     Cinta que acelera con el scroll
     ============================================================ */
  (function marquee() {
    const track = $('#marquee-track');
    const items = ['Una sola vida', '35 días', 'Cinco eclipses', 'Un jefe cada semana', 'Un desafío final'];
    const group = () => {
      const frag = document.createDocumentFragment();
      items.forEach((t, i) => {
        const s = document.createElement('span'); s.className = 'mq-item' + (i % 2 ? ' o' : '');
        s.innerHTML = `<span>${t}</span><i class="mq-dot"></i>`; frag.appendChild(s);
      });
      return frag;
    };
    track.append(group(), group());
    if (reduce) return;
    // Bucle por fotogramas: avanza siempre; el scroll le da impulso y frena suave
    let x = 0, boost = 0, half = 1, last = null;
    const measure = () => { half = track.scrollWidth / 2 || 1; };
    measure();
    addEventListener('resize', measure);
    if (document.fonts) document.fonts.ready.then(measure);
    onFrame((now, y, v) => {
      if (last === null) last = now;
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      boost += (Math.min(Math.abs(v), 40) * 5 - boost) * 0.08;
      x -= (70 + boost) * dt;
      if (x <= -half) x += half;
      track.style.transform = `translate3d(${x.toFixed(2)}px, 0, 0)`;
    });
  })();

  /* ============================================================
     Tarjetas: foco de luz, inclinación, trazos y ventana de detalle
     ============================================================ */
  function playDraw(card) {
    if (reduce) return;
    $$('.ecg, .link', card).forEach((p, i) => p.animate(
      [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }],
      { duration: 1500, delay: i * 120, easing: 'cubic-bezier(.77,0,.175,1)', fill: 'backwards' }));
  }

  const INFO = {
    life: { title: 'Una sola vida', body: [
      'Cada jugador tiene una única vida. Si mueres, quedas eliminado del evento.',
      'No hay respawn ni modo espectador, salvo que las reglas finales indiquen otra cosa.',
      'Las normas completas se publicarán cuando estén cerradas.'] },
    team: { title: 'Se juega en equipo', body: [
      'Puedes formar grupos, compartir recursos y construir una base común.',
      'Las alianzas ayudan, pero cada participante conserva su propia vida: si un compañero cae, el resto sigue en el evento.'] },
    world: { title: 'El enemigo es el mundo', body: [
      'El PvP es casi inexistente. El foco está en la supervivencia y en los retos PvE.',
      'La dificultad aumenta semana a semana con nuevas amenazas, cambios de mecánicas y encuentros especiales.'] },
    boss: { title: 'Un jefe para todos', body: [
      'Cada semana hay una bossfight colectiva.',
      'Los jefes lanzan ataques que afectan al grupo entero y habilidades que pueden fijarse en jugadores concretos. Coordinación y preparación serán clave.',
      'Algunos detalles no se revelan hasta que aparecen dentro del juego.'] },
    final: { title: 'Un desafío final', body: [
      'El evento termina con una prueba definitiva. Su forma todavía está por decidir.',
      'Sobrevivir hasta ahí es la mitad del reto.'] }
  };

  const dlg = $('#dlg'), dlgVis = $('#dlg-vis');
  let dlgCard = null, dlgClosing = false;
  const offsetFrom = card => {
    const r = card.getBoundingClientRect(), d = dlg.getBoundingClientRect();
    return { dx: (r.left + r.width / 2) - (d.left + d.width / 2), dy: (r.top + r.height / 2) - (d.top + d.height / 2) };
  };
  function openDlg(card) {
    const info = INFO[card.dataset.card]; if (!info) return;
    dlgCard = card;
    $('#dlg-title').textContent = info.title;
    const body = $('#dlg-body'); body.textContent = '';
    info.body.forEach(t => { const p = document.createElement('p'); p.textContent = t; body.appendChild(p); });
    dlgVis.className = 'dlg-vis ' + [...card.classList].find(c => c.startsWith('c-'));
    dlgVis.textContent = '';
    const svg = $('svg', card); if (svg) dlgVis.appendChild(svg.cloneNode(true));
    dlg.showModal();
    if (window.__lenis) window.__lenis.stop();
    if (reduce) return;
    const { dx, dy } = offsetFrom(card);
    dlg.animate([{ transform: `translate(${dx}px, ${dy}px) scale(.4)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 560, easing: EASE_DRAWER });
    [dlgVis, $('#dlg-title'), ...$$('#dlg-body p')].forEach((el, i) => el.animate(
      [{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }],
      { duration: 700, delay: 200 + i * 70, easing: EASE_OUT, fill: 'backwards' }));
    $$('.ecg, .link', dlgVis).forEach(p => p.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 1400, delay: 350, easing: 'cubic-bezier(.77,0,.175,1)', fill: 'backwards' }));
  }
  function closeDlg() {
    if (dlgClosing || !dlg.open) return;
    dlgClosing = true; dlg.classList.add('closing');
    const done = () => { dlg.close(); dlg.classList.remove('closing'); dlgClosing = false; if (window.__lenis) window.__lenis.start(); };
    if (reduce || !dlgCard) { done(); return; }
    const { dx, dy } = offsetFrom(dlgCard);
    const a = dlg.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${dx}px, ${dy}px) scale(.5)`, opacity: 0 }], { duration: 280, easing: EASE_OUT, fill: 'forwards' });
    a.onfinish = () => { done(); a.cancel(); };
  }
  $('#dlg-close').addEventListener('click', closeDlg);
  dlg.addEventListener('click', e => { if (e.target === dlg) closeDlg(); });
  dlg.addEventListener('cancel', e => { e.preventDefault(); closeDlg(); });

  $$('.card').forEach(card => {
    card.addEventListener('click', () => openDlg(card));
    card.addEventListener('pointermove', e => {
      if (e.pointerType === 'touch') return;
      const r = card.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      card.style.setProperty('--mx', x + 'px'); card.style.setProperty('--my', y + 'px');
      if (!reduce) card.style.transform = `perspective(900px) rotateX(${(-(y / r.height - 0.5) * 6).toFixed(2)}deg) rotateY(${((x / r.width - 0.5) * 6).toFixed(2)}deg)`;
    });
    card.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') playDraw(card); });
    card.addEventListener('pointerleave', () => { card.style.transform = ''; });
  });

  /* ============================================================
     Semanas: sección fija que cambia con el scroll
     ============================================================ */
  const WK = { track: $('#weeks-track'), halos: $('#wk-halos'), ring: $('#wk-ring'), moon: $('#wk-moon'), copy: $('#wk-copy'), nav: $('#wk-nav'), stage: $('#wk-stage') };
  const LOCK = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="3" y="7" width="10" height="7" rx="1.5"/><path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2"/></svg>';
  let wkActive = -1, wkTop = 0, wkH = 1, wkPanels = [], wkNavBtns = [], wkHalos = [], wkSig = '';

  const weekUnlocked = n => ev.phase === 'ended' || (ev.phase === 'live' && n <= ev.week);
  const weekLabel = n => hasStart ? `Se abre el ${fmtDate.format(new Date(start.getTime() + (n - 1) * 7 * 864e5))}` : (n === 1 ? 'Se abre al empezar' : `Se abre en la semana ${n}`);

  (function buildDecor() {
    WEEKS.forEach(w => { const h = document.createElement('div'); h.className = 'wk-halo'; h.style.setProperty('--c', w.color); WK.halos.appendChild(h); wkHalos.push(h); });
    const NS = 'http://www.w3.org/2000/svg';
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * Math.PI * 2, major = i % 6 === 0, r0 = major ? 91 : 95, r1 = 100;
      const l = document.createElementNS(NS, 'line');
      l.setAttribute('x1', 100 + Math.cos(a) * r0); l.setAttribute('y1', 100 + Math.sin(a) * r0);
      l.setAttribute('x2', 100 + Math.cos(a) * r1); l.setAttribute('y2', 100 + Math.sin(a) * r1);
      if (major) l.setAttribute('class', 'm');
      WK.ring.appendChild(l);
    }
  })();

  /* Ambiente por semana: capas de fondo (solo opacidad/transform) que cambian con la semana */
  const AMB = $('#wk-amb');
  let wkLayers = [];
  (function buildAmb() {
    const rr = (a, b) => a + Math.random() * (b - a);
    const NS = 'http://www.w3.org/2000/svg';
    const layer = (n, html) => { const d = document.createElement('div'); d.className = 'wk-layer l' + n; d.innerHTML = html; AMB.appendChild(d); wkLayers.push(d); return d; };
    const dots = (n, cls, xs) => { let h = ''; for (let i = 0; i < n; i++) { const x = xs ? (Math.random() < .5 ? rr(0, 14) : rr(86, 100)) : rr(0, 100); h += `<i class="${cls}" style="left:${x.toFixed(1)}%;top:${rr(0, 100).toFixed(1)}%;--s:${rr(1.5, 3.2).toFixed(1)}px;--t:${rr(7, 16).toFixed(1)}s;--dl:-${rr(0, 14).toFixed(1)}s"></i>`; } return h; };
    // Semana 1: polvo suelto, blanco y negro
    layer(1, dots(34, 'dust', false));
    // Semana 2: hielo. Cristales en las esquinas, escarcha en los bordes y copos cayendo
    const crystal = () => { let p = ''; for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3, ca = Math.cos(a), sa = Math.sin(a); const pt = (r, o) => `${(100 + ca * r - sa * o).toFixed(1)} ${(100 + sa * r + ca * o).toFixed(1)}`; p += `M100 100 L${pt(92, 0)}`; [30, 55, 76].forEach(r => { const b = pt(r, 0); p += `M${b} L${pt(r + 13, 15)}M${b} L${pt(r + 13, -15)}`; }); } return `<path d="${p}"/>`; };
    layer(2, `<div class="edge el"></div><div class="edge er"></div>
      <svg class="frost fa" viewBox="0 0 200 200">${crystal()}</svg>
      <svg class="frost fb" viewBox="0 0 200 200">${crystal()}</svg>` + dots(22, 'flake', true));
    // Semana 3: vacío. Grietas moradas y motas flotando
    const rift = () => `<path d="M-5 ${rr(20, 40)} Q ${rr(30, 60)} ${rr(40, 60)} ${rr(60, 110)} ${rr(60, 110)} T 105 ${rr(90, 120)}"/><path d="M105 ${rr(90, 120)} Q ${rr(110, 130)} ${rr(120, 150)} 110 105"/>`;
    layer(3, `<div class="void"></div>
      <svg class="rifts" viewBox="0 0 100 100" preserveAspectRatio="none">${rift()}${rift()}</svg>` + dots(18, 'mote', true));
    // Semana 4: sangre. Borde rojo que late y goteo desde arriba
    let drips = ''; for (let i = 0; i < 22; i++) { const x = i * 4.5 + rr(0, 2), len = rr(8, 34); drips += `M${x.toFixed(1)} 0h.5v${len.toFixed(1)}a.25 .25 0 0 1-.5 0Z`; }
    layer(4, `<div class="pulse"></div><svg class="drips" viewBox="0 0 100 50" preserveAspectRatio="none"><path d="${drips}"/></svg>`);
    // Semana 5: eclipse final. Rayos dorados girando detrás del sol y polvo de oro
    layer(5, `<div class="rays"></div>` + dots(16, 'gold', true));
  })();

  function buildWeeks() {
    const sig = WEEKS.map(w => weekUnlocked(w.n) ? 1 : 0).join('') + (ev.phase === 'live' ? ev.week : '-') + (hasStart ? start.getTime() : '');
    if (sig === wkSig) return; wkSig = sig;
    WK.copy.textContent = ''; WK.nav.textContent = '';
    wkPanels = []; wkNavBtns = [];
    WEEKS.forEach((w, i) => {
      const open = weekUnlocked(w.n), current = ev.phase === 'live' && w.n === ev.week;
      const p = document.createElement('article');
      p.className = 'wk-panel'; p.style.setProperty('--c', w.color);
      p.setAttribute('aria-label', `Semana ${w.n}: ${w.name}`);
      const num = String(w.n).padStart(2, '0');
      p.innerHTML = open
        ? `<p class="wk-num" aria-hidden="true">${num}</p>
           <p class="wk-tag">Semana ${w.n}${current ? ' <b>Semana actual</b>' : ''}</p>
           <h3>${w.name}</h3>
           <p class="wk-text">${w.text}</p>
           <p class="wk-tone"><i></i>${w.tone}</p>
           <div class="wk-meta"><p><span>Novedades de la semana</span>Todavía no hay novedades publicadas.</p><p><span>Jefe semanal</span>Aún sin anunciar.</p></div>`
        : `<p class="wk-num" aria-hidden="true">${num}</p>
           <p class="wk-tag">Semana ${w.n}</p>
           <h3>${w.name}</h3>
           <p class="wk-lock">${LOCK}${weekLabel(w.n)}</p>
           <div class="wk-redact" aria-hidden="true"><i></i><i></i><i></i></div>
           <p class="wk-hint">Esta información aparecerá cuando empiece la semana.</p>`;
      WK.copy.appendChild(p); wkPanels.push(p);

      const b = document.createElement('button');
      b.type = 'button'; b.className = 'wk-n';
      b.innerHTML = `<span class="n">${num}</span><span class="nm">${w.name}${open ? '' : `<svg class="lk" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="3" y="7" width="10" height="7" rx="1.5"/><path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2"/></svg>`}</span><i class="fill"></i>`;
      b.setAttribute('aria-label', `Ir a la semana ${w.n}: ${w.name}`);
      b.addEventListener('click', () => {
        const total = wkH - innerHeight;
        const y = wkTop + ((i + 0.5) / 5) * total;
        if (window.__lenis) window.__lenis.scrollTo(y, { duration: 1.4 });
        else scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
      });
      WK.nav.appendChild(b); wkNavBtns.push(b);
    });
    const keep = wkActive; wkActive = -1; setWeek(keep < 0 ? 0 : keep);
  }

  function setWeek(i) {
    wkActive = i;
    WK.stage.dataset.active = String(i);
    WK.stage.style.setProperty('--wc', WEEKS[i].color);
    wkHalos.forEach((h, j) => h.classList.toggle('on', j === i));
    wkLayers.forEach((l, j) => l.classList.toggle('on', j === i));
    wkPanels.forEach((p, j) => {
      p.classList.toggle('on', j === i);
      p.style.setProperty('--y', j < i ? '-28px' : '28px');
      p.toggleAttribute('inert', j !== i);
    });
    wkNavBtns.forEach((b, j) => { b.classList.toggle('on', j === i); b.classList.toggle('past', j < i); });
  }

  const ease3 = t => 1 - Math.pow(1 - t, 3);
  // Distancia de la luna al centro del sol (1 = radio). Más de 2 = sin eclipse; 0 = totalidad.
  // Cada semana empieza en su tramo; la totalidad solo llega con la semana 5.
  const KEYS = [[0, 2.2], [0.2, 1.5], [0.4, 0.95], [0.6, 0.5], [0.8, 0.1], [0.9, 0], [1, 0]];
  const offsetAt = p => {
    for (let k = 0; k < KEYS.length - 1; k++) {
      const [p0, v0] = KEYS[k], [p1, v1] = KEYS[k + 1];
      if (p <= p1) return lerp(v0, v1, ease3((p - p0) / (p1 - p0)));
    }
    return 0;
  };
  onFrame((now, y) => {
    if (y < wkTop - innerHeight || y > wkTop + wkH) return;
    const total = Math.max(1, wkH - innerHeight);
    const p = clamp((y - wkTop) / total, 0, 1);
    const i = Math.min(4, Math.floor(p * 5)), local = p * 5 - i;
    if (i !== wkActive) setWeek(i);
    const d = offsetAt(p);
    WK.moon.style.transform = `translate3d(${(-d * 100).toFixed(2)}%, 0, 0)`;
    WK.stage.classList.toggle('total', d < 0.06);
    WK.ring.style.transform = `rotate(${(p * 140).toFixed(2)}deg)`;
    wkNavBtns.forEach((b, j) => { b.lastElementChild.style.transform = `scaleX(${(j < i ? 1 : j === i ? (p >= 1 ? 1 : local) : 0).toFixed(3)})`; });
  });

  function measure() {
    wkTop = WK.track.getBoundingClientRect().top + scrollY;
    wkH = WK.track.offsetHeight;
  }
  addEventListener('resize', measure);
  new ResizeObserver(measure).observe(document.body);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);

  /* ============================================================
     Estado: odómetros, anillo del día, puntos
     ============================================================ */
  const ticksEl = $('#ticks'), dotsEl = $('#dots');
  let estadoVisible = false;
  const odoTargets = new Map();

  const UNK = '<span class="unk">?</span>';
  function buildOdo(el, len) {
    el.textContent = '';
    for (let i = 0; i < len; i++) {
      const col = document.createElement('span'); col.className = 'od-col'; col.setAttribute('aria-hidden', 'true');
      const strip = document.createElement('span'); strip.className = 'od-strip';
      strip.style.setProperty('--k', len - 1 - i);
      for (let d = 0; d < 10; d++) { const s = document.createElement('span'); s.textContent = d; strip.appendChild(s); }
      col.appendChild(strip); el.appendChild(col);
    }
    el.dataset.len = String(len);
  }
  function setOdo(el, value) {
    odoTargets.set(el, value);
    if (value == null || !isFinite(value)) { el.innerHTML = UNK; el.dataset.len = ''; el.removeAttribute('aria-label'); return; }
    if (!estadoVisible) { el.innerHTML = UNK; el.dataset.len = ''; return; }
    const s = String(Math.max(0, Math.round(value)));
    el.setAttribute('role', 'text'); el.setAttribute('aria-label', s);
    const fresh = el.dataset.len !== String(s.length);
    if (fresh) buildOdo(el, s.length);
    const apply = () => $$('.od-strip', el).forEach((st, i) => st.style.setProperty('--d', s[i]));
    if (fresh && !reduce) requestAnimationFrame(() => requestAnimationFrame(apply)); else apply();
  }

  function buildTicks() {
    ticksEl.textContent = '';
    for (let i = 1; i <= cfg.totalDays; i++) {
      const t = document.createElement('span');
      t.className = 'tick' + (i > 1 && (i - 1) % 7 === 0 ? ' gap' : '');
      t.style.setProperty('--i', i); t.dataset.day = i;
      ticksEl.appendChild(t);
    }
  }
  let dayCaptionDefault = '';
  ticksEl.addEventListener('pointerover', e => {
    const t = e.target.closest('.tick'); if (!t) return;
    const n = +t.dataset.day, w = Math.min(5, Math.ceil(n / 7));
    $('#day-caption').innerHTML = `Día ${n} · <b>Semana ${w}: ${WEEKS[w - 1].name}</b>`;
  });
  ticksEl.addEventListener('pointerleave', () => { $('#day-caption').innerHTML = dayCaptionDefault; });

  function renderDay() {
    $('#day-of').textContent = `de ${cfg.totalDays}`;
    const live = ev.phase !== 'pre';
    setOdo($('#day-odo'), live ? ev.day : null);
    $('#day-fill').style.strokeDashoffset = String(estadoVisible && live ? 100 - (ev.day / cfg.totalDays) * 100 : 100);
    if (ev.phase === 'pre') dayCaptionDefault = hasStart ? `Empieza el ${fmtDate.format(start)}.` : `Empieza en ${YEAR}.`;
    else if (ev.phase === 'ended') dayCaptionDefault = 'El evento ha terminado.';
    else dayCaptionDefault = `Semana ${ev.week}: <b>${WEEKS[ev.week - 1].name}</b>.`;
    $('#day-caption').innerHTML = dayCaptionDefault;
    [...ticksEl.children].forEach((t, i) => {
      const n = i + 1, on = estadoVisible && live;
      t.classList.toggle('done', on && (n < ev.day || ev.phase === 'ended'));
      t.classList.toggle('now', on && n === ev.day && ev.phase === 'live');
    });
  }

  function renderAlive() {
    const known = (stats.alive != null && stats.total != null && ev.phase !== 'pre') || (demo && stats.alive != null);
    const count = known ? stats.total : cfg.placeholderDots;
    if (dotsEl.children.length !== count) {
      dotsEl.textContent = '';
      for (let i = 0; i < count; i++) { const d = document.createElement('span'); d.className = 'dot'; d.style.setProperty('--i', i); dotsEl.appendChild(d); }
    }
    setOdo($('#alive-odo'), known ? stats.alive : null);
    $('#alive-of').textContent = known ? `de ${stats.total}` : '';
    $('#alive-caption').textContent = known ? `${stats.total - stats.alive} eliminados hasta ahora.`
      : ev.phase === 'pre' ? 'Se activará cuando empiece el evento.' : 'Todavía no hay datos.';
    [...dotsEl.children].forEach((d, i) => {
      d.classList.toggle('alive', estadoVisible && known && i < stats.alive);
      d.classList.toggle('dead', estadoVisible && known && i >= stats.alive);
    });
  }

  function renderApps() {
    const cap = $('#apps-caption'), formCount = $('#form-count');
    setOdo($('#apps-odo'), stats.applications);
    if (stats.applications != null) {
      cap.textContent = 'Entre todos los jugadores.';
      formCount.innerHTML = `<b>${stats.applications}</b> solicitudes enviadas hasta ahora`;
    } else {
      cap.textContent = stats.failed ? 'No se ha podido cargar el dato. Se volverá a intentar.'
        : cfg.endpoint ? 'Cargando…' : 'Se mostrará cuando se abran las inscripciones.';
      formCount.textContent = '';
    }
  }
  const renderEstado = () => { renderDay(); renderAlive(); renderApps(); };

  // Los puntos crecen cuando el puntero se acerca
  (function dotsProximity() {
    if (!fine || reduce) return;
    let pending = false, mx = 0, my = 0;
    const apply = () => {
      pending = false;
      const els = [...dotsEl.children];
      const rects = els.map(d => d.getBoundingClientRect());
      els.forEach((d, i) => {
        const r = rects[i], dist = Math.hypot(mx - (r.left + r.width / 2), my - (r.top + r.height / 2));
        d.style.setProperty('--s', (1 + Math.max(0, (80 - dist) / 80) * 1.3).toFixed(2));
      });
    };
    dotsEl.addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; if (!pending) { pending = true; requestAnimationFrame(apply); } });
    dotsEl.addEventListener('pointerleave', () => { [...dotsEl.children].forEach(d => d.style.setProperty('--s', 1)); });
  })();

  async function loadStats() {
    if (demo || !cfg.endpoint) return;
    try {
      const res = await fetch(cfg.endpoint + (cfg.endpoint.includes('?') ? '&' : '?') + 'action=stats', { cache: 'no-store' });
      const data = await res.json();
      if (typeof data.applications === 'number') stats.applications = data.applications;
      if (data.alive != null) stats.alive = Number(data.alive);
      if (data.total != null) stats.total = Number(data.total);
      stats.failed = false;
    } catch (_) { stats.failed = stats.applications == null; }
    renderEstado();
  }

  /* ============================================================
     Preguntas frecuentes
     ============================================================ */
  (function faq() {
    const when = hasStart ? `Empieza el ${fmtDate.format(start)}.` : `Empieza en ${YEAR}.`;
    const Q = [
      ['¿Qué pasa si muero?', 'Quedas eliminado del evento: cada jugador tiene una sola vida y no hay respawn. Las normas completas se publicarán cuando estén cerradas.'],
      ['¿Puedo jugar con amigos?', 'Sí. Se permiten equipos, bases compartidas e intercambio de recursos. Cada participante conserva su propia vida.'],
      ['¿Hay PvP?', 'Casi no. El foco está en sobrevivir y en los retos contra el mundo.'],
      ['¿Cuánto dura el evento?', '35 días, divididos en 5 semanas. Cada semana trae un eclipse distinto.'],
      ['¿Cuántos jugadores habrá?', 'Se prevén más de 100 participantes. La cifra puede cambiar.'],
      ['¿En qué edición se juega?', 'Minecraft Java Edition.'],
      ['¿Cuándo empieza y cómo me apunto?', `${when} Puedes enviar tu solicitud con el formulario de más abajo.`]
    ];
    // Abrir/cerrar: la altura y el texto se animan con WAAPI, sin depender de CSS
    function setFaq(item, open) {
      const panel = $('.faq-a', item), inner = $('.faq-a > div', item), text = $('p', inner), btn = $('.faq-q', item);
      const from = panel.getBoundingClientRect().height;
      panel.getAnimations().forEach(a => a.cancel());
      text.getAnimations().forEach(a => a.cancel());
      const to = open ? inner.scrollHeight : 0;
      item.classList.toggle('open', open);
      btn.setAttribute('aria-expanded', String(open));
      if (reduce) { panel.style.height = open ? 'auto' : '0px'; return; }
      panel.style.height = from + 'px';
      const a = panel.animate([{ height: from + 'px' }, { height: to + 'px' }],
        { duration: 300, easing: 'cubic-bezier(.22,1,.36,1)' });
      a.onfinish = () => { panel.style.height = open ? 'auto' : '0px'; };
      text.animate(open
        ? [{ opacity: 0, transform: 'translateY(-10px)' }, { opacity: 1, transform: 'none' }]
        : [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-6px)' }],
        { duration: 300, easing: 'cubic-bezier(.22,1,.36,1)', fill: open ? 'backwards' : 'forwards' });
    }
    const list = $('#faq-list');
    Q.forEach(([q, a], i) => {
      const item = document.createElement('div'); item.className = 'faq-item';
      item.innerHTML = `<button class="faq-q" type="button" aria-expanded="false" aria-controls="fa-${i}"><span>${q}</span><span class="faq-ico" aria-hidden="true"></span></button>
        <div class="faq-a" id="fa-${i}" role="region"><div><p>${a}</p></div></div>`;
      const btn = $('.faq-q', item);
      btn.addEventListener('click', () => {
        const open = !item.classList.contains('open');
        $$('.faq-item.open', list).forEach(o => { if (o !== item) setFaq(o, false); });
        setFaq(item, open);
      });
      list.appendChild(item);
    });
  })();

  /* ============================================================
     Inscripción por pasos
     ============================================================ */
  const form = $('#signup'), wrap = $('#form-wrap'), statusEl = $('#form-status');
  const panels = $$('.wiz-panel'), bars = $$('.wiz-bar i');
  const nextBtn = $('#wiz-next'), backBtn = $('#wiz-back'), submitBtn = $('#submit-btn');
  const LABELS = ['Paso 1 de 3 · Sobre ti', 'Paso 2 de 3 · Cómo juegas', 'Paso 3 de 3 · Para terminar'];
  const MOON = ['-110%', '-62%', '-24%'];
  const STEP_OF = { nick: 0, discord: 0, age: 0, tz: 0, experience: 1, hours: 1, team: 1, why: 2, rules: 2, privacy: 2 };
  const canSubmit = !!cfg.endpoint || demo;
  let cur = 0;

  const closedMsg = $('#form-closed');
  if (!canSubmit || ev.phase === 'ended') {
    closedMsg.hidden = false;
    closedMsg.textContent = ev.phase === 'ended' ? 'El evento ha terminado y las inscripciones están cerradas.'
      : 'Las inscripciones todavía no están abiertas. Puedes ir preparando tus respuestas.';
    submitBtn.disabled = true;
  }

  function go(n, focus = true) {
    cur = clamp(n, 0, 2);
    panels.forEach((p, i) => {
      p.classList.toggle('is-active', i === cur);
      p.classList.toggle('before', i < cur);
      p.toggleAttribute('inert', i !== cur);
    });
    bars.forEach((b, i) => b.classList.toggle('on', i <= cur));
    $('#wiz-label').textContent = LABELS[cur];
    backBtn.hidden = cur === 0; nextBtn.hidden = cur === 2; submitBtn.hidden = cur !== 2;
    $('#fe-moon').style.transform = `translate3d(${MOON[cur]}, 0, 0)`;
    if (focus) setTimeout(() => { const f = $('input:not([type=radio]):not([type=checkbox]), select, textarea, input[type=radio]', panels[cur]); if (f) f.focus({ preventScroll: true }); }, reduce ? 0 : 350);
  }

  const NICK_RE = /^[A-Za-z0-9_]{3,16}$/;
  function read() {
    const f = new FormData(form), g = k => (f.get(k) || '').toString().trim();
    return { nick: g('nick'), discord: g('discord'), age: g('age'), timezone: g('timezone'), experience: g('experience'), hours: g('hours'),
      team: g('team'), mates: g('mates'), why: g('why'), rules: f.get('rules') === 'on', privacy: f.get('privacy') === 'on', website: g('website') };
  }
  function validate(d, only) {
    const err = {};
    if (!NICK_RE.test(d.nick)) err.nick = 'Escribe un nombre válido de 3 a 16 caracteres: letras, números o guion bajo.';
    if (d.discord.length < 2) err.discord = 'Indica tu usuario de Discord.';
    if (!d.age) err.age = 'Elige tu edad.';
    if (d.timezone.length < 2) err.tz = 'Indica tu país o zona horaria.';
    if (!d.experience) err.experience = 'Elige una opción.';
    if (!d.hours) err.hours = 'Elige cuántas horas podrías jugar.';
    if (!d.team) err.team = 'Elige con quién jugarás.';
    if (d.why.length < 10) err.why = 'Cuéntanos en al menos 10 caracteres por qué quieres participar.';
    if (!d.rules) err.rules = 'Tienes que aceptar esta condición.';
    if (!d.privacy) err.privacy = 'Tienes que aceptar el uso de tus datos para poder inscribirte.';
    if (only != null) Object.keys(err).forEach(k => { if (STEP_OF[k] !== only) delete err[k]; });
    return err;
  }
  const FOCUS = { nick: '#f-nick', discord: '#f-discord', age: '#f-age', tz: '#f-tz', experience: 'input[name=experience]', hours: '#f-hours', team: 'input[name=team]', why: '#f-why', rules: 'input[name=rules]', privacy: 'input[name=privacy]' };
  function showErrors(err, only) {
    Object.keys(STEP_OF).forEach(k => {
      if (only != null && STEP_OF[k] !== only) return;
      const p = $('#e-' + k); p.textContent = err[k] || '';
      const field = p.closest('.field'); if (field) field.classList.toggle('invalid', !!err[k]);
    });
    const first = Object.keys(err)[0];
    if (first) {
      if (STEP_OF[first] !== cur) go(STEP_OF[first], false);
      setTimeout(() => { const t = $(FOCUS[first]); if (t) t.focus({ preventScroll: false }); }, reduce ? 0 : 120);
      if (!reduce) wrap.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-9px)' }, { transform: 'translateX(7px)' }, { transform: 'translateX(-4px)' }, { transform: 'none' }], { duration: 400, easing: EASE_OUT });
    }
  }

  nextBtn.addEventListener('click', () => {
    const err = validate(read(), cur); showErrors(err, cur);
    if (!Object.keys(err).length) { statusEl.textContent = ''; go(cur + 1); }
  });
  backBtn.addEventListener('click', () => go(cur - 1));
  form.addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.matches('input[type=text]')) { e.preventDefault(); (cur < 2 ? nextBtn : submitBtn).click(); }
  });
  $('#f-why').addEventListener('input', e => { $('#why-count').textContent = e.target.value.length; });
  form.addEventListener('change', e => {
    if (e.target.name === 'team') $('#mates-field').hidden = e.target.value === 'Solo';
    bind();
  });
  form.addEventListener('input', () => bind(true));

  // Ficha en directo
  const fNick = $('#ficha-nick'), fLine = $('#ficha-line');
  let lastNick = '';
  function bind(bump) {
    const d = read();
    fNick.textContent = d.nick || 'Tu nombre';
    fNick.style.color = d.nick ? '' : 'var(--dim)';
    const parts = [d.discord, d.team && (d.team === 'Solo' ? 'Juega solo' : d.team === 'Tengo equipo' ? 'Con equipo' : 'Busca equipo'), d.hours && `${d.hours} h/semana`].filter(Boolean);
    fLine.textContent = parts.length ? parts.join(' · ') : 'Completa el formulario para cerrar tu eclipse.';
    if (bump === true && !reduce && d.nick !== lastNick) fNick.animate([{ transform: 'translateY(5px)', opacity: 0.5 }, { transform: 'none', opacity: 1 }], { duration: 220, easing: EASE_OUT });
    lastNick = d.nick;
  }

  function showSuccess(number) {
    $('.wiz-head').hidden = true; form.hidden = true; closedMsg.hidden = true;
    $('#fe-moon').style.transform = 'translate3d(0, 0, 0)';
    const box = $('#success'); box.hidden = false;
    $('#success-text').textContent = number
      ? `Eres la solicitud número ${number}. Nos pondremos en contacto contigo por Discord.`
      : 'Hemos recibido tu solicitud. Nos pondremos en contacto contigo por Discord.';
    box.focus({ preventScroll: true });
  }

  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (cur < 2) { nextBtn.click(); return; }
    if (!canSubmit || submitBtn.disabled) return;
    const data = read();
    const err = validate(data); showErrors(err);
    if (Object.keys(err).length) { statusEl.textContent = ''; return; }
    submitBtn.disabled = true; statusEl.className = 'form-status'; statusEl.textContent = 'Enviando…';
    try {
      if (demo) {
        await new Promise(r => setTimeout(r, 700));
        let n = 0; try { n = (parseInt(localStorage.getItem(DEMO_KEY) || '0', 10) || 0) + 1; localStorage.setItem(DEMO_KEY, String(n)); } catch (_) { n = 1; }
        stats.applications = 128 + n; renderApps(); showSuccess(stats.applications); return;
      }
      const res = await fetch(cfg.endpoint, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(data) });
      const out = await res.json();
      if (!out.ok) throw new Error(out.error || 'No se ha podido registrar la solicitud.');
      if (typeof out.applications === 'number') { stats.applications = out.applications; renderApps(); }
      showSuccess(out.applications);
    } catch (error) {
      statusEl.className = 'form-status bad';
      statusEl.textContent = error && error.message && error.message !== 'Failed to fetch' ? error.message : 'No se ha podido enviar. Comprueba tu conexión e inténtalo de nuevo.';
      submitBtn.disabled = false;
    }
  });
  go(0, false); bind();

  /* ============================================================
     Pie: la palabra se ilumina bajo el puntero
     ============================================================ */
  (function footer() {
    const fw = $('#foot-word');
    if (!fine) return;
    fw.parentElement.addEventListener('pointermove', e => {
      const r = fw.getBoundingClientRect();
      fw.style.setProperty('--fx', (e.clientX - r.left) + 'px'); fw.style.setProperty('--fy', (e.clientY - r.top) + 'px');
    });
    fw.parentElement.addEventListener('pointerleave', () => { fw.style.setProperty('--fx', '-500px'); fw.style.setProperty('--fy', '-500px'); });
  })();

  /* ============================================================
     Arranque
     ============================================================ */
  buildTicks();
  renderHeroStatus();
  buildWeeks();
  renderEstado();
  loadStats();
  measure();
  requestAnimationFrame(frame);

  new IntersectionObserver((entries, obs) => {
    if (entries.some(en => en.isIntersecting)) { estadoVisible = true; renderEstado(); obs.disconnect(); }
  }, { threshold: 0.2 }).observe($('.status-grid'));

  // Activa el elemento del menú según la sección visible
  const navObserver = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      navLinks.forEach(a => a.classList.remove('active'));
      const a = navLinks.get(en.target.id); if (a) a.classList.add('active');
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  ['evento', 'semanas', 'estado', 'faq'].forEach(id => { const el = document.getElementById(id); if (el) navObserver.observe(el); });

  runLoader().then(() => {
    document.documentElement.classList.add('ready');
    sky.start();
    observeReveals();
  });

  // three.js: se carga solo al acercarse la sección de estado
  (function mountField3D() {
    const host = $('#field3d');
    if (!host || reduce) return;
    const io = new IntersectionObserver(([en]) => {
      if (!en.isIntersecting) return;
      io.disconnect();
      import('./three-field.js')
        .then(m => m.mountField(host))
        .catch(() => { host.remove(); });
    }, { rootMargin: '400px' });
    io.observe(host);
  })();

  setInterval(() => {
    if (document.hidden) return;
    ev = computeState();
    document.documentElement.dataset.week = String(ev.phase === 'live' ? ev.week : 0);
    renderHeroStatus(); buildWeeks(); renderEstado(); loadStats();
  }, 60000);
})();
