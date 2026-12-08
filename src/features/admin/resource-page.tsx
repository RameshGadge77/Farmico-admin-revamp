"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ChevronLeft,
  ChevronRight,
  Check,
  ChevronsUpDown,
  Download,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from "lucide-react";
import * as React from "react";
import {
  Controller,
  type DefaultValues,
  type Resolver,
  useForm,
  useWatch,
} from "react-hook-form";
import { toast } from "sonner";
import type { z } from "zod";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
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
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { csvDateStamp, downloadCsv, type CsvRow } from "@/lib/csv";
import { cn } from "@/lib/utils";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type FieldType =
  | "text"
  | "email"
  | "password"
  | "number"
  | "date"
  | "select"
  | "checkbox"
  | "textarea"
  | "image";

export type ResourceField<TRecord> = {
  name: string;
  label: string;
  type?: FieldType;
  options?: { label: string; value: string }[];
  searchable?: boolean;
  render?: (record: TRecord) => React.ReactNode;
  shouldShow?: (values: Record<string, unknown>) => boolean;
  showInTable?: boolean;
  showInCreate?: boolean;
  showInEdit?: boolean;
};

type ResourcePageProps<TRecord extends { id: string }, TInput extends Record<string, unknown>> = {
  title: string;
  description: string;
  queryKey: readonly unknown[];
  schema: z.ZodType<TInput>;
  fields: ResourceField<TRecord>[];
  list(): Promise<TRecord[]>;
  create(payload: TInput): Promise<unknown>;
  update(id: string, payload: Partial<TInput>): Promise<unknown>;
  remove(id: string): Promise<unknown>;
  canRemove?: boolean;
  enableSearch?: boolean;
  getSearchText?: (record: TRecord) => string;
  searchPlaceholder?: string;
  filters?: React.ReactNode;
  filterRecord?: (record: TRecord) => boolean;
  renderRowActions?: (record: TRecord) => React.ReactNode;
  onRowClick?: (record: TRecord) => void;
  getDefaults?: (record?: TRecord) => Partial<TInput>;
  headerActions?: React.ReactNode;
  exportCsv?: {
    filenamePrefix: string;
    buildRows: (records: TRecord[]) => CsvRow[];
  };
};

function ImageUploadField({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value?: File | string;
  onChange: (value: File | string) => void;
}) {
  const preview = React.useMemo(() => {
    if (value instanceof File) return URL.createObjectURL(value);
    if (typeof value === "string" && value) return value;
    return "";
  }, [value]);

  React.useEffect(() => {
    if (!(value instanceof File) || !preview) return undefined;
    return () => URL.revokeObjectURL(preview);
  }, [preview, value]);

  return (
    <div className="space-y-3">
      {preview ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={preview}
          alt={label}
          className="h-24 w-24 rounded-md border border-slate-200 object-cover"
        />
      ) : (
        <div className="flex h-24 w-24 items-center justify-center rounded-md border border-dashed border-slate-200 text-xs text-muted">
          No image
        </div>
      )}
      <Input
        id={id}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={(event) => {
          const file = event.target.files?.[0];
          onChange(file ?? "");
        }}
      />
      <p className="text-xs text-muted">JPEG, PNG or WEBP. Max 5MB.</p>
    </div>
  );
}

