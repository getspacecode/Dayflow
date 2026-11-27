import { View, Pressable, Linking, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Mail } from "lucide-react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { reload, sendEmailVerification } from "firebase/auth";
import { useAuth } from "@/context/AuthContext";
import Text from "@/components/ui/Text";
import BackButton from "@/components/usefull/BackButton";
import VerifyEmailCanvas from "@/components/one-time-use/VerifyEmailCanvas";
import { auth } from "@/data/firebase";

export default function VerifyEmail() {
  const { email } = useLocalSearchParams<{ email: string }>();
  const displayEmail = email || "example@example.com";
  const [isResending, setIsResending] = useState(false);
  const { refreshUser } = useAuth();
  useEffect(() => {
    const interval = setInterval(async () => {
      if (auth.currentUser) {
        try {
          await reload(auth.currentUser);
          if (auth.currentUser.emailVerified) {
            clearInterval(interval);
            refreshUser();
          }
        } catch (error) {}
      }
    }, 2000);

    return () => clearInterval(interval);
  }, []);

  const handleOpenMail = () => {
    Linking.openURL("mailto:");
  };

  const handleResend = async () => {
    if (auth.currentUser) {
      setIsResending(true);
      await sendEmailVerification(auth.currentUser);
      setIsResending(false);
      Alert.alert("Sent", "A new verification email has been sent.");
    }
  };

  return (
    <SafeAreaView className="bg-bg flex-1">
      <View className="p-6 flex-1">
        <BackButton />

        <View className="mt-10 flex flex-col items-center">
          <VerifyEmailCanvas />

          <Text className="font-extrabold text-3xl mt-6 text-center text-text-primary">
            Check your inbox
          </Text>

          <Text className="text-text-secondary text-base mt-4 text-center px-4 leading-relaxed">
            We sent a link to{" "}
            <Text className="text-text-primary font-bold">{displayEmail}</Text>.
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
