"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/lib/auth";
import { apiClient, type ProfilePublic } from "@/lib/api";
import { Card } from "@/components/ui/Card";
import { PageCenter } from "@/components/layout/PageCenter";
import { Avatar } from "@/components/ui/Avatar";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";

export function ProfileForm() {
  const { user, token, isLoading, isAuthenticated, logout } = useAuth();
  const displayName = user?.display_name ?? user?.email;
  const isMountedRef = useRef(true);

  // Edit mode state
  const [editing, setEditing] = useState(false);

  const [profile, setProfile] = useState<ProfilePublic | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileLoadError, setProfileLoadError] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    isMountedRef.current = true;

    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const loadProfile = useCallback(async () => {
    if (!token || !isMountedRef.current) {
      return;
    }

    setProfileLoading(true);
    setProfileLoadError(false);
    setError(null);

    try {
      const data = await apiClient<ProfilePublic>("/profiles/me", { token });
      if (!isMountedRef.current) {
        return;
      }
      setProfile(data);
    } catch {
      if (!isMountedRef.current) {
        return;
      }
      setProfile(null);
      setProfileLoadError(true);
      setError("Unable to load your profile. Please try again.");
    } finally {
      if (isMountedRef.current) {
        setProfileLoading(false);
      }
    }
  }, [token]);

  // Fetch full profile when authenticated
  useEffect(() => {
    if (!isAuthenticated || !token) {
      return;
    }

    let cancelled = false;

    void Promise.resolve().then(async () => {
      if (cancelled) {
        return;
      }

      await loadProfile();
    });

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, token, loadProfile]);

  function startEditing() {
    setError(null);
    setSuccess(null);
    setEditing(true);
  }

  function cancelEditing() {
    setEditing(false);
    setError(null);
    setSuccess(null);
  }

  async function handleSave(formData: FormData) {
    if (!token) {
      return;
    }

    setError(null);
    setSuccess(null);
    setSaving(true);

    try {
      const updated = await apiClient<ProfilePublic>("/profiles/me", {
        method: "PUT",
        token,
        body: JSON.stringify({
          name: formData.get("name"),
          phone: formData.get("phone"),
          address: formData.get("address"),
        }),
      });

      setProfile(updated);
      setEditing(false);
      setSuccess("Profile updated successfully.");
    } catch (err: unknown) {
      void err;
      setError("Unable to save your profile. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  // Guard: render nothing during redirect
  if (isLoading || !isAuthenticated || !user) {
    return null;
  }

  if (profileLoading || (!profile && !profileLoadError)) {
    return (
      <PageCenter>
        <Card className="max-w-md">
          <h1 className="mb-6 text-2xl font-bold tracking-tight text-white">
            {displayName}
          </h1>
          <Alert variant="success" ariaLive="polite">
            Loading your profile...
          </Alert>
        </Card>
      </PageCenter>
    );
  }

  if (!profile && profileLoadError) {
    return (
      <PageCenter>
        <Card className="max-w-md">
          <h1 className="mb-6 text-2xl font-bold tracking-tight text-white">
            {displayName}
          </h1>
          <Alert variant="error" id="profile-load-error">
            Unable to load your profile. Please try again.
          </Alert>
          <div className="mt-4">
            <Button onClick={() => void loadProfile()} loading={profileLoading} loadingLabel="Retrying…">
              Retry
            </Button>
          </div>
        </Card>
      </PageCenter>
    );
  }

  return (
    <PageCenter>
      <Card className="max-w-md">
        {/* Avatar */}
        <div className="mb-6 flex flex-col items-center gap-4">
          <Avatar
            src={user.gravatar_url}
            alt={`${displayName}'s avatar`}
            size={80}
          />
          <h1 className="text-2xl font-bold tracking-tight text-white">
            {displayName}
          </h1>
        </div>

        {/* Success message */}
        {success && (
          <Alert variant="success" ariaLive="polite">
            {success}
          </Alert>
        )}

        {/* Error message */}
        {error && (
          <Alert variant="error" id="profile-error">
            {error}
          </Alert>
        )}

        {editing ? (
          /* ---- Edit mode ---- */
          <form action={handleSave} className="flex flex-col gap-4">
            <Input
              id="edit-name"
              name="name"
              label="Name"
              type="text"
              defaultValue={profile.name ?? ""}
            />

            <Input
              id="edit-phone"
              name="phone"
              label="Phone"
              type="text"
              defaultValue={profile.phone ?? ""}
            />

            <Input
              id="edit-address"
              name="address"
              label="Address"
              type="text"
              defaultValue={profile.address ?? ""}
            />

            <div className="flex gap-3">
              <Button
                type="submit"
                loading={saving}
                loadingLabel="Saving…"
                className="flex-1"
              >
                Save
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={cancelEditing}
                disabled={saving}
                className="flex-1"
              >
                Cancel
              </Button>
            </div>
          </form>
        ) : (
          /* ---- Display mode ---- */
          <div className="flex flex-col gap-4">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-zinc-400">
                Email
              </p>
              <p className="mt-0.5 text-sm text-zinc-300">{user.email}</p>
            </div>

            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-zinc-400">
                Name
              </p>
              <p className="mt-0.5 text-sm text-zinc-300">{profile.name ?? "-"}</p>
            </div>

            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-zinc-400">
                Phone
              </p>
              <p className="mt-0.5 text-sm text-zinc-300">{profile.phone ?? "-"}</p>
            </div>

            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-zinc-400">
                Address
              </p>
              <p className="mt-0.5 text-sm text-zinc-300">{profile.address ?? "-"}</p>
            </div>

            <Button onClick={startEditing}>Edit Profile</Button>
          </div>
        )}

        {/* Logout */}
        <button
          onClick={logout}
          className="mt-6 w-full text-center text-sm text-zinc-400 underline underline-offset-2 hover:text-zinc-300"
        >
          Log out
        </button>
      </Card>
    </PageCenter>
  );
}