/** Static loading state (no animation). */
export function Spinner({ label }: { label: string }) {
  return (
    <div role="status" className="flex flex-col items-center justify-center gap-3 py-12 text-white/60">
      <span aria-hidden className="flex gap-1.5">
        <span className="size-2 rounded-[2px] bg-accent" />
        <span className="size-2 rounded-[2px] bg-accent/60" />
        <span className="size-2 rounded-[2px] bg-accent/30" />
      </span>
      <span className="text-sm">{label}</span>
    </div>
  );
}
