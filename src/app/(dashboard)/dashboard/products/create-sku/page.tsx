"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Upload } from "lucide-react";
import * as React from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { ResourcePage } from "@/features/admin/resource-page";
import {
  skuInputSchema,
  skusEndpoint,
  productsEndpoint,
  type Sku,
  type SkuBulkUploadResponse,
} from "@/lib/api/endpoints/products";
import { storageUnitsEndpoint } from "@/lib/api/endpoints/storage-units";
import { downloadCsv, type CsvRow } from "@/lib/csv";
import { queryKeys } from "@/lib/queries/keys";

type PopulatedReference = {
  _id?: unknown;
  id?: unknown;
  name?: unknown;
  value?: unknown;
  defaultQuantity?: unknown;
  storeId?: unknown;
  type?: unknown;
  address?: {
    line1?: unknown;
    city?: unknown;
    state?: unknown;
  };
};

function getReferenceDisplay(value: unknown) {
  if (value && typeof value === "object") {
    const reference = value as PopulatedReference;
    const addressLabel = [reference.address?.line1, reference.address?.city]
      .filter(Boolean)
      .join(", ");

    if (addressLabel) {
      return addressLabel;
    }

    return String(
      reference.name ??
        reference.value ??
        reference.storeId ??
        reference.id ??
        reference._id ??
        "",
    );
  }

  return String(value ?? "");
}

function getReferenceId(value: unknown) {
  if (value && typeof value === "object") {
    const reference = value as PopulatedReference;
    return String(reference.id ?? reference._id ?? "");
  }

  return String(value ?? "");
}

function getPackagingDisplay(value: unknown) {
  if (value && typeof value === "object") {
    const reference = value as PopulatedReference;
    const name = getReferenceDisplay(reference);
    const quantity = reference.defaultQuantity;

    if (name && quantity != null && quantity !== "") {
      return `${quantity}/${name}`;
    }

    return name;
  }

  return String(value ?? "");
}

function getProductOptionLabel(product: Awaited<ReturnType<typeof productsEndpoint.list>>[number]) {
  const name = product.name === "Unnamed product" ? "" : product.name;
  const attributes = [
    getReferenceDisplay(product.commodity),
    getReferenceDisplay(product.category),
    getPackagingDisplay(product.packagingUnit),
    getReferenceDisplay(product.qualityType),
  ].filter(Boolean);

  if (name && attributes.length) {
    return `${name} - ${attributes.join(" / ")}`;
  }

  return name || attributes.join(" / ") || product.id;
}

function getStorageUnitOptionLabel(
  unit: Awaited<ReturnType<typeof storageUnitsEndpoint.list>>[number],
) {
  return [unit.address.line1, unit.address.city].filter(Boolean).join(", ") || unit.storeId || unit.id;
}

function getOptionLabel(
  options: { label: string; value: string }[],
  value: unknown,
) {
  const id = getReferenceId(value);
  return options.find((option) => option.value === id)?.label;
}

function isMongoId(value: string) {
  return /^[a-f\d]{24}$/i.test(value);
}

