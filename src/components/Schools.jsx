import React, { useEffect, useState } from "react";
import { Plus, Search, Edit2, Trash2, X } from "lucide-react";
import "./Admin.css";
import { supabase } from "../supabaseClient";

const Schools = () => {
  const [schools, setSchools] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);

  // Modal states
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [selectedSchool, setSelectedSchool] = useState(null);

  // Form states
  const [formData, setFormData] = useState({
    name: "",
  });

  useEffect(() => {
    fetchSchools();
  }, []);

  const fetchSchools = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("schools")
      .select("*")
      .order("name");

    if (error) {
      console.error("Schools error:", error);
    } else {
      setSchools(data || []);
    }
    setLoading(false);
  };

  const openAddModal = () => {
    setFormData({ name: "" });
    setIsAddModalOpen(true);
  };

  const openEditModal = (school) => {
    setSelectedSchool(school);
    setFormData({
      name: school.name || "",
    });
    setIsEditModalOpen(true);
  };

  const openDeleteModal = (school) => {
    setSelectedSchool(school);
    setIsDeleteModalOpen(true);
  };

  const closeModals = () => {
    setIsAddModalOpen(false);
    setIsEditModalOpen(false);
    setIsDeleteModalOpen(false);
    setSelectedSchool(null);
    setFormData({ name: "" });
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
      alert("School name is required");
      return;
    }

    try {
      const { data, error } = await supabase
        .from("schools")
        .insert([formData])
        .select();

      if (error) {
        console.error("Insert error:", error);
        alert("Error adding school");
      } else {
        setSchools([...schools, ...data]);
        closeModals();
        alert("School added successfully!");
      }
    } catch (error) {
      console.error("Insert error:", error);
      alert("Error adding school");
    }
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();

    if (!formData.name.trim()) {
      alert("School name is required");
      return;
    }

    try {
      const { error } = await supabase
        .from("schools")
        .update(formData)
        .eq("id", selectedSchool.id);

      if (error) {
        console.error("Update error:", error);
        alert("Error updating school");
      } else {
        setSchools(
          schools.map((school) =>
            school.id === selectedSchool.id ? { ...school, ...formData } : school
          )
        );
        closeModals();
        alert("School updated successfully!");
      }
    } catch (error) {
      console.error("Update error:", error);
      alert("Error updating school");
    }
  };

  const handleDelete = async () => {
    try {
      const { error } = await supabase
        .from("schools")
        .delete()
        .eq("id", selectedSchool.id);

      if (error) {
        console.error("Delete error:", error);
        alert("Error deleting school. It may be in use by users.");
      } else {
        setSchools(schools.filter((school) => school.id !== selectedSchool.id));
        closeModals();
        alert("School deleted successfully!");
      }
    } catch (error) {
      console.error("Delete error:", error);
      alert("Error deleting school. It may be in use by users.");
    }
  };

  const filteredSchools = schools.filter((school) =>
    school.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) return <p>Loading schools...</p>;

  return (
    <div className="table-container">
      <div className="table-header">
        <h2 className="table-title">Schools Management</h2>
        <div className="table-actions">
          <div className="search-container">
            <Search className="search-icon" />
            <input
              type="text"
              placeholder="Search schools..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="search-input"
            />
          </div>

          <button onClick={openAddModal} className="add-button">
            <Plus style={{ height: "1rem", width: "1rem" }} />
            Add School
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="table">
          <thead className="table-head">
            <tr>
              <th className="table-head-cell">ID</th>
              <th className="table-head-cell">School Name</th>
              <th className="table-head-cell text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="table-body">
            {filteredSchools.map((school) => (
              <tr key={school.id} className="table-row">
                <td className="table-cell text-sm text-gray-900">
                  {school.id}
                </td>
                <td className="table-cell">
                  <div className="text-sm font-medium text-gray-900">
                    {school.name}
                  </div>
                </td>
                <td className="table-cell text-right text-sm font-medium">
                  <div className="action-buttons">
                    <button
                      onClick={() => openEditModal(school)}
                      className="action-button"
                      title="Edit"
                    >
                      <Edit2 style={{ height: "1rem", width: "1rem" }} />
                    </button>
                    <button
                      onClick={() => openDeleteModal(school)}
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
              <h3 className="modal-title">Add New School</h3>
              <button onClick={closeModals} className="modal-close-button">
                <X style={{ height: "20px", width: "20px" }} />
              </button>
            </div>

            <form onSubmit={handleAddSubmit}>
              <div className="modal-body">
                <div className="form-field">
                  <label className="form-label">School Name *</label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    className="form-input"
                    required
                  />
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
                  Add School
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {isEditModalOpen && selectedSchool && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Edit School</h3>
              <button onClick={closeModals} className="modal-close-button">
                <X style={{ height: "20px", width: "20px" }} />
              </button>
            </div>

            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-field">
                  <label className="form-label">School Name *</label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    className="form-input"
                    required
                  />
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
                  Update School
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {isDeleteModalOpen && selectedSchool && (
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
                Are you sure you want to delete the school{" "}
                <strong>{selectedSchool.name}</strong>? This action cannot be
                undone and may affect users assigned to this school.
              </p>
            </div>

            <div className="modal-actions">
              <button onClick={closeModals} className="modal-cancel">
                Cancel
              </button>
              <button onClick={handleDelete} className="modal-delete">
                Delete School
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Schools;