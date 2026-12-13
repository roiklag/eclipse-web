/* ECLIPSE — campo 3D (three.js)
   Se carga solo cuando la sección de estado se acerca a la pantalla.
   Una esfera oscura con borde de luz y una nube de partículas que gira con el scroll y el ratón. */
const THREE_URL = new URL('../assets/vendor/three.module.js', import.meta.url).href;

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export async function mountField(host) {
  const THREE = await import(THREE_URL);

  const canvas = document.createElement('canvas');
  host.appendChild(canvas);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
  camera.position.set(0, 0, 10);

  // Eclipse: esfera casi negra con un halo de luz detrás
  const group = new THREE.Group();
  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(1.7, 72, 72),
    new THREE.MeshBasicMaterial({ color: 0x030304 })
  );
  const halo = new THREE.Mesh(
    new THREE.SphereGeometry(1.86, 72, 72),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.07, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  const rim = new THREE.Mesh(
    new THREE.SphereGeometry(1.72, 72, 72),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.BackSide })
  );
  group.add(halo, rim, moon);
  scene.add(group);

  // Nube de partículas repartidas en una cáscara alrededor del eclipse
  const N = 2400;
  const pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const u = Math.random() * 2 - 1;
    const t = Math.random() * Math.PI * 2;
    const r = 2.6 + Math.pow(Math.random(), 0.7) * 4.2;
    const s = Math.sqrt(1 - u * u);
    pos[i * 3] = Math.cos(t) * s * r;
    pos[i * 3 + 1] = u * r * 0.62;
    pos[i * 3 + 2] = Math.sin(t) * s * r;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({
    color: 0xffffff, size: 0.03, transparent: true, opacity: 0.8,
    depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true
  });
  const points = new THREE.Points(geo, mat);
  scene.add(points);

  let w = 0, h = 0;
  function resize() {
    w = host.clientWidth; h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener('resize', resize);

  let mx = 0, my = 0, smx = 0, smy = 0, visible = true;
  window.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return;
    mx = e.clientX / window.innerWidth - 0.5;
    my = e.clientY / window.innerHeight - 0.5;
  }, { passive: true });

  new IntersectionObserver(([en]) => { visible = en.isIntersecting; }, { rootMargin: '120px' }).observe(host);

  const t0 = performance.now();
  let ready = false;
  function tick(now) {
    requestAnimationFrame(tick);
    if (!visible || document.hidden) return;
    const t = (now - t0) / 1000;
    const r = host.getBoundingClientRect();
    const p = clamp((window.innerHeight - r.top) / (window.innerHeight + r.height), 0, 1);

    smx += (mx - smx) * 0.04;
    smy += (my - smy) * 0.04;

    points.rotation.y = t * 0.04 + p * 1.4 + smx * 0.35;
    points.rotation.x = 0.2 + smy * 0.25;
    group.rotation.y = p * 0.5 - smx * 0.25;
    group.rotation.x = smy * 0.12;

    renderer.render(scene, camera);
    if (!ready) { ready = true; host.classList.add('on'); }
  }
  requestAnimationFrame(tick);
}
