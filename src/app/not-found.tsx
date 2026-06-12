import Link from "next/link";

import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-6 text-foreground">
      <div className="max-w-md space-y-4 text-center">
        <p className="text-sm font-medium text-muted">404</p>
        <h1 className="text-2xl font-semibold tracking-normal">Page not found</h1>
        <p className="text-sm leading-6 text-muted">
          The admin page you requested does not exist.
        </p>
        <Button asChild>
          <Link href="/dashboard">Back to dashboard</Link>
        </Button>
      </div>
    </main>
  );
}
