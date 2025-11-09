import React, { useEffect, useState } from "react";
import { Plus, Search, Edit2, Trash2, X, Users, Filter } from "lucide-react";
import "./Admin.css";
import { supabase } from "../supabaseClient";

const Companies = () => {
  const [companies, setCompanies] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState(null);
  const [userSchoolId, setUserSchoolId] = useState(null);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [schools, setSchools] = useState([]);
  const [selectedSchoolFilter, setSelectedSchoolFilter] = useState(null);

  // Modal states
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [selectedCompany, setSelectedCompany] = useState(null);

  // Form states
  const [formData, setFormData] = useState({
    name: "",
  });

  // Platoon management states
  const [companyPlatoons, setCompanyPlatoons] = useState([]);
  const [newPlatoonName, setNewPlatoonName] = useState("");

  useEffect(() => {
    initializeUser();
  }, []);

  useEffect(() => {
    if (userSchoolId !== null || isSuperAdmin) {
      fetchCompanies();
      if (isSuperAdmin) {
        fetchSchools();
      }
    }
  }, [userSchoolId, isSuperAdmin, selectedSchoolFilter]);

  const initializeUser = async () => {
    try {
      const { data: { user }, error } = await supabase.auth.getUser();
      
      if (error || !user) {
        console.error("Auth error:", error);
        setLoading(false);
        return;
      }

      setCurrentUser(user);

      // Fetch user details from users table
      const { data: userData, error: userError } = await supabase
        .from("users")
        .select("school_id, role")
        .eq("id", user.id)
        .single();

      if (userError) {
        console.error("User fetch error:", userError);
        setLoading(false);
        return;
      }

      const isSuperAdminUser = userData.role === "Super Admin";
      setIsSuperAdmin(isSuperAdminUser);
      
      // Set school_id: SuperAdmin can see all (null), Admin sees their school
      setUserSchoolId(isSuperAdminUser ? null : userData.school_id);
    } catch (error) {
      console.error("Initialize user error:", error);
      setLoading(false);
    }
  };

  const fetchSchools = async () => {
    try {
      const { data, error } = await supabase
        .from("schools")
        .select("id, name")
        .order("name");

      if (error) {
        console.error("Fetch schools error:", error);
      } else {
        setSchools(data || []);
      }
    } catch (error) {
      console.error("Fetch schools error:", error);
    }
  };

  const fetchCompanies = async () => {
    setLoading(true);
    try {
      // For Super Admin, use selected school filter, for others use their school ID
      const schoolIdToFetch = isSuperAdmin ? selectedSchoolFilter : userSchoolId;

      const { data, error } = await supabase.rpc(
        "get_companies_with_platoons_by_school",
        { p_school_id: schoolIdToFetch }
      );

      if (error) {
        console.error("RPC error:", error);
        setLoading(false);
        return;
      }

      // Group rows by company_id
      const grouped = data.reduce((acc, row) => {
        if (!acc[row.company_id]) {
          acc[row.company_id] = {
            id: row.company_id,
            name: row.company_name,
            school_id: row.school_id,
            school_name: row.school_name,
            platoons: [],
          };
        }
        if (row.platoon_id) {
          acc[row.company_id].platoons.push({
            id: row.platoon_id,
            name: row.platoon_name,
          });
        }
        return acc;
      }, {});

      setCompanies(Object.values(grouped));
    } catch (error) {
      console.error("Fetch companies error:", error);
    }
    setLoading(false);
  };

  const fetchCompanyPlatoons = async (companyId) => {
    const { data, error } = await supabase
      .from("platoons")
      .select("*")
      .eq("company_id", companyId)
      .order("name");

    if (error) {
      console.error("Platoons error:", error);
    } else {
      setCompanyPlatoons(data || []);
    }
  };

  const openAddModal = () => {
    setFormData({ name: "" });
    setCompanyPlatoons([]);
    setNewPlatoonName("");
    setIsAddModalOpen(true);
  };

  const openEditModal = async (company) => {
    // Check if user has permission to edit this company
    if (!isSuperAdmin && company.school_id !== userSchoolId) {
      alert("You don't have permission to edit this company");
      return;
    }

    setSelectedCompany(company);
    setFormData({
      name: company.name || "",
    });
    await fetchCompanyPlatoons(company.id);
    setNewPlatoonName("");
    setIsEditModalOpen(true);
  };

  const openDeleteModal = (company) => {
    // Check if user has permission to delete this company
    if (!isSuperAdmin && company.school_id !== userSchoolId) {
      alert("You don't have permission to delete this company");
      return;
    }

    setSelectedCompany(company);
    setIsDeleteModalOpen(true);
  };

  const closeModals = () => {
    setIsAddModalOpen(false);
    setIsEditModalOpen(false);
    setIsDeleteModalOpen(false);
    setSelectedCompany(null);
    setFormData({ name: "" });
    setCompanyPlatoons([]);
    setNewPlatoonName("");
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSchoolFilterChange = (e) => {
    const value = e.target.value;
    setSelectedSchoolFilter(value === "all" ? null : parseInt(value));
  };

  const handleAddPlatoon = async () => {
    if (!newPlatoonName.trim()) {
      alert("Platoon name is required");
      return;
    }

    if (selectedCompany) {
      // Adding to existing company
      try {
        const { data, error } = await supabase
          .from("platoons")
          .insert([{ name: newPlatoonName, company_id: selectedCompany.id }])
          .select();

        if (error) {
          console.error("Insert platoon error:", error);
          alert("Error adding platoon");
        } else {
          setCompanyPlatoons([...companyPlatoons, ...data]);
          setNewPlatoonName("");
        }
      } catch (error) {
        console.error("Insert platoon error:", error);
        alert("Error adding platoon");
      }
    } else {
      // Adding to new company (temporary list)
      const tempPlatoon = {
        id: `temp_${Date.now()}`,
        name: newPlatoonName,
        isTemp: true,
      };
      setCompanyPlatoons([...companyPlatoons, tempPlatoon]);
      setNewPlatoonName("");
    }
  };

  const handleRemovePlatoon = async (platoonId, isTemp = false) => {
    if (isTemp) {
      setCompanyPlatoons(companyPlatoons.filter((p) => p.id !== platoonId));
    } else {
      try {
        const { error } = await supabase
          .from("platoons")
          .delete()
          .eq("id", platoonId);

        if (error) {
          console.error("Delete platoon error:", error);
          alert("Error deleting platoon. It may be in use by users.");
        } else {
          setCompanyPlatoons(companyPlatoons.filter((p) => p.id !== platoonId));
        }
      } catch (error) {
        console.error("Delete platoon error:", error);
        alert("Error deleting platoon. It may be in use by users.");
      }
    }
  };

  const handleAddSubmit = async (e) => {
    e.preventDefault();

    if (!formData.name.trim()) {
      alert("Company name is required");
      return;
    }

    try {
      // For Super Admin, use selected school filter or default to first school
      // For regular admin, use their school ID
      let schoolId;
      if (isSuperAdmin) {
        schoolId = selectedSchoolFilter || (schools.length > 0 ? schools[0].id : 1);
      } else {
        schoolId = userSchoolId;
      }

      const { data: companyData, error: companyError } = await supabase
        .from("companies")
        .insert([{ name: formData.name, school_id: schoolId }])
        .select();

      if (companyError) {
        console.error("Insert company error:", companyError);
        alert("Error adding company: " + companyError.message);
        return;
      }

      const newCompany = companyData[0];

      // Add temporary platoons to the new company
      if (companyPlatoons.length > 0) {
        const platoonsToInsert = companyPlatoons.map((platoon) => ({
          name: platoon.name,
          company_id: newCompany.id,
        }));

        const { error: platoonsError } = await supabase
          .from("platoons")
          .insert(platoonsToInsert);

        if (platoonsError) {
          console.error("Insert platoons error:", platoonsError);
          alert("Company added but some platoons failed to add");
        }
      }

      await fetchCompanies();
      closeModals();
      alert("Company added successfully!");
    } catch (error) {
      console.error("Insert error:", error);
      alert("Error adding company");
    }
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();

    try {
      const { data, error } = await supabase.rpc(
        "update_company_with_platoons_v2",
        {
          p_company_id: selectedCompany.id,
          p_company_name: formData.name,
          p_platoons: JSON.stringify(
            companyPlatoons.map((p) => ({
              id: p.id?.toString(),
              name: p.name,
            }))
          ),
          p_school_id: userSchoolId,
        }
      );

      if (error) {
        console.error("RPC update error:", error);
        alert("Error updating company");
        return;
      }

      await fetchCompanies();
      closeModals();
      alert("Company updated successfully!");
    } catch (err) {
      console.error("Unexpected error:", err);
      alert("Error updating company");
    }
  };

  const handleDelete = async () => {
    try {
      const { error } = await supabase
        .from("companies")
        .delete()
        .eq("id", selectedCompany.id)
        .eq("school_id", selectedCompany.school_id);

      if (error) {
        console.error("Delete error:", error);
        alert("Error deleting company. It may be in use by users or have platoons.");
      } else {
        setCompanies(
          companies.filter((company) => company.id !== selectedCompany.id)
        );
        closeModals();
        alert("Company deleted successfully!");
      }
    } catch (error) {
      console.error("Delete error:", error);
      alert("Error deleting company. It may be in use by users or have platoons.");
    }
  };

  const filteredCompanies = companies.filter((company) =>
    company.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) return <p>Loading companies...</p>;

  return (
    <div className="table-container">
      <div className="table-header">
        <div>
          <h2 className="table-title">Companies Management</h2>
          <p className="text-sm text-gray-600 mt-1">
            {isSuperAdmin
              ? selectedSchoolFilter 
                ? `Viewing companies from: ${schools.find(s => s.id === selectedSchoolFilter)?.name || 'Selected School'}`
                : "Viewing all companies from all schools"
              : `Viewing companies from: ${companies[0]?.school_name || 'Your School'}`}
          </p>
        </div>
        <div className="table-actions">
          <div className="search-container">
            <Search className="search-icon" />
            <input
              type="text"
              placeholder="Search companies..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="search-input"
            />
          </div>

          {/* School Filter for Super Admin */}
          {isSuperAdmin && (
            <div className="flex items-center gap-2">
              <select
                value={selectedSchoolFilter || "all"}
                onChange={handleSchoolFilterChange}
                className="form-input text-sm"
                style={{ minWidth: "150px" }}
              >
                <option value="all">All Schools</option>
                {schools.map((school) => (
                  <option key={school.id} value={school.id}>
                    {school.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <button onClick={openAddModal} className="add-button">
            <Plus style={{ height: "1rem", width: "1rem" }} />
            Add Company
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="table">
          <thead className="table-head">
            <tr>
              <th className="table-head-cell">ID</th>
              <th className="table-head-cell">Company Name</th>
              {isSuperAdmin && <th className="table-head-cell">School Name</th>}
              <th className="table-head-cell">Platoons</th>
              <th className="table-head-cell text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="table-body">
            {filteredCompanies.map((company) => (
              <tr key={company.id} className="table-row">
                <td className="table-cell text-sm text-gray-900">
                  {company.id}
                </td>
                <td className="table-cell">
                  <div className="text-sm font-medium text-gray-900">
                    {company.name}
                  </div>
                </td>
                {isSuperAdmin && (
                  <td className="table-cell text-sm text-gray-600">
                    {company.school_name}
                  </td>
                )}
                <td className="table-cell">
                  <div className="flex items-center gap-1 text-sm text-gray-600">
                    <Users style={{ height: "1rem", width: "1rem" }} />
                    <span>{company.platoons?.length || 0} platoons</span>
                  </div>
                  {company.platoons && company.platoons.length > 0 && (
                    <div className="text-xs text-gray-500 mt-1">
                      {company.platoons.map((p) => p.name).join(", ")}
                    </div>
                  )}
                </td>
                <td className="table-cell text-right text-sm font-medium">
                  <div className="action-buttons">
                    <button
                      onClick={() => openEditModal(company)}
                      className="action-button"
                      title="Edit"
                    >
                      <Edit2 style={{ height: "1rem", width: "1rem" }} />
                    </button>
                    <button
                      onClick={() => openDeleteModal(company)}
                      className="delete-button"
                      title="Delete"
                    >
                      <Trash2 style={{ height: "1rem", width: "1rem" }} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Rest of your modals remain the same */}
      {/* Add Modal */}
      {isAddModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: "600px" }}>
            <div className="modal-header">
              <h3 className="modal-title">Add New Company</h3>
              <button onClick={closeModals} className="modal-close-button">
                <X style={{ height: "20px", width: "20px" }} />
              </button>
            </div>

            <form onSubmit={handleAddSubmit}>
              <div className="modal-body">
                {isSuperAdmin && (
                  <div className="form-field">
                    <label className="form-label">School</label>
                    <select
                      value={selectedSchoolFilter || (schools.length > 0 ? schools[0].id : "")}
                      onChange={(e) => setSelectedSchoolFilter(parseInt(e.target.value))}
                      className="form-input"
                      required
                    >
                      {schools.map((school) => (
                        <option key={school.id} value={school.id}>
                          {school.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                <div className="form-field">
                  <label className="form-label">Company Name *</label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    className="form-input"
                    required
                  />
                </div>

                <div className="form-field">
                  <label className="form-label">Platoons</label>
                  <div className="flex gap-2 mb-2">
                    <input
                      type="text"
                      placeholder="Enter platoon name"
                      value={newPlatoonName}
                      onChange={(e) => setNewPlatoonName(e.target.value)}
                      className="form-input flex-1"
                      onKeyPress={(e) =>
                        e.key === "Enter" &&
                        (e.preventDefault(), handleAddPlatoon())
                      }
                    />
                    <button
                      type="button"
                      onClick={handleAddPlatoon}
                      className="action-button px-3"
                    >
                      <Plus style={{ height: "1rem", width: "1rem" }} />
                    </button>
                  </div>

                  {companyPlatoons.length > 0 && (
                    <div className="border rounded p-2 max-h-32 overflow-y-auto">
                      {companyPlatoons.map((platoon) => (
                        <div
                          key={platoon.id}
                          className="flex items-center justify-between py-1"
                        >
                          <span className="text-sm">{platoon.name}</span>
                          <button
                            type="button"
                            onClick={() =>
                              handleRemovePlatoon(platoon.id, platoon.isTemp)
                            }
                            className="text-red-600 hover:text-red-800"
                          >
                            <X
                              style={{
                                height: "0.875rem",
                                width: "0.875rem",
                              }}
                            />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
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
                  Add Company
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {isEditModalOpen && selectedCompany && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: "600px" }}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Company</h3>
              <button onClick={closeModals} className="modal-close-button">
                <X style={{ height: "20px", width: "20px" }} />
              </button>
            </div>

            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-field">
                  <label className="form-label">Company Name *</label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    className="form-input"
                    required
                  />
                </div>

                <div className="form-field">
                  <label className="form-label">Manage Platoons</label>
                  <div className="rawr2">
                    <input
                      type="text"
                      placeholder="Enter platoon name"
                      value={newPlatoonName}
                      onChange={(e) => setNewPlatoonName(e.target.value)}
                      className="form-input flex-1"
                      onKeyPress={(e) =>
                        e.key === "Enter" &&
                        (e.preventDefault(), handleAddPlatoon())
                      }
                    />
                    <button
                      type="button"
                      onClick={handleAddPlatoon}
                      className="button1"
                    >
                      <Plus style={{ height: "1rem", width: "1rem" }} />
                    </button>
                  </div>
                  <label className="form-label">Platoons</label>

                  {companyPlatoons.length > 0 && (
                    <div className="border rounded p-2 max-h-40 overflow-y-auto">
                      {companyPlatoons.map((platoon) => (
                        <div key={platoon.id} className="rawr1">
                          <span className="text-sm">• {platoon.name}</span>
                          <button
                            type="button"
                            onClick={() => handleRemovePlatoon(platoon.id)}
                            className="delete-button1"
                            title="Delete platoon"
                          >
                            <Trash2
                              style={{
                                height: "0.875rem",
                                width: "0.875rem",
                              }}
                            />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {companyPlatoons.length === 0 && (
                    <p className="text-sm text-gray-500 italic">
                      No platoons assigned to this company
                    </p>
                  )}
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
                  Update Company
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {isDeleteModalOpen && selectedCompany && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Confirm Delete</h3>
              <button onClick={closeModals} className="modal-close-button">
                <X style={{ height: "20px", width: "20px" }} />
              </button>
            </div>

            <div className="modal-body">
              <p className="confirmation-text">
                Are you sure you want to delete the company{" "}
                <strong>{selectedCompany.name}</strong>? This action cannot be
                undone and will also delete all associated platoons and may
                affect users assigned to this company.
              </p>
              {selectedCompany.platoons &&
                selectedCompany.platoons.length > 0 && (
                  <div className="mt-2 p-2 bg-yellow-50 border border-yellow-200 rounded">
                    <p className="text-sm text-yellow-800">
                      <strong>Warning:</strong> This will also delete{" "}
                      {selectedCompany.platoons.length} platoon(s):{" "}
                      {selectedCompany.platoons
                        .map((p) => p.name)
                        .join(", ")}
                    </p>
                  </div>
                )}
            </div>

            <div className="modal-actions">
              <button onClick={closeModals} className="modal-cancel">
                Cancel
              </button>
              <button onClick={handleDelete} className="modal-delete">
                Delete Company
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Companies;