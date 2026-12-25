import React from "react";
import { Pressable, View } from "react-native";
import { Check } from "lucide-react-native";

import Text from "@/components/ui/Text";
import { useTheme } from "@/context/ThemeContext";
import { ACCENTS, getColor } from "@/data/colors";
import {
  MarkdownBlock,
  parseMarkdown,
  toggleChecklistLine,
} from "@/utils/markdown";

function InlineMarkdown({
  text,
  baseClassName = "text-body text-text-primary",
}: {
  text: string;
  baseClassName?: string;
}) {
  const { isDark, accent } = useTheme();
  const accentColor = ACCENTS[accent][isDark ? "dark" : "light"];
  const linkColor = getColor("note", isDark);

  if (!text) return null;
  const pattern =
    /(\*\*[^*]+\*\*|\*[^*]+\*|_[^_]+_|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;
  const parts = text.split(pattern).filter((part) => part !== "");

  return (
    <>
      {parts.map((part, index) => {
        if (/^\*\*[^*]+\*\*$/.test(part)) {
          return (
            <Text key={index} weight="semibold" className={baseClassName}>
              {part.slice(2, -2)}
            </Text>
          );
        }
        if (/^\*[^*]+\*$/.test(part) || /^_[^_]+_$/.test(part)) {
          return (
            <Text
              key={index}
              className={baseClassName}
              style={{ fontStyle: "italic" }}
            >
              {part.slice(1, -1)}
            </Text>
          );
        }
        if (/^`[^`]+`$/.test(part)) {
          return (
            <Text
              key={index}
              className={baseClassName}
              style={{
                color: accentColor,
                backgroundColor: isDark ? "#2A2A33" : "#F3F4F6",
                paddingHorizontal: 4,
                borderRadius: 4,
              }}
            >
              {part.slice(1, -1)}
            </Text>
          );
        }
        const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
        if (link) {
          return (
            <Text
              key={index}
              weight="semibold"
              className={baseClassName}
              style={{ color: linkColor, textDecorationLine: "underline" }}
            >
              {link[1]}
            </Text>
          );
        }
        return (
          <Text key={index} className={baseClassName}>
            {part}
          </Text>
        );
      })}
    </>
  );
}

function Block({
  block,
  onToggleChecklist,
}: {
  block: MarkdownBlock;
  onToggleChecklist?: (lineIndex: number) => void;
}) {
  const { isDark } = useTheme();
  const accent = ACCENTS["indigo"][isDark ? "dark" : "light"];
  const noteColor = getColor("note", isDark);
  const border = getColor("border", isDark);

  if (block.type === "empty") {
    return <View className="h-3" />;
  }

  if (block.type === "heading") {
    return (
      <Text
        weight="semibold"
        className={`${
          block.level === 1
            ? "text-h1 mt-4 mb-2"
            : block.level === 2
              ? "text-h2 mt-4 mb-2"
              : "text-body mt-3 mb-1"
        } text-text-primary`}
      >
        <InlineMarkdown
          text={block.text}
          baseClassName={
            block.level === 1
              ? "text-h1 text-text-primary"
              : block.level === 2
                ? "text-h2 text-text-primary"
                : "text-body text-text-primary"
          }
        />
      </Text>
    );
  }

  if (block.type === "checklist") {
    return (
      <Pressable
        onPress={() => onToggleChecklist?.(block.lineIndex)}
        disabled={!onToggleChecklist}
        className="flex-row items-start gap-3 py-1.5 active:opacity-70"
      >
        <View
          className="w-6 h-6 rounded-pill border-2 items-center justify-center mt-0.5"
          style={{
            borderColor: block.checked ? accent : border,
            backgroundColor: block.checked ? accent : "transparent",
          }}
        >
          {block.checked ? <Check size={14} color="#FFFFFF" /> : null}
        </View>
        <View className="flex-1">
          <Text
            className={`text-body ${
              block.checked ? "text-text-secondary" : "text-text-primary"
            }`}
            style={
              block.checked
                ? { textDecorationLine: "line-through" }
                : undefined
            }
          >
            <InlineMarkdown
              text={block.text}
              baseClassName={`text-body ${
                block.checked ? "text-text-secondary" : "text-text-primary"
              }`}
            />
          </Text>
        </View>
      </Pressable>
    );
  }

  if (block.type === "bullet") {
    return (
      <View className="flex-row items-start gap-3 py-1">
        <View
          className="w-2 h-2 rounded-pill mt-2"
          style={{ backgroundColor: noteColor }}
        />
        <Text className="text-body text-text-primary flex-1">
          <InlineMarkdown text={block.text} />
        </Text>
      </View>
    );
  }

  if (block.type === "quote") {
    return (
      <View
        className="my-2 pl-3 py-1"
        style={{ borderLeftWidth: 3, borderLeftColor: noteColor }}
      >
        <Text className="text-body text-text-secondary">
          <InlineMarkdown
            text={block.text}
            baseClassName="text-body text-text-secondary"
          />
        </Text>
      </View>
    );
  }

  return (
    <Text className="text-body text-text-primary py-0.5">
      <InlineMarkdown text={block.text} />
    </Text>
  );
}

export default function MarkdownNote({
  content,
  onToggleChecklist,
}: {
  content: string;
  onToggleChecklist?: (lineIndex: number) => void;
}) {
  const blocks = parseMarkdown(content);
  return (
    <View>
      {blocks.map((block) => (
        <Block
          key={block.lineIndex}
          block={block}
          onToggleChecklist={onToggleChecklist}
        />
      ))}
    </View>
  );
}

export function toggleChecklistContent(
  content: string,
  lineIndex: number,
): string {
  return toggleChecklistLine(content, lineIndex);
}
