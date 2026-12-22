import { Pressable, View } from "react-native";
import Text from "@/components/ui/Text";
import { useState } from "react";

type ItemType = {
  key: any;
  value: any;
  color: string;
};

type Props = {
  items: ItemType[];
  onChange: (value: any) => void;
};

export default function MultiSelect({ items, onChange }: Props) {
  const [selected, setSelected] = useState(0);
  return (
    <View className="flex-row bg-surface border border-border rounded-card p-1 justify-between">
      {items.map((item, idx) => (
        <Pressable
          key={idx}
          onPress={() => {
            setSelected(idx);
            onChange(item.value);
          }}
          style={{
            backgroundColor: selected === idx ? item.color : "transparent",
          }}
          className="items-center rounded-chip px-4 py-2 justify-center flex-1"
        >
          <Text
            weight="semibold"
            className={
              selected === idx
                ? "text-on-accent text-body"
                : "text-text-secondary text-body"
            }
          >
            {item.key}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}
