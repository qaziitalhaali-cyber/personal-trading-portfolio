import { AlertTriangle } from "lucide-react";
import { getDecryptedVaultEntries } from "@/lib/actions/vault";
import { VaultTable } from "@/components/vault/vault-table";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const ALLOWED_PAGE_SIZES = [10, 15, 25, 50, 100];

export default async function PersonalVaultPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    category?: string;
    page?: string;
    pageSize?: string;
  }>;
}) {
  const params = await searchParams;
  const requestedSize = Number(params.pageSize);
  const pageSize = ALLOWED_PAGE_SIZES.includes(requestedSize) ? requestedSize : 15;
  const page = Math.max(1, Number(params.page) || 1);

  const result = await getDecryptedVaultEntries({
    q: params.q,
    category: params.category,
    page,
    pageSize,
  });

  return (
    <div className="flex flex-col gap-3 h-[calc(100vh-5rem)] min-h-[460px]">
      <div className="shrink-0">
        <h1 className="text-2xl font-bold tracking-tight">Personal Vault</h1>
        <p className="text-sm text-muted-foreground">
          Encrypted storage for broker, prop firm, exchange, and charting credentials.
        </p>
      </div>

      {result.encryptionError ? (
        <div className="flex items-start gap-3 rounded border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
          <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Encryption Key Configuration Issue</p>
            <p className="mt-1 text-xs">{result.encryptionError}</p>
          </div>
        </div>
      ) : (
        <VaultTable
          entries={result.entries}
          page={result.page}
          pageSize={result.pageSize}
          totalCount={result.totalCount}
          totalPages={result.totalPages}
        />
      )}
    </div>
  );
}
