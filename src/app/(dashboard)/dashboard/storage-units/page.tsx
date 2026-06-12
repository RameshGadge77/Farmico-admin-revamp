"use client";

import { ResourcePage } from "@/features/admin/resource-page";
import {
  storageUnitInputSchema,
  storageUnitsEndpoint,
} from "@/lib/api/endpoints/storage-units";
import { queryKeys } from "@/lib/queries/keys";

export default function StorageUnitsPage() {
  return (
    <ResourcePage
      title="Storage Units"
      description="Manage warehouses, storage locations, and inventory units."
      queryKey={queryKeys.storageUnits}
      schema={storageUnitInputSchema}
      fields={[
        { name: "storeId", label: "Store ID" },
        {
          name: "type",
          label: "Type",
          type: "select",
          options: [
            { label: "Warehouse", value: "warehouse" },
            { label: "Cold Storage", value: "cold_storage" },
          ],
        },
        { name: "line1", label: "Address Line 1" },
        { name: "line2", label: "Address Line 2" },
        { name: "city", label: "City" },
        { name: "state", label: "State" },
        { name: "country", label: "Country" },
        { name: "postalCode", label: "Postal Code" },
        {
          name: "capacityUnit",
          label: "Capacity Unit",
          type: "select",
          options: [
            { label: "Units", value: "units" },
            { label: "Kg", value: "kg" },
            { label: "Liters", value: "liters" },
            { label: "Cubic Meters", value: "cubic_meters" },
          ],
        },
        { name: "capacityTotal", label: "Capacity Total", type: "number" },
      ]}
      list={storageUnitsEndpoint.list}
      create={storageUnitsEndpoint.create}
      update={storageUnitsEndpoint.update}
      remove={storageUnitsEndpoint.remove}
      getDefaults={(record) => ({
        storeId: record?.storeId ?? "",
        type: record?.type ?? "warehouse",
        line1: record?.address?.line1 ?? "",
        line2: record?.address?.line2 ?? "",
        city: record?.address?.city ?? "",
        state: record?.address?.state ?? "",
        country: record?.address?.country ?? "India",
        postalCode: record?.address?.postalCode ?? "",
        capacityUnit: record?.capacity?.unit ?? "units",
        capacityTotal: record?.capacity?.total ?? 0,
      })}
    />
  );
}
