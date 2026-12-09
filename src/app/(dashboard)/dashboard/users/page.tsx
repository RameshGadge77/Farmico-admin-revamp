"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Building,
  CreditCard,
  FileText,
  MapPin,
  Phone,
  ShieldCheck,
  ShieldX,
  Upload,
  User,
  Wallet,
} from "lucide-react";
import * as React from "react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { NativeSelect } from "@/components/ui/native-select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ResourcePage } from "@/features/admin/resource-page";
import {
  userInputSchema,
  usersEndpoint,
  type UserDetail,
  type UserInput,
  type UserRecord,
} from "@/lib/api/endpoints/users";
import { type CsvRow } from "@/lib/csv";
import { queryKeys } from "@/lib/queries/keys";

type MarketplaceLicenseType = NonNullable<UserInput["licenseType"]>;

function toMarketplaceLicenseType(value: unknown): MarketplaceLicenseType {
  if (
    value === "basic" ||
    value === "premium" ||
    value === "enterprise" ||
    value === "broker"
  ) {
    return value;
  }
  return "";
}

function buildUserCsvRows(users: UserRecord[]): CsvRow[] {
  return users.map((record) => ({
    "User ID": record.id,
    Name: record.name ?? "",
    Email: record.email ?? "",
    Phone: record.phone ?? "",
    Role: record.role ?? "",
    License: record.license ?? "",
    "License Category": record.licenseCategory ?? "",
    "Available Funds": record.availableFunds ?? 0,
    Status: record.status ?? "",
  }));
}

type AnyRecord = Record<string, unknown>;

function asRecord(value: unknown): AnyRecord | undefined {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as AnyRecord;
  }
  return undefined;
}

function getText(record: AnyRecord | undefined, keys: string[]) {
  if (!record) {
    return "";
  }

  for (const key of keys) {
    const value = record[key];
    if (value !== undefined && value !== null && `${value}`.trim() !== "") {
      return String(value);
    }
  }

  return "";
}

function formatAmount(value: number) {
  return value.toLocaleString("en-IN", {
    maximumFractionDigits: 2,
    minimumFractionDigits: value % 1 === 0 ? 0 : 2,
  });
}

