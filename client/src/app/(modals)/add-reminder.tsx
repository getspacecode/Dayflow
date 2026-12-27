import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Keyboard,
  Pressable,
  ScrollView,
  TouchableWithoutFeedback,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Animated, { FadeInDown } from "react-native-reanimated";
import { router, useLocalSearchParams } from "expo-router";
import { useMutation, useQuery } from "urql";
import { Calendar, Trash2 } from "lucide-react-native";

import {
  Group,
  Input,
  ModalHeader,
  ProjectSelector,
  RepeatSelector,
  Text,
  toast,
} from "@/components";
import DateTimePicker from "@/components/selectors/DateTimePicker";
import TimeWheel from "@/components/selectors/TimeWheel";
import { Chip } from "@/components/ui/Chips";
import {
  CreateReminderDocument,
  DeleteReminderDocument,
  Reminder,
  ReminderMutationData,
  ReminderMutationVars,
  ReminderQuery,
  UpdateReminderDocument,
} from "@/api/reminder";
import { useTheme } from "@/context/ThemeContext";
import { getColor } from "@/data/colors";
import { ensureNotificationPermission } from "@/data/notifications";
import { isSameMinute, remindAtFromParts } from "@/utils/reminders";

type Form = {
  title: string;
  note: string;
  remindAt: Date;
  repeat: string;
  projectId: string | null;
};

function nextHour(): Date {
  const date = new Date();
  date.setHours(date.getHours() + 1, 0, 0, 0);
  return date;
}

function atTime(base: Date, hours: number, minutes: number): Date {
  const date = new Date(base);
  date.setHours(hours, minutes, 0, 0);
  return date;
}

function createDefaultForm(): Form {
  return {
    title: "",
    note: "",
    remindAt: nextHour(),
    repeat: "never",
    projectId: null,
  };
}

function formFromReminder(reminder: Reminder): Form {
  const parsed = new Date(reminder.remindAt);
  return {
    title: reminder.title,
    note: reminder.note ?? "",
    remindAt: Number.isNaN(parsed.getTime()) ? nextHour() : parsed,
    repeat: reminder.repeat ?? "never",
    projectId: reminder.projectId ?? null,
  };
}

