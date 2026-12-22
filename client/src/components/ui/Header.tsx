import { ReactNode } from "react";
import { Pressable, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import {
  Ellipsis,
  Pencil,
  Plus,
  Search,
  SlidersHorizontal,
} from "lucide-react-native";
import type { LucideIcon } from "lucide-react-native";

import BackButton from "../layout/BackButton";
import EditButton from "./EditButton";
import MoreButton from "./MoreButton";
import Text from "./Text";
import { useTheme } from "@/context/ThemeContext";
import { ACCENTS, getColor } from "@/data/colors";

type HeaderAction = {
  enabled?: boolean;
  fn?: () => void;
  children?: ReactNode;
  active?: boolean;
  badge?: boolean;
  title?: string;
};

type Props = {
  title?: string;
  back?: boolean;
  onBack?: () => void;
  edit?: HeaderAction;
  more?: HeaderAction;
  add?: HeaderAction;
  search?: HeaderAction;
  filter?: HeaderAction;
  right?: ReactNode;
};

const noop = () => {};

function IconAction({
  icon: Icon,
  onPress,
  active = false,
  badge = false,
}: {
  icon: LucideIcon;
  onPress?: () => void;
  active?: boolean;
  badge?: boolean;
}) {
  const { isDark, accent } = useTheme();
  const color = getColor("textPrimary", isDark);
  const accentColor = ACCENTS[accent][isDark ? "dark" : "light"];

  return (
    <Pressable
      onPress={onPress ?? noop}
      hitSlop={8}
      className="w-11 h-11 rounded-pill border border-border bg-surface items-center justify-center active:opacity-60"
    >
      <Icon size={20} color={active ? accentColor : color} />
      {badge ? (
        <View className="absolute top-1.5 right-1.5 w-2 h-2 rounded-pill bg-accent" />
      ) : null}
    </Pressable>
  );
}

export default function Header({
  title,
  back = true,
  onBack,
  edit = {},
  more = {},
  add = {},
  search = {},
  filter = {},
  right,
}: Props) {
  const { isDark } = useTheme();
  const primary = getColor("textPrimary", isDark);

  const actions = (
    <View className="flex-row items-center gap-2">
      {search.enabled ? (
        <IconAction
          icon={Search}
          onPress={search.fn}
          active={search.active}
        />
      ) : null}
      {filter.enabled ? (
        <IconAction
          icon={SlidersHorizontal}
          onPress={filter.fn}
          active={filter.active}
          badge={filter.badge}
        />
      ) : null}
      {add.enabled ? <IconAction icon={Plus} onPress={add.fn} /> : null}
      {edit.enabled ? (
        edit.fn ? (
          <IconAction icon={Pencil} onPress={edit.fn} />
        ) : (
          <EditButton title={edit.title}>{edit.children}</EditButton>
        )
      ) : null}
      {more.enabled ? (
        more.children ? (
          <MoreButton>{more.children}</MoreButton>
        ) : (
          <IconAction icon={Ellipsis} onPress={more.fn} />
        )
      ) : null}
      {right}
    </View>
  );

  if (!back) {
    return (
      <Animated.View entering={FadeInDown.duration(350)}>
        <View className="flex-row items-center justify-between">
          {title ? (
            <Text weight="bold" className="text-display text-text-primary">
              {title}
            </Text>
          ) : (
            <View />
          )}
          {actions}
        </View>
      </Animated.View>
    );
  }

  return (
    <View>
      <Animated.View
        entering={FadeInDown.duration(350)}
        className="flex-row items-center justify-between"
      >
        <BackButton floating={false} onPress={onBack} />
        {actions}
      </Animated.View>
      {title ? (
        <Animated.View entering={FadeInDown.delay(40).duration(350)}>
          <Text
            weight="bold"
            className="text-display text-text-primary mt-4"
            style={{ color: primary }}
          >
            {title}
          </Text>
        </Animated.View>
      ) : null}
    </View>
  );
}
