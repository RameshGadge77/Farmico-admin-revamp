import type { ReactNode } from "react";

type AuthShellProps = {
  children: ReactNode;
};

export function AuthShell({ children }: AuthShellProps) {
  return (
    <main className="grid min-h-screen bg-background text-foreground lg:grid-cols-[minmax(0,1fr)_420px]">
      <section className="hidden border-r border-border bg-surface p-10 lg:flex lg:flex-col lg:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase text-primary">Farmico</p>
          <h1 className="mt-6 max-w-xl text-4xl font-semibold tracking-normal">
            Admin operations rebuilt on a clean foundation.
          </h1>
        </div>
        <p className="max-w-md text-sm leading-6 text-muted">
          Authentication and feature workflows will be connected in later phases.
        </p>
      </section>
      <section className="flex min-h-screen items-center justify-center px-6 py-10">
        <div className="w-full max-w-sm">{children}</div>
      </section>
    </main>
  );
}
