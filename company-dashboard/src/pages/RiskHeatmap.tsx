import "leaflet/dist/leaflet.css";
import { useEffect, useMemo, useState } from "react";
import {
  CircleMarker,
  MapContainer,
  Popup,
  TileLayer,
  useMap,
} from "react-leaflet";
import "./RiskHeatmap.css";

import {
  ClipboardList,
  Layers,
  MapPin,
  RefreshCw,
  ShieldAlert,
} from "lucide-react";

interface SafetyLocation {
  id: number;
  name: string;
  lat: number;
  lng: number;
  threat: string;
  risk: "Low" | "Medium" | "High";
  score: number;
  incidents: number;
  source: "predicted" | "reported";
}

const locations: SafetyLocation[] = [
  {
    id: 1,
    name: "Pettah Market, Colombo",
    lat: 6.935,
    lng: 79.85,
    threat: "Pickpocketing",
    risk: "High",
    score: 78,
    incidents: 12,
    source: "predicted",
  },
  {
    id: 2,
    name: "Galle Face Green",
    lat: 6.923,
    lng: 79.845,
    threat: "Harassment",
    risk: "Medium",
    score: 48,
    incidents: 5,
    source: "predicted",
  },
  {
    id: 3,
    name: "Kandy City",
    lat: 7.2906,
    lng: 80.6337,
    threat: "Pickpocketing",
    risk: "High",
    score: 72,
    incidents: 9,
    source: "predicted",
  },
  {
    id: 4,
    name: "Galle Fort",
    lat: 6.026,
    lng: 80.217,
    threat: "Scams",
    risk: "Medium",
    score: 43,
    incidents: 7,
    source: "predicted",
  },
  {
    id: 5,
    name: "Negombo Beach",
    lat: 7.209,
    lng: 79.838,
    threat: "Scams",
    risk: "Low",
    score: 24,
    incidents: 3,
    source: "predicted",
  },
  {
    id: 6,
    name: "Ella",
    lat: 6.8667,
    lng: 81.0466,
    threat: "Bag Snatching",
    risk: "Medium",
    score: 45,
    incidents: 2,
    source: "predicted",
  },
  {
    id: 7,
    name: "Sigiriya",
    lat: 7.957,
    lng: 80.76,
    threat: "Scams",
    risk: "Medium",
    score: 39,
    incidents: 4,
    source: "predicted",
  },
  {
    id: 8,
    name: "Mirissa Beach",
    lat: 5.948,
    lng: 80.471,
    threat: "Theft",
    risk: "Low",
    score: 22,
    incidents: 2,
    source: "predicted",
  },
  {
    id: 9,
    name: "Pettah Market, Colombo",
    lat: 6.936,
    lng: 79.852,
    threat: "Pickpocketing",
    risk: "High",
    score: 90,
    incidents: 12,
    source: "reported",
  },
  {
    id: 10,
    name: "Kandy Bus Stand",
    lat: 7.29,
    lng: 80.635,
    threat: "Pickpocketing",
    risk: "High",
    score: 85,
    incidents: 9,
    source: "reported",
  },
  {
    id: 11,
    name: "Galle Fort",
    lat: 6.027,
    lng: 80.219,
    threat: "Scams",
    risk: "Medium",
    score: 55,
    incidents: 7,
    source: "reported",
  },
  {
    id: 12,
    name: "Galle Face Green",
    lat: 6.922,
    lng: 79.846,
    threat: "Harassment",
    risk: "Medium",
    score: 52,
    incidents: 5,
    source: "reported",
  },
];

const threatOptions = [
  "All threats",
  "Pickpocketing",
  "Scams",
  "Theft",
  "Harassment",
  "Bag Snatching",
];

function getRiskColor(risk: string) {
  if (risk === "High") return "#dc4545";
  if (risk === "Medium") return "#e9aa28";
  return "#239b72";
}

