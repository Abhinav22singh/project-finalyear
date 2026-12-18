"use client";

import type { User } from "firebase/auth";
import Image from "next/image";
import { useState } from "react";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { useOfflineQueue } from "@/components/OfflineQueueProvider";
import { Badge, SeverityBadge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { Card, Heading } from "@/components/ui/Card";
import { PixelIcon } from "@/components/ui/PixelIcon";
import { Notice } from "@/components/ui/Notice";
import { Spinner } from "@/components/ui/Spinner";
import { usePotholes } from "@/lib/hooks/usePotholes";
import type { PotholeReport } from "@/types/report";

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

export default function HistoryScreen() {
  return (
    <RequireAuth next="/history" reason="Sign in to see the potholes you've reported.">
      {(user) => <History user={user} />}
    </RequireAuth>
  );
}

function History({ user }: { user: User }) {
  const [attempt, setAttempt] = useState(0);
  const { queued, online } = useOfflineQueue();

  return (
    <div className="flex flex-col gap-4">
      <Heading as="h1" eyebrow="History">
        Your reports
      </Heading>
      {queued > 0 && (
        <Notice tone="info">
          {queued} {queued === 1 ? "report is" : "reports are"} saved on this device.{" "}
          {online ? "Uploading now…" : "They'll upload when you're back online."}
        </Notice>
      )}
      <ReportList key={attempt} userId={user.uid} onRetry={() => setAttempt((n) => n + 1)} />
    </div>
  );
}

function ReportList({ userId, onRetry }: { userId: string; onRetry: () => void }) {
  const potholes = usePotholes(userId);

  if (potholes.status === "loading") return <Spinner label="Loading your reports…" />;
  if (potholes.status === "error") return <Notice onRetry={potholes.retryable ? onRetry : undefined}>{potholes.message}</Notice>;
  if (potholes.reports.length === 0) {
    return (
      <Card className="flex flex-col items-center gap-4 py-10 text-center">
        <span className="grid size-12 place-items-center rounded-xl border border-white/10 bg-white/5 text-white/40">
          <PixelIcon name="hole" size={24} />
        </span>
        <div>
          <p className="font-semibold text-white">No reports yet</p>
          <p className="mt-1 text-sm text-white/55">Potholes you detect or report will appear here.</p>
        </div>
        <ButtonLink href="/detect">
          <PixelIcon name="detect" size={16} />
          Start detection
        </ButtonLink>
      </Card>
    );
  }

  return (
    <ul className="flex flex-col gap-3">
      {potholes.reports.map((report) => (
        <li key={report.id}>
          <ReportCard report={report} />
        </li>
      ))}
    </ul>
  );
}

function ReportCard({ report }: { report: PotholeReport }) {
  return (
    <Card className="flex gap-4 p-3">
      {report.imageUrl ? (
        <Image
          src={report.imageUrl}
          alt="Photo of the pothole"
          width={96}
          height={72}
          unoptimized
          className="h-20 w-24 shrink-0 rounded-lg object-cover"
        />
      ) : (
        <div className="grid h-20 w-24 shrink-0 place-items-center rounded-lg border border-white/8 bg-white/4 text-white/25">
          <PixelIcon name="photo" size={20} label="No photo" />
        </div>
      )}
      <div className="flex min-w-0 flex-col gap-1.5">
        <div className="flex flex-wrap gap-1.5">
          <SeverityBadge severity={report.severity} />
          {report.status === "fixed" ? <Badge tone="success" icon="check">Fixed</Badge> : <Badge>Open</Badge>}
          {report.confirmed && <Badge tone="info" icon="bolt">Confirmed</Badge>}
        </div>
        <p className="font-medium leading-tight text-white">{dateFormat.format(report.createdAt)}</p>
        <p className="truncate font-mono text-xs leading-tight text-white/50">
          {report.source === "auto" ? `Auto · ${Math.round(report.confidence * 100)}% confidence` : "Manual"} ·{" "}
          {report.lat.toFixed(5)}, {report.lng.toFixed(5)} (±{Math.round(report.accuracyM)} m)
        </p>
      </div>
    </Card>
  );
}
