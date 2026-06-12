"use client";

import { ResourcePage } from "@/features/admin/resource-page";
import { adminInputSchema, adminsEndpoint } from "@/lib/api/endpoints/admins";
import { queryKeys } from "@/lib/queries/keys";

export default function AdminsPage() {
  return (
    <ResourcePage
      title="Admins"
      description="Manage admin accounts, roles, and access controls."
      queryKey={queryKeys.admins}
      schema={adminInputSchema}
      fields={[
        { name: "name", label: "Name" },
        { name: "email", label: "Email", type: "email" },
        { name: "password", label: "Password", type: "password" },
        {
          name: "role",
          label: "Role",
          type: "select",
          options: [
            { label: "Admin", value: "admin" },
            { label: "Superadmin", value: "superadmin" },
          ],
        },
        {
          name: "status",
          label: "Status",
          type: "select",
          options: [
            { label: "Active", value: "active" },
            { label: "Inactive", value: "inactive" },
          ],
        },
      ]}
      list={adminsEndpoint.list}
      create={adminsEndpoint.create}
      update={adminsEndpoint.update}
      remove={adminsEndpoint.remove}
      getDefaults={(record) => ({
        name: record?.name ?? "",
        email: record?.email ?? "",
        password: "",
        role: record?.role ?? "admin",
        status: record?.status ?? "active",
      })}
    />
  );
}
