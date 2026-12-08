"use client";

const MOTES = [
  { left: "8%", top: "78%", size: 3, delay: "0s", duration: "15s", tone: "sky" },
  { left: "18%", top: "62%", size: 2.5, delay: "-4s", duration: "18s", tone: "amber" },
  { left: "31%", top: "85%", size: 2, delay: "-8s", duration: "16s", tone: "sky" },
  { left: "46%", top: "72%", size: 3, delay: "-2s", duration: "20s", tone: "indigo" },
  { left: "63%", top: "82%", size: 2.5, delay: "-11s", duration: "17s", tone: "sky" },
  { left: "77%", top: "66%", size: 3, delay: "-6s", duration: "19s", tone: "amber" },
  { left: "88%", top: "79%", size: 2, delay: "-9s", duration: "15s", tone: "indigo" },
  { left: "93%", top: "54%", size: 2.5, delay: "-3s", duration: "21s", tone: "sky" },
] as const;

const TONE_CLASS = {
  sky: "bg-sky-400/55 shadow-[0_0_8px_rgba(56,189,248,0.65)] dark:bg-sky-300/60",
  amber:
    "bg-amber-400/50 shadow-[0_0_8px_rgba(251,191,36,0.6)] dark:bg-amber-300/55",
  indigo:
    "bg-indigo-400/50 shadow-[0_0_8px_rgba(129,140,248,0.6)] dark:bg-indigo-300/55",
} as const;

/**
 * 仅用于主页与列表页的极淡星尘浮光层（阅读正文页自动隐藏，完全不打扰文章观看）。
 * 纯 CSS 合成动画，零 JS 帧循环开销。
 */
export function AmbientStarMotes() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    >
      {MOTES.map((m, idx) => (
        <span
          key={idx}
          style={{
            left: m.left,
            top: m.top,
            width: `${m.size}px`,
            height: `${m.size}px`,
            animationDelay: m.delay,
            animationDuration: m.duration,
          }}
          className={`animate-mote-drift absolute rounded-full ${TONE_CLASS[m.tone]}`}
        />
      ))}
    </div>
  );
}
