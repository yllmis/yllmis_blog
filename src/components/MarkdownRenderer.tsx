"use client";

import {
  Children,
  isValidElement,
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkDirective from "remark-directive";
import remarkCjkFriendly from "remark-cjk-friendly";
import rehypeHighlight from "rehype-highlight";
import {
  Check,
  ChevronRight,
  Copy,
  ExternalLink,
  RotateCcw,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { remarkBreaks } from "@/lib/content/remark-breaks";
import { remarkYuqueDirectives } from "@/lib/content/remark-yuque-directives";
import { createHeadingIdFactory } from "@/lib/content/toc";

interface MarkdownRendererProps {
  content: string;
  className?: string;
}

function extractNodeText(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") {
    return String(node);
  }
  if (Array.isArray(node)) {
    return node.map(extractNodeText).join("");
  }
  if (isValidElement<{ children?: ReactNode }>(node)) {
    return extractNodeText(node.props.children);
  }
  return "";
}

function extractCodeMeta(children: ReactNode): { language: string; code: string } {
  let language = "";
  if (isValidElement<{ className?: string; children?: ReactNode }>(children)) {
    const cls = children.props.className ?? "";
    const match = /language-([a-zA-Z0-9_+-]+)/.exec(cls);
    if (match) {
      language = match[1].toUpperCase();
    }
  }
  const code = extractNodeText(children).replace(/\n$/, "");
  return { language, code };
}

function CodeBlock({ children }: { children?: ReactNode }) {
  const [copied, setCopied] = useState(false);
  const { language, code } = extractCodeMeta(children);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures in restricted contexts
    }
  };

  return (
    <div className="not-prose my-5 overflow-hidden rounded-2xl border border-stone-800/80 bg-[#0d1117] shadow-sm">
      <div className="flex items-center justify-between border-b border-white/10 bg-white/[0.03] px-4 py-2 text-xs text-stone-400">
        <div className="flex items-center gap-2">
          <span className="flex items-center gap-1.5" aria-hidden="true">
            <span className="h-2.5 w-2.5 rounded-full bg-stone-600/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-stone-600/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-stone-600/80" />
          </span>
          <span className="ml-1 font-mono text-[11px] tracking-wider text-stone-400">
            {language || "CODE"}
          </span>
        </div>
        <button
          type="button"
          onClick={() => void handleCopy()}
          className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] text-stone-400 transition-colors hover:bg-white/10 hover:text-stone-100"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-400" />
              <span className="text-emerald-400">已复制</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              <span>复制</span>
            </>
          )}
        </button>
      </div>
      <pre className="m-0 overflow-x-auto bg-transparent p-0 text-sm leading-relaxed [&>code.hljs]:rounded-none [&>code.hljs]:bg-transparent [&>code.hljs]:p-4 [&>code]:block [&>code]:p-4 [&>code]:text-stone-100">
        {children}
      </pre>
    </div>
  );
}

function SmartBlockquote({ children }: { children?: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);

  const meaningful = Children.toArray(children).filter(
    (child) => !(typeof child === "string" && child.trim() === ""),
  );

  const first = meaningful[0];
  const firstText = first ? extractNodeText(first).trim() : "";

  if (firstText.startsWith("[!COLLAPSE]")) {
    const title = firstText.replace(/^\[!COLLAPSE\]\s*/, "").trim() || "展开详情";
    const bodyChildren = meaningful.slice(1);

    return (
      <details
        open={isOpen}
        onToggle={(e) => setIsOpen(e.currentTarget.open)}
        className="not-prose group my-5 overflow-hidden rounded-2xl border border-sky-200/75 bg-sky-50/45 backdrop-blur-sm transition-colors open:border-sky-300/90 dark:border-sky-400/20 dark:bg-sky-950/25 dark:open:border-sky-400/40"
      >
        <summary className="flex cursor-pointer list-none items-start gap-2.5 px-4 py-3.5 text-sm font-medium leading-relaxed text-stone-800 transition-colors hover:bg-sky-100/50 dark:text-stone-100 dark:hover:bg-sky-900/30">
          <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-sky-500 transition-transform duration-200 group-open:rotate-90" />
          <span>{title}</span>
        </summary>
        {bodyChildren.length > 0 && (
          <div className="border-t border-sky-200/60 px-5 py-4 dark:border-sky-400/15">
            <div className="prose prose-stone prose-sm max-w-none dark:prose-invert prose-p:my-2.5 prose-p:leading-[1.85] prose-p:text-stone-700 dark:prose-p:text-stone-300 prose-img:my-0 prose-img:rounded-xl prose-li:my-1 prose-code:rounded-md prose-code:bg-stone-100 prose-code:px-1.5 prose-code:py-0.5 prose-code:before:content-none prose-code:after:content-none dark:prose-code:bg-slate-800/90 dark:prose-code:text-sky-200">
              {bodyChildren}
            </div>
          </div>
        )}
      </details>
    );
  }

  return <blockquote>{children}</blockquote>;
}

