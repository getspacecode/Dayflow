import Input from "@/components/ui/Input";
import Text from "@/components/ui/Text";
import BackButton from "@/components/core/BackButton";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link, router } from "expo-router";
import { Mail } from "lucide-react-native";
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
import { z } from "zod";
import { auth } from "@/api/auth";

const resetPasswordSchema = z.object({
  email: z.email("Please enter a valid email address."),
});

type ResetPasswordForm = z.infer<typeof resetPasswordSchema>;

export default function ForgotPassword() {
  const {
    mutateAsync: forgotPassword,
    isPending: isLoading,
    error,
  } = auth.useForgotPassword();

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
    try {
      await forgotPassword({ email: data.email });

      Alert.alert(
        "Check your inbox",
        "We sent a password reset link to your email. Please follow the instructions in the email.",
        [{ text: "OK", onPress: () => router.replace("/login") }],
      );
    } catch (error) {
      console.log("Forgot password failed:", error);
    }
  };

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
      <SafeAreaView className="bg-bg flex-1">
        <View className="p-6 flex-1">
          <BackButton />

          <View className="mt-20 flex flex-col gap-2">
            <Text weight="bold" className="text-display text-text-primary">
              Reset your password
            </Text>
            <Text className="text-text-secondary text-base mt-2">
              Enter the email you signed up with and we will send you a link to
              set a new password.
            </Text>
          </View>

          {error && (
            <View className="mt-4 p-3 bg-danger/10 border border-danger rounded-md">
              <Text className="text-danger text-sm font-medium">
                {error.message}
              </Text>
            </View>
          )}

          <View className="mt-8 flex flex-col gap-4">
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
                <Text className="text-danger text-sm mt-1 ml-2">
                  {errors.email.message}
                </Text>
              )}
            </View>

            <Pressable
              onPress={() => handleSubmit(onSubmit)()}
              disabled={isLoading}
              className={`w-full py-3.5 rounded-xl mt-2 flex-row justify-center items-center ${
                isLoading ? "bg-accent/70" : "bg-accent active:opacity-80"
              }`}
            >
              {isLoading && (
                <ActivityIndicator color="#FFFFFF" className="mr-2" />
              )}
              <Text className="font-bold text-center text-white text-base">
                {isLoading ? "Sending..." : "Send reset link"}
              </Text>
            </Pressable>
          </View>

          <View className="mt-auto pb-4">
            <Text className="text-center text-text-secondary">
              Remembered it?{" "}
              <Link href={"/login"}>
                <Text className="text-accent font-bold">Log in</Text>
              </Link>
            </Text>
          </View>
        </View>
      </SafeAreaView>
    </TouchableWithoutFeedback>
  );
}
