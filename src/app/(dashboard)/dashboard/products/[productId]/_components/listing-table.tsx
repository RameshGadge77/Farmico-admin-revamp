"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, Download, Pencil, Trash2, X } from "lucide-react";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  productListingsEndpoint,
  type ListingUpdateInput,
  type ProductListing,
} from "@/lib/api/endpoints/product-listings";
import type { Commodity } from "@/lib/api/endpoints/commodities";
import type { ProductAttribute } from "@/lib/api/endpoints/product-attributes";
import type { Product } from "@/lib/api/endpoints/products";
import type { StorageUnit } from "@/lib/api/endpoints/storage-units";

type ListingTableProps = {
  listings: ProductListing[];
  queryKeysToInvalidate: readonly (readonly unknown[])[];
  mode: "current" | "pending";
  stage?: "pending_stage1" | "pending_stage2";
  products?: Product[];
  commodities?: Commodity[];
  attributes?: ProductAttribute[];
  storageUnits?: StorageUnit[];
};

type Reference = {
  _id?: unknown;
  id?: unknown;
  name?: unknown;
  value?: unknown;
  storeId?: unknown;
  commodity?: unknown;
  category?: unknown;
  qualityType?: unknown;
  packagingUnit?: unknown;
  address?: {
    line1?: unknown;
    city?: unknown;
  };
};

function getReference(value: unknown) {
  return value && typeof value === "object" ? (value as Reference) : undefined;
}

function getReferenceId(value: unknown) {
  const reference = getReference(value);
  return String(reference?.id ?? reference?._id ?? value ?? "");
}

function getReferenceText(value: unknown) {
  const reference = getReference(value);
  return String(reference?.name ?? reference?.value ?? reference?.storeId ?? value ?? "");
}

function resolveLookupName(
  value: unknown,
  lookup: { id: string; name?: string; value?: string }[],
) {
  const id = getReferenceId(value);
  const match = lookup.find((item) => item.id === id);
  return match?.name ?? match?.value ?? getReferenceText(value);
}

function formatProductName(
  listing: ProductListing,
  products: Product[],
  commodities: Commodity[],
  attributes: ProductAttribute[],
) {
  const productId = getReferenceId(listing.productId);
  const listedProduct = getReference(listing.productId);
  const product =
    products.find((item) => item.id === productId) ??
    (listedProduct as Product | undefined);

  if (!product) {
    return listing.productName;
  }

  const commodity = resolveLookupName(product.commodity, commodities);
  const category = resolveLookupName(product.category, attributes);
  const packaging = resolveLookupName(product.packagingUnit, attributes);
  const quality = resolveLookupName(product.qualityType, attributes);
  const attributesLabel = [commodity, category, packaging, quality]
    .filter(Boolean)
    .join(" / ");
  const productName =
    product.name && product.name !== "Unnamed product" ? product.name : commodity;

  return [productName, attributesLabel].filter(Boolean).join(" - ") || listing.productName;
}

function formatStorageName(value: unknown, storageUnits: StorageUnit[]) {
  const storageId = getReferenceId(value);
  const inlineStorage = getReference(value);
  const storage =
    storageUnits.find((item) => item.id === storageId || item.storeId === storageId) ??
    (inlineStorage as StorageUnit | undefined);

  if (!storage) {
    return getReferenceText(value);
  }

  return [storage.address?.line1, storage.address?.city].filter(Boolean).join(", ")
    || storage.name
    || storage.storeId
    || getReferenceText(value);
}

function formatStage(stage: string) {
  return stage
    .replace("pending_", "Pending ")
    .replace("approved_", "Approved ")
    .replace("rejected_", "Rejected ")
    .replace("stage", "stage ");
}

function shortSkuId(value: string) {
  return value.slice(0, 6);
}

function mediaLinks(urls: string[], label: string) {
  if (!urls.length) {
    return <span className="text-muted">None</span>;
  }

  return (
    <div className="flex flex-wrap gap-2">
      {urls.map((url, index) => (
        <Button asChild key={`${url}-${index}`} size="sm" variant="outline">
          <a href={url} target="_blank" rel="noreferrer" download>
            <Download aria-hidden="true" />
            {label} {index + 1}
          </a>
        </Button>
      ))}
    </div>
  );
}

