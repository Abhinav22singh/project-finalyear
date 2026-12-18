"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect, useRef } from "react";
import { DEFAULT_MAP_CENTER, DEFAULT_MAP_ZOOM } from "@/lib/config";
import type { PotholeReport } from "@/types/report";
import { buildPopup, markerColor, markerRadius } from "@/components/map/PotholeMarker";

/** OpenStreetMap via Leaflet. Loaded only in the browser (Leaflet reads `window` on import). */
export default function LeafletMapView({ reports }: { reports: PotholeReport[] }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);
  const fittedRef = useRef(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const map = L.map(container, { zoomAnimation: false, fadeAnimation: false, markerZoomAnimation: false }).setView([DEFAULT_MAP_CENTER.lat, DEFAULT_MAP_CENTER.lng], DEFAULT_MAP_ZOOM);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map);
    mapRef.current = map;
    layerRef.current = L.layerGroup().addTo(map);
    return () => {
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
      fittedRef.current = false;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const layer = layerRef.current;
    if (!map || !layer) return;
    layer.clearLayers();
    for (const report of reports) {
      const color = markerColor(report);
      L.circleMarker([report.lat, report.lng], {
        radius: markerRadius(report),
        color: "#07041a",
        weight: 2,
        fillColor: color,
        fillOpacity: 0.9,
      })
        .bindPopup(() => buildPopup(report))
        .addTo(layer);
    }
    if (!fittedRef.current && reports.length > 0) {
      fittedRef.current = true;
      map.fitBounds(L.latLngBounds(reports.map((r) => [r.lat, r.lng])), { padding: [32, 32], maxZoom: 16, animate: false });
    }
  }, [reports]);

  return <div ref={containerRef} className="size-full" />;
}
