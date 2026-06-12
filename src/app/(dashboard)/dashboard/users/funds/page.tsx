"use client";

import { ReviewQueuePage } from "@/features/admin/review-queue-page";
import { fundsEndpoint } from "@/lib/api/endpoints/users";
import { queryKeys } from "@/lib/queries/keys";

export default function UserFundsPage() {
  return (
    <ReviewQueuePage
      title="Funds"
      description="Inspect and process pending user fund activity."
      queryKey={queryKeys.funds}
      columns={[
        { name: "user", label: "User" },
        {
          name: "amount",
          label: "Amount",
          render: (record) => String(record.amount),
        },
        { name: "status", label: "Status" },
      ]}
      list={fundsEndpoint.list}
      approve={fundsEndpoint.approve}
      reject={fundsEndpoint.reject}
    />
  );
}
