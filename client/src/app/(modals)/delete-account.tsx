import { useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import Animated from "react-native-reanimated";
import { AlertTriangle, Lock } from "lucide-react-native";

import BackButton from "@/components/layout/BackButton";
import Input from "@/components/ui/Input";
import Text from "@/components/ui/Text";
import { toast } from "@/components/ui/Toast";
import { useTheme } from "@/context/ThemeContext";
import { useAuth } from "@/context/AuthContext";
import { getColor, withOpacity } from "@/data/colors";
import { revealSide, revealUp, revealZoom } from "@/utils/animations";

export default function DeleteAccount() {
  const { isDark } = useTheme();
  const { deleteAccount } = useAuth();
  const danger = getColor("danger", isDark);
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    if (deleting) return;
    if (!password) {
      setError("Enter your password to confirm.");
      return;
    }

    setError(null);
    setDeleting(true);
    try {
      await deleteAccount(password);
      toast("Account deleted");
      router.replace("/login");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not delete your account.",
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-bg">
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        className="flex-1"
      >
        <ScrollView
          contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Animated.View entering={revealSide(0, "left")} className="flex-row items-center gap-3">
            <BackButton floating={false} onPress={() => router.back()} />
            <Text weight="bold" className="text-display text-text-primary">
              Delete account
            </Text>
          </Animated.View>

          <Animated.View
            entering={revealUp(60)}
            className="mt-6 rounded-card p-4 flex-row gap-3 border"
            style={{
              backgroundColor: withOpacity(danger, 0.1),
              borderColor: withOpacity(danger, 0.25),
            }}
          >
            <AlertTriangle size={24} color={danger} />
            <View className="flex-1">
              <Text weight="semibold" className="text-h2" style={{ color: danger }}>
                This cannot be undone
              </Text>
              <Text className="text-body text-text-primary mt-2">
                Your items, finance data and settings are permanently removed
                from our servers.
              </Text>
            </View>
          </Animated.View>

          <Animated.View entering={revealUp(120)}>
            <Text weight="semibold" className="text-caption text-text-secondary mt-8 mb-2">
              Enter your password to confirm
            </Text>
            <Input
              icon={Lock}
              isPassword
              placeholder="Password"
              value={password}
              onChangeText={(value) => {
                setPassword(value);
                if (error) setError(null);
              }}
              editable={!deleting}
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="done"
              onSubmitEditing={handleDelete}
            />

            {error ? (
              <Text className="text-danger text-caption mt-2">{error}</Text>
            ) : null}
          </Animated.View>

          <Animated.View entering={revealZoom(180)}>
            <Pressable
              onPress={handleDelete}
              disabled={deleting || !password}
              className={`mt-5 h-14 rounded-card items-center justify-center active:opacity-80 ${
                deleting || !password ? "opacity-50" : ""
              }`}
              style={{ backgroundColor: danger }}
            >
              {deleting ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text weight="semibold" className="text-body text-on-accent">
                  Delete my account
                </Text>
              )}
            </Pressable>
          </Animated.View>

          <Pressable
            onPress={() => router.back()}
            disabled={deleting}
            className="mt-5 items-center py-2 active:opacity-60"
          >
            <Text weight="semibold" className="text-body text-accent">
              Cancel
            </Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