function toDateInputValue(value?: string) {
  if (!value) {
    return "";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatDate(value?: string) {
  const dateValue = toDateInputValue(value);

  if (!dateValue) {
    return "";
  }

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(`${dateValue}T00:00:00`));
}

function getStorageUnitCsvLabel(
  value: unknown,
  options: { label: string; value: string }[],
  fallbackUnit?: string,
) {
  const resolvedLabel = getOptionLabel(options, value);
  const populatedLabel = getReferenceDisplay(value);

  return (
    resolvedLabel ||
    (!isMongoId(populatedLabel) ? populatedLabel : "") ||
    (fallbackUnit && !isMongoId(fallbackUnit) ? fallbackUnit : "") ||
    "Unknown storage unit"
  );
}

function buildSkuCsvRows(
  skus: Sku[],
  productOptions: { label: string; value: string }[],
  storageUnitOptions: { label: string; value: string }[],
): CsvRow[] {
  return skus.map((record) => ({
    "SKU ID": record.skuId || record.id,
    "Lot No.": record.receiptId,
    Product:
      getOptionLabel(productOptions, record.productId) ||
      getReferenceDisplay(record.productId) ||
      record.product,
    "Storage Unit": getStorageUnitCsvLabel(
      record.storageUnit,
      storageUnitOptions,
      record.unit,
    ),
    "Expiry Date": formatDate(record.bestBefore),
    "Brand Name": record.brandName ?? "",
    "Party name": record.partyName ?? "",
    Status: record.status,
  }));
}

function downloadSkuBulkReports(result: SkuBulkUploadResponse, prefix: string) {
  const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");

  if (result.unmatchedProducts.length) {
    downloadCsv(
      `${prefix}-unmatched-products-${stamp}.csv`,
      result.unmatchedProducts.map((row) => ({
        productName: row.productName,
        commodityHint: row.commodityHint ?? "",
        packQty: row.packQty ?? "",
        packType: row.packType ?? "",
        qualityHint: row.qualityHint ?? "",
        skuRowCount: row.skuRowCount,
        error: row.error,
        sampleReceiptIds: row.sampleReceiptIds.join("; "),
      })),
    );
  }

  if (result.notCreatedSKUs.length) {
    downloadCsv(
      `${prefix}-skus-not-created-${stamp}.csv`,
      result.notCreatedSKUs.map((row) => ({
        row: row.row ?? "",
        receiptId: row.receiptId ?? "",
        partyName: row.partyName ?? "",
        brandName: row.brandName ?? "",
        productName: row.productName ?? "",
        reason: row.reason,
      })),
    );
  }

  if (result.skippedSKUs.length) {
    downloadCsv(
      `${prefix}-skus-skipped-duplicate-lot-${stamp}.csv`,
      result.skippedSKUs.map((row) => ({
        row: row.row ?? "",
        receiptId: row.receiptId ?? "",
        partyName: row.partyName ?? "",
        brandName: row.brandName ?? "",
        productName: row.productName ?? "",
        reason: row.reason,
      })),
    );
  }
}

function SkuBulkUploadActions() {
  const queryClient = useQueryClient();
  const uploadInputRef = React.useRef<HTMLInputElement>(null);
  const previewInputRef = React.useRef<HTMLInputElement>(null);

  const uploadMutation = useMutation({
    mutationFn: ({ file, dryRun }: { file: File; dryRun: boolean }) =>
      skusEndpoint.bulkUpload(file, { dryRun }),
    onSuccess: (result, variables) => {
      if (!variables.dryRun) {
        void queryClient.invalidateQueries({ queryKey: queryKeys.skus });
      }

      downloadSkuBulkReports(
        result,
        variables.dryRun ? "sku-preview" : "sku-upload",
      );

      toast.success(
        variables.dryRun
          ? `Preview finished: ${result.successful} would create, ${result.skipped} skipped (duplicate lot), ${result.unmatchedProducts.length} unmatched products, ${result.notCreatedSKUs.length} not created.`
          : `Bulk upload finished: ${result.successful} created, ${result.skipped} skipped (duplicate lot), ${result.failed} failed.`,
      );

      if (
        result.unmatchedProducts.length ||
        result.notCreatedSKUs.length ||
        result.skippedSKUs.length
      ) {
        toast.message(
          `Downloaded report CSVs: ${result.unmatchedProducts.length} unmatched products, ${result.skippedSKUs.length} duplicate lots skipped, ${result.notCreatedSKUs.length} SKUs not created.`,
        );
      }
    },
    onError: (error) => {
      toast.error(
        error instanceof Error ? error.message : "Unable to upload SKUs CSV.",
      );
    },
  });

  const pending = uploadMutation.isPending;

  return (
    <>
      <Button
        type="button"
        variant="outline"
        disabled={pending}
        onClick={() => previewInputRef.current?.click()}
      >
        <Upload className="size-4" />
        {pending ? "Working" : "Preview unmatched"}
      </Button>
      <Button
        type="button"
        variant="outline"
        disabled={pending}
        onClick={() => uploadInputRef.current?.click()}
      >
        <Upload className="size-4" />
        {pending ? "Uploading" : "Bulk upload SKUs"}
      </Button>
      <input
        ref={previewInputRef}
        type="file"
        accept=".csv,text/csv"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) {
            uploadMutation.mutate({ file, dryRun: true });
          }
        }}
      />
      <input
        ref={uploadInputRef}
        type="file"
        accept=".csv,text/csv"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) {
            uploadMutation.mutate({ file, dryRun: false });
          }
        }}
      />
    </>
  );
}

