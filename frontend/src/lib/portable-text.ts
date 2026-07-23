/**
 * Portable Text → Markdown.
 *
 * Sanity stores rich content (article body, legal pages) as Portable Text — an
 * array of blocks. The site renders content as Markdown (`<Markdown>` → react-markdown),
 * and the bundled seed fallback is Markdown too. Serialising Portable Text back to
 * Markdown here keeps `content: string` throughout, so one renderer serves both the
 * Sanity path and the CMS-down seed path, and `types.ts` needs no change.
 *
 * Covers exactly what the `blockContent` schema allows: headings h2–h4, blockquote,
 * bullet/numbered lists (with nesting level), and the strong/em/code decorators plus
 * `link` annotations. Anything outside that set degrades to its plain text rather
 * than throwing — a renderer must never take a page down.
 */

interface PortableTextSpan {
  _type?: string;
  text?: string;
  marks?: string[];
}

interface PortableTextMarkDef {
  _key?: string;
  _type?: string;
  href?: string;
}

interface PortableTextBlock {
  _type?: string;
  style?: string;
  listItem?: string;
  level?: number;
  children?: PortableTextSpan[];
  markDefs?: PortableTextMarkDef[];
}

const DECORATORS = new Set(["strong", "em", "code"]);

/** Wrap one span's text in the Markdown for its decorators and any link annotation. */
function serializeSpan(span: PortableTextSpan, markDefs: PortableTextMarkDef[]): string {
  let text = span.text ?? "";
  if (text === "") return "";

  const marks = span.marks ?? [];

  // Decorators, innermost first so nesting reads correctly: `code` → `em` → `strong`.
  if (marks.includes("code")) text = `\`${text}\``;
  if (marks.includes("em")) text = `*${text}*`;
  if (marks.includes("strong")) text = `**${text}**`;

  // Any remaining mark is a markDef key (e.g. a link annotation).
  for (const mark of marks) {
    if (DECORATORS.has(mark)) continue;
    const def = markDefs.find((d) => d._key === mark);
    if (def?.href) text = `[${text}](${def.href})`;
  }

  return text;
}

/** Render one block to a single Markdown line (lists/headings/quote/paragraph). */
function serializeBlock(block: PortableTextBlock): string {
  if (block._type !== "block") return "";
  const markDefs = block.markDefs ?? [];
  const inline = (block.children ?? [])
    .map((child) => serializeSpan(child, markDefs))
    .join("");

  if (block.listItem) {
    const indent = "  ".repeat(Math.max(0, (block.level ?? 1) - 1));
    const marker = block.listItem === "number" ? "1." : "-";
    return `${indent}${marker} ${inline}`;
  }

  switch (block.style) {
    case "h2":
      return `## ${inline}`;
    case "h3":
      return `### ${inline}`;
    case "h4":
      return `#### ${inline}`;
    case "blockquote":
      return `> ${inline}`;
    default:
      return inline;
  }
}

/**
 * Serialise a Portable Text array to a Markdown string. Passed a string already
 * (or anything non-array), it is returned as-is so seed content flows through
 * untouched.
 */
export function portableTextToMarkdown(blocks: unknown): string {
  if (typeof blocks === "string") return blocks;
  if (!Array.isArray(blocks)) return "";

  const lines: string[] = [];
  let prevWasList = false;

  for (const raw of blocks) {
    const block = raw as PortableTextBlock;
    const isList = Boolean(block?.listItem);
    // Blank line between blocks so Markdown separates them — except between two
    // consecutive list items, which must stay adjacent to form one list.
    if (lines.length > 0 && !(isList && prevWasList)) lines.push("");
    lines.push(serializeBlock(block));
    prevWasList = isList;
  }

  return lines.join("\n").trim();
}
