import {
    Bell,
    Brain,
    ClipboardList,
    LayoutDashboard,
    Map,
    MapPin,
    Settings,
    ShieldAlert,
    ShieldCheck,
    Users,
} from "lucide-react";

interface SidebarProps {
  activePage: string;
  onNavigate: (page: string) => void;
}

const menuGroups = [
  {
    title: "MAIN MENU",
    items: [{ id: "overview", label: "Overview", icon: LayoutDashboard }],
  },
  {
    title: "TOURIST SAFETY",
    items: [
      { id: "risk-heatmap", label: "Risk Heatmap", icon: Map },
      { id: "incidents", label: "Incident Reports", icon: ClipboardList },
      { id: "threats", label: "Threat Intelligence", icon: ShieldAlert },
      { id: "zones", label: "Zones & Police", icon: MapPin },
      { id: "notifications", label: "Notifications", icon: Bell },
    ],
  },
  {
    title: "MANAGEMENT",
    items: [
      { id: "users", label: "Users & Members", icon: Users },
      { id: "model", label: "Model Evaluation", icon: Brain },
      { id: "settings", label: "Settings", icon: Settings },
    ],
  },
];

export default function Sidebar({ activePage, onNavigate }: SidebarProps) {
  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-icon">
          <ShieldCheck size={25} />
        </div>
        <div>
          <h2>Tourist Safety</h2>
          <span>Company Portal</span>
        </div>
      </div>

      <div className="sidebar-menu">
        {menuGroups.map((group) => (
          <div className="menu-group" key={group.title}>
            <p className="menu-heading">{group.title}</p>

            {group.items.map((item) => {
              const Icon = item.icon;

              return (
                <button
                  key={item.id}
                  className={`menu-item ${
                    activePage === item.id ? "active" : ""
                  }`}
                  onClick={() => onNavigate(item.id)}
                >
                  <Icon size={19} strokeWidth={1.9} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        ))}
      </div>

      <div className="sidebar-footer">
        <div className="profile-avatar">OM</div>
        <div className="profile-details">
          <strong>Operations Manager</strong>
          <span>Company Administrator</span>
        </div>
      </div>
    </aside>
  );
}
