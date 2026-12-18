"use client";

import { useEffect, useRef, useState } from "react";
import { Notice } from "@/components/ui/Notice";
import { DEFAULT_MAP_CENTER, DEFAULT_MAP_ZOOM, MAPS_API_KEY } from "@/lib/config";
import { loadGoogleMaps } from "@/lib/maps/loadGoogleMaps";
import type { PotholeReport } from "@/types/report";
import { buildPopup, markerColor, markerRadius } from "@/components/map/PotholeMarker";

interface MapHandles {
  map: google.maps.Map;
  info: google.maps.InfoWindow;
  Marker: typeof google.maps.Marker;
}

/** Google Maps view. Needs NEXT_PUBLIC_MAPS_API_KEY. */
export default function GoogleMapView({ reports }: { reports: PotholeReport[] }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [handles, setHandles] = useState<MapHandles | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const fittedRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      await loadGoogleMaps(MAPS_API_KEY);
      const { Map, InfoWindow } = (await google.maps.importLibrary("maps")) as google.maps.MapsLibrary;
      const { Marker } = (await google.maps.importLibrary("marker")) as google.maps.MarkerLibrary;
      const container = containerRef.current;
      if (cancelled || !container) return;
      const map = new Map(container, {
        center: DEFAULT_MAP_CENTER,
        zoom: DEFAULT_MAP_ZOOM,
        streetViewControl: false,
        mapTypeControl: false,
        fullscreenControl: false,
      });
      setHandles({ map, info: new InfoWindow(), Marker });
    })().catch((err: unknown) => {
      console.error("[map] Google Maps failed to load", err);
      if (!cancelled) setError("The map couldn't load. Check your connection, then try again.");
    });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  useEffect(() => {
    if (!handles) return;
    const { map, info, Marker } = handles;
    const markers = reports.map((report) => {
      const marker = new Marker({
        map,
        position: { lat: report.lat, lng: report.lng },
        title: `${report.severity} severity pothole`,
        icon: {
          path: google.maps.SymbolPath.CIRCLE,
          scale: markerRadius(report),
          fillColor: markerColor(report),
          fillOpacity: 0.9,
          strokeColor: "#07041a",
          strokeWeight: 2,
        },
      });
      marker.addListener("click", () => {
        info.setContent(buildPopup(report));
        info.open({ map, anchor: marker });
      });
      return marker;
    });
    if (!fittedRef.current && reports.length > 0) {
      fittedRef.current = true;
      const bounds = new google.maps.LatLngBounds();
      reports.forEach((r) => bounds.extend({ lat: r.lat, lng: r.lng }));
      map.fitBounds(bounds, 32);
      if (reports.length === 1) map.setZoom(16);
    }
    return () => markers.forEach((marker) => marker.setMap(null));
  }, [handles, reports]);

  if (error) {
    return (
      <div className="grid size-full place-items-center p-4">
        <Notice
          onRetry={() => {
            setError(null);
            setAttempt((n) => n + 1);
          }}
        >
          {error}
        </Notice>
      </div>
    );
  }
  return <div ref={containerRef} className="size-full" />;
}
