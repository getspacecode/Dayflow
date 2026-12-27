import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  useColorScheme,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Animated, { FadeInDown } from "react-native-reanimated";
import { router, useLocalSearchParams } from "expo-router";
import { useMutation, useQuery } from "urql";
import {
  Bell,
  ChevronRight,
  Folder,
  Layers,
  MapPin,
  Repeat,
  Trash2,
} from "lucide-react-native";
import type { LucideIcon } from "lucide-react-native";

import { closePopups, ErrorState, Group, Header, Text, toast } from "@/components";
import VcsItemMenuItem from "@/components/vcs/VcsItemMenuItem";
import { DeleteEventDocument, Event, EventQuery } from "@/api/event";
import { useFocusRefresh } from "@/hooks/useFocusRefresh";
import { getColor, PROJECT_PALETTE, withOpacity } from "@/data/colors";
import {
  formatEventLongDate,
  formatEventTime,
  formatReminderValue,
  formatRepeatValue,
  getInitials,
} from "@/utils/events";

function parseTimeToMinutes(time: string): number {
  const [hours, minutes] = time.split(":").map(Number);
  if (Number.isNaN(hours) || Number.isNaN(minutes)) return 0;
  return hours * 60 + minutes;
}

function EventTimeline({ event }: { event: Event }) {
  const startMinutes = event.allDay ? 0 : parseTimeToMinutes(event.startTime);
  const endMinutes = event.allDay ? 24 * 60 : parseTimeToMinutes(event.endTime);
  const left = (startMinutes / (24 * 60)) * 100;
  const width = Math.max(((endMinutes - startMinutes) / (24 * 60)) * 100, 2);

  return (
    <View className="mt-5 bg-surface border border-border rounded-card p-4">
      <View className="h-12 rounded-card bg-bg border border-border overflow-hidden">
        <View className="absolute left-0 right-0 top-1/2 h-px bg-border" />
        <View
          className="absolute top-1 bottom-1 rounded-chip bg-event/30 border border-event"
          style={{ left: `${left}%`, width: `${width}%` }}
        />
      </View>
      <View className="flex-row justify-between mt-2">
        {["00", "06", "12", "18", "24"].map((label) => (
          <Text key={label} className="text-micro text-text-secondary">
            {label}
          </Text>
        ))}
      </View>
    </View>
  );
}

function DetailRow({
  icon: Icon,
  label,
  value,
  onPress,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  onPress?: () => void;
}) {
  const colorScheme = useColorScheme();
  const secondary = getColor("textSecondary", colorScheme === "dark");

  return (
    <Pressable
      onPress={onPress}
      className="flex-row items-center justify-between px-4 py-4 active:opacity-60"
    >
      <View className="flex-row items-center gap-3 flex-1">
        <Icon size={20} color={secondary} />
        <Text className="text-body text-text-primary">{label}</Text>
      </View>
      <View className="flex-row items-center gap-2 max-w-[55%]">
        <Text
          className="text-body text-text-secondary text-right"
          numberOfLines={1}
        >
          {value}
        </Text>
        {onPress ? <ChevronRight size={20} color={secondary} /> : null}
      </View>
    </Pressable>
  );
}

