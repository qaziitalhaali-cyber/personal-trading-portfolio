import Link from "next/link";
import { ArrowLeft, Compass } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 text-center">
      <div className="mb-4 rounded-2xl border bg-card p-4 shadow-sm">
        <Compass className="h-8 w-8 text-primary" />
      </div>
      <h1 className="text-3xl font-bold tracking-tight">Page not found</h1>
      <p className="mt-2 max-w-md text-sm text-muted-foreground">
        The page you are looking for doesn&apos;t exist or has been moved.
      </p>
      <div className="mt-6 flex items-center gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition hover:bg-primary/90"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Portfolio
        </Link>
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 rounded-md border bg-card px-4 py-2 text-sm font-medium transition hover:bg-accent"
        >
          Open Dashboard
        </Link>
      </div>
    </div>
  );
}
