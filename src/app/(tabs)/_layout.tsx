import Text from "@/components/ui/Text";
import { Tabs } from "expo-router";
import {
  Sun,
  CheckCircle2,
  CalendarClock,
  CalendarDays,
  UserCircle,
} from "lucide-react-native";
import { useColorScheme } from "nativewind";
import { View } from "react-native";

export default function TabLayout() {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";

  const activeColor = isDark ? "#818CF8" : "#6366F1";
  const activeLabel = isDark ? "#f9fafb" : "#111827";
  const inactiveLabel = isDark ? "#6B7280" : "#9CA3AF";
  const inactiveColor = isDark ? "#6B7280" : "#9CA3AF";
  const bgColor = isDark ? "#0F0F12" : "#FAFAFA";
  const borderColor = isDark ? "#2A2A33" : "#E5E7EB";

  const TabIcon = ({ icon: Icon, color, focused }: any) => (
    <View className="items-center justify-center">
      <View
        className={`h-1 rounded-bl-full rounded-br-full ${
          focused ? "w-8 bg-accent" : "w-0 bg-transparent"
        }`}
      />
      <View className="mt-3">
        <Icon size={24} color={color} />
      </View>
    </View>
  );

  const TabLabel = ({ focused, children }: any) => (
    <Text
      style={{
        color: focused ? activeLabel : inactiveLabel,
        fontSize: 11,
        fontWeight: "700",
        marginTop: 10,
      }}
    >
      {children}
    </Text>
  );

  const tabs = [
    { name: "index", title: "Today", icon: Sun },
    { name: "tasks/index", title: "Tasks", icon: CheckCircle2 },
    { name: "events/index", title: "Events", icon: CalendarClock },
    { name: "calendar/index", title: "Calendar", icon: CalendarDays },
    { name: "profile/index", title: "Profile", icon: UserCircle },
  ];

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: activeColor,
        tabBarInactiveTintColor: inactiveColor,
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
            tabBarIcon: ({ color, focused }) => (
              <TabIcon icon={icon} color={color} focused={focused} />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