const CALLOUT_STYLES: Record<string, { box: string; bar: string }> = {
  info: {
    box: "border-sky-200/80 bg-sky-50/60 dark:border-sky-400/25 dark:bg-sky-950/30",
    bar: "bg-sky-400",
  },
  tips: {
    box: "border-sky-200/80 bg-sky-50/60 dark:border-sky-400/25 dark:bg-sky-950/30",
    bar: "bg-sky-400",
  },
  note: {
    box: "border-sky-200/80 bg-sky-50/60 dark:border-sky-400/25 dark:bg-sky-950/30",
    bar: "bg-sky-400",
  },
  color1: {
    box: "border-sky-200/80 bg-sky-50/60 dark:border-sky-400/25 dark:bg-sky-950/30",
    bar: "bg-sky-400",
  },
  success: {
    box: "border-emerald-200/80 bg-emerald-50/55 dark:border-emerald-400/25 dark:bg-emerald-950/25",
    bar: "bg-emerald-400",
  },
  color2: {
    box: "border-emerald-200/80 bg-emerald-50/55 dark:border-emerald-400/25 dark:bg-emerald-950/25",
    bar: "bg-emerald-400",
  },
  warning: {
    box: "border-amber-200/80 bg-amber-50/60 dark:border-amber-400/25 dark:bg-amber-950/25",
    bar: "bg-amber-400",
  },
  color3: {
    box: "border-amber-200/80 bg-amber-50/60 dark:border-amber-400/25 dark:bg-amber-950/25",
    bar: "bg-amber-400",
  },
  danger: {
    box: "border-rose-200/80 bg-rose-50/60 dark:border-rose-400/25 dark:bg-rose-950/25",
    bar: "bg-rose-400",
  },
  color4: {
    box: "border-rose-200/80 bg-rose-50/60 dark:border-rose-400/25 dark:bg-rose-950/25",
    bar: "bg-rose-400",
  },
  color5: {
    box: "border-violet-200/80 bg-violet-50/55 dark:border-violet-400/25 dark:bg-violet-950/25",
    bar: "bg-violet-400",
  },
};

