import Link from "next/link";
import { InstallPrompt } from "@/components/pwa/InstallPrompt";
import { StorePromo } from "@/components/pwa/StorePromo";
import { ButtonLink } from "@/components/ui/Button";
import { Card, Heading } from "@/components/ui/Card";
import { PixelIcon, type PixelIconName } from "@/components/ui/PixelIcon";

const ACTIONS: { href: string; icon: PixelIconName; title: string; body: string }[] = [
  { href: "/detect", icon: "detect", title: "Live detection", body: "Scan the road with your camera" },
  { href: "/map", icon: "map", title: "Pothole map", body: "Every reported pothole" },
  { href: "/report", icon: "plus", title: "Manual report", body: "Add one with a photo" },
  { href: "/history", icon: "list", title: "Your reports", body: "Track what you've found" },
];

const STEPS: { title: string; body: string }[] = [
  { title: "Mount your phone", body: "Point the rear camera at the road ahead." },
  { title: "Start detection", body: "The model runs on your device. No video leaves your phone." },
  { title: "Reports are filed automatically", body: "Each pothole is saved with its location, severity and a photo." },
];

const FACTS: { value: string; label: string }[] = [
  { value: "On-device", label: "AI inference" },
  { value: "≤ 30 m", label: "GPS accuracy" },
  { value: "Works offline", label: "Sync" },
];

export default function Home() {
  return (
    <div className="flex flex-col gap-6">
      <InstallPrompt />

      <Card className="flex flex-col gap-5 p-6">
        <Heading as="h1" eyebrow="Road condition reporting">
          Detect and map potholes as you drive.
        </Heading>
        <p className="max-w-prose text-white/65">
          Your phone camera identifies potholes in real time, tags each one with GPS and files a report to a
          shared map. It keeps working without a connection.
        </p>
        <div className="flex flex-wrap gap-2.5">
          <ButtonLink href="/detect" className="px-5">
            <PixelIcon name="detect" size={16} />
            Start detection
          </ButtonLink>
          <ButtonLink href="/map" variant="secondary">
            <PixelIcon name="map" size={16} />
            Open map
          </ButtonLink>
          <StorePromo />
        </div>
        <dl className="grid grid-cols-3 divide-x divide-white/8 border-t border-white/8 pt-4">
          {FACTS.map((fact) => (
            <div key={fact.label} className="px-3 first:pl-0">
              <dt className="eyebrow">{fact.label}</dt>
              <dd className="mt-1 font-mono text-sm text-white">{fact.value}</dd>
            </div>
          ))}
        </dl>
      </Card>

      <nav aria-label="Quick actions" className="grid grid-cols-2 gap-3">
        {ACTIONS.map((action) => (
          <Link
            key={action.href}
            href={action.href}
            className="glass flex min-h-28 flex-col justify-between gap-3 rounded-2xl p-4 hover:bg-white/8 focus-visible:outline-2 focus-visible:outline-accent-soft"
          >
            <span className="grid size-9 place-items-center rounded-lg border border-white/10 bg-white/5 text-accent-soft">
              <PixelIcon name={action.icon} size={16} />
            </span>
            <span>
              <span className="block font-semibold leading-tight text-white">{action.title}</span>
              <span className="mt-0.5 block text-sm leading-snug text-white/55">{action.body}</span>
            </span>
          </Link>
        ))}
      </nav>

      <section aria-labelledby="how" className="flex flex-col gap-3">
        <Heading id="how" eyebrow="How it works">
          Three steps
        </Heading>
        <Card className="p-0">
          <ol className="divide-y divide-white/8">
            {STEPS.map((step, index) => (
              <li key={step.title} className="flex gap-4 p-4">
                <span className="font-mono text-sm text-accent-soft">0{index + 1}</span>
                <span>
                  <span className="block font-medium text-white">{step.title}</span>
                  <span className="block text-sm leading-snug text-white/55">{step.body}</span>
                </span>
              </li>
            ))}
          </ol>
        </Card>
      </section>
    </div>
  );
}
