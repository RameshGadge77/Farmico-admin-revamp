import {
  Boxes,
  Building2,
  CircleDollarSign,
  ClipboardCheck,
  FileText,
  Gauge,
  Handshake,
  LifeBuoy,
  Package,
  PackagePlus,
  Settings2,
  Shield,
  Smartphone,
  Users,
} from "lucide-react";
import type { ComponentType, SVGProps } from "react";

export type DashboardNavItem = {
  href: string;
  label: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
};

export type DashboardNavGroup = {
  label: string;
  items: DashboardNavItem[];
};

export const dashboardNavGroups: DashboardNavGroup[] = [
  {
    label: "Overview",
    items: [{ href: "/dashboard", label: "Dashboard", icon: Gauge }],
  },
  {
    label: "Users",
    items: [
      { href: "/dashboard/users", label: "Users", icon: Users },
      { href: "/dashboard/users/pending", label: "Pending Users", icon: ClipboardCheck },
      { href: "/dashboard/users/funds", label: "Funds", icon: CircleDollarSign },
      { href: "/dashboard/users/lead-forms", label: "Lead Forms", icon: FileText },
    ],
  },
  {
    label: "Operations",
    items: [
      { href: "/dashboard/deal-rooms", label: "Deal Rooms", icon: Handshake },
      {
        href: "/dashboard/help-and-support",
        label: "Help & Support",
        icon: LifeBuoy,
      },
    ],
  },
  {
    label: "Products",
    items: [
      {
        href: "/dashboard/products/pending-listings",
        label: "Pending Listings",
        icon: ClipboardCheck,
      },
      { href: "/dashboard/commodities", label: "Commodities", icon: Boxes },
      { href: "/dashboard/products", label: "Products", icon: Package },
      { href: "/dashboard/products/create-sku", label: "Create SKU", icon: PackagePlus },
      { href: "/dashboard/attributes", label: "Attributes", icon: Settings2 },
      {
        href: "/dashboard/storage-units",
        label: "Storage Locations",
        icon: Building2,
      },
      { href: "/dashboard/quality-test", label: "Quality Test", icon: ClipboardCheck },
    ],
  },
  {
    label: "Access",
    items: [{ href: "/dashboard/admins", label: "Admins", icon: Shield }],
  },
  {
    label: "Settings",
    items: [
      {
        href: "/dashboard/settings/app-versions",
        label: "App Versions",
        icon: Smartphone,
      },
    ],
  },
];
