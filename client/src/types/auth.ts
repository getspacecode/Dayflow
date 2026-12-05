export interface AuthUser {
  id: number;
  name: string;
  email: string;
  email_verified_at: string | null;
  profile_photo_path: string | null;
}
export interface AuthResponse {
  message: string;
  user: AuthUser;
  token: string;
}

export interface ApiError {
  message?: string;
  errors?: Record<string, string[]>;
}
