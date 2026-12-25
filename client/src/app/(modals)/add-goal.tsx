import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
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
import { Calendar, ChevronRight, Target, TrendingUp } from "lucide-react-native";

import {
  AreaPicker,
  DateTimePicker,
  Group,
  Input,
  ModalHeader,
  Popup,
  ProjectSelector,
  Text,
} from "@/components";
import {
  CreateGoalDocument,
  Goal,
  GoalMeasureType,
  GoalMutationData,
  GoalMutationVars,
  GoalQuery,
  UpdateGoalDocument,
} from "@/api/goal";
import { useTheme } from "@/context/ThemeContext";
import { getColor } from "@/data/colors";
import {
  MEASURE_OPTIONS,
  dateToGoalDate,
  formatWithUnit,
  goalPaceHint,
  parseGoalDate,
} from "@/utils/goals";

type Form = {
  title: string;
  measureType: GoalMeasureType;
  targetValue: number;
  startValue: number;
  unit: string;
  deadline: Date | null;
  areaId: string | null;
  projectId: string | null;
};

function createDefaultForm(): Form {
  return {
    title: "",
    measureType: "number",
    targetValue: 10,
    startValue: 0,
    unit: "",
    deadline: null,
    areaId: null,
    projectId: null,
  };
}

function formFromGoal(goal: Goal): Form {
  return {
    title: goal.title,
    measureType: goal.measureType,
    targetValue: goal.targetValue,
    startValue: goal.startValue,
    unit: goal.measureType === "number" ? (goal.unit ?? "") : "",
    deadline: parseGoalDate(goal.deadline),
    areaId: goal.projectId ? null : goal.areaId,
    projectId: goal.projectId,
  };
}

function GoalValueRow({
  icon: Icon,
  label,
  value,
  unit,
  showUnit = false,
  onSave,
}: {
  icon: typeof Target;
  label: string;
  value: number;
  unit: string;
  showUnit?: boolean;
  onSave: (value: number, unit: string) => void;
}) {
  const { isDark } = useTheme();
  const secondary = getColor("textSecondary", isDark);
  const [open, setOpen] = useState(false);
  const [valueText, setValueText] = useState("");
  const [unitText, setUnitText] = useState("");
  const [error, setError] = useState<string | null>(null);

  const openEditor = () => {
    setValueText(String(value));
    setUnitText(unit === "%" || unit === "tasks" ? "" : unit);
    setError(null);
    setOpen(true);
  };

  const handleDone = () => {
    const normalized = valueText.replace(",", ".").trim();
    const parsed = Number(normalized);
    if (!normalized || !Number.isFinite(parsed) || parsed < 0) {
      setError("Enter a valid number.");
      return;
    }
    if (label === "Target" && parsed <= 0) {
      setError("Target must be greater than 0.");
      return;
    }
    onSave(parsed, unitText.trim());
    setOpen(false);
  };

  return (
    <>
      <Pressable
        onPress={openEditor}
        className="flex-row items-center justify-between active:opacity-60"
      >
        <View className="flex-row items-center gap-3">
          <Icon size={20} color={secondary} />
          <Text className="text-body text-text-primary">{label}</Text>
        </View>
        <View className="flex-row items-center gap-2">
          <Text className="text-body text-text-secondary">
            {formatWithUnit(value, unit)}
          </Text>
          <ChevronRight size={20} color={secondary} />
        </View>
      </Pressable>

      <Popup
        visible={open}
        onClose={() => setOpen(false)}
        title={label}
        actionLabel="Done"
        onAction={handleDone}
      >
        <View className="gap-3">
          <Input
            placeholder="Value"
            keyboardType="decimal-pad"
            value={valueText}
            onChangeText={(next) => {
              setValueText(next);
              setError(null);
            }}
            textClassName="text-body"
          />
          {showUnit ? (
            <Input
              placeholder="Unit (optional, e.g. books)"
              value={unitText}
              onChangeText={setUnitText}
              textClassName="text-body"
            />
          ) : null}
          {error ? (
            <Text className="text-danger text-caption">{error}</Text>
          ) : null}
        </View>
      </Popup>
    </>
  );
}

