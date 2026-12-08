import Link from "next/link";
import { ArrowRight, BookOpen, Calendar, Clock, FileText, Tag } from "lucide-react";
import { getContentStore } from "@/lib/content";
import { SpotlightCard } from "@/components/SpotlightCard";

export const dynamic = "force-dynamic";

interface PostsPageProps {
  searchParams: Promise<{ tag?: string }>;
}

export default async function PostsPage({ searchParams }: PostsPageProps) {
  const { tag: activeTag } = await searchParams;
  const allPosts = await getContentStore().list("posts");

  const tagCounts = new Map<string, number>();
  for (const post of allPosts) {
    for (const tag of post.tags) {
      tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1);
    }
  }
  const sortedTags = Array.from(tagCounts.entries()).sort(
    (a, b) => b[1] - a[1] || a[0].localeCompare(b[0]),
  );

  const filteredPosts = activeTag
    ? allPosts.filter((post) => post.tags.includes(activeTag))
    : allPosts;

  return (
    <div className="space-y-8">
      <header className="animate-fade-up space-y-3">
        <div className="inline-flex items-center gap-2 rounded-full border border-sky-200/80 bg-white/80 px-3 py-1 text-xs font-medium text-sky-800 backdrop-blur-md dark:border-sky-400/20 dark:bg-slate-900/60 dark:text-sky-200">
          <BookOpen className="h-3.5 w-3.5 text-sky-500" />
          文章专栏 · 共 {allPosts.length} 篇沉淀
        </div>
        <h1 className="bg-gradient-to-r from-stone-900 via-slate-800 to-sky-700 bg-clip-text text-3xl font-bold tracking-tight text-transparent dark:from-stone-50 dark:via-sky-200 dark:to-indigo-200 sm:text-4xl">
          文章与随笔
        </h1>
        <p className="text-sm text-stone-500 dark:text-stone-400">
          技术笔记、架构思考与日常随笔，记录每一次探索与复盘
        </p>
        <div
          aria-hidden="true"
          className="flex items-center gap-2 pt-1 opacity-75"
        >
          <span className="h-[1.5px] w-16 rounded-full bg-gradient-to-r from-sky-400/80 via-indigo-400/50 to-transparent" />
          <span className="h-1 w-1 rounded-full bg-sky-400/80" />
        </div>
      </header>

      {/* Tag 筛选栏 */}
      {sortedTags.length > 0 && (
        <div
          style={{ animationDelay: "60ms" }}
          className="animate-fade-up flex flex-wrap items-center gap-2"
        >
          <Link
            href="/posts"
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-all duration-300 ${
              !activeTag
                ? "bg-gradient-to-r from-sky-600 to-indigo-600 text-white shadow-[0_4px_14px_rgba(14,165,233,0.28)] dark:from-sky-400 dark:to-indigo-400 dark:text-slate-950"
                : "border border-sky-200/70 bg-white/75 text-stone-600 backdrop-blur-md hover:-translate-y-0.5 hover:border-sky-400/60 hover:text-sky-700 dark:border-sky-400/15 dark:bg-slate-900/60 dark:text-stone-300 dark:hover:border-sky-400/40 dark:hover:text-sky-200"
            }`}
          >
            全部 ({allPosts.length})
          </Link>
          {sortedTags.map(([tag, count]) => {
            const isActive = activeTag === tag;
            return (
              <Link
                key={tag}
                href={`/posts?tag=${encodeURIComponent(tag)}`}
                className={`inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-medium transition-all duration-300 ${
                  isActive
                    ? "bg-gradient-to-r from-sky-600 to-indigo-600 text-white shadow-[0_4px_14px_rgba(14,165,233,0.28)] dark:from-sky-400 dark:to-indigo-400 dark:text-slate-950"
                    : "border border-sky-200/70 bg-white/75 text-stone-600 backdrop-blur-md hover:-translate-y-0.5 hover:border-sky-400/60 hover:text-sky-700 dark:border-sky-400/15 dark:bg-slate-900/60 dark:text-stone-300 dark:hover:border-sky-400/40 dark:hover:text-sky-200"
                }`}
              >
                <Tag className="h-3 w-3" />
                {tag} ({count})
              </Link>
            );
          })}
        </div>
      )}

      {/* 文章列表 */}
      {filteredPosts.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-sky-200/80 bg-white/60 p-12 text-center text-sm text-stone-500 backdrop-blur-md dark:border-sky-400/20 dark:bg-slate-900/40">
          {activeTag ? `标签「${activeTag}」下暂无文章` : "暂无文章"}
        </div>
      ) : (
        <div className="space-y-4">
          {filteredPosts.map((post, idx) => (
            <SpotlightCard
              key={post.slug}
              accent="sky"
              style={{ animationDelay: `${Math.min(idx * 55 + 90, 360)}ms` }}
              className="card-shimmer animate-fade-up group relative overflow-hidden rounded-3xl border border-sky-200/60 bg-white/78 p-6 shadow-[0_8px_30px_rgba(14,165,233,0.05)] backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 hover:border-sky-400/70 hover:shadow-[0_14px_36px_rgba(56,189,248,0.14)] dark:border-sky-400/15 dark:bg-slate-900/60 dark:hover:border-sky-400/40"
            >
              {/* 顶部星海流光细线 */}
              <span className="pointer-events-none absolute inset-x-0 top-0 h-[2.5px] bg-gradient-to-r from-sky-400/80 via-indigo-400/60 to-transparent opacity-65 transition-opacity duration-300 group-hover:opacity-100" />

              <article className="relative z-10">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-400 dark:text-stone-500">
                  <div className="flex flex-wrap items-center gap-3">
                    <time className="inline-flex items-center gap-1 font-mono font-medium text-stone-500 dark:text-stone-400">
                      <Calendar className="h-3.5 w-3.5 text-sky-500" />
                      {post.date}
                    </time>
                    {post.wordCount !== undefined && (
                      <span className="inline-flex items-center gap-1 font-mono">
                        <FileText className="h-3 w-3" />
                        约 {post.wordCount} 字
                      </span>
                    )}
                    {post.readingMinutes && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-sky-50/90 px-2.5 py-0.5 text-[11px] font-medium text-sky-700 dark:bg-sky-950/70 dark:text-sky-300">
                        <Clock className="h-3 w-3" />
                        约 {post.readingMinutes} 分钟
                      </span>
                    )}
                  </div>

                  <Link
                    href={`/posts/${post.slug}`}
                    className="inline-flex items-center gap-1 text-xs font-medium text-stone-400 transition-colors group-hover:text-sky-600 dark:group-hover:text-sky-300"
                  >
                    阅读全文
                    <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5" />
                  </Link>
                </div>

                <h2 className="mt-3 text-xl font-semibold tracking-tight text-stone-900 transition-colors group-hover:text-sky-700 dark:text-stone-100 dark:group-hover:text-sky-300">
                  <Link href={`/posts/${post.slug}`}>{post.title}</Link>
                </h2>

                {post.summary && (
                  <p className="mt-2.5 text-sm leading-relaxed text-stone-600 dark:text-stone-400">
                    {post.summary}
                  </p>
                )}

                {post.tags.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {post.tags.map((tag) => (
                      <Link
                        key={tag}
                        href={`/posts?tag=${encodeURIComponent(tag)}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-sky-200/60 bg-sky-50/65 px-2.5 py-0.5 text-xs text-slate-600 transition-colors hover:border-sky-400/60 hover:bg-sky-100/80 hover:text-sky-800 dark:border-sky-400/15 dark:bg-sky-950/40 dark:text-stone-300 dark:hover:border-sky-400/40 dark:hover:text-sky-200"
                      >
                        <Tag className="h-3 w-3 text-sky-500/80" />
                        {tag}
                      </Link>
                    ))}
                  </div>
                )}
              </article>
            </SpotlightCard>
          ))}
        </div>
      )}
    </div>
  );
}
