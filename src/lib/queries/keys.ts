export const queryKeys = {
  dashboard: ["dashboard"] as const,
  dealRooms: (page: number, limit: number, search: string, status: string) =>
    ["deal-rooms", page, limit, search, status] as const,
  admins: ["admins"] as const,
  attributes: ["attributes"] as const,
  commodities: ["commodities"] as const,
  products: ["products"] as const,
  productListings: (productId: string) => ["products", productId, "listings"] as const,
  productPendingListings: (productId: string, stage: string) =>
    ["products", productId, "pending-listings", stage] as const,
  qualityTestListings: ["quality-test", "listings"] as const,
  qualityTestAssessments: ["quality-test", "assessments"] as const,
  qualityTestBenchmark: ["quality-test", "benchmark"] as const,
  skus: ["skus"] as const,
  storageUnits: ["storage-units"] as const,
  users: ["users"] as const,
  pendingUsers: ["users", "pending"] as const,
  funds: ["users", "funds"] as const,
  fundLeadForms: (page: number, limit: number, search: string) =>
    ["users", "fund-lead-forms", page, limit, search] as const,
  bans: ["bans"] as const,
  appVersions: ["app-versions"] as const,
  orders: ["orders"] as const,
  supportTickets: (
    page: number,
    limit: number,
    search: string,
    status: string,
  ) => ["support-tickets", page, limit, search, status] as const,
};
