interface MdastPosition {
  start?: { line?: number };
  end?: { line?: number };
}

export interface MdastNode {
  type: string;
  value?: string;
  children?: MdastNode[];
  position?: MdastPosition;
  data?: Record<string, unknown>;
}

const MAX_SPACER_LINES = 6;

function createBlankSpacerNode(lines: number): MdastNode {
  const clamped = Math.max(1, Math.min(lines, MAX_SPACER_LINES));
  return {
    type: "paragraph",
    data: {
      hName: "div",
      hProperties: {
        "aria-hidden": "true",
        className: "md-blank-spacer",
        "data-lines": String(clamped),
      },
    },
    children: [],
  };
}

function transformInlineBreaks(node: MdastNode): void {
  if (!Array.isArray(node.children)) return;

  const nextChildren: MdastNode[] = [];
  for (const child of node.children) {
    if (
      child.type === "text" &&
      typeof child.value === "string" &&
      /\r?\n/.test(child.value)
    ) {
      const parts = child.value.split(/\r?\n/);
      parts.forEach((part, idx) => {
        if (part.length > 0) {
          nextChildren.push({ type: "text", value: part });
        }
        if (idx < parts.length - 1) {
          nextChildren.push({ type: "break" });
        }
      });
    } else {
      transformInlineBreaks(child);
      nextChildren.push(child);
    }
  }

  node.children = nextChildren;
}

function injectBlockBlankSpacers(root: MdastNode): void {
  if (root.type !== "root" || !Array.isArray(root.children)) return;

  const withSpacers: MdastNode[] = [];
  let prevEndLine: number | undefined;

  for (let i = 0; i < root.children.length; i++) {
    const child = root.children[i];
    const startLine = child.position?.start?.line;
    const endLine = child.position?.end?.line;

    if (i === 0 && typeof startLine === "number" && startLine > 1) {
      withSpacers.push(createBlankSpacerNode(startLine - 1));
    } else if (
      i > 0 &&
      typeof startLine === "number" &&
      typeof prevEndLine === "number"
    ) {
      const blankLines = startLine - prevEndLine - 1;
      if (blankLines > 0) {
        withSpacers.push(createBlankSpacerNode(blankLines));
      }
    }

    withSpacers.push(child);
    if (typeof endLine === "number") {
      prevEndLine = endLine;
    }
  }

  root.children = withSpacers;
}

/**
 * Remark 插件：
 * 1. 将段落内的单次回车（软换行 \n）转换为硬换行 <br />；
 * 2. 根据源码行号保留块级元素（如标题 ##、段落等）前后的真实空行数量，
 *    使编辑器中按回车空行或按退格删空行都能在预览中实时体现。
 */
export function remarkBreaks() {
  return (tree: MdastNode) => {
    transformInlineBreaks(tree);
    injectBlockBlankSpacers(tree);
  };
}