export default function CreateSkuPage() {
  const productsQuery = useQuery({
    queryKey: queryKeys.products,
    queryFn: productsEndpoint.list,
  });
  const storageUnitsQuery = useQuery({
    queryKey: queryKeys.storageUnits,
    queryFn: storageUnitsEndpoint.list,
  });

  const productOptions =
    productsQuery.data?.map((product) => ({
      label: getProductOptionLabel(product),
      value: product.id,
    })) ?? [];
  const storageUnitOptions =
    storageUnitsQuery.data?.map((unit) => ({
      label: getStorageUnitOptionLabel(unit),
      value: unit.id,
    })) ?? [];

  return (
    <ResourcePage
      title="Create SKU"
      description="Create and configure new stock keeping units. Lot No. is stored as receipt ID."
      queryKey={queryKeys.skus}
      schema={skuInputSchema}
      // Temporarily hide bulk upload
      // headerActions={<SkuBulkUploadActions />}
      headerActions={null}
      fields={[
        { name: "receiptId", label: "Lot No." },
        {
          name: "productId",
          label: "Product",
          type: "select",
          options: productOptions,
          render: (record) =>
            getOptionLabel(productOptions, record.productId) ||
            getReferenceDisplay(record.productId) ||
            record.product,
        },
        {
          name: "storageUnit",
          label: "Storage Unit",
          type: "select",
          options: storageUnitOptions,
          render: (record) => {
            const resolvedLabel = getOptionLabel(storageUnitOptions, record.storageUnit);
            const populatedLabel = getReferenceDisplay(record.storageUnit);
            const fallbackLabel = record.unit;

            return (
              resolvedLabel ||
              (!isMongoId(populatedLabel) ? populatedLabel : "") ||
              (!isMongoId(fallbackLabel) ? fallbackLabel : "") ||
              "Unknown storage unit"
            );
          },
        },
        {
          name: "bestBefore",
          label: "Expiry Date",
          type: "date",
          render: (record) => formatDate(record.bestBefore),
        },
        { name: "brandName", label: "Brand Name" },
        { name: "partyName", label: "Party name" },
      ]}
      list={skusEndpoint.list}
      create={skusEndpoint.create}
      update={skusEndpoint.update}
      remove={skusEndpoint.remove}
      enableSearch
      searchPlaceholder="Search SKUs by ID, lot no., product, storage, brand, party, or status"
      getSearchText={(record) =>
        [
          record.skuId,
          record.id,
          record.receiptId,
          getOptionLabel(productOptions, record.productId) ||
            getReferenceDisplay(record.productId) ||
            record.product,
          getOptionLabel(storageUnitOptions, record.storageUnit) ||
            getReferenceDisplay(record.storageUnit) ||
            record.unit,
          formatDate(record.bestBefore),
          record.brandName,
          record.partyName,
          record.status,
        ]
          .filter((value) => value !== undefined && value !== null && `${value}`.trim())
          .join(" ")
      }
      exportCsv={{
        filenamePrefix: "skus",
        buildRows: (records) =>
          buildSkuCsvRows(records, productOptions, storageUnitOptions),
      }}
      getDefaults={(record) => ({
        receiptId: record?.receiptId ?? "",
        productId: getReferenceId(record?.productId),
        storageUnit: getReferenceId(record?.storageUnit),
        bestBefore: toDateInputValue(record?.bestBefore),
        brandName: record?.brandName ?? "",
        partyName: record?.partyName ?? "",
      })}
    />
  );
}
