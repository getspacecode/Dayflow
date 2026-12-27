import { useState } from "react";
import { Pressable, View } from "react-native";
import { router } from "expo-router";
import { Mail, Lock, User } from "lucide-react-native";
import Text from "@/components/ui/Text";
import Input from "@/components/ui/Input";
import { Button, ErrorBanner, Screen } from "@/components/vcs/VcsUI";
import { registerCloud, signInCloud } from "@/vcs/service";

export default function VersionControlSignIn() {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    setError(null);
    if (!email.trim() || !password) {
      setError("Enter your email and password.");
      return;
    }
    if (mode === "register" && (!name.trim() || password.length < 8)) {
      setError("Enter your name and use at least 8 characters for your password.");
      return;
    }
    if (mode === "register" && password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    setBusy(true);
    try {
      if (mode === "login") {
        await signInCloud(email, password);
      } else {
        await registerCloud(name, email, password, confirm);
      }
      router.replace("/(tabs)/profile/version-control/cloud" as any);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to continue.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen title={mode === "login" ? "Sign in" : "Create account"} back>
      <Text className="text-body text-text-secondary mt-2">
        Signing in only enables optional cloud sync. Your Dayflow data stays local
        until you connect a workspace.
      </Text>

      <View className="mt-6 gap-3">
        {mode === "register" ? (
          <Input
            icon={User}
            placeholder="Your name"
            value={name}
            onChangeText={setName}
            autoCapitalize="words"
            autoComplete="name"
          />
        ) : null}
        <Input
          icon={Mail}
          placeholder="Email"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
        />
        <Input
          icon={Lock}
          placeholder="Password"
          value={password}
          onChangeText={setPassword}
          isPassword
          autoCapitalize="none"
          autoComplete={mode === "login" ? "current-password" : "new-password"}
        />
        {mode === "register" ? (
          <Input
            icon={Lock}
            placeholder="Confirm password"
            value={confirm}
            onChangeText={setConfirm}
            isPassword
            autoCapitalize="none"
          />
        ) : null}
      </View>

      <ErrorBanner message={error} />

      <Button
        label={mode === "login" ? "Sign in" : "Create account"}
        loading={busy}
        onPress={submit}
        className="mt-6"
      />
      <Pressable
        onPress={() => {
          setMode(mode === "login" ? "register" : "login");
          setError(null);
        }}
        className="py-4 items-center"
      >
        <Text className="text-caption text-text-secondary">
          {mode === "login" ? "New to Dayflow Cloud? " : "Already have an account? "}
          <Text weight="semibold" className="text-accent">
            {mode === "login" ? "Create an account" : "Sign in"}
          </Text>
        </Text>
      </Pressable>
    </Screen>
  );
}
