"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  RefreshCw,
  Search,
} from "lucide-react";
import * as React from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  supportTicketsEndpoint,
  type SupportTicket,
  type SupportTicketStatus,
} from "@/lib/api/endpoints/support";
import { csvDateStamp, downloadCsv, type CsvRow } from "@/lib/csv";
import { queryKeys } from "@/lib/queries/keys";
import { cn } from "@/lib/utils";

const statusOptions = [
  { label: "All statuses", value: "" },
  { label: "Open", value: "open" },
  { label: "Pending", value: "pending" },
  { label: "Closed", value: "closed" },
];

const statusUpdateOptions: Array<{ label: string; value: SupportTicketStatus }> =
  [
    { label: "Open", value: "open" },
    { label: "Pending", value: "pending" },
    { label: "Closed", value: "closed" },
  ];

function formatDate(value?: string) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function getUserLabel(ticket: SupportTicket) {
  if (ticket.user && typeof ticket.user === "object") {
    return {
      name: ticket.user.name || "User",
      email: ticket.user.email || "-",
      phone: ticket.user.phone || "-",
    };
  }
  return {
    name: String(ticket.user || "User"),
    email: "-",
    phone: "-",
  };
}

function statusBadgeVariant(status: SupportTicketStatus) {
  if (status === "open") return "default";
  if (status === "pending") return "secondary";
  return "outline";
}

function buildTicketCsvRows(tickets: SupportTicket[]): CsvRow[] {
  return tickets.map((ticket) => {
    const user = getUserLabel(ticket);
    return {
      "Ticket ID": ticket.ticketNumber || ticket.id,
      Status: ticket.status,
      Query: ticket.query,
      Name: user.name,
      Email: user.email,
      Phone: user.phone,
      Images: ticket.imageUrls?.length ?? 0,
      "Created At": formatDate(ticket.createdAt),
      "Updated At": formatDate(ticket.updatedAt),
    };
  });
}

