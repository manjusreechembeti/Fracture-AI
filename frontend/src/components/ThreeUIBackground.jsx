import React, { Suspense, lazy, useEffect, useRef, useState } from "react";
import { useTheme } from "../context/ThemeContext";

const DotMatrixBackground = lazy(() =>
  import("@designcodeio/threeui/components/DotMatrixBackground").then((mod) => ({
    default: mod.DotMatrixBackground,
  }))
);

/**
 * ThreeUI Background Wrapper
 * Integrates @designcodeio/threeui DotMatrixBackground WebGL shader with an
 * optional subtle interactive spatial particle layer, adapted strictly to the
 * FractureAI palette (#0A1828, #178582, #BFA181) and both Light/Dark modes.
 */
export default function ThreeUIBackground({
  variant = "hero",
  density = "normal",
  showScanLine = true,
}) {
  const { isDark } = useTheme();
  const canvasRef = useRef(null);
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== "undefined"
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false
  );

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = (e) => setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationFrameId = 0;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener("resize", handleResize);

    let mouseX = width / 2;
    let mouseY = height / 2;
    const handleMouseMove = (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
    };
    window.addEventListener("mousemove", handleMouseMove, { passive: true });

    const divisor = density === "dense" ? 24000 : density === "subtle" ? 48000 : 32000;
    const nodeCount = Math.min(reducedMotion ? 14 : 42, Math.max(10, Math.floor((width * height) / divisor)));
    const nodes = Array.from({ length: nodeCount }, (_, idx) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      z: Math.random() * 1.6 + 0.6,
      vx: (Math.random() - 0.5) * (reducedMotion ? 0 : 0.28),
      vy: (Math.random() - 0.5) * (reducedMotion ? 0 : 0.28),
      radius: Math.random() * 1.6 + 0.8,
      baseAlpha: Math.random() * 0.35 + 0.15,
      isGold: idx % 6 === 0,
    }));

    let scanY = 0;

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      if (showScanLine && !reducedMotion) {
        scanY = (scanY + 0.65) % (height + 80);
        const scanGrad = ctx.createLinearGradient(0, scanY - 45, 0, scanY + 45);
        scanGrad.addColorStop(0, "rgba(23, 133, 130, 0)");
        scanGrad.addColorStop(0.5, isDark ? "rgba(23, 133, 130, 0.05)" : "rgba(23, 133, 130, 0.035)");
        scanGrad.addColorStop(1, "rgba(23, 133, 130, 0)");
        ctx.fillStyle = scanGrad;
        ctx.fillRect(0, scanY - 45, width, 90);
      }

      const offsetX = (mouseX - width / 2) * 0.012;
      const offsetY = (mouseY - height / 2) * 0.012;

      for (let i = 0; i < nodes.length; i++) {
        const node = nodes[i];
        if (!reducedMotion) {
          node.x += node.vx * node.z;
          node.y += node.vy * node.z;
          if (node.x < 0 || node.x > width) node.vx *= -1;
          if (node.y < 0 || node.y > height) node.vy *= -1;
        }

        const rx = node.x + offsetX * node.z;
        const ry = node.y + offsetY * node.z;

        ctx.beginPath();
        ctx.arc(rx, ry, node.radius * (0.8 + node.z * 0.15), 0, Math.PI * 2);
        if (node.isGold) {
          ctx.fillStyle = `rgba(191, 161, 129, ${node.baseAlpha * (isDark ? 0.8 : 0.55)})`;
        } else {
          ctx.fillStyle = `rgba(23, 133, 130, ${node.baseAlpha * (isDark ? 0.9 : 0.6)})`;
        }
        ctx.fill();

        for (let j = i + 1; j < nodes.length; j++) {
          const other = nodes[j];
          const ox = other.x + offsetX * other.z;
          const oy = other.y + offsetY * other.z;
          const dx = rx - ox;
          const dy = ry - oy;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 130) {
            const alpha = (1 - dist / 130) * (isDark ? 0.12 : 0.08);
            ctx.beginPath();
            ctx.moveTo(rx, ry);
            ctx.lineTo(ox, oy);
            ctx.strokeStyle = `rgba(23, 133, 130, ${alpha})`;
            ctx.lineWidth = 0.7;
            ctx.stroke();
          }
        }
      }

      if (!reducedMotion) {
        animationFrameId = requestAnimationFrame(render);
      }
    };

    render();

    return () => {
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("mousemove", handleMouseMove);
      if (animationFrameId) cancelAnimationFrame(animationFrameId);
    };
  }, [density, showScanLine, isDark, reducedMotion]);

  return (
    <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden" aria-hidden="true">
      {/* Authentic ThreeUI WebGL DotMatrix shader tuned to Turquoise (#178582) */}
      <Suspense fallback={null}>
        <DotMatrixBackground
          className="w-full h-full"
          speed={reducedMotion ? 0 : variant === "hero" ? 0.75 : 0.45}
          gridScale={variant === "hero" ? 54 : 68}
          mouseAmount={reducedMotion ? 0 : 0.03}
          pulseSpeed={0.35}
          radius={0.14}
          opacity={isDark ? (variant === "hero" ? 0.22 : 0.11) : (variant === "hero" ? 0.09 : 0.05)}
          hue={-10}
        />
      </Suspense>

      {/* Spatial Constellation & Scanline Overlay */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full opacity-85"
      />

      {/* Brand Depth Vignette */}
      <div
        className="absolute inset-0 transition-opacity duration-300"
        style={{
          background: isDark
            ? "radial-gradient(ellipse at 70% 20%, rgba(23, 133, 130, 0.12) 0%, rgba(10, 24, 40, 0.45) 55%, rgba(10, 24, 40, 0.92) 100%)"
            : "radial-gradient(ellipse at 70% 20%, rgba(23, 133, 130, 0.06) 0%, rgba(245, 243, 239, 0.55) 60%, rgba(245, 243, 239, 0.92) 100%)",
        }}
      />
    </div>
  );
}
