import { describe, it, expect } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ReactMarkdown from "react-markdown";
import { remarkBreaks, type MdastNode } from "../remark-breaks";

describe("remarkBreaks", () => {
  it("converts single newlines in text nodes into break nodes", () => {
    const tree = {
      type: "root",
      children: [
        {
          type: "paragraph",
          children: [{ type: "text", value: "第一行。\n这次\r\n第三行" }],
        },
      ],
    };

    remarkBreaks()(tree);

    expect(tree.children[0].children).toEqual([
      { type: "text", value: "第一行。" },
      { type: "break" },
      { type: "text", value: "这次" },
      { type: "break" },
      { type: "text", value: "第三行" },
    ]);
  });

  it("leaves fenced code blocks and inline code untouched", () => {
    const tree = {
      type: "root",
      children: [
        { type: "code", value: "line1\nline2" },
        {
          type: "paragraph",
          children: [{ type: "inlineCode", value: "a\nb" }],
        },
      ],
    };

    remarkBreaks()(tree);

    expect(tree.children[0]).toEqual({ type: "code", value: "line1\nline2" });
    expect(tree.children[1].children).toEqual([
      { type: "inlineCode", value: "a\nb" },
    ]);
  });

  it("distinguishes 0, 1, and multiple blank lines before headings and at document start", () => {
    // 0 个空行（紧邻上一行）-> 不插入 spacer
    const tightTree = {
      type: "root",
      children: [
        {
          type: "paragraph",
          position: { start: { line: 1 }, end: { line: 1 } },
          children: [{ type: "text", value: "第一段" }],
        },
        {
          type: "heading",
          position: { start: { line: 2 }, end: { line: 2 } },
          children: [{ type: "text", value: "二级标题" }],
        },
      ],
    };
    remarkBreaks()(tightTree);
    expect(tightTree.children).toHaveLength(2);

    // 顶部空 1 行 + 标题前空 2 行 -> 分别插入 data-lines="1" 与 data-lines="2" 的 spacer
    const spacedTree: MdastNode = {
      type: "root",
      children: [
        {
          type: "paragraph",
          position: { start: { line: 2 }, end: { line: 2 } },
          children: [{ type: "text", value: "第一段" }],
        },
        {
          type: "heading",
          position: { start: { line: 5 }, end: { line: 5 } },
          children: [{ type: "text", value: "二级标题" }],
        },
      ],
    };
    remarkBreaks()(spacedTree);
    expect(spacedTree.children).toHaveLength(4);
    expect(spacedTree.children?.[0]?.data).toEqual({
      hName: "div",
      hProperties: {
        "aria-hidden": "true",
        className: "md-blank-spacer",
        "data-lines": "1",
      },
    });
    expect(spacedTree.children?.[2]?.data).toEqual({
      hName: "div",
      hProperties: {
        "aria-hidden": "true",
        className: "md-blank-spacer",
        "data-lines": "2",
      },
    });
  });

  it("renders md-blank-spacer in ReactMarkdown only when blank lines exist", () => {
    const renderMd = (content: string) =>
      renderToStaticMarkup(
        createElement(ReactMarkdown, { remarkPlugins: [remarkBreaks] }, content),
      );

    const tight = renderMd("第一段\n## 标题");
    expect(tight).not.toContain("md-blank-spacer");

    const oneBlank = renderMd("第一段\n\n## 标题");
    expect(oneBlank).toContain('class="md-blank-spacer"');
    expect(oneBlank).toContain('data-lines="1"');

    const leadingBlank = renderMd("\n## 标题");
    expect(leadingBlank).toContain('data-lines="1"');
  });
});
