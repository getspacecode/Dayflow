import Input from "@/components/ui/Input";
import SocialAuth from "@/components/auth/SocialAuth";
import Text from "@/components/ui/Text";
import BackButton from "@/components/layout/BackButton";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link, useRouter } from "expo-router";
import { Lock, Mail, User } from "lucide-react-native";
import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import {
  Pressable,
  View,
  Keyboard,
  TouchableWithoutFeedback,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Animated, { FadeIn } from "react-native-reanimated";
import { revealSide, revealUp } from "@/utils/animations";
import { z } from "zod";
import { gql, useMutation } from "urql";
import { AuthPayload, saveSession } from "@/api/auth";
import { useAuth } from "@/context/AuthContext";

const RegisterDocument = gql`
  mutation Register(
    $name: String!
    $email: String!
    $password: String!
    $passwordConfirmation: String!
  ) {
    register(
      name: $name
      email: $email
      password: $password
      passwordConfirmation: $passwordConfirmation
    ) {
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

type RegisterData = { register: AuthPayload };
type RegisterVars = {
  name: string;
  email: string;
  password: string;
  passwordConfirmation: string;
};

const registerSchema = z.object({
  name: z.string().min(5, "Name must be at least 5 characters"),
  email: z.email("Please enter a valid email address"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .regex(/[a-z]/, "Must contain a lowercase letter")
    .regex(/[A-Z]/, "Must contain an uppercase letter")
    .regex(/[0-9]/, "Must contain a number")
    .regex(/[^a-zA-Z0-9]/, "Must contain a special character"),
});

type RegisterForm = z.infer<typeof registerSchema>;

function CheckingPassword(password: string): number {
  let grade = 0;
  if (password.length >= 8) grade++;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) grade++;
  if (/[0-9]/.test(password)) grade++;
  if (/[^a-zA-Z0-9]/.test(password)) grade++;
  return grade;
}

function getBarColor(grade: number, index: number) {
  if (index >= grade) return "bg-border";
  if (grade <= 1) return "bg-danger";
  if (grade === 2) return "bg-warning";
  if (grade === 3) return "bg-success";
  return "bg-success";
}

function getStrengthText(grade: number) {
  if (grade === 0) return { text: "", color: "text-text-secondary" };
  if (grade <= 2) return { text: "Weak password.", color: "text-danger" };
  if (grade === 3)
    return { text: "Good password.", color: "text-text-secondary" };
  return { text: "Strong password.", color: "text-success" };
}

export default function Registration() {
  const {
    refreshUser,
  } = useAuth();
  const [passGrade, setPassGrade] = useState<number>(0);
  const [localError, setLocalError] = useState<string | null>(null);
  const [{ fetching: isLoading, error }, register] = useMutation<
    RegisterData,
    RegisterVars
  >(RegisterDocument);
  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: "", email: "", password: "" },
    mode: "onChange",
  });
  const router = useRouter();
  const currentPassword = useWatch({ control, name: "password" }) ?? "";
  const strengthInfo = getStrengthText(passGrade);

  const onSubmit = async (data: RegisterForm) => {
    setLocalError(null);
    try {
      const result = await register({
        name: data.name,
        email: data.email,
        password: data.password,
        passwordConfirmation: data.password,
      });
      if (result.error) throw result.error;

      const payload = result.data?.register;
      if (payload) {
        await saveSession(payload.token);
      }

      await refreshUser();

      router.replace({
        pathname: "/verify-email",
        params: { email: data.email },
      });
    } catch (error) {
      setLocalError(
        error instanceof Error
          ? error.message
          : "Could not create your account. Try again.",
      );
    }
  };

  const errorMessage = localError ?? error?.message ?? null;

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
      <SafeAreaView className="bg-bg flex-1">
        <View className="p-4 flex-1">
          <BackButton />

          <Animated.View entering={revealSide(0, "left")} className="flex flex-col gap-2 mt-14">
            <Text weight="bold" className="text-display text-text-primary">
              Create your account
            </Text>
            <Text className="text-text-secondary text-body">
              Your items stay private. No ads, ever.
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
            className="mt-6 flex flex-col gap-4"
          >
            <View>
              <Controller
                control={control}
                name="name"
                render={({ field: { onChange, value } }) => (
                  <Input
                    placeholder="Full Name"
                    icon={User}
                    value={value}
                    onChangeText={onChange}
                  />
                )}
              />
              {errors.name && (
                <Text className="text-danger text-caption mt-1 ml-2">
                  {errors.name.message}
                </Text>
              )}
            </View>

            {/* Email */}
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

            {/* Password */}
            <View>
              <Controller
                control={control}
                name="password"
                render={({ field: { onChange, value } }) => (
                  <Input
                    placeholder="Password"
                    icon={Lock}
                    isPassword
                    value={value}
                    onChangeText={(text) => {
                      onChange(text);
                      setPassGrade(CheckingPassword(text));
                    }}
                  />
                )}
              />

              {currentPassword.length > 0 && (
                <View className="mt-2">
                  <View className="flex-row gap-2">
                    {[0, 1, 2, 3].map((index) => (
                      <View
                        key={index}
                        className={`flex-1 h-1.5 rounded-pill ${getBarColor(
                          passGrade,
                          index,
                        )}`}
                      />
                    ))}
                  </View>
                  <Text className={`text-caption mt-2 ml-1 ${strengthInfo.color}`}>
                    {strengthInfo.text} {currentPassword.length} characters.
                  </Text>
                </View>
              )}

              {errors.password && currentPassword.length > 0 && (
                <Text className="text-danger text-caption mt-1 ml-2">
                  {errors.password.message}
                </Text>
              )}
            </View>

            {/* Submit Button with Loading State */}
            <Pressable
              onPress={() => handleSubmit(onSubmit)()}
              disabled={isLoading}
              className={`w-full h-14 rounded-card mt-2 flex-row justify-center items-center ${
                isLoading ? "bg-accent/70" : "bg-accent active:opacity-80"
              }`}
            >
              {isLoading ? (
                <ActivityIndicator color="#FFFFFF" className="mr-2" />
              ) : null}
              <Text weight="semibold" className="text-center text-on-accent text-body">
                {isLoading ? "Creating..." : "Create account"}
              </Text>
            </Pressable>
          </Animated.View>

          <Animated.View entering={revealUp(200)}>
            <SocialAuth />
          </Animated.View>

          <Animated.View entering={FadeIn.delay(280)} className="mt-auto pb-4">
            <Text className="text-center text-text-secondary text-body">
              Already have an account?{" "}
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
