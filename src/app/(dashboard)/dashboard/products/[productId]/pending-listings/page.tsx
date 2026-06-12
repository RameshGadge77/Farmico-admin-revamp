"use client";

import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ListChecks } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ListingTable } from "@/app/(dashboard)/dashboard/products/[productId]/_components/listing-table";
import { commoditiesEndpoint } from "@/lib/api/endpoints/commodities";
import { productAttributesEndpoint } from "@/lib/api/endpoints/product-attributes";
import {
  productListingsEndpoint,
  type PendingListingStage,
  type ProductListing,
} from "@/lib/api/endpoints/product-listings";
import { productsEndpoint } from "@/lib/api/endpoints/products";
import { storageUnitsEndpoint } from "@/lib/api/endpoints/storage-units";
import { queryKeys } from "@/lib/queries/keys";

function getProductId(listing: ProductListing) {
  const value = listing.productId;

  if (value && typeof value === "object") {
    const record = value as { id?: unknown; _id?: unknown };
    return String(record.id ?? record._id ?? "");
  }

  return String(value ?? "");
}

function usePendingListings(productId: string, stage: PendingListingStage) {
  const queryKey = queryKeys.productPendingListings(productId, stage);
  const query = useQuery({
    queryKey,
    queryFn: async () => {
      const listings = await productListingsEndpoint.listPending(stage);
      return listings.filter((listing) => getProductId(listing) === productId);
    },
  });

  return { query, queryKey };
}

export default function ProductPendingListingsPage() {
  const params = useParams<{ productId: string }>();
  const productId = params.productId;
  const stage1 = usePendingListings(productId, "pending_stage1");
  const stage2 = usePendingListings(productId, "pending_stage2");
  const queryKeysToInvalidate = [stage1.queryKey, stage2.queryKey];
  const productsQuery = useQuery({
    queryKey: queryKeys.products,
    queryFn: productsEndpoint.list,
  });
  const commoditiesQuery = useQuery({
    queryKey: queryKeys.commodities,
    queryFn: commoditiesEndpoint.list,
  });
  const attributesQuery = useQuery({
    queryKey: queryKeys.attributes,
    queryFn: productAttributesEndpoint.list,
  });
  const storageUnitsQuery = useQuery({
    queryKey: queryKeys.storageUnits,
    queryFn: storageUnitsEndpoint.list,
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <p className="text-sm font-medium text-muted">Farmico Admin</p>
          <h1 className="text-2xl font-semibold tracking-normal text-foreground">
            Pending Listings
          </h1>
          <p className="max-w-2xl text-sm leading-6 text-muted">
            Review product listing submissions before they go live.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline">
            <Link href="/dashboard/products">
              <ArrowLeft aria-hidden="true" />
              Products
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href={`/dashboard/products/${productId}/listings`}>
              <ListChecks aria-hidden="true" />
              Current
            </Link>
          </Button>
        </div>
      </div>

      <Card className="bg-surface">
        <CardHeader>
          <CardTitle className="text-base">Approval Queue</CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="stage1">
            <TabsList>
              <TabsTrigger value="stage1">Stage 1</TabsTrigger>
              <TabsTrigger value="stage2">Stage 2</TabsTrigger>
            </TabsList>
            <TabsContent value="stage1">
              {stage1.query.isLoading ? (
                <div className="rounded-md border border-dashed border-border bg-surface-muted px-4 py-8 text-center text-sm text-muted">
                  Loading stage 1 listings.
                </div>
              ) : stage1.query.isError ? (
                <div className="rounded-md border border-dashed border-danger bg-surface-muted px-4 py-8 text-center text-sm text-danger">
                  {stage1.query.error instanceof Error
                    ? stage1.query.error.message
                    : "Unable to load stage 1 listings."}
                </div>
              ) : (
                <ListingTable
                  listings={stage1.query.data ?? []}
                  queryKeysToInvalidate={queryKeysToInvalidate}
                  mode="pending"
                  stage="pending_stage1"
                  products={productsQuery.data ?? []}
                  commodities={commoditiesQuery.data ?? []}
                  attributes={attributesQuery.data ?? []}
                  storageUnits={storageUnitsQuery.data ?? []}
                />
              )}
            </TabsContent>
            <TabsContent value="stage2">
              {stage2.query.isLoading ? (
                <div className="rounded-md border border-dashed border-border bg-surface-muted px-4 py-8 text-center text-sm text-muted">
                  Loading stage 2 listings.
                </div>
              ) : stage2.query.isError ? (
                <div className="rounded-md border border-dashed border-danger bg-surface-muted px-4 py-8 text-center text-sm text-danger">
                  {stage2.query.error instanceof Error
                    ? stage2.query.error.message
                    : "Unable to load stage 2 listings."}
                </div>
              ) : (
                <ListingTable
                  listings={stage2.query.data ?? []}
                  queryKeysToInvalidate={queryKeysToInvalidate}
                  mode="pending"
                  stage="pending_stage2"
                  products={productsQuery.data ?? []}
                  commodities={commoditiesQuery.data ?? []}
                  attributes={attributesQuery.data ?? []}
                  storageUnits={storageUnitsQuery.data ?? []}
                />
              )}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
