import type { Paginated, QueryParams, SavedQuestion } from "../types";
import { api, cleanParams } from "./client";

export const savedApi = {
  async list(params: QueryParams = {}): Promise<Paginated<SavedQuestion>> {
    const { data } = await api.get<Paginated<SavedQuestion>>("/saved/", { params: cleanParams(params) });
    return data;
  },
  async create(questionId: number, note = ""): Promise<SavedQuestion> {
    const { data } = await api.post<SavedQuestion>("/saved/", { question_id: questionId, note });
    return data;
  },
  async updateNote(id: number, note: string): Promise<SavedQuestion> {
    const { data } = await api.patch<SavedQuestion>(`/saved/${id}/`, { note });
    return data;
  },
  async remove(id: number): Promise<void> {
    await api.delete(`/saved/${id}/`);
  },
};
