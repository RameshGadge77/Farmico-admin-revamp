"use client";

import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, RefreshCw } from "lucide-react";
import Link from "next/link";

import { ListingTable } from "@/app/(dashboard)/dashboard/products/[productId]/_components/listing-table";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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

function sortLatestFirst(listings: ProductListing[]) {
  return listings.slice().sort((a, b) => {
    const left = Date.parse(a.createdAt ?? "");
    const right = Date.parse(b.createdAt ?? "");
    if (Number.isNaN(left) && Number.isNaN(right)) {
      return 0;
    }
    if (Number.isNaN(left)) {
      return 1;
    }
    if (Number.isNaN(right)) {
      return -1;
    }
    return right - left;
  });
}

function usePendingListings(stage: PendingListingStage) {
  const queryKey = queryKeys.productPendingListings("all", stage);
  const query = useQuery({
    queryKey,
    queryFn: async () => {
      const listings = await productListingsEndpoint.listPending(stage);
      return sortLatestFirst(listings);
    },
  });

  return { query, queryKey };
}

export default function PendingListingsPage() {
  const stage1 = usePendingListings("pending_stage1");
  const stage2 = usePendingListings("pending_stage2");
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
  const isRefreshing = stage1.query.isFetching || stage2.query.isFetching;
  const handleRefresh = async () => {
    await Promise.all([stage1.query.refetch(), stage2.query.refetch()]);
  };

  const renderStageTable = (
    query: typeof stage1.query,
    loadingLabel: string,
    errorLabel: string,
    stage: PendingListingStage,
  ) => {
    if (query.isLoading) {
      return (
        <div className="rounded-md border border-dashed border-border bg-surface-muted px-4 py-8 text-center text-sm text-muted">
          {loadingLabel}
        </div>
      );
    }

    if (query.isError) {
      return (
        <div className="rounded-md border border-dashed border-danger bg-surface-muted px-4 py-8 text-center text-sm text-danger">
          {query.error instanceof Error ? query.error.message : errorLabel}
        </div>
      );
    }

    return (
      <ListingTable
        listings={query.data ?? []}
        queryKeysToInvalidate={queryKeysToInvalidate}
        mode="pending"
        stage={stage}
        products={productsQuery.data ?? []}
        commodities={commoditiesQuery.data ?? []}
        attributes={attributesQuery.data ?? []}
        storageUnits={storageUnitsQuery.data ?? []}
      />
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <p className="text-sm font-medium text-muted">Farmico Admin</p>
          <h1 className="text-2xl font-semibold tracking-normal text-foreground">
            Pending Listings
          </h1>
          <p className="max-w-2xl text-sm leading-6 text-muted">
            Review and process all stage 1 and stage 2 listing submissions.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline">
            <Link href="/dashboard/products">
              <ArrowLeft aria-hidden="true" />
              Products
            </Link>
          </Button>
        </div>
      </div>

      <Card className="bg-surface">
        <CardHeader className="flex flex-row items-center justify-between gap-3">
          <CardTitle className="text-base">Approval Queue</CardTitle>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              void handleRefresh();
            }}
            disabled={isRefreshing}
          >
            <RefreshCw aria-hidden="true" className={isRefreshing ? "animate-spin" : undefined} />
            {isRefreshing ? "Refreshing" : "Refresh"}
          </Button>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="stage1">
            <TabsList>
              <TabsTrigger value="stage1">Stage 1 ({stage1.query.data?.length ?? 0})</TabsTrigger>
              <TabsTrigger value="stage2">Stage 2 ({stage2.query.data?.length ?? 0})</TabsTrigger>
            </TabsList>
            <TabsContent value="stage1">
              {renderStageTable(
                stage1.query,
                "Loading stage 1 listings.",
                "Unable to load stage 1 listings.",
                "pending_stage1",
              )}
            </TabsContent>
            <TabsContent value="stage2">
              {renderStageTable(
                stage2.query,
                "Loading stage 2 listings.",
                "Unable to load stage 2 listings.",
                "pending_stage2",
              )}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