function formatDate(value?: string) {
  if (!value) {
    return "N/A";
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

function formatAadhaar(value: string) {
  const digits = value.replace(/\D/g, "");
  if (digits.length !== 12) {
    return value || "N/A";
  }

  return `${digits.slice(0, 4)} ${digits.slice(4, 8)} ${digits.slice(8)}`;
}

function titleCase(value?: string) {
  if (!value) {
    return "N/A";
  }

  return value
    .split(/[\s_-]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
}

function statusBadge(status?: string) {
  const normalized = status?.toLowerCase();

  if (normalized === "approved" || normalized === "verified" || normalized === "active") {
    return <Badge className="border-green-200 bg-green-50 text-green-700">Verified</Badge>;
  }

  if (normalized === "rejected" || normalized === "inactive") {
    return <Badge variant="destructive">{titleCase(normalized)}</Badge>;
  }

  if (normalized === "pending") {
    return <Badge className="border-amber-200 bg-amber-50 text-amber-700">Pending</Badge>;
  }

  return <Badge variant="outline">{status ? titleCase(status) : "No Data"}</Badge>;
}

function addressText(user: UserDetail) {
  const address =
    asRecord(user.defaultAddress) ??
    asRecord(user.addresses?.[0]) ??
    asRecord((user as AnyRecord).address);

  if (!address) {
    return "N/A";
  }

  return (
    [
      getText(address, ["line1", "address"]),
      getText(address, ["line2"]),
      getText(address, ["city", "place"]),
      getText(address, ["state"]),
      getText(address, ["postalCode", "pincode"]),
      getText(address, ["country"]),
    ]
      .filter(Boolean)
      .join(", ") || "N/A"
  );
}

function Field({ label, value }: { label: string; value?: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <p className="text-xs font-medium uppercase tracking-normal text-muted">{label}</p>
      <div className="text-sm font-medium text-foreground">{value || "N/A"}</div>
    </div>
  );
}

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

function UserDetailsDialog({
  userId,
  onOpenChange,
}: {
  userId?: string;
  onOpenChange(open: boolean): void;
}) {
  const detailQuery = useQuery({
    queryKey: [...queryKeys.users, "detail", userId],
    queryFn: () => usersEndpoint.get(userId!),
    enabled: Boolean(userId),
  });

  const user = detailQuery.data;
  const aadhaar = asRecord(user?.aadhaar);
  const pan = asRecord(user?.pan);
  const gst = asRecord(user?.gst);
  const approvedBy = asRecord(user?.approvedBy);

  return (
    <Dialog open={Boolean(userId)} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle>User Details</DialogTitle>
          <DialogDescription>
            Full account, license, funds, and verification information.
          </DialogDescription>
        </DialogHeader>

        {detailQuery.isLoading ? (
          <div className="rounded-md border border-dashed border-border px-4 py-10 text-center text-sm text-muted">
            Loading user details…
          </div>
        ) : detailQuery.isError ? (
          <div className="rounded-md border border-dashed border-danger px-4 py-10 text-center text-sm text-danger">
            {detailQuery.error instanceof Error
              ? detailQuery.error.message
              : "Unable to load user details."}
          </div>
        ) : user ? (
          <div className="max-h-[calc(100dvh-12rem)] space-y-4 overflow-y-auto pr-1">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <User aria-hidden="true" />
                  Account
                </CardTitle>
              </CardHeader>
              <CardContent className="grid gap-4 md:grid-cols-2">
                <Field label="Name" value={user.name} />
                <Field label="Email" value={user.email} />
                <Field label="Phone" value={user.phone} />
                <Field label="Role" value={titleCase(user.role)} />
                <Field label="Status" value={statusBadge(user.status)} />
                <Field label="License" value={user.license} />
                <Field label="Designation" value={user.designation} />
                <Field label="Company" value={user.companyName} />
                <Field label="Company Type" value={user.companyType} />
                <Field label="Date of Birth" value={formatDate(user.dateOfBirth)} />
                <Field label="Created" value={formatDate(user.createdAt)} />
                <Field label="Updated" value={formatDate(user.updatedAt)} />
                <Field
                  label="Approved By"
                  value={
                    [getText(approvedBy, ["name"]), getText(approvedBy, ["email"])]
                      .filter(Boolean)
                      .join(" — ") || undefined
                  }
                />
                <Field label="Address" value={addressText(user)} />
                {user.rejectionReason ? (
                  <Field label="Rejection / Ban Reason" value={user.rejectionReason} />
                ) : null}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Wallet aria-hidden="true" />
                  Funds
                </CardTitle>
              </CardHeader>
              <CardContent className="grid gap-4 md:grid-cols-2">
                <Field
                  label="Available Funds"
                  value={`\u20b9${formatAmount(user.availableFunds)}`}
                />
              </CardContent>
            </Card>

            <Tabs defaultValue="aadhaar">
              <TabsList>
                <TabsTrigger value="aadhaar">Aadhaar</TabsTrigger>
                <TabsTrigger value="pan">PAN</TabsTrigger>
                <TabsTrigger value="gst">GST</TabsTrigger>
              </TabsList>

              <TabsContent value="aadhaar">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-base">
                      <FileText aria-hidden="true" />
                      Aadhaar Verification
                    </CardTitle>
                    <CardDescription>Identity verification details.</CardDescription>
                  </CardHeader>
                  <CardContent className="grid gap-4 md:grid-cols-2">
                    <Field
                      label="Aadhaar Number"
                      value={formatAadhaar(
                        getText(aadhaar, ["aadhaar_number", "aadhar_number"]),
                      )}
                    />
                    <Field label="Age Band" value={getText(aadhaar, ["age_band"])} />
                    <Field label="Gender" value={getText(aadhaar, ["gender"])} />
                    <Field label="State" value={getText(aadhaar, ["state"])} />
                    <Field
                      label="Mobile Number"
                      value={
                        <span className="inline-flex items-center gap-2">
                          <Phone aria-hidden="true" className="size-4 text-muted" />
                          {getText(aadhaar, ["mobile_number"]) || "N/A"}
                        </span>
                      }
                    />
                    <Field
                      label="Verification Status"
                      value={statusBadge(getText(aadhaar, ["verification_status"]))}
                    />
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="pan">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-base">
                      <CreditCard aria-hidden="true" />
                      PAN Verification
                    </CardTitle>
                    <CardDescription>Permanent Account Number verification details.</CardDescription>
                  </CardHeader>
                  <CardContent className="grid gap-4 md:grid-cols-2">
                    <Field label="PAN Number" value={getText(pan, ["pan_number"])} />
                    <Field label="Name on PAN" value={getText(pan, ["name"])} />
                    <Field label="Gender" value={getText(pan, ["gender"])} />
                    <Field
                      label="Last Update Date"
                      value={formatDate(getText(pan, ["last_update_date"]))}
                    />
                    <Field
                      label="Verification Status"
                      value={statusBadge(getText(pan, ["verification_status"]))}
                    />
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="gst">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-base">
                      <Building aria-hidden="true" />
                      GST Verification
                    </CardTitle>
                    <CardDescription>Business registration and GST details.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid gap-4 md:grid-cols-2">
                      <Field label="GST Number" value={getText(gst, ["number", "gst_number"])} />
                      <Field label="GST Status" value={statusBadge(getText(gst, ["status"]))} />
                      <Field
                        label="Legal Name"
                        value={getText(gst, ["legal_name_of_business", "legal_name"])}
                      />
                      <Field label="Trade Name" value={getText(gst, ["trade_name"])} />
                      <Field
                        label="Date of Registration"
                        value={formatDate(getText(gst, ["date_of_registration"]))}
                      />
                      <Field
                        label="Constitution"
                        value={getText(gst, ["constitution_of_business"])}
                      />
                      <Field label="Tax Payer Type" value={getText(gst, ["tax_payer_type"])} />
                      <Field
                        label="Verification Status"
                        value={statusBadge(getText(gst, ["verification_status"]))}
                      />
                    </div>
                    <Field
                      label="Business Address"
                      value={
                        <span className="inline-flex items-start gap-2">
                          <MapPin aria-hidden="true" className="mt-0.5 size-4 text-muted" />
                          <span>
                            {[
                              getText(gst, ["address", "principal_place_of_business"]),
                              getText(gst, ["place"]),
                              getText(gst, ["state"]),
                              getText(gst, ["pincode"]),
                            ]
                              .filter(Boolean)
                              .join(", ") || "N/A"}
                          </span>
                        </span>
                      }
                    />
                    {Array.isArray(gst?.nature_of_business_activities) &&
                    gst.nature_of_business_activities.length ? (
                      <div className="space-y-2">
                        <p className="text-xs font-medium uppercase tracking-normal text-muted">
                          Nature of Business Activities
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {gst.nature_of_business_activities.map((activity, index) => (
                            <Badge key={`${activity}-${index}`} variant="outline">
                              {String(activity)}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    ) : null}
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

const userRoleFilterOptions = [
  { label: "All user types", value: "" },
  { label: "Buyers", value: "buyer" },
  { label: "Sellers", value: "seller" },
  { label: "Buyer + Seller", value: "buyer_seller" },
  { label: "Brokers", value: "broker" },
];

function UserBulkUploadActions() {
  const queryClient = useQueryClient();
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const uploadMutation = useMutation({
    mutationFn: (file: File) => usersEndpoint.bulkUpload(file),
    onSuccess: (result) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.users });
      const firstError = result.errors[0];
      toast.success(
        `Bulk upload finished: ${result.successful} created, ${result.failed} failed.`,
      );
      if (firstError?.error) {
        toast.message(
          `First error (row ${firstError.row ?? "?"}): ${firstError.error}`,
        );
      }
    },
    onError: (error) => {
      toast.error(
        error instanceof Error ? error.message : "Unable to upload users CSV.",
      );
    },
  });

  return (
    <>
      <Button
        type="button"
        variant="outline"
        disabled={uploadMutation.isPending}
        onClick={() => fileInputRef.current?.click()}
      >
        <Upload className="size-4" />
        {uploadMutation.isPending ? "Uploading" : "Bulk upload users"}
      </Button>
      <input
        ref={fileInputRef}
        type="file"
        accept=".csv,text/csv"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) {
            uploadMutation.mutate(file);
          }
        }}
      />
    </>
  );
}

export default function UsersPage() {
  const [roleFilter, setRoleFilter] = React.useState("");
  const [selectedUserId, setSelectedUserId] = React.useState<string>();

  return (
    <>
      <ResourcePage
        title="Users"
        description="Search, review, and manage platform user accounts."
        queryKey={queryKeys.users}
        schema={userInputSchema}
        // Temporarily hide bulk upload
        // headerActions={<UserBulkUploadActions />}
        headerActions={null}
        fields={[
          { name: "name", label: "Name" },
          { name: "email", label: "Email", type: "email" },
          {
            name: "phone",
            label: "Phone",
            render: (record) => record.phone || "—",
          },
          {
            name: "password",
            label: "Password",
            type: "password",
            showInTable: false,
            showInEdit: false,
          },
          {
            name: "licenseType",
            label: "Role",
            type: "select",
            options: [
              { label: "Buyer", value: "basic" },
              { label: "Seller", value: "premium" },
              { label: "Buyer + Seller", value: "enterprise" },
              { label: "Broker", value: "broker" },
            ],
            render: (record) => record.license || "—",
          },
          {
            name: "role",
            label: "Admin access",
            type: "select",
            showInTable: false,
            showInEdit: false,
            showInCreate: false,
            options: [
              { label: "User", value: "user" },
              { label: "Admin", value: "admin" },
              { label: "Super Admin", value: "super_admin" },
            ],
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
        onRowClick={(record) => setSelectedUserId(record.id)}
        exportCsv={{
          filenamePrefix: "users",
          buildRows: buildUserCsvRows,
        }}
        getDefaults={(record): Partial<UserInput> => ({
          name: record?.name ?? "",
          email: record?.email ?? "",
          phone: record?.phone ?? "",
          password: "",
          licenseType: toMarketplaceLicenseType(record?.licenseType),
          role: record?.role ?? "user",
          status: record?.status ?? "pending",
        })}
      />

      <UserDetailsDialog
        userId={selectedUserId}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedUserId(undefined);
          }
        }}
      />
    </>
  );
}
