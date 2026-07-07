"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ShieldCheck, ShieldX } from "lucide-react";
import * as React from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/native-select";
import { ResourcePage } from "@/features/admin/resource-page";
import {
  userInputSchema,
  usersEndpoint,
  type UserRecord,
} from "@/lib/api/endpoints/users";
import { queryKeys } from "@/lib/queries/keys";

function UserBanAction({ record }: { record: UserRecord }) {
  const queryClient = useQueryClient();
  const isBanned = record.status === "inactive";

  const mutation = useMutation({
    mutationFn: () => (isBanned ? usersEndpoint.unban(record.id) : usersEndpoint.ban(record.id)),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.users });
      toast.success(isBanned ? "User unbanned." : "User banned.");
    },
    onError: (error) =>
      toast.error(error instanceof Error ? error.message : "Status update failed."),
  });

  const Icon = isBanned ? ShieldCheck : ShieldX;

  return (
    <Button
      size="icon"
      type="button"
      variant={isBanned ? "outline" : "destructive"}
      disabled={mutation.isPending}
      onClick={() => mutation.mutate()}
      title={isBanned ? "Unban user" : "Ban user"}
    >
      <Icon aria-hidden="true" />
      <span className="sr-only">{isBanned ? "Unban user" : "Ban user"}</span>
    </Button>
  );
}

function formatAmount(value: number) {
  return value.toLocaleString("en-IN", {
    maximumFractionDigits: 2,
    minimumFractionDigits: value % 1 === 0 ? 0 : 2,
  });
}

const userRoleFilterOptions = [
  { label: "All user types", value: "" },
  { label: "Buyers", value: "buyer" },
  { label: "Sellers", value: "seller" },
  { label: "Buyer + Seller", value: "buyer_seller" },
  { label: "Brokers", value: "broker" },
];

export default function UsersPage() {
  const [roleFilter, setRoleFilter] = React.useState("");

  return (
    <ResourcePage
      title="Users"
      description="Search, review, and manage platform user accounts."
      queryKey={queryKeys.users}
      schema={userInputSchema}
      fields={[
        { name: "name", label: "Name" },
        { name: "email", label: "Email", type: "email" },
        {
          name: "password",
          label: "Password",
          type: "password",
          showInTable: false,
          showInEdit: false,
        },
        {
          name: "role",
          label: "Role",
          type: "select",
          showInTable: false,
          showInEdit: false,
          options: [
            { label: "User", value: "user" },
            { label: "Admin", value: "admin" },
            { label: "Super Admin", value: "super_admin" },
          ],
        },
        {
          name: "license",
          label: "License",
          showInCreate: false,
          showInEdit: false,
        },
        {
          name: "availableFunds",
          label: "Available Funds",
          showInCreate: false,
          showInEdit: false,
          render: (record) => `\u20b9${formatAmount(record.availableFunds)}`,
        },
        { name: "status", label: "Status", showInEdit: false },
      ]}
      list={usersEndpoint.list}
      create={usersEndpoint.create}
      update={usersEndpoint.update}
      remove={usersEndpoint.remove}
      canRemove={false}
      enableSearch
      searchPlaceholder="Search users by name, email, license, status, or funds"
      filters={
        <NativeSelect
          className="h-10 w-full sm:w-48"
          value={roleFilter}
          onChange={(event) => setRoleFilter(event.target.value)}
          aria-label="Filter users by type"
        >
          {userRoleFilterOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </NativeSelect>
      }
      filterRecord={(record) => !roleFilter || record.licenseCategory === roleFilter}
      getSearchText={(record) =>
        [
          record.name,
          record.email,
          record.license,
          record.licenseCategory,
          record.availableFunds,
          record.status,
          record.phone,
        ]
          .filter((value) => value !== undefined && value !== null)
          .join(" ")
      }
      renderRowActions={(record) => <UserBanAction record={record} />}
      getDefaults={(record) => ({
        name: record?.name ?? "",
        email: record?.email ?? "",
        password: "",
        role: record?.role ?? "user",
        status: record?.status ?? "pending",
      })}
    />
  );
}
