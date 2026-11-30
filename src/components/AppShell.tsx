"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { siteConfig } from "@/config/site";
import { BackToTop } from "./BackToTop";
import { Navbar } from "./Navbar";

const SECRET_TAP_COUNT = 5;
const SECRET_TAP_WINDOW_MS = 2000;

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const tapCountRef = useRef(0);
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isLanding = pathname === "/";

  useEffect(() => {
    return () => {
      if (resetTimerRef.current) {
        clearTimeout(resetTimerRef.current);
      }
    };
  }, []);

  const handleSecretTap = () => {
    tapCountRef.current += 1;
    if (resetTimerRef.current) {
      clearTimeout(resetTimerRef.current);
    }

    if (tapCountRef.current >= SECRET_TAP_COUNT) {
      tapCountRef.current = 0;
      router.push("/admin");
      return;
    }

    resetTimerRef.current = setTimeout(() => {
      tapCountRef.current = 0;
    }, SECRET_TAP_WINDOW_MS);
  };

  if (isLanding) {
    return <>{children}</>;
  }

  return (
    <div className="relative flex min-h-screen flex-col">
      {/* 全站统一星海极光呼吸背景 + 细腻星轨点阵（护眼低对比度） */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      >
        <div
          className="animate-aurora absolute -left-[10%] -top-[12%] h-[520px] w-[520px] rounded-full opacity-65 blur-3xl dark:opacity-40"
          style={{
            background:
              "radial-gradient(circle, rgba(56, 189, 248, 0.22) 0%, rgba(129, 140, 248, 0.11) 48%, transparent 72%)",
          }}
        />
        <div
          className="animate-aurora absolute -right-[8%] top-[16%] h-[460px] w-[460px] rounded-full opacity-55 blur-3xl dark:opacity-35"
          style={{
            animationDelay: "-6s",
            background:
              "radial-gradient(circle, rgba(165, 180, 252, 0.22) 0%, rgba(251, 191, 36, 0.09) 52%, transparent 74%)",
          }}
        />
        <div
          className="animate-aurora absolute bottom-[-15%] left-[22%] h-[420px] w-[420px] rounded-full opacity-40 blur-3xl dark:opacity-25"
          style={{
            animationDelay: "-11s",
            background:
              "radial-gradient(circle, rgba(56, 189, 248, 0.16) 0%, rgba(45, 212, 191, 0.08) 50%, transparent 72%)",
          }}
        />
        <div
          className="absolute inset-0 opacity-[0.32] dark:opacity-[0.13]"
          style={{
            backgroundImage:
              "radial-gradient(rgba(56, 189, 248, 0.26) 1px, transparent 1px)",
            backgroundSize: "28px 28px",
          }}
        />
      </div>

      <Navbar />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6">
        {children}
      </main>
      <BackToTop />
      <footer className="border-t border-sky-200/45 bg-white/40 py-6 text-center text-xs text-stone-500 backdrop-blur-md dark:border-sky-400/10 dark:bg-slate-950/40 dark:text-stone-500">
        <span
          onClick={handleSecretTap}
          className="cursor-default select-none transition-colors hover:text-stone-700 dark:hover:text-stone-300"
        >
          © {new Date().getFullYear()} {siteConfig.author} · {siteConfig.title}
        </span>
      </footer>
    </div>
  );
}
