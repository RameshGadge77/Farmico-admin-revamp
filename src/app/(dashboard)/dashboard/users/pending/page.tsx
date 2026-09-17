"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Building,
  Calendar,
  CheckCircle,
  CreditCard,
  Eye,
  FileText,
  MapPin,
  Phone,
  RefreshCw,
  User,
  XCircle,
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
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  pendingUsersEndpoint,
  type PendingUser,
} from "@/lib/api/endpoints/users";
import { queryKeys } from "@/lib/queries/keys";

type AnyRecord = Record<string, unknown>;
type ApprovalAction = "approved" | "rejected";

function asRecord(value: unknown): AnyRecord | undefined {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as AnyRecord)
    : undefined;
}

function getText(record: unknown, keys: string[]) {
  const source = asRecord(record);
  if (!source) {
    return "";
  }

  for (const key of keys) {
    const value = source[key];
    if (value !== undefined && value !== null && String(value).trim()) {
      return String(value);
    }
  }

  return "";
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

function statusBadge(status?: string) {
  const normalized = status?.toLowerCase();

  if (normalized === "approved" || normalized === "verified" || normalized === "active") {
    return <Badge className="border-green-200 bg-green-50 text-green-700">Verified</Badge>;
  }

  if (normalized === "rejected") {
    return <Badge variant="destructive">Rejected</Badge>;
  }

  if (normalized === "pending") {
    return <Badge className="border-amber-200 bg-amber-50 text-amber-700">Pending</Badge>;
  }

  return <Badge variant="outline">No Data</Badge>;
}

function addressText(user: PendingUser) {
  const address =
    asRecord(user.defaultAddress) ??
    asRecord(user.addresses?.[0]) ??
    asRecord((user as AnyRecord).address);

  if (!address) {
    return "N/A";
  }

  return [
    getText(address, ["line1", "address"]),
    getText(address, ["line2"]),
    getText(address, ["city", "place"]),
    getText(address, ["state"]),
    getText(address, ["postalCode", "pincode"]),
    getText(address, ["country"]),
  ]
    .filter(Boolean)
    .join(", ") || "N/A";
}

function Field({ label, value }: { label: string; value?: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <p className="text-xs font-medium uppercase tracking-normal text-muted">{label}</p>
      <div className="text-sm font-medium text-foreground">{value || "N/A"}</div>
    </div>
  );
}

function VerificationSummary({ user }: { user: PendingUser }) {
  const aadhaar = asRecord(user.aadhaar);
  const pan = asRecord(user.pan);
  const gst = asRecord(user.gst);

  return (
    <div className="grid gap-2 text-xs">
      <div className="flex items-center justify-between gap-2">
        <span>Aadhaar</span>
        {statusBadge(getText(aadhaar, ["verification_status"]))}
      </div>
      <div className="flex items-center justify-between gap-2">
        <span>PAN</span>
        {statusBadge(getText(pan, ["verification_status"]))}
      </div>
      <div className="flex items-center justify-between gap-2">
        <span>GST</span>
        {statusBadge(getText(gst, ["verification_status", "status"]))}
      </div>
    </div>
  );
}

function UserDetailsDialog({
  user,
  onOpenChange,
}: {
  user?: PendingUser;
  onOpenChange(open: boolean): void;
}) {
  const aadhaar = asRecord(user?.aadhaar);
  const pan = asRecord(user?.pan);
  const gst = asRecord(user?.gst);

  return (
    <Dialog open={Boolean(user)} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle>Verification Details</DialogTitle>
          <DialogDescription>
            Review identity, tax, and business data before approving this user.
          </DialogDescription>
        </DialogHeader>

        {user ? (
          <div className="max-h-[calc(100dvh-12rem)] space-y-4 overflow-y-auto pr-1">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <User aria-hidden="true" />
                  User Information
                </CardTitle>
              </CardHeader>
              <CardContent className="grid gap-4 md:grid-cols-2">
                <Field label="Name" value={user.name} />
                <Field label="Email" value={user.email} />
                <Field label="Designation" value={user.designation} />
                <Field label="Company" value={user.companyName} />
                <Field label="Company Type" value={user.companyType} />
                <Field label="Date of Birth" value={formatDate(user.dateOfBirth)} />
                <Field label="Address" value={addressText(user)} />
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
                      value={formatAadhaar(getText(aadhaar, ["aadhaar_number", "aadhar_number"]))}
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
                      <Field
                        label="Trade Name"
                        value={getText(gst, ["trade_name"])}
                      />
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

function ApprovalDialog({
  user,
  action,
  onOpenChange,
}: {
  user?: PendingUser;
  action?: ApprovalAction;
  onOpenChange(open: boolean): void;
}) {
  const queryClient = useQueryClient();
  const isReject = action === "rejected";

  const mutation = useMutation({
    mutationFn: (rejectionReason: string) => {
      if (!user || !action) {
        return Promise.reject(new Error("No user selected."));
      }

      return action === "approved"
        ? pendingUsersEndpoint.approve(user.id)
        : pendingUsersEndpoint.reject(user.id, rejectionReason);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.pendingUsers });
      toast.success(action === "approved" ? "User approved." : "User rejected.");
      onOpenChange(false);
    },
    onError: (error) =>
      toast.error(error instanceof Error ? error.message : "Review action failed."),
  });

  return (
    <Dialog open={Boolean(user && action)} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {isReject ? (
              <XCircle aria-hidden="true" className="text-red-600" />
            ) : (
              <CheckCircle aria-hidden="true" className="text-green-600" />
            )}
            {isReject ? "Reject User" : "Approve User"}
          </DialogTitle>
          <DialogDescription>
            {isReject
              ? "Provide a reason before rejecting this user."
              : "Confirm approval after reviewing Aadhaar, PAN, and GST details."}
          </DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            const formData = new FormData(event.currentTarget);
            mutation.mutate(String(formData.get("rejectionReason") ?? ""));
          }}
        >
          <div className="rounded-md bg-surface-muted p-3 text-sm">
            <p>
              <strong>Name:</strong> {user?.name}
            </p>
            <p>
              <strong>Email:</strong> {user?.email}
            </p>
          </div>
          {isReject ? (
            <div className="space-y-2">
              <label className="text-sm font-medium" htmlFor="rejectionReason">
                Rejection Reason
              </label>
              <Input id="rejectionReason" name="rejectionReason" required />
            </div>
          ) : null}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant={isReject ? "destructive" : "default"}
              disabled={mutation.isPending}
            >
              {mutation.isPending
                ? isReject
                  ? "Rejecting"
                  : "Approving"
                : isReject
                  ? "Reject User"
                  : "Approve User"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function PendingUsersPage() {
  const [selectedUser, setSelectedUser] = React.useState<PendingUser>();
  const [reviewAction, setReviewAction] = React.useState<ApprovalAction>();
  const [reviewUser, setReviewUser] = React.useState<PendingUser>();
  const query = useQuery({
    queryKey: queryKeys.pendingUsers,
    queryFn: pendingUsersEndpoint.list,
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <p className="text-sm font-medium text-muted">Farmico Admin</p>
          <h1 className="text-2xl font-semibold tracking-normal text-foreground">
            Pending Users
          </h1>
          <p className="max-w-2xl text-sm leading-6 text-muted">
            Verify Aadhaar, PAN, GST, and business details before approving users.
          </p>
        </div>
        <Button variant="outline" onClick={() => query.refetch()}>
          <RefreshCw aria-hidden="true" />
          Refresh
        </Button>
      </div>

      <Card className="bg-surface">
        <CardHeader>
          <CardTitle className="text-base">Verification Queue</CardTitle>
        </CardHeader>
        <CardContent>
          {query.isLoading ? (
            <div className="rounded-md border border-dashed border-border bg-surface-muted px-4 py-8 text-center text-sm text-muted">
              Loading pending users.
            </div>
          ) : query.isError ? (
            <div className="rounded-md border border-dashed border-danger bg-surface-muted px-4 py-8 text-center text-sm text-danger">
              {query.error instanceof Error ? query.error.message : "Unable to load pending users."}
            </div>
          ) : query.data?.length ? (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>User</TableHead>
                    <TableHead>Company</TableHead>
                    <TableHead>Verification</TableHead>
                    <TableHead>Address</TableHead>
                    <TableHead>Submitted</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {query.data.map((user) => (
                    <TableRow key={user.id}>
                      <TableCell>
                        <div className="space-y-1">
                          <div className="font-medium">{user.name}</div>
                          <div className="text-sm text-muted">{user.email}</div>
                          {user.designation ? (
                            <div className="text-xs text-muted">{user.designation}</div>
                          ) : null}
                        </div>
                      </TableCell>
                      <TableCell>{user.companyName ?? "N/A"}</TableCell>
                      <TableCell>
                        <VerificationSummary user={user} />
                      </TableCell>
                      <TableCell className="max-w-72">{addressText(user)}</TableCell>
                      <TableCell>
                        <span className="inline-flex items-center gap-2">
                          <Calendar aria-hidden="true" className="size-4 text-muted" />
                          {formatDate(user.createdAt ?? user.submittedAt)}
                        </span>
                      </TableCell>
                      <TableCell>
                        <div className="flex justify-end gap-2">
                          <Button
                            size="sm"
                            type="button"
                            variant="outline"
                            onClick={() => setSelectedUser(user)}
                          >
                            <Eye aria-hidden="true" />
                            Details
                          </Button>
                          <Button
                            size="icon"
                            type="button"
                            title="Approve"
                            onClick={() => {
                              setReviewUser(user);
                              setReviewAction("approved");
                            }}
                          >
                            <CheckCircle aria-hidden="true" />
                            <span className="sr-only">Approve</span>
                          </Button>
                          <Button
                            size="icon"
                            type="button"
                            title="Reject"
                            variant="destructive"
                            onClick={() => {
                              setReviewUser(user);
                              setReviewAction("rejected");
                            }}
                          >
                            <XCircle aria-hidden="true" />
                            <span className="sr-only">Reject</span>
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="rounded-md border border-dashed border-border bg-surface-muted px-4 py-8 text-center text-sm text-muted">
              No pending users found.
            </div>
          )}
        </CardContent>
      </Card>

      <UserDetailsDialog
        user={selectedUser}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedUser(undefined);
          }
        }}
      />
      <ApprovalDialog
        user={reviewUser}
        action={reviewAction}
        onOpenChange={(open) => {
          if (!open) {
            setReviewUser(undefined);
            setReviewAction(undefined);
          }
        }}
      />
    </div>
  );
}
