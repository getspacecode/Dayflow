import Input from "@/components/ui/Input";
import Text from "@/components/ui/Text";
import BackButton from "@/components/layout/BackButton";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link, router } from "expo-router";
import { Mail } from "lucide-react-native";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import {
  Keyboard,
  Pressable,
  TouchableWithoutFeedback,
  View,
  ActivityIndicator,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Animated, { FadeIn } from "react-native-reanimated";
import { revealSide, revealUp } from "@/utils/animations";
import { z } from "zod";
import { gql, useMutation } from "urql";

const ForgotPasswordDocument = gql`
  mutation ForgotPassword($email: String!) {
    forgotPassword(email: $email)
  }
`;

type ForgotPasswordData = { forgotPassword: string };
type ForgotPasswordVars = { email: string };

const resetPasswordSchema = z.object({
  email: z.email("Please enter a valid email address."),
});

type ResetPasswordForm = z.infer<typeof resetPasswordSchema>;

export default function ForgotPassword() {
  const [{ fetching: isLoading, error }, forgotPassword] = useMutation<
    ForgotPasswordData,
    ForgotPasswordVars
  >(ForgotPasswordDocument);
  const [localError, setLocalError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<ResetPasswordForm>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { email: "" },
    mode: "onTouched",
  });

  const onSubmit = async (data: ResetPasswordForm) => {
    setLocalError(null);
    try {
      const result = await forgotPassword({ email: data.email });
      if (result.error) throw result.error;

      Alert.alert(
        "Check your inbox",
        "We sent a password reset link to your email. Please follow the instructions in the email.",
        [{ text: "OK", onPress: () => router.replace("/login") }],
      );
    } catch (error) {
      setLocalError(
        error instanceof Error
          ? error.message
          : "Could not send the reset link. Try again.",
      );
    }
  };

  const errorMessage = localError ?? error?.message ?? null;

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
      <SafeAreaView className="bg-bg flex-1">
        <View className="p-4 flex-1">
          <BackButton />

          <Animated.View
            entering={revealSide(0, "left")}
            className="mt-14 flex flex-col gap-2"
          >
            <Text weight="bold" className="text-display text-text-primary">
              Reset your password
            </Text>
            <Text className="text-text-secondary text-body mt-2">
              Enter the email you signed up with and we will send you a link to
              set a new password.
            </Text>
          </Animated.View>

          {errorMessage ? (
            <View className="mt-4 p-3 bg-danger/10 border border-danger rounded-card">
              <Text weight="medium" className="text-danger text-caption">
                {errorMessage}
              </Text>
            </View>
          ) : null}

          <Animated.View
            entering={revealUp(100)}
            className="mt-8 flex flex-col gap-4"
          >
            <View>
              <Controller
                control={control}
                name="email"
                render={({ field: { onChange, value } }) => (
                  <Input
                    placeholder="Email"
                    icon={Mail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    value={value}
                    onChangeText={onChange}
                  />
                )}
              />
              {errors.email && (
                <Text className="text-danger text-caption mt-1 ml-2">
                  {errors.email.message}
                </Text>
              )}
            </View>

            <Pressable
              onPress={() => handleSubmit(onSubmit)()}
              disabled={isLoading}
              className={`w-full h-14 rounded-card mt-2 flex-row justify-center items-center ${
                isLoading ? "bg-accent/70" : "bg-accent active:opacity-80"
              }`}
            >
              {isLoading && (
                <ActivityIndicator color="#FFFFFF" className="mr-2" />
              )}
              <Text weight="semibold" className="text-center text-on-accent text-body">
                {isLoading ? "Sending..." : "Send reset link"}
              </Text>
            </Pressable>
          </Animated.View>

          <Animated.View entering={FadeIn.delay(200)} className="mt-auto pb-4">
            <Text className="text-center text-text-secondary text-body">
              Remembered it?{" "}
              <Link href={"/login"}>
                <Text weight="semibold" className="text-accent text-body">
                  Log in
                </Text>
              </Link>
            </Text>
          </Animated.View>
        </View>
      </SafeAreaView>
    </TouchableWithoutFeedback>
  );
}
