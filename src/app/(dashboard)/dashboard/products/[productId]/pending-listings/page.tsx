"use client"

import { useQuery } from "@tanstack/react-query"
import { ArrowLeft, ListChecks, RefreshCw } from "lucide-react"
import Link from "next/link"
import { useParams } from "next/navigation"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ListingTable } from "@/app/(dashboard)/dashboard/products/[productId]/_components/listing-table"
import { commoditiesEndpoint } from "@/lib/api/endpoints/commodities"
import { productAttributesEndpoint } from "@/lib/api/endpoints/product-attributes"
import {
  productListingsEndpoint,
  type ProductListing,
} from "@/lib/api/endpoints/product-listings"
import { productsEndpoint } from "@/lib/api/endpoints/products"
import { storageUnitsEndpoint } from "@/lib/api/endpoints/storage-units"
import { queryKeys } from "@/lib/queries/keys"

function getProductId(listing: ProductListing) {
  const value = listing.productId

  if (value && typeof value === "object") {
    const record = value as { id?: unknown; _id?: unknown }
    return String(record.id ?? record._id ?? "")
  }

  return String(value ?? "")
}

export default function ProductPendingListingsPage() {
  const params = useParams<{ productId: string }>()
  const productId = params.productId
  const queryKey = queryKeys.productPendingListings(productId, "pending_stage2")
  const pendingQuery = useQuery({
    queryKey,
    queryFn: async () => {
      const listings = await productListingsEndpoint.listPending("pending_stage2")
      return listings
        .filter((listing) => getProductId(listing) === productId)
        .sort((a, b) => {
          const left = Date.parse(a.createdAt ?? "")
          const right = Date.parse(b.createdAt ?? "")
          if (Number.isNaN(left) && Number.isNaN(right)) {
            return 0
          }
          if (Number.isNaN(left)) {
            return 1
          }
          if (Number.isNaN(right)) {
            return -1
          }
          return right - left
        })
    },
  })
  const productsQuery = useQuery({
    queryKey: queryKeys.products,
    queryFn: productsEndpoint.list,
  })
  const commoditiesQuery = useQuery({
    queryKey: queryKeys.commodities,
    queryFn: commoditiesEndpoint.list,
  })
  const attributesQuery = useQuery({
    queryKey: queryKeys.attributes,
    queryFn: productAttributesEndpoint.list,
  })
  const storageUnitsQuery = useQuery({
    queryKey: queryKeys.storageUnits,
    queryFn: storageUnitsEndpoint.list,
  })
  const isRefreshing = pendingQuery.isFetching
  const handleRefresh = async () => {
    await pendingQuery.refetch()
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <p className="text-sm font-medium text-muted">Farmico Admin</p>
          <h1 className="text-2xl font-semibold tracking-normal text-foreground">
            Pending Listings
          </h1>
          <p className="max-w-2xl text-sm leading-6 text-muted">
            Review completed listing submissions before they go live.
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
        <CardHeader className="flex flex-row items-center justify-between gap-3">
          <CardTitle className="text-base">
            Approval Queue ({pendingQuery.data?.length ?? 0})
          </CardTitle>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              void handleRefresh()
            }}
            disabled={isRefreshing}
          >
            <RefreshCw
              aria-hidden="true"
              className={isRefreshing ? "animate-spin" : undefined}
            />
            {isRefreshing ? "Refreshing" : "Refresh"}
          </Button>
        </CardHeader>
        <CardContent>
          {pendingQuery.isLoading ? (
            <div className="rounded-md border border-dashed border-border bg-surface-muted px-4 py-8 text-center text-sm text-muted">
              Loading pending listings.
            </div>
          ) : pendingQuery.isError ? (
            <div className="rounded-md border border-dashed border-danger bg-surface-muted px-4 py-8 text-center text-sm text-danger">
              {pendingQuery.error instanceof Error
                ? pendingQuery.error.message
                : "Unable to load pending listings."}
            </div>
          ) : (
            <ListingTable
              listings={pendingQuery.data ?? []}
              queryKeysToInvalidate={[queryKey]}
              mode="pending"
              stage="pending_stage2"
              products={productsQuery.data ?? []}
              commodities={commoditiesQuery.data ?? []}
              attributes={attributesQuery.data ?? []}
              storageUnits={storageUnitsQuery.data ?? []}
            />
          )}
        </CardContent>
      </Card>
    </div>
  )
}