function ListingEditDialog({
  listing,
  isOpen,
  onOpenChange,
  queryKeysToInvalidate,
}: {
  listing?: ProductListing;
  isOpen: boolean;
  onOpenChange(open: boolean): void;
  queryKeysToInvalidate: readonly (readonly unknown[])[];
}) {
  const queryClient = useQueryClient();
  const formId = listing ? `edit-listing-${listing.id}` : "edit-listing";

  const mutation = useMutation({
    mutationFn: (payload: ListingUpdateInput) =>
      listing
        ? productListingsEndpoint.update(listing.id, payload)
        : Promise.reject(new Error("No listing selected.")),
    onSuccess: async () => {
      await Promise.all(
        queryKeysToInvalidate.map((queryKey) =>
          queryClient.invalidateQueries({ queryKey }),
        ),
      );
      toast.success("Listing updated.");
      onOpenChange(false);
    },
    onError: (error) =>
      toast.error(error instanceof Error ? error.message : "Listing update failed."),
  });

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit Listing</DialogTitle>
          <DialogDescription>Update listing inventory, status, and expiry details.</DialogDescription>
        </DialogHeader>
        <form
          key={formId}
          id={formId}
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            const formData = new FormData(event.currentTarget);
            mutation.mutate({
              availableUnits: Number(formData.get("availableUnits") ?? 0),
              listedQuantity: Number(formData.get("listedQuantity") ?? 0),
              bestBefore: String(formData.get("bestBefore") ?? ""),
              status: String(formData.get("status") ?? "active") as ListingUpdateInput["status"],
              description: String(formData.get("description") ?? ""),
            });
          }}
        >
          <div className="space-y-2">
            <Label htmlFor="availableUnits">Available Units</Label>
            <Input
              id="availableUnits"
              name="availableUnits"
              type="number"
              defaultValue={listing?.availableUnits ?? 0}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="listedQuantity">Listed Quantity</Label>
            <Input
              id="listedQuantity"
              name="listedQuantity"
              type="number"
              defaultValue={listing?.listedQuantity ?? 0}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="bestBefore">Expiry Date</Label>
            <Input
              id="bestBefore"
              name="bestBefore"
              type="date"
              defaultValue={listing?.bestBeforeInput ?? ""}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="status">Status</Label>
            <NativeSelect
              id="status"
              name="status"
              defaultValue={
                listing?.status === "fully_listed" || listing?.status === "inactive"
                  ? listing.status
                  : "active"
              }
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="fully_listed">Fully Listed</option>
            </NativeSelect>
          </div>
          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Input
              id="description"
              name="description"
              defaultValue={listing?.description ?? ""}
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? "Saving" : "Save"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function RejectDialog({
  listing,
  stage,
  isOpen,
  onOpenChange,
  queryKeysToInvalidate,
}: {
  listing?: ProductListing;
  stage?: "pending_stage1" | "pending_stage2";
  isOpen: boolean;
  onOpenChange(open: boolean): void;
  queryKeysToInvalidate: readonly (readonly unknown[])[];
}) {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: (reason: string) => {
      if (!listing || !stage) {
        return Promise.reject(new Error("No pending listing selected."));
      }

      return stage === "pending_stage1"
        ? productListingsEndpoint.rejectStage1(listing.id, reason)
        : productListingsEndpoint.rejectStage2(listing.id, reason);
    },
    onSuccess: async () => {
      await Promise.all(
        queryKeysToInvalidate.map((queryKey) =>
          queryClient.invalidateQueries({ queryKey }),
        ),
      );
      toast.success("Listing rejected.");
      onOpenChange(false);
    },
    onError: (error) =>
      toast.error(error instanceof Error ? error.message : "Listing rejection failed."),
  });

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Reject Listing</DialogTitle>
          <DialogDescription>Provide a clear reason for the seller.</DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            const formData = new FormData(event.currentTarget);
            mutation.mutate(String(formData.get("rejectionReason") ?? ""));
          }}
        >
          <div className="space-y-2">
            <Label htmlFor="rejectionReason">Reason</Label>
            <Input
              id="rejectionReason"
              name="rejectionReason"
              required
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="destructive" disabled={mutation.isPending}>
              {mutation.isPending ? "Rejecting" : "Reject"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function ListingTable({
  listings,
  queryKeysToInvalidate,
  mode,
  stage,
  products = [],
  commodities = [],
  attributes = [],
  storageUnits = [],
}: ListingTableProps) {
  const queryClient = useQueryClient();
  const [editingListing, setEditingListing] = React.useState<ProductListing>();
  const [deletingListing, setDeletingListing] = React.useState<ProductListing>();
  const [rejectingListing, setRejectingListing] = React.useState<ProductListing>();
  const showDescription = mode !== "pending" || stage !== "pending_stage1";
  const showMedia = mode === "pending" && stage !== "pending_stage1";

  const deleteMutation = useMutation({
    mutationFn: (id: string) => productListingsEndpoint.remove(id),
    onSuccess: async () => {
      await Promise.all(
        queryKeysToInvalidate.map((queryKey) =>
          queryClient.invalidateQueries({ queryKey }),
        ),
      );
      toast.success("Listing deleted.");
      setDeletingListing(undefined);
    },
    onError: (error) =>
      toast.error(error instanceof Error ? error.message : "Listing delete failed."),
  });

  const approveMutation = useMutation({
    mutationFn: (listing: ProductListing) =>
      stage === "pending_stage1"
        ? productListingsEndpoint.approveStage1(listing.id)
        : productListingsEndpoint.approveStage2(listing.id),
    onSuccess: async () => {
      await Promise.all(
        queryKeysToInvalidate.map((queryKey) =>
          queryClient.invalidateQueries({ queryKey }),
        ),
      );
      toast.success("Listing approved.");
    },
    onError: (error) =>
      toast.error(error instanceof Error ? error.message : "Listing approval failed."),
  });

  if (!listings.length) {
    return (
      <div className="rounded-md border border-dashed border-border bg-surface-muted px-4 py-8 text-center text-sm text-muted">
        No listings to display.
      </div>
    );
  }

  return (
    <>
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>SKU</TableHead>
              <TableHead>Product</TableHead>
              <TableHead>Seller</TableHead>
              <TableHead>Receipt</TableHead>
              <TableHead>Storage</TableHead>
              <TableHead>Original</TableHead>
              <TableHead>Available</TableHead>
              <TableHead>Listed</TableHead>
              <TableHead>Sold</TableHead>
              <TableHead>Expiry</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Stage</TableHead>
              {showDescription ? <TableHead>Description</TableHead> : null}
              {showMedia ? (
                <>
                  <TableHead>Images</TableHead>
                  <TableHead>Documents</TableHead>
                  <TableHead>Videos</TableHead>
                </>
              ) : null}
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {listings.map((listing) => (
              <TableRow key={listing.id}>
                <TableCell title={listing.skuId}>{shortSkuId(listing.skuId)}</TableCell>
                <TableCell>
                  {formatProductName(listing, products, commodities, attributes)}
                </TableCell>
                <TableCell>{listing.sellerName}</TableCell>
                <TableCell>{listing.receiptLabel}</TableCell>
                <TableCell>{formatStorageName(listing.storageUnit, storageUnits)}</TableCell>
                <TableCell>{listing.originalQuantity}</TableCell>
                <TableCell>{listing.availableUnits}</TableCell>
                <TableCell>{listing.listedQuantity}</TableCell>
                <TableCell>{listing.soldQuantity}</TableCell>
                <TableCell>{listing.bestBeforeLabel}</TableCell>
                <TableCell>{listing.status}</TableCell>
                <TableCell>{formatStage(listing.approvalStage)}</TableCell>
                {showDescription ? (
                  <TableCell className="max-w-64">{listing.description ?? ""}</TableCell>
                ) : null}
                {showMedia ? (
                  <>
                    <TableCell>{mediaLinks(listing.images, "Image")}</TableCell>
                    <TableCell>{mediaLinks(listing.documents, "Document")}</TableCell>
                    <TableCell>{mediaLinks(listing.videos, "Video")}</TableCell>
                  </>
                ) : null}
                <TableCell>
                  <div className="flex justify-end gap-2">
                    {mode === "pending" ? (
                      <>
                        <Button
                          size="icon"
                          title="Approve"
                          type="button"
                          disabled={approveMutation.isPending}
                          onClick={() => approveMutation.mutate(listing)}
                        >
                          <Check aria-hidden="true" />
                          <span className="sr-only">Approve</span>
                        </Button>
                        <Button
                          size="icon"
                          title="Reject"
                          type="button"
                          variant="destructive"
                          onClick={() => setRejectingListing(listing)}
                        >
                          <X aria-hidden="true" />
                          <span className="sr-only">Reject</span>
                        </Button>
                      </>
                    ) : (
                      <>
                        <Button
                          size="icon"
                          title="Edit"
                          type="button"
                          variant="outline"
                          onClick={() => setEditingListing(listing)}
                        >
                          <Pencil aria-hidden="true" />
                          <span className="sr-only">Edit</span>
                        </Button>
                        <Button
                          size="icon"
                          title="Delete"
                          type="button"
                          variant="destructive"
                          disabled={deleteMutation.isPending}
                          onClick={() => setDeletingListing(listing)}
                        >
                          <Trash2 aria-hidden="true" />
                          <span className="sr-only">Delete</span>
                        </Button>
                      </>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <ListingEditDialog
        listing={editingListing}
        isOpen={Boolean(editingListing)}
        onOpenChange={(open) => {
          if (!open) {
            setEditingListing(undefined);
          }
        }}
        queryKeysToInvalidate={queryKeysToInvalidate}
      />
      <Dialog
        open={Boolean(deletingListing)}
        onOpenChange={(open) => {
          if (!open) {
            setDeletingListing(undefined);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Listing</DialogTitle>
            <DialogDescription>
              This action cannot be undone. Confirm that you want to delete this listing.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeletingListing(undefined)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={deleteMutation.isPending}
              onClick={() => {
                if (deletingListing) {
                  deleteMutation.mutate(deletingListing.id);
                }
              }}
            >
              {deleteMutation.isPending ? "Deleting" : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <RejectDialog
        listing={rejectingListing}
        stage={stage}
        isOpen={Boolean(rejectingListing)}
        onOpenChange={(open) => {
          if (!open) {
            setRejectingListing(undefined);
          }
        }}
        queryKeysToInvalidate={queryKeysToInvalidate}
      />
    </>
  );
}
