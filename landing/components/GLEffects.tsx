'use client';

import { useEffect, useRef } from 'react';
import { createDots, put, reducedMotion, STRIDE } from './gl';

const INK = [11 / 255, 11 / 255, 15 / 255] as const;

/**
 * Page background: a faint grid of dots. Dots near the cursor lift and darken,
 * and a slow wave passes through the grid.
 */
export function DotField() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const dots = createDots(canvas);
    if (!dots) return;
    const still = reducedMotion();
    const GAP = 26;
    let w = 0, h = 0, cols = 0, rows = 0, ox = 0, oy = 0, n = 0;
    let data = new Float32Array(0);
    let tx = -1e5, ty = -1e5, mx = -1e5, my = -1e5;
    let raf = 0;
    const t0 = performance.now();

    const layout = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      dots.resize(w, h);
      cols = Math.ceil(w / GAP) + 1;
      rows = Math.ceil(h / GAP) + 1;
      ox = (w - (cols - 1) * GAP) / 2;
      oy = (h - (rows - 1) * GAP) / 2;
      n = cols * rows;
      data = new Float32Array(n * STRIDE);
    };

    const frame = (now: number) => {
      const t = (now - t0) / 1000;
      mx += (tx - mx) * 0.12;
      my += (ty - my) * 0.12;
      const fade = still ? 1 : Math.min(1, t / 0.9);
      let i = 0;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = ox + c * GAP, y = oy + r * GAP;
          const dx = x - mx, dy = y - my;
          const d2 = dx * dx + dy * dy;
          const f = Math.exp(-d2 / 22500);
          const d = Math.sqrt(d2) || 1;
          const wave = still ? 0.5 : 0.5 + 0.5 * Math.sin(t * 0.7 - x * 0.008 - y * 0.006);
          put(data, i++, x + (dx / d) * f * 7, y + (dy / d) * f * 7, 2 + 2.6 * f + 0.4 * wave, INK[0], INK[1], INK[2], (0.075 + 0.05 * wave + 0.32 * f) * fade);
        }
      }
      dots.draw(data, n);
      if (!still) raf = requestAnimationFrame(frame);
    };

    const move = (e: PointerEvent) => {
      if (e.pointerType === 'touch' || still) return;
      if (mx < -1e4) { mx = e.clientX; my = e.clientY; }
      tx = e.clientX;
      ty = e.clientY;
    };
    const leave = () => { tx = ty = -1e5; };
    const resize = () => { layout(); if (still) frame(performance.now()); };

    layout();
    raf = requestAnimationFrame(frame);
    window.addEventListener('pointermove', move, { passive: true });
    document.documentElement.addEventListener('pointerleave', leave);
    window.addEventListener('resize', resize);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', move);
      document.documentElement.removeEventListener('pointerleave', leave);
      window.removeEventListener('resize', resize);
      dots.dispose();
    };
  }, []);

  return <canvas ref={ref} className="gl-bg" aria-hidden="true" />;
}

/**
 * The hero phone's year grid. Today's dot glows, dots swell under the cursor,
 * and a soft ripple leaves today every few seconds.
 */
