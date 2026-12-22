import { useState } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  View,
} from "react-native";
import { Minus, Plus } from "lucide-react-native";
import { useMutation } from "urql";

import Input from "@/components/ui/Input";
import Text from "@/components/ui/Text";
import { toast } from "@/components";
import { Goal, UpdateGoalProgressDocument } from "@/api/goal";
import { useTheme } from "@/context/ThemeContext";
import { getColor } from "@/data/colors";
import {
  formatNumber,
  formatWithUnit,
  goalUnit,
  progressFromValues,
} from "@/utils/goals";

function SheetContent({
  goal,
  onClose,
  onSaved,
}: {
  goal: Goal;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { isDark } = useTheme();
  const goalColor = getColor("goal", isDark);
  const accent = getColor("accent", isDark);
  const [draft, setDraft] = useState(goal.currentValue);
  const [note, setNote] = useState(goal.note ?? "");
  const [{ fetching: saving }, updateProgress] = useMutation<
    { updateGoalProgress: Goal },
    { id: string; currentValue: number; note: string | null }
  >(UpdateGoalProgressDocument);

  const unit = goalUnit(goal);
  const { percent, left } = progressFromValues(
    goal.startValue,
    draft,
    goal.targetValue,
  );
  const clamp = (value: number) =>
    Math.min(goal.targetValue, Math.max(0, Math.round(value * 100) / 100));

  const handleSave = async () => {
    if (saving) return;
    const result = await updateProgress({
      id: goal.id,
      currentValue: draft,
      note: note.trim() ? note.trim() : null,
    });
    if (result.error) {
      toast("Could not update progress");
      return;
    }
    toast("Progress updated");
    onSaved();
  };

  return (
    <KeyboardAvoidingView
      className="flex-1"
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <Pressable onPress={onClose} className="flex-1 bg-overlay justify-end">
        <Pressable
          onPress={(event) => event.stopPropagation()}
          className="w-full"
        >
          <View className="bg-surface w-full rounded-t-sheet px-4 pt-3 pb-8">
            <View className="items-center">
              <View className="h-1 w-10 bg-border rounded-pill" />
            </View>

            <View className="flex-row items-center justify-between mt-4">
              <Text weight="bold" className="text-h2 text-text-primary">
                Update progress
              </Text>
              <Pressable
                onPress={handleSave}
                disabled={saving}
                hitSlop={8}
                className={`active:opacity-60 ${saving ? "opacity-50" : ""}`}
              >
                <Text weight="semibold" className="text-body text-accent">
                  Save
                </Text>
              </Pressable>
            </View>
            <Text className="text-caption text-text-secondary mt-1">
              {goal.title}
            </Text>

            <View className="flex-row items-center justify-between mt-6 px-2">
              <Pressable
                onPress={() => setDraft((value) => clamp(value - 1))}
                className="w-16 h-16 rounded-pill border border-border bg-surface items-center justify-center active:opacity-60"
              >
                <Minus size={24} color={accent} />
              </Pressable>

              <View className="items-center">
                <Text weight="bold" className="text-display text-text-primary">
                  {formatNumber(draft)}
                </Text>
                <Text className="text-caption text-text-secondary mt-1">
                  of {formatWithUnit(goal.targetValue, unit)}
                </Text>
              </View>

              <Pressable
                onPress={() => setDraft((value) => clamp(value + 1))}
                className="w-16 h-16 rounded-pill border border-border bg-surface items-center justify-center active:opacity-60"
              >
                <Plus size={24} color={accent} />
              </Pressable>
            </View>

            <View className="h-2 rounded-pill bg-border overflow-hidden mt-5">
              <View
                className="h-full rounded-pill"
                style={{
                  width: `${percent}%`,
                  backgroundColor: goalColor,
                }}
              />
            </View>
            <View className="flex-row items-center justify-between mt-2">
              <Text weight="semibold" className="text-body text-text-primary">
                {percent}%
              </Text>
              <Text className="text-caption text-text-secondary">
                {formatNumber(left)} left
              </Text>
            </View>

            <View className="mt-4">
              <Input
                placeholder="Add a note (optional)"
                value={note}
                onChangeText={setNote}
                textClassName="text-body"
              />
            </View>

            <Pressable
              onPress={handleSave}
              disabled={saving}
              className="mt-8 h-14 rounded-card bg-accent items-center justify-center active:opacity-80"
              style={{ opacity: saving ? 0.5 : 1 }}
            >
              <Text weight="semibold" className="text-body text-on-accent">
                {saving ? "Saving..." : "Save progress"}
              </Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </KeyboardAvoidingView>
  );
}

export default function GoalProgressSheet({
  visible,
  goal,
  onClose,
  onSaved,
}: {
  visible: boolean;
  goal: Goal | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  if (!goal) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      {visible ? (
        <SheetContent goal={goal} onClose={onClose} onSaved={onSaved} />
      ) : null}
    </Modal>
  );
}
