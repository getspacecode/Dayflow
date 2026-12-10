import { View, Pressable, Linking, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Mail } from "lucide-react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect } from "react";
import Text from "@/components/ui/Text";
import BackButton from "@/components/core/BackButton";
import VerifyEmailCanvas from "@/components/one-time-use/VerifyEmailCanvas";
import { auth } from "@/api/auth";
import { useAuth } from "@/context/AuthContext";

export default function VerifyEmail() {
  const { email } = useLocalSearchParams<{ email: string }>();

  const displayEmail = email || "example@example.com";

  const { refetch: checkUser } = auth.useMe();

  const { refreshUser } = useAuth();

  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const { data: user, error } = await checkUser();
        console.log("CHECK:", user?.email_verified_at, error?.message);

        if (user?.email_verified_at) {
          await refreshUser(); // _layout redirects to tabs
          clearInterval(interval);
        }
      } catch (error) {
        console.error("Verification check failed:", error);
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [checkUser]);

  const handleOpenMail = () => {
    Linking.openURL("mailto:").catch(() => {
      Alert.alert("Error", "Could not open your mail app.");
    });
  };

  const { mutateAsync: resendVerification, isPending: isResending } =
    auth.useResendVerification();

  const handleResend = async () => {
    try {
      const result = await resendVerification();
      console.log("RESEND SUCCESS:", result);
    } catch (error) {
      console.log("RESEND ERROR:", error);
    }
  };

  return (
    <SafeAreaView className="bg-bg flex-1">
      <View className="p-6 flex-1">
        <BackButton />

        <View className="mt-10 flex flex-col items-center">
          <VerifyEmailCanvas />

          <Text
            weight="semibold"
            className="text-h1 mt-6 text-center text-text-primary"
          >
            Check your inbox
          </Text>

          <Text className="text-text-secondary text-base mt-4 text-center px-4 leading-relaxed">
            We sent a link to{" "}
            <Text className="text-text-primary font-bold">{displayEmail}</Text>
            {"\n"}Open it to confirm your email.
          </Text>
        </View>

        <View className="mt-12 flex flex-col gap-4">
          <Pressable
            onPress={handleOpenMail}
            className="w-full bg-accent flex-row gap-2 items-center justify-center py-3.5 rounded-xl active:opacity-80"
          >
            <Mail size={20} color="#FFFFFF" className="mr-2" />
            <Text className="font-bold text-white text-base">
              Open mail app
            </Text>
          </Pressable>

          <Pressable
            onPress={handleResend}
            disabled={isResending}
            className="w-full bg-surface border border-border items-center justify-center py-3.5 rounded-xl active:opacity-60"
          >
            <Text className="font-bold text-text-primary text-base">
              {isResending ? "Sending..." : "Send the link again"}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => router.replace("/login")}
            className="mt-2 items-center py-2"
          >
            <Text className="text-accent font-bold text-sm">
              Use a different email
            </Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}
