"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { LogOut, Menu } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { DashboardSidebar } from "./sidebar";

export function DashboardTopbar({ userEmail }: { userEmail?: string }) {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);

  async function handleSignOut() {
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      toast.success("Signed out.");
      router.push("/auth/login");
      router.refresh();
    } catch {
      toast.error("Failed to sign out.");
    }
  }

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b bg-card px-4 ">
      <div className="flex items-center gap-3">
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open navigation">
              <Menu className="h-5 w-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="p-0">
            <SheetTitle className="sr-only">Dashboard Navigation</SheetTitle>
            <DashboardSidebar mobile onNavigate={() => setOpen(false)} />
          </SheetContent>
        </Sheet>
        <div className="hidden sm:block">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Personal Trading Workspace
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <ThemeToggle />
        {userEmail && (
          <span className="hidden md:inline-block rounded-sm border bg-muted px-2.5 py-2 text-xs text-muted-foreground">
            {userEmail}
          </span>
        )}
        <Button variant="outline" size="sm" onClick={handleSignOut}>
          <LogOut className="h-4 w-4" />
          <span className="hidden sm:inline">Sign Out</span>
        </Button>
      </div>
    </header>
  );
}
