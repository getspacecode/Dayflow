import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  View,
} from "react-native";
import { CloudDownload, CloudUpload, Lock, Mail, User } from "lucide-react-native";
import Input from "@/components/ui/Input";
import Text from "@/components/ui/Text";
import { toast } from "@/components/ui/Toast";
import { useAuth } from "@/context/AuthContext";
import { authenticateAndSync } from "@/local/sync";

export type SyncMode = "backup" | "restore";

export default function BackupSheet({
  visible,
  mode,
  onClose,
}: {
  visible: boolean;
  mode: SyncMode;
  onClose: () => void;
}) {
  const { refreshUser } = useAuth();
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const close = () => {
    if (loading) return;
    setError(null);
    setPassword("");
    onClose();
  };

  const submit = async () => {
    const cleanEmail = email.trim();
    if (authMode === "register" && !name.trim()) {
      setError("Please enter your name.");
      return;
    }
    if (!cleanEmail || !password) {
      setError("Please enter your email and password.");
      return;
    }
    if (authMode === "register" && password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    setError(null);
    setLoading(true);
    try {
      await authenticateAndSync(
        authMode,
        { name: name.trim(), email: cleanEmail, password },
        mode,
      );
      await refreshUser();
      toast(mode === "backup" ? "Backup complete" : "Restore complete");
      setPassword("");
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  const isBackup = mode === "backup";

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={close}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        className="flex-1"
      >
        <Pressable
          onPress={close}
          className="flex-1 bg-overlay items-center justify-center px-6"
        >
          <Pressable
            onPress={(event) => event.stopPropagation()}
            className="w-full bg-surface rounded-sheet p-6"
          >
            <View className="items-center">
              <View
                className="w-16 h-16 rounded-pill items-center justify-center mb-4 bg-accent/15"
              >
                {isBackup ? (
                  <CloudUpload size={28} color="#6366F1" />
                ) : (
                  <CloudDownload size={28} color="#6366F1" />
                )}
              </View>
              <Text weight="semibold" className="text-h1 text-text-primary">
                {isBackup ? "Back up to account" : "Restore from account"}
              </Text>
              <Text className="text-text-secondary text-body text-center mt-2">
                {isBackup
                  ? "Sync your local data to your Dayflow account."
                  : "Replace local data with your cloud backup."}
              </Text>
            </View>

            {error ? (
              <View className="mt-4 p-3 bg-danger/10 border border-danger rounded-card">
                <Text weight="medium" className="text-danger text-caption">
                  {error}
                </Text>
              </View>
            ) : null}

            <View className="mt-5 gap-3">
              {authMode === "register" ? (
                <Input
                  icon={User}
                  placeholder="Full name"
                  value={name}
                  onChangeText={setName}
                />
              ) : null}
              <Input
                icon={Mail}
                placeholder="Email"
                keyboardType="email-address"
                autoCapitalize="none"
                value={email}
                onChangeText={setEmail}
              />
              <Input
                icon={Lock}
                placeholder="Password"
                isPassword
                autoCapitalize="none"
                value={password}
                onChangeText={setPassword}
              />
            </View>

            <Pressable
              onPress={submit}
              disabled={loading}
              className={`w-full mt-5 h-14 rounded-card flex-row justify-center items-center ${
                loading ? "bg-accent/70" : "bg-accent active:opacity-80"
              }`}
            >
              {loading ? (
                <ActivityIndicator color="#FFFFFF" className="mr-2" />
              ) : null}
              <Text weight="semibold" className="text-on-accent text-body">
                {loading
                  ? "Syncing..."
                  : authMode === "login"
                    ? "Log in and continue"
                    : "Create account and continue"}
              </Text>
            </Pressable>

            <Pressable
              onPress={() =>
                setAuthMode((current) =>
                  current === "login" ? "register" : "login",
                )
              }
              disabled={loading}
              className="mt-4 items-center py-2"
            >
              <Text className="text-text-secondary text-body">
                {authMode === "login"
                  ? "No account? Create one"
                  : "Already have an account? Log in"}
              </Text>
            </Pressable>

            <Pressable
              onPress={close}
              disabled={loading}
              className="mt-1 h-12 rounded-card border border-border items-center justify-center active:opacity-60"
            >
              <Text weight="semibold" className="text-body text-text-primary">
                Cancel
              </Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
}
