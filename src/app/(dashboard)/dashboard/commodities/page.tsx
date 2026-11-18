"use client";

import { ResourcePage } from "@/features/admin/resource-page";
import {
  commoditiesEndpoint,
  commodityInputSchema,
  type Commodity,
} from "@/lib/api/endpoints/commodities";
import { type CsvRow } from "@/lib/csv";
import { queryKeys } from "@/lib/queries/keys";

function buildCommodityCsvRows(commodities: Commodity[]): CsvRow[] {
  return commodities.map((record) => ({
    "Commodity ID": record.id,
    Name: record.name,
    Description: record.description ?? "",
    Active: record.isActive ? "active" : "inactive",
  }));
}

export default function CommoditiesPage() {
  return (
    <ResourcePage
      title="Commodities"
      description="Review and organize commodity master data."
      queryKey={queryKeys.commodities}
      schema={commodityInputSchema}
      fields={[
        { name: "name", label: "Name" },
        { name: "description", label: "Description" },
        { name: "isActive", label: "Active", type: "checkbox" },
      ]}
      list={commoditiesEndpoint.list}
      create={commoditiesEndpoint.create}
      update={commoditiesEndpoint.update}
      remove={commoditiesEndpoint.remove}
      enableSearch
      searchPlaceholder="Search commodities by name, description, or status"
      getSearchText={(record) =>
        [
          record.name,
          record.description,
          record.isActive ? "active" : "inactive",
        ]
          .filter(Boolean)
          .join(" ")
      }
      exportCsv={{
        filenamePrefix: "commodities",
        buildRows: buildCommodityCsvRows,
      }}
      getDefaults={(record) => ({
        name: record?.name ?? "",
        description: record?.description ?? "",
        isActive: record?.isActive ?? true,
      })}
    />
  );
}
