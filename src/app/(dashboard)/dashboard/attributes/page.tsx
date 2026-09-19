"use client";

import { ResourcePage } from "@/features/admin/resource-page";
import {
  productAttributeInputSchema,
  productAttributesEndpoint,
} from "@/lib/api/endpoints/product-attributes";
import { queryKeys } from "@/lib/queries/keys";

export default function AttributesPage() {
  return (
    <ResourcePage
      title="Attributes"
      description="Maintain reusable product and commodity attributes."
      queryKey={queryKeys.attributes}
      schema={productAttributeInputSchema}
      fields={[
        { name: "name", label: "Name" },
        {
          name: "value",
          label: "Value",
          showInTable: false,
          showInCreate: false,
          showInEdit: false,
        },
        {
          name: "type",
          label: "Type",
          type: "select",
          options: [
            { label: "Packaging", value: "packaging" },
            { label: "Quality", value: "quality" },
            { label: "Category", value: "category" },
          ],
        },
        {
          name: "defaultQuantity",
          label: "Default Quantity",
          type: "number",
          shouldShow: (values) => values.type === "packaging",
        },
        {
          name: "image",
          label: "Picture",
          type: "image",
          shouldShow: (values) => values.type === "category",
          render: (record) =>
            record.type === "category" && record.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={record.image}
                alt={record.name}
                className="h-10 w-10 rounded object-cover"
              />
            ) : (
              "—"
            ),
        },
        {
          name: "isActive",
          label: "Active",
          type: "checkbox",
          showInCreate: false,
        },
      ]}
      list={productAttributesEndpoint.list}
      create={productAttributesEndpoint.create}
      update={productAttributesEndpoint.update}
      remove={productAttributesEndpoint.remove}
      enableSearch
      searchPlaceholder="Search attributes by name, type, quantity, or status"
      getSearchText={(record) =>
        [
          record.name,
          record.value,
          record.type,
          record.defaultQuantity,
          record.isActive ? "active" : "inactive",
        ]
          .filter((value) => value !== undefined && value !== null && `${value}`.trim())
          .join(" ")
      }
      getDefaults={(record) => ({
        name: record?.name ?? "",
        value: record?.value ?? "",
        type: record?.type ?? "packaging",
        defaultQuantity: record?.defaultQuantity ?? ("" as const),
        isActive: record?.isActive ?? true,
        image: record?.image ?? "",
      })}
    />
  );
}
