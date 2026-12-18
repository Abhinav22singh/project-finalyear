"use client";

import type { ReactNode } from "react";
import { AuthProvider } from "@/components/auth/AuthProvider";
import { OfflineQueueProvider } from "@/components/OfflineQueueProvider";
import { ToastProvider } from "@/components/ui/Toast";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <ToastProvider>
      <AuthProvider>
        <OfflineQueueProvider>{children}</OfflineQueueProvider>
      </AuthProvider>
    </ToastProvider>
  );
}
