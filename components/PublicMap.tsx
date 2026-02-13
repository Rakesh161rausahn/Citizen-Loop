"use client";

import { useEffect, useMemo } from "react";
import {
  CircleMarker,
  MapContainer,
  Popup,
  TileLayer,
  useMap,
} from "react-leaflet";
import type { Issue } from "@/lib/types";

const statusColor = (status: string) => {
  if (status === "Resolved" || status === "Closed") return "#22c55e";
  if (status === "In Progress" || status === "Assigned") return "#f59e0b";
  return "#38bdf8";
};

function MapUpdater({ position }: { position: { lat: number; lng: number } }) {
  const map = useMap();

  useEffect(() => {
    map.setView(position);
  }, [map, position]);

  return null;
}

type PublicIssue = Pick<
  Issue,
  "id" | "category" | "status" | "priority" | "lat" | "lng"
>;

export default function PublicMap({ issues }: { issues: PublicIssue[] }) {
  const center = useMemo(() => {
    if (issues.length) {
      return { lat: issues[0].lat, lng: issues[0].lng };
    }
    return { lat: 40.7128, lng: -74.006 };
  }, [issues]);

  return (
    <div className="h-[420px] w-full">
      <MapContainer
        center={center}
        zoom={12}
        scrollWheelZoom
        className="h-full w-full"
      >
        <MapUpdater position={center} />
        <TileLayer
          attribution="&copy; OpenStreetMap contributors"
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {issues.map((issue) => (
          <CircleMarker
            key={issue.id}
            center={{ lat: issue.lat, lng: issue.lng }}
            radius={9}
            pathOptions={{ color: statusColor(issue.status), fillOpacity: 0.7 }}
          >
            <Popup>
              <div className="text-sm text-slate-900">
                <p className="font-semibold">{issue.category}</p>
                <p>Status: {issue.status}</p>
                <p>Priority: {issue.priority}</p>
              </div>
            </Popup>
          </CircleMarker>
        ))}
      </MapContainer>
    </div>
  );
}
