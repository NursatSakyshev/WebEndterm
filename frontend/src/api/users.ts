import type { AdminUser, Paginated, QueryParams, Role } from "../types";
import { api, cleanParams } from "./client";

export const usersApi = {
  async list(params: QueryParams = {}): Promise<Paginated<AdminUser>> {
    const { data } = await api.get<Paginated<AdminUser>>("/users/", { params: cleanParams(params) });
    return data;
  },
  async update(id: number, payload: { role?: Role; is_active?: boolean }): Promise<AdminUser> {
    const { data } = await api.patch<AdminUser>(`/users/${id}/`, payload);
    return data;
  },
};
