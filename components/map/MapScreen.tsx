"use client";

import { useState } from "react";
import { PotholeMap } from "@/components/map/PotholeMap";
import { SeverityLegend } from "@/components/map/SeverityLegend";
import { Heading } from "@/components/ui/Card";
import { Notice } from "@/components/ui/Notice";
import { Spinner } from "@/components/ui/Spinner";
import { usePotholes } from "@/lib/hooks/usePotholes";

export default function MapScreen() {
  const [attempt, setAttempt] = useState(0);
  return <MapContent key={attempt} onRetry={() => setAttempt((n) => n + 1)} />;
}

function MapContent({ onRetry }: { onRetry: () => void }) {
  const potholes = usePotholes();

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <Heading as="h1" eyebrow="Map">
            Reported potholes
          </Heading>
          {potholes.status === "ready" && (
            <p className="mt-1 text-sm text-white/55">
              {potholes.reports.length === 0
                ? "No potholes reported yet."
                : `${potholes.reports.length} most recent ${potholes.reports.length === 1 ? "report" : "reports"}`}
            </p>
          )}
        </div>
        <SeverityLegend />
      </div>

      {potholes.status === "error" && <Notice onRetry={potholes.retryable ? onRetry : undefined}>{potholes.message}</Notice>}

      <div className="glass rounded-2xl p-1.5">
        <div className="h-[62dvh] min-h-80 overflow-hidden rounded-xl">
        {potholes.status === "loading" ? (
          <Spinner label="Loading reports…" />
        ) : (
          <PotholeMap reports={potholes.status === "ready" ? potholes.reports : []} />
        )}
        </div>
      </div>
    </div>
  );
}
