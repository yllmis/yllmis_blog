"use client";

import { useRef, type ReactNode } from "react";

interface SpotlightCardProps {
  children: ReactNode;
  className?: string;
  accent?: "sky" | "amber" | "night";
  style?: React.CSSProperties;
}

const ACCENT_COLORS = {
  sky: "rgba(56, 189, 248, 0.14)",
  amber: "rgba(251, 191, 36, 0.14)",
  night: "rgba(125, 211, 252, 0.18)",
} as const;

/**
 * 克制的指针星光追踪容器：
 * 鼠标移入时在表面浮现一层极柔和的径向星光（不依赖重渲染，仅更新 CSS 变量），
 * 离开后平滑消隐；移动端触屏及开启减弱动效时保持静默。
 */
export function SpotlightCard({
  children,
  className = "",
  accent = "sky",
  style,
}: SpotlightCardProps) {
  const ref = useRef<HTMLDivElement | null>(null);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${e.clientX - rect.left}px`);
    el.style.setProperty("--my", `${e.clientY - rect.top}px`);
  };

  return (
    <div
      ref={ref}
      onMouseMove={handleMouseMove}
      style={
        {
          ...style,
          "--spotlight-color": ACCENT_COLORS[accent],
        } as React.CSSProperties
      }
      className={`spotlight-card ${className}`}
    >
      {children}
    </div>
  );
}