export default function EventDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const danger = getColor("danger", isDark);

  const [{ data, error, fetching }, reexecute] = useQuery<{
    event: Event | null;
  }>({
    query: EventQuery,
    variables: { id },
    requestPolicy: "network-only",
  });
  const [{ fetching: deleting }, deleteEvent] = useMutation<{
    deleteEvent: boolean;
  }>(DeleteEventDocument);

  useFocusRefresh(reexecute);

  const event = data?.event;

  const openEdit = () => {
    if (!event) return;
    router.push({
      pathname: "/(modals)/add-event",
      params: { id: event.id },
    } as any);
  };

  const confirmDelete = () => {
    if (!event) return;
    Alert.alert("Delete event", "This event will be permanently deleted.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          const result = await deleteEvent({ id: event.id });
          if (result.error) {
            toast(result.error.message ?? "Could not delete event");
            return;
          }
          closePopups();
          toast("Event deleted");
          router.back();
        },
      },
    ]);
  };


  return (
    <SafeAreaView className="flex-1 bg-bg">
      <View className="flex-1 p-4">
        <Header
          edit={{ enabled: Boolean(event), fn: openEdit }}
          more={{
            enabled: Boolean(event),
            children: (
              <Group>
                {event ? <VcsItemMenuItem entityId={event.id} type="events" /> : null}
                <Pressable
                  onPress={confirmDelete}
                  disabled={deleting}
                  className="flex-row gap-3 active:opacity-60"
                >
                  <Trash2 size={20} color={danger} />
                  <Text className="text-danger">
                    {deleting ? "Deleting..." : "Delete"}
                  </Text>
                </Pressable>
              </Group>
            ),
          }}
        />

        {fetching && !event ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator color={getColor("accent", isDark)} />
          </View>
        ) : error && !event ? (
          <ErrorState
            message="We couldn't load this event."
            onRetry={() => reexecute({ requestPolicy: "network-only" })}
          />
        ) : !event ? (
          <View className="flex-1 items-center justify-center">
            <Text weight="semibold" className="text-h2 text-text-primary">
              Event not found
            </Text>
          </View>
        ) : (
          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={{ paddingBottom: 48 }}
            showsVerticalScrollIndicator={false}
            className="mt-5"
          >
            <Animated.View entering={FadeInDown.duration(300)}>
              <View className="flex-row items-start gap-2">
                <View className="w-1.5 h-7 rounded-pill bg-event mt-1" />
                <Text
                  weight="bold"
                  className="text-h1 text-text-primary flex-1"
                >
                  {event.title}
                </Text>
              </View>

              <Text
                weight="bold"
                className="text-display text-text-primary mt-4"
              >
                {formatEventTime(event)}
              </Text>
              <Text className="text-body text-text-secondary mt-1">
                {formatEventLongDate(event.date)}
              </Text>
            </Animated.View>

            <Animated.View entering={FadeInDown.delay(60).duration(300)}>
              <EventTimeline event={event} />
            </Animated.View>

            <Animated.View entering={FadeInDown.delay(100).duration(300)}>
              <View className="mt-5 bg-surface border border-border rounded-card overflow-hidden">
                <DetailRow
                  icon={Folder}
                  label="Project"
                  value={event.project?.title ?? "No project"}
                  onPress={openEdit}
                />
                <View className="h-px bg-border ml-4" />
                <DetailRow
                  icon={Layers}
                  label="Area"
                  value={event.area?.name ?? "No area"}
                  onPress={openEdit}
                />
                <View className="h-px bg-border ml-4" />
                <DetailRow
                  icon={MapPin}
                  label="Location"
                  value={event.location?.trim() || "No location"}
                  onPress={openEdit}
                />
                <View className="h-px bg-border ml-4" />
                <DetailRow
                  icon={Bell}
                  label="Reminder"
                  value={formatReminderValue(event.reminder)}
                  onPress={openEdit}
                />
                <View className="h-px bg-border ml-4" />
                <DetailRow
                  icon={Repeat}
                  label="Repeat"
                  value={formatRepeatValue(event.repeat)}
                  onPress={openEdit}
                />
              </View>
            </Animated.View>

            {event.attendees.length > 0 ? (
              <Animated.View entering={FadeInDown.delay(140).duration(300)}>
                <View className="flex-row items-center justify-between mt-6 mb-2">
                  <Text weight="semibold" className="text-h2 text-text-primary">
                    Attendees
                  </Text>
                  <Text className="text-caption text-text-secondary">
                    {event.attendees.length}
                  </Text>
                </View>
                <View className="bg-surface border border-border rounded-card p-4 flex-row flex-wrap gap-4">
                  {event.attendees.map((attendee, index) => {
                    const color =
                      PROJECT_PALETTE[index % PROJECT_PALETTE.length];
                    return (
                      <View
                        key={attendee.id ?? `${attendee.name}-${index}`}
                        className="flex-row items-center gap-2"
                      >
                        <View
                          className="w-9 h-9 rounded-pill items-center justify-center"
                          style={{ backgroundColor: withOpacity(color, 0.2) }}
                        >
                          <Text
                            weight="semibold"
                            className="text-caption"
                            style={{ color }}
                          >
                            {getInitials(attendee.name)}
                          </Text>
                        </View>
                        <Text className="text-body text-text-primary">
                          {attendee.name}
                        </Text>
                      </View>
                    );
                  })}
                </View>
              </Animated.View>
            ) : null}

            {event.note?.trim() ? (
              <Animated.View entering={FadeInDown.delay(180).duration(300)}>
                <Text
                  weight="semibold"
                  className="text-h2 text-text-primary mt-6 mb-2"
                >
                  Notes
                </Text>
                <View className="bg-surface border border-border rounded-card p-4">
                  <Text className="text-body text-text-primary">
                    {event.note}
                  </Text>
                </View>
              </Animated.View>
            ) : null}

            <Pressable
              onPress={openEdit}
              className="mt-6 h-12 rounded-card bg-surface border border-border items-center justify-center active:opacity-70"
            >
              <Text weight="semibold" className="text-body text-accent">
                Edit event
              </Text>
            </Pressable>
          </ScrollView>
        )}
      </View>
    </SafeAreaView>
  );
}