function SearchableSelect({
  id,
  label,
  value,
  options = [],
  onChange,
  disabled,
}: {
  id: string;
  label: string;
  value: string;
  options?: { label: string; value: string }[];
  onChange: (value: string) => void;
  disabled?: boolean;
}) {
  const wrapperRef = React.useRef<HTMLDivElement>(null);
  const [open, setOpen] = React.useState(false);
  const [search, setSearch] = React.useState("");
  const selectedOption = options.find((option) => option.value === value);
  const selectedLabel = selectedOption?.label ?? value;
  const filteredOptions = React.useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) {
      return options;
    }

    return options.filter((option) =>
      `${option.label} ${option.value}`.toLowerCase().includes(term),
    );
  }, [options, search]);

  React.useEffect(() => {
    if (!open) {
      return undefined;
    }

    function handlePointerDown(event: PointerEvent) {
      if (!wrapperRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [open]);

  return (
    <div ref={wrapperRef} className="relative min-w-0">
      <button
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={cn(
          "flex h-10 w-full min-w-0 items-center justify-between gap-2 overflow-hidden rounded-md border border-slate-200 bg-white px-3 py-2 text-left text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 disabled:cursor-not-allowed disabled:opacity-50",
          !selectedOption && !value && "text-slate-400",
        )}
        onClick={() => {
          setOpen((current) => !current);
          setSearch("");
        }}
      >
        <span className="min-w-0 flex-1 truncate" title={selectedLabel || undefined}>
          {selectedLabel || `Select ${label}`}
        </span>
        <ChevronsUpDown className="size-4 shrink-0 text-muted" aria-hidden="true" />
      </button>
      {open ? (
        <div className="absolute z-50 mt-1 w-full overflow-hidden rounded-md border border-slate-200 bg-white shadow-lg">
          <div className="border-b border-slate-200 p-2">
            <div className="relative">
              <Search
                className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted"
                aria-hidden="true"
              />
              <Input
                autoFocus
                className="h-9 pl-9"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={`Search ${label.toLowerCase()}`}
                aria-label={`Search ${label}`}
              />
            </div>
          </div>
          <div className="max-h-72 overflow-y-auto p-1" role="listbox">
            <button
              type="button"
              className="flex w-full items-center gap-2 rounded-sm px-2 py-2 text-left text-sm text-muted hover:bg-slate-100"
              onClick={() => {
                onChange("");
                setOpen(false);
              }}
            >
              Select {label}
            </button>
            {filteredOptions.length ? (
              filteredOptions.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  role="option"
                  aria-selected={option.value === value}
                  className="flex w-full items-center gap-2 rounded-sm px-2 py-2 text-left text-sm hover:bg-slate-100"
                  onClick={() => {
                    onChange(option.value);
                    setOpen(false);
                    setSearch("");
                  }}
                >
                  <Check
                    className={cn(
                      "size-4 shrink-0",
                      option.value === value ? "opacity-100" : "opacity-0",
                    )}
                    aria-hidden="true"
                  />
                  <span className="min-w-0 flex-1 truncate" title={option.label}>
                    {option.label}
                  </span>
                </button>
              ))
            ) : (
              <div className="px-3 py-6 text-center text-sm text-muted">
                No options found.
              </div>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function ResourcePage<
  TRecord extends { id: string },
  TInput extends Record<string, unknown>,
>({
  title,
  description,
  queryKey,
  schema,
  fields,
  list,
  create,
  update,
  remove,
  canRemove = true,
  enableSearch = false,
  getSearchText,
  searchPlaceholder,
  filters,
  filterRecord,
  renderRowActions,
  onRowClick,
  getDefaults,
  headerActions,
  exportCsv,
}: ResourcePageProps<TRecord, TInput>) {
  const queryClient = useQueryClient();
  const [editingRecord, setEditingRecord] = React.useState<TRecord>();
  const [deletingRecord, setDeletingRecord] = React.useState<TRecord>();
  const [isDialogOpen, setIsDialogOpen] = React.useState(false);
  const [search, setSearch] = React.useState("");
  const [page, setPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(10);

  const query = useQuery({ queryKey, queryFn: list });
  const tableFields = React.useMemo(
    () => fields.filter((field) => field.showInTable !== false),
    [fields],
  );
  const filteredRecords = React.useMemo(() => {
    const records = query.data ?? [];
    const term = search.trim().toLowerCase();

    return records.filter((record) => {
      if (filterRecord && !filterRecord(record)) {
        return false;
      }

      if (!enableSearch || !term) {
        return true;
      }

      const text =
        getSearchText?.(record) ??
        tableFields
          .map((field) => String((record as Record<string, unknown>)[field.name] ?? ""))
          .join(" ");

      return text.toLowerCase().includes(term);
    });
  }, [enableSearch, filterRecord, getSearchText, query.data, search, tableFields]);
  const totalRecords = filteredRecords.length;
  const totalPages = Math.max(1, Math.ceil(totalRecords / pageSize));
  const currentPage = Math.min(page, totalPages);
  const paginatedRecords = React.useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredRecords.slice(start, start + pageSize);
  }, [currentPage, filteredRecords, pageSize]);

  const form = useForm<TInput>({
    resolver: zodResolver(schema as never) as Resolver<TInput>,
    defaultValues: (getDefaults?.() ?? {}) as DefaultValues<TInput>,
  });
  const watchedValues = useWatch({ control: form.control }) as Record<string, unknown>;

  const invalidate = React.useCallback(
    () => queryClient.invalidateQueries({ queryKey }),
    [queryClient, queryKey],
  );

  const createMutation = useMutation({
    mutationFn: create,
    onSuccess: async () => {
      await invalidate();
      toast.success(`${title} saved.`);
      setIsDialogOpen(false);
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Save failed."),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<TInput> }) =>
      update(id, payload),
    onSuccess: async () => {
      await invalidate();
      toast.success(`${title} updated.`);
      setIsDialogOpen(false);
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Update failed."),
  });

  const deleteMutation = useMutation({
    mutationFn: remove,
    onSuccess: async () => {
      await invalidate();
      toast.success(`${title} deleted.`);
      setDeletingRecord(undefined);
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Delete failed."),
  });

  function openCreateDialog() {
    setEditingRecord(undefined);
    form.reset((getDefaults?.() ?? {}) as TInput);
    setIsDialogOpen(true);
  }

  function openEditDialog(record: TRecord) {
    setEditingRecord(record);
    form.reset((getDefaults?.(record) ?? record) as TInput);
    setIsDialogOpen(true);
  }

  function onSubmit(values: TInput) {
    const visibleFieldNames = new Set(
      fields
        .filter((field) =>
          editingRecord ? field.showInEdit !== false : field.showInCreate !== false,
        )
        .filter((field) => field.shouldShow?.(values) ?? true)
        .map((field) => field.name),
    );
    const visibleValues = Object.fromEntries(
      Object.entries(values).filter(([key]) => visibleFieldNames.has(key)),
    ) as TInput;

    if (editingRecord) {
      updateMutation.mutate({ id: editingRecord.id, payload: visibleValues });
      return;
    }

    createMutation.mutate(visibleValues);
  }

  const isSaving = createMutation.isPending || updateMutation.isPending;

  function handleDownloadCsv() {
    if (!exportCsv || !filteredRecords.length) {
      return;
    }

    try {
      const rows = exportCsv.buildRows(filteredRecords);
      downloadCsv(`${exportCsv.filenamePrefix}-${csvDateStamp()}.csv`, rows);
    } catch (error) {
      window.alert(
        error instanceof Error ? error.message : "Unable to download CSV.",
      );
    }
  }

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
        <div className="flex flex-wrap gap-2">
          {headerActions}
          {exportCsv ? (
            <Button
              variant="outline"
              type="button"
              onClick={handleDownloadCsv}
              disabled={!totalRecords || query.isLoading}
            >
              <Download aria-hidden="true" />
              Download as CSV
            </Button>
          ) : null}
          <Button
            variant="outline"
            onClick={() => query.refetch()}
            disabled={query.isFetching}
          >
            <RefreshCw
              aria-hidden="true"
              className={query.isFetching ? "animate-spin" : undefined}
            />
            Refresh
          </Button>
          <Button onClick={openCreateDialog}>
            <Plus aria-hidden="true" />
            Add
          </Button>
        </div>
      </div>

      <Card className="bg-surface">
        <CardHeader>
          <CardTitle className="text-base">Records</CardTitle>
        </CardHeader>
        <CardContent>
          {enableSearch || filters ? (
            <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              {enableSearch ? (
                <div className="max-w-md flex-1">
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
                      placeholder={searchPlaceholder ?? `Search ${title.toLowerCase()}`}
                      aria-label={`Search ${title}`}
                    />
                  </div>
                </div>
              ) : null}
              {filters ? (
                <div className="flex flex-wrap items-center gap-2">{filters}</div>
              ) : null}
            </div>
          ) : null}
          {query.isLoading ? (
            <div className="rounded-md border border-dashed border-border bg-surface-muted px-4 py-8 text-center text-sm text-muted">
              Loading records.
            </div>
          ) : query.isError ? (
            <div className="rounded-md border border-dashed border-danger bg-surface-muted px-4 py-8 text-center text-sm text-danger">
              {query.error instanceof Error ? query.error.message : "Unable to load records."}
            </div>
          ) : filteredRecords.length ? (
            <Table>
              <TableHeader>
                <TableRow>
                  {tableFields.map((field) => (
                    <TableHead key={field.name}>{field.label}</TableHead>
                  ))}
                  <TableHead className="w-28 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginatedRecords.map((record) => (
                  <TableRow
                    key={record.id}
                    className={
                      onRowClick
                        ? "cursor-pointer hover:bg-surface-muted/70"
                        : undefined
                    }
                    onClick={onRowClick ? () => onRowClick(record) : undefined}
                    tabIndex={onRowClick ? 0 : undefined}
                    onKeyDown={
                      onRowClick
                        ? (event) => {
                            if (event.key === "Enter" || event.key === " ") {
                              event.preventDefault();
                              onRowClick(record);
                            }
                          }
                        : undefined
                    }
                  >
                    {tableFields.map((field) => {
                      const content = field.render
                        ? field.render(record)
                        : String((record as Record<string, unknown>)[field.name] ?? "");

                      return (
                        <TableCell key={field.name} className="max-w-56">
                          {typeof content === "string" ? (
                            <span className="block truncate" title={content || undefined}>
                              {content}
                            </span>
                          ) : (
                            content
                          )}
                        </TableCell>
                      );
                    })}
                    <TableCell
                      onClick={(event) => event.stopPropagation()}
                      onKeyDown={(event) => event.stopPropagation()}
                    >
                      <div className="flex justify-end gap-2">
                        {renderRowActions?.(record)}
                        <Button
                          size="icon"
                          type="button"
                          variant="outline"
                          onClick={() => openEditDialog(record)}
                          title="Edit"
                        >
                          <Pencil aria-hidden="true" />
                          <span className="sr-only">Edit</span>
                        </Button>
                        {canRemove ? (
                          <Button
                            size="icon"
                            type="button"
                            variant="destructive"
                            disabled={deleteMutation.isPending}
                            onClick={() => setDeletingRecord(record)}
                            title="Delete"
                          >
                            <Trash2 aria-hidden="true" />
                            <span className="sr-only">Delete</span>
                          </Button>
                        ) : null}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="rounded-md border border-dashed border-border bg-surface-muted px-4 py-8 text-center text-sm text-muted">
              {query.data?.length ? "No matching records." : "No records to display yet."}
            </div>
          )}
          {filteredRecords.length ? (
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

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-2xl overflow-x-hidden">
          <DialogHeader className="min-w-0">
            <DialogTitle>{editingRecord ? `Edit ${title}` : `Add ${title}`}</DialogTitle>
            <DialogDescription>
              Fields are validated before the API request is sent.
            </DialogDescription>
          </DialogHeader>
          <form className="flex min-h-0 w-full min-w-0 flex-col" onSubmit={form.handleSubmit(onSubmit)}>
            <div className="-mx-1 max-h-[calc(100dvh-14rem)] min-w-0 space-y-4 overflow-x-hidden overflow-y-auto px-1 py-1">
              {fields
                .filter((field) =>
                  editingRecord
                    ? field.showInEdit !== false
                    : field.showInCreate !== false,
                )
                .filter((field) => field.shouldShow?.(watchedValues) ?? true)
                .map((field) => {
                  const error = form.formState.errors[field.name]?.message;
                  const fieldType = field.type ?? "text";
                  const selectedValue = String(form.getValues(field.name as never) ?? "");
                  const selectedOptionExists = field.options?.some(
                    (option) => option.value === selectedValue,
                  );

                  return (
                    <div className="min-w-0 space-y-2" key={field.name}>
                      {fieldType === "checkbox" ? (
                        <Controller
                          control={form.control}
                          name={field.name as never}
                          render={({ field: checkboxField }) => (
                            <label className="flex items-center gap-2 text-sm font-medium">
                              <Checkbox
                                checked={Boolean(checkboxField.value)}
                                onCheckedChange={(checked) =>
                                  checkboxField.onChange(Boolean(checked))
                                }
                              />
                              {field.label}
                            </label>
                          )}
                        />
                      ) : (
                        <>
                          <Label htmlFor={field.name}>{field.label}</Label>
                          {fieldType === "select" ? (
                            field.searchable !== false ? (
                              <Controller
                                control={form.control}
                                name={field.name as never}
                                render={({ field: selectField }) => (
                                  <SearchableSelect
                                    id={field.name}
                                    label={field.label}
                                    value={String(selectField.value ?? "")}
                                    options={
                                      selectedValue && !selectedOptionExists
                                        ? [
                                            {
                                              label: selectedValue,
                                              value: selectedValue,
                                            },
                                            ...(field.options ?? []),
                                          ]
                                        : field.options
                                    }
                                    onChange={selectField.onChange}
                                    disabled={selectField.disabled}
                                  />
                                )}
                              />
                            ) : (
                              <NativeSelect id={field.name} {...form.register(field.name as never)}>
                                <option value="">Select {field.label}</option>
                                {selectedValue && !selectedOptionExists ? (
                                  <option value={selectedValue}>{selectedValue}</option>
                                ) : null}
                                {field.options?.map((option) => (
                                  <option key={option.value} value={option.value}>
                                    {option.label}
                                  </option>
                                ))}
                              </NativeSelect>
                            )
                          ) : fieldType === "image" ? (
                            <Controller
                              control={form.control}
                              name={field.name as never}
                              render={({ field: imageField }) => (
                                <ImageUploadField
                                  id={field.name}
                                  label={field.label}
                                  value={imageField.value as File | string | undefined}
                                  onChange={imageField.onChange}
                                />
                              )}
                            />
                          ) : (
                            <Input
                              id={field.name}
                              type={fieldType}
                              step={fieldType === "number" ? "any" : undefined}
                              {...form.register(field.name as never)}
                            />
                          )}
                        </>
                      )}
                      {typeof error === "string" ? (
                        <p className="text-sm text-danger">{error}</p>
                      ) : null}
                    </div>
                  );
                })}
            </div>
            <DialogFooter className="shrink-0 border-t border-border pt-4">
              <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSaving}>
                {isSaving ? "Saving" : "Save"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(deletingRecord)}
        onOpenChange={(open) => {
          if (!open) {
            setDeletingRecord(undefined);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete {title}</DialogTitle>
            <DialogDescription>
              This action cannot be undone. Confirm that you want to delete this record.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeletingRecord(undefined)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={deleteMutation.isPending}
              onClick={() => {
                if (deletingRecord) {
                  deleteMutation.mutate(deletingRecord.id);
                }
              }}
            >
              {deleteMutation.isPending ? "Deleting" : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
