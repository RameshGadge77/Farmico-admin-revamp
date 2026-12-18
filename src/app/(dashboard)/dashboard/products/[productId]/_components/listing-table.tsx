"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, ChevronDown, Eye, ExternalLink, FileText, Pencil, PlayCircle, Trash2, X } from "lucide-react";
import * as React from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  productListingsEndpoint,
  type ListingUpdateInput,
  type ProductListing,
  type UpdateLotAttributesInput,
} from "@/lib/api/endpoints/product-listings";
import {
  formatLotDeclaredDisplay,
  getApplicableLotAttributeDefinitions,
  getUnverifiedLotFieldLabels,
  isLotInspectionVerified,
  resolveInspectionFields,
  type LotAttributeDefinition,
  type LotAttributeKey,
} from "@/lib/lot-attributes";
import type { Commodity } from "@/lib/api/endpoints/commodities";
import type { ProductAttribute } from "@/lib/api/endpoints/product-attributes";
import type { Product } from "@/lib/api/endpoints/products";
import type { StorageUnit } from "@/lib/api/endpoints/storage-units";

type ListingTableProps = {
  listings: ProductListing[];
  queryKeysToInvalidate: readonly (readonly unknown[])[];
  mode: "current" | "pending";
  stage?: "pending_stage1" | "pending_stage2";
  products?: Product[];
  commodities?: Commodity[];
  attributes?: ProductAttribute[];
  storageUnits?: StorageUnit[];
};

type Reference = {
  _id?: unknown;
  id?: unknown;
  name?: unknown;
  value?: unknown;
  storeId?: unknown;
  commodity?: unknown;
  category?: unknown;
  qualityType?: unknown;
  packagingUnit?: unknown;
  address?: {
    line1?: unknown;
    city?: unknown;
  };
};

function getReference(value: unknown) {
  return value && typeof value === "object" ? (value as Reference) : undefined;
}

function getReferenceId(value: unknown) {
  const reference = getReference(value);
  return String(reference?.id ?? reference?._id ?? value ?? "");
}

function getReferenceText(value: unknown) {
  const reference = getReference(value);
  return String(reference?.name ?? reference?.value ?? reference?.storeId ?? value ?? "");
}

function resolveLookupName(
  value: unknown,
  lookup: { id: string; name?: string; value?: string }[],
) {
  const id = getReferenceId(value);
  const match = lookup.find((item) => item.id === id);
  return match?.name ?? match?.value ?? getReferenceText(value);
}

function formatProductName(
  listing: ProductListing,
  products: Product[],
  commodities: Commodity[],
  attributes: ProductAttribute[],
) {
  const productId = getReferenceId(listing.productId);
  const listedProduct = getReference(listing.productId);
  const product =
    products.find((item) => item.id === productId) ??
    (listedProduct as Product | undefined);

  if (!product) {
    return listing.productName;
  }

  const commodity = resolveLookupName(product.commodity, commodities);
  const category = resolveLookupName(product.category, attributes);
  const packaging = resolveLookupName(product.packagingUnit, attributes);
  const quality = resolveLookupName(product.qualityType, attributes);
  const attributesLabel = [commodity, category, packaging, quality]
    .filter(Boolean)
    .join(" / ");
  const productName =
    product.name && product.name !== "Unnamed product" ? product.name : commodity;

  return [productName, attributesLabel].filter(Boolean).join(" - ") || listing.productName;
}

function formatStorageName(value: unknown, storageUnits: StorageUnit[]) {
  const storageId = getReferenceId(value);
  const inlineStorage = getReference(value);
  const storage =
    storageUnits.find((item) => item.id === storageId || item.storeId === storageId) ??
    (inlineStorage as StorageUnit | undefined);

  if (!storage) {
    return getReferenceText(value);
  }

  return [storage.address?.line1, storage.address?.city].filter(Boolean).join(", ")
    || storage.name
    || storage.storeId
    || getReferenceText(value);
}

function formatStage(stage: string) {
  if (stage === "pending_stage1" || stage === "pending_stage2") {
    return "Pending";
  }

  return stage
    .replace("pending_", "Pending ")
    .replace("approved_", "Approved ")
    .replace("rejected_", "Rejected ")
    .replace("stage", "stage ");
}

function isExternalListing(listing: ProductListing) {
  return (
    listing.storageType === "external" ||
    Boolean(listing.externalStorage?.name) ||
    Boolean(listing.externalStorage?.receiptImageUrl)
  );
}

function getListingProductId(listing: ProductListing) {
  const value = listing.productId;
  if (!value) return "";
  if (typeof value === "string" || typeof value === "number") {
    return String(value);
  }
  if (typeof value === "object") {
    const record = value as { id?: unknown; _id?: unknown };
    return String(record.id ?? record._id ?? "");
  }
  return "";
}

function formatProductOptionLabel(
  product: Product,
  commodities: Commodity[],
  attributes: ProductAttribute[],
) {
  const commodity = resolveLookupName(product.commodity, commodities);
  const category = resolveLookupName(product.category, attributes);
  const packaging = resolveLookupName(product.packagingUnit, attributes);
  const quality = resolveLookupName(product.qualityType, attributes);
  const attributesLabel = [commodity, category, packaging, quality]
    .filter(Boolean)
    .join(" / ");
  const productName =
    product.name && product.name !== "Unnamed product" ? product.name : commodity;
  return [productName, attributesLabel].filter(Boolean).join(" — ") || product.id;
}

function shortSkuId(value: string) {
  return value.slice(0, 6);
}

