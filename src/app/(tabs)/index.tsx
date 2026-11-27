import { View, Pressable } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LogOut } from "lucide-react-native";
import Text from "@/components/ui/Text";
import { useAuth } from "@/context/AuthContext";

export default function TodayScreen() {
  const { user, logout } = useAuth();

  return (
    <SafeAreaView className="flex-1 bg-bg">
      <View className="p-6 flex-1">
        <View className="flex-row justify-between items-center mt-4">
          <View>
            <Text className="text-text-secondary text-base">Welcome back,</Text>
            <Text className="text-text-primary font-bold text-2xl mt-1">
              {user?.displayName || "User"}
            </Text>
            <Text className="text-text-secondary text-sm">{user?.email}</Text>
          </View>

          {/* Quick Logout Button */}
          <Pressable
            onPress={logout}
            className="bg-surface border border-border p-3 rounded-full active:opacity-60"
          >
            <LogOut size={20} color="#EF4444" />
          </Pressable>
        </View>

        {/* Placeholder for future Today content */}
        <View className="flex-1 justify-center items-center">
          <Text className="text-text-secondary">
            Your Today dashboard goes here.
          </Text>
        </View>
      </View>
    </SafeAreaView>
  );
}
