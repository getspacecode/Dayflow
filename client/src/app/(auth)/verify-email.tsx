import { View, Pressable, Linking, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Animated from "react-native-reanimated";
import { revealUp, revealZoom } from "@/utils/animations";
import { Mail } from "lucide-react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect } from "react";
import { gql, useMutation } from "urql";
import Text from "@/components/ui/Text";
import BackButton from "@/components/layout/BackButton";
import { MeData, MeDocument } from "@/api/auth";
import { useAuth } from "@/context/AuthContext";
import { client } from "@/data/graphql";
import { VerifyEmailCanvas, toast } from "@/components";

const ResendVerificationDocument = gql`
  mutation ResendVerification {
    resendVerification
  }
`;

type ResendVerificationData = { resendVerification: boolean };

export default function VerifyEmail() {
  const { email } = useLocalSearchParams<{ email: string }>();

  const displayEmail = email || "example@example.com";

  const { refreshUser } = useAuth();

  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const result = await client
          .query<MeData>(MeDocument, {}, { requestPolicy: "network-only" })
          .toPromise();
        const user = result.data?.me;
        if (user?.email_verified_at) {
          await refreshUser(); // _layout redirects to tabs
          clearInterval(interval);
        }
      } catch {
        return;
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [refreshUser]);

  const handleOpenMail = () => {
    Linking.openURL("mailto:").catch(() => {
      Alert.alert("Error", "Could not open your mail app.");
    });
  };

  const [{ fetching: isResending }, resendVerification] = useMutation<
    ResendVerificationData,
    object
  >(ResendVerificationDocument);

  const handleResend = async () => {
    const result = await resendVerification({});
    if (result.error || !result.data?.resendVerification) {
      toast(result.error?.message ?? "Could not resend the verification link.");
      return;
    }
    toast("Verification link sent");
  };

  return (
    <SafeAreaView className="bg-bg flex-1">
      <View className="p-4 flex-1">
        <BackButton />

        <Animated.View
          entering={revealUp()}
          className="mt-10 flex flex-col items-center"
        >
          <VerifyEmailCanvas />

          <Text
            weight="semibold"
            className="text-h1 mt-8 text-center text-text-primary"
          >
            Check your inbox
          </Text>

          <Text className="text-text-secondary text-body mt-4 text-center px-6">
            We sent a link to {displayEmail}.{"\n"}Open it to confirm your email.
          </Text>
        </Animated.View>

        <Animated.View
          entering={revealZoom(120)}
          className="mt-12 flex flex-col gap-4"
        >
          <Pressable
            onPress={handleOpenMail}
            className="w-full h-14 bg-accent flex-row gap-2 items-center justify-center rounded-card active:opacity-80"
          >
            <Mail size={20} color="#FFFFFF" />
            <Text weight="semibold" className="text-on-accent text-body">
              Open mail app
            </Text>
          </Pressable>

          <Pressable
            onPress={handleResend}
            disabled={isResending}
            className="w-full h-14 bg-surface border border-border items-center justify-center rounded-card active:opacity-60"
          >
            <Text weight="semibold" className="text-text-primary text-body">
              {isResending ? "Sending..." : "Send the link again"}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => router.replace("/login")}
            className="mt-2 items-center py-2"
          >
            <Text weight="semibold" className="text-accent text-body">
              Use a different email
            </Text>
          </Pressable>
        </Animated.View>
      </View>
    </SafeAreaView>
  );
}
