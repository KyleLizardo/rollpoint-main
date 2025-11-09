import React, { useEffect, useState } from "react";
import { Plus, Search, Edit2, Trash2, X } from "lucide-react";
import "./Admin.css";
import { supabase } from "../supabaseClient";

const Ranks = () => {
  const [ranks, setRanks] = useState([]);
  const [schools, setSchools] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [currentUserRole, setCurrentUserRole] = useState("");
  const [currentUserSchoolId, setCurrentUserSchoolId] = useState(null);
  const [selectedSchoolId, setSelectedSchoolId] = useState("");

  // Modal states
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [selectedRank, setSelectedRank] = useState(null);

  // Form states
  const [formData, setFormData] = useState({
    name: "",
    school_id: "",
  });

  useEffect(() => {
    fetchCurrentUser();
  }, []);

  useEffect(() => {
    if (currentUserRole !== null) {
      // fetchData depends also on selectedSchoolId so include it via effect below
      fetchData();
    }
  }, [currentUserRole, currentUserSchoolId]);

  // If selectedSchoolId changes (for Super Admin selection), re-fetch ranks
  useEffect(() => {
    if (currentUserRole) {
      fetchData();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedSchoolId]);

  const fetchCurrentUser = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const { data: userData } = await supabase
        .from('users')
        .select('role, school_id')
        .eq('id', user.id)
        .single();
      if (userData) {
        setCurrentUserRole(userData.role);
        setCurrentUserSchoolId(userData.school_id);
      }
    }
  };

  const fetchData = async () => {
    setLoading(true);

    // Fetch schools based on role
    if (currentUserRole === "Super Admin") {
      const { data: schoolsData, error: schoolsError } = await supabase
        .from('schools')
        .select('*')
        .order('name');
      if (schoolsError) {
        console.error("Schools error:", schoolsError);
      }
      setSchools(schoolsData || []);
    } else if (currentUserSchoolId) {
      const { data: schoolsData, error: schoolsError } = await supabase
        .from('schools')
        .select('*')
        .eq('id', currentUserSchoolId);
      if (schoolsError) {
        console.error("Schools error:", schoolsError);
      }
      setSchools(schoolsData || []);
    }

    // Fetch ranks based on role / selected school
    let ranksQuery = supabase.from("ranks").select("*, schools(name)").order("name");

    // Priority: if a selectedSchoolId is set (from dropdown), use it
    if (selectedSchoolId) {
      ranksQuery = ranksQuery.eq('school_id', selectedSchoolId);
    } else if (currentUserRole !== "Super Admin" && currentUserSchoolId) {
      // For regular admins, default to their school
      ranksQuery = ranksQuery.eq('school_id', currentUserSchoolId);
    }

    const { data, error } = await ranksQuery;

    if (error) {
      console.error("Ranks error:", error);
    } else {
      setRanks(data || []);
    }
    setLoading(false);
  };

  // Keep selectedSchoolId in sync with current user's school for non-super-admins
  useEffect(() => {
    if (currentUserRole) {
      if (currentUserRole !== 'Super Admin' && currentUserSchoolId) {
        setSelectedSchoolId(String(currentUserSchoolId));
      } else if (currentUserRole === 'Super Admin') {
        // default to empty (meaning all schools)
        setSelectedSchoolId("");
      }
    }
  }, [currentUserRole, currentUserSchoolId]);

  const openAddModal = () => {
    // Set default school for regular admins
    const defaultSchoolId = currentUserRole !== "Super Admin" ? currentUserSchoolId : "";
    
    setFormData({ 
      name: "",
      school_id: defaultSchoolId
    });
    setIsAddModalOpen(true);
  };

  const openEditModal = (rank) => {
    setSelectedRank(rank);
    setFormData({
      name: rank.name || "",
      school_id: rank.school_id || "",
    });
    setIsEditModalOpen(true);
  };

  const openDeleteModal = (rank) => {
    setSelectedRank(rank);
    setIsDeleteModalOpen(true);
  };

  const closeModals = () => {
    setIsAddModalOpen(false);
    setIsEditModalOpen(false);
    setIsDeleteModalOpen(false);
    setSelectedRank(null);
    setFormData({ 
      name: "",
      school_id: ""
    });
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleAddSubmit = async (e) => {
    e.preventDefault();

    if (!formData.name.trim()) {
      alert("Rank name is required");
      return;
    }

    if (!formData.school_id) {
      alert("School is required");
      return;
    }

    try {
      const { data, error } = await supabase
        .from("ranks")
        .insert([formData])
        .select();

      if (error) {
        console.error("Insert error:", error);
        alert("Error adding rank: " + error.message);
      } else {
        setRanks([...ranks, ...data]);
        closeModals();
        alert("Rank added successfully!");
      }
    } catch (error) {
      console.error("Insert error:", error);
      alert("Error adding rank");
    }
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();

    if (!formData.name.trim()) {
      alert("Rank name is required");
      return;
    }

    if (!formData.school_id) {
      alert("School is required");
      return;
    }

    try {
      const { error } = await supabase
        .from("ranks")
        .update(formData)
        .eq("id", selectedRank.id);

      if (error) {
        console.error("Update error:", error);
        alert("Error updating rank: " + error.message);
      } else {
        setRanks(
          ranks.map((rank) =>
            rank.id === selectedRank.id ? { ...rank, ...formData } : rank
          )
        );
        closeModals();
        alert("Rank updated successfully!");
      }
    } catch (error) {
      console.error("Update error:", error);
      alert("Error updating rank");
    }
  };

  const handleDelete = async () => {
    try {
      const { error } = await supabase
        .from("ranks")
        .delete()
        .eq("id", selectedRank.id);

      if (error) {
        console.error("Delete error:", error);
        alert("Error deleting rank. It may be in use by users.");
      } else {
        setRanks(ranks.filter((rank) => rank.id !== selectedRank.id));
        closeModals();
        alert("Rank deleted successfully!");
      }
    } catch (error) {
      console.error("Delete error:", error);
      alert("Error deleting rank. It may be in use by users.");
    }
  };

  const filteredRanks = ranks.filter((rank) =>
    rank.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getSchoolName = (schoolId) => {
    const school = schools.find(s => s.id === schoolId);
    return school?.name || "N/A";
  };

  const getHeaderText = () => {
    if (currentUserRole === "Super Admin") {
      return "All Ranks";
    } else {
      const currentSchool = schools.find(s => s.id === currentUserSchoolId);
      return `Ranks Management`;
    }
  };

  if (loading) return <p>Loading ranks...</p>;

  return (
    <div className="table-container">
      <div className="table-header">
        <div>
          <h2 className="table-title">{getHeaderText()}</h2>
          <p className="text-sm text-gray-600 mt-1">
            {currentUserRole === "Super Admin" 
              ? "Viewing all ranks across all schools"
              : "Viewing ranks from your school only"}
          </p>
        </div>
        <div className="table-actions">
          <div className="search-container">
            <Search className="search-icon" />
            <input
              type="text"
              placeholder="Search ranks..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="search-input"
            />
          </div>

          <div style={{ marginLeft: 12 }}>
            <select
              value={selectedSchoolId}
              onChange={(e) => setSelectedSchoolId(e.target.value)}
              className="filter-select"
              disabled={currentUserRole !== 'Super Admin'}
            >
              <option value="">All Schools</option>
              {schools.map((school) => (
                <option key={school.id} value={school.id}>
                  {school.name}
                </option>
              ))}
            </select>
          </div>

          <button onClick={openAddModal} className="add-button">
            <Plus style={{ height: "1rem", width: "1rem" }} />
            Add Rank
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="table">
          <thead className="table-head">
            <tr>
              <th className="table-head-cell">ID</th>
              <th className="table-head-cell">Rank Name</th>
              {currentUserRole === "Super Admin" && (
                <th className="table-head-cell">School</th>
              )}
              <th className="table-head-cell text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="table-body">
            {filteredRanks.map((rank) => (
              <tr key={rank.id} className="table-row">
                <td className="table-cell text-sm text-gray-900">
                  {rank.id}
                </td>
                <td className="table-cell">
                  <div className="text-sm font-medium text-gray-900">
                    {rank.name}
                  </div>
                </td>
                {currentUserRole === "Super Admin" && (
                  <td className="table-cell text-sm text-gray-900">
                    {getSchoolName(rank.school_id)}
                  </td>
                )}
                <td className="table-cell text-right text-sm font-medium">
                  <div className="action-buttons">
                    <button
                      onClick={() => openEditModal(rank)}
                      className="action-button"
                      title="Edit"
                    >
                      <Edit2 style={{ height: "1rem", width: "1rem" }} />
                    </button>
                    <button
                      onClick={() => openDeleteModal(rank)}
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

      {/* Add Modal */}
      {isAddModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Add New Rank</h3>
              <button onClick={closeModals} className="modal-close-button">
                <X style={{ height: "20px", width: "20px" }} />
              </button>
            </div>

            <form onSubmit={handleAddSubmit}>
              <div className="modal-body">
                <div className="form-field">
                  <label className="form-label">Rank Name *</label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    className="form-input"
                    required
                  />
                </div>
                
                {/* School Selection - Only for Super Admin */}
                {currentUserRole === "Super Admin" ? (
                  <div className="form-field">
                    <label className="form-label">School *</label>
                    <select
                      name="school_id"
                      value={formData.school_id}
                      onChange={handleInputChange}
                      className="form-select"
                      required
                    >
                      <option value="">Select School</option>
                      {schools.map((school) => (
                        <option key={school.id} value={school.id}>
                          {school.name}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <input type="hidden" name="school_id" value={formData.school_id} />
                )}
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
                  Add Rank
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {isEditModalOpen && selectedRank && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Edit Rank</h3>
              <button onClick={closeModals} className="modal-close-button">
                <X style={{ height: "20px", width: "20px" }} />
              </button>
            </div>

            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-field">
                  <label className="form-label">Rank Name *</label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    className="form-input"
                    required
                  />
                </div>
                
                {/* School Selection - Only for Super Admin */}
                {currentUserRole === "Super Admin" ? (
                  <div className="form-field">
                    <label className="form-label">School *</label>
                    <select
                      name="school_id"
                      value={formData.school_id}
                      onChange={handleInputChange}
                      className="form-select"
                      required
                    >
                      <option value="">Select School</option>
                      {schools.map((school) => (
                        <option key={school.id} value={school.id}>
                          {school.name}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <input type="hidden" name="school_id" value={formData.school_id} />
                )}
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
                  Update Rank
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal remains the same */}
      {isDeleteModalOpen && selectedRank && (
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
                Are you sure you want to delete the rank{" "}
                <strong>{selectedRank.name}</strong>? This action cannot be
                undone and may affect users assigned to this rank.
              </p>
            </div>

            <div className="modal-actions">
              <button onClick={closeModals} className="modal-cancel">
                Cancel
              </button>
              <button onClick={handleDelete} className="modal-delete">
                Delete Rank
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Ranks;