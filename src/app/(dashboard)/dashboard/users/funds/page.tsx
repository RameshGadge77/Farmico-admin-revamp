"use client";

import { ReviewQueuePage } from "@/features/admin/review-queue-page";
import { fundsEndpoint } from "@/lib/api/endpoints/users";
import { queryKeys } from "@/lib/queries/keys";

export default function UserFundsPage() {
  return (
    <ReviewQueuePage
      title="Funds"
      description="Inspect and process pending user fund activity. You can allot a custom amount when approving."
      queryKey={queryKeys.funds}
      columns={[
        { name: "user", label: "User" },
        {
          name: "amount",
          label: "Requested",
          render: (record) =>
            `\u20b9${Number(record.amount ?? 0).toLocaleString("en-IN", {
              maximumFractionDigits: 2,
            })}`,
        },
        { name: "status", label: "Status" },
      ]}
      list={fundsEndpoint.list}
      approve={fundsEndpoint.approve}
      reject={fundsEndpoint.reject}
      getRequestedAmount={(record) => Number(record.amount ?? 0)}
    />
  );
}
