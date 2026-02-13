"use client";

import { useEffect, useMemo } from "react";
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from "react-leaflet";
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

function MapUpdater({ position }: { position: { lat: number; lng: number } }) {
  const map = useMap();

  useEffect(() => {
    map.setView(position);
  }, [map, position]);

  return null;
}

function LocationMarker({
  position,
  onChange,
}: {
  position: { lat: number; lng: number };
  onChange: (lat: number, lng: number) => void;
}) {
  useMapEvents({
    click(event) {
      onChange(event.latlng.lat, event.latlng.lng);
    },
  });

  return (
    <Marker
      position={position}
      draggable
      icon={defaultIcon}
      eventHandlers={{
        dragend(event) {
          const marker = event.target as L.Marker;
          const next = marker.getLatLng();
          onChange(next.lat, next.lng);
        },
      }}
    />
  );
}

export default function MapPicker({
  value,
  onChange,
  height = 360,
}: {
  value: { lat: number; lng: number };
  onChange: (lat: number, lng: number) => void;
  height?: number;
}) {
  const center = useMemo(() => value, [value]);

  useEffect(() => {
    L.Icon.Default.mergeOptions({
      iconUrl: markerIcon,
      iconRetinaUrl: markerIcon2x,
      shadowUrl: markerShadow,
    });
  }, []);

  return (
    <div className="h-full w-full" style={{ height }}>
      <MapContainer
        center={center}
        zoom={15}
        scrollWheelZoom
        className="h-full w-full"
      >
        <MapUpdater position={center} />
        <TileLayer
          attribution="&copy; OpenStreetMap contributors"
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <LocationMarker position={center} onChange={onChange} />
      </MapContainer>
    </div>
  );
}