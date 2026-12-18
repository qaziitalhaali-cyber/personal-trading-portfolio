"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { saveVaultEntryAction } from "@/lib/actions/vault";
import { VAULT_CATEGORIES } from "@/lib/constants";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { FormField } from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { DecryptedVaultEntry } from "@/types/database";

interface VaultFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  entry?: DecryptedVaultEntry | null;
}

function generateStrongPassword(length = 20): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*_-+=";
  const random = new Uint32Array(length);
  crypto.getRandomValues(random);
  return Array.from(random, (n) => chars[n % chars.length]).join("");
}

export function VaultFormDialog({ open, onOpenChange, entry }: VaultFormDialogProps) {
  const router = useRouter();
  const [saving, setSaving] = React.useState(false);

  const [title, setTitle] = React.useState("");
  const [category, setCategory] = React.useState("broker");
  const [username, setUsername] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [url, setUrl] = React.useState("");
  const [notes, setNotes] = React.useState("");

  React.useEffect(() => {
    if (entry) {
      setTitle(entry.title);
      setCategory(entry.category);
      setUsername(entry.username);
      setPassword(entry.password);
      setUrl(entry.url ?? "");
      setNotes(entry.notes ?? "");
    } else {
      setTitle("");
      setCategory("broker");
      setUsername("");
      setPassword("");
      setUrl("");
      setNotes("");
    }
  }, [entry, open]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await saveVaultEntryAction(
        {
          title,
          category,
          username,
          password,
          url: url.trim() || null,
          notes: notes.trim() || null,
        },
        entry?.id
      );

      if (!res.success) {
        toast.error(res.error);
        return;
      }

      toast.success(res.message || "Credential saved.");
      onOpenChange(false);
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{entry ? "Edit Credential" : "Add Credential to Vault"}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Title / Service" required>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="FTMO / Interactive Brokers / Binance"
                required
              />
            </FormField>
            <FormField label="Category">
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {VAULT_CATEGORIES.map((c) => (
                    <SelectItem key={c.value} value={c.value}>
                      {c.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>
          </div>

          <FormField label="Username / Email">
            <Input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="trader@example.com"
            />
          </FormField>

          <FormField
            label="Password (Encrypted with AES-256-GCM at rest)"
            required
          >
            <div className="flex gap-2">
              <Input
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter or generate a strong password"
                required
              />
              <Button
                type="button"
                variant="outline"
                size="icon"
                title="Generate 20-char strong password"
                onClick={() => setPassword(generateStrongPassword())}
              >
                <RefreshCw className="h-4 w-4" />
              </Button>
            </div>
          </FormField>

          <FormField label="Login URL">
            <Input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://broker.example.com/login"
            />
          </FormField>

          <FormField label="Notes (Account ID, 2FA recovery hint, etc.)">
            <Textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </FormField>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Encrypting..." : entry ? "Update Credential" : "Encrypt & Save"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
