"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, ChevronLeft, ChevronRight, RefreshCw, X } from "lucide-react";
import * as React from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type ReviewRecord = {
  id: string;
  [key: string]: unknown;
};

type ReviewQueuePageProps<TRecord extends ReviewRecord> = {
  title: string;
  description: string;
  queryKey: readonly unknown[];
  columns: { name: string; label: string; render?: (record: TRecord) => React.ReactNode }[];
  list(): Promise<TRecord[]>;
  approve(id: string, allottedAmount?: number): Promise<unknown>;
  reject(id: string, reason: string): Promise<unknown>;
  /** When set, approve opens a dialog to enter/allot a custom amount. */
  getRequestedAmount?: (record: TRecord) => number;
};

export function ReviewQueuePage<TRecord extends ReviewRecord>({
  title,
  description,
  queryKey,
  columns,
  list,
  approve,
  reject,
  getRequestedAmount,
}: ReviewQueuePageProps<TRecord>) {
  const queryClient = useQueryClient();
  const [page, setPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(10);
  const [approvingRecord, setApprovingRecord] = React.useState<TRecord>();
  const [allotmentAmount, setAllotmentAmount] = React.useState("");
  const query = useQuery({ queryKey, queryFn: list });
  const totalRecords = query.data?.length ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalRecords / pageSize));
  const currentPage = Math.min(page, totalPages);
  const paginatedRecords = React.useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return query.data?.slice(start, start + pageSize) ?? [];
  }, [currentPage, pageSize, query.data]);

  const invalidate = () => queryClient.invalidateQueries({ queryKey });

  const approveMutation = useMutation({
    mutationFn: ({
      id,
      allottedAmount,
    }: {
      id: string;
      allottedAmount?: number;
    }) => approve(id, allottedAmount),
    onSuccess: async () => {
      await invalidate();
      setApprovingRecord(undefined);
      setAllotmentAmount("");
      toast.success("Request approved.");
    },
    onError: (error) =>
      toast.error(error instanceof Error ? error.message : "Approve failed."),
  });

  const rejectMutation = useMutation({
    mutationFn: (id: string) => reject(id, "Rejected by admin"),
    onSuccess: async () => {
      await invalidate();
      toast.success("Request rejected.");
    },
    onError: (error) =>
      toast.error(error instanceof Error ? error.message : "Reject failed."),
  });

  function openApprove(record: TRecord) {
    if (getRequestedAmount) {
      const requested = getRequestedAmount(record);
      setApprovingRecord(record);
      setAllotmentAmount(
        Number.isFinite(requested) && requested > 0 ? String(requested) : "",
      );
      return;
    }

    approveMutation.mutate({ id: record.id });
  }

  function submitAllotment(event: React.FormEvent) {
    event.preventDefault();
    if (!approvingRecord) {
      return;
    }

    const amount = Number(allotmentAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      toast.error("Enter an allotment amount greater than 0.");
      return;
    }

    approveMutation.mutate({
      id: approvingRecord.id,
      allottedAmount: amount,
    });
  }

  const requestedForDialog =
    approvingRecord && getRequestedAmount
      ? getRequestedAmount(approvingRecord)
      : undefined;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <p className="text-sm font-medium text-muted">Farmico Admin</p>
          <h1 className="text-2xl font-semibold tracking-normal text-foreground">
            {title}
          </h1>
          <p className="max-w-2xl text-sm leading-6 text-muted">{description}</p>
        </div>
        <Button variant="outline" onClick={() => query.refetch()}>
          <RefreshCw aria-hidden="true" />
          Refresh
        </Button>
      </div>

      <Card className="bg-surface">
        <CardHeader>
          <CardTitle className="text-base">Review queue</CardTitle>
          <CardDescription>
            Approvals are submitted through typed endpoint functions.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {query.isLoading ? (
            <div className="rounded-md border border-dashed border-border bg-surface-muted px-4 py-8 text-center text-sm text-muted">
              Loading queue.
            </div>
          ) : query.isError ? (
            <div className="rounded-md border border-dashed border-danger bg-surface-muted px-4 py-8 text-center text-sm text-danger">
              {query.error instanceof Error ? query.error.message : "Unable to load queue."}
            </div>
          ) : query.data?.length ? (
            <Table>
              <TableHeader>
                <TableRow>
                  {columns.map((column) => (
                    <TableHead key={column.name}>{column.label}</TableHead>
                  ))}
                  <TableHead className="w-36 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginatedRecords.map((record) => (
                  <TableRow key={record.id}>
                    {columns.map((column) => (
                      <TableCell key={column.name}>
                        {column.render
                          ? column.render(record)
                          : String(record[column.name] ?? "")}
                      </TableCell>
                    ))}
                    <TableCell>
                      <div className="flex justify-end gap-2">
                        <Button
                          size="icon"
                          title="Approve"
                          disabled={approveMutation.isPending}
                          onClick={() => openApprove(record)}
                        >
                          <Check aria-hidden="true" />
                          <span className="sr-only">Approve</span>
                        </Button>
                        <Button
                          size="icon"
                          title="Reject"
                          variant="destructive"
                          disabled={rejectMutation.isPending}
                          onClick={() => rejectMutation.mutate(record.id)}
                        >
                          <X aria-hidden="true" />
                          <span className="sr-only">Reject</span>
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="rounded-md border border-dashed border-border bg-surface-muted px-4 py-8 text-center text-sm text-muted">
              No pending requests.
            </div>
          )}
          {query.data?.length ? (
            <div className="mt-4 flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-muted">
                Showing {(currentPage - 1) * pageSize + 1}-
                {Math.min(currentPage * pageSize, totalRecords)} of {totalRecords}
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <NativeSelect
                  className="h-9 w-28"
                  value={String(pageSize)}
                  onChange={(event) => {
                    setPageSize(Number(event.target.value));
                    setPage(1);
                  }}
                  aria-label="Rows per page"
                >
                  {[10, 25, 50, 100].map((size) => (
                    <option key={size} value={size}>
                      {size} rows
                    </option>
                  ))}
                </NativeSelect>
                <span className="min-w-24 text-center text-sm text-muted">
                  Page {currentPage} of {totalPages}
                </span>
                <Button
                  size="icon"
                  type="button"
                  variant="outline"
                  disabled={currentPage <= 1}
                  onClick={() => setPage((currentPage) => Math.max(1, currentPage - 1))}
                  title="Previous page"
                >
                  <ChevronLeft aria-hidden="true" />
                  <span className="sr-only">Previous page</span>
                </Button>
                <Button
                  size="icon"
                  type="button"
                  variant="outline"
                  disabled={currentPage >= totalPages}
                  onClick={() =>
                    setPage((currentPage) => Math.min(totalPages, currentPage + 1))
                  }
                  title="Next page"
                >
                  <ChevronRight aria-hidden="true" />
                  <span className="sr-only">Next page</span>
                </Button>
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>

      <Dialog
        open={Boolean(approvingRecord)}
        onOpenChange={(open) => {
          if (!open) {
            setApprovingRecord(undefined);
            setAllotmentAmount("");
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Allot funds</DialogTitle>
            <DialogDescription>
              Enter the amount to credit. You can allot less than the requested
              amount.
            </DialogDescription>
          </DialogHeader>
          <form className="space-y-4" onSubmit={submitAllotment}>
            <div className="rounded-md border border-border bg-surface-muted px-3 py-2 text-sm text-muted">
              Requested:{" "}
              <span className="font-medium text-foreground">
                ₹
                {Number.isFinite(requestedForDialog)
                  ? Number(requestedForDialog).toLocaleString("en-IN", {
                      maximumFractionDigits: 2,
                    })
                  : "—"}
              </span>
            </div>
            <div className="space-y-2">
              <Label htmlFor="allottedAmount">Allotment amount (₹)</Label>
              <Input
                id="allottedAmount"
                name="allottedAmount"
                type="number"
                min="0.01"
                step="any"
                required
                value={allotmentAmount}
                onChange={(event) => setAllotmentAmount(event.target.value)}
                autoFocus
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setApprovingRecord(undefined);
                  setAllotmentAmount("");
                }}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={approveMutation.isPending}>
                {approveMutation.isPending ? "Approving" : "Approve & allot"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
