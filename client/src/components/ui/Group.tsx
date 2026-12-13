import React from "react";
import { View } from "react-native";

interface GroupProps {
  children: React.ReactNode;
  className?: string;
}

export default function Group({ children, className }: GroupProps) {
  const elements = React.Children.toArray(children);

  return (
    <View
      className={
        "bg-surface border border-border rounded-md p-3 gap-2" + " " + className
      }
    >
      {elements.map((child, index) => (
        <React.Fragment key={index}>
          <View className="p-2 justify-center">{child}</View>

          {index !== elements.length - 1 && (
            <View className="h-[1px] bg-border" />
          )}
        </React.Fragment>
      ))}
    </View>
  );
}
