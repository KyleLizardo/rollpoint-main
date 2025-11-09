import React, { useEffect, useState } from "react";
import { Search, RotateCcw, Eye, X } from "lucide-react";
import "./Admin.css";
import { supabase } from "../supabaseClient";

const ArchivedAccounts = () => {
  const [archivedUsers, setArchivedUsers] = useState([]);
  const [ranks, setRanks] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [platoons, setPlatoons] = useState([]);
  const [schools, setSchools] = useState([]);
  const [addresses, setAddresses] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [currentUserRole, setCurrentUserRole] = useState("");
  const [currentUserSchoolId, setCurrentUserSchoolId] = useState(null);

  // Modal states
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [isRestoreModalOpen, setIsRestoreModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);

  // Filter states
  const [roleFilter, setRoleFilter] = useState("");
  const [rankFilter, setRankFilter] = useState("");
  const [companyFilter, setCompanyFilter] = useState("");

  // Fetch current user first, then load data dependent on role/school
  useEffect(() => {
    fetchCurrentUser();
  }, []);

  useEffect(() => {
    if (currentUserRole) {
      fetchData();
    }
  }, [currentUserRole, currentUserSchoolId]);

  const fetchCurrentUser = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data: userData, error } = await supabase
          .from('users')
          .select('role, school_id')
          .eq('id', user.id)
          .single();
        if (error) {
          console.error('Current user fetch error:', error);
        } else if (userData) {
          setCurrentUserRole(userData.role);
          setCurrentUserSchoolId(userData.school_id);
        }
      }
    } catch (err) {
      console.error('Error getting current user:', err);
    }
  };

  const fetchData = async () => {
    setLoading(true);

    // Fetch archived users from archived_users table
    try {
      let archivedQuery = supabase
        .from('archived_users')
        .select('*')
        .order('archived_at', { ascending: false });

      // If not Super Admin, restrict to current user's school (guard null)
      if (currentUserRole !== 'Super Admin') {
        if (!currentUserSchoolId) {
          // No school id available yet — return empty list
          setArchivedUsers([]);
        } else {
          archivedQuery = archivedQuery.eq('school_id', currentUserSchoolId);
          const { data: archivedData, error } = await archivedQuery;
          if (error) {
            console.error("Archived users error:", error);
            setArchivedUsers([]);
          } else {
            setArchivedUsers(archivedData || []);
          }
        }
      } else {
        // Super Admin sees all archived users
        const { data: archivedData, error } = await archivedQuery;
        if (error) {
          console.error("Archived users error:", error);
          setArchivedUsers([]);
        } else {
          setArchivedUsers(archivedData || []);
        }
      }
    } catch (err) {
      console.error('Unexpected archived users error:', err);
      setArchivedUsers([]);
    }

    // Fetch ranks
    const { data: ranksData, error: ranksError } = await supabase
      .from('ranks')
      .select('*')
      .order('name');
    if (ranksError) {
      console.error("Ranks error:", ranksError);
    }
    setRanks(ranksData || []);

    // Fetch companies
    const { data: companiesData, error: companiesError } = await supabase
      .from('companies')
      .select('*')
      .order('name');
    if (companiesError) {
      console.error("Companies error:", companiesError);
    }
    setCompanies(companiesData || []);

    // Fetch platoons
    const { data: platoonsData, error: platoonsError } = await supabase
      .from('platoons')
      .select('*')
      .order('name');
    if (platoonsError) {
      console.error("Platoons error:", platoonsError);
    }
    setPlatoons(platoonsData || []);

    // Fetch schools
    const { data: schoolsData, error: schoolsError } = await supabase
      .from('schools')
      .select('*')
      .order('name');
    if (schoolsError) {
      console.error("Schools error:", schoolsError);
    }
    setSchools(schoolsData || []);

    // Fetch addresses
    const { data: addressesData, error: addressesError } = await supabase
      .from('addresses')
      .select('*');
    if (addressesError) {
      console.error("Addresses error:", addressesError);
    }
    setAddresses(addressesData || []);

    setLoading(false);
  };

  const openViewModal = (user) => {
    setSelectedUser(user);
    setIsViewModalOpen(true);
  };

  const openRestoreModal = (user) => {
    setSelectedUser(user);
    setIsRestoreModalOpen(true);
  };

  const closeModals = () => {
    setIsViewModalOpen(false);
    setIsRestoreModalOpen(false);
    setSelectedUser(null);
  };

  const handleRestore = async () => {
  try {
    const { error: statusError } = await supabase
      .from("users")
      .update({ status: "active" })
      .eq("id", selectedUser.user_id);

    if (statusError) {
      console.error("Status update error:", statusError);
      alert("Error updating user status: " + statusError.message);
      return;
    }

    const { error: deleteError } = await supabase
      .from("archived_users")
      .delete()
      .eq("user_id", selectedUser.user_id);

    if (deleteError) {
      console.error("Delete from archive error:", deleteError);
      alert("Error removing from archive: " + deleteError.message);
      return;
    }

    // Remove from local archived users state
    setArchivedUsers(archivedUsers.filter(user => user.user_id !== selectedUser.user_id));
    closeModals();
    alert("User restored successfully");
  } catch (error) {
    console.error("Restore error:", error);
    alert("Error restoring user");
  }
};
  // Filter archived users
  const filteredUsers = archivedUsers.filter((user) => {
    if (user.role === "Admin") return false;
    if (user.role === "Super Admin") return false;

    const fullName = `${user.firstname || ""} ${user.middlename || ""} ${user.lastname || ""
      } ${user.extensionname || ""}`.toLowerCase();
    const matchesSearch =
      fullName.includes(searchTerm.toLowerCase()) ||
      (user.email &&
        user.email.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesRole = roleFilter ? user.role === roleFilter : true;
    const matchesRank = rankFilter ? String(user.rank_id) === rankFilter : true;
    const matchesCompany = companyFilter
      ? String(user.company_id) === companyFilter
      : true;

    return matchesSearch && matchesRole && matchesRank && matchesCompany;
  });

  const getRankName = (rankId) =>
    ranks.find((r) => r.id === rankId)?.name || "N/A";
  const getCompanyName = (companyId) =>
    companies.find((c) => c.id === companyId)?.name || "N/A";
  const getPlatoonName = (platoonId) =>
    platoons.find((p) => p.id === platoonId)?.name || "N/A";
  const getSchoolName = (schoolId) =>
    schools.find((s) => s.id === schoolId)?.name || "N/A";
  const getAddress = (addressId) => {
    const addr = addresses.find((a) => a.id === addressId);
    return addr
      ? `${addr.street || ""}, ${addr.barangay}, ${addr.city}, ${addr.province}`.trim()
      : "N/A";
  };

  const formatDate = (dateString) => {
    if (!dateString) return "N/A";
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) return <p>Loading archived accounts...</p>;

  return (
    <div className="table-container">
      <div className="table-header">
        <h2 className="table-title">Archived Personnel Accounts</h2>
        <div className="table-actions">
          <div className="filters-container">
            <div className="search-container">
              <Search className="search-icon" />
              <input
                type="text"
                placeholder="Search by name or email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="search-input"
              />
            </div>

            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="filter-select"
            >
              <option value="">All Roles</option>
              <option value="Student">Student</option>
              <option value="Instructor">Instructor</option>
            </select>

            <select
              value={rankFilter}
              onChange={(e) => setRankFilter(e.target.value)}
              className="filter-select"
            >
              <option value="">All Ranks</option>
              {ranks.map((rank) => (
                <option key={rank.id} value={rank.id}>
                  {rank.name}
                </option>
              ))}
            </select>

            <select
              value={companyFilter}
              onChange={(e) => setCompanyFilter(e.target.value)}
              className="filter-select company-filter"
            >
              <option value="">All Companies</option>
              {companies.map((company) => (
                <option key={company.id} value={company.id}>
                  {company.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="table">
          <thead className="table-head">
            <tr>
              <th className="table-head-cell">Name</th>
              <th className="table-head-cell">Role</th>
              <th className="table-head-cell">Rank</th>
              <th className="table-head-cell">Company</th>
              <th className="table-head-cell">Student ID</th>
              <th className="table-head-cell">Archived Date</th>
              <th className="table-head-cell text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="table-body">
            {filteredUsers.length === 0 ? (
              <tr>
                <td colSpan="7" className="table-cell text-center text-gray-500">
                  No archived accounts found
                </td>
              </tr>
            ) : (
              filteredUsers.map((user) => (
                <tr key={user.id} className="table-row">
                  <td className="table-cell">
                    <div className="text-sm font-medium text-gray-900">
                      {`${user.firstname || ""} ${user.middlename || ""} ${user.lastname || ""
                        } ${user.extensionname || ""}`.trim()}
                    </div>
                    <div className="text-sm text-gray-500">{user.email}</div>
                  </td>
                  <td className="table-cell">
                    <span
                      className={
                        user.role === "Instructor"
                          ? "badge-blue"
                          : user.role === "Admin"
                            ? "badge-orange"
                            : "badge-green"
                      }
                    >
                      {user.role}
                    </span>
                  </td>
                  <td className="table-cell text-sm text-gray-900">
                    {getRankName(user.rank_id)}
                  </td>
                  <td className="table-cell text-sm text-gray-900">
                    {getCompanyName(user.company_id)}
                  </td>
                  <td className="table-cell text-sm text-gray-900">
                    {user.student_id}
                  </td>
                  <td className="table-cell text-sm text-gray-500">
                    {formatDate(user.archived_at)}
                  </td>
                  <td className="table-cell text-right text-sm font-medium">
                    <div className="action-buttons">
                      <button
                        onClick={() => openViewModal(user)}
                        className="action-button"
                        title="View"
                      >
                        <Eye style={{ height: "1rem", width: "1rem" }} />
                      </button>
                      <button
                        onClick={() => openRestoreModal(user)}
                        className="action-button"
                        title="Restore"
                      >
                        <RotateCcw style={{ height: "1rem", width: "1rem" }} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* View Modal */}
      {isViewModalOpen && selectedUser && (
        <div className="modal-overlay">
          <div className="modal-content modal-large">
            <div className="modal-header">
              <h3 className="modal-title">View Archived User Details</h3>
              <button onClick={closeModals} className="modal-close-button">
                <X style={{ height: "20px", width: "20px" }} />
              </button>
            </div>

            <div className="modal-body">
              <div className="form-grid">
                <div className="form-field">
                  <label className="form-label">First Name</label>
                  <div className="form-display">
                    {selectedUser.firstname || "N/A"}
                  </div>
                </div>

                <div className="form-field">
                  <label className="form-label">Middle Name</label>
                  <div className="form-display">
                    {selectedUser.middlename || "N/A"}
                  </div>
                </div>

                <div className="form-field">
                  <label className="form-label">Last Name</label>
                  <div className="form-display">
                    {selectedUser.lastname || "N/A"}
                  </div>
                </div>

                <div className="form-field">
                  <label className="form-label">Extension Name</label>
                  <div className="form-display">
                    {selectedUser.extensionname || "N/A"}
                  </div>
                </div>

                <div className="form-field">
                  <label className="form-label">Email</label>
                  <div className="form-display">
                    {selectedUser.email || "N/A"}
                  </div>
                </div>

                <div className="form-field">
                  <label className="form-label">Student ID</label>
                  <div className="form-display">
                    {selectedUser.student_id || "N/A"}
                  </div>
                </div>

                <div className="form-field">
                  <label className="form-label">Role</label>
                  <div className="form-display">
                    {selectedUser.role || "N/A"}
                  </div>
                </div>

                <div className="form-field">
                  <label className="form-label">Rank</label>
                  <div className="form-display">
                    {getRankName(selectedUser.rank_id)}
                  </div>
                </div>

                <div className="form-field">
                  <label className="form-label">Company</label>
                  <div className="form-display">
                    {getCompanyName(selectedUser.company_id)}
                  </div>
                </div>

                <div className="form-field">
                  <label className="form-label">Platoon</label>
                  <div className="form-display">
                    {getPlatoonName(selectedUser.platoon_id)}
                  </div>
                </div>

                <div className="form-field">
                  <label className="form-label">School</label>
                  <div className="form-display">
                    {getSchoolName(selectedUser.school_id)}
                  </div>
                </div>

                <div className="form-field">
                  <label className="form-label">Birth Date</label>
                  <div className="form-display">
                    {selectedUser.birthdate || "N/A"}
                  </div>
                </div>

                <div className="form-field">
                  <label className="form-label">Sex</label>
                  <div className="form-display">
                    {selectedUser.sex || "N/A"}
                  </div>
                </div>

                <div className="form-field">
                  <label className="form-label">Address</label>
                  <div className="form-display">
                    {getAddress(selectedUser.address_id)}
                  </div>
                </div>

                <div className="form-field">
                  <label className="form-label">Archived Date</label>
                  <div className="form-display">
                    {formatDate(selectedUser.archived_at)}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Restore Confirmation Modal */}
      {isRestoreModalOpen && selectedUser && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Confirm Restore</h3>
              <button onClick={closeModals} className="modal-close-button">
                <X style={{ height: "20px", width: "20px" }} />
              </button>
            </div>

            <div className="modal-body">
              <p className="confirmation-text">
                Are you sure you want to restore the account for{" "}
                <strong>
                  {`${selectedUser.firstname || ""} ${selectedUser.middlename || ""
                    } ${selectedUser.lastname || ""}`.trim()}
                </strong>
                ? This will move their data back to the active users table and they will appear in the active users list.
              </p>
            </div>

            <div className="modal-actions">
              <button
                type="button"
                onClick={closeModals}
                className="modal-cancel"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleRestore}
                className="modal-submit"
              >
                Restore Account
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ArchivedAccounts;