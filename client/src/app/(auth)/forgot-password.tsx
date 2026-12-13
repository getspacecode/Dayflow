import Input from "@/components/common/Input";
import Text from "@/components/common/Text";
import BackButton from "@/components/layout/BackButton";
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
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";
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
      const result = await forgotPassword({ email: data.email });
      if (result.error) throw result.error;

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
        <View className="p-4 flex-1">
          <BackButton />

          <Animated.View
            entering={FadeInDown.duration(400)}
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

          {error && (
            <View className="mt-4 p-3 bg-danger/10 border border-danger rounded-md">
              <Text className="text-danger text-caption font-medium">
                {error.message}
              </Text>
            </View>
          )}

          <Animated.View
            entering={FadeInDown.delay(100).duration(400)}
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
              className={`w-full py-3.5 rounded-xl mt-2 flex-row justify-center items-center ${
                isLoading ? "bg-accent/70" : "bg-accent active:opacity-80"
              }`}
            >
              {isLoading && (
                <ActivityIndicator color="#FFFFFF" className="mr-2" />
              )}
              <Text className="font-bold text-center text-white text-body">
                {isLoading ? "Sending..." : "Send reset link"}
              </Text>
            </Pressable>
          </Animated.View>

          <Animated.View entering={FadeIn.delay(200)} className="mt-auto pb-4">
            <Text className="text-center text-text-secondary">
              Remembered it?{" "}
              <Link href={"/login"}>
                <Text className="text-accent font-bold">Log in</Text>
              </Link>
            </Text>
          </Animated.View>
        </View>
      </SafeAreaView>
    </TouchableWithoutFeedback>
  );
}
