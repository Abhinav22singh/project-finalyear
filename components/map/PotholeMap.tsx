"use client";

import dynamic from "next/dynamic";
import { Spinner } from "@/components/ui/Spinner";
import { MAP_PROVIDER, MAPS_API_KEY } from "@/lib/config";
import type { PotholeReport } from "@/types/report";

const loading = () => <Spinner label="Loading map…" />;
const GoogleMapView = dynamic(() => import("@/components/map/GoogleMapView"), { ssr: false, loading });
const LeafletMapView = dynamic(() => import("@/components/map/LeafletMapView"), { ssr: false, loading });

/** Google Maps unless NEXT_PUBLIC_MAP_PROVIDER=leaflet, or no Google key is set. */
export const usesGoogleMaps = MAP_PROVIDER === "google" && MAPS_API_KEY !== "";

export function PotholeMap({ reports }: { reports: PotholeReport[] }) {
  return usesGoogleMaps ? <GoogleMapView reports={reports} /> : <LeafletMapView reports={reports} />;
}
