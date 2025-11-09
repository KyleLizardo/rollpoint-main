import React, { useState, useEffect } from 'react';
import { 
  Users,
  Award,
  Building,
  Building2,
  Shield,
  FileText,
  ClipboardList,
  LayoutDashboard,
  UserCog,
  Archive // New icon for Archived Accounts
} from 'lucide-react';

// Import components
import Sidebar from './Sidebar';
import Header from './Header';
import Dashboard from './Dashboard';
import Accounts from './Accounts';
import AdminAccounts from './AdminAccounts';
import ArchivedAccounts from './ArchivedAccounts'; // ✅ Import new component
import Reports from './Reports';
import StudentReports from './StudentReports';
import Ranks from './Ranks';
import Schools from './Schools';
import Companies from './Companies';
import Platoons from './Platoons';
import InstructorManagement from './InstructorManagement';
import { supabase } from '../supabaseClient';
import './Admin.css';

const AdminDashboard = ({ onLogout }) => {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [userRole, setUserRole] = useState('');

  useEffect(() => {
    const fetchUserRole = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data } = await supabase
          .from('users')
          .select('role')
          .eq('id', user.id)
          .single();
        setUserRole(data?.role || '');
      }
    };
    fetchUserRole();
  }, []);

  // ✅ Build sidebar items dynamically based on role
  const getSidebarItems = () => {
    const baseItems = [
      { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { id: 'reports', label: 'Reports', icon: FileText },
      { id: 'student-reports', label: 'Student Reports', icon: ClipboardList },
      { id: 'accounts', label: 'Accounts', icon: Users },
      { id: 'archived-accounts', label: 'Archived Accounts', icon: Archive }, // ✅ New item
      { id: 'ranks', label: 'Ranks', icon: Award },
      { id: 'companies', label: 'Companies', icon: Building2 },
      { id: 'instructor-management', label: 'Instructor Management', icon: Shield }
    ];

    // ✅ Add Admin Accounts only for Super Admin
    if (userRole === 'Super Admin') {
      baseItems.splice(1, 0, {
        id: 'admin-accounts',
        label: 'Admin Accounts',
        icon: UserCog
      });
      
      // ✅ Add Schools only for Super Admin
      baseItems.splice(7, 0, {
        id: 'schools',
        label: 'Schools',
        icon: Building
      });
    }

    return baseItems;
  };

  const sidebarItems = getSidebarItems();

  const renderContent = () => {
    switch(activeTab) {
      case 'dashboard':
        return <Dashboard setActiveTab={setActiveTab} />;
      case 'reports':
        return <Reports />;
      case 'accounts':
        return <Accounts />;
      case 'student-reports':
        return <StudentReports />;
      case 'admin-accounts':
        return <AdminAccounts />;
      case 'archived-accounts': // ✅ New case
        return <ArchivedAccounts />;
      case 'ranks':
        return <Ranks />;
      case 'schools':
        return <Schools />;
      case 'companies':
        return <Companies />;
      case 'instructor-management':
        return <InstructorManagement />;
      default:
        return <div>Page not found</div>;
    }
  };

  return (
    <div className="container">
      <Sidebar 
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onLogout={onLogout}
        sidebarItems={sidebarItems}
      />
      
      <div className="main-content">
        <Header activeTab={activeTab} sidebarItems={sidebarItems} />
        
        <main className="main">
          {renderContent()}
        </main>
      </div>
    </div>
  );
};

export default AdminDashboard;