export function HeroDots({ cols, total, passed }: { cols: number; total: number; passed: number }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const box = canvas?.parentElement;
    if (!canvas || !box || passed < 0) return;
    const dots = createDots(canvas);
    if (!dots) return;
    const still = reducedMotion();
    const rows = Math.ceil(total / cols);
    const data = new Float32Array((total + 1) * STRIDE);
    let cell = 0, pad = 0, raf = 0;
    let tx = -1e5, ty = -1e5, mx = -1e5, my = -1e5;
    const ripples: { x: number; y: number; t: number }[] = [];
    const t0 = performance.now();
    let nextAuto = 1.2;

    const layout = () => {
      const W = box.clientWidth;
      cell = W / cols;
      pad = cell * 3;
      const cw = W + pad * 2, ch = rows * cell + pad * 2;
      Object.assign(canvas.style, { left: `${-pad}px`, top: `${-pad}px`, width: `${cw}px`, height: `${ch}px` });
      dots.resize(cw, ch);
    };
    const at = (i: number) => [pad + (i % cols) * cell + cell / 2, pad + Math.floor(i / cols) * cell + cell / 2];

    const frame = (now: number) => {
      const t = (now - t0) / 1000;
      mx += (tx - mx) * 0.18;
      my += (ty - my) * 0.18;
      if (!still && t > nextAuto) {
        const [x, y] = at(passed);
        ripples.push({ x, y, t });
        nextAuto = t + 4.5;
      }
      while (ripples.length && t - ripples[0].t > 2.2) ripples.shift();

      const R2 = (cell * 2.4) ** 2;
      for (let i = 0; i < total; i++) {
        const [x, y] = at(i);
        const dx = x - mx, dy = y - my;
        let f = Math.exp(-(dx * dx + dy * dy) / R2);
        let g = 0;
        for (const rp of ripples) {
          const life = (t - rp.t) / 2.2;
          const ring = life * cell * 16;
          const dist = Math.hypot(x - rp.x, y - rp.y);
          g += Math.exp(-(((dist - ring) / (cell * 1.4)) ** 2)) * (1 - life);
        }
        if (still) f = g = 0;
        const lift = Math.min(1, f + g * 0.6);
        const size = cell * 0.66 * (1 + 0.42 * f + 0.22 * g);
        if (i <= passed) put(data, i, x, y, size, 1, 1, 1, 1);
        else {
          const v = 0.149 + 0.22 * lift; // #262628 → lighter grey
          put(data, i, x, y, size, v, v, v + 0.004, 1);
        }
      }
      const [hx, hy] = at(passed);
      const breathe = still ? 0.7 : 0.35 + 0.6 * (0.5 + 0.5 * Math.sin((t / 2.4) * Math.PI * 2));
      put(data, total, hx, hy, cell * 2.9, 1, 1, 1, breathe, 1);
      dots.draw(data, total + 1);
      if (!still) raf = requestAnimationFrame(frame);
    };

    const screen = box.closest('.hero-screen') as HTMLElement | null;
    const local = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    };
    const move = (e: PointerEvent) => {
      const [x, y] = local(e);
      if (mx < -1e4) { mx = x; my = y; }
      tx = x;
      ty = y;
    };
    const leave = () => { tx = ty = -1e5; };
    const down = (e: PointerEvent) => {
      const [x, y] = local(e);
      ripples.push({ x, y, t: (performance.now() - t0) / 1000 });
    };
    const ro = new ResizeObserver(() => { layout(); if (still) frame(performance.now()); });

    layout();
    ro.observe(box);
    box.classList.add('gl-on');
    raf = requestAnimationFrame(frame);
    if (!still && screen) {
      screen.addEventListener('pointermove', move);
      screen.addEventListener('pointerleave', leave);
      screen.addEventListener('pointerdown', down);
    }
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      box.classList.remove('gl-on');
      screen?.removeEventListener('pointermove', move);
      screen?.removeEventListener('pointerleave', leave);
      screen?.removeEventListener('pointerdown', down);
      dots.dispose();
    };
  }, [cols, total, passed]);

  return <canvas ref={ref} className="hs-gl" aria-hidden="true" />;
}

/**
 * 404: rebuilds the "404" glyphs from dots, placed exactly where the real text sits.
 * The dots settle into place, scatter from the cursor and spring back.
 */
