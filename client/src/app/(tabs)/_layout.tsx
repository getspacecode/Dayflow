import Text from "@/components/ui/Text";
import { Tabs } from "expo-router";
import {
  Sun,
  CheckCircle2,
  CalendarClock,
  CalendarDays,
  UserCircle,
} from "lucide-react-native";
import { View } from "react-native";
import { useTheme } from "@/context/ThemeContext";
import { ACCENTS, getColor } from "@/data/colors";

export default function TabLayout() {
  const { isDark, accent } = useTheme();

  const accentColor = ACCENTS[accent][isDark ? "dark" : "light"];
  const activeLabel = getColor("textPrimary", isDark);
  const inactiveColor = getColor("textSecondary", isDark);
  const bgColor = getColor("bg", isDark);
  const borderColor = getColor("border", isDark);

  const TabIcon = ({
    icon: Icon,
    focused,
  }: {
    icon: any;
    focused: boolean;
  }) => (
    <View style={{ alignItems: "center", justifyContent: "center" }}>
      {/* Indicator bar — inline styles, no Tailwind */}
      <View
        style={{
          height: 4,
          width: focused ? 32 : 0,
          borderBottomLeftRadius: 999,
          borderBottomRightRadius: 999,
          backgroundColor: focused ? accentColor : "transparent",
        }}
      />
      {/* Icon */}
      <View style={{ marginTop: 12 }}>
        <Icon size={24} color={focused ? accentColor : inactiveColor} />
      </View>
    </View>
  );

  const TabLabel = ({ focused, children }: any) => (
    <Text
      weight={focused ? "semibold" : "regular"}
      style={{
        color: focused ? activeLabel : inactiveColor,
        fontSize: 11,
        marginTop: 10,
      }}
    >
      {children}
    </Text>
  );

  const tabs = [
    { name: "index", title: "Today", icon: Sun },
    { name: "tasks/index", title: "Tasks", icon: CheckCircle2 },
    { name: "events", title: "Events", icon: CalendarClock },
    { name: "calendar/index", title: "Calendar", icon: CalendarDays },
    { name: "profile", title: "Profile", icon: UserCircle },
  ];

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: true,
        tabBarStyle: {
          backgroundColor: bgColor,
          borderTopColor: borderColor,
          borderTopWidth: 1,
          height: 85,
          paddingTop: 0,
          paddingBottom: 25,
        },
      }}
    >
      {tabs.map(({ name, title, icon }) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{
            title,
            tabBarLabel: ({ focused }) => (
              <TabLabel focused={focused}>{title}</TabLabel>
            ),
            tabBarIcon: ({ focused }) => (
              <TabIcon icon={icon} focused={focused} />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
