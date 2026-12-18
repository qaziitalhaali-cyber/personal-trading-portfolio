import Link from "next/link";
import { HardDrive, ArrowUpRight } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { formatBytes } from "@/lib/utils";
import type { StorageUsageSummary } from "@/types/common";

export function StorageUsageCard({ usage }: { usage: StorageUsageSummary }) {
  const isCritical = usage.usedPercent >= 90;
  const isWarning = usage.usedPercent >= 75 && !isCritical;

  const indicatorColor = isCritical
    ? "bg-destructive"
    : isWarning
      ? "bg-amber-500"
      : "bg-primary";

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
        <div>
          <CardTitle className="flex items-center gap-2 text-base">
            <HardDrive className="h-4 w-4 text-primary" />
            Supabase Storage
          </CardTitle>
          <CardDescription>Real-time usage against your 1 GB free-tier target</CardDescription>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={isCritical ? "destructive" : isWarning ? "warning" : "secondary"}>
            {usage.usedPercent.toFixed(2)}% used
          </Badge>
          <Link
            href="/dashboard/media"
            className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
          >
            Manage <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <Progress value={usage.usedPercent} indicatorClassName={indicatorColor} />
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <span>
            <strong className="text-foreground">{formatBytes(usage.usedBytes)}</strong> used of{" "}
            {formatBytes(usage.quotaBytes)}
          </span>
          <span>
            {usage.fileCount} {usage.fileCount === 1 ? "file" : "files"} &bull;{" "}
            {formatBytes(usage.remainingBytes)} remaining
          </span>
        </div>
      </CardContent>
    </Card>
  );
}
