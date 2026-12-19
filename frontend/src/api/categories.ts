import type { Category, Paginated, QueryParams } from "../types";
import { api, cleanParams } from "./client";

export const categoriesApi = {
  async list(params: QueryParams = {}): Promise<Paginated<Category>> {
    const { data } = await api.get<Paginated<Category>>("/categories/", { params: cleanParams(params) });
    return data;
  },
  /** All categories for selects (small table, one big page). */
  async all(): Promise<Category[]> {
    return (await categoriesApi.list({ page_size: 100 })).results;
  },
  async create(payload: Pick<Category, "name" | "description">): Promise<Category> {
    const { data } = await api.post<Category>("/categories/", payload);
    return data;
  },
  async update(id: number, payload: Partial<Pick<Category, "name" | "description">>): Promise<Category> {
    const { data } = await api.patch<Category>(`/categories/${id}/`, payload);
    return data;
  },
  async remove(id: number): Promise<void> {
    await api.delete(`/categories/${id}/`);
  },
};
