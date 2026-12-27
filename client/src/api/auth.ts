import { gql } from "urql";
import * as SecureStore from "expo-secure-store";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  email_verified_at: string | null;
  profile_photo_path: string | null;
  profile_photo_url: string | null;
}

export interface AuthPayload {
  token: string;
  user: AuthUser;
}

export interface ApiError {
  message?: string;
  errors?: Record<string, string[]>;
}

export interface MeData {
  me: AuthUser | null;
}

export const MeDocument = gql`
  query Me {
    me {
      id
      name
      email
      email_verified_at
      profile_photo_path
      profile_photo_url
    }
  }
`;

export const UpdateProfileDocument = gql`
  mutation UpdateProfile(
    $name: String!
    $email: String!
    $profilePhotoBase64: String
    $profilePhotoMimeType: String
  ) {
    updateProfile(
      name: $name
      email: $email
      profilePhotoBase64: $profilePhotoBase64
      profilePhotoMimeType: $profilePhotoMimeType
    ) {
      id
      name
      email
      email_verified_at
      profile_photo_path
      profile_photo_url
    }
  }
`;

export type UpdateProfileVars = {
  name: string;
  email: string;
  profilePhotoBase64?: string | null;
  profilePhotoMimeType?: string | null;
};

export type UpdateProfileData = {
  updateProfile: AuthUser;
};

export const DeleteAccountDocument = gql`
  mutation DeleteAccount($password: String!) {
    deleteAccount(password: $password)
  }
`;

export const LogoutDocument = gql`
  mutation Logout {
    logout
  }
`;

let authTokenOverride: string | null = null;

export function setAuthTokenOverride(token: string | null) {
  authTokenOverride = token;
}

export function getAuthTokenOverride() {
  return authTokenOverride;
}

export async function saveSession(token: string) {
  await SecureStore.setItemAsync("auth_token", token);
}

export async function clearSession() {
  await SecureStore.deleteItemAsync("auth_token");
}

export async function getToken(): Promise<string | null> {
  return SecureStore.getItemAsync("auth_token");
}
