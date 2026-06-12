import type { ComponentType, SVGProps } from "react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type RoutePlaceholderProps = {
  title: string;
  description: string;
  status?: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
};

export function RoutePlaceholder({
  title,
  description,
  status = "Pending API integration",
  icon: Icon,
}: RoutePlaceholderProps) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2">
        <p className="text-sm font-medium text-muted">Farmico Admin</p>
        <h1 className="text-2xl font-semibold tracking-normal text-foreground">
          {title}
        </h1>
        <p className="max-w-2xl text-sm leading-6 text-muted">{description}</p>
      </div>

      <Card className="bg-surface">
        <CardHeader className="flex flex-row items-start gap-4">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-surface-muted text-primary">
            <Icon className="size-5" aria-hidden="true" />
          </span>
          <div className="min-w-0 space-y-1">
            <CardTitle className="text-base">{status}</CardTitle>
            <CardDescription>
              This route is available and ready for the feature workflow to be
              connected.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border border-dashed border-border bg-surface-muted px-4 py-8 text-center text-sm text-muted">
            No records to display yet.
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
