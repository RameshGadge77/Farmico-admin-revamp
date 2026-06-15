import { z } from "zod";

import { apiClient } from "@/lib/api/client";

const mongoId = z.union([z.string(), z.number()]).transform(String);

const parameterScoreSchema = z
  .object({
    name: z.string().catch(""),
    weight: z.number().catch(0),
    score: z.number().catch(0),
  })
  .passthrough();

export const benchmarkDefinitionSchema = z
  .object({
    _id: mongoId.optional(),
    id: mongoId.optional(),
    commodityName: z.string().catch(""),
    commodityCode: z.string().catch(""),
    baseQualityScore: z.number().optional().catch(undefined),
    referenceImages: z.array(z.string()).optional().catch([]),
    referenceDocuments: z.array(z.string()).optional().catch([]),
    parameters: z
      .array(
        z
          .object({
            name: z.string().catch(""),
            weight: z.number().catch(0),
          })
          .passthrough(),
      )
      .optional()
      .catch([]),
    isActive: z.boolean().optional().catch(undefined),
  })
  .passthrough();

export const productListingAssessmentSchema = z
  .object({
    _id: mongoId,
    id: mongoId.optional(),
    productListingId: z.union([mongoId, z.object({ _id: mongoId }).passthrough()]),
    commodityCode: z.string().catch(""),
    parameterScores: z.array(parameterScoreSchema).optional().catch([]),
    gradeOutcome: z.string().optional().catch(undefined),
    inspectionDate: z.string().optional().catch(undefined),
    graderName: z.string().optional().catch(undefined),
    passFailFlag: z.boolean().optional().catch(undefined),
    photos: z.array(z.string()).optional().catch([]),
    notes: z.string().optional().catch(undefined),
    qualityScore: z.number().catch(0),
    benchmarkConfidence: z.number().catch(0),
    aiModel: z.string().optional().catch(undefined),
    status: z.string().optional().catch(undefined),
    source: z.string().optional().catch(undefined),
    createdAt: z.string().optional().catch(undefined),
  })
  .passthrough();

export const qualityCertificateSchema = z
  .object({
    _id: mongoId.optional(),
    id: mongoId.optional(),
    certificateNumber: z.string().catch(""),
    commodityCode: z.string().catch(""),
    qualityScore: z.number().catch(0),
    benchmarkConfidence: z.number().catch(0),
    issuedAt: z.string().catch(""),
    gradeOutcome: z.string().optional().catch(undefined),
    passFailFlag: z.boolean().optional().catch(undefined),
    graderName: z.string().optional().catch(undefined),
    inspectionDate: z.string().optional().catch(undefined),
    notes: z.string().optional().catch(undefined),
    photos: z.array(z.string()).optional().catch([]),
    commodityDetails: z.record(z.string(), z.unknown()).optional().catch({}),
    assessmentSummary: z.record(z.string(), z.unknown()).optional().catch({}),
  })
  .passthrough();

export type BenchmarkDefinition = z.infer<typeof benchmarkDefinitionSchema>;
export type ProductListingAssessment = z.infer<
  typeof productListingAssessmentSchema
>;
export type QualityCertificate = z.infer<typeof qualityCertificateSchema>;

type InspectionRecordInput = {
  inspectionDate: string;
  graderName: string;
  gradeOutcome: "A" | "B" | "C" | "REJECTED";
  passFailFlag: boolean;
  qualityScore?: number;
  photos?: string[];
  notes?: string;
};

function parseAssessmentList(response: unknown) {
  return z.array(productListingAssessmentSchema).parse(response);
}

export const benchmarkSuiteEndpoint = {
  async getBenchmark(commodityCode: string) {
    const response = await apiClient.get<unknown>(
      `/benchmark-suite/benchmarks/${encodeURIComponent(commodityCode)}`,
    );
    return benchmarkDefinitionSchema.parse(response);
  },

  async uploadListingImages(files: File[]) {
    const formData = new FormData();
    files.forEach((file) => formData.append("images", file));
    const response = await apiClient.post<unknown, FormData>(
      "/benchmark-suite/uploads/images",
      formData,
      { headers: { "Content-Type": "multipart/form-data" } },
    );
    return z.object({ images: z.array(z.string()) }).passthrough().parse(response);
  },

  async createProductListingInspectionRecord(
    productListingId: string,
    payload: InspectionRecordInput,
  ) {
    const response = await apiClient.post<
      unknown,
      InspectionRecordInput
    >(
      `/benchmark-suite/product-listings/${encodeURIComponent(
        productListingId,
      )}/inspection-records`,
      payload,
    );
    return z
      .object({
        message: z.string().catch("Inspection record saved."),
        assessment: productListingAssessmentSchema,
        certificate: qualityCertificateSchema.optional().nullable(),
      })
      .parse(response);
  },

  async listProductListingAssessments(params?: {
    commodityCode?: string;
    status?: string;
    productListingId?: string;
  }) {
    const response = await apiClient.get<unknown>(
      "/benchmark-suite/product-listings/assessments",
      { params },
    );
    return parseAssessmentList(response);
  },

  async generateProductListingCertificate(assessmentId: string) {
    const response = await apiClient.post<unknown>(
      `/benchmark-suite/product-listings/assessments/${encodeURIComponent(
        assessmentId,
      )}/certificate`,
    );
    return z
      .object({
        message: z.string().catch("Quality certificate generated."),
        certificate: qualityCertificateSchema,
      })
      .parse(response);
  },
};
