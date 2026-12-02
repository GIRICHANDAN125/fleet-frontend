import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  MapContainer,
  TileLayer,
  Marker,
  Polyline,
  Popup,
  useMap,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import {
  Play,
  Pause,
  SkipForward,
  Radio,
  Navigation,
  Gauge,
  RefreshCw,
} from "lucide-react";
import { fleetApi } from "../api/fleetApi";
import { getErrorMessage } from "../api/client";
import { createTrackingSocket } from "../socket";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import Badge from "../components/ui/Badge";
import { LoadingState, ErrorState } from "../components/ui/DataState";
import { useToast } from "../components/ui/useToast";
import { formatDateTime } from "../utils/formatters";

const STATUS_PIN_COLORS = {
  "On Trip": "#2563eb",
  Available: "#10b981",
  Maintenance: "#f59e0b",
  Inactive: "#64748b",
};

function createVehicleIcon(vehicle, isSelected) {
  const color = STATUS_PIN_COLORS[vehicle.status] || "#2563eb";
  const ring = isSelected ? "0 0 0 4px rgba(37,99,235,0.35)" : "0 2px 6px rgba(15,23,42,0.35)";
  return new L.DivIcon({
    className: "",
    iconSize: [34, 34],
    iconAnchor: [17, 17],
    html: `<div style="width:34px;height:34px;border-radius:9999px;background:${color};border:2.5px solid #ffffff;box-shadow:${ring};display:flex;align-items:center;justify-content:center;color:#ffffff;font-size:11px;font-weight:700;letter-spacing:-0.02em;">${vehicle.registrationNumber.slice(0, 4)}</div>`,
  });
}

function MapViewportController({ selectedVehicle }) {
  const map = useMap();
  const lastIdRef = useRef(null);
  const id = selectedVehicle?.id;
  const lat = selectedVehicle?.location?.latitude;
  const lng = selectedVehicle?.location?.longitude;

  useEffect(() => {
    if (id && id !== lastIdRef.current && lat != null && lng != null) {
      lastIdRef.current = id;
      map.flyTo([lat, lng], 7, { duration: 0.7 });
    }
  }, [id, lat, lng, map]);
  return null;
}

