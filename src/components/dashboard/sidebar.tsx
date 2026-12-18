"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  BookOpen,
  Compass,
  Crosshair,
  NotebookPen,
  KeyRound,
  Image as ImageIcon,
  Sliders,
  UserCircle,
  ExternalLink,
  PanelLeftClose,
  PanelLeftOpen,
  TrendingUp,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useUIStore } from "@/store/use-ui-store";
import { Button } from "@/components/ui/button";

export const DASHBOARD_NAV_ITEMS = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/dashboard/journal", label: "Trading Journal", icon: BookOpen },
  { href: "/dashboard/strategies", label: "Strategies", icon: Compass },
  { href: "/dashboard/techniques", label: "Techniques", icon: Crosshair },
  { href: "/dashboard/notes", label: "Learning & Phases", icon: NotebookPen },
  { href: "/dashboard/vault", label: "Personal Vault", icon: KeyRound },
  { href: "/dashboard/media", label: "Media Manager", icon: ImageIcon },
  { href: "/dashboard/settings", label: "Portfolio Settings", icon: Sliders },
  { href: "/dashboard/profile", label: "Profile & Account", icon: UserCircle },
];

export function DashboardSidebar({
  mobile = false,
  onNavigate,
}: {
  mobile?: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const { sidebarCollapsed, toggleSidebar } = useUIStore();
  const collapsed = mobile ? false : sidebarCollapsed;

  return (
    <aside
      className={cn(
        "flex h-full flex-col border-r bg-card transition-[width] duration-150",
        collapsed ? "w-[68px]" : "w-64",
        mobile && "w-full border-r-0"
      )}
    >
      <div className="flex h-14 items-center justify-between border-b px-4">
        <Link
          href="/dashboard"
          onClick={onNavigate}
          className="flex items-center gap-2.5 overflow-hidden"
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-sm bg-primary text-primary-foreground">
            <TrendingUp className="h-4 w-4" />
          </div>
          {!collapsed && (
            <div className="truncate">
              <p className="text-sm font-semibold leading-tight">Trading OS</p>
              <p className="text-[11px] text-muted-foreground">Private Command Center</p>
            </div>
          )}
        </Link>

        {!mobile && (
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 shrink-0"
            onClick={toggleSidebar}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </Button>
        )}
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto p-3">
        {DASHBOARD_NAV_ITEMS.map((item) => {
          const isActive = item.exact
            ? pathname === item.href
            : pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              prefetch={false}
              onClick={onNavigate}
              title={collapsed ? item.label : undefined}
              className={cn(
                "flex items-center gap-3 rounded-sm px-3 py-2 text-sm font-medium transition-colors",
                isActive
                  ? "border border-primary/25 bg-primary/10 text-primary"
                  : "border border-transparent text-muted-foreground hover:bg-accent hover:text-foreground",
                collapsed && "justify-center px-2"
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {!collapsed && <span className="truncate">{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      <div className="border-t p-3">
        <Link
          href="/"
          prefetch={false}
          target="_blank"
          className={cn(
            "flex items-center gap-2.5 rounded-sm border px-3 py-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground",
            collapsed && "justify-center px-2"
          )}
          title="View Live Public Portfolio"
        >
          <ExternalLink className="h-4 w-4 shrink-0" />
          {!collapsed && <span className="truncate">View Public Portfolio</span>}
        </Link>
      </div>
    </aside>
  );
}
