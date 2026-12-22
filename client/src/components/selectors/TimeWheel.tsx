import { useEffect, useMemo, useRef, type ElementRef } from "react";
import { Pressable, ScrollView, View } from "react-native";
import Text from "@/components/ui/Text";

const ITEM_HEIGHT = 56;
const VISIBLE_ROWS = 5;
const WHEEL_HEIGHT = ITEM_HEIGHT * VISIBLE_ROWS;
const PADDING = ITEM_HEIGHT * ((VISIBLE_ROWS - 1) / 2);

const WHEEL_COPIES = 7;
const CENTER_COPY = Math.floor(WHEEL_COPIES / 2);

const HOURS = Array.from({ length: 24 }, (_, i) => i);
const MINUTES = Array.from({ length: 12 }, (_, i) => i * 5);

function Wheel({
  values,
  value,
  onChange,
  format,
  onInteractionChange,
}: {
  values: number[];
  value: number;
  onChange: (value: number) => void;
  format: (value: number) => string;
  onInteractionChange?: (active: boolean) => void;
}) {
  const ref = useRef<ElementRef<typeof ScrollView>>(null);
  const initialized = useRef(false);
  const rowRef = useRef(0);
  const programmaticRowRef = useRef<number | null>(null);
  const recenterTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const count = values.length;
  const repeated = useMemo(
    () =>
      Array.from({ length: WHEEL_COPIES }, () => values).flat(),
    [values],
  );
  const centerRow = CENTER_COPY * count;

  const rowForValue = (nextValue: number) => {
    return centerRow + Math.max(0, values.indexOf(nextValue));
  };

  const clearProgrammaticGuard = () => {
    programmaticRowRef.current = null;
  };

  const clearRecenterTimer = () => {
    if (recenterTimerRef.current) {
      clearTimeout(recenterTimerRef.current);
      recenterTimerRef.current = null;
    }
  };

  const scrollToRow = (row: number, animated: boolean) => {
    rowRef.current = row;
    ref.current?.scrollTo({ y: row * ITEM_HEIGHT, animated });
  };

  const scrollToValue = (nextValue: number, animated: boolean) => {
    const targetRow = rowForValue(nextValue);
    clearProgrammaticGuard();
    programmaticRowRef.current = targetRow;
    scrollToRow(targetRow, animated);
  };

  const recenter = () => {
    if (programmaticRowRef.current !== null) return;
    const row = rowRef.current;
    const normalized = ((row % count) + count) % count;
    const targetRow = centerRow + normalized;
    if (row !== targetRow) {
      scrollToRow(targetRow, false);
    }
  };

  const scheduleRecenter = () => {
    clearRecenterTimer();
    recenterTimerRef.current = setTimeout(() => {
      recenterTimerRef.current = null;
      recenter();
    }, 150);
  };

  const syncInitial = () => {
    if (initialized.current) return;
    scrollToValue(value, false);
    requestAnimationFrame(() => {
      initialized.current = true;
    });
  };

  useEffect(() => {
    const frame = requestAnimationFrame(syncInitial);
    return () => {
      cancelAnimationFrame(frame);
      clearProgrammaticGuard();
      clearRecenterTimer();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!initialized.current) return;
    const currentIndex = ((rowRef.current % count) + count) % count;
    if (values[currentIndex] !== value) {
      scrollToValue(value, true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  return (
    <ScrollView
      ref={ref}
      className="flex-1"
      nestedScrollEnabled
      style={{ height: WHEEL_HEIGHT }}
      contentContainerStyle={{ paddingVertical: PADDING }}
      showsVerticalScrollIndicator={false}
      snapToInterval={ITEM_HEIGHT}
      snapToAlignment="start"
      decelerationRate="fast"
      bounces={false}
      overScrollMode="never"
      scrollEventThrottle={16}
      onLayout={syncInitial}
      onTouchStart={() => {
        clearRecenterTimer();
        onInteractionChange?.(true);
      }}
      onTouchEnd={() => onInteractionChange?.(false)}
      onTouchCancel={() => onInteractionChange?.(false)}
      onScrollBeginDrag={() => {
        clearRecenterTimer();
        clearProgrammaticGuard();
        onInteractionChange?.(true);
      }}
      onScrollEndDrag={() => {
        onInteractionChange?.(false);
        scheduleRecenter();
      }}
      onMomentumScrollBegin={clearRecenterTimer}
      onMomentumScrollEnd={() => {
        onInteractionChange?.(false);
        recenter();
      }}
      onScroll={(event) => {
        if (!initialized.current) return;
        const nextRow = Math.round(
          event.nativeEvent.contentOffset.y / ITEM_HEIGHT,
        );
        rowRef.current = nextRow;
        if (programmaticRowRef.current !== null) {
          if (nextRow === programmaticRowRef.current) {
            clearProgrammaticGuard();
          }
          return;
        }
        const nextIndex = ((nextRow % count) + count) % count;
        const nextValue = values[nextIndex];
        if (nextValue !== value) onChange(nextValue);
      }}
    >
      {repeated.map((item, rowIndex) => {
        const active = item === value;
        return (
          <Pressable
            key={rowIndex}
            style={{ height: ITEM_HEIGHT }}
            onPress={() => {
              clearRecenterTimer();
              scrollToValue(item, true);
              onChange(item);
            }}
            className="items-center justify-center"
          >
            <Text
              weight={active ? "semibold" : "regular"}
              className={
                active
                  ? "text-display text-text-primary"
                  : "text-h1 text-text-secondary"
              }
            >
              {format(item)}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

function nearestMinute(minute: number) {
  return Math.min(55, Math.max(0, Math.round(minute / 5) * 5));
}

export default function TimeWheel({
  hour,
  minute,
  onChange,
  onInteractionChange,
}: {
  hour: number;
  minute: number;
  onChange: (hour: number, minute: number) => void;
  onInteractionChange?: (active: boolean) => void;
}) {
  const selectedMinute = nearestMinute(minute);

  return (
    <View
      className="bg-surface border border-border rounded-card overflow-hidden relative"
      style={{ height: WHEEL_HEIGHT }}
    >
      <View
        pointerEvents="none"
        className="absolute left-3 right-3 bg-accent/10 rounded-card"
        style={{ top: ITEM_HEIGHT * 2, height: ITEM_HEIGHT }}
      />
      <View className="flex-row h-full">
        <Wheel
          values={HOURS}
          value={hour}
          format={(value) => value.toString().padStart(2, "0")}
          onChange={(next) => onChange(next, selectedMinute)}
          onInteractionChange={onInteractionChange}
        />
        <View className="w-10 items-center justify-center">
          <Text weight="semibold" className="text-display text-text-primary">
            :
          </Text>
        </View>
        <Wheel
          values={MINUTES}
          value={selectedMinute}
          format={(value) => value.toString().padStart(2, "0")}
          onChange={(next) => onChange(hour, next)}
          onInteractionChange={onInteractionChange}
        />
      </View>
    </View>
  );
}
