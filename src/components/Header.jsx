import React from 'react';
import { ChevronDown } from 'lucide-react';
import './Admin.css';

const Header = ({ activeTab, sidebarItems }) => {
  return (
    <header className="header">
      <div className="header-container">
        <div style={{display: 'flex', alignItems: 'center', gap: '1rem'}}>
          <h1 className="header-title">
            {activeTab === 'dashboard' ? 'Dashboard' : sidebarItems.find(item => item.id === activeTab)?.label}
          </h1>
        </div>
        <div className="header-user">
          <div style={{position: 'relative'}}>
           
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;