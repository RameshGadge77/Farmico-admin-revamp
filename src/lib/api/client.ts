import axios, {
  AxiosHeaders,
  type AxiosInstance,
  type InternalAxiosRequestConfig,
} from "axios";

import { env } from "@/env";
import { toApiError } from "./errors";
import type { ApiClient, ApiRequestConfig, AuthTokenProvider } from "./types";

const API_TIMEOUT_MS = 15_000;

let authTokenProvider: AuthTokenProvider | undefined;

export function setAuthTokenProvider(provider: AuthTokenProvider | undefined) {
  authTokenProvider = provider;
}

async function attachAuthToken(config: InternalAxiosRequestConfig) {
  const token = await authTokenProvider?.();

  if (token) {
    const headers = AxiosHeaders.from(config.headers);
    headers.set("Authorization", `Bearer ${token}`);
    config.headers = headers;
  }

  return config;
}

function createAxiosClient(): AxiosInstance {
  const client = axios.create({
    baseURL: env.NEXT_PUBLIC_API_URL,
    timeout: API_TIMEOUT_MS,
    headers: {
      Accept: "application/json",
    },
  });

  client.interceptors.request.use(attachAuthToken);
  client.interceptors.response.use(
    (response) => response,
    (error: unknown) => Promise.reject(toApiError(error)),
  );

  return client;
}

export const axiosClient = createAxiosClient();

export const apiClient: ApiClient = {
  async get<TResponse>(path: string, config?: ApiRequestConfig) {
    const response = await axiosClient.get<TResponse>(path, config);
    return response.data;
  },

  async post<TResponse, TBody = unknown>(
    path: string,
    body?: TBody,
    config?: ApiRequestConfig,
  ) {
    const response = await axiosClient.post<TResponse>(path, body, config);
    return response.data;
  },

  async put<TResponse, TBody = unknown>(
    path: string,
    body?: TBody,
    config?: ApiRequestConfig,
  ) {
    const response = await axiosClient.put<TResponse>(path, body, config);
    return response.data;
  },

  async patch<TResponse, TBody = unknown>(
    path: string,
    body?: TBody,
    config?: ApiRequestConfig,
  ) {
    const response = await axiosClient.patch<TResponse>(path, body, config);
    return response.data;
  },

  async delete<TResponse>(path: string, config?: ApiRequestConfig) {
    const response = await axiosClient.delete<TResponse>(path, config);
    return response.data;
  },
};
