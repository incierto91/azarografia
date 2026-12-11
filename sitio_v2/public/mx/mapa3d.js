/* Mapa 3D en Canvas 2D (sin WebGL ni dependencias). Cada punto es un trabajo; posiciones = mapa publicado (ForceAtlas2);
   altura = tema (como en el sitio vigente). Rotación automática lenta, arrastre, rueda/pinza para acercar, toque para ver un trabajo. */
(function () {
  const COL = ["#1f4e8c", "#c2412d", "#2f6b4f", "#8a5a9e", "#c98a1b", "#3a8fa8", "#6b8e23", "#b5577a", "#4f7d6b", "#7a6a55", "#d06a3a", "#5566aa", "#a0522d", "#8a8c94"];
  const COLD = ["#86aee6", "#f0806b", "#7cc4a0", "#c79be0", "#f0bb5a", "#7cc9de", "#a9cd5f", "#e892b4", "#8fc2ad", "#c2b29a", "#f39a6b", "#9aa8e8", "#d98b62", "#9a9ca3"];
  function crear(canvas, D, op) {
    op = Object.assign({ mini: false, alClic: null, alturaTema: 0.55 }, op || {});
    const oscuro = matchMedia("(prefers-color-scheme: dark)").matches, PAL = oscuro ? COLD : COL;
    const n = D.x.length, X = new Float32Array(n), Z = new Float32Array(n), H = new Float32Array(n), S = new Float32Array(n);
    let mx = 0, my = 0; for (let i = 0; i < n; i++) { mx += D.x[i]; my += D.y[i]; } mx /= n; my /= n;
    const ds = []; for (let i = 0; i < n; i++) ds.push(Math.hypot(D.x[i] - mx, D.y[i] - my)); const sd = ds.slice().sort((a, b) => a - b)[Math.floor(n * 0.985)] || 1;
    for (let i = 0; i < n; i++) { X[i] = (D.x[i] - mx) / sd; Z[i] = (D.y[i] - my) / sd; H[i] = D.z[i] / 450; S[i] = 0.7 + Math.log10(1 + D.c[i]) * 0.95; }
    const orden = Array.from({ length: n }, (_, i) => i).sort((a, b) => D.c[a] - D.c[b]);
    const grandes = orden.filter((i) => D.c[i] >= 60);
    const PX = new Float32Array(n), PY = new Float32Array(n), PZ = new Float32Array(n);
    let yaw = 0.6, pitch = op.mini ? 0.62 : 0.5, zoom = 1, alt = op.alturaTema, altObj = alt, auto = !matchMedia("(prefers-reduced-motion: reduce)").matches;
    let tema = -1, dest = null, sel = -1, vivo = true, w = 0, h = 0, dpr = 1, ultimo = 0, sucio = true;
    const ctx = canvas.getContext("2d");
    function medir() { dpr = Math.min(devicePixelRatio || 1, 2); w = canvas.clientWidth; h = canvas.clientHeight; canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); sucio = true; }
    medir(); const ro = new ResizeObserver(medir); ro.observe(canvas);
    function proyectar() {
      const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), R = Math.min(w, h) * (op.mini ? 0.5 : 0.42) * zoom, cam = 3.2;
      for (let i = 0; i < n; i++) {
        const x = X[i] * cy - Z[i] * sy, z0 = X[i] * sy + Z[i] * cy, y = H[i] * alt;
        const yy = y * cp - z0 * sp, zz = y * sp + z0 * cp, f = cam / (cam + zz);
        PX[i] = w / 2 + x * R * f; PY[i] = h / 2 - yy * R * f + (op.mini ? 0 : h * 0.03); PZ[i] = f;
      }
    }
    function dibujar() {
      proyectar(); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
      const k = Math.min(w, h) / 700 * Math.sqrt(zoom) * (op.mini ? 1.5 : 1);
      const atenuar = dest || tema >= 0;
      for (let t = 0; t < 14; t++) {
        ctx.fillStyle = PAL[t]; const on = !atenuar || (tema >= 0 ? t === tema : false);
        ctx.globalAlpha = on ? (op.mini ? 0.55 : 0.62) : 0.07;
        for (let j = 0; j < n; j++) { const i = orden[j]; if (D.t[i] !== t || D.c[i] >= 60) continue; const s = S[i] * k * PZ[i]; ctx.fillRect(PX[i] - s / 2, PY[i] - s / 2, s, s); }
      }
      for (const i of grandes) { const on = !atenuar || (tema >= 0 && D.t[i] === tema); ctx.globalAlpha = on ? 0.85 : 0.08; ctx.fillStyle = PAL[D.t[i]]; const s = S[i] * k * PZ[i] * 1.1; ctx.beginPath(); ctx.arc(PX[i], PY[i], s / 1.6, 0, 6.283); ctx.fill(); }
      if (dest) { ctx.globalAlpha = 1; for (const i of dest) { const s = Math.max(5, S[i] * k * PZ[i] * 1.5); ctx.fillStyle = oscuro ? "#f0806b" : "#c2412d"; ctx.beginPath(); ctx.arc(PX[i], PY[i], s, 0, 6.283); ctx.fill(); ctx.strokeStyle = oscuro ? "#121417" : "#fffdf8"; ctx.lineWidth = 1.5; ctx.stroke(); } }
      if (sel >= 0) { ctx.globalAlpha = 1; ctx.strokeStyle = oscuro ? "#ecebe6" : "#1a1c22"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(PX[sel], PY[sel], 10, 0, 6.283); ctx.stroke(); }
      ctx.globalAlpha = 1;
    }
    function bucle(ts) {
      if (!vivo) return; const dt = Math.min(64, ts - (ultimo || ts)); ultimo = ts;
      if (auto) { yaw += dt * (op.mini ? 0.00012 : 0.00008); sucio = true; }
      if (Math.abs(altObj - alt) > 0.002) { alt += (altObj - alt) * 0.12; sucio = true; }
      if (sucio && visible) { dibujar(); sucio = false; }
      requestAnimationFrame(bucle);
    }
    let visible = true; const io = new IntersectionObserver((e) => { visible = e[0].isIntersecting; }); io.observe(canvas);
    requestAnimationFrame(bucle);
    if (!op.mini) {
      let arr = null, pinza = null, movido = false; const ptrs = new Map();
      canvas.addEventListener("pointerdown", (e) => { canvas.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]); arr = [e.clientX, e.clientY, yaw, pitch]; movido = false; auto = false; if (ptrs.size === 2) { const p = [...ptrs.values()]; pinza = [Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]), zoom]; } });
      canvas.addEventListener("pointermove", (e) => { if (!ptrs.has(e.pointerId)) return; ptrs.set(e.pointerId, [e.clientX, e.clientY]);
        if (ptrs.size === 2 && pinza) { const p = [...ptrs.values()]; zoom = Math.max(0.6, Math.min(6, pinza[1] * Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]) / pinza[0])); movido = true; sucio = true; return; }
        if (!arr) return; const dx = e.clientX - arr[0], dy = e.clientY - arr[1]; if (Math.abs(dx) + Math.abs(dy) > 4) movido = true;
        yaw = arr[2] + dx * 0.006; pitch = Math.max(0.05, Math.min(1.45, arr[3] + dy * 0.004)); sucio = true; });
      const fin = (e) => { ptrs.delete(e.pointerId); if (ptrs.size < 2) pinza = null;
        if (arr && !movido && op.alClic) { const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let b = -1, bd = 16 * 16;
          for (let i = 0; i < n; i++) { const dx = PX[i] - x, dy = PY[i] - y, dd = dx * dx + dy * dy; if (dd < bd && (tema < 0 || D.t[i] === tema)) { bd = dd; b = i; } }
          sel = b; sucio = true; op.alClic(b); }
        arr = null; };
      canvas.addEventListener("pointerup", fin); canvas.addEventListener("pointercancel", fin);
      canvas.addEventListener("wheel", (e) => { e.preventDefault(); zoom = Math.max(0.6, Math.min(6, zoom * Math.exp(-e.deltaY * 0.0015))); sucio = true; }, { passive: false });
    }
    return {
      tema(t) { tema = t; sucio = true; }, destacar(idx) { dest = idx && idx.length ? idx : null; sucio = true; },
      seleccionar(i) { sel = i; sucio = true; }, aplanar(si) { altObj = si ? 0 : op.alturaTema; }, girar(si) { auto = si; },
      zoom(f) { zoom = Math.max(0.6, Math.min(6, zoom * f)); sucio = true; }, colores: PAL,
      detener() { vivo = false; ro.disconnect(); io.disconnect(); }
    };
  }
  window.Mapa3D = { crear, COL, COLD };
})();
