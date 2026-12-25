import { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Animated from "react-native-reanimated";
import { revealSide, revealUp, revealZoom } from "@/utils/animations";
import { router } from "expo-router";
import { useQuery } from "urql";
import { Layers, Search } from "lucide-react-native";
import Svg, { Path } from "react-native-svg";

import Header from "@/components/ui/Header";
import Text from "@/components/ui/Text";
import ErrorState from "@/components/ui/ErrorState";
import Input from "@/components/ui/Input";
import { Chip } from "@/components/ui/Chips";
import {
  Note,
  NoteArea,
  NoteAreasQuery,
  NotesQuery,
} from "@/api/note";
import { useFocusRefresh } from "@/hooks/useFocusRefresh";
import { useTheme } from "@/context/ThemeContext";
import { getColor, withOpacity } from "@/data/colors";
import { projectIcons } from "@/data/icons";
import { notePreview } from "@/utils/markdown";

function NoteCard({
  note,
  noteColor,
}: {
  note: Note;
  noteColor: string;
}) {
  const { isDark } = useTheme();
  const secondary = getColor("textSecondary", isDark);
  const preview = notePreview(note.content);
  const area = note.area;
  const AreaIcon =
    projectIcons.find((icon) => icon.id === area?.icon)?.icon ?? Layers;

  return (
    <Pressable
      onPress={() => router.push(`/(tabs)/profile/notes/${note.id}` as any)}
      className="bg-surface border border-border rounded-card p-4 mb-3 active:opacity-70"
      style={{ minHeight: 178 }}
    >
      <Svg
        width={28}
        height={28}
        style={{ position: "absolute", top: 0, right: 0 }}
      >
        <Path
          d="M28 0 L28 28 L0 0 Z"
          fill={withOpacity(area?.color ?? noteColor, 0.32)}
        />
      </Svg>

      <Text
        weight="semibold"
        className="text-h2 text-text-primary pr-4"
        numberOfLines={2}
      >
        {note.title}
      </Text>
      {preview ? (
        <Text
          className="text-body text-text-secondary mt-2"
          numberOfLines={5}
        >
          {preview}
        </Text>
      ) : null}
      <View className="flex-1" />
      <View className="flex-row items-center gap-1.5 mt-4">
        <AreaIcon size={13} color={area?.color ?? secondary} />
        <Text
          className="text-caption text-text-secondary flex-1"
          numberOfLines={1}
        >
          {area?.name ?? "No area"}
        </Text>
      </View>
    </Pressable>
  );
}

export default function Notes() {
  const { isDark } = useTheme();
  const noteColor = getColor("note", isDark);
  const accent = getColor("accent", isDark);
  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [areaFilter, setAreaFilter] = useState("all");
  const [{ data, error, fetching }, reexecute] = useQuery<{ notes: Note[] }>({
    query: NotesQuery,
    requestPolicy: "network-only",
  });
  const [{ data: areasData }] = useQuery<{ areas: NoteArea[] }>({
    query: NoteAreasQuery,
    requestPolicy: "network-only",
  });
  useFocusRefresh(reexecute);

  const notes = useMemo(
    () =>
      (data?.notes ?? [])
        .slice()
        .sort((a, b) => {
          const aTime = new Date(a.updatedAt ?? a.createdAt ?? 0).getTime();
          const bTime = new Date(b.updatedAt ?? b.createdAt ?? 0).getTime();
          return bTime - aTime;
        }),
    [data?.notes],
  );

  const areas = areasData?.areas ?? [];
  const hasUnassigned = notes.some((note) => !note.areaId);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return notes.filter((note) => {
      if (areaFilter === "none" && note.areaId) return false;
      if (
        areaFilter !== "all" &&
        areaFilter !== "none" &&
        note.areaId !== areaFilter
      ) {
        return false;
      }
      if (!query) return true;
      return [note.title, note.content, note.area?.name ?? ""].some((value) =>
        (value ?? "").toLowerCase().includes(query),
      );
    });
  }, [notes, areaFilter, search]);

  const columns = useMemo(() => {
    const left: Note[] = [];
    const right: Note[] = [];
    let leftWeight = 0;
    let rightWeight = 0;
    for (const note of filtered) {
      const weight =
        80 +
        notePreview(note.content).length +
        (note.title.length > 18 ? 60 : 0);
      if (leftWeight <= rightWeight) {
        left.push(note);
        leftWeight += weight;
      } else {
        right.push(note);
        rightWeight += weight;
      }
    }
    return { left, right };
  }, [filtered]);

  const filterChips: { id: string; label: string }[] = [
    { id: "all", label: "All" },
    ...areas.map((area) => ({ id: area.id, label: area.name })),
    ...(hasUnassigned ? [{ id: "none", label: "No area" }] : []),
  ];

  return (
    <SafeAreaView className="flex-1 bg-bg">
      <View className="flex-1 p-4">
        <Header
          title="Notes"
          search={{
            enabled: true,
            active: searchOpen,
            fn: () => {
              setSearchOpen((open) => !open);
              if (searchOpen) setSearch("");
            },
          }}
          add={{
            enabled: true,
            fn: () => router.push("/(modals)/add-note" as any),
          }}
        />

        {searchOpen ? (
          <Animated.View entering={revealUp()}>
            <Input
              autoFocus
              placeholder="Search notes"
              className="mt-4"
              icon={Search}
              value={search}
              onChangeText={setSearch}
            />
          </Animated.View>
        ) : null}

        {filterChips.length > 1 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            className="mt-4 flex-grow-0"
          >
            <View className="flex-row gap-2">
              {filterChips.map((item) => (
                <Chip
                  key={item.id}
                  label={item.label}
                  selected={areaFilter === item.id}
                  onPress={() => setAreaFilter(item.id)}
                />
              ))}
            </View>
          </ScrollView>
        ) : null}

        {fetching && !data ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator color={accent} />
          </View>
        ) : error && !data ? (
          <ErrorState
            message="We couldn't load your notes."
            onRetry={() => reexecute({ requestPolicy: "network-only" })}
          />
        ) : filtered.length === 0 ? (
          <View className="flex-1 items-center justify-center pb-20">
            <Text weight="semibold" className="text-h2 text-text-secondary">
              {search.trim() || areaFilter !== "all"
                ? "No notes found"
                : "No notes yet"}
            </Text>
            {!search.trim() && areaFilter === "all" ? (
              <Text className="text-body text-text-secondary mt-1">
                Tap + to write your first note
              </Text>
            ) : null}
          </View>
        ) : (
          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={{ paddingBottom: 48, paddingTop: 16 }}
            showsVerticalScrollIndicator={false}
          >
            <View className="flex-row gap-3 items-start">
              <View className="flex-1">
                {columns.left.map((note, index) => (
                  <Animated.View
                    key={note.id}
                    entering={revealZoom(index * 45)}
                  >
                    <NoteCard note={note} noteColor={noteColor} />
                  </Animated.View>
                ))}
              </View>
              <View className="flex-1">
                {columns.right.map((note, index) => (
                  <Animated.View
                    key={note.id}
                    entering={revealSide(index * 45, "right")}
                  >
                    <NoteCard note={note} noteColor={noteColor} />
                  </Animated.View>
                ))}
              </View>
            </View>
          </ScrollView>
        )}
      </View>
    </SafeAreaView>
  );
}
