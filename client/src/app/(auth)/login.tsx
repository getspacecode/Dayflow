import LoginCanvas from "@/components/illustrations/LoginCanvas";
import Text from "@/components/ui/Text";
import Input from "@/components/ui/Input";
import SocialAuth from "@/components/auth/SocialAuth";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link, router } from "expo-router";
import { Lock, Mail } from "lucide-react-native";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import {
  Keyboard,
  Pressable,
  TouchableWithoutFeedback,
  View,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Animated, { FadeIn } from "react-native-reanimated";
import { revealSide, revealUp, revealZoom } from "@/utils/animations";
import { z } from "zod";
import { gql, useMutation } from "urql";
import { AuthPayload, saveSession } from "@/api/auth";
import { useAuth } from "@/context/AuthContext";

const LoginDocument = gql`
  mutation Login($email: String!, $password: String!) {
    login(email: $email, password: $password) {
      token
      user {
        id
        name
        email
        email_verified_at
        profile_photo_path
        profile_photo_url
      }
    }
  }
`;

type LoginData = { login: AuthPayload };
type LoginVars = { email: string; password: string };

const loginSchema = z.object({
  email: z.email("Please enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

type LoginForm = z.infer<typeof loginSchema>;

export default function Login() {
  const [{ fetching: isLoading, error }, login] = useMutation<
    LoginData,
    LoginVars
  >(LoginDocument);
  const { refreshUser } = useAuth();
  const [localError, setLocalError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
    mode: "onTouched",
  });

  const onSubmit = async (data: LoginForm) => {
    setLocalError(null);
    try {
      const result = await login({
        email: data.email,
        password: data.password,
      });
      if (result.error) throw result.error;

      const payload = result.data?.login;
      if (payload) {
        await saveSession(payload.token);
      }

      await refreshUser();

      if (payload && !payload.user.email_verified_at) {
        router.replace({
          pathname: "/verify-email",
          params: { email: payload.user.email },
        });
      }
    } catch (error) {
      setLocalError(
        error instanceof Error ? error.message : "Could not log in. Try again.",
      );
    }
  };

  const errorMessage = localError ?? error?.message ?? null;

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
      <SafeAreaView className="flex-1 bg-bg">
        <View className="p-4 flex-1">
          <Animated.View entering={FadeIn.duration(400)}>
            <LoginCanvas />
          </Animated.View>
          <Animated.View entering={revealSide(80, "left")}>
            <Text
              weight="bold"
              className="mt-10 text-display w-5/6 text-text-primary"
            >
              Know what today looks like.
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
            entering={revealUp(160)}
            className="mt-8 flex flex-col items-end gap-3 w-full"
          >
            <View className="w-full">
              <Controller
                control={control}
                name="email"
                render={({ field: { onChange, value } }) => (
                  <Input
                    icon={Mail}
                    placeholder="Email"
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

            <View className="w-full">
              <Controller
                control={control}
                name="password"
                render={({ field: { onChange, value } }) => (
                  <Input
                    icon={Lock}
                    placeholder="Password"
                    isPassword
                    autoCapitalize="none"
                    value={value}
                    onChangeText={onChange}
                  />
                )}
              />
              {errors.password && (
                <Text className="text-danger text-caption mt-1 ml-2">
                  {errors.password.message}
                </Text>
              )}
            </View>

            <Link href={"/forgot-password"}>
              <Text weight="semibold" className="text-accent text-body pr-1">
                Forgot password?
              </Text>
            </Link>
          </Animated.View>

          <Animated.View entering={revealZoom(240)}>
            <Pressable
              onPress={() => handleSubmit(onSubmit)()}
              disabled={isLoading}
              className={`w-full mt-6 h-14 rounded-card flex-row justify-center items-center ${
                isLoading ? "bg-accent/70" : "bg-accent active:opacity-80"
              }`}
            >
              {isLoading && (
                <ActivityIndicator color="#FFFFFF" className="mr-2" />
              )}
              <Text weight="semibold" className="text-center text-on-accent text-body">
                {isLoading ? "Logging in..." : "Log in"}
              </Text>
            </Pressable>
          </Animated.View>

          <Animated.View entering={revealUp(320)}>
            <SocialAuth />
          </Animated.View>

          <Animated.View entering={FadeIn.delay(400)} className="mt-auto">
            <Text className="text-center pb-4 text-text-secondary text-body">
              New here?{" "}
              <Link href={"/registration"}>
                <Text weight="semibold" className="text-accent text-body">
                  Create an account
                </Text>
              </Link>
            </Text>
          </Animated.View>
        </View>
      </SafeAreaView>
    </TouchableWithoutFeedback>
  );
}
