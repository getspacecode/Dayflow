import { Pressable, View } from "react-native";
import Text from "@/components/common/Text";
import { useState } from "react";
type possibleItemType = {
  key: any;
  value: any;
  color: string;
};
type Props = {
  items: possibleItemType[];
  onChange: (value: any) => void;
};
export default function MultiSelect({ items, onChange }: Props) {
  const [selected, setSelected] = useState(0);
  return (
    <View className="flex flex-row bg-surface border border-border rounded-xl py-1 justify-between px-2">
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
          className="items-center rounded-xl px-4 py-2 justify-center flex-1"
        >
          <Text
            weight="bold"
            className={selected === idx ? "text-white" : "text-text-primary"}
          >
            {item.key}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}
