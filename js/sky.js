/* ECLIPSE — cielo
   1) Eclipse de la portada (canvas): sol, corona, rayos, partículas y luna.
   2) Campo de estrellas fijo con parallax al hacer scroll.
   Se expone como window.EclipseSky.init({ sky, stars, hero }). */
(() => {
  'use strict';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = t => t * t * (3 - 2 * t);
  const easeIO = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const TAU = Math.PI * 2;

  function initEclipse(canvas, hero) {
    const ctx = canvas.getContext('2d');
    let W = 0, H = 0, dpr = 1, cx = 0, cy = 0, R = 0;
    let started = reduce, entryStart = 0, visible = true;
    let mx = 0, my = 0, smx = 0, smy = 0, px = -9999, py = -9999;
    const api = { sp: 0, start() { if (!started) { started = true; entryStart = performance.now(); } } };

    const rays = Array.from({ length: 76 }, (_, i) => ({
      a: (i / 76) * TAU + (Math.random() - 0.5) * 0.06,
      l: 0.22 + Math.pow(Math.random(), 1.9) * 1.05,
      w: 0.6 + Math.random() * 1.8,
      ph: Math.random() * TAU,
      sp: 0.25 + Math.random() * 0.9
    }));
    const spawn = init => ({
      a: Math.random() * TAU,
      r: 1.02 + (init ? Math.random() * 2.2 : 0),
      v: 0.012 + Math.random() * 0.04,
      s: 0.5 + Math.random() * 1.4,
      o: 0.25 + Math.random() * 0.6,
      ph: Math.random() * TAU
    });
    const parts = Array.from({ length: 120 }, () => spawn(true));

    function resize() {
      dpr = Math.min(devicePixelRatio || 1, 2);
      W = canvas.clientWidth; H = canvas.clientHeight;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cx = W / 2; cy = H * (W < 600 ? 0.38 : 0.43);
      R = Math.min(W * (W < 600 ? 0.28 : 0.17), H * 0.24);
      if (reduce) draw(performance.now(), 0);
    }

    let last = performance.now();
    function draw(now, dt) {
      ctx.clearRect(0, 0, W, H);
      const t = now / 1000;

      // posición de la luna (en radios del sol)
      const e = reduce ? 1 : easeIO(clamp((now - entryStart - 350) / 4400, 0, 1));
      const sp = api.sp;
      const spe = Math.pow(sp, 1.25);
      smx += (mx - smx) * 0.05; smy += (my - smy) * 0.05;
      const ox = lerp(-2.15, 0, e) + spe * 2.4 + smx * 0.06;
      const oy = lerp(0.6, 0, e) - spe * 0.9 + smy * 0.06;
      const d = Math.hypot(ox, oy);
      const k = smooth(clamp(1 - d / 1.7, 0, 1)); // 1 = totalidad
      const fade = 1 - clamp(sp * 1.15, 0, 1);    // todo se apaga al salir de la portada

      ctx.globalCompositeOperation = 'lighter';

      // resplandor general del sol
      let g = ctx.createRadialGradient(cx, cy, R * 0.6, cx, cy, R * 3.6);
      g.addColorStop(0, `rgba(255,255,255,${(0.34 * (1 - k) + 0.1) * fade})`);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

      // corona
      const ca = (0.2 + 0.8 * k) * fade;
      g = ctx.createRadialGradient(cx, cy, R * 0.92, cx, cy, R * 3.3);
      g.addColorStop(0, `rgba(255,255,255,${0.95 * ca})`);
      g.addColorStop(0.1, `rgba(255,255,255,${0.62 * ca})`);
      g.addColorStop(0.32, `rgba(236,236,244,${0.2 * ca})`);
      g.addColorStop(0.62, `rgba(220,220,232,${0.06 * ca})`);
      g.addColorStop(1, 'rgba(220,220,232,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

      // rayos
      ctx.lineCap = 'round';
      for (const r of rays) {
        const flick = 0.85 + 0.15 * Math.sin(t * r.sp + r.ph);
        const len = R * r.l * (0.45 + 0.95 * k) * flick;
        const x0 = cx + Math.cos(r.a) * R * 0.97, y0 = cy + Math.sin(r.a) * R * 0.97;
        const x1 = cx + Math.cos(r.a) * (R * 0.97 + len), y1 = cy + Math.sin(r.a) * (R * 0.97 + len);
        const lg = ctx.createLinearGradient(x0, y0, x1, y1);
        lg.addColorStop(0, `rgba(255,255,255,${(0.06 + 0.36 * k) * fade})`);
        lg.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.strokeStyle = lg; ctx.lineWidth = r.w;
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
      }

      ctx.globalCompositeOperation = 'source-over';

      // sol
      const sg = ctx.createRadialGradient(cx, cy, 0, cx, cy, R);
      sg.addColorStop(0, '#ffffff'); sg.addColorStop(0.75, '#f1f1f4'); sg.addColorStop(1, '#d9dae1');
      ctx.globalAlpha = fade;
      ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.fill();
      ctx.globalAlpha = 1;

      // partículas que se alejan del sol y huyen del puntero
      ctx.globalCompositeOperation = 'lighter';
      for (const p of parts) {
        p.r += p.v * dt;
        if (p.r > 3.4) Object.assign(p, spawn(false));
        let x = cx + Math.cos(p.a) * p.r * R, y = cy + Math.sin(p.a) * p.r * R;
        const dx = x - px, dy = y - py, dd = Math.hypot(dx, dy);
        if (dd < 150 && dd > 0.1) { const push = (150 - dd) * 0.45; x += (dx / dd) * push; y += (dy / dd) * push; }
        const al = p.o * clamp(1 - (p.r - 1) / 2.4, 0, 1) * (0.25 + 0.75 * k) * (0.7 + 0.3 * Math.sin(t * 1.5 + p.ph)) * fade;
        if (al < 0.01) continue;
        ctx.fillStyle = `rgba(255,255,255,${al.toFixed(3)})`;
        ctx.beginPath(); ctx.arc(x, y, p.s, 0, TAU); ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';

      // luna
      const mxp = cx + ox * R, myp = cy + oy * R;
      const mg = ctx.createRadialGradient(mxp - R * 0.25, myp - R * 0.3, R * 0.1, mxp, myp, R * 1.02);
      mg.addColorStop(0, '#0c0c0f'); mg.addColorStop(1, '#020203');
      ctx.globalAlpha = fade || 0.001;
      ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(mxp, myp, R * 1.008, 0, TAU); ctx.fill();
      ctx.globalAlpha = 1;

      // anillo de diamante: el último destello justo antes de la totalidad
      const gl = clamp(1 - Math.abs(d - 0.11) / 0.16, 0, 1) * fade;
      if (gl > 0.01 && d > 0.001) {
        const gx = cx - (ox / d) * R * 0.985, gy = cy - (oy / d) * R * 0.985;
        ctx.globalCompositeOperation = 'lighter';
        const dg = ctx.createRadialGradient(gx, gy, 0, gx, gy, R * 0.6);
        dg.addColorStop(0, `rgba(255,255,255,${0.95 * gl})`);
        dg.addColorStop(0.12, `rgba(255,255,255,${0.55 * gl})`);
        dg.addColorStop(0.4, `rgba(255,255,255,${0.12 * gl})`);
        dg.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = dg; ctx.beginPath(); ctx.arc(gx, gy, R * 0.6, 0, TAU); ctx.fill();
        ctx.globalCompositeOperation = 'source-over';
      }
    }

    function loop(now) {
      requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (!visible || document.hidden || !started) return;
      draw(now, dt);
    }

    addEventListener('resize', resize);
    addEventListener('pointermove', e => {
      if (e.pointerType === 'touch') return;
      mx = (e.clientX / innerWidth - 0.5) * 2; my = (e.clientY / innerHeight - 0.5) * 2;
      const rc = canvas.getBoundingClientRect(); px = e.clientX - rc.left; py = e.clientY - rc.top;
    }, { passive: true });
    new IntersectionObserver(([en]) => { visible = en.isIntersecting; }, { rootMargin: '80px' }).observe(hero);

    resize();
    if (reduce) { draw(performance.now(), 0); return api; }
    // fotograma inicial con la luna fuera, sin esperar a "start"
    started = true; entryStart = performance.now() + 1e7; draw(performance.now(), 0); started = false;
    requestAnimationFrame(loop);
    return api;
  }

  function initStars(canvas) {
    const ctx = canvas.getContext('2d');
    let W, H, dpr, list = [], last = 0;
    function resize() {
      dpr = Math.min(devicePixelRatio || 1, 2);
      W = innerWidth; H = innerHeight;
      canvas.width = W * dpr; canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.min(260, Math.floor((W * H) / 7500));
      list = Array.from({ length: n }, () => {
        const z = Math.random();
        return { x: Math.random() * W, y: Math.random() * H, z, r: 0.3 + z * 1.0, a: 0.12 + z * 0.5, s: 0.3 + Math.random() * 1.2, p: Math.random() * TAU };
      });
      draw(performance.now());
    }
    function draw(t) {
      ctx.clearRect(0, 0, W, H);
      const sy = scrollY;
      for (const s of list) {
        let y = (s.y - sy * s.z * 0.22) % H; if (y < 0) y += H;
        const a = reduce ? s.a : s.a * (0.65 + 0.35 * Math.sin(t / 1000 * s.s + s.p));
        ctx.fillStyle = `rgba(240,240,246,${a.toFixed(3)})`;
        ctx.beginPath(); ctx.arc(s.x, y, s.r, 0, TAU); ctx.fill();
      }
    }
    function loop(t) {
      requestAnimationFrame(loop);
      if (document.hidden || t - last < 40) return;
      last = t; draw(t);
    }
    addEventListener('resize', resize);
    resize();
    if (!reduce) requestAnimationFrame(loop);
    else addEventListener('scroll', () => draw(performance.now()), { passive: true });
  }

  window.EclipseSky = {
    init({ sky, stars, hero }) {
      if (stars) initStars(stars);
      return initEclipse(sky, hero);
    }
  };
})();
