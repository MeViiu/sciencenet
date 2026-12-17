"use client";
import { useEffect, useRef } from "react";

type Star = { x: number; y: number; r: number; p: number; s: number; z: number };

/** Animowane tło: migoczące gwiazdy, delikatna paralaksa myszy. */
export default function Starfield() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0, h = 0, raf = 0, mx = 0, my = 0;
    let stars: Star[] = [];

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      stars = Array.from({ length: Math.round((w * h) / 22000) }, () => ({
        x: Math.random() * w, y: Math.random() * h, r: Math.random() * 1.4 + 0.3,
        p: Math.random() * Math.PI * 2, s: Math.random() * 0.008 + 0.002, z: Math.random() * 0.8 + 0.2,
      }));
    };
    const onMove = (e: MouseEvent) => { mx = e.clientX / w - 0.5; my = e.clientY / h - 0.5; };

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      for (const s of stars) {
        s.p += s.s;
        const a = reduce ? 0.7 : 0.4 + Math.sin(s.p) * 0.15;
        const x = s.x - mx * 10 * s.z, y = s.y - my * 10 * s.z;
        ctx.globalAlpha = Math.max(0.05, a);
        ctx.fillStyle = s.z > 0.7 ? "#cfe0ff" : "#ffffff";
        ctx.beginPath(); ctx.arc(x, y, s.r * s.z + 0.2, 0, Math.PI * 2); ctx.fill();
      }
      if (!reduce) {
        raf = requestAnimationFrame(draw);
      }
    };

    resize(); draw();
    window.addEventListener("resize", resize);
    window.addEventListener("mousemove", onMove);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", resize); window.removeEventListener("mousemove", onMove); };
  }, []);

  return <canvas ref={ref} className="starfield" aria-hidden />;
}
