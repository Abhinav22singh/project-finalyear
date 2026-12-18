"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { PixelIcon, type PixelIconName } from "@/components/ui/PixelIcon";

const ITEMS: { href: string; label: string; icon: PixelIconName }[] = [
  { href: "/", label: "Home", icon: "home" },
  { href: "/detect", label: "Detect", icon: "detect" },
  { href: "/map", label: "Map", icon: "map" },
  { href: "/report", label: "Report", icon: "plus" },
  { href: "/history", label: "History", icon: "list" },
];

/** Floating glass tab bar with pixel icons. */
export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 px-3 pb-[max(env(safe-area-inset-bottom),0.75rem)]"
    >
      <ul className="glass glass-bar mx-auto grid max-w-md grid-cols-5 gap-1 rounded-2xl p-1.5">
        {ITEMS.map((item) => {
          const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-14 flex-col items-center justify-center gap-1.5 rounded-xl text-xs font-medium leading-none focus-visible:outline-2 focus-visible:outline-accent-soft ${
                  active ? "bg-white/8 text-accent-soft" : "text-white/60 hover:bg-white/5 hover:text-white"
                }`}
              >
                <PixelIcon name={item.icon} size={20} />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