export default function TrackingPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { notify } = useToast();

  const [snapshot, setSnapshot] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [stepping, setStepping] = useState(false);
  const [toggling, setToggling] = useState(false);

  const selectedIdParam = Number(searchParams.get("vehicleId") || 0);
  const [selectedId, setSelectedId] = useState(selectedIdParam || null);

  const loadSnapshot = useCallback(async () => {
    try {
      setError("");
      const data = await fleetApi.getTracking();
      setSnapshot(data);
      setSelectedId((prev) => {
        if (prev && data.vehicles.some((v) => v.id === prev)) return prev;
        const active = data.vehicles.find((v) => v.activeTrip);
        return active?.id || data.vehicles[0]?.id || null;
      });
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load fleet tracking data"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSnapshot();
    const socket = createTrackingSocket();

    socket.on("tracking:update", (payload) => {
      if (!payload?.locations) return;
      setSnapshot((prev) => {
        if (!prev) return prev;
        const locMap = new Map(payload.locations.map((l) => [l.vehicleId, l]));
        return {
          ...prev,
          simulation: payload.simulation || prev.simulation,
          vehicles: prev.vehicles.map((v) =>
            locMap.has(v.id) ? { ...v, location: locMap.get(v.id) } : v
          ),
        };
      });
    });

    const onReset = () => loadSnapshot();
    window.addEventListener("fleet:demo-reset", onReset);

    return () => {
      socket.disconnect();
      window.removeEventListener("fleet:demo-reset", onReset);
    };
  }, [loadSnapshot]);

  const handleStep = async () => {
    try {
      setStepping(true);
      const res = await fleetApi.stepSimulation();
      setSnapshot((prev) => {
        if (!prev) return prev;
        const locMap = new Map(res.locations.map((l) => [l.vehicleId, l]));
        return {
          ...prev,
          simulation: res.simulation,
          vehicles: prev.vehicles.map((v) =>
            locMap.has(v.id) ? { ...v, location: locMap.get(v.id) } : v
          ),
        };
      });
    } catch (err) {
      notify(getErrorMessage(err, "Failed to advance simulation"), "error");
    } finally {
      setStepping(false);
    }
  };

  const handleToggleSimulation = async () => {
    if (!snapshot) return;
    try {
      setToggling(true);
      const nextRunning = !snapshot.simulation.running;
      const status = await fleetApi.toggleSimulation(nextRunning);
      setSnapshot((prev) => (prev ? { ...prev, simulation: status } : prev));
      notify(
        nextRunning
          ? "Simulated GPS telemetry resumed."
          : "Simulated GPS telemetry paused.",
        "info"
      );
    } catch (err) {
      notify(getErrorMessage(err, "Failed to toggle simulation"), "error");
    } finally {
      setToggling(false);
    }
  };

  const vehicles = useMemo(() => snapshot?.vehicles || [], [snapshot]);
  const selectedVehicle = useMemo(
    () => vehicles.find((v) => v.id === selectedId) || null,
    [vehicles, selectedId]
  );

  if (loading) return <LoadingState label="Initializing fleet map & simulated GPS feed..." />;
  if (error) return <ErrorState message={error} onRetry={loadSnapshot} />;

  const selectVehicle = (id) => {
    setSelectedId(id);
    setSearchParams({ vehicleId: String(id) }, { replace: true });
  };

  return (
    <div className="space-y-4">
      {/* Honest Simulation Control Banner */}
      <Card bodyClassName="p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
              <Radio className="h-4 w-4" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm font-semibold text-slate-900">
                  Simulated GPS Telemetry
                </h2>
                <Badge
                  status="Simulated"
                  label={
                    snapshot?.simulation?.running
                      ? "Auto-Simulation Active"
                      : "Simulation Paused"
                  }
                />
              </div>
              <p className="mt-0.5 text-xs text-slate-500">
                Positions are generated by the backend simulation engine along seeded
                trip routes and persisted to the database (not live hardware GPS).
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Button
              variant="secondary"
              size="sm"
              onClick={handleToggleSimulation}
              loading={toggling}
            >
              {snapshot?.simulation?.running ? (
                <>
                  <Pause className="h-3.5 w-3.5" />
                  Pause Simulation
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" />
                  Start Simulation
                </>
              )}
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handleStep}
              loading={stepping}
            >
              <SkipForward className="h-3.5 w-3.5" />
              Step Forward
            </Button>
            <Button variant="ghost" size="sm" onClick={loadSnapshot}>
              <RefreshCw className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </Card>

      {/* Map + Inspector Grid */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Map */}
        <Card className="lg:col-span-8 overflow-hidden" bodyClassName="p-0">
          <div className="h-[540px] w-full">
            <MapContainer
              center={[18.5, 78.5]}
              zoom={5}
              className="h-full w-full"
            >
              <TileLayer
                attribution="&copy; OpenStreetMap contributors"
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <MapViewportController selectedVehicle={selectedVehicle} />

              {/* Active trip route polylines */}
              {vehicles
                .filter((v) => v.activeTrip?.routePolyline?.length > 1)
                .map((v) => {
                  const poly = v.activeTrip.routePolyline;
                  const pct = v.location?.progressPct || 0;
                  const splitIdx = Math.max(
                    1,
                    Math.min(poly.length - 1, Math.floor((pct / 100) * poly.length))
                  );
                  const isSel = v.id === selectedId;
                  return (
                    <div key={`route-${v.id}`}>
                      <Polyline
                        positions={poly.slice(0, splitIdx + 1)}
                        pathOptions={{
                          color: "#2563eb",
                          weight: isSel ? 5 : 3,
                          opacity: isSel ? 0.95 : 0.45,
                        }}
                      />
                      <Polyline
                        positions={poly.slice(splitIdx)}
                        pathOptions={{
                          color: "#94a3b8",
                          weight: isSel ? 4 : 2.5,
                          dashArray: "6 6",
                          opacity: isSel ? 0.85 : 0.4,
                        }}
                      />
                    </div>
                  );
                })}

              {/* Vehicle markers */}
              {vehicles
                .filter((v) => v.location)
                .map((v) => (
                  <Marker
                    key={v.id}
                    position={[v.location.latitude, v.location.longitude]}
                    icon={createVehicleIcon(v, v.id === selectedId)}
                    eventHandlers={{
                      click: () => selectVehicle(v.id),
                    }}
                  >
                    <Popup>
                      <div className="min-w-[180px] text-xs space-y-1">
                        <div className="font-bold text-slate-900">
                          {v.registrationNumber} — {v.name}
                        </div>
                        <div className="text-slate-600">Status: {v.status}</div>
                        <div className="text-slate-600">
                          Speed: {v.location.speedKmh} km/h (Simulated)
                        </div>
                        {v.activeTrip && (
                          <div className="pt-1 font-medium text-blue-600">
                            {v.activeTrip.source} → {v.activeTrip.destination} (
                            {Math.round(v.location.progressPct)}%)
                          </div>
                        )}
                      </div>
                    </Popup>
                  </Marker>
                ))}
            </MapContainer>
          </div>
        </Card>

        {/* Side Inspector & Fleet Selector */}
        <div className="space-y-4 lg:col-span-4">
          {selectedVehicle && (
            <Card
              title={`${selectedVehicle.registrationNumber} — ${selectedVehicle.name}`}
              subtitle={`${selectedVehicle.manufacturer} ${selectedVehicle.model} · ${selectedVehicle.vehicleType}`}
              action={<Badge status={selectedVehicle.status} />}
            >
              <div className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-2.5 rounded-xl bg-slate-50 p-3">
                  <div>
                    <span className="text-slate-400">Speed (Sim.)</span>
                    <p className="mt-0.5 flex items-center gap-1 font-semibold text-slate-900 tabular-nums">
                      <Gauge className="h-3.5 w-3.5 text-blue-600" />
                      {selectedVehicle.location?.speedKmh ?? 0} km/h
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-400">Coordinates</span>
                    <p className="mt-0.5 font-mono text-[11px] font-medium text-slate-800">
                      {selectedVehicle.location
                        ? `${selectedVehicle.location.latitude.toFixed(3)}, ${selectedVehicle.location.longitude.toFixed(3)}`
                        : "—"}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-400">Assigned Driver</span>
                    <p className="mt-0.5 font-medium text-slate-900">
                      {selectedVehicle.assignedDriver?.name || "Unassigned"}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-400">Last Ping</span>
                    <p className="mt-0.5 text-slate-700">
                      {selectedVehicle.location
                        ? formatDateTime(selectedVehicle.location.recordedAt)
                        : "—"}
                    </p>
                  </div>
                </div>

                {selectedVehicle.activeTrip ? (
                  <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 font-semibold text-blue-900">
                        <Navigation className="h-3.5 w-3.5" />
                        {selectedVehicle.activeTrip.tripCode}
                      </span>
                      <span className="font-semibold text-blue-700 tabular-nums">
                        {Math.round(selectedVehicle.location?.progressPct || 0)}%
                      </span>
                    </div>
                    <p className="text-slate-700">
                      {selectedVehicle.activeTrip.source} →{" "}
                      {selectedVehicle.activeTrip.destination}
                    </p>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-blue-100">
                      <div
                        className="h-full rounded-full bg-blue-600 transition-all duration-300"
                        style={{
                          width: `${Math.min(
                            100,
                            selectedVehicle.location?.progressPct || 0
                          )}%`,
                        }}
                      />
                    </div>
                  </div>
                ) : (
                  <p className="text-slate-500">
                    Vehicle is currently stationary at its last recorded depot
                    coordinates.
                  </p>
                )}
              </div>
            </Card>
          )}

          <Card
            title="Fleet Vehicles"
            subtitle="Click a vehicle to focus on map"
            bodyClassName="p-2"
          >
            <div className="max-h-[280px] space-y-1 overflow-y-auto">
              {vehicles.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => selectVehicle(v.id)}
                  className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs transition-colors ${
                    v.id === selectedId
                      ? "bg-blue-50 text-blue-900 ring-1 ring-blue-200"
                      : "hover:bg-slate-50"
                  }`}
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-900 truncate">
                      {v.registrationNumber} · {v.name}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">
                      {v.activeTrip
                        ? `${v.activeTrip.source} → ${v.activeTrip.destination}`
                        : "Depot / Stationary"}
                    </div>
                  </div>
                  <Badge status={v.status} />
                </button>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
