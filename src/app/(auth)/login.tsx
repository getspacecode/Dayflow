import LoginCanvas from "@/components/one-time-use/LoginCanvas";
import Text from "@/components/ui/Text";
import Input from "@/components/ui/Input";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link, router } from "expo-router";
import { Lock, Mail } from "lucide-react-native";
import { Controller, useForm } from "react-hook-form";
import {
  Keyboard,
  Pressable,
  TouchableWithoutFeedback,
  View,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { z } from "zod";
import { useState } from "react";
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "@/data/firebase";

const loginSchema = z.object({
  email: z.email("Please enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

type LoginForm = z.infer<typeof loginSchema>;

export default function Login() {
  const [isLoading, setIsLoading] = useState(false);
  const [firebaseError, setFirebaseError] = useState<string | null>(null);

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
    setIsLoading(true);
    setFirebaseError(null);

    try {
      // 1. Log the user in
      const userCredential = await signInWithEmailAndPassword(
        auth,
        data.email,
        data.password,
      );

      // 2. Check if they verified their email
      if (!userCredential.user.emailVerified) {
        // If not, send them to the verify screen
        router.replace({
          pathname: "/verify-email",
          params: { email: data.email },
        });
      }
      // If they ARE verified, do nothing here.
      // The AuthContext will detect the login, and RootLayout will redirect them to (tabs).
    } catch (error: any) {
      console.error(error);
      // Translate Firebase errors to user-friendly messages
      if (
        error.code === "auth/invalid-credential" ||
        error.code === "auth/wrong-password" ||
        error.code === "auth/user-not-found"
      ) {
        setFirebaseError("Incorrect email or password.");
      } else {
        setFirebaseError("Failed to log in. Please try again.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
      <SafeAreaView className="flex-1 bg-bg">
        <View className="p-6 flex-1">
          <LoginCanvas />
          <Text className="mt-10 font-extrabold text-4xl w-5/6 text-text-primary">
            Know what today looks like.
          </Text>

          {firebaseError && (
            <View className="mt-4 p-3 bg-danger/10 border border-danger rounded-md">
              <Text className="text-danger text-sm font-medium">
                {firebaseError}
              </Text>
            </View>
          )}

          <View className="mt-8 flex flex-col items-end gap-3 w-full">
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
                <Text className="text-danger text-sm mt-1 ml-2">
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
                <Text className="text-danger text-sm mt-1 ml-2">
                  {errors.password.message}
                </Text>
              )}
            </View>

            <Link href={"/forgot-password"}>
              <Text className="text-accent">Forgot password?</Text>
            </Link>
          </View>

          <Pressable
            onPress={() => handleSubmit(onSubmit)()}
            disabled={isLoading}
            className={`w-full mt-6 rounded-md py-3 flex-row justify-center items-center ${
              isLoading ? "bg-accent/70" : "bg-accent active:opacity-80"
            }`}
          >
            {isLoading && (
              <ActivityIndicator color="#FFFFFF" className="mr-2" />
            )}
            <Text className="text-center text-white font-bold">
              {isLoading ? "Logging in..." : "Log in"}
            </Text>
          </Pressable>

          {/* The mt-auto pushes this to the bottom */}
          <Text className="text-center mt-auto pb-4 text-text-secondary">
            New here?{" "}
            <Link href={"/registration"}>
              <Text className="text-accent font-bold">Create an account</Text>
            </Link>
          </Text>
        </View>
      </SafeAreaView>
    </TouchableWithoutFeedback>
  );
}
