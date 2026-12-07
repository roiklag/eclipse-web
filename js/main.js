/* ECLIPSE — comportamiento de la web
   Secciones: configuración y estado · estrellas · eclipse de la portada · estado del evento
              · semanas · inscripción */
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
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const start = cfg.startDate ? new Date(cfg.startDate) : null;
  const hasStart = start && !isNaN(start);

  const $ = (sel, root = document) => root.querySelector(sel);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const fmtDate = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'long' });
  const fmtTime = new Intl.DateTimeFormat('es-ES', { hour: '2-digit', minute: '2-digit' });

  // Los nombres de las fases son provisionales (ver documento de identidad).
  const WEEKS = [
    { n: 1, name: 'Eclipse original', color: '#FFFFFF', tone: 'Blanco y negro',
      text: 'El mundo todavía se parece mucho al Minecraft vanilla, pero aparecen las primeras anomalías y las primeras señales de que algo está cambiando.' },
    { n: 2, name: 'Eclipse de hielo', color: '#55B9F2', tone: 'Azul',
      text: 'El frío, el hielo y las bajas temperaturas llegan al mundo.' },
    { n: 3, name: 'Eclipse del vacío', color: '#A66BE8', tone: 'Morado',
      text: 'Misterio, lo desconocido y anomalías ligadas al End y a fuerzas extrañas.' },
    { n: 4, name: 'Eclipse de sangre', color: '#E34B58', tone: 'Rojo',
      text: 'El mundo se vuelve agresivo y peligroso. La violencia deja de ser la excepción.' },
    { n: 5, name: 'Eclipse final', color: '#F0E7FF', tone: 'Blanco luminoso con matices violetas',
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
    stats.applications = 128 + (parseInt(localStorage.getItem(DEMO_KEY) || '0', 10) || 0);
    stats.alive = 87; stats.total = 142;
    $('#demo-note').hidden = false;
  }

  /* ============================================================
     Estrellas
     ============================================================ */
  (function stars() {
    const canvas = $('#stars');
    const ctx = canvas.getContext('2d');
    let w, h, dpr, list = [], last = 0;

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = innerWidth; h = innerHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.min(240, Math.floor((w * h) / 8000));
      list = Array.from({ length: n }, () => ({
        x: Math.random() * w, y: Math.random() * h,
        r: Math.random() * 1.0 + 0.3, a: Math.random() * 0.5 + 0.15,
        s: Math.random() * 1.2 + 0.3, p: Math.random() * 6.28
      }));
      draw(performance.now());
    }
    function draw(t) {
      ctx.clearRect(0, 0, w, h);
      for (const s of list) {
        const a = reduceMotion ? s.a : s.a * (0.65 + 0.35 * Math.sin(t / 1000 * s.s + s.p));
        ctx.fillStyle = `rgba(235,234,240,${a.toFixed(3)})`;
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.2832); ctx.fill();
      }
    }
    function loop(t) {
      requestAnimationFrame(loop);
      if (document.hidden || t - last < 60) return;
      last = t; draw(t);
    }
    addEventListener('resize', resize);
    resize();
    if (!reduceMotion) requestAnimationFrame(loop);
  })();

  /* ============================================================
     Eclipse de la portada
     La luna tapa el sol al cargar; al bajar por la página se aparta
     y la luz vuelve. El puntero la mueve unos píxeles.
     ============================================================ */
  (function eclipse() {
    const root = $('.eclipse');
    const hero = $('.hero');
    const moon = $('.moon');
    const corona = $('.corona');
    let S = root.offsetWidth;
    let running = false, entryStart = 0, totalFired = false;
    let tx = 0, ty = 0, px = 0, py = 0;

    const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const smooth = c => c * c * (3 - 2 * c);
    const ENTRY_DELAY = 500, ENTRY_MS = 4800;

    function frame(now) {
      if (!running) return;
      const t = clamp((now - entryStart - ENTRY_DELAY) / ENTRY_MS, 0, 1);
      const e = ease(t);
      const sp = clamp(scrollY / (hero.offsetHeight * 0.85), 0, 1);
      const se = Math.pow(sp, 1.4);

      px += (tx - px) * 0.06; py += (ty - py) * 0.06;
      const ox = -1.12 * S * (1 - e) + se * S * 1.15 + px;
      const oy = 0.34 * S * (1 - e) - se * S * 0.45 + py;
      moon.style.transform = `translate(calc(-50% + ${ox.toFixed(1)}px), calc(-50% + ${oy.toFixed(1)}px))`;

      const c = clamp(1 - Math.hypot(ox, oy) / (S * 0.85), 0, 1);
      const k = smooth(c);
      corona.style.opacity = (0.18 + 0.82 * k).toFixed(3);
      corona.style.transform = `translate(-50%, -50%) scale(${(0.94 + 0.1 * k).toFixed(3)})`;

      // El eclipse se desvanece al salir de la portada para no tapar el menú.
      root.style.opacity = (1 - clamp(scrollY / (hero.offsetHeight * 0.55), 0, 1)).toFixed(3);

      if (t >= 1 && !totalFired && sp < 0.2) { totalFired = true; root.classList.add('is-total'); }
      requestAnimationFrame(frame);
    }
    function play() { if (running) return; running = true; requestAnimationFrame(frame); }

    if (reduceMotion) {
      moon.style.transform = 'translate(-50%, -50%)';
      corona.style.opacity = '1';
      corona.style.transform = 'translate(-50%, -50%) scale(1.04)';
      return;
    }

    entryStart = performance.now();
    new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) play(); else running = false;
    }, { rootMargin: '120px' }).observe(hero);

    addEventListener('resize', () => { S = root.offsetWidth; });
    addEventListener('pointermove', e => {
      if (e.pointerType === 'touch') return;
      tx = (e.clientX / innerWidth - 0.5) * 2 * S * 0.022;
      ty = (e.clientY / innerHeight - 0.5) * 2 * S * 0.022;
    }, { passive: true });
  })();

  /* ============================================================
     Utilidades de números animados
     ============================================================ */
  function countTo(el, to, dur = 1300) {
    if (reduceMotion || !isFinite(to)) { el.textContent = isFinite(to) ? String(to) : '—'; return; }
    const from = parseInt(el.dataset.shown || '0', 10) || 0;
    const t0 = performance.now();
    (function step(now) {
      const p = clamp((now - t0) / dur, 0, 1);
      const v = Math.round(from + (to - from) * (1 - Math.pow(1 - p, 3)));
      el.textContent = String(v);
      if (p < 1) requestAnimationFrame(step); else el.dataset.shown = String(to);
    })(t0);
  }

  /* ============================================================
     Portada: línea de estado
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
      const d = Math.floor(ms / 864e5), hrs = Math.floor((ms % 864e5) / 36e5);
      const left = ms > 0 ? ` · faltan ${d > 0 ? d + ' d ' : ''}${hrs} h` : '';
      el.innerHTML = `Empieza el <b>${fmtDate.format(start)}</b> a las ${fmtTime.format(start)}${left}`;
    } else {
      el.textContent = 'Fecha de inicio por anunciar.';
    }
  }

  /* ============================================================
     Estado del evento: días, jugadores vivos, solicitudes
     ============================================================ */
  const ticksEl = $('#ticks'), dotsEl = $('#dots');
  let estadoVisible = false;

  function buildTicks() {
    ticksEl.textContent = '';
    for (let i = 1; i <= cfg.totalDays; i++) {
      const t = document.createElement('span');
      t.className = 'tick' + (i > 1 && (i - 1) % 7 === 0 ? ' gap' : '');
      t.style.setProperty('--i', i);
      t.style.setProperty('--c', WEEKS[Math.min(4, Math.ceil(i / 7) - 1)].color);
      ticksEl.appendChild(t);
    }
  }

  function renderDay() {
    $('#day-of').textContent = `de ${cfg.totalDays}`;
    const num = $('#day-num');
    if (ev.phase === 'pre') {
      num.textContent = '—';
      $('#day-caption').textContent = hasStart
        ? `Empieza el ${fmtDate.format(start)}.`
        : 'La fecha de inicio se anunciará pronto.';
    } else {
      if (estadoVisible) countTo(num, ev.day); else num.textContent = String(ev.day);
      const w = ev.week && WEEKS[ev.week - 1];
      $('#day-caption').innerHTML = ev.phase === 'ended'
        ? 'El evento ha terminado.'
        : `Semana ${ev.week}: <b>${w.name}</b>.`;
    }
    [...ticksEl.children].forEach((t, i) => {
      const n = i + 1;
      const on = estadoVisible && ev.phase !== 'pre';
      t.classList.toggle('done', on && n < ev.day || on && ev.phase === 'ended');
      t.classList.toggle('now', on && n === ev.day && ev.phase === 'live');
    });
  }

  function renderAlive() {
    const known = stats.alive != null && stats.total != null && ev.phase !== 'pre' || (demo && stats.alive != null);
    const count = known ? stats.total : cfg.placeholderDots;
    if (dotsEl.children.length !== count) {
      dotsEl.textContent = '';
      for (let i = 0; i < count; i++) {
        const d = document.createElement('span');
        d.className = 'dot'; d.style.setProperty('--i', i);
        dotsEl.appendChild(d);
      }
    }
    const num = $('#alive-num');
    if (known) {
      if (estadoVisible) countTo(num, stats.alive); else num.textContent = String(stats.alive);
      $('#alive-of').textContent = `de ${stats.total}`;
      $('#alive-caption').textContent = `${stats.total - stats.alive} eliminados hasta ahora.`;
    } else {
      num.textContent = '—'; $('#alive-of').textContent = '';
      $('#alive-caption').textContent = ev.phase === 'pre'
        ? 'Se activará cuando empiece el evento.'
        : 'Todavía no hay datos.';
    }
    [...dotsEl.children].forEach((d, i) => {
      d.classList.toggle('alive', estadoVisible && known && i < stats.alive);
      d.classList.toggle('dead', estadoVisible && known && i >= stats.alive);
    });
  }

  function renderApps() {
    const num = $('#apps-num'), cap = $('#apps-caption'), formCount = $('#form-count');
    if (stats.applications != null) {
      if (estadoVisible) countTo(num, stats.applications); else num.textContent = String(stats.applications);
      cap.textContent = 'Entre todos los jugadores.';
      formCount.innerHTML = `<b>${stats.applications}</b> solicitudes enviadas hasta ahora`;
    } else {
      num.textContent = '—';
      cap.textContent = stats.failed
        ? 'No se ha podido cargar el dato. Se volverá a intentar.'
        : cfg.endpoint ? 'Cargando…' : 'Se mostrará cuando se abran las inscripciones.';
      formCount.textContent = '';
    }
  }

  function renderEstado() { renderDay(); renderAlive(); renderApps(); }

  async function loadStats() {
    if (demo || !cfg.endpoint) return;
    try {
      const url = cfg.endpoint + (cfg.endpoint.includes('?') ? '&' : '?') + 'action=stats';
      const res = await fetch(url, { cache: 'no-store' });
      const data = await res.json();
      if (typeof data.applications === 'number') stats.applications = data.applications;
      if (data.alive != null) stats.alive = Number(data.alive);
      if (data.total != null) stats.total = Number(data.total);
      stats.failed = false;
    } catch (_) {
      stats.failed = stats.applications == null;
    }
    renderEstado();
  }

  /* ============================================================
     Semanas
     ============================================================ */
  const LOCK = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="3" y="7" width="10" height="7" rx="1.5"/><path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2"/></svg>';
  const CHEV = '<svg class="week-chevron" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M2 5l5 5 5-5"/></svg>';

  function weekUnlockLabel(n) {
    if (hasStart) {
      const d = new Date(start.getTime() + (n - 1) * 7 * 864e5);
      return `Se abre el ${fmtDate.format(d)}`;
    }
    return n === 1 ? 'Se abre al empezar' : `Se abre en la semana ${n}`;
  }

  function renderWeeks() {
    const wrap = $('#weeks');
    wrap.textContent = '';
    WEEKS.forEach(w => {
      const unlocked = ev.phase === 'ended' || (ev.phase === 'live' && w.n <= ev.week);
      const current = ev.phase === 'live' && w.n === ev.week;
      const row = document.createElement('article');
      row.className = 'week ' + (unlocked ? 'unlocked' : 'locked') + (current ? ' current open' : '');
      row.style.setProperty('--wk', w.color);

      const state = unlocked
        ? (current ? 'Semana actual' : 'Abierta')
        : `${LOCK}<span>${weekUnlockLabel(w.n)}</span>`;

      const body = unlocked
        ? `<p>${w.text}</p>
           <span class="week-swatch"><i></i>${w.tone}</span>
           <div class="week-meta">
             <div><b>Novedades de la semana</b>Todavía no hay novedades publicadas.</div>
             <div><b>Jefe semanal</b>Aún sin anunciar.</div>
           </div>`
        : `<p>Esta semana todavía no se ha abierto. Su información aparecerá aquí cuando empiece.</p>
           <span class="week-swatch"><i></i>Color del eclipse</span>`;

      row.innerHTML = `
        <button class="week-head" type="button" aria-expanded="${current}" aria-controls="wp-${w.n}">
          <svg class="week-disc" aria-hidden="true"><use href="#logo"/></svg>
          <span class="week-title"><small>Semana ${w.n}</small><span>${w.name}</span></span>
          <span class="week-state">${state}${CHEV}</span>
        </button>
        <div class="week-panel" id="wp-${w.n}" role="region" aria-label="Semana ${w.n}"><div><div class="week-body">${body}</div></div></div>`;

      const btn = $('.week-head', row);
      btn.addEventListener('click', () => {
        const open = row.classList.toggle('open');
        btn.setAttribute('aria-expanded', String(open));
        if (!unlocked && open && !reduceMotion) {
          row.classList.remove('shake'); void row.offsetWidth; row.classList.add('shake');
        }
      });
      wrap.appendChild(row);
    });
  }

  /* ============================================================
     Inscripción
     ============================================================ */
  const form = $('#signup');
  const statusEl = $('#form-status');
  const submitBtn = $('#submit-btn');
  const canSubmit = !!cfg.endpoint || demo;
  const closedMsg = $('#form-closed');

  if (!canSubmit || ev.phase === 'ended') {
    closedMsg.hidden = false;
    closedMsg.textContent = ev.phase === 'ended'
      ? 'El evento ha terminado y las inscripciones están cerradas.'
      : 'Las inscripciones todavía no están abiertas. Puedes ir preparando tus respuestas.';
    submitBtn.disabled = true;
  }

  $('#f-why').addEventListener('input', e => { $('#why-count').textContent = e.target.value.length; });
  form.addEventListener('change', e => {
    if (e.target.name === 'team') $('#mates-field').hidden = e.target.value === 'Solo';
  });

  const NICK_RE = /^[A-Za-z0-9_]{3,16}$/;
  function validate(d) {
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
    return err;
  }

  function showErrors(err) {
    ['nick', 'discord', 'age', 'tz', 'experience', 'hours', 'team', 'why', 'rules', 'privacy'].forEach(k => {
      const p = $('#e-' + k);
      p.textContent = err[k] || '';
      const field = p.closest('.field');
      if (field) field.classList.toggle('invalid', !!err[k]);
    });
    const first = Object.keys(err)[0];
    if (first) {
      const map = { nick: '#f-nick', discord: '#f-discord', age: '#f-age', tz: '#f-tz', experience: 'input[name=experience]', hours: '#f-hours', team: 'input[name=team]', why: '#f-why', rules: 'input[name=rules]', privacy: 'input[name=privacy]' };
      const target = $(map[first]);
      if (target) target.focus({ preventScroll: false });
    }
  }

  function showSuccess(number) {
    form.hidden = true;
    closedMsg.hidden = true;
    const box = $('#success');
    box.hidden = false;
    $('#success-text').textContent = number
      ? `Eres la solicitud número ${number}. Nos pondremos en contacto contigo por Discord.`
      : 'Hemos recibido tu solicitud. Nos pondremos en contacto contigo por Discord.';
    box.focus();
  }

  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (!canSubmit || submitBtn.disabled) return;
    const f = new FormData(form);
    const g = k => (f.get(k) || '').toString().trim();
    const data = {
      nick: g('nick'), discord: g('discord'), age: g('age'), timezone: g('timezone'),
      experience: g('experience'), hours: g('hours'), team: g('team'), mates: g('mates'),
      why: g('why'), rules: f.get('rules') === 'on', privacy: f.get('privacy') === 'on',
      website: g('website')
    };
    const err = validate(data);
    showErrors(err);
    if (Object.keys(err).length) { statusEl.textContent = ''; return; }

    submitBtn.disabled = true;
    statusEl.className = 'form-status';
    statusEl.textContent = 'Enviando…';

    try {
      if (demo) {
        await new Promise(r => setTimeout(r, 700));
        const n = (parseInt(localStorage.getItem(DEMO_KEY) || '0', 10) || 0) + 1;
        localStorage.setItem(DEMO_KEY, String(n));
        stats.applications = 128 + n;
        renderApps(); showSuccess(stats.applications);
        return;
      }
      const res = await fetch(cfg.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(data)
      });
      const out = await res.json();
      if (!out.ok) throw new Error(out.error || 'No se ha podido registrar la solicitud.');
      if (typeof out.applications === 'number') { stats.applications = out.applications; renderApps(); }
      showSuccess(out.applications);
    } catch (error) {
      statusEl.className = 'form-status bad';
      statusEl.textContent = error && error.message && error.message !== 'Failed to fetch'
        ? error.message
        : 'No se ha podido enviar. Comprueba tu conexión e inténtalo de nuevo.';
      submitBtn.disabled = false;
    }
  });

  /* ============================================================
     Arranque
     ============================================================ */
  buildTicks();
  renderHeroStatus();
  renderWeeks();
  renderEstado();
  loadStats();

  new IntersectionObserver((entries, obs) => {
    if (entries.some(en => en.isIntersecting)) {
      estadoVisible = true; renderEstado(); obs.disconnect();
    }
  }, { threshold: 0.25 }).observe($('#estado .readouts'));

  setInterval(() => {
    if (document.hidden) return;
    const before = ev;
    ev = computeState();
    document.documentElement.dataset.week = String(ev.phase === 'live' ? ev.week : 0);
    renderHeroStatus();
    if (ev.week !== before.week || ev.phase !== before.phase) renderWeeks();
    renderEstado();
    loadStats();
  }, 60000);
})();
