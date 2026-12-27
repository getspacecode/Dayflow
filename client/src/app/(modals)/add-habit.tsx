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
import { Bell, Trash2 } from "lucide-react-native";

import {
  AreaPicker,
  Group,
  Input,
  ModalHeader,
  Text,
  TimePicker,
  toast,
} from "@/components";
import {
  CreateHabitDocument,
  DeleteHabitDocument,
  Habit,
  HabitMutationData,
  HabitMutationVars,
  HabitQuery,
  UpdateHabitDocument,
} from "@/api/habit";
import { useTheme } from "@/context/ThemeContext";
import { getColor } from "@/data/colors";
import { ensureNotificationPermission } from "@/data/notifications";
import {
  WEEKDAYS,
  dateToTimeString,
  defaultHabitIcon,
  timeStringToDate,
} from "@/utils/habits";

type Form = {
  title: string;
  icon: string | null;
  frequency: "daily" | "weekly";
  targetDays: number[];
  reminderTime: string;
  areaId: string | null;
};

function createDefaultForm(): Form {
  return {
    title: "",
    icon: null,
    frequency: "daily",
    targetDays: [0, 1, 2, 3, 4],
    reminderTime: "18:30",
    areaId: null,
  };
}

function formFromHabit(habit: Habit): Form {
  return {
    title: habit.title,
    icon: habit.icon,
    frequency: habit.frequency === "weekly" ? "weekly" : "daily",
    targetDays: Array.isArray(habit.targetDays) ? habit.targetDays : [],
    reminderTime: habit.reminderTime ?? "18:30",
    areaId: habit.areaId ?? null,
  };
}

