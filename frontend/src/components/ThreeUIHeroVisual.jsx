import React, { useEffect, useRef } from "react";
import { useTheme } from "../context/ThemeContext";

/**
 * ThreeUI-aligned Interactive 3D Anatomical Skeletal Lattice
 * Renders a perspective-projected tubular cortical bone wireframe with
 * Turquoise (#178582) shaft geometry and Champagne Gold (#BFA181) condylar nodes.
 */
export default function ThreeUIHeroVisual({ className = "", size = 280 }) {
  const canvasRef = useRef(null);
  const { isDark } = useTheme();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationFrameId = 0;
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.scale(dpr, dpr);

    const points = [];
    const numRings = 14;
    const pointsPerRing = 10;
    const height = size * 0.62;
    const radiusBase = size * 0.16;

    for (let i = 0; i < numRings; i++) {
      const y = -height / 2 + (height / (numRings - 1)) * i;
      const flare = Math.sin((i / (numRings - 1)) * Math.PI);
      const r = radiusBase * (1.12 - flare * 0.44);

      for (let j = 0; j < pointsPerRing; j++) {
        const theta = (j / pointsPerRing) * Math.PI * 2;
        points.push({
          x: Math.cos(theta) * r,
          y,
          z: Math.sin(theta) * r,
          ring: i,
          index: j,
        });
      }
    }

    let angleX = 0.22;
    let angleY = 0;
    let targetAngleX = 0.22;
    let targetAngleY = 0;

    const handleMouseMove = (e) => {
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left - rect.width / 2;
      const y = e.clientY - rect.top - rect.height / 2;
      targetAngleY = (x / Math.max(1, rect.width)) * 1.1;
      targetAngleX = -(y / Math.max(1, rect.height)) * 0.7;
    };

    window.addEventListener("mousemove", handleMouseMove, { passive: true });

    const fov = 300;
    const centerX = size / 2;
    const centerY = size / 2;

    const render = () => {
      ctx.clearRect(0, 0, size, size);

      if (!prefersReducedMotion) {
        angleY += (targetAngleY - angleY) * 0.05 + 0.006;
        angleX += (targetAngleX - angleX) * 0.05;
      }

      const cosY = Math.cos(angleY);
      const sinY = Math.sin(angleY);
      const cosX = Math.cos(angleX);
      const sinX = Math.sin(angleX);

      const projected = points.map((p) => {
        const x1 = p.x * cosY + p.z * sinY;
        const z1 = -p.x * sinY + p.z * cosY;
        const y2 = p.y * cosX - z1 * sinX;
        const z2 = p.y * sinX + z1 * cosX + 225;
        const scale = fov / z2;
        return {
          x: centerX + x1 * scale,
          y: centerY + y2 * scale,
          z: z2,
          scale,
          ring: p.ring,
          index: p.index,
        };
      });

      projected.sort((a, b) => b.z - a.z);

      for (let i = 0; i < projected.length; i++) {
        const p1 = projected[i];
        const nextInRing = projected.find(
          (p) => p.ring === p1.ring && p.index === (p1.index + 1) % pointsPerRing
        );
        if (nextInRing) {
          const depthAlpha = Math.max(0.12, (1 - (p1.z - 100) / 300) * 0.55);
          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(nextInRing.x, nextInRing.y);
          ctx.strokeStyle = `rgba(23, 133, 130, ${depthAlpha * (isDark ? 0.65 : 0.75)})`;
          ctx.lineWidth = 0.85;
          ctx.stroke();
        }

        const nextInShaft = projected.find(
          (p) => p.ring === p1.ring + 1 && p.index === p1.index
        );
        if (nextInShaft) {
          const depthAlpha = Math.max(0.1, (1 - (p1.z - 100) / 300) * 0.45);
          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(nextInShaft.x, nextInShaft.y);
          ctx.strokeStyle =
            p1.ring === 6 || p1.ring === 7
              ? `rgba(191, 161, 129, ${depthAlpha * 0.75})`
              : `rgba(23, 133, 130, ${depthAlpha * 0.48})`;
          ctx.lineWidth = 0.7;
          ctx.stroke();
        }
      }

      for (let i = 0; i < projected.length; i++) {
        const p = projected[i];
        const depthAlpha = Math.max(0.25, (1 - (p.z - 100) / 300) * 0.92);
        const radius = Math.max(1.1, 2.2 * p.scale);

        ctx.beginPath();
        ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
        if (p.ring < 2 || p.ring > numRings - 3) {
          ctx.fillStyle = `rgba(191, 161, 129, ${depthAlpha})`;
        } else {
          ctx.fillStyle = `rgba(23, 133, 130, ${depthAlpha})`;
        }
        ctx.fill();
      }

      const glowGrad = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, size * 0.25);
      glowGrad.addColorStop(0, "rgba(23, 133, 130, 0.14)");
      glowGrad.addColorStop(1, "rgba(10, 24, 40, 0)");
      ctx.fillStyle = glowGrad;
      ctx.beginPath();
      ctx.arc(centerX, centerY, size * 0.25, 0, Math.PI * 2);
      ctx.fill();

      if (!prefersReducedMotion) {
        animationFrameId = requestAnimationFrame(render);
      }
    };

    render();

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      if (animationFrameId) cancelAnimationFrame(animationFrameId);
    };
  }, [size, isDark]);

  return (
    <div className={`relative flex items-center justify-center ${className}`}>
      <canvas
        ref={canvasRef}
        style={{ width: size, height: size }}
        className="pointer-events-none"
        aria-label="3D Anatomical Bone Lattice Visual"
      />
    </div>
  );
}
