"use client";

import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ClipboardCheck } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ListingTable } from "@/app/(dashboard)/dashboard/products/[productId]/_components/listing-table";
import { commoditiesEndpoint } from "@/lib/api/endpoints/commodities";
import { productAttributesEndpoint } from "@/lib/api/endpoints/product-attributes";
import { productListingsEndpoint } from "@/lib/api/endpoints/product-listings";
import { productsEndpoint } from "@/lib/api/endpoints/products";
import { storageUnitsEndpoint } from "@/lib/api/endpoints/storage-units";
import { queryKeys } from "@/lib/queries/keys";

export default function ProductListingsPage() {
  const params = useParams<{ productId: string }>();
  const productId = params.productId;
  const queryKey = queryKeys.productListings(productId);

  const query = useQuery({
    queryKey,
    queryFn: () => productListingsEndpoint.listByProduct(productId),
  });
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
            Product Listings
          </h1>
          <p className="max-w-2xl text-sm leading-6 text-muted">
            Review active marketplace listings for this product.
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
            <Link href={`/dashboard/products/${productId}/pending-listings`}>
              <ClipboardCheck aria-hidden="true" />
              Pending
            </Link>
          </Button>
        </div>
      </div>

      <Card className="bg-surface">
        <CardHeader>
          <CardTitle className="text-base">Current Listings</CardTitle>
        </CardHeader>
        <CardContent>
          {query.isLoading ? (
            <div className="rounded-md border border-dashed border-border bg-surface-muted px-4 py-8 text-center text-sm text-muted">
              Loading listings.
            </div>
          ) : query.isError ? (
            <div className="rounded-md border border-dashed border-danger bg-surface-muted px-4 py-8 text-center text-sm text-danger">
              {query.error instanceof Error ? query.error.message : "Unable to load listings."}
            </div>
          ) : (
            <ListingTable
              listings={query.data ?? []}
              queryKeysToInvalidate={[queryKey]}
              mode="current"
              products={productsQuery.data ?? []}
              commodities={commoditiesQuery.data ?? []}
              attributes={attributesQuery.data ?? []}
              storageUnits={storageUnitsQuery.data ?? []}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
