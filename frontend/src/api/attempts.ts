import type { Attempt, AttemptDetail, AttemptItem, AttemptMode, Paginated, QueryParams } from "../types";
import { api, cleanParams } from "./client";

export interface StartAttemptPayload {
  mode: AttemptMode;
  category?: number | null;
  collection?: number | null;
  size?: number;
}

export const attemptsApi = {
  async list(params: QueryParams = {}): Promise<Paginated<Attempt>> {
    const { data } = await api.get<Paginated<Attempt>>("/attempts/", { params: cleanParams(params) });
    return data;
  },
  async get(id: number): Promise<AttemptDetail> {
    const { data } = await api.get<AttemptDetail>(`/attempts/${id}/`);
    return data;
  },
  async start(payload: StartAttemptPayload): Promise<AttemptDetail> {
    const { data } = await api.post<AttemptDetail>("/attempts/", payload);
    return data;
  },
  async answer(id: number, question: number, option: number): Promise<AttemptItem> {
    const { data } = await api.post<AttemptItem>(`/attempts/${id}/answer/`, { question, option });
    return data;
  },
  async finish(id: number): Promise<AttemptDetail> {
    const { data } = await api.post<AttemptDetail>(`/attempts/${id}/finish/`);
    return data;
  },
  async remove(id: number): Promise<void> {
    await api.delete(`/attempts/${id}/`);
  },
};
