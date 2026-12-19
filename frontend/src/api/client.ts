import axios, { AxiosError, type InternalAxiosRequestConfig } from "axios";
import type { ApiError, QueryParams } from "../types";
import { tokens } from "./tokens";

const baseURL = import.meta.env.VITE_API_URL ?? "http://localhost:8000/api";

export const api = axios.create({ baseURL });

const PUBLIC_AUTH = ["/auth/login/", "/auth/register/", "/auth/refresh/"];
const isPublicAuth = (url?: string) => PUBLIC_AUTH.some((p) => url?.includes(p));

api.interceptors.request.use((config) => {
  const access = tokens.getAccess();
  if (access && !isPublicAuth(config.url)) config.headers.Authorization = `Bearer ${access}`;
  return config;
});

// On 401: try to refresh the access token once, then repeat the request.
let refreshing: Promise<string> | null = null;

api.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    const original = error.config as InternalAxiosRequestConfig & { _retry?: boolean };
    const refresh = tokens.getRefresh();

    if (error.response?.status !== 401 || original._retry || !refresh || isPublicAuth(original.url)) {
      return Promise.reject(error);
    }
    original._retry = true;

    try {
      refreshing ??= axios
        .post(`${baseURL}/auth/refresh/`, { refresh })
        .then((r) => {
          tokens.set(r.data.access, r.data.refresh);
          return r.data.access as string;
        })
        .finally(() => (refreshing = null));
      const access = await refreshing;
      original.headers.Authorization = `Bearer ${access}`;
      return api(original);
    } catch {
      tokens.clear();
      window.dispatchEvent(new Event("auth:logout"));
      delete original.headers.Authorization;
      return api(original);
    }
  },
);

/** Drop empty values so the URL/query stays clean. */
export function cleanParams(params: QueryParams = {}): QueryParams {
  return Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== ""));
}

const FIELD_NAMES: Record<string, string> = {
  username: "Имя пользователя",
  email: "Email",
  password: "Пароль",
  password_confirm: "Повтор пароля",
  name: "Название",
  text: "Текст",
  options: "Варианты",
  category: "Тема",
  question_id: "Вопрос",
  non_field_errors: "",
  detail: "",
};

function flatten(details: unknown): string[] {
  if (typeof details === "string") return [details];
  if (Array.isArray(details)) return details.flatMap(flatten);
  if (details && typeof details === "object") {
    return Object.entries(details).flatMap(([field, msgs]) => {
      const label = FIELD_NAMES[field] ?? field;
      return flatten(msgs).map((m) => (label ? `${label}: ${m}` : m));
    });
  }
  return [];
}

/** Turn any axios error into a readable message for the UI. */
export function getErrorMessage(err: unknown): string {
  if (axios.isAxiosError(err)) {
    const apiError = (err.response?.data as { error?: ApiError } | undefined)?.error;
    if (apiError?.details) return flatten(apiError.details).join("\n");
    if (apiError?.message) return apiError.message;
    if (!err.response) return "Сервер недоступен";
  }
  return "Что-то пошло не так";
}
