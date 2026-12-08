import { describe, it, expect } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkDirective from "remark-directive";
import remarkCjkFriendly from "remark-cjk-friendly";
import { remarkBreaks } from "../remark-breaks";
import { remarkYuqueDirectives } from "../remark-yuque-directives";

function renderMd(content: string): string {
  return renderToStaticMarkup(
    createElement(
      ReactMarkdown,
      {
        remarkPlugins: [
          remarkGfm,
          remarkDirective,
          remarkYuqueDirectives,
          remarkCjkFriendly,
          remarkBreaks,
        ],
      },
      content,
    ),
  );
}

describe("Yuque directives and CJK bold rendering", () => {
  it("converts :::color5 / :::color1 / :::success blocks into data-callout asides", () => {
    const md = [
      ":::color5",
      "## 什么是 Agent?",
      "+ **Workflow** 是预定义路径",
      ":::",
      "",
      ":::success",
      "并行化：**分解：**将大任务拆成独立的小任务。**投票：**多次执行同一任务。",
      ":::",
    ].join("\n");

    const html = renderMd(md);
    expect(html).not.toContain(":::color5");
    expect(html).not.toContain(":::success");
    expect(html).toContain('<aside data-callout="color5">');
    expect(html).toContain('<aside data-callout="success">');
    expect(html).toContain("<h2>什么是 Agent?</h2>");
    // remark-cjk-friendly 修复中文标点紧贴加粗闭合
    expect(html).toContain("<strong>分解：</strong>将大任务");
    expect(html).toContain("<strong>投票：</strong>多次执行");
  });

  it("preserves technical colons like :id and ::1 as literal text", () => {
    const html = renderMd("访问 /users/:id 以及监听 localhost:8080 和 ::1");
    expect(html).toContain("/users/:id");
    expect(html).toContain("localhost:8080");
    expect(html).toContain("::1");
  });
});
