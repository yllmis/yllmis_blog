interface DirectiveNode {
  type: string;
  name?: string;
  value?: string;
  children?: DirectiveNode[];
  data?: Record<string, unknown>;
}

function extractPlainText(nodes?: DirectiveNode[]): string {
  if (!Array.isArray(nodes)) return "";
  return nodes
    .map((n) => (typeof n.value === "string" ? n.value : extractPlainText(n.children)))
    .join("");
}

function transformDirectives(node: DirectiveNode): void {
  if (!Array.isArray(node.children)) return;

  const nextChildren: DirectiveNode[] = [];

  for (const child of node.children) {
    if (child.type === "containerDirective") {
      const variant = (child.name || "info").toLowerCase();
      child.data = {
        ...child.data,
        hName: "aside",
        hProperties: {
          "data-callout": variant,
        },
      };
      transformDirectives(child);
      nextChildren.push(child);
    } else if (child.type === "textDirective" || child.type === "leafDirective") {
      // 仅启用 ::: 容器指令；将单/双冒号指令还原为原样纯文本，避免误伤技术文档中的 :id、::1 等内容
      const prefix = child.type === "leafDirective" ? "::" : ":";
      const label = extractPlainText(child.children);
      const raw = `${prefix}${child.name ?? ""}${label ? `[${label}]` : ""}`;
      if (child.type === "leafDirective") {
        nextChildren.push({
          type: "paragraph",
          children: [{ type: "text", value: raw }],
        });
      } else {
        nextChildren.push({ type: "text", value: raw });
      }
    } else {
      transformDirectives(child);
      nextChildren.push(child);
    }
  }

  node.children = nextChildren;
}

/**
 * 配合官方 remark-directive 使用的语雀高亮块桥接插件：
 * - 将 :::color1~5 / :::info / :::success / :::warning / :::danger / :::tips
 *   映射为带 data-callout 属性的 <aside> 容器（零 raw HTML，XSS 安全）；
 * - 还原非容器的 :text / ::leaf 指令为普通文本，防止误解析技术笔记里的冒号。
 */
export function remarkYuqueDirectives() {
  return (tree: DirectiveNode) => {
    transformDirectives(tree);
  };
}