export default function AddGoal() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const isEditing = Boolean(id);
  const { isDark } = useTheme();
  const accent = getColor("accent", isDark);
  const border = getColor("border", isDark);

  const [data, setData] = useState<Form>(() => createDefaultForm());
  const [loadedExisting, setLoadedExisting] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const initialized = useRef(false);

  const [
    { data: goalData, fetching: loadingGoal, error: loadError },
    reexecuteGoal,
  ] = useQuery<{ goal: Goal | null }>({
    query: GoalQuery,
    variables: { id },
    pause: !id,
    requestPolicy: "network-only",
  });

  const [{ fetching: creating, error: createError }, createGoal] =
    useMutation<GoalMutationData, GoalMutationVars>(CreateGoalDocument);
  const [{ fetching: updating, error: updateError }, updateGoal] =
    useMutation<GoalMutationData, GoalMutationVars & { id: string }>(
      UpdateGoalDocument,
    );

  const existing = goalData?.goal ?? null;

  useEffect(() => {
    if (!isEditing || !existing || initialized.current) return;
    initialized.current = true;
    setData(formFromGoal(existing));
    setLoadedExisting(true);
  }, [isEditing, existing]);

  const displayUnit =
    data.measureType === "percent"
      ? "%"
      : data.measureType === "tasks_done"
        ? "tasks"
        : data.unit.trim();

  const canSave =
    Boolean(data.title.trim()) &&
    data.targetValue > 0 &&
    !creating &&
    !updating;

  const changeMeasure = (next: GoalMeasureType) => {
    setData((prev) => {
      if (prev.measureType === next) return prev;
      if (next === "percent") {
        return {
          ...prev,
          measureType: next,
          targetValue: 100,
          startValue: 0,
          unit: "%",
        };
      }
      if (next === "tasks_done") {
        return {
          ...prev,
          measureType: next,
          targetValue: prev.measureType === "percent" ? 10 : prev.targetValue,
          unit: "tasks",
        };
      }
      return {
        ...prev,
        measureType: next,
        targetValue: prev.measureType === "percent" ? 10 : prev.targetValue,
        unit: "",
      };
    });
  };

  const handleSave = async () => {
    if (!canSave) return;
    const title = data.title.trim();
    if (!title) {
      setLocalError("Give your goal a name.");
      return;
    }
    if (data.startValue > data.targetValue) {
      setLocalError("Starting value cannot be greater than the target.");
      return;
    }
    setLocalError(null);

    const unit =
      data.measureType === "percent"
        ? "%"
        : data.measureType === "tasks_done"
          ? "tasks"
          : data.unit.trim() || null;

    const variables: GoalMutationVars = {
      title,
      measureType: data.measureType,
      targetValue: data.targetValue,
      startValue: data.startValue,
      unit,
      deadline: data.deadline ? dateToGoalDate(data.deadline) : null,
      areaId: data.projectId ? null : data.areaId,
      projectId: data.projectId,
    };

    if (isEditing && id) {
      const result = await updateGoal({ ...variables, id });
      if (result.error || !result.data?.updateGoal) {
        setLocalError(result.error?.message ?? "Could not update goal.");
        return;
      }
    } else {
      const result = await createGoal(variables);
      if (result.error || !result.data?.createGoal) {
        setLocalError(result.error?.message ?? "Could not create goal.");
        return;
      }
    }

    router.back();
  };

  const mutationError = createError ?? updateError;
  const paceHint = goalPaceHint(
    data.startValue,
    data.targetValue,
    data.deadline,
    displayUnit,
  );

  if (isEditing && !loadedExisting) {
    if (loadingGoal || existing) {
      return (
        <SafeAreaView className="flex-1 bg-bg items-center justify-center">
          <ActivityIndicator color={accent} />
        </SafeAreaView>
      );
    }

    return (
      <SafeAreaView className="flex-1 bg-bg">
        <ModalHeader title="Edit goal" onCancel={() => router.back()} />
        <View className="flex-1 items-center justify-center px-4">
          <Text weight="semibold" className="text-h2 text-text-primary">
            Goal not found
          </Text>
          {loadError ? (
            <>
              <Text className="text-danger text-caption mt-2">
                {loadError.message}
              </Text>
              <Pressable
                onPress={() =>
                  reexecuteGoal({ requestPolicy: "network-only" })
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

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible>
      <SafeAreaView className="flex-1 bg-bg">
        <ModalHeader
          title={isEditing ? "Edit goal" : "New goal"}
          onSave={handleSave}
          onCancel={() => router.back()}
          isSaving={creating || updating}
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
              placeholder="Goal title"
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
              Measure by
            </Text>
            <View
              className="flex-row rounded-card p-1"
              style={{ borderWidth: 1, borderColor: border }}
            >
              {MEASURE_OPTIONS.map((option) => {
                const selected = data.measureType === option.id;
                return (
                  <Pressable
                    key={option.id}
                    onPress={() => changeMeasure(option.id)}
                    className="flex-1 h-11 rounded-card items-center justify-center active:opacity-80"
                    style={{
                      backgroundColor: selected ? accent : "transparent",
                    }}
                  >
                    <Text
                      weight="semibold"
                      className={
                        selected
                          ? "text-on-accent text-caption"
                          : "text-text-secondary text-caption"
                      }
                    >
                      {option.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </Animated.View>

          <Animated.View
            entering={FadeInDown.delay(100).duration(300)}
            className="mt-5"
          >
            <Group>
              <GoalValueRow
                icon={Target}
                label="Target"
                value={data.targetValue}
                unit={displayUnit}
                showUnit={data.measureType === "number"}
                onSave={(value, unit) =>
                  setData((prev) => ({
                    ...prev,
                    targetValue: value,
                    ...(prev.measureType === "number" ? { unit } : {}),
                  }))
                }
              />
              <GoalValueRow
                icon={TrendingUp}
                label="Starting at"
                value={data.startValue}
                unit={displayUnit}
                onSave={(value) =>
                  setData((prev) => ({ ...prev, startValue: value }))
                }
              />
              <DateTimePicker
                label="Deadline"
                icon={Calendar}
                date={data.deadline}
                dateOnly
                noDateLabel="No deadline"
                onDateChange={(next) =>
                  setData((prev) => ({ ...prev, deadline: next }))
                }
              />
            </Group>
          </Animated.View>

          <Animated.View
            entering={FadeInDown.delay(150).duration(300)}
            className="mt-4"
          >
            <Group>
              {!data.projectId ? (
                <AreaPicker
                  defaultValue={data.areaId}
                  autoSelectFirst={!isEditing}
                  allowNone
                  onSelect={(areaId) =>
                    setData((prev) => ({ ...prev, areaId }))
                  }
                />
              ) : null}
              <ProjectSelector
                defaultValue={data.projectId}
                autoSelectFirst={false}
                label="Linked project"
                noneLabel="None"
                onSelect={(projectId) =>
                  setData((prev) => ({
                    ...prev,
                    projectId,
                    ...(projectId ? { areaId: null } : {}),
                  }))
                }
              />
            </Group>
          </Animated.View>

          <Animated.View entering={FadeInDown.delay(190).duration(300)}>
            <Text className="text-caption text-text-secondary mt-4">
              {paceHint}
            </Text>
          </Animated.View>
        </ScrollView>
      </SafeAreaView>
    </TouchableWithoutFeedback>
  );
}
