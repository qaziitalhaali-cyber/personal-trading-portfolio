import { requireAuthenticatedUser } from "@/lib/supabase/server";
import { ProfileForm } from "@/components/settings/profile-form";
import type { Profile } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const { supabase, user } = await requireAuthenticatedUser();
  const { data } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Profile &amp; Account</h1>
        <p className="text-sm text-muted-foreground">
          Manage your trader identity, default currency, and login password.
        </p>
      </div>

      <ProfileForm profile={(data as Profile | null) ?? null} email={user.email ?? ""} />
    </div>
  );
}