function YuqueCallout({
  variant,
  children,
}: {
  variant: string;
  children?: ReactNode;
}) {
  const palette = CALLOUT_STYLES[variant] ?? {
    box: "border-stone-200/85 bg-stone-50/75 dark:border-slate-700/80 dark:bg-slate-900/50",
    bar: "bg-stone-400 dark:bg-slate-500",
  };

  return (
    <aside
      data-callout={variant}
      className={`relative my-4 overflow-hidden rounded-2xl border py-3.5 pl-5 pr-4 backdrop-blur-sm [&>:first-child]:mt-0 [&>:last-child]:mb-0 ${palette.box}`}
    >
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-y-0 left-0 w-1 ${palette.bar}`}
      />
      {children}
    </aside>
  );
}

interface MarkdownBodyProps {
  content: string;
  onOpenLightbox: (src: string, alt: string) => void;
}

/**
 * 独立 memo 化的 Markdown 渲染树：
 * 打开/缩放/关闭灯箱时不会触发 ReactMarkdown 重新渲染，折叠卡片 [<details>] 状态也不会被重置。
 */
const MarkdownBody = memo(function MarkdownBody({
  content,
  onOpenLightbox,
}: MarkdownBodyProps) {
  const nextHeadingIdRef = useRef(createHeadingIdFactory());
  nextHeadingIdRef.current = createHeadingIdFactory();

  const components = useMemo<Components>(() => {
    return {
      pre: ({ children }) => <CodeBlock>{children}</CodeBlock>,
      blockquote: ({ children }) => <SmartBlockquote>{children}</SmartBlockquote>,
      aside: ({ children, ...props }) => {
        const callout = (props as Record<string, unknown>)["data-callout"];
        if (typeof callout === "string" && callout) {
          return <YuqueCallout variant={callout}>{children}</YuqueCallout>;
        }
        return <aside {...props}>{children}</aside>;
      },
      img: ({ src, alt }) => {
        const safeSrc = typeof src === "string" ? src.trim() : "";
        const safeAlt = typeof alt === "string" ? alt : "";
        // 过滤空地址或语雀历史遗留的本地盘符失效路径（如 D:/Learn/...）
        if (!safeSrc || /^[a-zA-Z]:[\\/]/.test(safeSrc)) return null;

        return (
          <span
            role="button"
            tabIndex={0}
            data-lightbox-src={safeSrc}
            data-lightbox-alt={safeAlt}
            aria-label={safeAlt ? `点击放大查看：${safeAlt}` : "点击放大查看图片"}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onOpenLightbox(safeSrc, safeAlt);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onOpenLightbox(safeSrc, safeAlt);
              }
            }}
            className="group/img relative my-3 inline-block max-w-full cursor-zoom-in overflow-hidden rounded-2xl border border-stone-200/80 bg-white/95 shadow-sm transition-all duration-300 hover:border-sky-400/80 hover:shadow-[0_12px_32px_rgba(56,189,248,0.18)] dark:border-stone-800/80 dark:bg-slate-900/85 dark:hover:border-sky-400/50"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={safeSrc}
              alt={safeAlt}
              loading="lazy"
              data-lightbox-src={safeSrc}
              data-lightbox-alt={safeAlt}
              className=" !my-0 block max-w-full rounded-2xl transition-transform duration-300 group-hover/img:scale-[1.012]"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-2.5 right-2.5 flex h-8 w-8 translate-y-1 items-center justify-center rounded-full border border-white/25 bg-slate-900/65 text-white opacity-0 shadow-md backdrop-blur-md transition-all duration-200 group-hover/img:translate-y-0 group-hover/img:opacity-100"
            >
              <ZoomIn className="h-4 w-4" />
            </span>
          </span>
        );
      },
      h1: ({ children }) => (
        <h1 id={nextHeadingIdRef.current(extractNodeText(children))}>{children}</h1>
      ),
      h2: ({ children }) => (
        <h2 id={nextHeadingIdRef.current(extractNodeText(children))}>{children}</h2>
      ),
      h3: ({ children }) => (
        <h3 id={nextHeadingIdRef.current(extractNodeText(children))}>{children}</h3>
      ),
      h4: ({ children }) => (
        <h4 id={nextHeadingIdRef.current(extractNodeText(children))}>{children}</h4>
      ),
      h5: ({ children }) => (
        <h5 id={nextHeadingIdRef.current(extractNodeText(children))}>{children}</h5>
      ),
      h6: ({ children }) => (
        <h6 id={nextHeadingIdRef.current(extractNodeText(children))}>{children}</h6>
      ),
    };
  }, [onOpenLightbox]);

  return (
    <ReactMarkdown
      remarkPlugins={[
        remarkGfm,
        remarkDirective,
        remarkYuqueDirectives,
        remarkCjkFriendly,
        remarkBreaks,
      ]}
      rehypePlugins={[rehypeHighlight]}
      components={components}
    >
      {content}
    </ReactMarkdown>
  );
});

const ZOOM_STEPS = [1, 1.5, 2.25, 3] as const;

export function MarkdownRenderer({ content, className = "" }: MarkdownRendererProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [lightbox, setLightbox] = useState<{ src: string; alt: string } | null>(
    null,
  );
  const [zoomIndex, setZoomIndex] = useState(0);

  const openLightbox = useCallback((src: string, alt: string) => {
    if (!src) return;
    setZoomIndex(0);
    setLightbox({ src, alt });
  }, []);

  // 原生 DOM 捕获兜底：确保任何嵌套层级的图片点击都能稳定触发灯箱
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const handleNativeClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      const trigger = target.closest<HTMLElement>("[data-lightbox-src]");
      if (!trigger) return;

      const src = trigger.getAttribute("data-lightbox-src") ?? "";
      const alt = trigger.getAttribute("data-lightbox-alt") ?? "";
      if (src) {
        e.preventDefault();
        openLightbox(src, alt);
      }
    };

    el.addEventListener("click", handleNativeClick);
    return () => el.removeEventListener("click", handleNativeClick);
  }, [openLightbox]);

  useEffect(() => {
    if (!lightbox) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setLightbox(null);
      } else if (e.key === "+" || e.key === "=") {
        setZoomIndex((i) => Math.min(ZOOM_STEPS.length - 1, i + 1));
      } else if (e.key === "-") {
        setZoomIndex((i) => Math.max(0, i - 1));
      } else if (e.key === "0") {
        setZoomIndex(0);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [lightbox]);

  const zoom = ZOOM_STEPS[zoomIndex];

  return (
    <div
      ref={containerRef}
      className={`prose prose-stone max-w-none dark:prose-invert prose-headings:scroll-mt-24 prose-headings:mt-2 prose-headings:mb-1.5 prose-headings:font-semibold prose-headings:tracking-tight prose-h2:text-xl prose-h3:text-lg prose-p:my-1.5 prose-p:leading-[1.9] prose-p:text-stone-700 dark:prose-p:text-stone-300 prose-a:text-sky-700 prose-a:underline prose-a:decoration-sky-400/50 prose-a:underline-offset-4 hover:prose-a:decoration-sky-500 dark:prose-a:text-sky-300 prose-blockquote:rounded-r-xl prose-blockquote:border-l-2 prose-blockquote:border-sky-400/70 prose-blockquote:bg-sky-50/50 prose-blockquote:py-1 prose-blockquote:pr-4 prose-blockquote:not-italic dark:prose-blockquote:bg-sky-950/30 prose-strong:font-semibold prose-strong:text-stone-900 dark:prose-strong:text-stone-100 prose-code:rounded-md prose-code:bg-stone-100 prose-code:px-1.5 prose-code:py-0.5 prose-code:text-[0.86em] prose-code:font-medium prose-code:text-stone-800 prose-code:before:content-none prose-code:after:content-none dark:prose-code:bg-slate-800/90 dark:prose-code:text-sky-200 prose-img:rounded-2xl prose-img:shadow-sm prose-hr:border-stone-200/80 dark:prose-hr:border-stone-800/80 prose-li:leading-[1.85] prose-li:text-stone-700 dark:prose-li:text-stone-300 ${className}`}
    >
      <MarkdownBody content={content} onOpenLightbox={openLightbox} />

      {/* 通过 Portal 挂载到 document.body，避开外层 backdrop-blur-xl 造成的 fixed 定位截断 */}
      {lightbox &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={lightbox.alt || "图片全屏预览"}
            onClick={() => setLightbox(null)}
            className="fixed inset-0 z-[100] flex flex-col bg-slate-950/88 backdrop-blur-xl"
          >
            {/* 顶部悬浮工具栏 */}
            <div
              onClick={(e) => e.stopPropagation()}
              className="flex shrink-0 items-center justify-between border-b border-white/10 bg-slate-950/50 px-4 py-3 sm:px-6"
            >
              <span className="truncate text-xs text-stone-300/90">
                {lightbox.alt || "高清大图预览"} · 点击图片可继续放大，点击背景或按 Esc 关闭
              </span>

              <div className="flex items-center gap-1.5 rounded-full border border-white/15 bg-slate-900/80 p-1 text-stone-200 shadow-lg backdrop-blur-md">
                <button
                  type="button"
                  aria-label="缩小图片"
                  disabled={zoomIndex === 0}
                  onClick={() => setZoomIndex((i) => Math.max(0, i - 1))}
                  className="rounded-full p-1.5 transition-colors hover:bg-white/15 disabled:opacity-35"
                >
                  <ZoomOut className="h-4 w-4" />
                </button>
                <span className="min-w-[3.2rem] text-center font-mono text-xs tabular-nums">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  type="button"
                  aria-label="放大图片"
                  disabled={zoomIndex === ZOOM_STEPS.length - 1}
                  onClick={() =>
                    setZoomIndex((i) => Math.min(ZOOM_STEPS.length - 1, i + 1))
                  }
                  className="rounded-full p-1.5 transition-colors hover:bg-white/15 disabled:opacity-35"
                >
                  <ZoomIn className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label="重置缩放"
                  onClick={() => setZoomIndex(0)}
                  className="rounded-full p-1.5 transition-colors hover:bg-white/15"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
                <a
                  href={lightbox.src}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="在新标签页打开原图"
                  title="在新标签页查看原图"
                  className="rounded-full p-1.5 transition-colors hover:bg-white/15"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
                <button
                  type="button"
                  aria-label="关闭图片预览"
                  onClick={() => setLightbox(null)}
                  className="rounded-full bg-white/10 p-1.5 text-white transition-colors hover:bg-rose-500/80"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* 可滚动/缩放画布区（m-auto 居中且放大后可完整滚动到左上角） */}
            <div className="thin-scrollbar flex min-h-0 flex-1 overflow-auto p-4 sm:p-8">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={lightbox.src}
                alt={lightbox.alt}
                onClick={(e) => {
                  e.stopPropagation();
                  setZoomIndex((i) => (i === 0 ? 1 : 0));
                }}
                style={{
                  width: zoom > 1 ? `${zoom * 82}vw` : "auto",
                  minWidth: zoom === 1 ? "min(74vw, 960px)" : undefined,
                  maxWidth: zoom > 1 ? "none" : "92vw",
                  maxHeight: zoom > 1 ? "none" : "84vh",
                }}
                className={`m-auto rounded-2xl border border-white/15 bg-white/95 object-contain p-2 shadow-2xl transition-all duration-200 ${
                  zoom > 1 ? "cursor-zoom-out" : "cursor-zoom-in"
                }`}
              />
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
