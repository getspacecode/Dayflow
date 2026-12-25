export type MarkdownBlock =
  | { type: "heading"; level: 1 | 2 | 3; text: string; lineIndex: number }
  | {
      type: "checklist";
      checked: boolean;
      text: string;
      lineIndex: number;
    }
  | { type: "bullet"; text: string; lineIndex: number }
  | { type: "quote"; text: string; lineIndex: number }
  | { type: "empty"; lineIndex: number }
  | { type: "paragraph"; text: string; lineIndex: number };

export function parseMarkdown(source: string): MarkdownBlock[] {
  const lines = (source ?? "").replace(/\r\n/g, "\n").split("\n");
  return lines.map((raw, lineIndex): MarkdownBlock => {
    const line = raw.trimEnd();
    const heading = line.match(/^(#{1,3})\s+(.*)$/);
    if (heading) {
      return {
        type: "heading",
        level: Math.min(3, heading[1].length) as 1 | 2 | 3,
        text: heading[2],
        lineIndex,
      };
    }

    const checklist = line.match(/^-\s+\[([ xX])\]\s?(.*)$/);
    if (checklist) {
      return {
        type: "checklist",
        checked: checklist[1].toLowerCase() === "x",
        text: checklist[2],
        lineIndex,
      };
    }

    const bullet = line.match(/^-\s+(.*)$/);
    if (bullet) {
      return { type: "bullet", text: bullet[1], lineIndex };
    }

    if (line.startsWith(">")) {
      return {
        type: "quote",
        text: line.replace(/^>\s?/, ""),
        lineIndex,
      };
    }

    if (!line.trim()) {
      return { type: "empty", lineIndex };
    }

    return { type: "paragraph", text: line, lineIndex };
  });
}

export function toggleChecklistLine(
  source: string,
  lineIndex: number,
): string {
  const lines = (source ?? "").replace(/\r\n/g, "\n").split("\n");
  const line = lines[lineIndex];
  if (line === undefined) return source;
  const match = line.match(/^(\s*-\s+\[)([ xX])(\]\s?.*)$/);
  if (!match) return source;
  const nextMark = match[2].toLowerCase() === "x" ? " " : "x";
  lines[lineIndex] = `${match[1]}${nextMark}${match[3]}`;
  return lines.join("\n");
}

export function notePreview(source: string): string {
  const blocks = parseMarkdown(source);
  const parts = blocks
    .filter((block) => block.type !== "empty")
    .map((block) => {
      if (block.type === "checklist") {
        return `${block.checked ? "✓" : "○"} ${block.text}`;
      }
      if (block.type === "heading") return block.text;
      if (block.type === "quote") return block.text;
      return block.text;
    })
    .filter(Boolean);
  return parts.join(" ").slice(0, 220);
}

export function formatEditedLabel(updatedAt?: string | null): string {
  if (!updatedAt) return "";
  const date = new Date(updatedAt);
  if (Number.isNaN(date.getTime())) return "";
  const now = new Date();
  const dayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const targetStart = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
  );
  const diff = Math.round(
    (dayStart.getTime() - targetStart.getTime()) / 86400000,
  );
  const time = `${String(date.getHours()).padStart(2, "0")}:${String(
    date.getMinutes(),
  ).padStart(2, "0")}`;
  if (diff === 0) return `Edited today, ${time}`;
  if (diff === 1) return `Edited yesterday, ${time}`;
  return `Edited ${date.toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
  })}, ${time}`;
}
