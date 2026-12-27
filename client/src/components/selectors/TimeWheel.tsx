import {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
} from "react";
import { FlatList, Pressable, View } from "react-native";
import type { ListRenderItemInfo } from "react-native";
import Text from "@/components/ui/Text";

const ITEM_HEIGHT = 56;
const VISIBLE_ROWS = 5;
const WHEEL_HEIGHT = ITEM_HEIGHT * VISIBLE_ROWS;
const PADDING = ITEM_HEIGHT * ((VISIBLE_ROWS - 1) / 2);

const WHEEL_COPIES = 7;
const CENTER_COPY = Math.floor(WHEEL_COPIES / 2);

const HOURS = Array.from({ length: 24 }, (_, i) => i);
const MINUTES = Array.from({ length: 12 }, (_, i) => i * 5);

const formatHour = (value: number) => value.toString().padStart(2, "0");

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
  const count = values.length;
  const centerRow = CENTER_COPY * count;
  const initialIndex = Math.max(0, values.indexOf(value));
  const initialRow = centerRow + initialIndex;
  const repeated = useMemo(
    () => Array.from({ length: WHEEL_COPIES }, () => values).flat(),
    [values],
  );

  const listRef = useRef<FlatList<number>>(null);
  const initialized = useRef(false);
  const currentRowRef = useRef(initialRow);
  const lastOffsetRef = useRef(initialRow * ITEM_HEIGHT);
  const momentumRef = useRef(false);
  const settleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearSettleTimer = useCallback(() => {
    if (settleTimerRef.current) {
      clearTimeout(settleTimerRef.current);
      settleTimerRef.current = null;
    }
  }, []);

  const scrollToRow = useCallback(
    (row: number, animated: boolean) => {
      const target = Math.max(0, Math.min(repeated.length - 1, row));
      currentRowRef.current = target;
      lastOffsetRef.current = target * ITEM_HEIGHT;
      listRef.current?.scrollToOffset({
        offset: target * ITEM_HEIGHT,
        animated,
      });
    },
    [repeated.length],
  );

  const scrollToValue = useCallback(
    (nextValue: number, animated: boolean) => {
      const index = values.indexOf(nextValue);
      scrollToRow(centerRow + (index >= 0 ? index : 0), animated);
    },
    [centerRow, scrollToRow, values],
  );

  const emitValueForRow = useCallback(
    (row: number) => {
      const index = ((row % count) + count) % count;
      const nextValue = values[index];
      if (nextValue !== value) onChange(nextValue);
    },
    [count, onChange, value, values],
  );

  const settle = useCallback(
    (offset: number) => {
      clearSettleTimer();
      momentumRef.current = false;
      const clampedRow = Math.max(
        0,
        Math.min(repeated.length - 1, Math.round(offset / ITEM_HEIGHT)),
      );
      const index = ((clampedRow % count) + count) % count;
      const centeredRow = centerRow + index;
      const exactOffset = clampedRow * ITEM_HEIGHT;

      if (clampedRow !== centeredRow) {
        scrollToRow(centeredRow, false);
      } else if (Math.abs(offset - exactOffset) > 0.5) {
        scrollToRow(centeredRow, true);
      } else {
        currentRowRef.current = centeredRow;
        lastOffsetRef.current = exactOffset;
      }

      emitValueForRow(centeredRow);
      onInteractionChange?.(false);
    },
    [
      centerRow,
      clearSettleTimer,
      count,
      emitValueForRow,
      onInteractionChange,
      repeated.length,
      scrollToRow,
    ],
  );

  const scheduleFallbackSettle = useCallback(() => {
    clearSettleTimer();
    settleTimerRef.current = setTimeout(() => {
      settleTimerRef.current = null;
      if (momentumRef.current) return;
      const row = Math.max(
        0,
        Math.min(repeated.length - 1, Math.round(lastOffsetRef.current / ITEM_HEIGHT)),
      );
      currentRowRef.current = row;
      emitValueForRow(row);
      onInteractionChange?.(false);
    }, 160);
  }, [
    clearSettleTimer,
    emitValueForRow,
    onInteractionChange,
    repeated.length,
  ]);

  const syncInitial = useCallback(() => {
    if (initialized.current) return;
    initialized.current = true;
    scrollToRow(currentRowRef.current, false);
  }, [scrollToRow]);

  useEffect(() => {
    const currentIndex = ((currentRowRef.current % count) + count) % count;
    if (values[currentIndex] !== value) {
      clearSettleTimer();
      scrollToValue(value, true);
    }
  }, [clearSettleTimer, count, scrollToValue, value, values]);

  useEffect(
    () => () => {
      clearSettleTimer();
    },
    [clearSettleTimer],
  );

  const renderItem = useCallback(
    ({ item }: ListRenderItemInfo<number>) => {
      const active = item === value;
      return (
        <Pressable
          style={{ height: ITEM_HEIGHT }}
          onPress={() => {
            clearSettleTimer();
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
    },
    [clearSettleTimer, format, onChange, scrollToValue, value],
  );

  return (
    <FlatList
      ref={listRef}
      className="flex-1"
      data={repeated}
      extraData={value}
      keyExtractor={(_, index) => String(index)}
      renderItem={renderItem}
      getItemLayout={(_, index) => ({
        length: ITEM_HEIGHT,
        offset: index * ITEM_HEIGHT,
        index,
      })}
      initialScrollIndex={initialRow}
      initialNumToRender={VISIBLE_ROWS + 4}
      maxToRenderPerBatch={VISIBLE_ROWS + 5}
      windowSize={5}
      updateCellsBatchingPeriod={16}
      removeClippedSubviews={false}
      nestedScrollEnabled
      style={{ height: WHEEL_HEIGHT }}
      contentContainerStyle={{ paddingVertical: PADDING }}
      showsVerticalScrollIndicator={false}
      snapToInterval={ITEM_HEIGHT}
      decelerationRate="fast"
      bounces={false}
      overScrollMode="never"
      onLayout={syncInitial}
      onScrollBeginDrag={() => {
        clearSettleTimer();
        momentumRef.current = false;
        onInteractionChange?.(true);
      }}
      onScrollEndDrag={({ nativeEvent }) => {
        lastOffsetRef.current = nativeEvent.contentOffset.y;
        scheduleFallbackSettle();
      }}
      onMomentumScrollBegin={() => {
        clearSettleTimer();
        momentumRef.current = true;
        onInteractionChange?.(true);
      }}
      onMomentumScrollEnd={({ nativeEvent }) => {
        settle(nativeEvent.contentOffset.y);
      }}
    />
  );
}

const MemoWheel = memo(Wheel);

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
        <MemoWheel
          values={HOURS}
          value={hour}
          format={formatHour}
          onChange={(next) => onChange(next, selectedMinute)}
          onInteractionChange={onInteractionChange}
        />
        <View className="w-10 items-center justify-center">
          <Text weight="semibold" className="text-display text-text-primary">
            :
          </Text>
        </View>
        <MemoWheel
          values={MINUTES}
          value={selectedMinute}
          format={formatHour}
          onChange={(next) => onChange(hour, next)}
          onInteractionChange={onInteractionChange}
        />
      </View>
    </View>
  );
}
