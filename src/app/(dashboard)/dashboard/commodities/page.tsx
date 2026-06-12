"use client";

import { ResourcePage } from "@/features/admin/resource-page";
import { commoditiesEndpoint, commodityInputSchema } from "@/lib/api/endpoints/commodities";
import { queryKeys } from "@/lib/queries/keys";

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
      getDefaults={(record) => ({
        name: record?.name ?? "",
        description: record?.description ?? "",
        isActive: record?.isActive ?? true,
      })}
    />
  );
}
