import type { Stats } from "../types";
import { api } from "./client";

export const statsApi = {
  async me(): Promise<Stats> {
    const { data } = await api.get<Stats>("/stats/me/");
    return data;
  },
};
