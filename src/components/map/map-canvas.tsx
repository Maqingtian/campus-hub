"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { normalizeDisplayText } from "@/lib/text";
import type {
  CircleMarker,
  DivIcon,
  LayerGroup,
  LeafletMouseEvent,
  Map as LeafletMap,
  Marker,
} from "leaflet";

type MapPoint = {
  id: string;
  title: string;
  categoryName: string;
  latitude: number;
  longitude: number;
};

type PickedCoordinate = {
  latitude: number;
  longitude: number;
};

type MapCanvasProps = {
  points: MapPoint[];
  selectedPointId: string;
  pickerEnabled: boolean;
  pickedCoordinate: PickedCoordinate | null;
  onSelectPoint: (id: string) => void;
  onPickCoordinate: (coordinate: PickedCoordinate) => void;
};

function parsePublicNumber(rawValue: string | undefined, fallback: number) {
  const value = Number(rawValue);
  return Number.isFinite(value) ? value : fallback;
}

const SCHOOL_CENTER = {
  latitude: parsePublicNumber(process.env.NEXT_PUBLIC_SCHOOL_LAT, 31.140086),
  longitude: parsePublicNumber(process.env.NEXT_PUBLIC_SCHOOL_LNG, 118.627201),
  name: normalizeDisplayText(process.env.NEXT_PUBLIC_SCHOOL_NAME, "安徽信息工程学院（新芜校区）"),
};

const MAX_AUTO_LOCATE_DISTANCE_KM = 80;
const AUTO_FIT_DISTANCE_KM = 25;

function createPopupNode(point: MapPoint) {
  const container = document.createElement("div");

  const title = document.createElement("strong");
  title.textContent = point.title;

  const meta = document.createElement("p");
  meta.style.margin = "6px 0 0";
  meta.textContent = `分类：${point.categoryName}`;

  container.appendChild(title);
  container.appendChild(meta);

  return container;
}

function toRadians(value: number) {
  return (value * Math.PI) / 180;
}

// 计算两点地理距离（公里），用于定位纠偏。
function distanceKm(
  from: { latitude: number; longitude: number },
  to: { latitude: number; longitude: number },
) {
  const earthRadiusKm = 6371;
  const dLat = toRadians(to.latitude - from.latitude);
  const dLng = toRadians(to.longitude - from.longitude);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(from.latitude)) *
      Math.cos(toRadians(to.latitude)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return earthRadiusKm * c;
}

function isValidCoordinate(latitude: number, longitude: number) {
  return (
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    longitude >= -180 &&
    longitude <= 180
  );
}

