import {
    AlertTriangle,
    ArrowUpRight,
    BellRing,
    ChevronRight,
    Clock,
    MapPin,
    ShieldCheck,
} from "lucide-react";
import {
    Bar,
    BarChart,
    CartesianGrid,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";

const threatData = [
  { name: "Pickpocketing", reports: 18 },
  { name: "Scams", reports: 14 },
  { name: "Theft", reports: 11 },
  { name: "Harassment", reports: 8 },
  { name: "Bag snatching", reports: 7 },
  { name: "Money theft", reports: 5 },
  { name: "Extortion", reports: 2 },
];

const recentIncidents = [
  {
    id: "IR-1049",
    type: "Pickpocketing",
    location: "Kandy Bus Stand",
    time: "18:42",
    status: "Pending",
  },
  {
    id: "IR-1048",
    type: "Scam",
    location: "Galle Fort",
    time: "17:10",
    status: "Pending",
  },
  {
    id: "IR-1047",
    type: "Bag snatching",
    location: "Pettah Market",
    time: "15:55",
    status: "Verified",
  },
  {
    id: "IR-1046",
    type: "Harassment",
    location: "Galle Face Green",
    time: "13:20",
    status: "Verified",
  },
];

const stats = [
  {
    title: "Total Reports",
    value: "64",
    note: "Illustrative data",
    icon: AlertTriangle,
    color: "blue",
  },
  {
    title: "Pending Reviews",
    value: "08",
    note: "Require attention",
    icon: Clock,
    color: "orange",
  },
  {
    title: "Verified Incidents",
    value: "42",
    note: "Validated reports",
    icon: ShieldCheck,
    color: "green",
  },
  {
    title: "Alerts Sent",
    value: "126",
    note: "Tourists notified",
    icon: BellRing,
    color: "purple",
  },
];

export default function Overview() {
  return (
    <div className="page-content">
      <div className="page-heading">
        <div>
          <p className="page-eyebrow">OVERVIEW</p>
          <h1>Tourist Safety Overview</h1>
          <p className="page-description">
            Monitor reported incidents and tourist safety across Sri Lanka.
          </p>
        </div>

        <div className="date-display">
          <Clock size={16} />
          <span>Live monitoring dashboard</span>
        </div>
      </div>

      <section className="stats-grid">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <div className="stat-card" key={stat.title}>
              <div className="stat-card-top">
                <div className={`stat-icon ${stat.color}`}>
                  <Icon size={21} />
                </div>
                <ArrowUpRight size={17} className="stat-arrow" />
              </div>

              <p className="stat-title">{stat.title}</p>
              <h2>{stat.value}</h2>
              <span className="stat-note">{stat.note}</span>
            </div>
          );
        })}
      </section>

      <section className="overview-grid">
        <div className="content-card chart-card">
          <div className="card-heading">
            <div>
              <h3>Incidents by Threat</h3>
              <p>Illustrative report distribution</p>
            </div>
            <span className="card-label">All categories</span>
          </div>

          <div className="chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={threatData}
                margin={{ top: 15, right: 10, left: -18, bottom: 5 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#E9EEF2"
                />
                <XAxis
                  dataKey="name"
                  tick={{ fill: "#718096", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  interval={0}
                  angle={-18}
                  textAnchor="end"
                  height={55}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: "#718096", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip />
                <Bar
                  dataKey="reports"
                  name="Reports"
                  fill="#0B5268"
                  radius={[5, 5, 0, 0]}
                  barSize={28}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="content-card hotspot-card">
          <div className="card-heading">
            <div>
              <h3>Reported Hotspots</h3>
              <p>Locations with illustrative report counts</p>
            </div>
            <MapPin size={19} className="heading-icon" />
          </div>

          <div className="hotspot-list">
            {[
              { name: "Pettah Market, Colombo", count: 12, level: "high" },
              { name: "Kandy City", count: 9, level: "medium" },
              { name: "Galle Fort", count: 7, level: "medium" },
              { name: "Negombo Beach", count: 5, level: "low" },
            ].map((place) => (
              <div className="hotspot-item" key={place.name}>
                <div className="hotspot-location">
                  <span className={`hotspot-dot ${place.level}`} />
                  <span>{place.name}</span>
                </div>
                <strong>{place.count}</strong>
              </div>
            ))}
          </div>

          <div className="card-footer-link">
            <span>Explore incident heatmap</span>
            <ChevronRight size={17} />
          </div>
        </div>
      </section>

      <section className="content-card incidents-card">
        <div className="card-heading">
          <div>
            <h3>Recent Incident Reports</h3>
            <p>Latest reports submitted to the system</p>
          </div>

          <button className="secondary-button">
            View all reports <ChevronRight size={16} />
          </button>
        </div>

        <div className="table-wrapper">
          <table className="incident-table">
            <thead>
              <tr>
                <th>Report ID</th>
                <th>Incident Type</th>
                <th>Location</th>
                <th>Reported Time</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>
              {recentIncidents.map((incident) => (
                <tr key={incident.id}>
                  <td className="report-id">{incident.id}</td>
                  <td>{incident.type}</td>
                  <td>{incident.location}</td>
                  <td>{incident.time}</td>
                  <td>
                    <span
                      className={`status-badge ${incident.status.toLowerCase()}`}
                    >
                      {incident.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="data-notice">
          <AlertTriangle size={16} />
          <span>
            Sample dashboard data is displayed for interface development. Live
            database integration will be added in a later step.
          </span>
        </div>
      </section>
    </div>
  );
}
