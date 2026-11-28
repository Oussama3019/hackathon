import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect } from "react";
import { MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents } from "react-leaflet";
import { Link } from "react-router-dom";
import { t } from "../lib/i18n";
import type { School } from "../types";

export const RENNES: [number, number] = [48.1, -1.68];
const PIN_COLORS: Record<string, string> = {
  university: "var(--color-sky)",
  engineering_school: "var(--color-sun)",
  business_school: "var(--color-mint)",
  grande_ecole: "var(--color-pink)",
};

function pin(emoji: string, color: string, active = false) {
  return L.divIcon({
    className: "",
    html: `<div class="pin ${active ? "active" : ""}" style="background:${color}"><span>${emoji}</span></div>`,
    iconSize: [38, 38],
    iconAnchor: [4, 38],
    popupAnchor: [16, -36],
  });
}

const TILE_URL = "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";
const ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

function FlyTo({ center, zoom }: { center: [number, number] | null; zoom: number }) {
  const map = useMap();
  useEffect(() => {
    if (center) map.flyTo(center, zoom, { duration: 0.8 });
  }, [center, zoom, map]);
  return null;
}

export default function SchoolMap({
  schools,
  selectedId,
  onSelect,
  focus,
  height = 480,
}: {
  schools: School[];
  selectedId?: number | null;
  onSelect?: (id: number) => void;
  focus: { center: [number, number]; zoom: number } | null;
  height?: number;
}) {
  return (
    <div className="card overflow-hidden p-0" style={{ height }}>
      <MapContainer center={RENNES} zoom={12} scrollWheelZoom style={{ height: "100%", width: "100%" }}>
        <TileLayer url={TILE_URL} attribution={ATTRIBUTION} />
        <FlyTo center={focus?.center ?? null} zoom={focus?.zoom ?? 12} />
        {schools.map((s) => (
          <Marker
            key={s.id}
            position={[s.lat, s.lng]}
            icon={pin(s.emoji, PIN_COLORS[s.school_type] ?? "var(--color-lilac)", s.id === selectedId)}
            eventHandlers={{ click: () => onSelect?.(s.id) }}
          >
            <Popup>
              <div className="min-w-44">
                <div className="font-display text-base font-extrabold">{s.short_name}</div>
                <div className="text-xs text-ink-soft">{s.city}, {s.country}</div>
                <Link to={`/schools/${s.id}`} className="mt-2 inline-block font-bold text-ink underline">
                  {t("Open school page →")}
                </Link>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}

/** A small map to pick a location by clicking (used in the contribution form). */
export function LocationPicker({ value, onChange }: { value: [number, number] | null; onChange: (v: [number, number]) => void }) {
  function Clicks() {
    useMapEvents({ click: (e) => onChange([+e.latlng.lat.toFixed(5), +e.latlng.lng.toFixed(5)]) });
    return null;
  }
  return (
    <div className="overflow-hidden rounded-2xl border-2 border-ink" style={{ height: 260 }}>
      <MapContainer center={value ?? RENNES} zoom={12} style={{ height: "100%", width: "100%" }}>
        <TileLayer url={TILE_URL} attribution={ATTRIBUTION} />
        <Clicks />
        {value && <Marker position={value} icon={pin("📍", "var(--color-tomato)")} />}
      </MapContainer>
    </div>
  );
}
