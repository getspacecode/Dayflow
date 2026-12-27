import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ComponentRef } from "react";
import {
  Keyboard,
  Platform,
  Pressable,
  ScrollView,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import { useMutation, useQuery } from "urql";
import {
  Bold,
  Check,
  ChevronDown,
  Heading2,
  Italic,
  Layers,
  Link,
  List,
  ListChecks,
  Quote,
} from "lucide-react-native";

import { ErrorState, ModalHeader, Popup, Text } from "@/components";
import {
  CreateNoteDocument,
  Note,
  NoteArea,
  NoteAreasQuery,
  NoteMutationData,
  NoteMutationVars,
  NoteQuery,
  UpdateNoteDocument,
} from "@/api/note";
import { useTheme } from "@/context/ThemeContext";
import { getColor, withOpacity } from "@/data/colors";
import { projectIcons } from "@/data/icons";

type Selection = { start: number; end: number };

const TOOLBAR_ITEMS = [
  { key: "bold", label: "Bold", icon: Bold },
  { key: "italic", label: "Italic", icon: Italic },
  { key: "heading", label: "Heading", icon: Heading2 },
  { key: "list", label: "List", icon: List },
  { key: "checklist", label: "Checklist", icon: ListChecks },
  { key: "quote", label: "Quote", icon: Quote },
  { key: "link", label: "Link", icon: Link },
] as const;

export default function AddNote() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const isEditing = Boolean(id);
  const { isDark } = useTheme();
  const primary = getColor("textPrimary", isDark);
  const secondary = getColor("textSecondary", isDark);
  const surface = getColor("surface", isDark);
  const border = getColor("border", isDark);
  const accent = getColor("accent", isDark);
  const noteColor = getColor("note", isDark);

  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const containerRef = useRef<ComponentRef<typeof View>>(null);
  const initialized = useRef(false);
  const [keyboard, setKeyboard] = useState<{
    screenY: number;
    height: number;
  } | null>(null);
  const [keyboardOverlap, setKeyboardOverlap] = useState(0);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [areaId, setAreaId] = useState<string | null>(null);
  const [areaOpen, setAreaOpen] = useState(false);
  const [selection, setSelection] = useState<Selection>({
    start: 0,
    end: 0,
  });
  const [localError, setLocalError] = useState<string | null>(null);

  const [
    { data: existingData, fetching: loadingNote, error: noteError },
    reexecuteNote,
  ] = useQuery<{
    note: Note | null;
  }>({
    query: NoteQuery,
    variables: { id },
    pause: !id,
    requestPolicy: "network-only",
  });
  const [{ data: areasData }] = useQuery<{ areas: NoteArea[] }>({
    query: NoteAreasQuery,
    requestPolicy: "network-only",
  });

  const [{ fetching: creating, error: createError }, createNote] = useMutation<
    NoteMutationData,
    NoteMutationVars
  >(CreateNoteDocument);
  const [{ fetching: updating, error: updateError }, updateNote] = useMutation<
    NoteMutationData,
    NoteMutationVars
  >(UpdateNoteDocument);

  const existing = existingData?.note ?? null;
  const areas = useMemo(
    () => areasData?.areas ?? [],
    [areasData?.areas],
  );

  useEffect(() => {
    if (!isEditing || !existing || initialized.current) return;
    initialized.current = true;
    setTitle(existing.title);
    setContent(existing.content ?? "");
    setAreaId(existing.areaId ?? null);
  }, [isEditing, existing]);

  const updateKeyboardOverlap = useCallback(() => {
    if (!keyboard || !containerRef.current) {
      setKeyboardOverlap(0);
      return;
    }
    containerRef.current.measureInWindow((_x, y, _width, height) => {
      const keyboardTop =
        keyboard.screenY > 0
          ? keyboard.screenY
          : keyboard.height > 0
            ? height - keyboard.height
            : y + height;
      setKeyboardOverlap(
        Math.max(0, Math.round(y + height - keyboardTop)),
      );
    });
  }, [keyboard]);

  useEffect(() => {
    updateKeyboardOverlap();
  }, [updateKeyboardOverlap]);

  useEffect(() => {
    const showEvent =
      Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent =
      Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";
    const showSubscription = Keyboard.addListener(showEvent, (event) => {
      setKeyboard({
        screenY: event.endCoordinates.screenY,
        height: event.endCoordinates.height,
      });
    });
    const hideSubscription = Keyboard.addListener(hideEvent, () => {
      setKeyboard(null);
    });
    return () => {
      showSubscription.remove();
      hideSubscription.remove();
    };
  }, []);

  const selectedArea =
    areas.find((area) => area.id === areaId) ??
    (existing?.area && existing.area.id === areaId ? existing.area : null);

  const AreaIcon =
    projectIcons.find((icon) => icon.id === selectedArea?.icon)?.icon ??
    Layers;

  const moveCursor = (cursor: number) => {
    setSelection({ start: cursor, end: cursor });
    setTimeout(() => {
      inputRef.current?.focus();
      inputRef.current?.setNativeProps?.({
        selection: { start: cursor, end: cursor },
      });
    }, 0);
  };

  const applyInsert = (
    before: string,
    after = "",
    placeholder = "text",
    block = false,
  ) => {
    const start = Math.max(0, Math.min(content.length, selection.start));
    const end = Math.max(start, Math.min(content.length, selection.end));
    const selected = content.slice(start, end);
    const inner = selected || placeholder;
    let insert = `${before}${inner}${after}`;
    let cursorOffsetPrefix = before.length;

    if (block && start > 0 && content[start - 1] !== "\n") {
      insert = `\n${insert}`;
      cursorOffsetPrefix += 1;
    }

    const next = content.slice(0, start) + insert + content.slice(end);
    const cursor = start + cursorOffsetPrefix + inner.length;
    setContent(next);
    moveCursor(cursor);
  };

  const handleChangeText = (next: string) => {
    if (next.length === content.length + 1) {
      let index = 0;
      while (index < content.length && content[index] === next[index]) {
        index += 1;
      }
      const insertedNewline =
        next[index] === "\n" &&
        next.slice(0, index) + next.slice(index + 1) === content;

      if (insertedNewline) {
        const lineStart = next.lastIndexOf("\n", index - 1) + 1;
        const line = next.slice(lineStart, index);
        const indentMatch = line.match(/^(\s*)/);
        const indent = indentMatch?.[1] ?? "";

        let continuation: string | null = null;
        let normalizedLine: string | null = null;

        if (/^\s*-$/.test(line)) {
          normalizedLine = `${indent}- `;
          continuation = `${indent}- `;
        } else if (/^\s*-\s*\[[ xX]\]$/.test(line)) {
          normalizedLine = `${indent}- [ ] `;
          continuation = `${indent}- [ ] `;
        } else {
          const checklist = line.match(/^(\s*)-\s*\[[ xX]\]\s(.*)$/);
          if (checklist) {
            if (checklist[2].trim().length > 0) {
              continuation = `${checklist[1]}- [ ] `;
            }
          } else {
            const bullet = line.match(/^(\s*)-\s(.*)$/);
            if (bullet && bullet[2].trim().length > 0) {
              continuation = `${bullet[1]}- `;
            }
          }
        }

        if (continuation) {
          const before =
            normalizedLine !== null
              ? next.slice(0, lineStart) + normalizedLine
              : next.slice(0, index);
          const after = next.slice(index + 1);
          const inserted = `\n${continuation}`;
          const updated = `${before}${inserted}${after}`;
          const cursor = before.length + inserted.length;
          setContent(updated);
          moveCursor(cursor);
          return;
        }
      }
    }
    setContent(next);
  };

  const handleSave = async () => {
    if (!title.trim() || creating || updating) return;
    setLocalError(null);
    const vars: NoteMutationVars = {
      title: title.trim(),
      content,
      areaId,
    };

    if (isEditing && id) {
      const result = await updateNote({ ...vars, id });
      if (result.error || !result.data?.updateNote) {
        setLocalError(result.error?.message ?? "Could not update note.");
        return;
      }
    } else {
      const result = await createNote(vars);
      if (result.error || !result.data?.createNote) {
        setLocalError(result.error?.message ?? "Could not create note.");
        return;
      }
    }
    router.back();
  };

  const applyToolbar = (key: (typeof TOOLBAR_ITEMS)[number]["key"]) => {
    switch (key) {
      case "bold":
        applyInsert("**", "**", "bold");
        break;
      case "italic":
        applyInsert("*", "*", "italic");
        break;
      case "heading":
        applyInsert("## ", "", "Heading", true);
        break;
      case "list":
        applyInsert("- ", "", "List item", true);
        break;
      case "checklist":
        applyInsert("- [ ] ", "", "Task", true);
        break;
      case "quote":
        applyInsert("> ", "", "Quote", true);
        break;
      case "link":
        applyInsert("[", "](https://)", "link text");
        break;
    }
  };

  if (isEditing && noteError && !existing) {
    return (
      <SafeAreaView className="flex-1 bg-bg">
        <ModalHeader title="Edit note" onCancel={() => router.back()} />
        <ErrorState
          message="We couldn't load this note."
          onRetry={() => reexecuteNote({ requestPolicy: "network-only" })}
        />
      </SafeAreaView>
    );
  }

  if (isEditing && loadingNote && !existing) {
    return (
      <SafeAreaView className="flex-1 bg-bg items-center justify-center">
        <Text className="text-text-secondary">Loading note...</Text>
      </SafeAreaView>
    );
  }

  const mutationError = createError ?? updateError;
  const areaColor = selectedArea?.color ?? noteColor;

  return (
    <SafeAreaView className="flex-1 bg-bg">
      <View
        ref={containerRef}
        style={{ flex: 1, minHeight: 0 }}
        onLayout={updateKeyboardOverlap}
      >
        <View style={{ flex: 1, minHeight: 0, paddingBottom: keyboardOverlap }}>
        <ModalHeader
          title={isEditing ? "Edit note" : "New note"}
          onCancel={() => router.back()}
          onSave={handleSave}
          isSaving={creating || updating}
          disabled={!title.trim()}
        />

        {localError || mutationError ? (
          <Text className="text-danger text-caption px-4 pb-1">
            {localError ?? mutationError?.message}
          </Text>
        ) : null}

        <View style={{ flex: 1, minHeight: 0 }} className="px-4 pt-2">
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder="Title"
            placeholderTextColor={secondary}
            className="text-h1 text-text-primary pb-2"
            style={{
              fontFamily: "Inter_700Bold",
              includeFontPadding: false,
            }}
          />

          <Pressable
            onPress={() => setAreaOpen(true)}
            className="self-start rounded-chip px-3 py-1.5 mt-1 flex-row items-center gap-1.5 active:opacity-70"
            style={{ backgroundColor: withOpacity(areaColor, 0.16) }}
          >
            <AreaIcon size={14} color={areaColor} />
            <Text
              weight="medium"
              className="text-caption"
              style={{ color: areaColor }}
            >
              {selectedArea?.name ?? "No area"}
            </Text>
            <ChevronDown size={14} color={areaColor} />
          </Pressable>

          <TextInput
            ref={inputRef}
            multiline
            value={content}
            onChangeText={handleChangeText}
            onSelectionChange={(event) =>
              setSelection(event.nativeEvent.selection)
            }
            placeholder="Start writing in markdown..."
            placeholderTextColor={secondary}
            textAlignVertical="top"
            scrollEnabled
            className="flex-1 text-body text-text-primary mt-4"
            style={{
              flex: 1,
              minHeight: 0,
              fontFamily: "Inter_400Regular",
              includeFontPadding: false,
              paddingTop: 4,
              paddingBottom: 24,
            }}
          />
        </View>

        <View
          className="border-t"
          style={{ backgroundColor: surface, borderTopColor: border }}
        >
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{
              paddingHorizontal: 16,
              paddingVertical: 10,
              gap: 8,
              alignItems: "center",
            }}
            keyboardShouldPersistTaps="always"
          >
            {TOOLBAR_ITEMS.map(({ key, label, icon: Icon }) => (
              <Pressable
                key={key}
                onPress={() => applyToolbar(key)}
                className="h-9 px-3 rounded-chip border border-border flex-row items-center gap-1.5 active:opacity-60"
                style={{ backgroundColor: surface }}
              >
                <Icon size={16} color={primary} />
                <Text className="text-caption text-text-primary">{label}</Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
        </View>
      </View>

      <Popup
        visible={areaOpen}
        onClose={() => setAreaOpen(false)}
        title="Area"
      >
        <View>
          <Pressable
            onPress={() => {
              setAreaId(null);
              setAreaOpen(false);
            }}
            className="flex-row items-center justify-between py-4 active:opacity-60"
          >
            <View className="flex-row items-center gap-3">
              <Layers size={20} color={secondary} />
              <Text className="text-body text-text-primary">No area</Text>
            </View>
            {areaId === null ? <Check size={18} color={accent} /> : null}
          </Pressable>
          <View className="h-px bg-border" />
          {areas.length === 0 ? (
            <Text className="text-body text-text-secondary py-4">
              No areas yet. Create one in Profile → Areas.
            </Text>
          ) : (
            areas.map((area, index) => {
              const Icon =
                projectIcons.find((icon) => icon.id === area.icon)?.icon ??
                Layers;
              const isSelected = areaId === area.id;
              return (
                <View key={area.id}>
                  <Pressable
                    onPress={() => {
                      setAreaId(area.id);
                      setAreaOpen(false);
                    }}
                    className="flex-row items-center justify-between py-4 active:opacity-60"
                  >
                    <View className="flex-row items-center gap-3">
                      <Icon size={20} color={area.color} />
                      <Text className="text-body text-text-primary">
                        {area.name}
                      </Text>
                    </View>
                    {isSelected ? <Check size={18} color={accent} /> : null}
                  </Pressable>
                  {index !== areas.length - 1 ? (
                    <View className="h-px bg-border" />
                  ) : null}
                </View>
              );
            })
          )}
        </View>
      </Popup>
    </SafeAreaView>
  );
}
