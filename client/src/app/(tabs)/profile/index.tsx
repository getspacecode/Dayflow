import Text from "@/components/ui/Text";
import { useAuth } from "@/context/AuthContext";
import { View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function Profile() {
  const { user, isLoading, logout } = useAuth();
  return (
    <SafeAreaView className="flex-1 bg-bg">
      <View>
        <Text>{user?.displayName || "Guest"}</Text>
      </View>
    </SafeAreaView>
  );
}
