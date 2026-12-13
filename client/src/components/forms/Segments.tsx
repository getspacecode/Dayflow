import { ReactNode, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import Text from "@/components/common/Text";

type Segment = {
  title: string;
  children: ReactNode;
};

type Props = {
  segments: Segment[];
  childrenClassName?: string;
};

export default function Segments({ segments, childrenClassName }: Props) {
  const [selected, setSelected] = useState(0);

  if (segments.length === 0) return null;

  const activeIndex = selected < segments.length ? selected : 0;

  return (
    <View className="w-full shrink gap-2">
      <View className="self-start max-w-full bg-surface rounded-md">
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="grow-0"
          contentContainerClassName="gap-2 p-2"
        >
          {segments.map((seg, idx) => (
            <Pressable
              key={idx}
              onPress={() => setSelected(idx)}
              className={`py-2 px-4 rounded-md ${
                idx === activeIndex ? "bg-accent" : "bg-transparent"
              }`}
            >
              <Text
                numberOfLines={1}
                className={
                  idx === activeIndex ? "text-white" : "text-text-secondary"
                }
              >
                {seg.title}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      <View key={activeIndex} className={`${childrenClassName}`}>
        {segments[activeIndex].children}
      </View>
    </View>
  );
}
