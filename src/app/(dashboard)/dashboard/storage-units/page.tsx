"use client";

import { ResourcePage } from "@/features/admin/resource-page";
import {
  storageUnitInputSchema,
  storageUnitsEndpoint,
  type StorageUnit,
} from "@/lib/api/endpoints/storage-units";
import { queryKeys } from "@/lib/queries/keys";

function getAddressPart(record: StorageUnit, key: keyof NonNullable<StorageUnit["address"]>) {
  return String(record.address?.[key] ?? "").trim();
}

export default function StorageUnitsPage() {
  return (
    <ResourcePage
      title="Storage Locations"
      description="Add and manage warehouses / cold stores. City values here power marketplace location filters."
      queryKey={queryKeys.storageUnits}
      schema={storageUnitInputSchema}
      fields={[
        {
          name: "storeId",
          label: "Store ID",
          render: (record) => record.storeId || record.name || "—",
        },
        {
          name: "type",
          label: "Type",
          type: "select",
          options: [
            { label: "Warehouse", value: "warehouse" },
            { label: "Cold Storage", value: "cold_storage" },
          ],
          render: (record) =>
            record.type === "cold_storage" ? "Cold Storage" : "Warehouse",
        },
        {
          name: "line1",
          label: "Address Line 1",
          render: (record) => getAddressPart(record, "line1") || "—",
        },
        {
          name: "line2",
          label: "Address Line 2",
          showInTable: false,
        },
        {
          name: "city",
          label: "City",
          render: (record) => getAddressPart(record, "city") || "—",
        },
        {
          name: "state",
          label: "State",
          render: (record) => getAddressPart(record, "state") || "—",
        },
        {
          name: "country",
          label: "Country",
          render: (record) => getAddressPart(record, "country") || "—",
        },
        {
          name: "postalCode",
          label: "Postal Code",
          showInTable: false,
        },
        {
          name: "location",
          label: "Location",
          showInCreate: false,
          showInEdit: false,
          render: (record) => record.location || "—",
        },
      ]}
      list={storageUnitsEndpoint.list}
      create={storageUnitsEndpoint.create}
      update={storageUnitsEndpoint.update}
      remove={storageUnitsEndpoint.remove}
      enableSearch
      searchPlaceholder="Search by store ID, city, state, or address"
      getSearchText={(record) =>
        [
          record.storeId,
          record.name,
          record.type,
          record.location,
          record.address?.line1,
          record.address?.line2,
          record.address?.city,
          record.address?.state,
          record.address?.country,
          record.address?.postalCode,
        ]
          .filter(Boolean)
          .join(" ")
      }
      getDefaults={(record) => ({
        storeId: record?.storeId ?? "",
        type: record?.type ?? "warehouse",
        line1: record?.address?.line1 ?? "",
        line2: record?.address?.line2 ?? "",
        city: record?.address?.city ?? "",
        state: record?.address?.state ?? "",
        country: record?.address?.country ?? "India",
        postalCode: record?.address?.postalCode ?? "",
      })}
    />
  );
}