export default function AddHabit() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const isEditing = Boolean(id);
  const { isDark } = useTheme();
  const accent = getColor("accent", isDark);
  const habitColor = getColor("habit", isDark);
  const danger = getColor("danger", isDark);
  const border = getColor("border", isDark);
  const secondary = getColor("textSecondary", isDark);

  const [data, setData] = useState<Form>(() => createDefaultForm());
  const [loadedExisting, setLoadedExisting] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const initialized = useRef(false);

  const [
    { data: habitData, fetching: loadingHabit, error: loadError },
    reexecuteHabit,
  ] = useQuery<{ habit: Habit | null }>({
    query: HabitQuery,
    variables: { id },
    pause: !id,
    requestPolicy: "network-only",
  });

  const [{ fetching: creating, error: createError }, createHabit] =
    useMutation<HabitMutationData, HabitMutationVars>(CreateHabitDocument);
  const [{ fetching: updating, error: updateError }, updateHabit] =
    useMutation<HabitMutationData, HabitMutationVars>(UpdateHabitDocument);
  const [{ fetching: deleting, error: deleteError }, deleteHabit] =
    useMutation<{ deleteHabit: boolean }, { id: string }>(
      DeleteHabitDocument,
    );

  const existing = habitData?.habit ?? null;

  useEffect(() => {
    if (!isEditing || !existing || initialized.current) return;
    initialized.current = true;
    setData(formFromHabit(existing));
    setLoadedExisting(true);
  }, [isEditing, existing]);

  const toggleDay = (day: number) => {
    setData((prev) => {
      const has = prev.targetDays.includes(day);
      return {
        ...prev,
        targetDays: has
          ? prev.targetDays.filter((d) => d !== day)
          : [...prev.targetDays, day].sort((a, b) => a - b),
      };
    });
  };

  const canSave = Boolean(data.title.trim()) && !creating && !updating && !deleting;

  const handleSave = async () => {
    if (!canSave) return;
    const title = data.title.trim();
    if (!title) {
      setLocalError("Give your habit a name.");
      return;
    }
    setLocalError(null);

    const variables: HabitMutationVars = {
      title,
      icon: data.icon ?? defaultHabitIcon(title),
      frequency: data.frequency,
      targetDays: data.targetDays,
      reminderTime: data.reminderTime || null,
      areaId: data.areaId,
    };

    if (isEditing && id) {
      const result = await updateHabit({ ...variables, id } as any);
      if (result.error || !result.data?.updateHabit) {
        setLocalError(result.error?.message ?? "Could not update habit.");
        return;
      }
    } else {
      const result = await createHabit(variables);
      if (result.error || !result.data?.createHabit) {
        setLocalError(result.error?.message ?? "Could not create habit.");
        return;
      }
    }

    await ensureNotificationPermission();
    router.back();
  };

  const performDelete = async () => {
    if (!id) return;
    const result = await deleteHabit({ id });
    if (result.error) {
      setLocalError(result.error.message);
      return;
    }
    toast("Habit deleted");
    router.dismissTo("/(tabs)/profile/habits" as any);
  };

  const confirmDelete = () => {
    Alert.alert("Delete habit", "This habit and its history will be deleted.", [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: performDelete },
    ]);
  };

  const mutationError = createError ?? updateError ?? deleteError;

  if (isEditing && !loadedExisting) {
    if (loadingHabit) {
      return (
        <SafeAreaView className="flex-1 bg-bg items-center justify-center">
          <ActivityIndicator color={accent} />
        </SafeAreaView>
      );
    }
    if (!existing) {
      return (
        <SafeAreaView className="flex-1 bg-bg">
          <ModalHeader title="Edit habit" onCancel={() => router.back()} />
          <View className="flex-1 items-center justify-center px-4">
            <Text weight="semibold" className="text-h2 text-text-primary">
              Habit not found
            </Text>
            {loadError ? (
              <>
                <Text className="text-danger text-caption mt-2">
                  {loadError.message}
                </Text>
                <Pressable
                  onPress={() =>
                    reexecuteHabit({ requestPolicy: "network-only" })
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

  const reminderDate = timeStringToDate(data.reminderTime);

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible>
      <SafeAreaView className="flex-1 bg-bg">
        <ModalHeader
          title={isEditing ? "Edit habit" : "New habit"}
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
        >
          {localError || mutationError ? (
            <Text className="text-danger text-caption mb-3">
              {localError ?? mutationError?.message}
            </Text>
          ) : null}

          <Animated.View entering={FadeInDown.duration(300)}>
            <Input
              placeholder="Habit name"
              value={data.title}
              onChangeText={(title) =>
                setData((prev) => ({ ...prev, title }))
              }
              textClassName="text-body"
              weight="semibold"
            />
          </Animated.View>

          <Animated.View
            entering={FadeInDown.delay(50).duration(300)}
            className="mt-5"
          >
            <Text className="text-caption text-text-secondary mb-2">
              Frequency
            </Text>
            <View
              className="flex-row rounded-card p-1"
              style={{ borderWidth: 1, borderColor: border }}
            >
              {(["daily", "weekly"] as const).map((freq) => {
                const selected = data.frequency === freq;
                return (
                  <Pressable
                    key={freq}
                    onPress={() =>
                      setData((prev) => ({ ...prev, frequency: freq }))
                    }
                    className="flex-1 h-11 rounded-card items-center justify-center active:opacity-80"
                    style={{
                      backgroundColor: selected ? accent : "transparent",
                    }}
                  >
                    <Text
                      weight="semibold"
                      className={
                        selected
                          ? "text-on-accent text-body"
                          : "text-text-secondary text-body"
                      }
                    >
                      {freq === "daily" ? "Daily" : "Weekly"}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </Animated.View>

          <Animated.View
            entering={FadeInDown.delay(80).duration(300)}
            className="mt-5"
          >
            <Text className="text-caption text-text-secondary mb-2">
              Target days
            </Text>
            <View className="flex-row justify-between">
              {WEEKDAYS.map((day) => {
                const selected = data.targetDays.includes(day.index);
                return (
                  <Pressable
                    key={`${day.index}-${selected ? "on" : "off"}`}
                    accessibilityLabel={day.label}
                    onPress={() => toggleDay(day.index)}
                    className="w-10 h-10 rounded-pill items-center justify-center overflow-hidden active:opacity-70"
                    style={{
                      backgroundColor: selected ? habitColor : "transparent",
                      borderWidth: selected ? 0 : 1,
                      borderColor: border,
                    }}
                  >
                    <Text
                      weight={selected ? "semibold" : "medium"}
                      className={
                        selected
                          ? "text-body"
                          : "text-text-secondary text-body"
                      }
                      style={selected ? { color: "#111827" } : undefined}
                    >
                      {day.short}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </Animated.View>

          <Animated.View
            entering={FadeInDown.delay(120).duration(300)}
            className="mt-5"
          >
            <Group>
              <TimePicker
                label="Reminder"
                icon={Bell}
                date={reminderDate}
                onTimeChange={(hours, minutes) => {
                  const d = new Date(reminderDate);
                  d.setHours(hours, minutes, 0, 0);
                  setData((prev) => ({
                    ...prev,
                    reminderTime: dateToTimeString(d),
                  }));
                }}
              />
              <AreaPicker
                defaultValue={data.areaId}
                autoSelectFirst={false}
                allowNone
                onSelect={(areaId) =>
                  setData((prev) => ({ ...prev, areaId }))
                }
              />
            </Group>
          </Animated.View>

          <Animated.View
            entering={FadeInDown.delay(160).duration(300)}
            className="mt-5"
          >
            <View className="bg-surface border border-border rounded-card p-4">
              <Text weight="semibold" className="text-body text-text-primary">
                Your first week
              </Text>
              <View className="flex-row justify-between mt-4">
                {WEEKDAYS.map((day) => {
                  const active = data.targetDays.includes(day.index);
                  return (
                    <View
                      key={day.index}
                      className="w-8 h-8 rounded-pill items-center justify-center"
                      style={{
                        borderWidth: 2,
                        borderStyle: active ? "solid" : "dashed",
                        borderColor: active ? habitColor : border,
                      }}
                    />
                  );
                })}
              </View>
              <Text
                className="text-caption text-text-secondary mt-4"
                style={{ color: secondary }}
              >
                {data.targetDays.length === 0
                  ? "Pick at least one day to build your routine."
                  : data.targetDays.length === 7
                    ? "Every day — consistency builds the streak."
                    : `${data.targetDays.length} days each week. Keep the chain alive.`}
              </Text>
            </View>
          </Animated.View>

          {isEditing ? (
            <Animated.View entering={FadeInDown.delay(200).duration(300)}>
              <Pressable
                onPress={confirmDelete}
                disabled={deleting}
                className={`mt-6 h-14 rounded-card bg-danger/10 flex-row items-center justify-center gap-2 active:opacity-70 ${
                  deleting ? "opacity-50" : ""
                }`}
              >
                <Trash2 size={20} color={danger} />
                <Text weight="semibold" className="text-body text-danger">
                  {deleting ? "Deleting..." : "Delete habit"}
                </Text>
              </Pressable>
            </Animated.View>
          ) : null}
        </ScrollView>
      </SafeAreaView>
    </TouchableWithoutFeedback>
  );
}
