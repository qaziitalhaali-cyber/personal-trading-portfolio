import { redirect } from "next/navigation";
import { getVerifiedUser, isSupabaseConfigured } from "@/lib/supabase/server";
import { DashboardSidebar } from "@/components/dashboard/sidebar";
import { DashboardTopbar } from "@/components/dashboard/topbar";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (!isSupabaseConfigured()) {
    return (
      <div className="flex min-h-screen items-center justify-center p-6">
        <div className="max-w-lg rounded border bg-card p-6 text-center space-y-3">
          <h1 className="text-xl font-bold">Supabase Environment Not Configured</h1>
          <p className="text-sm text-muted-foreground">
            Copy <code className="rounded-sm bg-muted px-1.5 py-0.5">.env.example</code> to{" "}
            <code className="rounded-sm bg-muted px-1.5 py-0.5">.env.local</code> and add your
            Supabase URL, Anon Key, and Vault encryption key.
          </p>
        </div>
      </div>
    );
  }

  const { user } = await getVerifiedUser();

  if (!user) {
    redirect("/auth/login");
  }

  return (
    <div className="flex min-h-screen bg-background">
      <div className="hidden lg:block lg:shrink-0">
        <div className="sticky top-0 h-screen">
          <DashboardSidebar />
        </div>
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <DashboardTopbar userEmail={user.email} />
        <main className="flex-1 px-4 py-3">
          <div className="mx-auto space-y-6">{children}</div>
        </main>
      </div>
    </div>
  );
}