export function MapCanvas({
  points,
  selectedPointId,
  pickerEnabled,
  pickedCoordinate,
  onSelectPoint,
  onPickCoordinate,
}: MapCanvasProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const markerLayerRef = useRef<LayerGroup | null>(null);
  const markerRefMap = useRef<Map<string, Marker>>(new Map());
  const currentLocationRef = useRef<{ latitude: number; longitude: number } | null>(null);
  const currentLocationMarkerRef = useRef<CircleMarker | null>(null);
  const schoolMarkerRef = useRef<CircleMarker | null>(null);
  const pickedMarkerRef = useRef<CircleMarker | null>(null);
  const pointSignature = useMemo(() => points.map((item) => item.id).join(","), [points]);
  const lastSignatureRef = useRef("");

  const [locationHint, setLocationHint] = useState(
    `默认以${SCHOOL_CENTER.name}为中心，正在尝试获取你的当前位置。`,
  );
  const [canFocusCurrent, setCanFocusCurrent] = useState(false);

  const focusSchool = () => {
    const map = mapRef.current;
    if (!map) {
      return;
    }

    map.flyTo([SCHOOL_CENTER.latitude, SCHOOL_CENTER.longitude], 16, {
      animate: true,
      duration: 0.6,
    });

    if (schoolMarkerRef.current) {
      schoolMarkerRef.current.openPopup();
    }
  };

  const focusCurrent = () => {
    const map = mapRef.current;
    const current = currentLocationRef.current;

    if (!map || !current) {
      setLocationHint("尚未获取到你的当前位置，请允许定位权限后重试。");
      return;
    }

    map.flyTo([current.latitude, current.longitude], 16, {
      animate: true,
      duration: 0.6,
    });

    if (currentLocationMarkerRef.current) {
      currentLocationMarkerRef.current.openPopup();
    }
  };

  useEffect(() => {
    let disposed = false;
    const markerMap = markerRefMap.current;

    const initializeMap = async () => {
      if (!mapContainerRef.current || mapRef.current) {
        return;
      }

      const leaflet = await import("leaflet");

      if (disposed || !mapContainerRef.current) {
        return;
      }

      const map = leaflet.map(mapContainerRef.current, {
        zoomControl: true,
        minZoom: 3,
        maxZoom: 19,
      });

      map.setView([SCHOOL_CENTER.latitude, SCHOOL_CENTER.longitude], 16);

      leaflet
        .tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        })
        .addTo(map);

      const markerLayer = leaflet.layerGroup().addTo(map);

      schoolMarkerRef.current = leaflet
        .circleMarker([SCHOOL_CENTER.latitude, SCHOOL_CENTER.longitude], {
          radius: 8,
          color: "#7c2d12",
          weight: 2,
          fillColor: "#f97316",
          fillOpacity: 0.85,
        })
        .addTo(map)
        .bindPopup(SCHOOL_CENTER.name);

      mapRef.current = map;
      markerLayerRef.current = markerLayer;

      if (!("geolocation" in navigator)) {
        setLocationHint("浏览器不支持定位，已固定显示学校位置。");
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          if (disposed || !mapRef.current) {
            return;
          }

          const latitude = Number(position.coords.latitude.toFixed(6));
          const longitude = Number(position.coords.longitude.toFixed(6));

          if (!isValidCoordinate(latitude, longitude)) {
            setLocationHint("定位结果异常，已继续使用学校位置。");
            return;
          }

          currentLocationRef.current = { latitude, longitude };
          setCanFocusCurrent(true);

          if (currentLocationMarkerRef.current) {
            currentLocationMarkerRef.current.remove();
            currentLocationMarkerRef.current = null;
          }

          currentLocationMarkerRef.current = leaflet
            .circleMarker([latitude, longitude], {
              radius: 8,
              color: "#1d4ed8",
              weight: 2,
              fillColor: "#60a5fa",
              fillOpacity: 0.85,
            })
            .addTo(mapRef.current)
            .bindPopup("你当前所在位置");

          const distanceToSchool = distanceKm(
            { latitude: SCHOOL_CENTER.latitude, longitude: SCHOOL_CENTER.longitude },
            { latitude, longitude },
          );

          // 只在定位点与学校足够接近时自动跳转，避免误定位到异地。
          if (distanceToSchool <= MAX_AUTO_LOCATE_DISTANCE_KM) {
            mapRef.current.setView([latitude, longitude], 16, { animate: true });
            setLocationHint("已自动定位到你当前所在位置。可点击“回到学校”。");
          } else {
            setLocationHint(
              `已获取定位，但与学校相距约 ${distanceToSchool.toFixed(1)} km，保持学校视角。`,
            );
          }
        },
        () => {
          setLocationHint("定位权限被拒绝或获取失败，已固定显示学校位置。");
        },
        {
          enableHighAccuracy: true,
          timeout: 8000,
          maximumAge: 120000,
        },
      );
    };

    initializeMap().catch(() => undefined);

    return () => {
      disposed = true;
      markerMap.clear();
      currentLocationRef.current = null;

      if (schoolMarkerRef.current) {
        schoolMarkerRef.current.remove();
        schoolMarkerRef.current = null;
      }

      if (currentLocationMarkerRef.current) {
        currentLocationMarkerRef.current.remove();
        currentLocationMarkerRef.current = null;
      }

      if (pickedMarkerRef.current) {
        pickedMarkerRef.current.remove();
        pickedMarkerRef.current = null;
      }

      markerLayerRef.current = null;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    let disposed = false;

    const renderMarkers = async () => {
      const map = mapRef.current;
      const markerLayer = markerLayerRef.current;

      if (!map || !markerLayer) {
        return;
      }

      const leaflet = await import("leaflet");

      if (disposed) {
        return;
      }

      markerLayer.clearLayers();
      markerRefMap.current.clear();

      points.forEach((point) => {
        const active = point.id === selectedPointId;

        // 使用 div 图标避免默认图片资源路径问题。
        const icon: DivIcon = leaflet.divIcon({
          className: "map-pin-wrapper",
          html: `<span class="map-pin ${active ? "map-pin-active" : ""}"></span>`,
          iconSize: [16, 16],
          iconAnchor: [8, 8],
          popupAnchor: [0, -8],
        });

        const marker = leaflet
          .marker([point.latitude, point.longitude], { icon })
          .addTo(markerLayer)
          .bindPopup(createPopupNode(point));

        marker.on("click", () => {
          onSelectPoint(point.id);
        });

        markerRefMap.current.set(point.id, marker);
      });

      const canAutoFit =
        points.length > 1 &&
        points.every(
          (point) =>
            distanceKm(
              { latitude: SCHOOL_CENTER.latitude, longitude: SCHOOL_CENTER.longitude },
              { latitude: point.latitude, longitude: point.longitude },
            ) <= AUTO_FIT_DISTANCE_KM,
        );

      if (canAutoFit && lastSignatureRef.current !== pointSignature) {
        const bounds = leaflet.latLngBounds(
          points.map((point) => [point.latitude, point.longitude] as [number, number]),
        );
        map.fitBounds(bounds.pad(0.2), { animate: true });
      }

      lastSignatureRef.current = pointSignature;
    };

    renderMarkers().catch(() => undefined);

    return () => {
      disposed = true;
    };
  }, [onSelectPoint, pointSignature, points, selectedPointId]);

  useEffect(() => {
    const marker = markerRefMap.current.get(selectedPointId);
    const map = mapRef.current;

    if (marker && map) {
      const latLng = marker.getLatLng();
      map.flyTo([latLng.lat, latLng.lng], Math.max(map.getZoom(), 15), {
        animate: true,
        duration: 0.5,
      });
      marker.openPopup();
    }
  }, [selectedPointId]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !pickedCoordinate) {
      return;
    }

    const renderPicked = async () => {
      const leaflet = await import("leaflet");

      if (pickedMarkerRef.current) {
        pickedMarkerRef.current.remove();
        pickedMarkerRef.current = null;
      }

      pickedMarkerRef.current = leaflet
        .circleMarker([pickedCoordinate.latitude, pickedCoordinate.longitude], {
          radius: 7,
          color: "#7e22ce",
          weight: 2,
          fillColor: "#c084fc",
          fillOpacity: 0.85,
        })
        .addTo(map)
        .bindPopup(`已选坐标：${pickedCoordinate.latitude.toFixed(6)}, ${pickedCoordinate.longitude.toFixed(6)}`);
    };

    renderPicked().catch(() => undefined);
  }, [pickedCoordinate]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !pickerEnabled) {
      return;
    }

    const onMapClick = (event: LeafletMouseEvent) => {
      onPickCoordinate({
        latitude: Number(event.latlng.lat.toFixed(6)),
        longitude: Number(event.latlng.lng.toFixed(6)),
      });
    };

    map.on("click", onMapClick);

    return () => {
      map.off("click", onMapClick);
    };
  }, [onPickCoordinate, pickerEnabled]);

  return (
    <div className="map-canvas-shell">
      <div className="map-control-panel">
        <button type="button" className="secondary" onClick={focusSchool}>
          回到学校
        </button>
        <button type="button" className="secondary" onClick={focusCurrent} disabled={!canFocusCurrent}>
          回到我的位置
        </button>
        {pickerEnabled && <span className="meta">点选模式已开启：点击地图任意位置即可设置坐标。</span>}
        <p className="meta">{locationHint}</p>
      </div>
      <div ref={mapContainerRef} className="map-canvas" />
    </div>
  );
}

