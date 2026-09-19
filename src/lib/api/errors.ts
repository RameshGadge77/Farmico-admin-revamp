import axios, { type AxiosError } from "axios";

import type { ApiErrorCode, NormalizedApiError } from "./types";

const fallbackMessages: Record<ApiErrorCode, string> = {
  BAD_REQUEST: "The request could not be processed.",
  UNAUTHORIZED: "Authentication is required.",
  FORBIDDEN: "You do not have permission to perform this action.",
  NOT_FOUND: "The requested resource was not found.",
  TIMEOUT: "The request timed out.",
  NETWORK_ERROR: "The server could not be reached.",
  SERVER_ERROR: "The server encountered an error.",
  UNKNOWN_ERROR: "Something went wrong.",
};

type ErrorPayload = {
  message?: unknown;
  error?: unknown;
  requestId?: unknown;
};

export class ApiError extends Error implements NormalizedApiError {
  code: ApiErrorCode;
  status?: number;
  requestId?: string;

  constructor(error: NormalizedApiError) {
    super(error.message);
    this.name = "ApiError";
    this.code = error.code;
    this.status = error.status;
    this.requestId = error.requestId;
  }
}

function getStatusCode(error: AxiosError) {
  return error.response?.status;
}

function getErrorCode(status?: number, axiosCode?: string): ApiErrorCode {
  if (axiosCode === "ECONNABORTED" || axiosCode === "ETIMEDOUT") {
    return "TIMEOUT";
  }

  if (!status) {
    return "NETWORK_ERROR";
  }

  if (status === 400 || status === 422) {
    return "BAD_REQUEST";
  }

  if (status === 401) {
    return "UNAUTHORIZED";
  }

  if (status === 403) {
    return "FORBIDDEN";
  }

  if (status === 404) {
    return "NOT_FOUND";
  }

  if (status === 409) {
    return "BAD_REQUEST";
  }

  if (status >= 500) {
    return "SERVER_ERROR";
  }

  return "UNKNOWN_ERROR";
}

function isErrorPayload(value: unknown): value is ErrorPayload {
  return Boolean(value) && typeof value === "object";
}

function firstString(value: unknown) {
  if (typeof value === "string" && value.trim()) {
    return value.trim();
  }

  if (Array.isArray(value)) {
    return value.find(
      (item): item is string => typeof item === "string" && Boolean(item.trim()),
    );
  }

  return undefined;
}

function getSafeBackendMessage(data: unknown) {
  if (!isErrorPayload(data)) {
    return undefined;
  }

  return firstString(data.message) ?? firstString(data.error);
}

function getRequestId(data: unknown, error: AxiosError) {
  if (isErrorPayload(data) && typeof data.requestId === "string") {
    return data.requestId;
  }

  const headerValue = error.response?.headers?.["x-request-id"];
  return typeof headerValue === "string" ? headerValue : undefined;
}

export function normalizeApiError(error: unknown): NormalizedApiError {
  if (!axios.isAxiosError(error)) {
    return {
      code: "UNKNOWN_ERROR",
      message: fallbackMessages.UNKNOWN_ERROR,
    };
  }

  const status = getStatusCode(error);
  const code = getErrorCode(status, error.code);
  const data = error.response?.data;

  return {
    code,
    message: getSafeBackendMessage(data) ?? fallbackMessages[code],
    status,
    requestId: getRequestId(data, error),
  };
}

export function toApiError(error: unknown) {
  return error instanceof ApiError ? error : new ApiError(normalizeApiError(error));
}
