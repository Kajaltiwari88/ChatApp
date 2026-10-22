import { api } from "./api";

export interface ChatUser {
  _id: string;
  name: string;
  email: string;
}

export const getAllUsers = async (): Promise<ChatUser[]> => {
  const res = await api.get("/users");
  return res?.data?.users;
};

export const getUserById = async (userId: string): Promise<ChatUser[]> => {
  const res = await api.get(`/users/${userId}`);
  return res?.data?.user;
};
