import type { Paginated, QueryParams, Question, QuestionPayload } from "../types";
import { api, cleanParams } from "./client";

export const questionsApi = {
  async list(params: QueryParams = {}): Promise<Paginated<Question>> {
    const { data } = await api.get<Paginated<Question>>("/questions/", { params: cleanParams(params) });
    return data;
  },
  async get(id: number): Promise<Question> {
    const { data } = await api.get<Question>(`/questions/${id}/`);
    return data;
  },
  async create(payload: QuestionPayload): Promise<Question> {
    const { data } = await api.post<Question>("/questions/", payload);
    return data;
  },
  async update(id: number, payload: Partial<QuestionPayload>): Promise<Question> {
    const { data } = await api.patch<Question>(`/questions/${id}/`, payload);
    return data;
  },
  async remove(id: number): Promise<void> {
    await api.delete(`/questions/${id}/`);
  },
  async mistakes(params: QueryParams = {}): Promise<Paginated<Question>> {
    const { data } = await api.get<Paginated<Question>>("/mistakes/", { params: cleanParams(params) });
    return data;
  },
};
