"use client";

import Link from "next/link";
import { useAuth } from "@/components/auth/AuthProvider";
import { useOfflineQueue } from "@/components/OfflineQueueProvider";
import { Badge } from "@/components/ui/Badge";
import { PixelIcon } from "@/components/ui/PixelIcon";

export function AppHeader() {
  const { auth, signOutUser } = useAuth();
  const { online, queued } = useOfflineQueue();

  return (
    <header className="sticky top-0 z-40 px-3 pt-[max(env(safe-area-inset-top),0.75rem)]">
      <div className="glass glass-bar mx-auto flex max-w-3xl items-center gap-2 rounded-2xl py-1.5 pr-1.5 pl-3">
        <Link href="/" className="flex min-h-11 items-center gap-2.5" aria-label="Pothole watch, home">
          <span className="grid size-8 place-items-center rounded-lg bg-accent text-white">
            <PixelIcon name="hole" size={20} />
          </span>
          <span className="font-pixel text-[13px] tracking-wide text-white">Pothole watch</span>
        </Link>

        <div className="ml-auto flex items-center gap-1.5">
          {!online && (
            <Badge tone="warning" icon="cloud">
              Offline
            </Badge>
          )}
          {queued > 0 && (
            <Badge tone="info" icon="cloud">
              {queued} to upload
            </Badge>
          )}
          {auth.status === "signed-in" ? (
            <button
              type="button"
              onClick={() => void signOutUser()}
              className="flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm text-white/70 hover:bg-white/6 hover:text-white focus-visible:outline-2 focus-visible:outline-accent-soft"
            >
              <PixelIcon name="logout" size={14} />
              Sign out
            </button>
          ) : auth.status === "signed-out" ? (
            <Link
              href="/login"
              className="flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-medium text-accent-soft hover:bg-white/6 focus-visible:outline-2 focus-visible:outline-accent-soft"
            >
              <PixelIcon name="user" size={14} />
              Sign in
            </Link>
          ) : null}
        </div>
      </div>
    </header>
  );
}
