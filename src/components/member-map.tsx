"use client";
import { useEffect, useRef, useState } from "react";
import type { Member } from "@/lib/types";
import { fullName } from "@/lib/utils";
import { MapPin } from "lucide-react";
import "maplibre-gl/dist/maplibre-gl.css";
export function MemberMap({
  members,
  onSelect,
}: {
  members: Member[];
  onSelect: (id: string) => void;
}) {
  const container = useRef<HTMLDivElement>(null),
    [error, setError] = useState(false);
  const select = useRef(onSelect);
  select.current = onSelect;
  useEffect(() => {
    let disposed = false;
    let cleanup = () => {};
    void import("maplibre-gl")
      .then(({ default: maplibre }) => {
        if (disposed || !container.current) return;
        const map = new maplibre.Map({
          container: container.current,
          style: "https://tiles.openfreemap.org/styles/liberty",
          center: [6, 50],
          zoom: 3.3,
          attributionControl: { compact: true },
        });
        map.addControl(new maplibre.NavigationControl(), "bottom-right");
        map.on("error", () => setError(true));
        map.on("load", () => setError(false));
        const bounds = new maplibre.LngLatBounds();
        members.forEach((m) => {
          if (m.longitude == null || m.latitude == null) return;
          bounds.extend([m.longitude, m.latitude]);
          const button = document.createElement("button");
          button.className = "member-marker";
          button.textContent = `${m.first_name[0] || ""}${m.last_name[0] || ""}`;
          button.setAttribute(
            "aria-label",
            `View ${fullName(m)} in ${m.city || "their city"}`,
          );
          button.addEventListener("click", () => select.current(m.id));
          new maplibre.Marker({ element: button })
            .setLngLat([m.longitude, m.latitude])
            .addTo(map);
        });
        if (!bounds.isEmpty())
          map.fitBounds(bounds, { padding: 60, maxZoom: 6, duration: 0 });
        const resize = new ResizeObserver(() => map.resize());
        resize.observe(container.current);
        cleanup = () => {
          resize.disconnect();
          map.remove();
        };
      })
      .catch(() => setError(true));
    return () => {
      disposed = true;
      cleanup();
    };
  }, [members]);
  return (
    <div className="map-wrapper">
      <div
        ref={container}
        className="member-map"
        aria-label="Map of members who chose to share their city"
      />
      {error && (
        <div className="map-error">
          <MapPin size={18} />
          Map tiles could not load. You can still browse all shared locations in
          the member list.
        </div>
      )}
      <span className="map-caption">Shared cities · never live locations</span>
    </div>
  );
}
