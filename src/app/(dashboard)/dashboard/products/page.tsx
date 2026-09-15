"use client";

import { useQuery } from "@tanstack/react-query";
import { ListChecks } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { ResourcePage } from "@/features/admin/resource-page";
import { commoditiesEndpoint } from "@/lib/api/endpoints/commodities";
import { productAttributesEndpoint } from "@/lib/api/endpoints/product-attributes";
import {
  productInputSchema,
  productsEndpoint,
  type Product,
} from "@/lib/api/endpoints/products";
import { type CsvRow } from "@/lib/csv";
import { queryKeys } from "@/lib/queries/keys";

type PopulatedReference = {
  _id?: unknown;
  name?: unknown;
  value?: unknown;
};

function getReferenceDisplay(value: unknown) {
  if (value && typeof value === "object") {
    const reference = value as PopulatedReference;
    return String(reference.name ?? reference.value ?? reference._id ?? "");
  }

  return String(value ?? "");
}

function getReferenceId(value: unknown) {
  if (value && typeof value === "object") {
    return String((value as PopulatedReference)._id ?? "");
  }

  return String(value ?? "");
}

function getAttributeLabel(attribute: { name: string; value: string }) {
  return attribute.name === attribute.value
    ? attribute.name
    : `${attribute.name} (${attribute.value})`;
}

function buildProductCsvRows(products: Product[]): CsvRow[] {
  return products.map((record) => ({
    "Product ID": record.id,
    Name: record.name,
    Commodity: getReferenceDisplay(record.commodity),
    Packaging: getReferenceDisplay(record.packagingUnit),
    Category: getReferenceDisplay(record.category),
    Quality: getReferenceDisplay(record.qualityType),
    "Lowest Tradeable Unit": record.lowestTradeableUnit,
    Origin: record.origin ?? "",
    "Gross Weight per Unit (kg)": record.grossWeightPerUnit ?? "",
    "API %": record.apiPercent ?? "",
    Description: record.description ?? "",
  }));
}

function ProductListingActions({ record }: { record: Product }) {
  return (
    <Button asChild size="sm" type="button" variant="outline" title="View listings">
      <Link href={`/dashboard/products/${record.id}/listings`}>
        <ListChecks aria-hidden="true" />
        Listings
      </Link>
    </Button>
  );
}

export default function ProductsPage() {
  const commoditiesQuery = useQuery({
    queryKey: queryKeys.commodities,
    queryFn: commoditiesEndpoint.list,
  });
  const attributesQuery = useQuery({
    queryKey: queryKeys.attributes,
    queryFn: productAttributesEndpoint.list,
  });

  const commodityOptions =
    commoditiesQuery.data
      ?.filter((commodity) => commodity.isActive)
      .map((commodity) => ({ label: commodity.name, value: commodity.id })) ?? [];
  const attributeOptions = attributesQuery.data?.filter((attribute) => attribute.isActive) ?? [];
  const packagingOptions = attributeOptions
    .filter((attribute) => attribute.type === "packaging")
    .map((attribute) => ({ label: getAttributeLabel(attribute), value: attribute.id }));
  const categoryOptions = attributeOptions
    .filter((attribute) => attribute.type === "category")
    .map((attribute) => ({ label: getAttributeLabel(attribute), value: attribute.id }));
  const qualityOptions = attributeOptions
    .filter((attribute) => attribute.type === "quality")
    .map((attribute) => ({ label: getAttributeLabel(attribute), value: attribute.id }));

  return (
    <ResourcePage
      title="Products"
      description="Manage product catalog entries and SKU relationships."
      queryKey={queryKeys.products}
      schema={productInputSchema}
      fields={[
        {
          name: "commodity",
          label: "Commodity",
          type: "select",
          options: commodityOptions,
          render: (record) => getReferenceDisplay(record.commodity),
        },
        {
          name: "packagingUnit",
          label: "Packaging",
          type: "select",
          options: packagingOptions,
          render: (record) => getReferenceDisplay(record.packagingUnit),
        },
        {
          name: "category",
          label: "Category",
          type: "select",
          options: categoryOptions,
          render: (record) => getReferenceDisplay(record.category),
        },
        {
          name: "qualityType",
          label: "Quality",
          type: "select",
          options: qualityOptions,
          render: (record) => getReferenceDisplay(record.qualityType),
        },
        { name: "lowestTradeableUnit", label: "Lowest Tradeable Unit", type: "number" },
        { name: "origin", label: "Origin" },
        {
          name: "grossWeightPerUnit",
          label: "Gross Weight per Unit / kg",
          type: "number",
        },
        {
          name: "apiPercent",
          label: "API % (optional)",
          type: "number",
        },
        { name: "description", label: "Description" },
      ]}
      list={productsEndpoint.list}
      create={productsEndpoint.create}
      update={productsEndpoint.update}
      remove={productsEndpoint.remove}
      enableSearch
      searchPlaceholder="Search products by commodity, packaging, category, quality, or description"
      getSearchText={(record) =>
        [
          record.name,
          getReferenceDisplay(record.commodity),
          getReferenceDisplay(record.packagingUnit),
          getReferenceDisplay(record.category),
          getReferenceDisplay(record.qualityType),
          record.lowestTradeableUnit,
          record.origin,
          record.grossWeightPerUnit,
          record.apiPercent,
          record.description,
        ]
          .filter((value) => value !== undefined && value !== null)
          .join(" ")
      }
      renderRowActions={(record) => <ProductListingActions record={record} />}
      exportCsv={{
        filenamePrefix: "products",
        buildRows: buildProductCsvRows,
      }}
      getDefaults={(record) => ({
        commodity: getReferenceId(record?.commodity),
        packagingUnit: getReferenceId(record?.packagingUnit),
        category: getReferenceId(record?.category),
        qualityType: getReferenceId(record?.qualityType),
        lowestTradeableUnit: record?.lowestTradeableUnit ?? 1,
        origin: record?.origin ?? "",
        grossWeightPerUnit: record?.grossWeightPerUnit,
        apiPercent: record?.apiPercent,
        description: record?.description ?? "",
      })}
    />
  );
}
