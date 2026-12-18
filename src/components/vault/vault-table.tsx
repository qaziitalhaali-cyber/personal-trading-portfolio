"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ExternalLink, Pencil, Plus, Search, ShieldCheck, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { deleteVaultEntryAction } from "@/lib/actions/vault";
import { VAULT_CATEGORIES } from "@/lib/constants";
import { useDebounce } from "@/hooks/use-debounce";
import { PasswordRevealCell } from "./password-reveal-cell";
import { VaultFormDialog } from "./vault-form-dialog";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { DataPaginationBar } from "@/components/shared/data-pagination-bar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { DecryptedVaultEntry } from "@/types/database";

interface VaultTableProps {
  entries: DecryptedVaultEntry[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

export function VaultTable({
  entries,
  page,
  pageSize,
  totalCount,
  totalPages,
}: VaultTableProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [search, setSearch] = React.useState(searchParams.get("q") ?? "");
  const debouncedSearch = useDebounce(search, 300);

  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<DecryptedVaultEntry | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<DecryptedVaultEntry | null>(null);
  const [deleting, setDeleting] = React.useState(false);

  const updateParam = React.useCallback(
    (key: string, value: string) => {
      const params = new URLSearchParams(searchParams.toString());
      if (!value || value === "all") {
        params.delete(key);
      } else {
        params.set(key, value);
      }
      params.set("page", "1");
      router.push(`/dashboard/vault?${params.toString()}`);
    },
    [router, searchParams]
  );

  React.useEffect(() => {
    const current = searchParams.get("q") ?? "";
    if (debouncedSearch !== current) {
      updateParam("q", debouncedSearch);
    }
  }, [debouncedSearch, searchParams, updateParam]);

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    const res = await deleteVaultEntryAction(deleteTarget.id);
    setDeleting(false);
    if (!res.success) {
      toast.error(res.error);
      return;
    }
    toast.success("Credential deleted.");
    setDeleteTarget(null);
    router.refresh();
  }

  return (
    <>
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <div className="relative w-full max-w-xs">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search vault credentials..."
              className="pl-8"
            />
          </div>
          <Select
            value={searchParams.get("category") ?? "all"}
            onValueChange={(v) => updateParam("category", v)}
          >
            <SelectTrigger className="w-40">
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {VAULT_CATEGORIES.map((c) => (
                <SelectItem key={c.value} value={c.value}>
                  {c.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button
          size="sm"
          onClick={() => {
            setEditing(null);
            setDialogOpen(true);
          }}
        >
          <Plus className="h-4 w-4" /> Add Credential
        </Button>
      </div>

      {/* Single unified container: Details bar + Scrollable rows + Pinned pagination */}
      <div className="flex flex-1 min-h-0 flex-col rounded border bg-card overflow-hidden">
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-b bg-muted/30 px-4 py-2 text-xs">
          <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
            <ShieldCheck className="h-4 w-4 shrink-0" />
            <span>AES-256-GCM encrypted at rest &bull; Decrypted server-side per page</span>
          </div>
          <span className="font-mono text-muted-foreground">{totalCount} stored</span>
        </div>

        <div className="flex-1 min-h-0 overflow-auto">
          <table className="w-full caption-bottom text-sm">
            <thead className="sticky top-0 z-10 bg-muted/95 border-b">
              <tr>
                <th className="h-10 px-3 text-left align-middle font-medium text-muted-foreground">
                  Service
                </th>
                <th className="h-10 px-3 text-left align-middle font-medium text-muted-foreground">
                  Category
                </th>
                <th className="h-10 px-3 text-left align-middle font-medium text-muted-foreground">
                  Username
                </th>
                <th className="h-10 px-3 text-left align-middle font-medium text-muted-foreground">
                  Password
                </th>
                <th className="h-10 px-3 text-left align-middle font-medium text-muted-foreground">
                  Notes
                </th>
                <th className="h-10 px-3 text-right align-middle font-medium text-muted-foreground">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="[&_tr:last-child]:border-0">
              {entries.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-muted-foreground">
                    No credentials found.
                  </td>
                </tr>
              ) : (
                entries.map((entry) => (
                  <tr key={entry.id} className="border-b transition-colors hover:bg-muted/40">
                    <td className="p-3 align-middle font-medium">
                      <div className="flex items-center gap-1.5">
                        <span>{entry.title}</span>
                        {entry.url && (
                          <a
                            href={entry.url}
                            target="_blank"
                            rel="noreferrer"
                            className="text-muted-foreground hover:text-primary"
                            title={entry.url}
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        )}
                      </div>
                    </td>
                    <td className="p-3 align-middle">
                      <Badge variant="outline" className="capitalize text-[10px]">
                        {entry.category.replace("_", " ")}
                      </Badge>
                    </td>
                    <td className="p-3 align-middle font-mono text-xs">
                      {entry.username || "—"}
                    </td>
                    <td className="p-3 align-middle">
                      <PasswordRevealCell password={entry.password} />
                    </td>
                    <td className="p-3 align-middle max-w-[200px] truncate text-xs text-muted-foreground">
                      {entry.notes || "—"}
                    </td>
                    <td className="p-3 align-middle text-right">
                      <div className="inline-flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => {
                            setEditing(entry);
                            setDialogOpen(true);
                          }}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive"
                          onClick={() => setDeleteTarget(entry)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <DataPaginationBar
          basePath="/dashboard/vault"
          page={page}
          pageSize={pageSize}
          totalCount={totalCount}
          totalPages={totalPages}
          itemLabel="credentials"
        />
      </div>

      <VaultFormDialog open={dialogOpen} onOpenChange={setDialogOpen} entry={editing} />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title="Delete Credential?"
        description={`Permanently delete "${deleteTarget?.title}" from your Personal Vault?`}
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={handleDelete}
      />
    </>
  );
}
