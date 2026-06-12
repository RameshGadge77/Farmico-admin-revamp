import type { AxiosRequestConfig } from "axios";

export type AuthToken = string | null | undefined;

export type AuthTokenProvider = () => AuthToken | Promise<AuthToken>;

export type ApiRequestConfig = Omit<AxiosRequestConfig, "baseURL" | "url" | "method">;

export type ApiErrorCode =
  | "BAD_REQUEST"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "TIMEOUT"
  | "NETWORK_ERROR"
  | "SERVER_ERROR"
  | "UNKNOWN_ERROR";

export type NormalizedApiError = {
  code: ApiErrorCode;
  message: string;
  status?: number;
  requestId?: string;
};

export type PaginatedResponse<T> = {
  data: T[];
  total: number;
  page: number;
  limit: number;
};

export type ApiClient = {
  get<TResponse>(path: string, config?: ApiRequestConfig): Promise<TResponse>;
  post<TResponse, TBody = unknown>(
    path: string,
    body?: TBody,
    config?: ApiRequestConfig,
  ): Promise<TResponse>;
  put<TResponse, TBody = unknown>(
    path: string,
    body?: TBody,
    config?: ApiRequestConfig,
  ): Promise<TResponse>;
  patch<TResponse, TBody = unknown>(
    path: string,
    body?: TBody,
    config?: ApiRequestConfig,
  ): Promise<TResponse>;
  delete<TResponse>(path: string, config?: ApiRequestConfig): Promise<TResponse>;
};
