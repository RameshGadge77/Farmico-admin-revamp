"use client";

import { ResourcePage } from "@/features/admin/resource-page";
import { banInputSchema, bansEndpoint } from "@/lib/api/endpoints/bans";
import { queryKeys } from "@/lib/queries/keys";

export default function BansPage() {
  return (
    <ResourcePage
      title="Bans"
      description="Manage restricted users and ban records."
      queryKey={queryKeys.bans}
      schema={banInputSchema}
      fields={[
        {
          name: "targetType",
          label: "Target Type",
          type: "select",
          options: [
            { label: "User", value: "user" },
            { label: "Listing", value: "listing" },
            { label: "Broker", value: "broker" },
          ],
        },
        { name: "target", label: "Target" },
        { name: "reason", label: "Reason" },
        {
          name: "status",
          label: "Status",
          type: "select",
          options: [
            { label: "Active", value: "active" },
            { label: "Expired", value: "expired" },
          ],
        },
      ]}
      list={bansEndpoint.list}
      create={bansEndpoint.create}
      update={bansEndpoint.update}
      remove={bansEndpoint.remove}
      getDefaults={(record) => ({
        targetType: record?.targetType ?? "user",
        target: record?.target ?? "",
        reason: record?.reason ?? "",
        status: record?.status ?? "active",
      })}
    />
  );
}
