export type LotAttributeKey =
  | "cropSeason"
  | "moisturePercentage"
  | "brokenDamagedPercentage"
  | "kernelInShell"
  | "sizeCount"
  | "foreignMaterialPercentage";

export type LotAttributeDefinition = {
  key: LotAttributeKey;
  label: string;
  valueType: "string" | "number" | "enum";
  unit?: string;
  min?: number;
  max?: number;
  options?: string[];
  placeholder?: string;
};

export const LOT_ATTRIBUTE_DEFINITIONS: Record<
  LotAttributeKey,
  LotAttributeDefinition
> = {
  cropSeason: {
    key: "cropSeason",
    label: "Crop / Season",
    valueType: "string",
    placeholder: "e.g. 2026",
  },
  moisturePercentage: {
    key: "moisturePercentage",
    label: "Moisture %",
    valueType: "number",
    unit: "%",
    min: 0,
    max: 100,
    placeholder: "e.g. 8.2",
  },
  brokenDamagedPercentage: {
    key: "brokenDamagedPercentage",
    label: "Broken / Damaged %",
    valueType: "number",
    unit: "%",
    min: 0,
    max: 100,
    placeholder: "e.g. 1.2",
  },
  kernelInShell: {
    key: "kernelInShell",
    label: "Kernel / In-shell",
    valueType: "enum",
    options: ["KERNEL", "IN_SHELL"],
    placeholder: "Kernel or In-shell",
  },
  sizeCount: {
    key: "sizeCount",
    label: "Size / Count",
    valueType: "string",
    placeholder: "e.g. 20-22",
  },
  foreignMaterialPercentage: {
    key: "foreignMaterialPercentage",
    label: "Foreign Material %",
    valueType: "number",
    unit: "%",
    min: 0,
    max: 100,
    placeholder: "e.g. 0.3",
  },
};

const ALL_KEYS = Object.keys(LOT_ATTRIBUTE_DEFINITIONS) as LotAttributeKey[];

/** All known lot fields are available; presence of values controls display. */
export function getApplicableLotAttributeKeys(
  _commodityName?: string | null,
): LotAttributeKey[] {
  return [...ALL_KEYS];
}

export function getApplicableLotAttributeDefinitions(
  commodityName?: string | null,
): LotAttributeDefinition[] {
  return getApplicableLotAttributeKeys(commodityName).map(
    (key) => LOT_ATTRIBUTE_DEFINITIONS[key],
  );
}

export function formatLotDeclaredDisplay(
  key: LotAttributeKey,
  value: unknown,
): string {
  if (value === undefined || value === null || `${value}`.trim() === "") {
    return "—";
  }

  if (key === "kernelInShell") {
    const normalized = String(value).toUpperCase();
    if (normalized === "KERNEL") return "Kernel";
    if (normalized === "IN_SHELL") return "In-shell";
  }

  const def = LOT_ATTRIBUTE_DEFINITIONS[key];
  if (def.valueType === "number") {
    const num = Number(value);
    if (!Number.isFinite(num)) return String(value);
    const formatted = Number.isInteger(num) ? String(num) : String(num);
    return def.unit ? `${formatted}${def.unit}` : formatted;
  }

  return String(value);
}

export function resolveInspectionFields(listing: {
  applicableLotAttributes?: Array<{ key?: string }> | null;
  productId?: unknown;
  [key: string]: unknown;
}): LotAttributeDefinition[] {
  // Prefer fields that already have seller-declared or verified values.
  const present = ALL_KEYS.filter((key) => {
    const metric = listing[key];
    if (!metric || typeof metric !== "object") return false;
    const record = metric as { declared?: unknown; verified?: unknown };
    const declared = record.declared;
    const verified = record.verified;
    const hasDeclared =
      declared !== undefined &&
      declared !== null &&
      `${declared}`.trim() !== "";
    const hasVerified =
      verified !== undefined &&
      verified !== null &&
      `${verified}`.trim() !== "";
    return hasDeclared || hasVerified;
  }).map((key) => LOT_ATTRIBUTE_DEFINITIONS[key]);

  if (present.length > 0) return present;

  // Fallback: show the full lot field set when nothing is filled yet.
  return getApplicableLotAttributeDefinitions();
}

function hasVerifiedLotValue(metric: unknown): boolean {
  if (!metric || typeof metric !== "object") return false;
  const record = metric as {
    verified?: unknown;
    status?: string;
  };
  const verified = record.verified;
  if (verified === undefined || verified === null || `${verified}`.trim() === "") {
    return false;
  }
  const status = String(record.status || "").toUpperCase();
  return (
    status === "FARMICO_VERIFIED" ||
    status === "AI_QUALITY_VERIFIED" ||
    // Verified value present counts even if older rows lack status.
    Boolean(verified)
  );
}

function hasDeclaredLotValue(metric: unknown): boolean {
  if (!metric || typeof metric !== "object") return false;
  const declared = (metric as { declared?: unknown }).declared;
  return (
    declared !== undefined &&
    declared !== null &&
    `${declared}`.trim() !== ""
  );
}

/**
 * True when every seller-declared lot field has a FARMICO verified value.
 * Empty/unspecified fields are ignored. If nothing was declared, returns true.
 */
export function isLotInspectionVerified(listing: {
  applicableLotAttributes?: Array<{ key?: string }> | null;
  productId?: unknown;
  [key: string]: unknown;
}): boolean {
  const declaredFields = ALL_KEYS.filter((key) =>
    hasDeclaredLotValue(listing[key]),
  );
  if (declaredFields.length === 0) return true;
  return declaredFields.every((key) => hasVerifiedLotValue(listing[key]));
}

export function getUnverifiedLotFieldLabels(listing: {
  applicableLotAttributes?: Array<{ key?: string }> | null;
  productId?: unknown;
  [key: string]: unknown;
}): string[] {
  return ALL_KEYS.filter(
    (key) =>
      hasDeclaredLotValue(listing[key]) && !hasVerifiedLotValue(listing[key]),
  ).map((key) => LOT_ATTRIBUTE_DEFINITIONS[key].label);
}