export function NotFoundDots() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const page = canvas?.closest('.nf') as HTMLElement | null;
    if (!canvas || !page) return;
    const dots = createDots(canvas);
    if (!dots) return;
    const still = reducedMotion();
    let hx = new Float32Array(0), hy = hx, px = hx, py = hx, vx = hx, vy = hx;
    let n = 0, step = 6, data = new Float32Array(0);
    let mx = -1e5, my = -1e5, raf = 0, alive = true, t0 = performance.now();

    /** Draw the real glyphs into a 2D canvas, then keep a dot wherever there is ink. */
    const sample = (intro: boolean) => {
      const W = window.innerWidth, H = window.innerHeight;
      dots.resize(W, H);
      const off = document.createElement('canvas');
      off.width = W;
      off.height = H;
      const ctx = off.getContext('2d', { willReadFrequently: true });
      if (!ctx) return false;
      let fs = 0;
      for (const g of page.querySelectorAll<HTMLElement>('.nf-four')) {
        const tn = [...g.childNodes].find((c) => c.nodeType === 3 && c.textContent?.trim()) as Text | undefined;
        if (!tn) continue;
        const text = tn.textContent ?? '';
        const ch = text.trim();
        const idx = text.indexOf(ch);
        const range = document.createRange();
        range.setStart(tn, idx);
        range.setEnd(tn, idx + ch.length);
        const left = range.getBoundingClientRect().left;
        const probe = document.createElement('i');
        probe.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline';
        tn.parentNode?.insertBefore(probe, tn.nextSibling);
        const base = probe.getBoundingClientRect().top;
        probe.remove();
        const cs = getComputedStyle(g);
        fs = Math.max(fs, parseFloat(cs.fontSize));
        ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
        ctx.fillStyle = '#000';
        ctx.fillText(ch, left, base);
      }
      step = Math.max(4, Math.min(8, Math.round(fs / 110)));
      const img = ctx.getImageData(0, 0, W, H).data;
      const xs: number[] = [], ys: number[] = [];
      for (let y = step / 2; y < H; y += step) {
        for (let x = step / 2; x < W; x += step) {
          if (img[(Math.floor(y) * W + Math.floor(x)) * 4 + 3] > 127) { xs.push(x); ys.push(y); }
        }
      }
      n = xs.length;
      hx = Float32Array.from(xs);
      hy = Float32Array.from(ys);
      px = new Float32Array(n);
      py = new Float32Array(n);
      vx = new Float32Array(n);
      vy = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        if (intro && !still) {
          const a = Math.random() * Math.PI * 2, r = Math.pow(Math.random(), 0.6) * Math.max(W, H) * 0.35;
          px[i] = hx[i] + Math.cos(a) * r;
          py[i] = hy[i] + Math.sin(a) * r;
        } else {
          px[i] = hx[i];
          py[i] = hy[i];
        }
      }
      data = new Float32Array(n * STRIDE);
      return n > 0;
    };

    const frame = (now: number) => {
      const t = (now - t0) / 1000;
      const fade = still ? 1 : Math.min(1, t / 0.8);
      const R = Math.max(90, step * 18), R2 = R * R;
      const base = step * 0.78;
      for (let i = 0; i < n; i++) {
        if (!still) {
          let ax = (hx[i] - px[i]) * 0.045, ay = (hy[i] - py[i]) * 0.045;
          const dx = px[i] - mx, dy = py[i] - my, d2 = dx * dx + dy * dy;
          if (d2 < R2) {
            const d = Math.sqrt(d2) || 1, f = 1 - d / R;
            ax += (dx / d) * f * f * 9;
            ay += (dy / d) * f * f * 9;
          }
          vx[i] = (vx[i] + ax) * 0.84;
          vy[i] = (vy[i] + ay) * 0.84;
          px[i] += vx[i];
          py[i] += vy[i];
        }
        put(data, i, px[i], py[i], base, INK[0], INK[1], INK[2], fade);
      }
      dots.draw(data, n);
      if (!still) raf = requestAnimationFrame(frame);
    };

    const move = (e: PointerEvent) => { mx = e.clientX; my = e.clientY; };
    const leave = () => { mx = my = -1e5; };
    let timer = 0;
    const resize = () => {
      clearTimeout(timer);
      timer = window.setTimeout(() => { if (sample(false) && still) frame(performance.now()); }, 120);
    };

    document.fonts.ready.then(() => {
      if (!alive || !sample(true)) return;
      page.classList.add('gl-on');
      t0 = performance.now();
      raf = requestAnimationFrame(frame);
      if (!still) {
        window.addEventListener('pointermove', move, { passive: true });
        document.documentElement.addEventListener('pointerleave', leave);
      }
      window.addEventListener('resize', resize);
    });

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      clearTimeout(timer);
      page.classList.remove('gl-on');
      window.removeEventListener('pointermove', move);
      document.documentElement.removeEventListener('pointerleave', leave);
      window.removeEventListener('resize', resize);
      dots.dispose();
    };
  }, []);

  return <canvas ref={ref} className="nf-gl" aria-hidden="true" />;
}
