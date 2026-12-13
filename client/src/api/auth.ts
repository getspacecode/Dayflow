import { gql } from "urql";
import * as SecureStore from "expo-secure-store";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  email_verified_at: string | null;
  profile_photo_path: string | null;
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
    }
  }
`;

export const LogoutDocument = gql`
  mutation Logout {
    logout
  }
`;

export async function saveSession(token: string) {
  await SecureStore.setItemAsync("auth_token", token);
}

export async function clearSession() {
  await SecureStore.deleteItemAsync("auth_token");
}

export async function getToken(): Promise<string | null> {
  return SecureStore.getItemAsync("auth_token");
}
