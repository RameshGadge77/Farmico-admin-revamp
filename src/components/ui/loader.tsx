import { Loader2 } from "lucide-react";
import * as React from "react";

import { cn } from "@/lib/utils";

type LoaderProps = React.ComponentProps<typeof Loader2> & {
  size?: "sm" | "md" | "lg";
};

const sizeClassName: Record<NonNullable<LoaderProps["size"]>, string> = {
  sm: "size-4",
  md: "size-6",
  lg: "size-8",
};

function Loader({ className, size = "md", ...props }: LoaderProps) {
  return (
    <Loader2
      aria-label="Loading"
      className={cn("animate-spin text-slate-500", sizeClassName[size], className)}
      {...props}
    />
  );
}

export { Loader };
