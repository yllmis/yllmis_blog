import Link from "next/link";
import { ArrowRight, CalendarDays, Clock, Sparkles } from "lucide-react";
import { getContentStore } from "@/lib/content";
import { RevealOnScroll } from "@/components/RevealOnScroll";
import { SpotlightCard } from "@/components/SpotlightCard";

export const dynamic = "force-dynamic";

export default async function DiaryTimelinePage() {
  const diaries = await getContentStore().list("diary");

  // 按年份分组，方便时间轴更有层次感
  const groupedByYear = new Map<string, typeof diaries>();
  for (const item of diaries) {
    const year = item.date.slice(0, 4) || "未分类";
    const list = groupedByYear.get(year) ?? [];
    list.push(item);
    groupedByYear.set(year, list);
  }
  const years = Array.from(groupedByYear.entries());

  return (
    <div className="space-y-10">
      <header className="animate-fade-up space-y-3">
        <div className="inline-flex items-center gap-2 rounded-full border border-amber-200/80 bg-white/80 px-3 py-1 text-xs font-medium text-amber-800 backdrop-blur-md dark:border-amber-400/20 dark:bg-slate-900/60 dark:text-amber-200">
          <CalendarDays className="h-3.5 w-3.5 text-amber-500" />
          时间航迹 · 共 {diaries.length} 篇记录
        </div>
        <h1 className="bg-gradient-to-r from-stone-900 via-amber-800 to-sky-700 bg-clip-text text-3xl font-bold tracking-tight text-transparent dark:from-stone-50 dark:via-amber-200 dark:to-sky-200 sm:text-4xl">
          日记时间轴
        </h1>
        <p className="text-sm text-stone-500 dark:text-stone-400">
          按时间记录生活碎片、实习历程与当下心境
        </p>
        <div
          aria-hidden="true"
          className="flex items-center gap-2 pt-1 opacity-75"
        >
          <span className="h-[1.5px] w-16 rounded-full bg-gradient-to-r from-amber-400/85 via-sky-400/50 to-transparent" />
          <span className="h-1 w-1 rounded-full bg-amber-400/85" />
        </div>
      </header>

      {years.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-amber-200/80 bg-white/60 p-12 text-center text-sm text-stone-500 backdrop-blur-md dark:border-amber-400/20 dark:bg-slate-900/40">
          暂时还没有日记记录。
        </div>
      ) : (
        <div className="space-y-12">
          {years.map(([year, items]) => (
            <section key={year} className="space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-amber-300/60 bg-gradient-to-r from-amber-500/15 via-sky-500/10 to-transparent px-4 py-1 text-sm font-semibold text-amber-900 shadow-sm backdrop-blur-md dark:border-amber-400/30 dark:from-amber-400/20 dark:via-sky-400/15 dark:text-amber-200">
                <span className="h-2 w-2 rounded-full bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.9)]" />
                {year}
                <span className="font-mono text-xs font-normal text-stone-500 dark:text-stone-400">
                  · {items.length} 篇
                </span>
              </div>

              <div className="relative ml-3 space-y-5 sm:ml-4">
                {/* 渐变时间轴主线（中心严格锚定在 left-0） */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-3 left-0 top-3 w-[2px] -translate-x-1/2 rounded-full bg-gradient-to-b from-amber-400/85 via-sky-400/55 to-indigo-400/20"
                />

                {items.map((diary, index) => {
                  const monthDay = diary.date.slice(5) || diary.date;
                  return (
                    <RevealOnScroll
                      key={diary.slug}
                      delayMs={Math.min(index * 55, 240)}
                      className="group relative pl-7 sm:pl-9"
                    >
                      {/* 发光星点（与竖线共享 left-0 -translate-x-1/2，最新节点带柔和呼吸光圈） */}
                      <span className="pointer-events-none absolute left-0 top-6 z-10 flex h-4 w-4 -translate-x-1/2 items-center justify-center rounded-full bg-amber-400/20 ring-4 ring-amber-400/10 transition-transform duration-300 group-hover:scale-125">
                        {index === 0 && (
                          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400/45" />
                        )}
                        <span className="relative h-2 w-2 rounded-full bg-amber-400 shadow-[0_0_10px_rgba(251,191,36,0.95)]" />
                      </span>

                      {/* 日记琉璃星光卡片 */}
                      <SpotlightCard
                        accent="amber"
                        className="card-shimmer relative overflow-hidden rounded-3xl border border-amber-200/60 bg-white/78 shadow-[0_8px_28px_rgba(251,191,36,0.06)] backdrop-blur-xl transition-all duration-300 group-hover:-translate-y-0.5 group-hover:border-amber-400/75 group-hover:shadow-[0_14px_34px_rgba(251,191,36,0.14)] dark:border-amber-400/15 dark:bg-slate-900/60 dark:group-hover:border-amber-400/45"
                      >
                        <span className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-amber-400/80 via-sky-400/50 to-transparent opacity-60 transition-opacity duration-300 group-hover:opacity-100" />

                        <Link
                          href={`/diary/${diary.slug}`}
                          className="relative z-10 block p-5 sm:p-6"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2.5">
                              <time className="rounded-lg border border-amber-200/70 bg-amber-50/70 px-2.5 py-0.5 font-mono text-xs font-medium text-amber-800 dark:border-amber-400/20 dark:bg-amber-950/50 dark:text-amber-200">
                                {monthDay}
                              </time>
                              {diary.mood && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                                  <Sparkles className="h-3 w-3" />
                                  {diary.mood}
                                </span>
                              )}
                              {diary.readingMinutes && (
                                <span className="inline-flex items-center gap-1 font-mono text-[11px] text-stone-400 dark:text-stone-500">
                                  <Clock className="h-3 w-3" />
                                  约 {diary.readingMinutes} 分钟
                                </span>
                              )}
                            </div>
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-stone-400 transition-colors group-hover:text-amber-600 dark:text-stone-500 dark:group-hover:text-amber-300">
                              阅读
                              <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5" />
                            </span>
                          </div>

                          <h2 className="mt-3 text-lg font-semibold text-stone-900 transition-colors group-hover:text-amber-700 dark:text-stone-100 dark:group-hover:text-amber-300">
                            {diary.title}
                          </h2>

                          {diary.summary && (
                            <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-stone-600 dark:text-stone-400">
                              {diary.summary}
                            </p>
                          )}
                        </Link>
                      </SpotlightCard>
                    </RevealOnScroll>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
