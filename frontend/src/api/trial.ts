import type { PublicQuestion, TrialResult } from "../types";
import { api, cleanParams } from "./client";

export const trialApi = {
  async questions(category?: number | null, size = 10): Promise<PublicQuestion[]> {
    const { data } = await api.get<PublicQuestion[]>("/trial/questions/", { params: cleanParams({ category, size }) });
    return data;
  },
  async check(answers: { question: number; option: number }[]): Promise<TrialResult> {
    const { data } = await api.post<TrialResult>("/trial/check/", { answers });
    return data;
  },
};
