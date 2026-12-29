import { Bell, Menu, Search } from "lucide-react";

interface HeaderProps {
  onMenuClick: () => void;
}

export default function Header({ onMenuClick }: HeaderProps) {
  return (
    <header className="top-header">
      <div className="header-left">
        <button
          className="mobile-menu-button"
          onClick={onMenuClick}
          aria-label="Toggle navigation"
        >
          <Menu size={22} />
        </button>

        <div>
          <p className="header-eyebrow">TOURIST SAFETY MANAGEMENT</p>
          <h2>Company Dashboard</h2>
        </div>
      </div>

      <div className="header-actions">
        <div className="header-search">
          <Search size={17} />
          <input type="text" placeholder="Search dashboard..." />
        </div>

        <button className="notification-button" aria-label="Notifications">
          <Bell size={20} />
          <span className="notification-dot" />
        </button>

        <div className="header-user">
          <div className="header-avatar">OM</div>
          <div className="header-user-info">
            <strong>Operations Manager</strong>
            <span>Administrator</span>
          </div>
        </div>
      </div>
    </header>
  );
}
