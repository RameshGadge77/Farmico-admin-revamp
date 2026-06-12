import { z } from "zod";

const mb = 1024 * 1024;

export type UploadConstraint = {
  label: string;
  maxFiles: number;
  maxSizeBytes: number;
  mimeTypes: string[];
  extensions: string[];
};

export const uploadConstraints = {
  images: {
    label: "Images",
    maxFiles: 6,
    maxSizeBytes: 5 * mb,
    mimeTypes: ["image/jpeg", "image/png", "image/webp"],
    extensions: [".jpg", ".jpeg", ".png", ".webp"],
  },
  documents: {
    label: "Documents",
    maxFiles: 8,
    maxSizeBytes: 10 * mb,
    mimeTypes: ["application/pdf", "image/jpeg", "image/png"],
    extensions: [".pdf", ".jpg", ".jpeg", ".png"],
  },
  csv: {
    label: "CSV",
    maxFiles: 1,
    maxSizeBytes: 2 * mb,
    mimeTypes: ["text/csv", "application/vnd.ms-excel"],
    extensions: [".csv"],
  },
} satisfies Record<string, UploadConstraint>;

export const listingRulesSchema = z.object({
  startsAt: z.coerce.date(),
  endsAt: z.coerce.date(),
  quantity: z.coerce.number().positive(),
  capacity: z.coerce.number().positive(),
  price: z.coerce.number().positive(),
}).refine((value) => value.endsAt > value.startsAt, {
  message: "End date must be after start date.",
  path: ["endsAt"],
}).refine((value) => value.quantity <= value.capacity, {
  message: "Quantity cannot exceed available capacity.",
  path: ["quantity"],
});

export function validateFiles(files: File[], constraint: UploadConstraint) {
  const errors: string[] = [];

  if (files.length > constraint.maxFiles) {
    errors.push(`Upload at most ${constraint.maxFiles} ${constraint.label.toLowerCase()}.`);
  }

  for (const file of files) {
    const extension = file.name.slice(file.name.lastIndexOf(".")).toLowerCase();
    if (!constraint.mimeTypes.includes(file.type)) {
      errors.push(`${file.name} has an unsupported file type.`);
    }
    if (!constraint.extensions.includes(extension)) {
      errors.push(`${file.name} has an unsupported extension.`);
    }
    if (file.size > constraint.maxSizeBytes) {
      errors.push(`${file.name} is too large.`);
    }
  }

  return errors;
}

export function revokeObjectUrls(urls: string[]) {
  for (const url of urls) {
    URL.revokeObjectURL(url);
  }
}
