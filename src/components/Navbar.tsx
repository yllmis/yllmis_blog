"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Moon, Sun, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { siteConfig } from "@/config/site";

const navItems = [
  { href: "/home", label: "主页" },
  { href: "/posts", label: "文章" },
  { href: "/garden", label: "知识库" },
  { href: "/diary", label: "日记" },
];

export function Navbar() {
  const pathname = usePathname();
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem("theme");
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const isDark = stored ? stored === "dark" : prefersDark;
    setDark(isDark);
    document.documentElement.classList.toggle("dark", isDark);
  }, []);

  const toggleTheme = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("theme", next ? "dark" : "light");
  };

  return (
    <header className="sticky top-0 z-30 border-b border-sky-200/50 bg-stone-50/70 backdrop-blur-2xl transition-colors dark:border-sky-400/10 dark:bg-[#060c1a]/75">
      {/* 底部星海微光流线 */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-sky-400/45 to-transparent"
      />

      <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4 sm:px-6">
        <Link
          href="/"
          title="返回星空封面"
          className="group inline-flex items-center gap-2 text-lg font-semibold tracking-tight text-stone-900 transition-all hover:opacity-90 dark:text-stone-100"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-xl border border-sky-200/80 bg-gradient-to-br from-sky-50 to-amber-50/70 shadow-sm transition-transform duration-300 group-hover:scale-105 dark:border-sky-400/25 dark:from-sky-950/80 dark:to-indigo-950/70">
            <Sparkles className="h-3.5 w-3.5 text-amber-500 transition-transform duration-500 group-hover:rotate-12 dark:text-amber-300" />
          </span>
          <span className="bg-gradient-to-r from-stone-900 via-slate-800 to-sky-800 bg-clip-text text-transparent dark:from-stone-100 dark:via-sky-200 dark:to-amber-100">
            {siteConfig.title}
          </span>
        </Link>

        <nav className="flex items-center gap-1.5 sm:gap-2">
          <div className="flex items-center gap-0.5 rounded-full border border-stone-200/80 bg-white/75 p-1 shadow-[0_2px_12px_rgba(14,165,233,0.06)] backdrop-blur-md dark:border-sky-400/15 dark:bg-slate-900/70">
            {navItems.map((item) => {
              const active =
                item.href === "/home"
                  ? pathname === "/home"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`relative rounded-full px-3 py-1 text-xs font-medium transition-all duration-300 sm:px-3.5 sm:py-1.5 sm:text-sm ${
                    active
                      ? "bg-gradient-to-r from-sky-600 to-indigo-600 text-white shadow-[0_2px_10px_rgba(14,165,233,0.32)] dark:from-sky-400 dark:to-indigo-400 dark:text-slate-950 dark:shadow-[0_2px_12px_rgba(56,189,248,0.3)]"
                      : "text-stone-600 hover:bg-sky-50/80 hover:text-sky-800 dark:text-stone-400 dark:hover:bg-slate-800/75 dark:hover:text-sky-200"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label="切换深浅色主题"
            className="group flex h-9 w-9 items-center justify-center rounded-full border border-stone-200/80 bg-white/75 text-stone-600 shadow-sm backdrop-blur-md transition-all duration-300 hover:border-sky-300/80 hover:text-sky-600 active:scale-90 dark:border-sky-400/15 dark:bg-slate-900/70 dark:text-stone-300 dark:hover:border-sky-400/40 dark:hover:text-amber-300"
          >
            {dark ? (
              <Sun className="h-4 w-4 transition-transform duration-500 group-hover:rotate-45" />
            ) : (
              <Moon className="h-4 w-4 transition-transform duration-500 group-hover:-rotate-12" />
            )}
          </button>
        </nav>
      </div>
    </header>
  );
}
