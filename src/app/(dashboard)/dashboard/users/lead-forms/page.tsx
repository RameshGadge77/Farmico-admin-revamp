"use client";

import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, Download, RefreshCw, Search } from "lucide-react";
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
  fundLeadFormsEndpoint,
  type FundLeadForm,
} from "@/lib/api/endpoints/users";
import { csvDateStamp, downloadCsv, type CsvRow } from "@/lib/csv";
import { queryKeys } from "@/lib/queries/keys";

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

function formatProducts(record: FundLeadForm) {
  if (record.productLabel) {
    return record.productLabel;
  }
  return record.productsInterested?.length
    ? record.productsInterested.join(", ")
    : "-";
}

function formatRequestType(value?: string) {
  const normalized = String(value || "").toLowerCase();
  if (normalized === "sell") return "Sell";
  if (normalized === "inquire") return "Inquire";
  if (normalized === "buy") return "Buy";
  return value ? value : "-";
}

function getTradeFinanceLabel(value: FundLeadForm["interestedInTradeFinance"]) {
  if (value === true) {
    return "Interested";
  }

  if (value === false) {
    return "Not interested";
  }

  return "Not specified";
}

function buildLeadFormCsvRows(leads: FundLeadForm[]): CsvRow[] {
  return leads.map((lead) => ({
    "Enquiry ID": lead.id,
    Name: lead.name,
    Phone: lead.phoneNumber,
    Email: lead.email,
    City: lead.city ?? "",
    Type: formatRequestType(lead.requestType),
    Product: formatProducts(lead),
    Location: lead.location ?? "",
    "Trade Finance": getTradeFinanceLabel(lead.interestedInTradeFinance),
    User: lead.user,
    Description: lead.description ?? "",
    "Created At": formatDate(lead.createdAt),
  }));
}

export default function LeadFormsPage() {
  const [page, setPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(20);
  const [search, setSearch] = React.useState("");
  const [isExporting, setIsExporting] = React.useState(false);
  const deferredSearch = React.useDeferredValue(search.trim());

  const query = useQuery({
    queryKey: queryKeys.fundLeadForms(page, pageSize, deferredSearch),
    queryFn: () =>
      fundLeadFormsEndpoint.list({
        page,
        limit: pageSize,
        search: deferredSearch,
      }),
  });

  const leads = query.data?.leads ?? [];
  const pagination = query.data?.pagination;
  const total = pagination?.total ?? 0;
  const totalPages = Math.max(1, pagination?.totalPages ?? 1);
  const currentPage = Math.min(page, totalPages);
  const firstRecord = total ? (currentPage - 1) * pageSize + 1 : 0;
  const lastRecord = Math.min(currentPage * pageSize, total);

  const handleDownloadCsv = async () => {
    try {
      setIsExporting(true);
      const exportLimit = Math.max(total, pageSize, leads.length, 1);
      const response = await fundLeadFormsEndpoint.list({
        page: 1,
        limit: exportLimit,
        search: deferredSearch,
      });

      downloadCsv(
        `lead-forms-${csvDateStamp()}.csv`,
        buildLeadFormCsvRows(response.leads),
      );
    } catch (error) {
      window.alert(
        error instanceof Error ? error.message : "Unable to download lead forms CSV.",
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
            Lead Forms
          </h1>
          <p className="max-w-2xl text-sm leading-6 text-muted">
            Review each marketplace enquiry and contact details submitted by
            users.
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
          <CardTitle className="text-base">Marketplace Enquiries</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="mb-4 max-w-md">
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
                placeholder="Search by name, contact, product, type, or location"
                aria-label="Search enquiries"
              />
            </div>
          </div>

          {query.isLoading ? (
            <div className="rounded-md border border-dashed border-border bg-surface-muted px-4 py-8 text-center text-sm text-muted">
              Loading enquiries.
            </div>
          ) : query.isError ? (
            <div className="rounded-md border border-dashed border-danger bg-surface-muted px-4 py-8 text-center text-sm text-danger">
              {query.error instanceof Error
                ? query.error.message
                : "Unable to load enquiries."}
            </div>
          ) : leads.length ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Contact</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Product</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead>Trade Finance</TableHead>
                  <TableHead>User</TableHead>
                  <TableHead>Submitted</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {leads.map((lead) => (
                  <TableRow key={lead.id}>
                    <TableCell className="font-medium">{lead.name}</TableCell>
                    <TableCell>
                      <div className="space-y-1">
                        <div>{lead.phoneNumber || "-"}</div>
                        <div className="text-xs text-muted">{lead.email || "-"}</div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">
                        {formatRequestType(lead.requestType)}
                      </Badge>
                    </TableCell>
                    <TableCell className="max-w-64">
                      <span className="line-clamp-2">{formatProducts(lead)}</span>
                    </TableCell>
                    <TableCell>{lead.location || lead.city || "-"}</TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          lead.interestedInTradeFinance === true
                            ? "default"
                            : "secondary"
                        }
                      >
                        {getTradeFinanceLabel(lead.interestedInTradeFinance)}
                      </Badge>
                    </TableCell>
                    <TableCell className="max-w-64">
                      <span className="line-clamp-2">{lead.user}</span>
                    </TableCell>
                    <TableCell>{formatDate(lead.createdAt)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="rounded-md border border-dashed border-border bg-surface-muted px-4 py-8 text-center text-sm text-muted">
              {deferredSearch ? "No matching enquiries." : "No enquiries to display yet."}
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
                {[10, 20, 50, 100].map((size) => (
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
