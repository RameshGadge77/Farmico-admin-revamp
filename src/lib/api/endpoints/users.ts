import { z } from "zod";

import { apiClient, axiosClient } from "@/lib/api/client";
import {
  ADMIN_LIST_PARAMS,
  mutationResponseSchema,
  parseApiList,
} from "@/lib/api/schemas";

export const bulkUploadResponseSchema = z.object({
  totalProcessed: z.number().catch(0),
  successful: z.number().catch(0),
  failed: z.number().catch(0),
  errors: z
    .array(
      z.object({
        row: z.number().optional(),
        email: z.string().optional(),
        error: z.string().optional(),
      }),
    )
    .catch([]),
  createdUsers: z
    .array(
      z
        .object({
          name: z.string().optional(),
          email: z.string().optional(),
          role: z.string().optional(),
          companyName: z.string().optional(),
        })
        .passthrough(),
    )
    .catch([]),
});

export type BulkUploadResponse = z.infer<typeof bulkUploadResponseSchema>;

const userObjectSchema = z.object({
  id: z.union([z.string(), z.number()]).transform(String),
  _id: z.union([z.string(), z.number()]).transform(String).optional(),
  name: z.string().catch("Unnamed user"),
  email: z.string().catch(""),
  phone: z.string().optional().catch(undefined),
  role: z.enum(["user", "admin", "super_admin"]).catch("user"),
  status: z
    .enum(["pending", "approved", "rejected", "active", "inactive"])
    .catch("pending"),
  rejectionReason: z.string().optional().catch(undefined),
  activeLicense: z.unknown().optional(),
  licenses: z.unknown().optional(),
  activeFund: z.unknown().optional(),
  fundDetails: z.unknown().optional(),
});

function normalizeMongoId(value: unknown) {
  if (value && typeof value === "object") {
    const record = value as { id?: unknown; _id?: unknown };
    return { ...record, id: record.id ?? record._id };
  }
  return value;
}

