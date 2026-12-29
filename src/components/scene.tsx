"use client";

import { useEffect, useRef, useState } from "react";

export function Scene() {
  const ref = useRef<HTMLCanvasElement>(null);
  const [available, setAvailable] = useState(false);

  useEffect(() => {
    const canvas = ref.current!;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false, disposed = false;
    let stop: (() => void) | undefined;
    async function sync() {
      if (disposed) return;
      if (motion.matches || !visible || document.hidden) {
        stop?.();
        stop = undefined;
        setAvailable(false);
        return;
      }
      const scene = await import("./orbit").catch(() => null);
      if (disposed || motion.matches || !visible || document.hidden || stop) return;
      stop = scene?.startOrbit(canvas);
      setAvailable(Boolean(stop));
    }
    function loseContext(event: Event) {
      event.preventDefault();
      stop?.();
      stop = undefined;
      setAvailable(false);
    }
    canvas.addEventListener("webglcontextlost", loseContext);
    canvas.addEventListener("webglcontextrestored", sync);
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      void sync();
    });
    observer.observe(canvas);
    motion.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      disposed = true;
      observer.disconnect();
      canvas.removeEventListener("webglcontextlost", loseContext);
      canvas.removeEventListener("webglcontextrestored", sync);
      motion.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
      stop?.();
    };
  }, []);

  return (
    <div className="space" aria-hidden="true">
      <canvas ref={ref} style={{ opacity: available ? 1 : 0 }} />
    </div>
  );
}
