/**
 * Fixed, static scene behind every page: a charcoal gradient with two soft,
 * desaturated glows (so the glass has some depth) and a faint pixel grid.
 */
export function Backdrop() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(120%_70%_at_50%_0%,#151b28_0%,#0f1218_50%,#0a0c10_100%)]" />
      <div className="absolute -left-[15vw] -top-[10vh] size-[60vw] max-h-[560px] max-w-[560px] rounded-full bg-accent/12 blur-[110px]" />
      <div className="absolute -right-[15vw] top-[45vh] size-[55vw] max-h-[520px] max-w-[520px] rounded-full bg-[#5b6b8c]/12 blur-[110px]" />
      <div className="pixel-grid absolute inset-0" />
    </div>
  );
}
