"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useDebounce } from "@/hooks/use-debounce";
import type { Strategy } from "@/types/database";

export function TradeFilters({
  strategies,
}: {
  strategies: Pick<Strategy, "id" | "title">[];
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [search, setSearch] = React.useState(searchParams.get("q") ?? "");
  const debouncedSearch = useDebounce(search, 300);

  const updateParam = React.useCallback(
    (key: string, value: string) => {
      const params = new URLSearchParams(searchParams.toString());
      if (!value || value === "all") {
        params.delete(key);
      } else {
        params.set(key, value);
      }
      params.delete("page");
      router.push(`/dashboard/journal?${params.toString()}`);
    },
    [router, searchParams]
  );

  React.useEffect(() => {
    const current = searchParams.get("q") ?? "";
    if (debouncedSearch !== current) {
      updateParam("q", debouncedSearch);
    }
  }, [debouncedSearch, searchParams, updateParam]);

  const hasFilters =
    Boolean(searchParams.get("q")) ||
    Boolean(searchParams.get("result")) ||
    Boolean(searchParams.get("direction")) ||
    Boolean(searchParams.get("strategy"));

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="relative flex-1 min-w-[200px] max-w-xs">
        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search symbol, notes, emotions..."
          className="pl-8"
        />
      </div>

      <Select
        value={searchParams.get("result") ?? "all"}
        onValueChange={(v) => updateParam("result", v)}
      >
        <SelectTrigger className="w-32">
          <SelectValue placeholder="Result" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All Results</SelectItem>
          <SelectItem value="win">Win</SelectItem>
          <SelectItem value="loss">Loss</SelectItem>
          <SelectItem value="be">Breakeven</SelectItem>
          <SelectItem value="open">Open</SelectItem>
        </SelectContent>
      </Select>

      <Select
        value={searchParams.get("direction") ?? "all"}
        onValueChange={(v) => updateParam("direction", v)}
      >
        <SelectTrigger className="w-32">
          <SelectValue placeholder="Direction" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All Sides</SelectItem>
          <SelectItem value="long">Long</SelectItem>
          <SelectItem value="short">Short</SelectItem>
        </SelectContent>
      </Select>

      <Select
        value={searchParams.get("strategy") ?? "all"}
        onValueChange={(v) => updateParam("strategy", v)}
      >
        <SelectTrigger className="w-44">
          <SelectValue placeholder="Strategy" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All Strategies</SelectItem>
          {strategies.map((s) => (
            <SelectItem key={s.id} value={s.id}>
              {s.title}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {hasFilters && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            setSearch("");
            router.push("/dashboard/journal");
          }}
        >
          <X className="h-4 w-4" /> Clear
        </Button>
      )}
    </div>
  );
}
