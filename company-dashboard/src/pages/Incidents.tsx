import {
    AlertTriangle,
    CalendarDays,
    MapPin,
    RefreshCw,
    Search,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import "./Incidents.css";

const API_URL = "http://127.0.0.1:8000";

interface Incident {
  _id?: string;
  incident_type?: string;
  description?: string;
  latitude?: number;
  longitude?: number;
  location_name?: string;
  reported_by?: string;
  reported_at?: string;
  verification_status?: string;
  is_demo?: boolean;
}

type Filter = "all" | "pending" | "verified" | "rejected";

export default function Incidents() {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("all");

  const fetchIncidents = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API_URL}/incidents?limit=200`);

      if (!response.ok) {
        throw new Error(`Server returned ${response.status}`);
      }

      const data = await response.json();

      if (!data.success || !Array.isArray(data.incidents)) {
        throw new Error("Unexpected response from the incident API.");
      }

      setIncidents(data.incidents);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load incident reports.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchIncidents();
  }, [fetchIncidents]);

  const filteredIncidents = useMemo(() => {
    return incidents.filter((incident) => {
      const status = (incident.verification_status || "pending").toLowerCase();

      const matchesFilter = filter === "all" || status === filter;

      const searchText = [
        incident.incident_type,
        incident.location_name,
        incident.description,
        incident.reported_by,
      ]
        .join(" ")
        .toLowerCase();

      const matchesSearch = searchText.includes(search.toLowerCase());

      return matchesFilter && matchesSearch;
    });
  }, [incidents, filter, search]);

  const formatDate = (value?: string) => {
    if (!value) return "Date unavailable";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "Date unavailable";

    return date.toLocaleString();
  };

  const getStatusClass = (status?: string) => {
    const value = (status || "pending").toLowerCase();

    if (value === "verified") return "verified";
    if (value === "rejected") return "rejected";

    return "pending";
  };

  const pendingCount = incidents.filter(
    (item) =>
      (item.verification_status || "pending").toLowerCase() === "pending",
  ).length;

  const verifiedCount = incidents.filter(
    (item) => (item.verification_status || "").toLowerCase() === "verified",
  ).length;

  const rejectedCount = incidents.filter(
    (item) => (item.verification_status || "").toLowerCase() === "rejected",
  ).length;

  return (
    <section className="incidents-page">
      <div className="incidents-heading">
        <div>
          <h1>Incident Reports</h1>
          <p>Review and monitor safety incidents reported by tourists.</p>
        </div>

        <button
          className="incident-refresh"
          onClick={fetchIncidents}
          disabled={loading}
        >
          <RefreshCw size={17} className={loading ? "spinning" : ""} />
          Refresh
        </button>
      </div>

      <div className="incident-stat-grid">
        <div className="incident-stat-card">
          <span>Total Reports</span>
          <strong>{incidents.length}</strong>
        </div>

        <div className="incident-stat-card">
          <span>Pending Review</span>
          <strong>{pendingCount}</strong>
        </div>

        <div className="incident-stat-card">
          <span>Verified</span>
          <strong>{verifiedCount}</strong>
        </div>

        <div className="incident-stat-card">
          <span>Rejected</span>
          <strong>{rejectedCount}</strong>
        </div>
      </div>

      <div className="incident-toolbar">
        <div className="incident-search">
          <Search size={18} />
          <input
            type="text"
            placeholder="Search by incident, location or description..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <select
          value={filter}
          onChange={(event) => setFilter(event.target.value as Filter)}
          aria-label="Filter incidents by status"
        >
          <option value="all">All statuses</option>
          <option value="pending">Pending</option>
          <option value="verified">Verified</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      {loading && (
        <div className="incident-message">Loading incident reports...</div>
      )}

      {!loading && error && (
        <div className="incident-error">
          <AlertTriangle size={20} />
          <div>
            <strong>Unable to load reports</strong>
            <p>{error}</p>
            <button onClick={fetchIncidents}>Try again</button>
          </div>
        </div>
      )}

      {!loading && !error && filteredIncidents.length === 0 && (
        <div className="incident-message">No incident reports found.</div>
      )}

      {!loading && !error && filteredIncidents.length > 0 && (
        <div className="incident-table-wrapper">
          <table className="incident-table">
            <thead>
              <tr>
                <th>Incident</th>
                <th>Location</th>
                <th>Description</th>
                <th>Reported By</th>
                <th>Date & Time</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>
              {filteredIncidents.map((incident, index) => (
                <tr key={incident._id || index}>
                  <td>
                    <strong className="incident-type">
                      {(incident.incident_type || "Unknown").replace(/_/g, " ")}
                    </strong>
                    {incident.is_demo && (
                      <span className="incident-demo">DEMO</span>
                    )}
                  </td>

                  <td>
                    <span className="incident-location">
                      <MapPin size={14} />
                      {incident.location_name || "Unknown"}
                    </span>
                    {typeof incident.latitude === "number" &&
                      typeof incident.longitude === "number" && (
                        <small className="incident-coordinates">
                          {incident.latitude.toFixed(4)},{" "}
                          {incident.longitude.toFixed(4)}
                        </small>
                      )}
                  </td>

                  <td className="incident-description">
                    {incident.description || "No description provided"}
                  </td>

                  <td>{incident.reported_by || "Anonymous"}</td>

                  <td>
                    <span className="incident-date">
                      <CalendarDays size={14} />
                      {formatDate(incident.reported_at)}
                    </span>
                  </td>

                  <td>
                    <span
                      className={`incident-status ${getStatusClass(
                        incident.verification_status,
                      )}`}
                    >
                      {incident.verification_status || "Pending"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {!loading && !error && (
        <p className="incident-result-count">
          Showing {filteredIncidents.length} of {incidents.length} reports
        </p>
      )}
    </section>
  );
}
