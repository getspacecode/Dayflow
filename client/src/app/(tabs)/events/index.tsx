import { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  useColorScheme,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Animated from "react-native-reanimated";
import { revealUp, revealZoom } from "@/utils/animations";
import { router } from "expo-router";
import { useQuery } from "urql";
import { Search } from "lucide-react-native";

import Header from "@/components/ui/Header";
import Text from "@/components/ui/Text";
import ErrorState from "@/components/ui/ErrorState";
import Input from "@/components/ui/Input";
import AddButton from "@/components/layout/AddButton";
import { Event, EventsQuery } from "@/api/event";
import { useFocusRefresh } from "@/hooks/useFocusRefresh";
import { getColor } from "@/data/colors";
import { formatEventDayLabel, formatEventTime } from "@/utils/events";

type EventGroup = {
  date: string;
  dayNumber: number;
  dayLabel: string;
  events: Event[];
};

function groupEvents(events: Event[] | undefined, query: string): EventGroup[] {
  if (!events?.length) return [];
  const search = query.trim().toLowerCase();

  const filtered = events
    .filter((event) => {
      if (!search) return true;
      const haystack = [
        event.title,
        event.location ?? "",
        event.note ?? "",
        event.project?.title ?? "",
        event.area?.name ?? "",
      ];
      return haystack.some((value) => value.toLowerCase().includes(search));
    })
    .slice()
    .sort((a, b) => {
      const dateCompare = a.date.localeCompare(b.date);
      if (dateCompare !== 0) return dateCompare;
      return (a.startTime ?? "").localeCompare(b.startTime ?? "");
    });

  const groups = new Map<string, EventGroup>();
  for (const event of filtered) {
    const existing = groups.get(event.date);
    if (existing) {
      existing.events.push(event);
      continue;
    }
    const date = new Date(`${event.date}T00:00:00`);
    groups.set(event.date, {
      date: event.date,
      dayNumber: Number.isNaN(date.getTime()) ? 0 : date.getDate(),
      dayLabel: formatEventDayLabel(event.date),
      events: [event],
    });
  }

  return [...groups.values()];
}

export default function Events() {
  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [{ data, error, fetching }, reexecute] = useQuery<{ events: Event[] }>({
    query: EventsQuery,
    requestPolicy: "network-only",
  });
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";

  useFocusRefresh(reexecute);

  const groups = useMemo(
    () => groupEvents(data?.events, search),
    [data?.events, search],
  );
  const isLoading = fetching && !data;
  const todayDate = new Date();
  const todayString = `${todayDate.getFullYear()}-${String(
    todayDate.getMonth() + 1,
  ).padStart(2, "0")}-${String(todayDate.getDate()).padStart(2, "0")}`;

  return (
    <SafeAreaView className="flex-1 bg-bg">
      <View className="flex-1 p-4">
        <AddButton />

        <Header
          title="Events"
          back={false}
          search={{
            enabled: true,
            active: searchOpen,
            fn: () => {
              setSearchOpen((open) => !open);
              if (searchOpen) setSearch("");
            },
          }}
        />

        {searchOpen ? (
          <Animated.View entering={revealUp()}>
            <Input
              autoFocus
              placeholder="Search events"
              className="mt-4"
              icon={Search}
              value={search}
              onChangeText={setSearch}
            />
          </Animated.View>
        ) : null}

        {isLoading ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator color={getColor("accent", isDark)} />
          </View>
        ) : error && !data ? (
          <ErrorState
            message="We couldn't load your events."
            onRetry={() => reexecute({ requestPolicy: "network-only" })}
          />
        ) : (
          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={{ paddingBottom: 96 }}
            showsVerticalScrollIndicator={false}
            className="mt-5"
          >
            {groups.length === 0 ? (
              <View className="flex-1 items-center justify-center py-24">
                <Text weight="semibold" className="text-h2 text-text-secondary">
                  {search.trim() ? "No events found" : "No events yet"}
                </Text>
                {!search.trim() ? (
                  <Text className="text-body text-text-secondary mt-1">
                    Tap + to create your first event
                  </Text>
                ) : null}
              </View>
            ) : (
              groups.map((group) => (
                <Animated.View
                  key={group.date}
                  entering={revealZoom()}
                  className="flex-row mb-6"
                >
                  <View className="w-16 items-center pt-1">
                    <Text
                      weight="bold"
                      className={`text-h1 ${
                        group.date === todayString
                          ? "text-accent"
                          : group.date < todayString
                            ? "text-danger"
                            : "text-text-primary"
                      }`}
                    >
                      {group.dayNumber}
                    </Text>
                    <Text
                      className={`text-caption text-text-secondary ${group.date < todayString && "text-danger"}`}
                    >
                      {group.dayLabel}
                    </Text>
                  </View>

                  <View className="flex-1 gap-3">
                    {group.events.map((event) => (
                      <Pressable
                        key={event.id}
                        onPress={() =>
                          router.push(`/(tabs)/events/${event.id}` as any)
                        }
                        className="bg-surface border border-border ml-3 rounded-card p-4 flex-row active:opacity-70"
                      >
                        <View className="w-1 rounded-pill bg-event self-stretch mr-3" />
                        <View className="flex-1">
                          <Text
                            weight="medium"
                            className="text-body text-text-primary"
                            numberOfLines={1}
                          >
                            {event.title}
                          </Text>
                          <View className="flex-row items-center justify-between mt-1 gap-3">
                            <Text
                              weight="semibold"
                              className="text-caption text-text-primary"
                            >
                              {formatEventTime(event)}
                            </Text>
                            {event.location ? (
                              <Text
                                className="text-caption text-text-secondary flex-1 text-right"
                                numberOfLines={1}
                              >
                                {event.location}
                              </Text>
                            ) : null}
                          </View>
                        </View>
                      </Pressable>
                    ))}
                  </View>
                </Animated.View>
              ))
            )}
          </ScrollView>
        )}
      </View>
    </SafeAreaView>
  );
}
