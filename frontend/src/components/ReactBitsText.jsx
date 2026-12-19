import React, { useEffect, useRef, useState } from "react";
import { motion, useInView, useReducedMotion } from "motion/react";

/**
 * React Bits — SplitText
 * Word/letter-staggered reveal powered by Motion with reduced-motion fallback.
 * Styled exclusively with FractureAI tokens (#0A1828, #178582, #BFA181).
 */
export function SplitText({
  text = "",
  highlightText = "",
  className = "",
  delay = 30,
  animateBy = "chars",
  as: Tag = "h1",
}) {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, amount: 0.2 });
  const prefersReducedMotion = useReducedMotion();

  const words = text.split(" ");

  if (prefersReducedMotion) {
    return (
      <Tag ref={ref} className={className}>
        {words.map((word, wIdx) => {
          const isHighlight =
            highlightText && word.toLowerCase().includes(highlightText.toLowerCase());
          return (
            <span
              key={wIdx}
              className={`inline-block mr-[0.26em] ${
                isHighlight ? "text-[#178582]" : ""
              }`}
            >
              {word}
            </span>
          );
        })}
      </Tag>
    );
  }

  let runningIndex = 0;

  return (
    <Tag ref={ref} className={className} aria-label={text}>
      {words.map((word, wordIdx) => {
        const isHighlight =
          highlightText && word.toLowerCase().includes(highlightText.toLowerCase());

        if (animateBy === "words") {
          const currentIdx = runningIndex++;
          return (
            <motion.span
              key={wordIdx}
              initial={{ opacity: 0, y: 20 }}
              animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
              transition={{
                duration: 0.55,
                delay: (currentIdx * delay) / 1000,
                ease: [0.22, 1, 0.36, 1],
              }}
              className={`inline-block mr-[0.26em] ${
                isHighlight ? "text-[#178582]" : ""
              }`}
            >
              {word}
            </motion.span>
          );
        }

        return (
          <span key={wordIdx} className="inline-block mr-[0.26em] whitespace-nowrap">
            {word.split("").map((char, charIdx) => {
              const currentIdx = runningIndex++;
              return (
                <motion.span
                  key={charIdx}
                  aria-hidden="true"
                  initial={{ opacity: 0, y: 18 }}
                  animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 18 }}
                  transition={{
                    duration: 0.45,
                    delay: (currentIdx * delay) / 1000,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className={`inline-block ${
                    isHighlight ? "text-[#178582]" : ""
                  }`}
                >
                  {char}
                </motion.span>
              );
            })}
          </span>
        );
      })}
    </Tag>
  );
}

/**
 * React Bits — BlurText
 * Smooth scroll-triggered blur-to-sharp word reveal.
 */
export function BlurText({
  text = "",
  className = "",
  delay = 55,
  direction = "top",
}) {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, amount: 0.2 });
  const prefersReducedMotion = useReducedMotion();
  const words = text.split(" ");
  const yOffset = direction === "top" ? -12 : 12;

  if (prefersReducedMotion) {
    return (
      <p ref={ref} className={className}>
        {text}
      </p>
    );
  }

  return (
    <p ref={ref} className={className}>
      {words.map((word, idx) => (
        <motion.span
          key={idx}
          initial={{ opacity: 0, filter: "blur(6px)", y: yOffset }}
          animate={
            isInView
              ? { opacity: 1, filter: "blur(0px)", y: 0 }
              : { opacity: 0, filter: "blur(6px)", y: yOffset }
          }
          transition={{
            duration: 0.5,
            delay: (idx * delay) / 1000,
            ease: [0.22, 1, 0.36, 1],
          }}
          className="inline-block mr-[0.26em]"
        >
          {word}
        </motion.span>
      ))}
    </p>
  );
}

/**
 * React Bits — DecryptedText
 * Sequential alphanumeric glyph resolution for clinical identifiers & badges.
 */
export function DecryptedText({ text = "", className = "", speed = 28 }) {
  const [displayText, setDisplayText] = useState(text);
  const prefersReducedMotion = useReducedMotion();
  const glyphs = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#+-";

  useEffect(() => {
    if (prefersReducedMotion) {
      setDisplayText(text);
      return;
    }

    let iteration = 0;
    const interval = setInterval(() => {
      setDisplayText(
        text
          .split("")
          .map((char, index) => {
            if (char === " " || index < iteration) return text[index];
            return glyphs[Math.floor(Math.random() * glyphs.length)];
          })
          .join("")
      );

      if (iteration >= text.length) {
        clearInterval(interval);
      }
      iteration += 0.65;
    }, speed);

    return () => clearInterval(interval);
  }, [text, speed, prefersReducedMotion]);

  return <span className={`font-mono ${className}`}>{displayText}</span>;
}

/**
 * React Bits — CountUp
 * Scroll-triggered smooth eased numeric counter.
 */
export function CountUp({
  to = 0,
  from = 0,
  duration = 1.1,
  decimals = 0,
  suffix = "",
  prefix = "",
  className = "",
}) {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, amount: 0.2 });
  const prefersReducedMotion = useReducedMotion();
  const target = typeof to === "number" ? to : parseFloat(to) || 0;
  const [count, setCount] = useState(prefersReducedMotion ? target : from);

  useEffect(() => {
    if (prefersReducedMotion) {
      setCount(target);
      return;
    }
    if (!isInView) return;

    let startTime = 0;
    let frameId = 0;
    const durationMs = duration * 1000;

    const step = (ts) => {
      if (!startTime) startTime = ts;
      const progress = Math.min((ts - startTime) / durationMs, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setCount(from + (target - from) * eased);
      if (progress < 1) {
        frameId = requestAnimationFrame(step);
      }
    };

    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  }, [isInView, target, from, duration, prefersReducedMotion]);

  return (
    <span ref={ref} className={className}>
      {prefix}
      {count.toLocaleString(undefined, {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      })}
      {suffix}
    </span>
  );
}

/**
 * Scroll-triggered Section Heading with Champagne Gold / Turquoise accent badge
 */
export function AnimatedSectionHeading({ title, subtitle, badge, align = "left" }) {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, amount: 0.2 });
  const prefersReducedMotion = useReducedMotion();

  const alignClasses = align === "center" ? "text-center mx-auto items-center" : "text-left items-start";

  return (
    <motion.div
      ref={ref}
      initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
      animate={isInView || prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className={`flex flex-col gap-2 ${alignClasses}`}
    >
      {badge && (
        <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#178582]/12 border border-[#BFA181]/35 text-[#178582] dark:text-[#BFA181] text-[11px] font-mono font-semibold tracking-wider uppercase">
          <span className="w-1.5 h-1.5 rounded-full bg-[#178582]" />
          {badge}
        </span>
      )}
      <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
        {title}
      </h2>
      {subtitle && (
        <p className="text-xs sm:text-sm text-[var(--text-secondary)] max-w-2xl leading-relaxed">
          {subtitle}
        </p>
      )}
    </motion.div>
  );
}

/* Backwards-compatible exports */
export function AnimatedHeroTitle({ text, highlightText = "", className = "" }) {
  return (
    <SplitText
      text={text}
      highlightText={highlightText}
      delay={26}
      className={`text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-[var(--text-primary)] leading-[1.15] ${className}`}
    />
  );
}

export function DecryptedBadge({ text, className = "" }) {
  return <DecryptedText text={text} className={className} />;
}

export function CounterNumber({ value, duration = 1100, decimals = 0, suffix = "" }) {
  return (
    <CountUp
      to={value}
      duration={duration / 1000}
      decimals={decimals}
      suffix={suffix}
    />
  );
}
