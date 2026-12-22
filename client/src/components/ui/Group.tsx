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
      className={`bg-surface border border-border rounded-card overflow-hidden ${className || ""}`}
    >
      {elements.map((child, index) => (
        <React.Fragment key={index}>
          <View className="px-4 py-3 justify-center">{child}</View>
          {index !== elements.length - 1 && (
            <View className="h-px bg-border ml-4" />
          )}
        </React.Fragment>
      ))}
    </View>
  );
}