function HeatLayer({ points }: { points: [number, number, number][] }) {
  const map = useMap();

  useEffect(() => {
    const canvas = document.createElement("canvas");
    canvas.className = "safety-heat-canvas";
    canvas.style.position = "absolute";
    canvas.style.left = "0";
    canvas.style.top = "0";
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.pointerEvents = "none";
    canvas.style.zIndex = "350";

    const mapContainer = map.getContainer();
    mapContainer.appendChild(canvas);

    const context = canvas.getContext("2d");

    const drawHeat = () => {
      if (!context) return;

      const width = mapContainer.clientWidth;
      const height = mapContainer.clientHeight;
      const pixelRatio = window.devicePixelRatio || 1;

      canvas.width = Math.max(1, Math.round(width * pixelRatio));
      canvas.height = Math.max(1, Math.round(height * pixelRatio));
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      context.clearRect(0, 0, width, height);

      points.forEach(([lat, lng, intensity]) => {
        const point = map.latLngToContainerPoint([lat, lng]);
        const strength = Math.min(1, Math.max(0.15, intensity));
        const radius = 34 + strength * 28;
        const gradient = context.createRadialGradient(
          point.x,
          point.y,
          2,
          point.x,
          point.y,
          radius,
        );

        gradient.addColorStop(0, `rgba(220, 48, 48, ${0.48 * strength})`);
        gradient.addColorStop(0.28, `rgba(242, 139, 50, ${0.38 * strength})`);
        gradient.addColorStop(0.58, `rgba(233, 211, 74, ${0.25 * strength})`);
        gradient.addColorStop(1, "rgba(35, 155, 114, 0)");

        context.fillStyle = gradient;
        context.beginPath();
        context.arc(point.x, point.y, radius, 0, Math.PI * 2);
        context.fill();
      });
    };

    drawHeat();
    map.on("move zoom resize", drawHeat);

    return () => {
      map.off("move zoom resize", drawHeat);
      canvas.remove();
    };
  }, [map, points]);

  return null;
}

