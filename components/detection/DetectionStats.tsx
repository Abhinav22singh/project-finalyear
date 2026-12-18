import type { DetectorStats } from "@/lib/hooks/useDetector";

interface DetectionStatsProps {
  stats: DetectorStats;
  backend: string;
}

/** Debug overlay: FPS, inference time, backend and live tensor count. */
export function DetectionStats({ stats, backend }: DetectionStatsProps) {
  return (
    <dl className="absolute left-4 top-4 grid grid-cols-[auto_auto] gap-x-3 gap-y-0.5 rounded-md bg-ink-950/75 px-2.5 py-1.5 font-mono text-[11px] text-white/85">
      <dt className="text-white/50">fps</dt>
      <dd>{stats.fps}</dd>
      <dt className="text-white/50">infer</dt>
      <dd>{stats.inferenceMs} ms</dd>
      <dt className="text-white/50">backend</dt>
      <dd>{backend}</dd>
      <dt className="text-white/50">tensors</dt>
      <dd>{stats.tensors}</dd>
    </dl>
  );
}