function titleCase(value: string) {
  return value
    .split(/[\s_-]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
}

function formatLicenseType(value: string) {
  const licenseLabels: Record<string, string> = {
    basic: "Buyer",
    premium: "Seller",
    enterprise: "Buyer + Seller",
    broker: "Broker",
  };

  return licenseLabels[value.toLowerCase()] ?? titleCase(value);
}

function getObject(value: unknown): Record<string, unknown> | undefined {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return undefined;
}

function getLicenseText(record: {
  activeLicense?: unknown;
  licenses?: unknown;
}) {
  const license = getActiveLicense(record);

  if (!license) {
    return "No license";
  }

  const type = typeof license.type === "string" ? formatLicenseType(license.type) : "License";
  const status = typeof license.status === "string" ? titleCase(license.status) : undefined;

  return status ? `${type} (${status})` : type;
}

function getActiveLicense(record: {
  activeLicense?: unknown;
  licenses?: unknown;
}) {
  const activeLicense = getObject(record.activeLicense);
  const licenses = Array.isArray(record.licenses)
    ? record.licenses.map(getObject).filter(Boolean)
    : [];

  return (
    activeLicense ??
    licenses.find((item) => String(item?.status ?? "").toLowerCase() === "active") ??
    licenses[0]
  );
}

function getLicenseCategory(record: {
  activeLicense?: unknown;
  licenses?: unknown;
}) {
  const license = getActiveLicense(record);
  const type = typeof license?.type === "string" ? license.type.toLowerCase() : "";

  if (type === "basic") {
    return "buyer";
  }
  if (type === "premium") {
    return "seller";
  }
  if (type === "enterprise") {
    return "buyer_seller";
  }
  if (type === "broker") {
    return "broker";
  }

  return "";
}

function getAvailableFunds(record: {
  activeFund?: unknown;
  fundDetails?: unknown;
  availableFunds?: unknown;
}) {
  const fund =
    getObject(record.fundDetails) ??
    getObject(record.activeFund) ??
    getObject(record);
  const amount = fund?.availableFunds;

  if (typeof amount === "number" && Number.isFinite(amount)) {
    return amount;
  }

  if (typeof amount === "string") {
    const parsed = Number(amount);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  return 0;
}

function withLicenseFields<T extends {
  activeLicense?: unknown;
  licenses?: unknown;
  activeFund?: unknown;
  fundDetails?: unknown;
  availableFunds?: unknown;
}>(record: T) {
  const active = getActiveLicense(record);
  const licenseTypeRaw =
    typeof active?.type === "string" ? active.type.toLowerCase() : "";
  const licenseType =
    licenseTypeRaw === "basic" ||
    licenseTypeRaw === "premium" ||
    licenseTypeRaw === "enterprise" ||
    licenseTypeRaw === "broker"
      ? licenseTypeRaw
      : "";

  return {
    ...record,
    license: getLicenseText(record),
    licenseCategory: getLicenseCategory(record),
    licenseType,
    availableFunds: getAvailableFunds(record),
  };
}

export const userSchema = z.preprocess(
  normalizeMongoId,
  userObjectSchema.passthrough(),
).transform((record) => withLicenseFields(record));

export const pendingUserSchema = z.preprocess(
  normalizeMongoId,
  userObjectSchema
    .extend({
      submittedAt: z.string().optional().catch(undefined),
      companyName: z.string().optional().catch(undefined),
      companyType: z.string().optional().catch(undefined),
      designation: z.string().optional().catch(undefined),
      dateOfBirth: z.string().optional().catch(undefined),
      createdAt: z.string().optional().catch(undefined),
      updatedAt: z.string().optional().catch(undefined),
      aadhaar: z.unknown().optional(),
      pan: z.unknown().optional(),
      gst: z.unknown().optional(),
      addresses: z.array(z.unknown()).optional().catch([]),
      defaultAddress: z.unknown().optional(),
    })
    .passthrough(),
);

export const userDetailSchema = z.preprocess(
  normalizeMongoId,
  userObjectSchema
    .extend({
      companyName: z.string().optional().catch(undefined),
      companyType: z.string().optional().catch(undefined),
      designation: z.string().optional().catch(undefined),
      dateOfBirth: z.string().optional().catch(undefined),
      createdAt: z.string().optional().catch(undefined),
      updatedAt: z.string().optional().catch(undefined),
      aadhaar: z.unknown().optional(),
      pan: z.unknown().optional(),
      gst: z.unknown().optional(),
      addresses: z.array(z.unknown()).optional().catch([]),
      defaultAddress: z.unknown().optional(),
      approvedBy: z.unknown().optional(),
    })
    .passthrough(),
).transform((record) => withLicenseFields(record));

export const fundRequestSchema = z
  .preprocess((value) => {
    if (value && typeof value === "object") {
      const record = value as {
        id?: unknown
        _id?: unknown
        userId?: unknown
        requestedAmount?: unknown
        amount?: unknown
        allottedAmount?: unknown
      }
      const rawUserId = record.userId
      const normalizedUserId =
        rawUserId == null
          ? undefined
          : typeof rawUserId === "number"
            ? String(rawUserId)
            : rawUserId

      const toNumber = (value: unknown) => {
        if (value == null || value === "") return undefined
        const parsed = Number(value)
        return Number.isFinite(parsed) ? parsed : undefined
      }

      return {
        ...record,
        id: record.id ?? record._id,
        userId: normalizedUserId,
        requestedAmount: toNumber(record.requestedAmount),
        amount: toNumber(record.amount),
        allottedAmount: toNumber(record.allottedAmount),
      }
    }
    return value
  }, z.object({
    id: z.union([z.string(), z.number()]).transform(String),
    _id: z.union([z.string(), z.number()]).transform(String).optional(),
    userId: z
      .union([
        z.string(),
        z.number().transform(String),
        z
          .object({
            _id: z.union([z.string(), z.number()]).transform(String).optional(),
            id: z.union([z.string(), z.number()]).transform(String).optional(),
            name: z.string().nullish(),
            email: z.string().nullish(),
          })
          .passthrough(),
      ])
      .nullish(),
    user: z.string().optional(),
    requestedAmount: z.number().nullish(),
    allottedAmount: z.number().nullish(),
    amount: z.number().nullish(),
    status: z.string().catch("PENDING"),
  }).passthrough())
  .transform((value) => {
    const populatedUser =
      typeof value.userId === "object" && value.userId
        ? [value.userId.name, value.userId.email].filter(Boolean).join(" - ")
        : undefined

    return {
      ...value,
      user:
        value.user ||
        populatedUser ||
        (typeof value.userId === "string" ? value.userId : "Unknown user"),
      amount: value.amount ?? value.requestedAmount ?? 0,
    }
  })

export const userInputSchema = z.object({
  name: z.string().min(2, "User name is required."),
  email: z
    .union([z.literal(""), z.email("Enter a valid email.")])
    .optional()
    .default(""),
  phone: z.string().optional().or(z.literal("")),
  password: z
    .string()
    .min(6, "Password must be at least 6 characters.")
    .optional()
    .or(z.literal("")),
  /** Marketplace role (maps to license type). */
  licenseType: z
    .enum(["basic", "premium", "enterprise", "broker"])
    .optional()
    .or(z.literal("")),
  role: z.enum(["user", "admin", "super_admin"]).default("user"),
  status: z.enum(["pending", "approved", "rejected", "active", "inactive"]).default("pending"),
});


export type UserRecord = z.infer<typeof userSchema>;
export type UserDetail = z.infer<typeof userDetailSchema>;
export type UserInput = z.infer<typeof userInputSchema>;
export type PendingUser = z.infer<typeof pendingUserSchema>;
export type FundRequest = z.infer<typeof fundRequestSchema>;

const leadFormUserSchema = z
  .object({
    _id: z.union([z.string(), z.number()]).transform(String).optional(),
    id: z.union([z.string(), z.number()]).transform(String).optional(),
    name: z.string().optional(),
    fullName: z.string().optional(),
    email: z.string().optional(),
    phone: z.string().optional(),
  })
  .passthrough();

export const fundLeadFormSchema = z
  .preprocess((value) => {
    if (value && typeof value === "object") {
      const record = value as { id?: unknown; _id?: unknown };
      return { ...record, id: record.id ?? record._id };
    }
    return value;
  }, z.object({
    id: z.union([z.string(), z.number()]).transform(String),
    _id: z.union([z.string(), z.number()]).transform(String).optional(),
    userId: z.union([z.string(), leadFormUserSchema]).nullable().optional(),
    name: z.string().catch("Unnamed lead"),
    phoneNumber: z.string().catch(""),
    email: z.string().catch(""),
    city: z.string().optional().catch(undefined),
    productsInterested: z.array(z.string()).optional().catch([]),
    interestedInTradeFinance: z.boolean().nullable().optional(),
    description: z.string().optional().catch(undefined),
    requestType: z.string().optional().catch(undefined),
    productLabel: z.string().optional().catch(undefined),
    location: z.string().optional().catch(undefined),
    createdAt: z.string().optional().catch(undefined),
    updatedAt: z.string().optional().catch(undefined),
  }).passthrough())
  .transform((value) => {
    const user =
      typeof value.userId === "object" && value.userId
        ? [
            value.userId.name ?? value.userId.fullName,
            value.userId.email,
            value.userId.phone,
          ]
            .filter(Boolean)
            .join(" - ")
        : undefined;

    return {
      ...value,
      user: user || (value.userId ? String(value.userId) : "Anonymous"),
    };
  });

const fundLeadFormsResponseSchema = z.object({
  leads: z.array(fundLeadFormSchema),
  pagination: z
    .object({
      page: z.number().catch(1),
      limit: z.number().catch(20),
      total: z.number().catch(0),
      totalPages: z.number().catch(1),
    })
    .catch({
      page: 1,
      limit: 20,
      total: 0,
      totalPages: 1,
    }),
});

export type FundLeadForm = z.infer<typeof fundLeadFormSchema>;

export const usersEndpoint = {
  async list() {
    const response = await apiClient.get<unknown>("/users", {
      params: ADMIN_LIST_PARAMS,
    });
    return parseApiList(userSchema, response);
  },
  async get(id: string) {
    const response = await apiClient.get<unknown>(
      `/users/${encodeURIComponent(id)}`,
    );
    return userDetailSchema.parse(response);
  },
  async create(payload: UserInput) {
    const body = {
      name: payload.name,
      email: payload.email || undefined,
      phone: payload.phone || undefined,
      password: payload.password || undefined,
      role: payload.role,
      ...(payload.licenseType
        ? { licenseType: payload.licenseType }
        : {}),
    };
    const response = await apiClient.post<unknown, typeof body>("/users", body);
    return mutationResponseSchema.parse(response);
  },
  async update(id: string, payload: Partial<UserInput>) {
    const body = {
      ...(payload.name !== undefined ? { name: payload.name } : {}),
      ...(payload.email !== undefined ? { email: payload.email || undefined } : {}),
      ...(payload.phone !== undefined ? { phone: payload.phone || "" } : {}),
      ...(payload.password ? { password: payload.password } : {}),
      ...(payload.licenseType
        ? { licenseType: payload.licenseType }
        : {}),
      ...(payload.role !== undefined ? { role: payload.role } : {}),
    };
    const response = await apiClient.put<unknown, typeof body>(
      `/users/${encodeURIComponent(id)}`,
      body,
    );
    return mutationResponseSchema.passthrough().parse(response);
  },
  async remove(id: string) {
    const response = await apiClient.delete<unknown>(`/users/${encodeURIComponent(id)}`);
    return mutationResponseSchema.parse(response);
  },
  async ban(id: string) {
    const response = await apiClient.post<unknown, { reason: string }>(
      `/users/${encodeURIComponent(id)}/ban`,
      { reason: "Banned by admin" },
    );
    return mutationResponseSchema.parse(response);
  },
  async unban(id: string) {
    const response = await apiClient.post<unknown>(
      `/users/${encodeURIComponent(id)}/unban`,
    );
    return mutationResponseSchema.parse(response);
  },
  async bulkUpload(file: File) {
    const formData = new FormData();
    formData.append("csvFile", file);
    const response = await axiosClient.post<unknown>(
      "/users/bulk-upload",
      formData,
      {
        headers: { "Content-Type": "multipart/form-data" },
        // Bulk import can take minutes for large CSVs (bcrypt + license grants).
        timeout: 5 * 60 * 1000,
      },
    );
    return bulkUploadResponseSchema.parse(response.data);
  },
};

export const pendingUsersEndpoint = {
  async list() {
    const response = await apiClient.get<unknown>("/users/pending");
    return parseApiList(pendingUserSchema, response);
  },
  async approve(id: string) {
    const response = await apiClient.put<unknown, { status: "approved" }>(
      `/users/${encodeURIComponent(id)}/approve`,
      { status: "approved" },
    );
    return mutationResponseSchema.parse(response);
  },
  async reject(id: string, reason: string) {
    const response = await apiClient.put<
      unknown,
      { status: "rejected"; rejectionReason: string }
    >(
      `/users/${encodeURIComponent(id)}/approve`,
      { status: "rejected", rejectionReason: reason },
    );
    return mutationResponseSchema.parse(response);
  },
};

export const fundsEndpoint = {
  async list() {
    const response = await apiClient.get<unknown>("/funds/requests/pending");
    return parseApiList(fundRequestSchema, response);
  },
  async approve(id: string, allottedAmount?: number) {
    const response = await apiClient.post<
      unknown,
      { requestId: string; action: "APPROVED"; allottedAmount?: number }
    >(
      "/funds/requests/process",
      {
        requestId: id,
        action: "APPROVED",
        ...(allottedAmount !== undefined ? { allottedAmount } : {}),
      },
    );
    return mutationResponseSchema.parse(response);
  },
  async reject(id: string, reason: string) {
    const response = await apiClient.post<
      unknown,
      { requestId: string; action: "REJECTED"; adminComments: string }
    >(
      "/funds/requests/process",
      { requestId: id, action: "REJECTED", adminComments: reason },
    );
    return mutationResponseSchema.parse(response);
  },
};

export const fundLeadFormsEndpoint = {
  async list({
    page = 1,
    limit = 20,
    search = "",
  }: {
    page?: number;
    limit?: number;
    search?: string;
  }) {
    const response = await apiClient.get<unknown>("/funds/lead-form/admin", {
      params: { page, limit, search: search.trim() || undefined },
    });
    return fundLeadFormsResponseSchema.parse(response);
  },
};