export default function RiskHeatmap() {
  const [layer, setLayer] = useState<"predicted" | "reported">("predicted");
  const [threat, setThreat] = useState("All threats");
  const [risk, setRisk] = useState("All levels");

  // Filtered records are derived from the selected controls.
  const filteredLocations = useMemo(
    () =>
      locations.filter((location) => {
        const layerMatch = location.source === layer;
        const threatMatch =
          threat === "All threats" || location.threat === threat;
        const riskMatch = risk === "All levels" || location.risk === risk;

        return layerMatch && threatMatch && riskMatch;
      }),
    [layer, threat, risk],
  );

  const heatPoints = useMemo<[number, number, number][]>(
    () =>
      filteredLocations.map((location) => [
        location.lat,
        location.lng,
        layer === "predicted"
          ? Math.max(0.15, location.score / 100)
          : Math.max(0.2, location.incidents / 12),
      ]),
    [filteredLocations, layer],
  );

  const highCount = filteredLocations.filter(
    (location) => location.risk === "High",
  ).length;

  const mediumCount = filteredLocations.filter(
    (location) => location.risk === "Medium",
  ).length;

  const lowCount = filteredLocations.filter(
    (location) => location.risk === "Low",
  ).length;

  const uniqueLocations = new Set(
    filteredLocations.map((location) => location.name),
  ).size;

  return (
    <div className="page-content">
      <div className="page-heading">
        <div>
          <p className="page-eyebrow">TOURIST SAFETY</p>
          <h1>Risk Heatmap</h1>
          <p className="page-description">
            Explore safety risks and reported incident locations across Sri
            Lanka.
          </p>
        </div>
      </div>

      <div className="heatmap-controls content-card">
        <div className="heatmap-layer-control">
          <span className="control-label">
            <Layers size={16} /> Map data
          </span>

          <div className="layer-buttons">
            <button
              className={layer === "predicted" ? "selected" : ""}
              onClick={() => setLayer("predicted")}
            >
              <ShieldAlert size={15} />
              Predicted risk
            </button>

            <button
              className={layer === "reported" ? "selected" : ""}
              onClick={() => setLayer("reported")}
            >
              <ClipboardList size={15} />
              Reported incidents
            </button>
          </div>
        </div>

        <div className="filter-control">
          <label htmlFor="threat-filter">Threat category</label>
          <select
            id="threat-filter"
            value={threat}
            onChange={(event) => setThreat(event.target.value)}
          >
            {threatOptions.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-control">
          <label htmlFor="risk-filter">Risk level</label>
          <select
            id="risk-filter"
            value={risk}
            onChange={(event) => setRisk(event.target.value)}
          >
            <option>All levels</option>
            <option>Low</option>
            <option>Medium</option>
            <option>High</option>
          </select>
        </div>

        <button
          className="reset-filters"
          onClick={() => {
            setLayer("predicted");
            setThreat("All threats");
            setRisk("All levels");
          }}
        >
          <RefreshCw size={15} /> Reset
        </button>
      </div>

      <div className="heatmap-summary">
        <div className="heatmap-summary-card">
          <span>Locations displayed</span>
          <strong>{uniqueLocations}</strong>
        </div>
        <div className="heatmap-summary-card">
          <span>High risk</span>
          <strong className="high-text">{highCount}</strong>
        </div>
        <div className="heatmap-summary-card">
          <span>Medium risk</span>
          <strong className="medium-text">{mediumCount}</strong>
        </div>
        <div className="heatmap-summary-card">
          <span>Low risk</span>
          <strong className="low-text">{lowCount}</strong>
        </div>
      </div>

      <div className="heatmap-layout">
        <div className="content-card map-card">
          <div className="card-heading map-card-heading">
            <div>
              <h3>Sri Lanka Safety Map</h3>
              <p>
                {layer === "predicted"
                  ? "Machine-learning predicted safety risk"
                  : "Tourist-submitted incident reports"}
              </p>
            </div>
            <span className="map-live-label">
              <span /> Demonstration data
            </span>
          </div>

          <div className="leaflet-map-container">
            <MapContainer
              center={[7.5, 80.7]}
              zoom={7}
              minZoom={6}
              maxZoom={15}
              scrollWheelZoom
              className="safety-map"
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />

              <HeatLayer points={heatPoints} />

              {filteredLocations.map((location) => (
                <CircleMarker
                  key={location.id}
                  center={[location.lat, location.lng]}
                  radius={8}
                  pathOptions={{
                    color: "#ffffff",
                    weight: 2,
                    fillColor: getRiskColor(location.risk),
                    fillOpacity: 0.95,
                  }}
                >
                  <Popup>
                    <div className="map-popup">
                      <strong>{location.name}</strong>
                      <span>
                        {layer === "predicted"
                          ? "Predicted risk"
                          : "Reported incident"}
                      </span>
                      <p>
                        Threat: <b>{location.threat}</b>
                      </p>
                      <p>
                        Risk level:{" "}
                        <b style={{ color: getRiskColor(location.risk) }}>
                          {location.risk}
                        </b>
                      </p>
                      <p>
                        {layer === "predicted"
                          ? `Risk index: ${location.score}%`
                          : `Reported incidents: ${location.incidents}`}
                      </p>
                    </div>
                  </Popup>
                </CircleMarker>
              ))}
            </MapContainer>
          </div>

          <div className="map-legend">
            <span>
              <i className="legend-low" /> Low
            </span>
            <span>
              <i className="legend-medium" /> Medium
            </span>
            <span>
              <i className="legend-high" /> High
            </span>
          </div>
        </div>

        <div className="content-card heatmap-details">
          <div className="card-heading">
            <div>
              <h3>Location Details</h3>
              <p>Filtered map records</p>
            </div>
            <MapPin size={19} className="heading-icon" />
          </div>

          <div className="location-details-list">
            {filteredLocations.length === 0 ? (
              <p className="empty-locations">
                No locations match the selected filters.
              </p>
            ) : (
              filteredLocations.map((location) => (
                <div className="location-detail-item" key={location.id}>
                  <div className="location-detail-top">
                    <strong>{location.name}</strong>
                    <span
                      className={`risk-pill ${location.risk.toLowerCase()}`}
                    >
                      {location.risk}
                    </span>
                  </div>
                  <span className="location-threat">{location.threat}</span>
                  <div className="location-detail-bottom">
                    <span>
                      {layer === "predicted"
                        ? `Risk index: ${location.score}%`
                        : `${location.incidents} reported incidents`}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="heatmap-disclaimer">
        <ShieldAlert size={17} />
        <span>
          Demonstration records only. Predicted risk indices are not
          probabilities. Reported incidents will be based on validated database
          records once connected.
        </span>
      </div>
    </div>
  );
}
