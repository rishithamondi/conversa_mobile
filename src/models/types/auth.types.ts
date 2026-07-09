export interface AuthResponse {
  access_token: string;
  token_type: string;
  api_key: string;
  expires_in?: number;
}

export interface ProfileResponse {
  user_id: number;
  email: string;
  api_key: string;
  login_time?: string;
  signout_time?: string;
  total_processing?: number;
  total_failed?: number;
  name?: string;
}
