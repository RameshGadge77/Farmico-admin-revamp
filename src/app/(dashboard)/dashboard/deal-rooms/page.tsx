"use client";

import { useQuery } from "@tanstack/react-query";
import {
  ChevronLeft,
  ChevronRight,
  CircleDollarSign,
  Download,
  RefreshCw,
  Search,
  Users,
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
  dealRoomsEndpoint,
  type DealRoom,
} from "@/lib/api/endpoints/deal-rooms";
import { csvDateStamp, downloadCsv, type CsvRow } from "@/lib/csv";
import { queryKeys } from "@/lib/queries/keys";
import { cn } from "@/lib/utils";

const statusOptions = [
  { label: "All statuses", value: "" },
  { label: "Open", value: "open" },
  { label: "In negotiation", value: "in_negotiation" },
  { label: "Agreement pending", value: "agreement_pending" },
  { label: "Agreed", value: "agreed" },
  { label: "Completed", value: "completed" },
  { label: "Cancelled", value: "cancelled" },
  { label: "Disputed", value: "disputed" },
];

function titleCase(value?: string) {
  return String(value ?? "")
    .split(/[\s_-]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function getUserName(value: unknown) {
  if (value && typeof value === "object") {
    const user = value as {
      name?: unknown;
      fullName?: unknown;
      email?: unknown;
      phone?: unknown;
      companyName?: unknown;
    };
    return String(
      user.fullName ?? user.name ?? user.companyName ?? user.email ?? user.phone ?? "Unknown",
    );
  }

  return value ? String(value) : "-";
}

function getReferenceName(value: unknown) {
  if (value && typeof value === "object") {
    const reference = value as {
      name?: unknown;
      value?: unknown;
      symbol?: unknown;
      skuId?: unknown;
    };
    return String(reference.name ?? reference.value ?? reference.symbol ?? reference.skuId ?? "-");
  }

  return value ? String(value) : "-";
}

function isMongoObjectId(value: string) {
  return /^[a-f\d]{24}$/i.test(value);
}

function getProductAttributeName(value: unknown) {
  const label = getReferenceName(value).trim();
  return label && label !== "-" && !isMongoObjectId(label) ? label : "";
}

function getNumericValue(value: unknown) {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
  }

  return undefined;
}

function formatKgQuantity(value: unknown) {
  const quantity = getNumericValue(value);

  if (quantity === undefined || quantity <= 0) {
    return "";
  }

  return `${formatAmount(quantity)} kg`;
}

function getProductDisplayName(value: unknown) {
  if (!value || typeof value !== "object") {
    return value ? String(value) : "-";
  }

  const packagingUnit = (value as { packagingUnit?: unknown }).packagingUnit as
    | { defaultQuantity?: unknown }
    | undefined;
  const product = value as {
    name?: unknown;
    value?: unknown;
    qualityType?: unknown;
    packagingUnit?: unknown;
    lowestTradeableUnit?: unknown;
  };
  const parts = [
    getProductAttributeName(product.name ?? product.value),
    getProductAttributeName(product.packagingUnit),
    formatKgQuantity(packagingUnit?.defaultQuantity ?? product.lowestTradeableUnit),
    getProductAttributeName(product.qualityType),
  ]
    .map((part) => part.trim())
    .filter(Boolean);

  return parts.length ? parts.join(" - ") : getReferenceName(value);
}

function formatDate(value?: string) {
  if (!value) {
    return "-";
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "-";
  }

  return date.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function formatAmount(value: number) {
  return value.toLocaleString("en-IN", {
    maximumFractionDigits: 2,
    minimumFractionDigits: value % 1 === 0 ? 0 : 2,
  });
}

function getTradeValue(room: DealRoom) {
  const value = (room.quantity ?? 0) * (room.price ?? 0);
  return Number.isFinite(value) ? value : 0;
}

function getCompletionPercent(value: unknown, checklist: DealRoom["coordinationChecklist"]) {
  if (value && typeof value === "object") {
    const completion = value as {
      percent?: unknown;
      completed?: unknown;
      total?: unknown;
    };
    if (typeof completion.percent === "number" && Number.isFinite(completion.percent)) {
      return Math.max(0, Math.min(100, Math.round(completion.percent)));
    }
    if (
      typeof completion.completed === "number" &&
      typeof completion.total === "number" &&
      completion.total > 0
    ) {
      return Math.round((completion.completed / completion.total) * 100);
    }
  }

  const total = checklist?.length ?? 0;
  if (!total) {
    return 0;
  }

  const done = (checklist ?? []).filter((item) => item.status === "done").length;
  return Math.round((done / total) * 100);
}

function buildDealRoomCsvRows(rooms: DealRoom[]): CsvRow[] {
  return rooms.map((room) => {
    const buyerCompletion = getCompletionPercent(
      room.buyerSideCompletion,
      room.coordinationChecklist,
    );
    const sellerCompletion = getCompletionPercent(
      room.sellerSideCompletion,
      room.coordinationChecklist,
    );

    return {
      "Deal ID": room.id,
      "Deal Code": room.dealCode ?? "",
      Title: room.title ?? "",
      Status: titleCase(room.status),
      Product: getProductDisplayName(room.productId),
      Symbol: room.symbol ?? "",
      Quantity: room.quantity ?? "",
      Price: room.price ?? "",
      "Trade Value": getTradeValue(room),
      Buyer: getUserName(room.buyerId),
      Seller: getUserName(room.sellerId),
      "Assignment Mode": titleCase(room.assignmentMode),
      "Buyer Broker": getUserName(room.buyerBrokerId ?? room.invitedBuyerBrokerId),
      "Seller Broker": getUserName(room.sellerBrokerId ?? room.invitedSellerBrokerId),
      "Common Broker": getUserName(room.commonBrokerId ?? room.invitedCommonBrokerId),
      "Broker Coordination Status": titleCase(room.brokerCoordinationStatus),
      "Buyer Broker Commission": room.buyerBrokerCommission?.amount ?? 0,
      "Seller Broker Commission": room.sellerBrokerCommission?.amount ?? 0,
      "Buyer Completion %": buyerCompletion,
      "Seller Completion %": sellerCompletion,
      "Created At": formatDate(room.createdAt),
      "Updated At": formatDate(room.updatedAt ?? room.createdAt),
      "Closed At": room.closedAt ? formatDate(room.closedAt) : "",
    };
  });
}

function StatusBadge({ status }: { status: string }) {
  const variant = status === "completed" ? "default" : status === "disputed" ? "destructive" : "secondary";

  return <Badge variant={variant}>{titleCase(status)}</Badge>;
}

function ProgressBar({ label, value }: { label: string; value: number }) {
  return (
    <div className="min-w-32 space-y-1">
      <div className="flex items-center justify-between gap-3 text-xs text-muted">
        <span>{label}</span>
        <span>{value}%</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-surface-muted">
        <div
          className={cn(
            "h-full rounded-full",
            value >= 100 ? "bg-primary" : value > 0 ? "bg-accent" : "bg-border",
          )}
          style={{ width: `${value}%` }}
        />
      </div>
    </div>
  );
}

function StatTile({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: string;
  icon: typeof Users;
}) {
  return (
    <Card className="bg-surface">
      <CardContent className="flex items-center gap-3 p-4">
        <div className="flex size-10 items-center justify-center rounded-md bg-surface-muted text-primary">
          <Icon className="size-5" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase text-muted">{label}</p>
          <p className="truncate text-lg font-semibold text-foreground">{value}</p>
        </div>
      </CardContent>
    </Card>
  );
}

export default function DealRoomsPage() {
  const [page, setPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(20);
  const [search, setSearch] = React.useState("");
  const [status, setStatus] = React.useState("");
  const [isExporting, setIsExporting] = React.useState(false);
  const deferredSearch = React.useDeferredValue(search.trim());

  const query = useQuery({
    queryKey: queryKeys.dealRooms(page, pageSize, deferredSearch, status),
    queryFn: () =>
      dealRoomsEndpoint.list({
        page,
        limit: pageSize,
        search: deferredSearch,
        status,
      }),
  });

  const rooms = query.data?.data ?? [];
  const pagination = query.data?.pagination;
  const total = pagination?.total ?? 0;
  const totalPages = Math.max(1, pagination?.totalPages ?? 1);
  const currentPage = Math.min(page, totalPages);
  const firstRecord = total ? (currentPage - 1) * pageSize + 1 : 0;
  const lastRecord = Math.min(currentPage * pageSize, total);
  const activeRooms = rooms.filter(
    (room) => !["completed", "cancelled"].includes(room.status),
  ).length;
  const pageTradeValue = rooms.reduce((sum, room) => sum + getTradeValue(room), 0);
  const brokeredRooms = rooms.filter(
    (room) =>
      room.buyerBrokerId ||
      room.sellerBrokerId ||
      room.commonBrokerId ||
      room.invitedBuyerBrokerId ||
      room.invitedSellerBrokerId ||
      room.invitedCommonBrokerId,
  ).length;

  const handleDownloadCsv = async () => {
    try {
      setIsExporting(true);
      const exportLimit = Math.max(total, pageSize, rooms.length, 1);
      const response = await dealRoomsEndpoint.list({
        page: 1,
        limit: exportLimit,
        search: deferredSearch,
        status,
      });
      const exportRows = buildDealRoomCsvRows(response.data);
      const statusSuffix = status ? `-${status}` : "";

      downloadCsv(`deal-rooms${statusSuffix}-${csvDateStamp()}.csv`, exportRows);
    } catch (error) {
      window.alert(
        error instanceof Error ? error.message : "Unable to download deal rooms CSV.",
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
            Deal Rooms
          </h1>
          <p className="max-w-2xl text-sm leading-6 text-muted">
            Monitor buyer, seller, and broker coordination across active marketplace deals.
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

      <div className="grid gap-3 sm:grid-cols-3">
        <StatTile label="Visible deals" value={String(total)} icon={Users} />
        <StatTile label="Active on page" value={String(activeRooms)} icon={RefreshCw} />
        <StatTile
          label="Page trade value"
          value={`₹${formatAmount(pageTradeValue)}`}
          icon={CircleDollarSign}
        />
      </div>

      <Card className="bg-surface">
        <CardHeader>
          <CardTitle className="text-base">Deal Room Operations</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="mb-4 grid gap-3 lg:grid-cols-[minmax(0,1fr)_220px_120px]">
            <div className="relative">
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
                placeholder="Search code, product, symbol, buyer, seller, broker, or order id"
                aria-label="Search deal rooms"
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
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </NativeSelect>
            <Badge variant="outline" className="flex h-10 items-center justify-center">
              {brokeredRooms} brokered
            </Badge>
          </div>

          {query.isLoading ? (
            <div className="rounded-md border border-dashed border-border bg-surface-muted px-4 py-8 text-center text-sm text-muted">
              Loading deal rooms.
            </div>
          ) : query.isError ? (
            <div className="rounded-md border border-dashed border-danger bg-surface-muted px-4 py-8 text-center text-sm text-danger">
              Unable to load deal rooms. Please refresh after the latest update is compiled.
            </div>
          ) : rooms.length ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Deal</TableHead>
                  <TableHead>Parties</TableHead>
                  <TableHead>Broker Setup</TableHead>
                  <TableHead>Value</TableHead>
                  <TableHead>Coordination</TableHead>
                  <TableHead>Activity</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rooms.map((room) => {
                  const buyerCompletion = getCompletionPercent(
                    room.buyerSideCompletion,
                    room.coordinationChecklist,
                  );
                  const sellerCompletion = getCompletionPercent(
                    room.sellerSideCompletion,
                    room.coordinationChecklist,
                  );
                  const product = getProductDisplayName(room.productId);
                  const dealLabel = room.dealCode || room.title || room.id;
                  const tradeValue = getTradeValue(room);

                  return (
                    <TableRow key={room.id}>
                      <TableCell className="min-w-56">
                        <div className="space-y-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold">{dealLabel}</span>
                            <StatusBadge status={room.status} />
                          </div>
                          <div className="text-sm text-muted">
                            {product}
                            {room.symbol ? ` · ${room.symbol}` : ""}
                          </div>
                          <div className="text-xs text-muted">
                            {room.quantity ?? "-"} units at ₹{formatAmount(room.price ?? 0)}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="min-w-52">
                        <div className="space-y-1 text-sm">
                          <div>
                            <span className="text-muted">Buyer:</span>{" "}
                            {getUserName(room.buyerId)}
                          </div>
                          <div>
                            <span className="text-muted">Seller:</span>{" "}
                            {getUserName(room.sellerId)}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="min-w-56">
                        <div className="space-y-1 text-sm">
                          <div className="font-medium">{titleCase(room.assignmentMode)}</div>
                          <div className="text-muted">
                            Buyer broker:{" "}
                            {getUserName(room.buyerBrokerId ?? room.invitedBuyerBrokerId)}
                          </div>
                          <div className="text-muted">
                            Seller broker:{" "}
                            {getUserName(room.sellerBrokerId ?? room.invitedSellerBrokerId)}
                          </div>
                          {room.commonBrokerId || room.invitedCommonBrokerId ? (
                            <div className="text-muted">
                              Common:{" "}
                              {getUserName(room.commonBrokerId ?? room.invitedCommonBrokerId)}
                            </div>
                          ) : null}
                        </div>
                      </TableCell>
                      <TableCell className="min-w-36">
                        <div className="font-semibold">₹{formatAmount(tradeValue)}</div>
                        <div className="text-xs text-muted">
                          Buyer fee: ₹{formatAmount(room.buyerBrokerCommission?.amount ?? 0)}
                        </div>
                        <div className="text-xs text-muted">
                          Seller fee: ₹{formatAmount(room.sellerBrokerCommission?.amount ?? 0)}
                        </div>
                      </TableCell>
                      <TableCell className="min-w-48">
                        <div className="space-y-3">
                          <Badge variant="outline">
                            {titleCase(room.brokerCoordinationStatus)}
                          </Badge>
                          <ProgressBar label="Buyer side" value={buyerCompletion} />
                          <ProgressBar label="Seller side" value={sellerCompletion} />
                        </div>
                      </TableCell>
                      <TableCell className="min-w-44">
                        <div className="space-y-1 text-sm">
                          <div>{formatDate(room.updatedAt ?? room.createdAt)}</div>
                          {room.closedAt ? (
                            <div className="text-xs text-muted">
                              Closed {formatDate(room.closedAt)}
                            </div>
                          ) : null}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          ) : (
            <div className="rounded-md border border-dashed border-border bg-surface-muted px-4 py-8 text-center text-sm text-muted">
              {deferredSearch || status
                ? "No matching deal rooms."
                : "No deal rooms to display yet."}
            </div>
          )}

          <div className="mt-4 flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-muted">
              {total ? `Showing ${firstRecord}-${lastRecord} of ${total}` : "Showing 0 records"}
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
                {[10, 20, 50].map((size) => (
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
                disabled={currentPage <= 1 || query.isFetching}
                onClick={() => setPage((value) => Math.max(1, value - 1))}
                title="Previous page"
              >
                <ChevronLeft aria-hidden="true" />
                <span className="sr-only">Previous page</span>
              </Button>
              <Button
                size="icon"
                type="button"
                variant="outline"
                disabled={currentPage >= totalPages || query.isFetching}
                onClick={() => setPage((value) => Math.min(totalPages, value + 1))}
                title="Next page"
              >
                <ChevronRight aria-hidden="true" />
                <span className="sr-only">Next page</span>
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
