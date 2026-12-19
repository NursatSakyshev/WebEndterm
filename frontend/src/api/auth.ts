import type { User } from "../types";
import { api } from "./client";
import { tokens } from "./tokens";

export interface RegisterPayload {
  username: string;
  email: string;
  password: string;
  password_confirm: string;
}

export const authApi = {
  async register(payload: RegisterPayload): Promise<User> {
    const { data } = await api.post("/auth/register/", payload);
    tokens.set(data.access, data.refresh);
    return data.user;
  },

  async login(username: string, password: string): Promise<User> {
    const { data } = await api.post("/auth/login/", { username, password });
    tokens.set(data.access, data.refresh);
    return authApi.me();
  },

  async logout(): Promise<void> {
    const refresh = tokens.getRefresh();
    try {
      if (refresh) await api.post("/auth/logout/", { refresh });
    } finally {
      tokens.clear();
    }
  },

  async me(): Promise<User> {
    const { data } = await api.get<User>("/auth/me/");
    return data;
  },

  async updateMe(payload: Partial<Pick<User, "email" | "first_name" | "last_name">>): Promise<User> {
    const { data } = await api.patch<User>("/auth/me/", payload);
    return data;
  },

  async deleteMe(): Promise<void> {
    await api.delete("/auth/me/");
    tokens.clear();
  },

  hasSession: () => Boolean(tokens.getAccess()),
};
