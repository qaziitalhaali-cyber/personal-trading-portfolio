"use client";

import * as React from "react";
import { Check, Copy, Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useCopyToClipboard } from "@/hooks/use-copy-to-clipboard";

export function PasswordRevealCell({ password }: { password: string }) {
  const [visible, setVisible] = React.useState(false);
  const { copied, copy } = useCopyToClipboard();

  async function handleCopy() {
    const ok = await copy(password);
    if (ok) toast.success("Password copied to clipboard.");
  }

  return (
    <div className="flex items-center gap-1.5">
      <code className="rounded bg-muted px-2 py-1 font-mono text-xs select-all">
        {visible ? password : "••••••••••••"}
      </code>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="h-7 w-7"
        onClick={() => setVisible((v) => !v)}
        title={visible ? "Hide password" : "Show decrypted password"}
      >
        {visible ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="h-7 w-7"
        onClick={handleCopy}
        title="Copy password"
      >
        {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
      </Button>
    </div>
  );
}
