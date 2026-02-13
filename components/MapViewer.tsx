"use client";

import { MapContainer, Marker, TileLayer } from "react-leaflet";
import L from "leaflet";

const markerIcon =
  "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png";
const markerIcon2x =
  "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png";
const markerShadow =
  "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png";

const defaultIcon = L.icon({
  iconUrl: markerIcon,
  iconRetinaUrl: markerIcon2x,
  shadowUrl: markerShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

export default function MapViewer({
  position,
  height = 300,
}: {
  position: { lat: number; lng: number };
  height?: number;
}) {
  return (
    <div style={{ height }} className="w-full">
      <MapContainer
        center={position}
        zoom={15}
        scrollWheelZoom
        className="h-full w-full"
      >
        <TileLayer
          attribution="&copy; OpenStreetMap contributors"
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <Marker position={position} icon={defaultIcon} />
      </MapContainer>
    </div>
  );
}