export default function HelpAndSupportPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(20);
  const [search, setSearch] = React.useState("");
  const [status, setStatus] = React.useState("");
  const [isExporting, setIsExporting] = React.useState(false);
  const deferredSearch = React.useDeferredValue(search.trim());

  const query = useQuery({
    queryKey: queryKeys.supportTickets(page, pageSize, deferredSearch, status),
    queryFn: () =>
      supportTicketsEndpoint.list({
        page,
        limit: pageSize,
        search: deferredSearch,
        status: status as SupportTicketStatus | "",
      }),
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({
      ticketId,
      nextStatus,
    }: {
      ticketId: string;
      nextStatus: SupportTicketStatus;
    }) => supportTicketsEndpoint.updateStatus(ticketId, nextStatus),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["support-tickets"] });
    },
  });

  const tickets = query.data?.tickets ?? [];
  const pagination = query.data?.pagination;
  const total = pagination?.total ?? 0;
  const totalPages = Math.max(1, pagination?.totalPages ?? 1);
  const currentPage = Math.min(page, totalPages);
  const firstRecord = total ? (currentPage - 1) * pageSize + 1 : 0;
  const lastRecord = Math.min(currentPage * pageSize, total);

  const handleDownloadCsv = async () => {
    try {
      setIsExporting(true);
      const exportLimit = Math.max(total, pageSize, tickets.length, 1);
      const response = await supportTicketsEndpoint.list({
        page: 1,
        limit: exportLimit,
        search: deferredSearch,
        status: status as SupportTicketStatus | "",
      });

      downloadCsv(
        `support-tickets-${csvDateStamp()}.csv`,
        buildTicketCsvRows(response.tickets),
      );
    } catch (error) {
      window.alert(
        error instanceof Error
          ? error.message
          : "Unable to download support tickets CSV.",
      );
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <p className="text-sm font-medium text-muted">Farmico Admin</p>
          <h1 className="text-2xl font-semibold tracking-normal text-foreground">
            Help & Support
          </h1>
          <p className="max-w-2xl text-sm leading-6 text-muted">
            Review user support tickets submitted from the app and update their
            status.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            onClick={handleDownloadCsv}
            disabled={!total || query.isLoading || isExporting}
          >
            <Download aria-hidden="true" />
            {isExporting ? "Downloading" : "Download CSV"}
          </Button>
          <Button variant="outline" onClick={() => query.refetch()}>
            <RefreshCw aria-hidden="true" />
            Refresh
          </Button>
        </div>
      </div>

      <Card className="bg-surface">
        <CardHeader>
          <CardTitle className="text-base">Support Tickets</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search
                className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted"
                aria-hidden="true"
              />
              <Input
                className="pl-9"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                placeholder="Search by ticket ID or query"
                aria-label="Search support tickets"
              />
            </div>
            <NativeSelect
              value={status}
              onChange={(event) => {
                setStatus(event.target.value);
                setPage(1);
              }}
              aria-label="Filter by status"
            >
              {statusOptions.map((option) => (
                <option key={option.value || "all"} value={option.value}>
                  {option.label}
                </option>
              ))}
            </NativeSelect>
          </div>

          {query.isLoading ? (
            <div className="rounded-md border border-dashed border-border bg-surface-muted px-4 py-8 text-center text-sm text-muted">
              Loading support tickets.
            </div>
          ) : query.isError ? (
            <div className="rounded-md border border-dashed border-danger bg-surface-muted px-4 py-8 text-center text-sm text-danger">
              {query.error instanceof Error
                ? query.error.message
                : "Unable to load support tickets."}
            </div>
          ) : tickets.length ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Ticket</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>User</TableHead>
                  <TableHead>Query</TableHead>
                  <TableHead>Images</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead>Updated</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {tickets.map((ticket) => {
                  const user = getUserLabel(ticket);
                  const isUpdating =
                    updateStatusMutation.isPending &&
                    updateStatusMutation.variables?.ticketId === ticket.id;

                  return (
                    <TableRow key={ticket.id}>
                      <TableCell className="font-medium">
                        {ticket.ticketNumber || ticket.id}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Badge variant={statusBadgeVariant(ticket.status)}>
                            {ticket.status}
                          </Badge>
                          <NativeSelect
                            className="h-8 min-w-28"
                            value={ticket.status}
                            disabled={isUpdating}
                            onChange={(event) => {
                              const nextStatus = event.target
                                .value as SupportTicketStatus;
                              updateStatusMutation.mutate({
                                ticketId: ticket.id,
                                nextStatus,
                              });
                            }}
                            aria-label={`Update status for ${ticket.ticketNumber}`}
                          >
                            {statusUpdateOptions.map((option) => (
                              <option key={option.value} value={option.value}>
                                {option.label}
                              </option>
                            ))}
                          </NativeSelect>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="space-y-1">
                          <div>{user.name}</div>
                          <div className="text-xs text-muted">{user.email}</div>
                          <div className="text-xs text-muted">{user.phone}</div>
                        </div>
                      </TableCell>
                      <TableCell className="max-w-72">
                        <span className="line-clamp-3">{ticket.query}</span>
                      </TableCell>
                      <TableCell>
                        {ticket.imageUrls?.length ? (
                          <div className="flex flex-wrap gap-2">
                            {ticket.imageUrls.map((url) => (
                              <a
                                key={url}
                                href={url}
                                target="_blank"
                                rel="noreferrer"
                                className={cn(
                                  "inline-flex items-center gap-1 text-xs text-primary underline-offset-2 hover:underline",
                                )}
                              >
                                View
                                <ExternalLink className="size-3" />
                              </a>
                            ))}
                          </div>
                        ) : (
                          "-"
                        )}
                      </TableCell>
                      <TableCell>{formatDate(ticket.createdAt)}</TableCell>
                      <TableCell>{formatDate(ticket.updatedAt)}</TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          ) : (
            <div className="rounded-md border border-dashed border-border bg-surface-muted px-4 py-8 text-center text-sm text-muted">
              No support tickets found.
            </div>
          )}

          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-muted">
              {total
                ? `Showing ${firstRecord}-${lastRecord} of ${total}`
                : "No records"}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <NativeSelect
                value={String(pageSize)}
                onChange={(event) => {
                  setPageSize(Number(event.target.value));
                  setPage(1);
                }}
                aria-label="Rows per page"
              >
                {[10, 20, 50].map((size) => (
                  <option key={size} value={size}>
                    {size} / page
                  </option>
                ))}
              </NativeSelect>
              <Button
                variant="outline"
                size="icon"
                disabled={currentPage <= 1}
                onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                aria-label="Previous page"
              >
                <ChevronLeft aria-hidden="true" />
              </Button>
              <span className="px-2 text-sm text-muted">
                Page {currentPage} of {totalPages}
              </span>
              <Button
                variant="outline"
                size="icon"
                disabled={currentPage >= totalPages}
                onClick={() =>
                  setPage((prev) => Math.min(totalPages, prev + 1))
                }
                aria-label="Next page"
              >
                <ChevronRight aria-hidden="true" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
