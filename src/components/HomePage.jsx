import React, { useState } from 'react';
import { 
  Users, 
  Award, 
  Building, 
  Building2, 
  Shield, 
  LayoutDashboard,
  Plus,
  Search,
  Edit2,
  Trash2,
  Eye,
  Filter,
  MoreHorizontal,
  ChevronDown,
  Calendar,
  UserCheck,
  TrendingUp,
  Activity
} from 'lucide-react';

const AdminDashboard = () => {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState('');
  const [editingItem, setEditingItem] = useState(null);

  // Sample data
  const [users, setUsers] = useState([
    { 
      id: 1, 
      role: 'Cadet', 
      firstname: 'John', 
      lastname: 'Doe', 
      middlename: 'Michael',
      extensionname: 'Jr.',
      birthdate: '2000-05-15',
      sex: 'Male',
      rank_id: 1,
      school_id: 1,
      company_id: 1,
      platoon_id: 1,
      region: 'NCR',
      province: 'Metro Manila',
      city: 'Quezon City',
      barangay: 'Diliman',
      email: 'john.doe@academy.mil',
      student_id: 'C2024001',
      is_configured: true,
      created_at: '2024-01-15T08:00:00Z'
    },
    { 
      id: 2, 
      role: 'Instructor', 
      firstname: 'Jane', 
      lastname: 'Smith', 
      middlename: 'Anne',
      extensionname: '',
      birthdate: '1995-03-22',
      sex: 'Female',
      rank_id: 3,
      school_id: 1,
      company_id: 2,
      platoon_id: 3,
      region: 'NCR',
      province: 'Metro Manila',
      city: 'Manila',
      barangay: 'Ermita',
      email: 'jane.smith@academy.mil',
      student_id: 'O2023015',
      is_configured: true,
      created_at: '2023-08-10T10:30:00Z'
    }
  ]);

  const [ranks, setRanks] = useState([
    { id: 1, name: 'Cadet' },
    { id: 2, name: 'Corporal' },
    { id: 3, name: 'Lieutenant' },
    { id: 4, name: 'Captain' },
    { id: 5, name: 'Major' }
  ]);

  const [schools, setSchools] = useState([
    { id: 1, name: 'Philippine Military Academy' },
    { id: 2, name: 'Armed Forces of the Philippines Academy' }
  ]);

  const [companies, setCompanies] = useState([
    { id: 1, name: 'Alpha Company' },
    { id: 2, name: 'Bravo Company' },
    { id: 3, name: 'Charlie Company' },
    { id: 4, name: 'Delta Company' }
  ]);

  const [platoons, setPlatoons] = useState([
    { id: 1, name: '1st Platoon', company_id: 1 },
    { id: 2, name: '2nd Platoon', company_id: 1 },
    { id: 3, name: '1st Platoon', company_id: 2 },
    { id: 4, name: '2nd Platoon', company_id: 2 },
    { id: 5, name: '3rd Platoon', company_id: 2 }
  ]);

  const [attendance, setAttendance] = useState([
    { id: 1, user_id: 1, status: 'Present', scanned_at: '2024-01-20T07:30:00Z' },
    { id: 2, user_id: 2, status: 'Present', scanned_at: '2024-01-20T07:45:00Z' }
  ]);

  const sidebarItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'accounts', label: 'Accounts', icon: Users },
    { id: 'ranks', label: 'Ranks', icon: Award },
    { id: 'schools', label: 'Schools', icon: Building },
    { id: 'companies', label: 'Companies', icon: Building2 },
    { id: 'platoons', label: 'Platoons', icon: Shield }
  ];

  const openModal = (type, item = null) => {
    setModalType(type);
    setEditingItem(item);
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingItem(null);
    setModalType('');
  };

  const handleDelete = (type, id) => {
    if (window.confirm('Are you sure you want to delete this item?')) {
      switch(type) {
        case 'users':
          setUsers(users.filter(item => item.id !== id));
          break;
        case 'ranks':
          setRanks(ranks.filter(item => item.id !== id));
          break;
        case 'schools':
          setSchools(schools.filter(item => item.id !== id));
          break;
        case 'companies':
          setCompanies(companies.filter(item => item.id !== id));
          break;
        case 'platoons':
          setPlatoons(platoons.filter(item => item.id !== id));
          break;
      }
    }
  };

  const DashboardStats = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
      <div className="bg-white rounded-lg shadow-sm border p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-600">Total Personnel</p>
            <p className="text-2xl font-bold text-gray-900">{users.length}</p>
          </div>
          <div className="bg-green-100 p-3 rounded-full">
            <Users className="h-6 w-6 text-green-600" />
          </div>
        </div>
        <div className="mt-4 flex items-center text-sm text-green-600">
          <TrendingUp className="h-4 w-4 mr-1" />
          <span>+12% from last month</span>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-sm border p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-600">Active Companies</p>
            <p className="text-2xl font-bold text-gray-900">{companies.length}</p>
          </div>
          <div className="bg-blue-100 p-3 rounded-full">
            <Building2 className="h-6 w-6 text-blue-600" />
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-sm border p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-600">Today's Attendance</p>
            <p className="text-2xl font-bold text-gray-900">{attendance.length}</p>
          </div>
          <div className="bg-yellow-100 p-3 rounded-full">
            <UserCheck className="h-6 w-6 text-yellow-600" />
          </div>
        </div>
        <div className="mt-4 flex items-center text-sm text-green-600">
          <Activity className="h-4 w-4 mr-1" />
          <span>98% attendance rate</span>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-sm border p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-600">Total Platoons</p>
            <p className="text-2xl font-bold text-gray-900">{platoons.length}</p>
          </div>
          <div className="bg-purple-100 p-3 rounded-full">
            <Shield className="h-6 w-6 text-purple-600" />
          </div>
        </div>
      </div>
    </div>
  );

  const TableHeader = ({ title, onAdd, searchPlaceholder }) => (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
      <h2 className="text-2xl font-bold text-gray-900">{title}</h2>
      <div className="flex items-center gap-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
          <input
            type="text"
            placeholder={searchPlaceholder}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
          />
        </div>
        <button
          onClick={onAdd}
          className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-colors"
        >
          <Plus className="h-4 w-4" />
          Add New
        </button>
      </div>
    </div>
  );

  const ActionButtons = ({ onEdit, onDelete, onView }) => (
    <div className="flex items-center gap-2">
      {onView && (
        <button
          onClick={onView}
          className="p-1 text-gray-400 hover:text-gray-600 transition-colors"
          title="View"
        >
          <Eye className="h-4 w-4" />
        </button>
      )}
      <button
        onClick={onEdit}
        className="p-1 text-gray-400 hover:text-blue-600 transition-colors"
        title="Edit"
      >
        <Edit2 className="h-4 w-4" />
      </button>
      <button
        onClick={onDelete}
        className="p-1 text-gray-400 hover:text-red-600 transition-colors"
        title="Delete"
      >
        <Trash2 className="h-4 w-4" />
      </button>
    </div>
  );

  const AccountsTable = () => (
    <div className="bg-white rounded-lg shadow-sm border overflow-hidden">
      <TableHeader 
        title="Personnel Accounts" 
        onAdd={() => openModal('users')}
        searchPlaceholder="Search personnel..."
      />
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Role</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Rank</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Company</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Student ID</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {users.map((user) => (
              <tr key={user.id} className="hover:bg-gray-50">
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm font-medium text-gray-900">
                    {`${user.firstname} ${user.middlename} ${user.lastname} ${user.extensionname}`.trim()}
                  </div>
                  <div className="text-sm text-gray-500">{user.email}</div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                    user.role === 'Instructor' ? 'bg-blue-100 text-blue-800' : 'bg-green-100 text-green-800'
                  }`}>
                    {user.role}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  {ranks.find(r => r.id === user.rank_id)?.name || 'N/A'}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  {companies.find(c => c.id === user.company_id)?.name || 'N/A'}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  {user.student_id}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                    user.is_configured ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                  }`}>
                    {user.is_configured ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                  <ActionButtons
                    onEdit={() => openModal('users', user)}
                    onDelete={() => handleDelete('users', user.id)}
                    onView={() => alert('View functionality would open detailed view')}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  const SimpleTable = ({ title, data, setData, type, fields, searchPlaceholder }) => (
    <div className="bg-white rounded-lg shadow-sm border overflow-hidden">
      <TableHeader 
        title={title} 
        onAdd={() => openModal(type)}
        searchPlaceholder={searchPlaceholder}
      />
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              {fields.map((field) => (
                <th key={field.key} className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  {field.label}
                </th>
              ))}
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {data.map((item) => (
              <tr key={item.id} className="hover:bg-gray-50">
                {fields.map((field) => (
                  <td key={field.key} className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {field.render ? field.render(item) : item[field.key]}
                  </td>
                ))}
                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                  <ActionButtons
                    onEdit={() => openModal(type, item)}
                    onDelete={() => handleDelete(type, item.id)}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  const Modal = () => {
    if (!showModal) return null;

    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
        <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
          <h3 className="text-lg font-semibold mb-4">
            {editingItem ? 'Edit' : 'Add New'} {modalType.charAt(0).toUpperCase() + modalType.slice(1, -1)}
          </h3>
          <div className="space-y-4">
            <input
              type="text"
              placeholder="Name"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
            />
            {modalType === 'platoons' && (
              <select className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent">
                <option value="">Select Company</option>
                {companies.map(company => (
                  <option key={company.id} value={company.id}>{company.name}</option>
                ))}
              </select>
            )}
          </div>
          <div className="flex justify-end gap-3 mt-6">
            <button
              onClick={closeModal}
              className="px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={closeModal}
              className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
            >
              {editingItem ? 'Update' : 'Create'}
            </button>
          </div>
        </div>
      </div>
    );
  };

  const renderContent = () => {
    switch(activeTab) {
      case 'dashboard':
        return (
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-8">Dashboard Overview</h1>
            <DashboardStats />
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div className="bg-white rounded-lg shadow-sm border p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Activity</h3>
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="bg-green-100 p-2 rounded-full">
                      <UserCheck className="h-4 w-4 text-green-600" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">New cadet registered</p>
                      <p className="text-xs text-gray-500">2 hours ago</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="bg-blue-100 p-2 rounded-full">
                      <Building2 className="h-4 w-4 text-blue-600" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">Company formation updated</p>
                      <p className="text-xs text-gray-500">5 hours ago</p>
                    </div>
                  </div>
                </div>
              </div>
              <div className="bg-white rounded-lg shadow-sm border p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
                <div className="grid grid-cols-2 gap-4">
                  <button 
                    onClick={() => setActiveTab('accounts')}
                    className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors text-left"
                  >
                    <Users className="h-6 w-6 text-green-600 mb-2" />
                    <p className="text-sm font-medium">Manage Personnel</p>
                  </button>
                  <button 
                    onClick={() => setActiveTab('companies')}
                    className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors text-left"
                  >
                    <Building2 className="h-6 w-6 text-blue-600 mb-2" />
                    <p className="text-sm font-medium">View Companies</p>
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      case 'accounts':
        return <AccountsTable />;
      case 'ranks':
        return (
          <SimpleTable
            title="Military Ranks"
            data={ranks}
            setData={setRanks}
            type="ranks"
            fields={[
              { key: 'id', label: 'ID' },
              { key: 'name', label: 'Rank Name' }
            ]}
            searchPlaceholder="Search ranks..."
          />
        );
      case 'schools':
        return (
          <SimpleTable
            title="Educational Institutions"
            data={schools}
            setData={setSchools}
            type="schools"
            fields={[
              { key: 'id', label: 'ID' },
              { key: 'name', label: 'School Name' }
            ]}
            searchPlaceholder="Search schools..."
          />
        );
      case 'companies':
        return (
          <SimpleTable
            title="Military Companies"
            data={companies}
            setData={setCompanies}
            type="companies"
            fields={[
              { key: 'id', label: 'ID' },
              { key: 'name', label: 'Company Name' },
              { 
                key: 'platoon_count', 
                label: 'Platoons', 
                render: (item) => platoons.filter(p => p.company_id === item.id).length 
              }
            ]}
            searchPlaceholder="Search companies..."
          />
        );
      case 'platoons':
        return (
          <SimpleTable
            title="Military Platoons"
            data={platoons}
            setData={setPlatoons}
            type="platoons"
            fields={[
              { key: 'id', label: 'ID' },
              { key: 'name', label: 'Platoon Name' },
              { 
                key: 'company_name', 
                label: 'Company', 
                render: (item) => companies.find(c => c.id === item.company_id)?.name || 'N/A'
              }
            ]}
            searchPlaceholder="Search platoons..."
          />
        );
      default:
        return <div>Page not found</div>;
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 flex">
      {/* Sidebar */}
      <div className="w-64 bg-white shadow-lg">
        <div className="p-6 border-b border-gray-200">
          <h1 className="text-xl font-bold text-gray-900">RollPoint</h1>
          <p className="text-sm text-gray-600">Management System</p>
        </div>
        <nav className="mt-6">
          {sidebarItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center px-6 py-3 text-left transition-colors ${
                  activeTab === item.id
                    ? 'bg-green-50 text-green-700 border-r-2 border-green-600'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                }`}
              >
                <Icon className="h-5 w-5 mr-3" />
                {item.label}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-auto">
        <header className="bg-white shadow-sm border-b border-gray-200">
          <div className="px-8 py-4 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <h1 className="text-2xl font-bold text-gray-900 capitalize">
                {activeTab === 'dashboard' ? 'Dashboard' : sidebarItems.find(item => item.id === activeTab)?.label}
              </h1>
            </div>
            <div className="flex items-center gap-4">
              <div className="relative">
                <button className="flex items-center gap-2 px-3 py-2 text-gray-600 hover:text-gray-900">
                  <div className="w-8 h-8 bg-green-600 rounded-full flex items-center justify-center">
                    <span className="text-white text-sm font-medium">A</span>
                  </div>
                  <span className="text-sm font-medium">Admin User</span>
                  <ChevronDown className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </header>

        <main className="p-8">
          {renderContent()}
        </main>
      </div>

      <Modal />
    </div>
  );
};

export default AdminDashboard;