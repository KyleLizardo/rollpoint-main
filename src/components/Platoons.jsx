import React, { useEffect, useState } from "react";
import { Plus, Search, Edit2, Trash2, X } from "lucide-react";
import "./Admin.css";
import { supabase } from "../supabaseClient";

const Platoons = () => {
  const [platoons, setPlatoons] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);

  // Modal states
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [selectedPlatoon, setSelectedPlatoon] = useState(null);

  // Form states
  const [formData, setFormData] = useState({
    name: "",
    company_id: "",
  });

  useEffect(() => {
    const loadData = async () => {
      await fetchCompanies();
      await fetchPlatoons();
    };
    loadData();
  }, []);

  const fetchCompanies = async () => {
    const { data, error } = await supabase
      .from("companies")
      .select("*")
      .order("name");

    if (error) {
      console.error("Companies error:", error);
    } else {
      setCompanies(data || []);
    }
  };

  const fetchPlatoons = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("platoons")
      .select(`
        *,
        companies (
          id,
          name
        )
      `)
      .order("name");

    if (error) {
      console.error("Platoons error:", error);
    } else {
      setPlatoons(data || []);
    }
    setLoading(false);
  };

  const openAddModal = () => {
    setFormData({ name: "", company_id: "" });
    setIsAddModalOpen(true);
  };

  const openEditModal = (platoon) => {
    setSelectedPlatoon(platoon);
    setFormData({
      name: platoon.name || "",
      company_id: platoon.company_id || "",
    });
    setIsEditModalOpen(true);
  };

  const openDeleteModal = (platoon) => {
    setSelectedPlatoon(platoon);
    setIsDeleteModalOpen(true);
  };

  const closeModals = () => {
    setIsAddModalOpen(false);
    setIsEditModalOpen(false);
    setIsDeleteModalOpen(false);
    setSelectedPlatoon(null);
    setFormData({ name: "", company_id: "" });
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
      alert("Platoon name is required");
      return;
    }

    if (!formData.company_id) {
      alert("Company is required");
      return;
    }

    try {
      const { data, error } = await supabase
        .from("platoons")
        .insert([formData])
        .select(`
          *,
          companies (
            id,
            name
          )
        `);

      if (error) {
        console.error("Insert error:", error);
        alert("Error adding platoon");
      } else {
        setPlatoons([...platoons, ...data]);
        closeModals();
        alert("Platoon added successfully!");
      }
    } catch (error) {
      console.error("Insert error:", error);
      alert("Error adding platoon");
    }
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();

    if (!formData.name.trim()) {
      alert("Platoon name is required");
      return;
    }

    if (!formData.company_id) {
      alert("Company is required");
      return;
    }

    try {
      const { error } = await supabase
        .from("platoons")
        .update(formData)
        .eq("id", selectedPlatoon.id);

      if (error) {
        console.error("Update error:", error);
        alert("Error updating platoon");
      } else {
        // Update the platoon in state with company info
        const updatedCompany = companies.find(c => c.id == formData.company_id);
        setPlatoons(
          platoons.map((platoon) =>
            platoon.id === selectedPlatoon.id 
              ? { 
                  ...platoon, 
                  ...formData, 
                  companies: updatedCompany 
                } 
              : platoon
          )
        );
        closeModals();
        alert("Platoon updated successfully!");
      }
    } catch (error) {
      console.error("Update error:", error);
      alert("Error updating platoon");
    }
  };

  const handleDelete = async () => {
    try {
      const { error } = await supabase
        .from("platoons")
        .delete()
        .eq("id", selectedPlatoon.id);

      if (error) {
        console.error("Delete error:", error);
        alert("Error deleting platoon. It may be in use by users.");
      } else {
        setPlatoons(platoons.filter((platoon) => platoon.id !== selectedPlatoon.id));
        closeModals();
        alert("Platoon deleted successfully!");
      }
    } catch (error) {
      console.error("Delete error:", error);
      alert("Error deleting platoon. It may be in use by users.");
    }
  };

  const filteredPlatoons = platoons.filter((platoon) =>
    platoon.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    platoon.companies?.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) return <p>Loading platoons...</p>;

  return (
    <div className="table-container">
      <div className="table-header">
        <h2 className="table-title">Platoons Management</h2>
        <div className="table-actions">
          <div className="search-container">
            <Search className="search-icon" />
            <input
              type="text"
              placeholder="Search platoons or companies..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="search-input"
            />
          </div>

          <button onClick={openAddModal} className="add-button">
            <Plus style={{ height: "1rem", width: "1rem" }} />
            Add Platoon
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="table">
          <thead className="table-head">
            <tr>
              <th className="table-head-cell">ID</th>
              <th className="table-head-cell">Platoon Name</th>
              <th className="table-head-cell">Company</th>
              <th className="table-head-cell text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="table-body">
            {filteredPlatoons.map((platoon) => (
              <tr key={platoon.id} className="table-row">
                <td className="table-cell text-sm text-gray-900">
                  {platoon.id}
                </td>
                <td className="table-cell">
                  <div className="text-sm font-medium text-gray-900">
                    {platoon.name}
                  </div>
                </td>
                <td className="table-cell">
                  <div className="text-sm text-gray-900">
                    {platoon.companies?.name || 'N/A'}
                  </div>
                </td>
                <td className="table-cell text-right text-sm font-medium">
                  <div className="action-buttons">
                    <button
                      onClick={() => openEditModal(platoon)}
                      className="action-button"
                      title="Edit"
                    >
                      <Edit2 style={{ height: "1rem", width: "1rem" }} />
                    </button>
                    <button
                      onClick={() => openDeleteModal(platoon)}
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
              <h3 className="modal-title">Add New Platoon</h3>
              <button onClick={closeModals} className="modal-close-button">
                <X style={{ height: "20px", width: "20px" }} />
              </button>
            </div>

            <form onSubmit={handleAddSubmit}>
              <div className="modal-body">
                <div className="form-field">
                  <label className="form-label">Company *</label>
                  <select
                    name="company_id"
                    value={formData.company_id}
                    onChange={handleInputChange}
                    className="form-input"
                    required
                  >
                    <option value="">Select a company</option>
                    {companies.map((company) => (
                      <option key={company.id} value={company.id}>
                        {company.name}
                      </option>
                    ))}
                  </select>
                </div>
                
                <div className="form-field">
                  <label className="form-label">Platoon Name *</label>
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
                  Add Platoon
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {isEditModalOpen && selectedPlatoon && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Edit Platoon</h3>
              <button onClick={closeModals} className="modal-close-button">
                <X style={{ height: "20px", width: "20px" }} />
              </button>
            </div>

            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-field">
                  <label className="form-label">Company *</label>
                  <select
                    name="company_id"
                    value={formData.company_id}
                    onChange={handleInputChange}
                    className="form-input"
                    required
                  >
                    <option value="">Select a company</option>
                    {companies.map((company) => (
                      <option key={company.id} value={company.id}>
                        {company.name}
                      </option>
                    ))}
                  </select>
                </div>
                
                <div className="form-field">
                  <label className="form-label">Platoon Name *</label>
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
                  Update Platoon
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {isDeleteModalOpen && selectedPlatoon && (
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
                Are you sure you want to delete the platoon{" "}
                <strong>{selectedPlatoon.name}</strong> from{" "}
                <strong>{selectedPlatoon.companies?.name}</strong>? This action cannot be
                undone and may affect users assigned to this platoon.
              </p>
            </div>

            <div className="modal-actions">
              <button onClick={closeModals} className="modal-cancel">
                Cancel
              </button>
              <button onClick={handleDelete} className="modal-delete">
                Delete Platoon
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Platoons;