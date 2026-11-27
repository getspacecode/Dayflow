import Input from "@/components/ui/Input";
import Text from "@/components/ui/Text";
import BackButton from "@/components/usefull/BackButton";
import { auth } from "@/data/firebase";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link, router } from "expo-router";
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  updateProfile,
} from "firebase/auth";
import { Lock, Mail, User } from "lucide-react-native";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import {
  Pressable,
  View,
  Keyboard,
  TouchableWithoutFeedback,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { z } from "zod";

const registerSchema = z.object({
  fullName: z.string().min(5, "Name must be at least 5 characters"),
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
  if (grade === 3) return "bg-lime-500";
  return "bg-success";
}

function getStrengthText(grade: number) {
  if (grade === 0) return { text: "", color: "text-text-secondary" };
  if (grade <= 2) return { text: "Weak password.", color: "text-danger" };
  if (grade === 3) return { text: "Good password.", color: "text-warning" };
  return { text: "Strong password.", color: "text-success" };
}

export default function Registration() {
  const [passGrade, setPassGrade] = useState<number>(0);
  const [isLoading, setIsLoading] = useState(false);
  const [firebaseError, setFirebaseError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
    defaultValues: { fullName: "", email: "", password: "" },
    mode: "onChange",
  });

  const currentPassword = watch("password");
  const strengthInfo = getStrengthText(passGrade);

  const onSubmit = async (data: RegisterForm) => {
    setIsLoading(true);
    setFirebaseError(null);

    try {
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        data.email,
        data.password,
      );

      if (userCredential.user) {
        await updateProfile(userCredential.user, {
          displayName: data.fullName,
        });

        // Key: Send Firebase verification email
        await sendEmailVerification(userCredential.user);
      }

      // After success, redirect to verify-email, but don't let them in yet
      router.replace({
        pathname: "/verify-email",
        params: { email: data.email },
      });
    } catch (error: any) {
      // ... your error handling logic remains unchanged
    } finally {
      setIsLoading(false);
    }
  };
  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
      <SafeAreaView className="bg-bg flex-1">
        <View className="p-4 flex-1">
          <BackButton />

          <View className="flex flex-col gap-2 mt-14">
            <Text className="font-extrabold text-4xl">Create your account</Text>
            <Text className="text-text-secondary text-lg">
              Your items stay private. No ads, ever.
            </Text>
          </View>

          {firebaseError && (
            <View className="mt-4 p-3 bg-danger/10 border border-danger rounded-md">
              <Text className="text-danger text-sm font-medium">
                {firebaseError}
              </Text>
            </View>
          )}

          <View className="mt-6 flex flex-col gap-4">
            <View>
              <Controller
                control={control}
                name="fullName"
                render={({ field: { onChange, value } }) => (
                  <Input
                    placeholder="Full Name"
                    icon={User}
                    value={value}
                    onChangeText={onChange}
                  />
                )}
              />
              {errors.fullName && (
                <Text className="text-danger text-sm mt-1 ml-2">
                  {errors.fullName.message}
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
                <Text className="text-danger text-sm mt-1 ml-2">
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
                        className={`flex-1 h-1.5 rounded-full ${getBarColor(
                          passGrade,
                          index,
                        )}`}
                      />
                    ))}
                  </View>
                  <Text className={`text-sm mt-2 ml-1 ${strengthInfo.color}`}>
                    {strengthInfo.text} {currentPassword.length} characters.
                  </Text>
                </View>
              )}

              {errors.password && currentPassword.length > 0 && (
                <Text className="text-danger text-sm mt-1 ml-2">
                  {errors.password.message}
                </Text>
              )}
            </View>

            {/* Submit Button with Loading State */}
            <Pressable
              onPress={() => handleSubmit(onSubmit)()}
              disabled={isLoading}
              className={`w-full py-3 rounded-md mt-2 flex-row justify-center items-center ${
                isLoading ? "bg-accent/70" : "bg-accent active:opacity-80"
              }`}
            >
              {isLoading ? (
                <ActivityIndicator color="#FFFFFF" className="mr-2" />
              ) : null}
              <Text className="text-center font-bold text-white">
                {isLoading ? "Creating..." : "Create account"}
              </Text>
            </Pressable>
          </View>

          <View className="mt-auto pb-4">
            <Text className="text-center text-text-secondary">
              Already have an account?{" "}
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
