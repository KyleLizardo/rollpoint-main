import React, { useEffect, useState } from "react";
import { Plus, Search, Edit2, Archive, Eye, X } from "lucide-react";
import "./Admin.css";
import { supabase } from "../supabaseClient";

const Accounts = () => {
  const [users, setUsers] = useState([]);
  const [ranks, setRanks] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [platoons, setPlatoons] = useState([]);
  const [schools, setSchools] = useState([]);
  const [addresses, setAddresses] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [showArchived, setShowArchived] = useState(false);
  const [currentUserRole, setCurrentUserRole] = useState("");
  const [globalAllowAssignment, setGlobalAllowAssignment] = useState(false);
  const [isTogglingGlobal, setIsTogglingGlobal] = useState(false);
  const [currentUserSchoolId, setCurrentUserSchoolId] = useState(null);

  // Modal states
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);

  // Form states
  const [formData, setFormData] = useState({
    firstname: "",
    middlename: "",
    lastname: "",
    extensionname: "",
    email: "",
    role: "Student",
    rank_id: "",
    company_id: "",
    platoon_id: "",
    school_id: "",
    student_id: "",
    birthdate: "",
    sex: "",
    address_id: "",
  });
  const [roleFilter, setRoleFilter] = useState("");
  const [rankFilter, setRankFilter] = useState("");
  const [companyFilter, setCompanyFilter] = useState("");
  // Fetch current user on mount. Only fetch data after we know the user's role/school.
  useEffect(() => {
    fetchCurrentUser();
  }, []);

  // When current user data is available (role/school), fetch all dependent data.
  useEffect(() => {
    // Only fetch when we have at least the role (it can be empty string initially).
    if (currentUserRole) {
      fetchData();
    }
  }, [currentUserRole, currentUserSchoolId]);

  const fetchCurrentUser = async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      const { data: userData } = await supabase
        .from("users")
        .select("role, school_id") // Added school_id here
        .eq("id", user.id)
        .single();
      if (userData) {
        setCurrentUserRole(userData.role);
        setCurrentUserSchoolId(userData.school_id); // Added this line
      }
    }
  };

  const fetchData = async () => {
    setLoading(true);

    // Fetch users - different approach based on role
    let usersData;
    if (currentUserRole === "Super Admin") {
      // Super Admin sees all users
      const { data, error } = await supabase.rpc("get_users_with_details");
      if (error) {
        console.error("Users RPC error:", error);
      }
      usersData = data || [];
    } else {
      // Regular Admin sees only users from their school
      const { data, error } = await supabase
        .from("users")
        .select(
          `
        *,
        ranks(name),
        companies(name),
        platoons(name),
        schools(name),
        addresses(*)
      `
        )
        .eq("school_id", currentUserSchoolId)
        .neq("role", "Super Admin") // Exclude Super Admin
        .neq("role", "Admin"); // Exclude other Admins

      if (error) {
        console.error("Users fetch error:", error);
        usersData = [];
      } else {
        // Transform data to match the RPC response structure
        usersData = data.map((user) => ({
          id: user.id,
          firstname: user.firstname,
          middlename: user.middlename,
          lastname: user.lastname,
          extensionname: user.extensionname,
          email: user.email,
          role: user.role,
          rank_id: user.rank_id,
          rank_name: user.ranks?.name,
          company_id: user.company_id,
          company_name: user.companies?.name,
          platoon_id: user.platoon_id,
          platoon_name: user.platoons?.name,
          school_id: user.school_id,
          school_name: user.schools?.name,
          student_id: user.student_id,
          birthdate: user.birthdate,
          sex: user.sex,
          address_id: user.address_id,
          is_configured: user.is_configured,
          status: user.status,
          can_change_assignment: user.can_change_assignment,
          address_region: user.addresses?.region,
          address_province: user.addresses?.province,
          address_city: user.addresses?.city,
          address_barangay: user.addresses?.barangay,
          address_street: user.addresses?.street,
        }));
      }
    }

    setUsers(usersData);

    // Fetch ranks
    const { data: ranksData, error: ranksError } = await supabase
      .from("ranks")
      .select("*")
      .order("name");
    if (ranksError) {
      console.error("Ranks error:", ranksError);
    }
    setRanks(ranksData || []);

    // Fetch companies - filter by school for regular Admin
    let companiesQuery = supabase.from("companies").select("*").order("name");

    if (currentUserRole !== "Super Admin" && currentUserSchoolId) {
      companiesQuery = companiesQuery.eq("school_id", currentUserSchoolId);
    }

    const { data: companiesData, error: companiesError } = await companiesQuery;
    if (companiesError) {
      console.error("Companies error:", companiesError);
    }
    setCompanies(companiesData || []);

    // Fetch platoons
    const { data: platoonsData, error: platoonsError } = await supabase
      .from("platoons")
      .select("*")
      .order("name");
    if (platoonsError) {
      console.error("Platoons error:", platoonsError);
    }
    setPlatoons(platoonsData || []);

    // Fetch schools - only needed for Super Admin or when we have a valid school id for regular Admin
    try {
      if (currentUserRole === "Super Admin") {
        const { data: schoolsData, error: schoolsError } = await supabase
          .from("schools")
          .select("*")
          .order("name");
        if (schoolsError) {
          console.error("Schools error:", schoolsError);
        }
        setSchools(schoolsData || []);
      } else if (currentUserSchoolId) {
        // For regular Admin, only show their school (guard against null)
        const { data: schoolsData, error: schoolsError } = await supabase
          .from("schools")
          .select("*")
          .eq("id", currentUserSchoolId);
        if (schoolsError) {
          console.error("Schools error:", schoolsError);
        }
        setSchools(schoolsData || []);
      } else {
        // No school id available yet — set empty list and continue; fetchData will be re-run when school id is set
        setSchools([]);
      }
    } catch (err) {
      console.error("Schools fetch unexpected error:", err);
      setSchools([]);
    }

    // Fetch addresses
    const { data: addressesData, error: addressesError } = await supabase
      .from("addresses")
      .select("*");
    if (addressesError) {
      console.error("Addresses error:", addressesError);
    }
    setAddresses(addressesData || []);

    setLoading(false);
  };

  const handleGlobalToggle = async () => {
    setIsTogglingGlobal(true);
    try {
      const newValue = !globalAllowAssignment;

      // Update all students to have the new permission value
      let updateQuery = supabase
        .from("users")
        .update({ can_change_assignment: newValue })
        .eq("role", "Student");

      // If regular Admin, only update students in their school
      if (currentUserRole !== "Super Admin" && currentUserSchoolId) {
        updateQuery = updateQuery.eq("school_id", currentUserSchoolId);
      }

      const { error } = await updateQuery;

      if (error) {
        console.error("Global toggle error:", error);
        alert("Error updating permissions: " + error.message);
        setIsTogglingGlobal(false);
        return;
      }

      setGlobalAllowAssignment(newValue);
      await fetchData();
    } catch (err) {
      console.error("Unexpected error:", err);
      alert("Something went wrong");
    } finally {
      setIsTogglingGlobal(false);
    }
  };

  const openViewModal = (user) => {
    setSelectedUser(user);
    setIsViewModalOpen(true);
  };
  // Add this new method
  const getHeaderText = () => {
    if (currentUserRole === "Super Admin") {
      return "Personnel Accounts (All Schools)";
    } else {
      const currentSchool = schools.find((s) => s.id === currentUserSchoolId);
      return `Personnel Accounts - ${currentSchool?.name || "Your School"}`;
    }
  };
  const openEditModal = (user) => {
    setSelectedUser(user);
    setFormData({
      firstname: user.firstname || "",
      middlename: user.middlename || "",
      lastname: user.lastname || "",
      extensionname: user.extensionname || "",
      email: user.email || "",
      role: user.role || "Student",
      rank_id: user.rank_id || "",
      company_id: user.company_id || "",
      platoon_id: user.platoon_id || "",
      school_id: user.school_id || "",
      student_id: user.student_id || "",
      birthdate: user.birthdate || "",
      sex: user.sex || "",
      address_id: user.address_id || "",
    });
    setIsEditModalOpen(true);
  };

  const openDeleteModal = (user) => {
    setSelectedUser(user);
    setIsDeleteModalOpen(true);
  };

  const closeModals = () => {
    setIsViewModalOpen(false);
    setIsEditModalOpen(false);
    setIsDeleteModalOpen(false);
    setSelectedUser(null);
    setFormData({
      firstname: "",
      middlename: "",
      lastname: "",
      extensionname: "",
      email: "",
      role: "Student",
      rank_id: "",
      company_id: "",
      platoon_id: "",
      school_id: "",
      student_id: "",
      birthdate: "",
      sex: "",
      address_id: "",
    });
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    if (name === "school_id") {
      setFormData((prev) => ({
        ...prev,
        [name]: value,
        company_id: "", // Reset company when school changes
      platoon_id: "", // Reset platoon when school changes
      rank_id: "", // Reset rank when school changes
      }));
    }

    // If company is changed, reset platoon selection
    if (name === "company_id") {
      setFormData((prev) => ({
        ...prev,
        [name]: value,
        platoon_id: "", // Reset platoon when company changes
      }));
    } else {
      setFormData((prev) => ({
        ...prev,
        [name]: value,
      }));
    }
  };

  // Return ranks filtered by the currently selected school in the edit/add form
  const getFilteredRanks = () => {
    if (!formData.school_id) return [];
    return ranks.filter((r) => String(r.school_id) === String(formData.school_id));
  };

  const handleRestore = async () => {
    try {
      const { error } = await supabase
        .from("users")
        .update({ status: "active" })
        .eq("id", selectedUser.id);

      if (error) {
        console.error("Restore error:", error);
        alert("Error restoring user");
      } else {
        setUsers(
          users.map((user) =>
            user.id === selectedUser.id ? { ...user, status: null } : user
          )
        );
        closeModals();
      }
    } catch (error) {
      console.error("Restore error:", error);
      alert("Error restoring user");
    }
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();

    try {
      const { error } = await supabase.rpc("update_user_with_validation", {
        user_id: selectedUser.id,
        firstname: formData.firstname,
        middlename: formData.middlename,
        lastname: formData.lastname,
        extensionname: formData.extensionname,
        email: formData.email,
        role: formData.role,
        rank_id: formData.rank_id || null,
        company_id: formData.company_id || null,
        platoon_id: formData.platoon_id || null,
        school_id: formData.school_id || null,
        student_id: formData.student_id,
        birthdate: formData.birthdate || null,
        sex: formData.sex,
        address_id: formData.address_id || null,
      });

      if (error) {
        console.error("RPC update error:", error);
        alert(error.message || "Error updating user");
        return;
      }

      await fetchData();
      closeModals();
    } catch (err) {
      console.error("Unexpected update error:", err);
      alert("Something went wrong updating user");
    }
  };

  const handleDelete = async () => {
    try {
      // Get current authenticated user to use as archived_by sdsadw
      const {
        data: { user: currentUser },
      } = await supabase.auth.getUser();

      if (!currentUser) {
        alert("Unable to identify current user");
        return;
      }

      // Prepare the user data for archiving
      const archiveData = {
        user_id: selectedUser.id,
        role: selectedUser.role,
        firstname: selectedUser.firstname,
        lastname: selectedUser.lastname,
        middlename: selectedUser.middlename,
        extensionname: selectedUser.extensionname,
        birthdate: selectedUser.birthdate,
        sex: selectedUser.sex,
        rank_id: selectedUser.rank_id,
        school_id: selectedUser.school_id,
        company_id: selectedUser.company_id,
        platoon_id: selectedUser.platoon_id,
        email: selectedUser.email,
        student_id: selectedUser.student_id,
        address_id: selectedUser.address_id,
        archived_by: currentUser.id,
      };

      // Insert into archived_users table
      const { error: insertError } = await supabase
        .from("archived_users")
        .insert([archiveData]);

      if (insertError) {
        console.error("Insert to archive error:", insertError);
        alert("Error archiving user: " + insertError.message);
        return;
      }

      // Update status to archived in users table
      const { error: updateError } = await supabase
        .from("users")
        .update({ status: "archived" })
        .eq("id", selectedUser.id);

      if (updateError) {
        console.error("Archive status update error:", updateError);
        alert("Error updating user status: " + updateError.message);
        return;
      }

      // Update local state
      setUsers(
        users.map((user) =>
          user.id === selectedUser.id ? { ...user, status: "archived" } : user
        )
      );
      closeModals();
      alert("User archived successfully");
    } catch (error) {
      console.error("Archive error:", error);
      alert("Error archiving user");
    }
  };

  const filteredUsers = users.filter((user) => {
    if (user.role === "Admin") return false;
    if (user.role === "Super Admin") return false;
    if (user.status === "archived") return false;

    const fullName = `${user.firstname || ""} ${user.middlename || ""} ${
      user.lastname || ""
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
      ? `${addr.street || ""}, ${addr.barangay}, ${addr.city}, ${
          addr.province
        }`.trim()
      : "N/A";
  };

  // Filter platoons based on selected company
  const getFilteredPlatoons = () => {
    if (!formData.company_id) return [];
    return platoons.filter(
      (p) => String(p.company_id) === String(formData.company_id)
    );
  };

  if (loading) return <p>Loading accounts...</p>;

  return (
    <div className="table-container">
      <div className="table-header">
        <div>
          <h2 className="table-title">{getHeaderText()}</h2>
          <p className="text-sm text-gray-600 mt-1">
            {currentUserRole === "Super Admin"
              ? "Viewing all personnel accounts across all schools"
              : `Viewing personnel accounts from your school only`}
          </p>
        </div>
        <div></div>
        <div className="table-actions">
          <div className="filters-container">
            {/* Global Assignment Toggle */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "10px",
                padding: "10px 16px",
                backgroundColor: globalAllowAssignment ? "#F0FDF4" : "#FEF2F2",
                borderRadius: "8px",
                border: `1px solid ${
                  globalAllowAssignment ? "#86EFAC" : "#FECACA"
                }`,
              }}
            >
              <span
                style={{
                  fontSize: "13px",
                  fontWeight: "600",
                  color: globalAllowAssignment ? "#166534" : "#7F1D1D",
                }}
              >
                Student Assignment Changes:{" "}
                {globalAllowAssignment ? "ENABLED" : "DISABLED"}
              </span>
              <button
                onClick={handleGlobalToggle}
                disabled={isTogglingGlobal}
                style={{
                  padding: "6px 12px",
                  backgroundColor: globalAllowAssignment
                    ? "#059669"
                    : "#DC2626",
                  color: "white",
                  border: "none",
                  borderRadius: "6px",
                  cursor: isTogglingGlobal ? "not-allowed" : "pointer",
                  fontSize: "12px",
                  fontWeight: "600",
                  opacity: isTogglingGlobal ? 0.6 : 1,
                }}
              >
                {isTogglingGlobal
                  ? "Updating..."
                  : globalAllowAssignment
                  ? "Disable"
                  : "Enable"}
              </button>
            </div>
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
              <th className="table-head-cell">Status</th>
              <th className="table-head-cell text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="table-body">
            {filteredUsers.map((user) => (
              <tr key={user.id} className="table-row">
                <td className="table-cell">
                  <div className="text-sm font-medium text-gray-900">
                    {`${user.firstname || ""} ${user.middlename || ""} ${
                      user.lastname || ""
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
                <td className="table-cell">
                  <span
                    className={
                      user.status === "archived"
                        ? "badge-gray"
                        : user.is_configured
                        ? "badge-green"
                        : "badge-red"
                    }
                  >
                    {user.status === "archived"
                      ? "Archived"
                      : user.is_configured
                      ? "Active"
                      : "Inactive"}
                  </span>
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
                      onClick={() => openEditModal(user)}
                      className="action-button"
                      title="Edit"
                    >
                      <Edit2 style={{ height: "1rem", width: "1rem" }} />
                    </button>
                    <button
                      onClick={() => openDeleteModal(user)}
                      className="action-button"
                      title="Archive"
                    >
                      <Archive style={{ height: "1rem", width: "1rem" }} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* View Modal */}
      {isViewModalOpen && selectedUser && (
        <div className="modal-overlay">
          <div className="modal-content modal-large">
            <div className="modal-header">
              <h3 className="modal-title">View User Details</h3>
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
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {isEditModalOpen && selectedUser && (
        <div className="modal-overlay">
          <div className="modal-content modal-large">
            <div className="modal-header">
              <h3 className="modal-title">Edit User</h3>
              <button onClick={closeModals} className="modal-close-button">
                <X style={{ height: "20px", width: "20px" }} />
              </button>
            </div>

            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-field">
                    <label className="form-label">First Name</label>
                    <input
                      type="text"
                      name="firstname"
                      value={formData.firstname}
                      onChange={handleInputChange}
                      className="form-input"
                    />
                  </div>

                  <div className="form-field">
                    <label className="form-label">Middle Name</label>
                    <input
                      type="text"
                      name="middlename"
                      value={formData.middlename}
                      onChange={handleInputChange}
                      className="form-input"
                    />
                  </div>

                  <div className="form-field">
                    <label className="form-label">Last Name</label>
                    <input
                      type="text"
                      name="lastname"
                      value={formData.lastname}
                      onChange={handleInputChange}
                      className="form-input"
                    />
                  </div>

                  <div className="form-field">
                    <label className="form-label">Extension Name</label>
                    <input
                      type="text"
                      name="extensionname"
                      value={formData.extensionname}
                      onChange={handleInputChange}
                      className="form-input"
                    />
                  </div>

                  <div className="form-field">
                    <label className="form-label">Email</label>
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      className="form-input"
                    />
                  </div>

                  <div className="form-field">
                    <label className="form-label">Student ID</label>
                    <input
                      type="text"
                      name="student_id"
                      value={formData.student_id}
                      onChange={handleInputChange}
                      className="form-input"
                    />
                  </div>

                  <div className="form-field">
                    <label className="form-label">Role</label>
                    <select
                      name="role"
                      value={formData.role}
                      onChange={handleInputChange}
                      className="form-select"
                    >
                      <option value="Student">Student</option>
                      <option value="Instructor">Instructor</option>
                      {currentUserRole === "Super Admin" && (
                        <option value="Admin">Admin</option>
                      )}
                    </select>
                  </div>

                  <div className="form-field">
                    <label className="form-label">Rank</label>
                    <select
                      name="rank_id"
                      value={formData.rank_id}
                      onChange={handleInputChange}
                      className="form-select"
                      disabled={!formData.school_id}
                    >
                      <option value="">Select Rank</option>
                      {getFilteredRanks().map((rank) => (
                        <option key={rank.id} value={rank.id}>
                          {rank.name}
                        </option>
                      ))}
                    </select>
                    {!formData.school_id && (
                      <p className="text-xs text-gray-500 mt-1">Please select a school first</p>
                    )}
                  </div>

                  {/* School Selection */}
                  <div className="form-field">
                    <label className="form-label">School</label>
                    <select
                      name="school_id"
                      value={formData.school_id}
                      onChange={handleInputChange}
                      className="form-select"
                    >
                      <option value="">Select School</option>
                      {schools.map((school) => (
                        <option key={school.id} value={school.id}>
                          {school.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Company Selection - Filtered by School */}
                  <div className="form-field">
                    <label className="form-label">Company</label>
                    <select
                      name="company_id"
                      value={formData.company_id}
                      onChange={handleInputChange}
                      className="form-select"
                      disabled={!formData.school_id}
                    >
                      <option value="">Select Company</option>
                      {companies
                        .filter(
                          (company) =>
                            String(company.school_id) ===
                            String(formData.school_id)
                        )
                        .map((company) => (
                          <option key={company.id} value={company.id}>
                            {company.name}
                          </option>
                        ))}
                    </select>
                    {!formData.school_id && (
                      <p className="text-xs text-gray-500 mt-1">
                        Please select a school first
                      </p>
                    )}
                  </div>

                  {/* Platoon Selection - Filtered by Company */}
                  <div className="form-field">
                    <label className="form-label">Platoon</label>
                    <select
                      name="platoon_id"
                      value={formData.platoon_id}
                      onChange={handleInputChange}
                      className="form-select"
                      disabled={!formData.company_id}
                    >
                      <option value="">Select Platoon</option>
                      {platoons
                        .filter(
                          (platoon) =>
                            String(platoon.company_id) ===
                            String(formData.company_id)
                        )
                        .map((platoon) => (
                          <option key={platoon.id} value={platoon.id}>
                            {platoon.name}
                          </option>
                        ))}
                    </select>
                    {!formData.company_id && (
                      <p className="text-xs text-gray-500 mt-1">
                        Please select a company first
                      </p>
                    )}
                  </div>

                  <div className="form-field">
                    <label className="form-label">Birth Date</label>
                    <input
                      type="date"
                      name="birthdate"
                      value={formData.birthdate}
                      onChange={handleInputChange}
                      className="form-input"
                    />
                  </div>

                  <div className="form-field">
                    <label className="form-label">Sex</label>
                    <select
                      name="sex"
                      value={formData.sex}
                      onChange={handleInputChange}
                      className="form-select"
                    >
                      <option value="">Select Sex</option>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                    </select>
                  </div>

                  <div className="form-field">
                    <label className="form-label">Address</label>
                    <div className="form-display">
                      {getAddress(selectedUser.address_id)}
                    </div>
                  </div>
                </div>
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  onClick={closeModals}
                  className="modal-cancel"
                >
                  Cancel
                </button>
                <button type="submit" className="modal-submit">
                  Update User
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Delete Confirmation Modal */}
      {isDeleteModalOpen && selectedUser && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Confirm Archive</h3>
              <button onClick={closeModals} className="modal-close-button">
                <X style={{ height: "20px", width: "20px" }} />
              </button>
            </div>

            <div className="modal-body">
              <p className="confirmation-text">
                Are you sure you want to archive the account for{" "}
                <strong>
                  {`${selectedUser.firstname || ""} ${
                    selectedUser.middlename || ""
                  } ${selectedUser.lastname || ""}`.trim()}
                </strong>
                ? This will change their status to archived and they will no
                longer appear in the active users list.
              </p>
            </div>

            <div className="modal-actions">
              {selectedUser.status === "archived" && (
                <button
                  type="button"
                  onClick={handleRestore}
                  className="modal-restore"
                >
                  Restore Account
                </button>
              )}
              <button
                type="button"
                onClick={closeModals}
                className="modal-cancel"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
                className="modal-submit"
              >
                Archive User
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Accounts;
