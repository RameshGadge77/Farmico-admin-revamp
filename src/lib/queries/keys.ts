export const queryKeys = {
  dashboard: ["dashboard"] as const,
  admins: ["admins"] as const,
  attributes: ["attributes"] as const,
  commodities: ["commodities"] as const,
  products: ["products"] as const,
  productListings: (productId: string) => ["products", productId, "listings"] as const,
  productPendingListings: (productId: string, stage: string) =>
    ["products", productId, "pending-listings", stage] as const,
  skus: ["skus"] as const,
  storageUnits: ["storage-units"] as const,
  users: ["users"] as const,
  pendingUsers: ["users", "pending"] as const,
  funds: ["users", "funds"] as const,
  bans: ["bans"] as const,
  orders: ["orders"] as const,
};
