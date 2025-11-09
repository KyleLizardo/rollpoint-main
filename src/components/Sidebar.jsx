import React from 'react';
import { 
  Users, 
  Award, 
  Building, 
  Building2, 
  LayoutDashboard,
  UserCheck
} from 'lucide-react';
import './Admin.css';
import rollpointLogo from "../assets/rollpointlogo2.png"; // adjust path if needed

const Sidebar = ({ activeTab, setActiveTab, onLogout, sidebarItems }) => {

  return (
    <div className="sidebar">
      <div className="sidebar-header">
        <img src={rollpointLogo} alt="RollPoint Logo" className="sidebar-logo" />
        <div>
          <h1 className="sidebar-title">RollPoint</h1>
          <p className="sidebar-subtitle">Management System</p>
        </div>
      </div>

      <nav className="nav">
        {sidebarItems.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={activeTab === item.id ? 'nav-button-active' : 'nav-button-inactive'}
            >
              <Icon className="nav-icon" />
              {item.label}
            </button>
          );
        })}
      </nav>

      {/* Logout button */}
      <div className="sidebar-footer">
        <button onClick={onLogout} className="logout-button">
          Sign Out
        </button>
      </div>
    </div>
  );
};

export default Sidebar;