export interface UserRequest {
  dailyLimit: number;
}

export interface UserResponse {
  id: string;
  username: string;
  email: string;
  dailyLimit: number | null;
}
