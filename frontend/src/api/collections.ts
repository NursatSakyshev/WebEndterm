import type { Collection, CollectionDetail, Paginated, QueryParams } from "../types";
import { api, cleanParams } from "./client";

type CollectionPayload = Pick<Collection, "name" | "description">;

export const collectionsApi = {
  async list(params: QueryParams = {}): Promise<Paginated<Collection>> {
    const { data } = await api.get<Paginated<Collection>>("/collections/", { params: cleanParams(params) });
    return data;
  },
  async all(): Promise<Collection[]> {
    return (await collectionsApi.list({ page_size: 100, ordering: "name" })).results;
  },
  async get(id: number): Promise<CollectionDetail> {
    const { data } = await api.get<CollectionDetail>(`/collections/${id}/`);
    return data;
  },
  async create(payload: CollectionPayload): Promise<Collection> {
    const { data } = await api.post<Collection>("/collections/", payload);
    return data;
  },
  async update(id: number, payload: Partial<CollectionPayload>): Promise<Collection> {
    const { data } = await api.patch<Collection>(`/collections/${id}/`, payload);
    return data;
  },
  async remove(id: number): Promise<void> {
    await api.delete(`/collections/${id}/`);
  },
  async addQuestion(id: number, questionId: number): Promise<void> {
    await api.post(`/collections/${id}/questions/`, { question: questionId });
  },
  async removeQuestion(id: number, questionId: number): Promise<void> {
    await api.delete(`/collections/${id}/questions/${questionId}/`);
  },
};