export default function AddReminder() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const isEditing = Boolean(id);
  const { isDark } = useTheme();
  const accentColor = getColor("accent", isDark);
  const danger = getColor("danger", isDark);

  const [data, setData] = useState<Form>(() => createDefaultForm());
  const [wheelInteracting, setWheelInteracting] = useState(false);
  const [loadedExisting, setLoadedExisting] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const initialized = useRef(false);

  const [
    { data: reminderData, fetching: loadingReminder, error: loadError },
    reexecuteReminder,
  ] = useQuery<{ reminder: Reminder | null }>({
    query: ReminderQuery,
    variables: { id },
    pause: !id,
    requestPolicy: "network-only",
  });

  const [{ fetching: creating, error: createError }, createReminder] =
    useMutation<ReminderMutationData, ReminderMutationVars>(
      CreateReminderDocument,
    );
  const [{ fetching: updating, error: updateError }, updateReminder] =
    useMutation<ReminderMutationData, ReminderMutationVars>(
      UpdateReminderDocument,
    );
  const [{ fetching: deleting, error: deleteError }, deleteReminder] =
    useMutation<{ deleteReminder: boolean }, { id: string }>(
      DeleteReminderDocument,
    );

  const existing = reminderData?.reminder ?? null;

  useEffect(() => {
    if (!isEditing || !existing || initialized.current) return;
    initialized.current = true;
    setData(formFromReminder(existing));
    setLoadedExisting(true);
  }, [isEditing, existing]);

  const canSave =
    Boolean(data.title.trim()) && !creating && !updating && !deleting;

  const handleSave = async () => {
    if (!canSave || !data.title.trim()) return;
    setLocalError(null);

    const variables: ReminderMutationVars = {
      title: data.title.trim(),
      note: data.note.trim() ? data.note.trim() : null,
      remindAt: data.remindAt.toISOString(),
      repeat: data.repeat,
      projectId: data.projectId,
    };

    if (isEditing && id) {
      const result = await updateReminder({ ...variables, id });
      if (result.error || !result.data?.updateReminder) {
        setLocalError(result.error?.message ?? "Could not update reminder.");
        return;
      }
    } else {
      const result = await createReminder(variables);
      if (result.error || !result.data?.createReminder) {
        setLocalError(result.error?.message ?? "Could not create reminder.");
        return;
      }
    }

    await ensureNotificationPermission();
    router.back();
  };

  const performDelete = async () => {
    if (!id) return;
    const result = await deleteReminder({ id });
    if (result.error) {
      setLocalError(result.error.message);
      return;
    }
    toast("Reminder deleted");
    router.dismissTo("/(tabs)/profile/reminders" as any);
  };

  const confirmDelete = () => {
    Alert.alert("Delete reminder", "This reminder will be permanently deleted.", [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: performDelete },
    ]);
  };

  const mutationError = createError ?? updateError ?? deleteError;

  const now = new Date();
  const quickOptions: { id: string; label: string; date: Date }[] = [
    {
      id: "hour",
      label: "In 1 hour",
      date: new Date(now.getTime() + 60 * 60 * 1000),
    },
    {
      id: "today",
      label: `Today ${String(atTime(now, 16, 0).getHours()).padStart(2, "0")}:00`,
      date: atTime(now, 16, 0),
    },
    {
      id: "tonight",
      label: "Tonight",
      date: atTime(now, 20, 0) <= now
        ? atTime(new Date(now.getTime() + 86400000), 20, 0)
        : atTime(now, 20, 0),
    },
    {
      id: "tomorrow",
      label: "Tomorrow",
      date: atTime(new Date(now.getTime() + 86400000), 9, 0),
    },
  ];

  if (isEditing && !loadedExisting) {
    if (loadingReminder) {
      return (
        <SafeAreaView className="flex-1 bg-bg items-center justify-center">
          <ActivityIndicator color={accentColor} />
        </SafeAreaView>
      );
    }

    if (!existing) {
      return (
        <SafeAreaView className="flex-1 bg-bg">
          <ModalHeader title="Edit reminder" onCancel={() => router.back()} />
          <View className="flex-1 items-center justify-center px-4">
            <Text weight="semibold" className="text-h2 text-text-primary">
              Reminder not found
            </Text>
            {loadError ? (
              <>
                <Text className="text-danger text-caption mt-2">
                  {loadError.message}
                </Text>
                <Pressable
                  onPress={() =>
                    reexecuteReminder({ requestPolicy: "network-only" })
                  }
                  className="mt-3 px-4 py-2 rounded-chip bg-accent"
                >
                  <Text weight="semibold" className="text-caption text-on-accent">
                    Retry
                  </Text>
                </Pressable>
              </>
            ) : null}
          </View>
        </SafeAreaView>
      );
    }
  }

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible>
      <SafeAreaView className="bg-bg flex-1">
        <ModalHeader
          title={isEditing ? "Edit reminder" : "New reminder"}
          onSave={handleSave}
          onCancel={() => router.back()}
          isSaving={creating || updating || deleting}
          disabled={!canSave}
        />

        <ScrollView
          className="flex-1"
          contentContainerStyle={{ padding: 16, paddingBottom: 48 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          scrollEnabled={!wheelInteracting}
        >
          {localError || mutationError ? (
            <Text className="text-danger text-caption mb-3">
              {localError ?? mutationError?.message}
            </Text>
          ) : null}

          <Animated.View entering={FadeInDown.duration(300)}>
            <Input
              placeholder="Title"
              value={data.title}
              onChangeText={(title) =>
                setData((prev) => ({ ...prev, title }))
              }
              textClassName="text-body"
              weight="semibold"
            />
          </Animated.View>

          <Animated.View
            entering={FadeInDown.delay(60).duration(300)}
            className="mt-4"
          >
            <TimeWheel
              hour={data.remindAt.getHours()}
              minute={data.remindAt.getMinutes()}
              onChange={(hours, minutes) =>
                setData((prev) => ({
                  ...prev,
                  remindAt: remindAtFromParts(prev.remindAt, hours, minutes),
                }))
              }
              onInteractionChange={setWheelInteracting}
            />
          </Animated.View>

          <Animated.View
            entering={FadeInDown.delay(100).duration(300)}
            className="mt-4"
          >
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 8 }}
            >
              {quickOptions.map((option) => (
                <Chip
                  key={option.id}
                  label={option.label}
                  selected={isSameMinute(data.remindAt, option.date)}
                  onPress={() =>
                    setData((prev) => ({
                      ...prev,
                      remindAt: new Date(
                        option.date.getFullYear(),
                        option.date.getMonth(),
                        option.date.getDate(),
                        option.date.getHours(),
                        option.date.getMinutes(),
                      ),
                    }))
                  }
                />
              ))}
            </ScrollView>
          </Animated.View>

          <Animated.View
            entering={FadeInDown.delay(140).duration(300)}
            className="mt-4"
          >
            <Group>
              <DateTimePicker
                label="Date"
                icon={Calendar}
                date={data.remindAt}
                dateOnly
                noDateLabel="Today"
                onDateChange={(next) => {
                  if (!next) return;
                  setData((prev) => ({
                    ...prev,
                    remindAt: new Date(
                      next.getFullYear(),
                      next.getMonth(),
                      next.getDate(),
                      prev.remindAt.getHours(),
                      prev.remindAt.getMinutes(),
                    ),
                  }));
                }}
              />
              <RepeatSelector
                defaultValue={data.repeat}
                onSelect={(repeat) =>
                  setData((prev) => ({ ...prev, repeat }))
                }
              />
              <ProjectSelector
                defaultValue={data.projectId}
                autoSelectFirst={false}
                onSelect={(projectId) =>
                  setData((prev) => ({ ...prev, projectId }))
                }
              />
            </Group>
          </Animated.View>

          <Animated.View
            entering={FadeInDown.delay(180).duration(300)}
            className="mt-4"
          >
            <Input
              multiline
              placeholder="Add notes"
              numberOfLines={4}
              textAlignVertical="top"
              value={data.note}
              onChangeText={(note) => setData((prev) => ({ ...prev, note }))}
            />
          </Animated.View>

          {isEditing ? (
            <Animated.View entering={FadeInDown.delay(220).duration(300)}>
              <Pressable
                onPress={confirmDelete}
                disabled={deleting}
                className={`mt-6 h-14 rounded-card bg-danger/10 flex-row items-center justify-center gap-2 active:opacity-70 ${
                  deleting ? "opacity-50" : ""
                }`}
              >
                <Trash2 size={20} color={danger} />
                <Text weight="semibold" className="text-body text-danger">
                  {deleting ? "Deleting..." : "Delete reminder"}
                </Text>
              </Pressable>
            </Animated.View>
          ) : null}
        </ScrollView>
      </SafeAreaView>
    </TouchableWithoutFeedback>
  );
}
