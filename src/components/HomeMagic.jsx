import { useEffect, useRef, useState } from 'react';

// Two orbiting spell trails, rising sparks and converging bolts. The cover stays
// at its original geometry. No animation library or extra image downloads.
export function HomeMagic({ locale }) {
  const surface = useRef(null);
  const [paused, setPaused] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const el = surface.current,
      ctx = el.getContext('2d');
    if (!ctx) return;
    const tau = 2 * Math.PI;
    let frame,
      last = -100,
      w,
      h;
    const resize = () => {
      w = el.clientWidth;
      h = el.clientHeight;
      const ratio = Math.min(devicePixelRatio || 1, 2);
      el.width = w * ratio;
      el.height = h * ratio;
      ctx.scale(ratio, ratio);
      ctx.globalCompositeOperation = 'lighter';
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(el);
    function light(x, y, r, color) {
      const glow = ctx.createRadialGradient(x, y, 0, x, y, r);
      glow.addColorStop(0, '#fff');
      glow.addColorStop(0.2, color);
      glow.addColorStop(1, color + '00');
      ctx.fillStyle = glow;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    function paint(ms) {
      frame = requestAnimationFrame(paint);
      if (ms - last < 32) return;
      last = ms;
      const t = ms / 1000;
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < 52; i++) {
        const p = (i * 0.619 + t * (0.09 + 0.013 * (i % 7))) % 1;
        const x = w * ((i * 0.38197) % 1) + 14 * Math.sin(i + t * 1.6 + p * 5);
        const y = h * (1 - 0.84 * p);
        ctx.globalAlpha = Math.sin(p * Math.PI) * (0.65 + 0.32 * Math.cos(i + t * 4));
        light(x, y, 2 + (i % 4), i % 3 === 0 ? '#ff9f2d' : x < w / 2 ? '#36afff' : '#ff65ed');
      }
      for (const sign of [-1, 1]) {
        const color = sign < 0 ? '#29acff' : '#cf46ff';
        const phase = (t / 4.8 + (sign + 1) * 0.22) % 1;
        const point = (p) => {
          const a = p * tau;
          return [
            w * (0.5 + sign * (0.31 + 0.21 * Math.cos(a))),
            h * (0.84 - 0.085 * Math.sin(a) - 0.08 * Math.cos(a)),
          ];
        };
        for (let j = 0; j < 30; j++) {
          ctx.globalAlpha = (1 - j / 30) * 0.84;
          ctx.strokeStyle = color;
          ctx.lineWidth = 2.7 - j * 0.075;
          ctx.beginPath();
          ctx.moveTo(...point(phase - j * 0.009));
          ctx.lineTo(...point(phase - (j + 1) * 0.009));
          ctx.stroke();
        }
        light(...point(phase), 14, color);
        const pulse = (t / 5.6) % 1;
        if (pulse < 0.26) {
          ctx.globalAlpha = Math.sin((pulse / 0.26) * Math.PI) * 0.85;
          ctx.strokeStyle = color;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          for (let i = 0; i <= 18; i++) {
            const f = i / 18;
            ctx.lineTo(
              w * (0.5 + sign * (1 - f) * 0.52),
              h * (0.45 + 0.13 * Math.sin(f * Math.PI)) +
                Math.sin(f * Math.PI) * Math.sin(i * 73 + Math.floor(t * 8)) * 10,
            );
          }
          ctx.stroke();
          light(w * 0.5, h * 0.45, 27, '#ff7622');
        }
      }
    }
    if (!paused) frame = requestAnimationFrame(paint);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [paused]);
  const labels = {
    en: ['Pause effects', 'Play effects'],
    th: ['หยุดเอฟเฟกต์', 'เล่นเอฟเฟกต์'],
    id: ['Jeda efek', 'Putar efek'],
  }[locale] || ['暫停動畫', '播放動畫'];
  return (
    <>
      <canvas aria-hidden="true" ref={surface} className="home-magic" />
      <button
        className="magic-toggle"
        type="button"
        aria-label={labels[Number(paused)]}
        onClick={() => setPaused((v) => !v)}
      >
        {paused ? '▶' : 'Ⅱ'}
      </button>
    </>
  );
}
