"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { KeyRound, Save } from "lucide-react";
import { toast } from "sonner";
import { updateAccountPasswordAction, updateProfileAction } from "@/lib/actions/profile";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FormField } from "@/components/ui/form";
import type { Profile } from "@/types/database";

export function ProfileForm({
  profile,
  email,
}: {
  profile: Profile | null;
  email: string;
}) {
  const router = useRouter();
  const [savingProfile, setSavingProfile] = React.useState(false);
  const [savingPassword, setSavingPassword] = React.useState(false);

  const [fullName, setFullName] = React.useState(profile?.full_name ?? "");
  const [displayTitle, setDisplayTitle] = React.useState(
    profile?.display_title ?? "Independent Trader"
  );
  const [bio, setBio] = React.useState(profile?.bio ?? "");
  const [timezone, setTimezone] = React.useState(profile?.timezone ?? "UTC");
  const [currency, setCurrency] = React.useState(profile?.default_currency ?? "USD");
  const [balance, setBalance] = React.useState(profile?.account_starting_balance ?? 10000);

  const [newPassword, setNewPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await updateProfileAction({
        full_name: fullName,
        display_title: displayTitle,
        bio,
        timezone,
        default_currency: currency,
        account_starting_balance: Number(balance) || 0,
      });
      if (!res.success) {
        toast.error(res.error);
        return;
      }
      toast.success(res.message || "Profile saved.");
      router.refresh();
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setSavingPassword(true);
    try {
      const res = await updateAccountPasswordAction({ newPassword, confirmPassword });
      if (!res.success) {
        toast.error(res.error);
        return;
      }
      toast.success(res.message || "Password updated.");
      setNewPassword("");
      setConfirmPassword("");
    } finally {
      setSavingPassword(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Trader Profile</CardTitle>
          <CardDescription>Signed in as {email}</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <FormField label="Full Name" required>
              <Input value={fullName} onChange={(e) => setFullName(e.target.value)} required />
            </FormField>
            <FormField label="Display Title" required>
              <Input
                value={displayTitle}
                onChange={(e) => setDisplayTitle(e.target.value)}
                required
              />
            </FormField>
            <FormField label="Bio">
              <Textarea rows={3} value={bio} onChange={(e) => setBio(e.target.value)} />
            </FormField>
            <div className="grid gap-4 sm:grid-cols-3">
              <FormField label="Timezone">
                <Input value={timezone} onChange={(e) => setTimezone(e.target.value)} />
              </FormField>
              <FormField label="Currency">
                <Input value={currency} onChange={(e) => setCurrency(e.target.value)} />
              </FormField>
              <FormField label="Starting Balance">
                <Input
                  type="number"
                  step="any"
                  value={balance}
                  onChange={(e) => setBalance(Number(e.target.value))}
                />
              </FormField>
            </div>
            <Button type="submit" disabled={savingProfile}>
              <Save className="h-4 w-4" />
              {savingProfile ? "Saving..." : "Save Profile"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Account Security</CardTitle>
          <CardDescription>Update your Supabase login password.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleChangePassword} className="space-y-4">
            <FormField label="New Password" required>
              <Input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                minLength={8}
                required
              />
            </FormField>
            <FormField label="Confirm New Password" required>
              <Input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                minLength={8}
                required
              />
            </FormField>
            <Button type="submit" variant="outline" disabled={savingPassword}>
              <KeyRound className="h-4 w-4" />
              {savingPassword ? "Updating..." : "Update Password"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