function getFileExtension(url: string) {
  const cleanUrl = url.split("?")[0] ?? "";
  const segments = cleanUrl.split(".");
  return segments.length > 1 ? String(segments.at(-1) ?? "").toLowerCase() : "";
}

function MediaSection({
  title,
  urls,
  type,
}: {
  title: string;
  urls: string[];
  type: "images" | "documents" | "videos";
}) {
  if (!urls.length) {
    return (
      <div className="space-y-2">
        <p className="text-sm font-medium text-foreground">{title}</p>
        <p className="text-sm text-muted">No {title.toLowerCase()} uploaded.</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <p className="text-sm font-medium text-foreground">{title}</p>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {urls.map((url, index) => (
          <a
            key={`${title}-${url}-${index}`}
            href={url}
            target="_blank"
            rel="noreferrer"
            className="group block overflow-hidden rounded-lg border border-border bg-surface-muted transition-colors hover:border-primary/40 hover:bg-surface"
          >
            {type === "images" ? (
              <img
                src={url}
                alt={`${title} ${index + 1}`}
                className="h-44 w-full object-cover"
              />
            ) : null}
            {type === "videos" ? (
              <div className="flex h-44 items-center justify-center bg-black/90 text-white">
                <PlayCircle className="size-10" aria-hidden="true" />
              </div>
            ) : null}
            {type === "documents" ? (
              <div className="flex h-44 items-center justify-center bg-surface text-muted">
                <FileText className="size-10" aria-hidden="true" />
              </div>
            ) : null}
            <div className="flex items-center justify-between border-t border-border px-3 py-2 text-sm">
              <span className="font-medium text-foreground">
                {title} {index + 1}
                {type === "documents" ? ` (${getFileExtension(url) || "file"})` : ""}
              </span>
              <ExternalLink aria-hidden="true" className="size-4 text-muted group-hover:text-foreground" />
            </div>
          </a>
        ))}
      </div>
    </div>
  );
}

function MediaDetailsDialog({
  listing,
  isOpen,
  onOpenChange,
  onListingUpdated,
  queryKeysToInvalidate,
}: {
  listing?: ProductListing;
  isOpen: boolean;
  onOpenChange(open: boolean): void;
  onListingUpdated?(listing: ProductListing): void;
  queryKeysToInvalidate: readonly (readonly unknown[])[];
}) {
  const queryClient = useQueryClient();
  const inspectionFields = React.useMemo(
    () => (listing ? resolveInspectionFields(listing) : []),
    [listing],
  );

  const [verifiedValues, setVerifiedValues] = React.useState<
    Record<string, string>
  >({});
  const [inspectionNotes, setInspectionNotes] = React.useState("");

  React.useEffect(() => {
    if (!listing || !isOpen) return;
    const next: Record<string, string> = {};
    for (const field of inspectionFields) {
      const metric = (listing as any)[field.key] as
        | { verified?: unknown }
        | undefined;
      // Prefill only previously verified values — never copy seller declared into verified column.
      next[field.key] =
        metric?.verified === undefined || metric?.verified === null
          ? ""
          : String(metric.verified);
    }
    setVerifiedValues(next);
    setInspectionNotes("");
  }, [listing, isOpen, inspectionFields]);

  const verifyMutation = useMutation({
    mutationFn: async () => {
      if (!listing) throw new Error("No listing selected.");
      const notes = inspectionNotes.trim();
      const missingLabels: string[] = [];
      const attributes = inspectionFields
        .map((field) => {
          const raw = (verifiedValues[field.key] || "").trim();
          if (!raw) {
            missingLabels.push(field.label);
            return null;
          }

          let value: string | number = raw;
          if (field.valueType === "number") {
            const num = Number(raw);
            if (!Number.isFinite(num)) {
              throw new Error(`${field.label} must be a number.`);
            }
            if (field.min !== undefined && num < field.min) {
              throw new Error(
                `${field.label} must be at least ${field.min}${field.unit || ""}.`,
              );
            }
            if (field.max !== undefined && num > field.max) {
              throw new Error(
                `${field.label} must be at most ${field.max}${field.unit || ""}.`,
              );
            }
            value = num;
          } else if (field.valueType === "enum") {
            value = raw.toUpperCase().replace(/[\s-]+/g, "_");
            if (!field.options?.includes(value)) {
              throw new Error(
                `${field.label} must be one of: ${field.options?.join(", ")}.`,
              );
            }
          }

          return {
            key: field.key,
            value,
            status: "FARMICO_VERIFIED" as const,
            ...(notes ? { note: notes } : {}),
          };
        })
        .filter(Boolean) as Array<{
        key: LotAttributeKey;
        value: string | number;
        status: "FARMICO_VERIFIED";
        note?: string;
      }>;

      if (missingLabels.length > 0) {
        throw new Error(
          `Enter FARMICO verified values for all inspection fields before marking Verified: ${missingLabels.join(", ")}.`,
        );
      }

      if (!attributes.length) {
        throw new Error(
          "Enter FARMICO verified values for all inspection fields.",
        );
      }

      return productListingsEndpoint.verifyLotAttributes(listing.id, {
        attributes,
      });
    },
    onSuccess: async (response) => {
      await Promise.all(
        queryKeysToInvalidate.map((queryKey) =>
          queryClient.invalidateQueries({ queryKey }),
        ),
      );
      const updatedListing = (response as any)?.listing;
      if (updatedListing) {
        const parsed = updatedListing as ProductListing;
        onListingUpdated?.(parsed);
        const next: Record<string, string> = {};
        for (const field of inspectionFields) {
          const metric = (parsed as any)[field.key] as
            | { verified?: unknown }
            | undefined;
          next[field.key] =
            metric?.verified === undefined || metric?.verified === null
              ? ""
              : String(metric.verified);
        }
        setVerifiedValues(next);
      }
      toast.success(
        "Lot information verified. You can now approve this listing.",
      );
    },
    onError: (error) =>
      toast.error(
        error instanceof Error ? error.message : "Verification failed.",
      ),
  });

  const lotVerified = listing ? isLotInspectionVerified(listing) : false;

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] max-w-3xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Listing review</DialogTitle>
          <DialogDescription>
            Review warehouse inspection values and media, then continue with
            Approve or Reject from the pending listings table.
          </DialogDescription>
        </DialogHeader>
        {listing ? (
          <div className="space-y-6">
            <section className="space-y-3 rounded-lg border border-border p-4">
              <div>
                <h3 className="text-sm font-semibold tracking-wide text-foreground">
                  WAREHOUSE INSPECTION
                </h3>
                <p className="mt-1 text-xs text-muted">
                  Seller declared values are never overwritten. Enter FARMICO
                  verified values for every applicable field, then press{" "}
                  <span className="font-semibold text-foreground">Verify</span>
                  . Approval stays locked until lot information is verified.
                </p>
                {lotVerified ? (
                  <p className="mt-2 text-xs font-semibold text-emerald-700">
                    Lot information verified. Approve is now available on the
                    pending listings table.
                  </p>
                ) : (
                  <p className="mt-2 text-xs font-medium text-amber-700">
                    Not verified yet. Fill all FARMICO Verified values and press
                    Verify before approving.
                  </p>
                )}
              </div>

              {inspectionFields.length === 0 ? (
                <p className="text-sm text-muted">
                  No inspection fields apply for this commodity.
                </p>
              ) : (
                <div className="overflow-x-auto rounded-md border border-border">
                  <table className="w-full min-w-[560px] text-sm">
                    <thead className="bg-surface-muted">
                      <tr className="border-b border-border text-left">
                        <th className="px-3 py-2 font-medium text-foreground">
                          Field
                        </th>
                        <th className="px-3 py-2 font-medium text-foreground">
                          Seller Declared
                        </th>
                        <th className="px-3 py-2 font-medium text-foreground">
                          FARMICO Verified
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {inspectionFields.map((field) => {
                        const metric = (listing as any)[field.key] as
                          | {
                              declared?: unknown;
                              verified?: unknown;
                              status?: string;
                              verifiedAt?: string;
                            }
                          | undefined;
                        const declaredDisplay = formatLotDeclaredDisplay(
                          field.key,
                          metric?.declared,
                        );
                        const hasVerified =
                          metric?.verified !== undefined &&
                          metric?.verified !== null &&
                          `${metric.verified}`.trim() !== "";
                        const inputValue = verifiedValues[field.key] ?? "";

                        return (
                          <tr
                            key={field.key}
                            className="border-b border-border last:border-b-0"
                          >
                            <td className="align-top px-3 py-3 font-medium text-foreground">
                              {field.label}
                            </td>
                            <td className="align-top px-3 py-3 text-muted">
                              {declaredDisplay}
                            </td>
                            <td className="align-top px-3 py-3">
                              {field.valueType === "enum" && field.options ? (
                                <NativeSelect
                                  id={`verify-${field.key}`}
                                  value={inputValue}
                                  onChange={(event) =>
                                    setVerifiedValues((prev) => ({
                                      ...prev,
                                      [field.key]: event.target.value,
                                    }))
                                  }
                                >
                                  <option value="">Not Verified</option>
                                  {field.options.map((option) => (
                                    <option key={option} value={option}>
                                      {option === "IN_SHELL"
                                        ? "In-shell"
                                        : "Kernel"}
                                    </option>
                                  ))}
                                </NativeSelect>
                              ) : (
                                <Input
                                  id={`verify-${field.key}`}
                                  type={
                                    field.valueType === "number"
                                      ? "number"
                                      : "text"
                                  }
                                  step={
                                    field.valueType === "number"
                                      ? "0.1"
                                      : undefined
                                  }
                                  min={
                                    field.valueType === "number"
                                      ? field.min
                                      : undefined
                                  }
                                  max={
                                    field.valueType === "number"
                                      ? field.max
                                      : undefined
                                  }
                                  value={inputValue}
                                  onChange={(event) =>
                                    setVerifiedValues((prev) => ({
                                      ...prev,
                                      [field.key]: event.target.value,
                                    }))
                                  }
                                  placeholder="Not Verified"
                                />
                              )}
                              <p className="mt-1 text-xs text-muted">
                                {inputValue.trim() || hasVerified
                                  ? hasVerified && !inputValue.trim()
                                    ? `Saved: ${formatLotDeclaredDisplay(field.key, metric?.verified)}`
                                    : "Will save as FARMICO Verified"
                                  : "FARMICO Verified: Not Verified"}
                              </p>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="inspection-notes">Verification notes</Label>
                <Input
                  id="inspection-notes"
                  value={inspectionNotes}
                  onChange={(event) => setInspectionNotes(event.target.value)}
                  placeholder="Optional notes recorded with this inspection"
                />
              </div>

              <DialogFooter className="sm:justify-start">
                <Button
                  type="button"
                  disabled={
                    verifyMutation.isPending ||
                    inspectionFields.length === 0 ||
                    lotVerified
                  }
                  onClick={() => verifyMutation.mutate()}
                >
                  {verifyMutation.isPending
                    ? "Verifying…"
                    : lotVerified
                      ? "Verified"
                      : "Verify"}
                </Button>
                {lotVerified ? (
                  <p className="self-center text-xs font-semibold text-emerald-700">
                    ✓ Verified
                  </p>
                ) : null}
              </DialogFooter>
            </section>

            {listing.storageType === "external" ||
            listing.externalStorage?.receiptImageUrl ||
            listing.externalStorage?.name ? (
              <section className="space-y-4 rounded-lg border border-border p-4">
                <div>
                  <h3 className="text-sm font-semibold tracking-wide text-foreground">
                    EXTERNAL COLD STORAGE
                  </h3>
                  <p className="mt-1 text-xs text-muted">
                    Facility details and receipt photo provided by the seller.
                    This receipt is stored separately from compliance documents.
                  </p>
                </div>
                <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-xs font-medium uppercase tracking-wide text-muted">
                      Brand
                    </dt>
                    <dd className="mt-1 text-foreground">
                      {listing.externalStorage?.brandName || "—"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium uppercase tracking-wide text-muted">
                      Facility
                    </dt>
                    <dd className="mt-1 text-foreground">
                      {listing.externalStorage?.name || "—"}
                    </dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-xs font-medium uppercase tracking-wide text-muted">
                      Address
                    </dt>
                    <dd className="mt-1 text-foreground">
                      {listing.externalStorage?.address || "—"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium uppercase tracking-wide text-muted">
                      Contact
                    </dt>
                    <dd className="mt-1 text-foreground">
                      {listing.externalStorage?.contact || "—"}
                    </dd>
                  </div>
                </dl>
                {listing.externalStorage?.receiptImageUrl ? (
                  <MediaSection
                    title="Receipt photo"
                    urls={[listing.externalStorage.receiptImageUrl]}
                    type="images"
                  />
                ) : (
                  <p className="text-sm text-muted">No receipt photo uploaded.</p>
                )}
              </section>
            ) : null}

            <section className="space-y-4">
              <h3 className="text-sm font-semibold tracking-wide text-foreground">
                MEDIA
              </h3>
              <MediaSection title="Images" urls={listing.images} type="images" />
              <MediaSection
                title="Documents"
                urls={listing.documents}
                type="documents"
              />
              <MediaSection title="Videos" urls={listing.videos} type="videos" />
            </section>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function getLotMetricSide(
  listing: ProductListing | undefined,
  key: LotAttributeKey,
  side: "declared" | "verified",
) {
  if (!listing) return "";
  const metric = (listing as Record<string, unknown>)[key];
  if (!metric || typeof metric !== "object") return "";
  const value = (metric as { declared?: unknown; verified?: unknown })[side];
  if (value === undefined || value === null || `${value}`.trim() === "") {
    return "";
  }
  return String(value);
}

function parseLotFormValue(
  field: LotAttributeDefinition,
  raw: string,
): string | number {
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new Error(`${field.label} is empty.`);
  }

  if (field.valueType === "number") {
    const num = Number(trimmed);
    if (!Number.isFinite(num)) {
      throw new Error(`${field.label} must be a number.`);
    }
    if (field.min !== undefined && num < field.min) {
      throw new Error(
        `${field.label} must be at least ${field.min}${field.unit || ""}.`,
      );
    }
    if (field.max !== undefined && num > field.max) {
      throw new Error(
        `${field.label} must be at most ${field.max}${field.unit || ""}.`,
      );
    }
    return num;
  }

  if (field.valueType === "enum") {
    const normalized = trimmed.toUpperCase().replace(/[\s-]+/g, "_");
    if (!field.options?.includes(normalized)) {
      throw new Error(
        `${field.label} must be one of: ${field.options?.join(", ")}.`,
      );
    }
    return normalized;
  }

  return trimmed;
}

function ListingEditDialog({
  listing,
  isOpen,
  onOpenChange,
  queryKeysToInvalidate,
}: {
  listing?: ProductListing;
  isOpen: boolean;
  onOpenChange(open: boolean): void;
  queryKeysToInvalidate: readonly (readonly unknown[])[];
}) {
  const queryClient = useQueryClient();
  const formId = listing ? `edit-listing-${listing.id}` : "edit-listing";
  const lotFields = React.useMemo(() => getApplicableLotAttributeDefinitions(), []);

  const mutation = useMutation({
    mutationFn: async (payload: {
      listing: ListingUpdateInput;
      declared: UpdateLotAttributesInput;
      verified: Array<{
        key: LotAttributeKey;
        value: string | number;
        status: "FARMICO_VERIFIED";
      }>;
    }) => {
      if (!listing) {
        throw new Error("No listing selected.");
      }

      await productListingsEndpoint.update(listing.id, payload.listing);

      if (Object.keys(payload.declared).length > 0) {
        await productListingsEndpoint.updateLotAttributes(
          listing.id,
          payload.declared,
        );
      }

      if (payload.verified.length > 0) {
        await productListingsEndpoint.verifyLotAttributes(listing.id, {
          attributes: payload.verified,
        });
      }
    },
    onSuccess: async () => {
      await Promise.all(
        queryKeysToInvalidate.map((queryKey) =>
          queryClient.invalidateQueries({ queryKey }),
        ),
      );
      toast.success("Listing updated.");
      onOpenChange(false);
    },
    onError: (error) =>
      toast.error(error instanceof Error ? error.message : "Listing update failed."),
  });

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] max-w-3xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Listing</DialogTitle>
          <DialogDescription>
            Update inventory, status, and both seller-declared and FARMICO-verified
            lot information.
          </DialogDescription>
        </DialogHeader>
        <form
          key={formId}
          id={formId}
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            const formData = new FormData(event.currentTarget);

            try {
              const declared: UpdateLotAttributesInput = {};
              const verified: Array<{
                key: LotAttributeKey;
                value: string | number;
                status: "FARMICO_VERIFIED";
              }> = [];

              for (const field of lotFields) {
                const declaredRaw = String(
                  formData.get(`declared-${field.key}`) ?? "",
                ).trim();
                const verifiedRaw = String(
                  formData.get(`verified-${field.key}`) ?? "",
                ).trim();

                if (declaredRaw) {
                  const value = parseLotFormValue(field, declaredRaw);
                  (declared as Record<string, string | number>)[field.key] = value;
                }

                if (verifiedRaw) {
                  verified.push({
                    key: field.key,
                    value: parseLotFormValue(field, verifiedRaw),
                    status: "FARMICO_VERIFIED",
                  });
                }
              }

              mutation.mutate({
                listing: {
                  availableUnits: Number(formData.get("availableUnits") ?? 0),
                  listedQuantity: Number(formData.get("listedQuantity") ?? 0),
                  bestBefore: String(formData.get("bestBefore") ?? ""),
                  status: String(
                    formData.get("status") ?? "active",
                  ) as ListingUpdateInput["status"],
                  description: String(formData.get("description") ?? ""),
                },
                declared,
                verified,
              });
            } catch (error) {
              toast.error(
                error instanceof Error ? error.message : "Invalid lot values.",
              );
            }
          }}
        >
          <div className="space-y-2">
            <Label htmlFor="availableUnits">Available Units</Label>
            <Input
              id="availableUnits"
              name="availableUnits"
              type="number"
              defaultValue={listing?.availableUnits ?? 0}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="listedQuantity">Listed Quantity</Label>
            <Input
              id="listedQuantity"
              name="listedQuantity"
              type="number"
              defaultValue={listing?.listedQuantity ?? 0}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="bestBefore">Expiry Date</Label>
            <Input
              id="bestBefore"
              name="bestBefore"
              type="date"
              defaultValue={listing?.bestBeforeInput ?? ""}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="status">Status</Label>
            <NativeSelect
              id="status"
              name="status"
              defaultValue={
                listing?.status === "fully_listed" || listing?.status === "inactive"
                  ? listing.status
                  : "active"
              }
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="fully_listed">Fully Listed</option>
            </NativeSelect>
          </div>
          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Input
              id="description"
              name="description"
              defaultValue={listing?.description ?? ""}
            />
          </div>

          <section className="space-y-3 rounded-lg border border-border p-4">
            <div>
              <h3 className="text-sm font-semibold tracking-wide text-foreground">
                Lot information
              </h3>
              <p className="mt-1 text-xs text-muted">
                Add or update seller-declared and FARMICO-verified values. Leave a
                side blank to keep it unchanged.
              </p>
            </div>
            <div className="overflow-x-auto rounded-md border border-border">
              <table className="w-full min-w-[560px] text-sm">
                <thead className="bg-surface-muted">
                  <tr className="border-b border-border text-left">
                    <th className="px-3 py-2 font-medium text-foreground">Field</th>
                    <th className="px-3 py-2 font-medium text-foreground">
                      Seller Declared
                    </th>
                    <th className="px-3 py-2 font-medium text-foreground">
                      FARMICO Verified
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {lotFields.map((field) => {
                    const declaredDefault = getLotMetricSide(
                      listing,
                      field.key,
                      "declared",
                    );
                    const verifiedDefault = getLotMetricSide(
                      listing,
                      field.key,
                      "verified",
                    );
                    const declaredId = `declared-${field.key}`;
                    const verifiedId = `verified-${field.key}`;

                    return (
                      <tr
                        key={field.key}
                        className="border-b border-border last:border-b-0"
                      >
                        <td className="align-top px-3 py-3 font-medium text-foreground">
                          {field.label}
                          {field.unit ? (
                            <span className="ml-1 text-xs font-normal text-muted">
                              ({field.unit})
                            </span>
                          ) : null}
                        </td>
                        <td className="align-top px-3 py-3">
                          {field.valueType === "enum" ? (
                            <NativeSelect
                              id={declaredId}
                              name={declaredId}
                              defaultValue={declaredDefault}
                            >
                              <option value="">—</option>
                              {(field.options ?? []).map((option) => (
                                <option key={option} value={option}>
                                  {formatLotDeclaredDisplay(field.key, option)}
                                </option>
                              ))}
                            </NativeSelect>
                          ) : (
                            <Input
                              id={declaredId}
                              name={declaredId}
                              type={field.valueType === "number" ? "number" : "text"}
                              step={field.valueType === "number" ? "any" : undefined}
                              min={field.min}
                              max={field.max}
                              placeholder={field.placeholder}
                              defaultValue={declaredDefault}
                            />
                          )}
                        </td>
                        <td className="align-top px-3 py-3">
                          {field.valueType === "enum" ? (
                            <NativeSelect
                              id={verifiedId}
                              name={verifiedId}
                              defaultValue={verifiedDefault}
                            >
                              <option value="">—</option>
                              {(field.options ?? []).map((option) => (
                                <option key={option} value={option}>
                                  {formatLotDeclaredDisplay(field.key, option)}
                                </option>
                              ))}
                            </NativeSelect>
                          ) : (
                            <Input
                              id={verifiedId}
                              name={verifiedId}
                              type={field.valueType === "number" ? "number" : "text"}
                              step={field.valueType === "number" ? "any" : undefined}
                              min={field.min}
                              max={field.max}
                              placeholder={field.placeholder}
                              defaultValue={verifiedDefault}
                            />
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? "Saving" : "Save"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ExternalAllotDialog({
  listing,
  isOpen,
  onOpenChange,
  products,
  commodities,
  attributes,
  queryKeysToInvalidate,
}: {
  listing?: ProductListing;
  isOpen: boolean;
  onOpenChange(open: boolean): void;
  products: Product[];
  commodities: Commodity[];
  attributes: ProductAttribute[];
  queryKeysToInvalidate: readonly (readonly unknown[])[];
}) {
  const queryClient = useQueryClient();
  const [productId, setProductId] = React.useState("");
  const [quantity, setQuantity] = React.useState("");
  const [productSearch, setProductSearch] = React.useState("");
  const [productMenuOpen, setProductMenuOpen] = React.useState(false);
  const productMenuRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (!listing || !isOpen) return;
    setProductId(getListingProductId(listing));
    setProductSearch("");
    setProductMenuOpen(false);
    setQuantity(
      listing.originalQuantity > 0
        ? String(listing.originalQuantity)
        : listing.availableUnits > 0
          ? String(listing.availableUnits)
          : "",
    );
  }, [listing, isOpen]);

  React.useEffect(() => {
    if (!productMenuOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      if (
        productMenuRef.current &&
        !productMenuRef.current.contains(event.target as Node)
      ) {
        setProductMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [productMenuOpen]);

  const productOptions = React.useMemo(
    () =>
      products.map((product) => ({
        product,
        label: formatProductOptionLabel(product, commodities, attributes),
      })),
    [products, commodities, attributes],
  );

  const filteredProducts = React.useMemo(() => {
    const query = productSearch.trim().toLowerCase();
    if (!query) return productOptions;
    return productOptions.filter(
      ({ product, label }) =>
        label.toLowerCase().includes(query) ||
        product.id.toLowerCase().includes(query),
    );
  }, [productOptions, productSearch]);

  const selectedProductLabel =
    productOptions.find(({ product }) => product.id === productId)?.label ||
    "Select product";

  const mutation = useMutation({
    mutationFn: () => {
      if (!listing) {
        return Promise.reject(new Error("No listing selected."));
      }
      const allotted = Number(quantity);
      if (!productId) {
        return Promise.reject(new Error("Select a product to allot."));
      }
      if (!Number.isFinite(allotted) || allotted <= 0) {
        return Promise.reject(new Error("Enter a quantity greater than 0."));
      }
      return productListingsEndpoint.approveStage2(listing.id, {
        productId,
        quantity: allotted,
      });
    },
    onSuccess: async () => {
      await Promise.all(
        queryKeysToInvalidate.map((queryKey) =>
          queryClient.invalidateQueries({ queryKey }),
        ),
      );
      toast.success("External listing approved with allotted product.");
      onOpenChange(false);
    },
    onError: (error) =>
      toast.error(
        error instanceof Error ? error.message : "Listing approval failed.",
      ),
  });

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Allot product &amp; approve</DialogTitle>
          <DialogDescription>
            Assign a catalog product and quantity for this external cold-storage
            listing, then approve.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          {listing?.externalStorage?.brandName ? (
            <p className="text-sm text-muted">
              Seller brand:{" "}
              <span className="font-medium text-foreground">
                {listing.externalStorage.brandName}
              </span>
              {listing.originalQuantity > 0 ? (
                <>
                  {" "}
                  · Requested qty:{" "}
                  <span className="font-medium text-foreground">
                    {listing.originalQuantity}
                  </span>
                </>
              ) : null}
            </p>
          ) : null}
          <div className="space-y-2">
            <Label htmlFor="external-allot-product">Product</Label>
            <div className="relative" ref={productMenuRef}>
              <button
                id="external-allot-product"
                type="button"
                className="flex h-10 w-full items-center justify-between rounded-md border border-slate-200 bg-white px-3 py-2 text-left text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950"
                aria-expanded={productMenuOpen}
                aria-haspopup="listbox"
                onClick={() => {
                  setProductMenuOpen((open) => !open);
                  setProductSearch("");
                }}
              >
                <span
                  className={
                    productId
                      ? "line-clamp-1 text-foreground"
                      : "line-clamp-1 text-muted"
                  }
                >
                  {selectedProductLabel}
                </span>
                <ChevronDown className="size-4 shrink-0 opacity-50" aria-hidden="true" />
              </button>
              {productMenuOpen ? (
                <div className="absolute z-50 mt-1 w-full overflow-hidden rounded-md border border-slate-200 bg-white shadow-md">
                  <div className="border-b border-slate-100 p-2">
                    <Input
                      autoFocus
                      type="search"
                      placeholder="Search products…"
                      value={productSearch}
                      onChange={(event) => setProductSearch(event.target.value)}
                      autoComplete="off"
                    />
                  </div>
                  <ul
                    role="listbox"
                    className="max-h-56 overflow-y-auto py-1"
                  >
                    {filteredProducts.length === 0 ? (
                      <li className="px-3 py-2 text-sm text-muted">
                        No products match your search.
                      </li>
                    ) : (
                      filteredProducts.map(({ product, label }) => {
                        const selected = product.id === productId;
                        return (
                          <li key={product.id}>
                            <button
                              type="button"
                              role="option"
                              aria-selected={selected}
                              className={`flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-slate-100 ${
                                selected ? "bg-slate-50 font-medium" : ""
                              }`}
                              onClick={() => {
                                setProductId(product.id);
                                setProductMenuOpen(false);
                                setProductSearch("");
                              }}
                            >
                              {selected ? (
                                <Check className="size-4 shrink-0" aria-hidden="true" />
                              ) : (
                                <span className="size-4 shrink-0" aria-hidden="true" />
                              )}
                              <span className="line-clamp-2">{label}</span>
                            </button>
                          </li>
                        );
                      })
                    )}
                  </ul>
                </div>
              ) : null}
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="external-allot-quantity">Allotted quantity</Label>
            <Input
              id="external-allot-quantity"
              inputMode="numeric"
              type="number"
              min={1}
              step={1}
              value={quantity}
              onChange={(event) => setQuantity(event.target.value)}
            />
          </div>
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            type="button"
            disabled={mutation.isPending}
            onClick={() => mutation.mutate()}
          >
            {mutation.isPending ? "Approving…" : "Approve"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function RejectDialog({
  listing,
  stage,
  isOpen,
  onOpenChange,
  queryKeysToInvalidate,
}: {
  listing?: ProductListing;
  stage?: "pending_stage1" | "pending_stage2";
  isOpen: boolean;
  onOpenChange(open: boolean): void;
  queryKeysToInvalidate: readonly (readonly unknown[])[];
}) {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: (reason: string) => {
      if (!listing || !stage) {
        return Promise.reject(new Error("No pending listing selected."));
      }

      return productListingsEndpoint.rejectStage2(listing.id, reason);
    },
    onSuccess: async () => {
      await Promise.all(
        queryKeysToInvalidate.map((queryKey) =>
          queryClient.invalidateQueries({ queryKey }),
        ),
      );
      toast.success("Listing rejected.");
      onOpenChange(false);
    },
    onError: (error) =>
      toast.error(error instanceof Error ? error.message : "Listing rejection failed."),
  });

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Reject Listing</DialogTitle>
          <DialogDescription>Provide a clear reason for the seller.</DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            const formData = new FormData(event.currentTarget);
            mutation.mutate(String(formData.get("rejectionReason") ?? ""));
          }}
        >
          <div className="space-y-2">
            <Label htmlFor="rejectionReason">Reason</Label>
            <Input
              id="rejectionReason"
              name="rejectionReason"
              required
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="destructive" disabled={mutation.isPending}>
              {mutation.isPending ? "Rejecting" : "Reject"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function ListingTable({
  listings,
  queryKeysToInvalidate,
  mode,
  stage,
  products = [],
  commodities = [],
  attributes = [],
  storageUnits = [],
}: ListingTableProps) {
  const queryClient = useQueryClient();
  const [editingListing, setEditingListing] = React.useState<ProductListing>();
  const [deletingListing, setDeletingListing] = React.useState<ProductListing>();
  const [rejectingListing, setRejectingListing] = React.useState<ProductListing>();
  const [mediaListing, setMediaListing] = React.useState<ProductListing>();
  const [allottingListing, setAllottingListing] = React.useState<ProductListing>();
  const showDescription = mode !== "pending" || stage !== "pending_stage1";
  const showMedia = mode === "pending" && stage !== "pending_stage1";
  const showCreatedAt = mode === "pending";

  const deleteMutation = useMutation({
    mutationFn: (id: string) => productListingsEndpoint.remove(id),
    onSuccess: async () => {
      await Promise.all(
        queryKeysToInvalidate.map((queryKey) =>
          queryClient.invalidateQueries({ queryKey }),
        ),
      );
      toast.success("Listing deleted.");
      setDeletingListing(undefined);
    },
    onError: (error) =>
      toast.error(error instanceof Error ? error.message : "Listing delete failed."),
  });

  const approveMutation = useMutation({
    mutationFn: (listing: ProductListing) =>
      productListingsEndpoint.approveStage2(listing.id),
    onSuccess: async () => {
      await Promise.all(
        queryKeysToInvalidate.map((queryKey) =>
          queryClient.invalidateQueries({ queryKey }),
        ),
      );
      toast.success("Listing approved.");
    },
    onError: (error) =>
      toast.error(error instanceof Error ? error.message : "Listing approval failed."),
  });

  if (!listings.length) {
    return (
      <div className="rounded-md border border-dashed border-border bg-surface-muted px-4 py-8 text-center text-sm text-muted">
        No listings to display.
      </div>
    );
  }

  return (
    <>
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              {showCreatedAt ? <TableHead>Submitted</TableHead> : null}
              <TableHead>SKU</TableHead>
              <TableHead>Product</TableHead>
              <TableHead>Seller</TableHead>
              <TableHead>Receipt</TableHead>
              <TableHead>Storage</TableHead>
              <TableHead>Original</TableHead>
              <TableHead>Available</TableHead>
              <TableHead>Listed</TableHead>
              <TableHead>Sold</TableHead>
              <TableHead>Expiry</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Stage</TableHead>
              {showDescription ? <TableHead>Description</TableHead> : null}
              {showMedia ? (
                <TableHead>Review</TableHead>
              ) : null}
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {listings.map((listing) => (
              <TableRow key={listing.id}>
                {showCreatedAt ? <TableCell>{listing.createdAtLabel || "--"}</TableCell> : null}
                <TableCell title={listing.skuId}>{shortSkuId(listing.skuId)}</TableCell>
                <TableCell>
                  {formatProductName(listing, products, commodities, attributes)}
                </TableCell>
                <TableCell>{listing.sellerName}</TableCell>
                <TableCell>{listing.receiptLabel}</TableCell>
                <TableCell>{formatStorageName(listing.storageUnit, storageUnits)}</TableCell>
                <TableCell>{listing.originalQuantity}</TableCell>
                <TableCell>{listing.availableUnits}</TableCell>
                <TableCell>{listing.listedQuantity}</TableCell>
                <TableCell>{listing.soldQuantity}</TableCell>
                <TableCell>{listing.bestBeforeLabel}</TableCell>
                <TableCell>{listing.status}</TableCell>
                <TableCell>{formatStage(listing.approvalStage)}</TableCell>
                {showDescription ? (
                  <TableCell className="max-w-64">{listing.description ?? ""}</TableCell>
                ) : null}
                {showMedia ? (
                  <TableCell>
                    <Button
                      size="sm"
                      type="button"
                      variant="outline"
                      onClick={() => setMediaListing(listing)}
                    >
                      <Eye aria-hidden="true" />
                      Review / Inspect
                    </Button>
                  </TableCell>
                ) : null}
                <TableCell>
                  <div className="flex justify-end gap-2">
                    {mode === "pending" ? (
                      <>
                        <Button
                          size="icon"
                          title={
                            showMedia && !isLotInspectionVerified(listing)
                              ? `Verify lot information first: ${getUnverifiedLotFieldLabels(listing).join(", ") || "open Review / Inspect"}`
                              : isExternalListing(listing)
                                ? "Allot product & approve"
                                : "Approve"
                          }
                          type="button"
                          disabled={
                            approveMutation.isPending ||
                            (showMedia && !isLotInspectionVerified(listing))
                          }
                          onClick={() => {
                            if (
                              showMedia &&
                              !isLotInspectionVerified(listing)
                            ) {
                              toast.error(
                                `Verify lot information before approving. Missing: ${
                                  getUnverifiedLotFieldLabels(listing).join(
                                    ", ",
                                  ) || "open Review / Inspect"
                                }.`,
                              );
                              setMediaListing(listing);
                              return;
                            }
                            if (isExternalListing(listing)) {
                              setAllottingListing(listing);
                              return;
                            }
                            approveMutation.mutate(listing);
                          }}
                        >
                          <Check aria-hidden="true" />
                          <span className="sr-only">Approve</span>
                        </Button>
                        <Button
                          size="icon"
                          title="Reject"
                          type="button"
                          variant="destructive"
                          onClick={() => setRejectingListing(listing)}
                        >
                          <X aria-hidden="true" />
                          <span className="sr-only">Reject</span>
                        </Button>
                      </>
                    ) : (
                      <>
                        <Button
                          size="icon"
                          title="Edit"
                          type="button"
                          variant="outline"
                          onClick={() => setEditingListing(listing)}
                        >
                          <Pencil aria-hidden="true" />
                          <span className="sr-only">Edit</span>
                        </Button>
                        <Button
                          size="icon"
                          title="Delete"
                          type="button"
                          variant="destructive"
                          disabled={deleteMutation.isPending}
                          onClick={() => setDeletingListing(listing)}
                        >
                          <Trash2 aria-hidden="true" />
                          <span className="sr-only">Delete</span>
                        </Button>
                      </>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <ListingEditDialog
        listing={editingListing}
        isOpen={Boolean(editingListing)}
        onOpenChange={(open) => {
          if (!open) {
            setEditingListing(undefined);
          }
        }}
        queryKeysToInvalidate={queryKeysToInvalidate}
      />
      <Dialog
        open={Boolean(deletingListing)}
        onOpenChange={(open) => {
          if (!open) {
            setDeletingListing(undefined);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Listing</DialogTitle>
            <DialogDescription>
              This action cannot be undone. Confirm that you want to delete this listing.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeletingListing(undefined)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={deleteMutation.isPending}
              onClick={() => {
                if (deletingListing) {
                  deleteMutation.mutate(deletingListing.id);
                }
              }}
            >
              {deleteMutation.isPending ? "Deleting" : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <ExternalAllotDialog
        listing={allottingListing}
        isOpen={Boolean(allottingListing)}
        onOpenChange={(open) => {
          if (!open) {
            setAllottingListing(undefined);
          }
        }}
        products={products}
        commodities={commodities}
        attributes={attributes}
        queryKeysToInvalidate={queryKeysToInvalidate}
      />
      <RejectDialog
        listing={rejectingListing}
        stage={stage}
        isOpen={Boolean(rejectingListing)}
        onOpenChange={(open) => {
          if (!open) {
            setRejectingListing(undefined);
          }
        }}
        queryKeysToInvalidate={queryKeysToInvalidate}
      />
      <MediaDetailsDialog
        listing={mediaListing}
        isOpen={Boolean(mediaListing)}
        onOpenChange={(open) => {
          if (!open) {
            setMediaListing(undefined);
          }
        }}
        onListingUpdated={(updated) => {
          setMediaListing((current) => {
            if (!current) return updated;
            return {
              ...current,
              ...updated,
              id: current.id,
              images: updated.images?.length ? updated.images : current.images,
              videos: updated.videos?.length ? updated.videos : current.videos,
              documents: updated.documents?.length
                ? updated.documents
                : current.documents,
            };
          });
        }}
        queryKeysToInvalidate={queryKeysToInvalidate}
      />
    </>
  );
}
