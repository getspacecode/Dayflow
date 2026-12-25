import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { useMutation } from "urql";
import * as ImagePicker from "expo-image-picker";
import { Camera, Mail, User } from "lucide-react-native";

import ModalHeader from "@/components/ui/ModalHeader";
import ModalIndicator from "@/components/layout/ModalIndicator";
import Input from "@/components/ui/Input";
import Text from "@/components/ui/Text";
import ProfilePictureGenerator from "@/components/profile/ProfilePictureGenerator";
import { toast } from "@/components/ui/Toast";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { getColor } from "@/data/colors";
import {
  UpdateProfileData,
  UpdateProfileDocument,
  UpdateProfileVars,
} from "@/api/auth";

type PickedPhoto = {
  uri: string;
  base64: string;
  mimeType: string;
};

export default function EditProfileScreen() {
  const { user, refreshUser } = useAuth();
  const { isDark } = useTheme();
  const secondary = getColor("textSecondary", isDark);
  const [name, setName] = useState(user?.name ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [photo, setPhoto] = useState<PickedPhoto | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [{ fetching }, updateProfile] = useMutation<
    UpdateProfileData,
    UpdateProfileVars
  >(UpdateProfileDocument);

  const pickPhoto = async () => {
    const permission =
      await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      toast("Photo library permission is required");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
      base64: true,
    });
    if (result.canceled || !result.assets[0]) return;
    const asset = result.assets[0];
    if (!asset.base64) {
      toast("Could not read the selected photo");
      return;
    }
    setPhoto({
      uri: asset.uri,
      base64: asset.base64,
      mimeType: asset.mimeType ?? "image/jpeg",
    });
  };

  const handleSave = async () => {
    if (!user) return;
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    if (!trimmedName || !trimmedEmail) return;

    setErrorMessage(null);
    const result = await updateProfile({
      name: trimmedName,
      email: trimmedEmail,
      profilePhotoBase64: photo?.base64 ?? null,
      profilePhotoMimeType: photo?.mimeType ?? null,
    });
    if (result.error || !result.data?.updateProfile) {
      setErrorMessage(result.error?.message ?? "Could not update profile.");
      return;
    }

    const emailChanged =
      trimmedEmail.toLowerCase() !== user.email.toLowerCase();
    await refreshUser();
    toast(emailChanged ? "Check your inbox to verify the new email" : "Profile updated");
    router.back();
  };

  if (!user) {
    return (
      <SafeAreaView className="flex-1 bg-bg items-center justify-center">
        <ActivityIndicator />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-bg">
      {Platform.OS !== "ios" && <ModalIndicator />}
      <ModalHeader
        title="Edit profile"
        onSave={handleSave}
        onCancel={() => router.back()}
        isSaving={fetching}
        disabled={
          !name.trim() ||
          !email.trim() ||
          (name.trim() === user.name &&
            email.trim() === user.email &&
            !photo)
        }
      />
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        className="flex-1"
      >
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {errorMessage ? (
            <Text className="text-danger text-caption mb-4">
              {errorMessage}
            </Text>
          ) : null}

          <View className="items-center mt-4">
            <ProfilePictureGenerator
              name={name || user.name}
              photoUrl={photo?.uri ?? user.profile_photo_url}
              size={96}
            />
            <Pressable
              onPress={pickPhoto}
              className="mt-4 flex-row items-center gap-2 h-10 px-4 rounded-pill bg-surface border border-border active:opacity-60"
            >
              <Camera size={18} color={secondary} />
              <Text weight="semibold" className="text-body text-text-primary">
                Change photo
              </Text>
            </Pressable>
          </View>

          <View className="mt-7 gap-3">
            <Text
              weight="semibold"
              className="text-caption text-text-secondary"
            >
              Name
            </Text>
            <Input
              icon={User}
              placeholder="Your name"
              value={name}
              onChangeText={setName}
              autoCapitalize="words"
              maxLength={30}
            />

            <Text
              weight="semibold"
              className="text-caption text-text-secondary mt-2"
            >
              Email
            </Text>
            <Input
              icon={Mail}
              placeholder="Your email"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
              autoComplete="email"
            />
            {email.trim().toLowerCase() !== user.email.toLowerCase() ? (
              <Text className="text-caption text-text-secondary">
                Changing your email requires verifying the new address.
              </Text>
            ) : null}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
