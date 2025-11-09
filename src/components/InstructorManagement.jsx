import React, { useEffect, useState } from "react";
import {
  Search,
  Users,
  GraduationCap,
  Plus,
  Edit2,
  X,
  Trash2,
  Save,
} from "lucide-react";
import "./Admin.css";
import { supabase } from "../supabaseClient";

const InstructorManagement = () => {
  const [instructors, setInstructors] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [platoons, setPlatoons] = useState([]);
  const [ranks, setRanks] = useState([]);
  const [schools, setSchools] = useState([]);
  const [addresses, setAddresses] = useState([]);
  const [instructorAssignments, setInstructorAssignments] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [selectedInstructor, setSelectedInstructor] = useState(null);
  const [currentUserRole, setCurrentUserRole] = useState("");
  const [currentUserSchoolId, setCurrentUserSchoolId] = useState(null);

  // Modal states
  const [isAssignmentModalOpen, setIsAssignmentModalOpen] = useState(false);
  const [selectedAssignments, setSelectedAssignments] = useState([]);

  useEffect(() => {
    fetchCurrentUser();
  }, []);

  useEffect(() => {
    if (currentUserRole !== null) {
      fetchData();
    }
  }, [currentUserRole, currentUserSchoolId]);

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

    // Build queries based on user role
    let instructorsQuery = supabase
      .from("users")
      .select("*")
      .eq("role", "Instructor")
      .not("status", "eq", "archived");

    let companiesQuery = supabase.from("companies").select("*");
    let platoonsQuery = supabase.from("platoons").select("*");
    let ranksQuery = supabase.from("ranks").select("*");
    let schoolsQuery = supabase.from("schools").select("*");

    // Filter by school for regular admins
    if (currentUserRole !== "Super Admin" && currentUserSchoolId) {
      instructorsQuery = instructorsQuery.eq("school_id", currentUserSchoolId);
      companiesQuery = companiesQuery.eq("school_id", currentUserSchoolId);
      ranksQuery = ranksQuery.eq("school_id", currentUserSchoolId);
      
      // For schools, only show their school
      schoolsQuery = schoolsQuery.eq("id", currentUserSchoolId);
    }

    const [
      { data: instructorsData, error: instructorsError },
      { data: companiesData, error: companiesError },
      { data: platoonsData, error: platoonsError },
      { data: ranksData, error: ranksError },
      { data: schoolsData, error: schoolsError },
      { data: addressesData, error: addressesError },
      { data: assignmentsData, error: assignmentsError },
    ] = await Promise.all([
      instructorsQuery,
      companiesQuery,
      platoonsQuery,
      ranksQuery,
      schoolsQuery,
      supabase.from("addresses").select("*"),
      supabase.from("instructor_assignments").select("*"),
    ]);

    if (instructorsError) console.error("Instructors error:", instructorsError);
    if (companiesError) console.error("Companies error:", companiesError);
    if (platoonsError) console.error("Platoons error:", platoonsError);
    if (ranksError) console.error("Ranks error:", ranksError);
    if (schoolsError) console.error("Schools error:", schoolsError);
    if (addressesError) console.error("Addresses error:", addressesError);
    if (assignmentsError) console.error("Assignments error:", assignmentsError);

    setInstructors(instructorsData || []);
    setCompanies(companiesData || []);
    setPlatoons(platoonsData || []);
    setRanks(ranksData || []);
    setSchools(schoolsData || []);
    setAddresses(addressesData || []);
    setInstructorAssignments(assignmentsData || []);
    setLoading(false);
  };

  const openAssignmentModal = (instructor) => {
    setSelectedInstructor(instructor);
    const currentAssignments = instructorAssignments.filter(
      (assignment) => assignment.instructor_id === instructor.id
    );
    setSelectedAssignments(currentAssignments);
    setIsAssignmentModalOpen(true);
  };

  const closeModal = () => {
    setIsAssignmentModalOpen(false);
    setSelectedInstructor(null);
    setSelectedAssignments([]);
  };

  const getInstructorName = (instructor) => {
    return `${instructor.firstname || ""} ${instructor.middlename || ""} ${
      instructor.lastname || ""
    }`.trim();
  };

  const getCompanyName = (companyId) =>
    companies.find((c) => c.id === companyId)?.name || "N/A";

  const getPlatoonName = (platoonId) =>
    platoons.find((p) => p.id === platoonId)?.name || "N/A";

  const getRankName = (rankId) =>
    ranks.find((r) => r.id === rankId)?.name || "N/A";

  const getSchoolName = (schoolId) =>
    schools.find((s) => s.id === schoolId)?.name || "N/A";

  const getInstructorAssignments = (instructorId) => {
    return instructorAssignments.filter(
      (assignment) => assignment.instructor_id === instructorId
    );
  };

  const getPlatoonsByCompany = (companyId) => {
    return platoons.filter((platoon) => platoon.company_id === companyId);
  };

  const addNewAssignment = () => {
    const newAssignment = {
      id: `new-${Date.now()}`, // Temporary ID
      instructor_id: selectedInstructor.id,
      company_id: null,
      platoon_id: null,
      isNew: true,
    };
    setSelectedAssignments([...selectedAssignments, newAssignment]);
  };

  const updateAssignment = (assignmentId, field, value) => {
    setSelectedAssignments((prev) =>
      prev.map((assignment) => {
        if (assignment.id === assignmentId) {
          const updated = { ...assignment, [field]: value };
          // If company changes, reset platoon
          if (field === "company_id") {
            updated.platoon_id = null;
          }
          return updated;
        }
        return assignment;
      })
    );
  };

  const removeAssignment = (assignmentId) => {
    setSelectedAssignments((prev) =>
      prev.filter((assignment) => assignment.id !== assignmentId)
    );
  };

  const saveAssignments = async () => {
    try {
      const validAssignments = selectedAssignments
        .filter((assignment) => assignment.company_id && assignment.platoon_id)
        .map((assignment) => ({
          company_id: assignment.company_id,
          platoon_id: assignment.platoon_id,
        }));

      const { error } = await supabase.rpc("update_instructor_assignments", {
        p_instructor_id: selectedInstructor.id,
        p_assignments: validAssignments, 
      });

      if (error) throw error;

      await fetchData();
      closeModal();
      alert("Assignments saved successfully!");
    } catch (error) {
      console.error("RPC save error:", error);
      alert("Error saving assignments. Please try again.");
    }
  };

  const filteredInstructors = instructors.filter((instructor) => {
    const fullName = getInstructorName(instructor).toLowerCase();
    const email = instructor.email?.toLowerCase() || "";

    return (
      fullName.includes(searchTerm.toLowerCase()) ||
      email.includes(searchTerm.toLowerCase())
    );
  });

  const getHeaderText = () => {
    if (currentUserRole === "Super Admin") {
      return "Instructor Management (All Schools)";
    } else {
      const currentSchool = schools.find(s => s.id === currentUserSchoolId);
      return `Instructor Management - ${currentSchool?.name || 'Your School'}`;
    }
  };

  if (loading) return <p>Loading instructor management...</p>;

  return (
    <div className="table-container">
      <div className="table-header">
        <div>
          <h2 className="table-title">{getHeaderText()}</h2>
          <p className="text-sm text-gray-600 mt-1">
            {currentUserRole === "Super Admin" 
              ? "Viewing all instructors across all schools"
              : "Viewing instructors from your school only"}
          </p>
        </div>
        <div className="table-actions">
          <div className="search-container">
            <Search className="search-icon" />
            <input
              type="text"
              placeholder="Search instructors..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="search-input company-filter"
            />
          </div>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="table">
          <thead className="table-head">
            <tr>
              <th className="table-head-cell">Instructor</th>
              <th className="table-head-cell">Rank</th>
              {currentUserRole === "Super Admin" && (
                <th className="table-head-cell">School</th>
              )}
              <th className="table-head-cell">Assignments</th>
              <th className="table-head-cell">Status</th>
              <th className="table-head-cell text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="table-body">
            {filteredInstructors.map((instructor) => {
              const assignments = getInstructorAssignments(instructor.id);

              return (
                <tr key={instructor.id} className="table-row">
                  <td className="table-cell">
                    <div className="text-sm font-medium text-gray-900">
                      {getInstructorName(instructor)}
                    </div>
                    <div className="text-sm text-gray-500">
                      {instructor.email}
                    </div>
                  </td>
                  <td className="table-cell">
                    <div className="text-sm text-gray-900">
                      {getRankName(instructor.rank_id)}
                    </div>
                  </td>
                  {currentUserRole === "Super Admin" && (
                    <td className="table-cell">
                      <div className="text-sm text-gray-900">
                        {getSchoolName(instructor.school_id)}
                      </div>
                    </td>
                  )}
                  <td className="table-cell">
                    {assignments.length > 0 ? (
                      <div className="space-y-1">
                        {assignments.slice(0, 2).map((assignment, index) => (
                          <div key={index} className="text-sm">
                            <span className="font-medium text-gray-900">
                              {getCompanyName(assignment.company_id)}
                            </span>
                            <span className="text-gray-500"> - </span>
                            <span className="text-gray-700">
                              {getPlatoonName(assignment.platoon_id)}
                            </span>
                          </div>
                        ))}
                        {assignments.length > 2 && (
                          <div className="text-xs text-gray-500">
                            +{assignments.length - 2} more
                          </div>
                        )}
                      </div>
                    ) : (
                      <span className="text-sm text-gray-500">
                        No assignments
                      </span>
                    )}
                  </td>
                  <td className="table-cell">
                    <span
                      className={
                        assignments.length > 0 ? "badge-green" : "badge-yellow"
                      }
                    >
                      {assignments.length > 0 ? "Assigned" : "Unassigned"}
                    </span>
                  </td>
                  <td className="table-cell text-right text-sm font-medium">
                    <div className="action-buttons">
                      <button
                        onClick={() => openAssignmentModal(instructor)}
                        className="action-button"
                        title="Manage Assignments"
                      >
                        <Edit2 style={{ height: "1rem", width: "1rem" }} />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {filteredInstructors.length === 0 && (
          <div className="text-center py-8 text-gray-500">
            No instructors found matching your search criteria.
          </div>
        )}
      </div>

      {/* Assignment Management Modal */}
      {isAssignmentModalOpen && selectedInstructor && (
        <div className="modal-overlay">
          <div className="modal-content modal-large">
            <div className="modal-header">
              <h3 className="modal-title">
                Manage Assignments - {getInstructorName(selectedInstructor)}
                {currentUserRole === "Super Admin" && (
                  <span className="text-sm font-normal text-gray-600 ml-2">
                    ({getSchoolName(selectedInstructor.school_id)})
                  </span>
                )}
              </h3>
              <button onClick={closeModal} className="modal-close-button">
                <X style={{ height: "20px", width: "20px" }} />
              </button>
            </div>

            <div className="modal-body">
              <div className="mb-4">
                <button onClick={addNewAssignment} className="button1">
                  <Plus className="w-4 h-4 mr-1" />
                  Add Assignment
                </button>
              </div>

              <div className="space-y-4">
                {selectedAssignments.map((assignment, index) => (
                  <div
                    key={assignment.id}
                    className="p-4 border border-gray-200 rounded-lg"
                  >
                    <div className="assignments">
                      <h4 className="font-medium text-gray-900">
                        Assignment #{index + 1}
                      </h4>
                      <button
                        onClick={() => removeAssignment(assignment.id)}
                        className="delete-button1"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="form-field">
                        <label className="form-label">Company</label>
                        <select
                          value={assignment.company_id || ""}
                          onChange={(e) =>
                            updateAssignment(
                              assignment.id,
                              "company_id",
                              parseInt(e.target.value) || null
                            )
                          }
                          className="form-select"
                        >
                          <option value="">Select Company</option>
                          {companies
                            .filter(c => String(c.school_id) === String(selectedInstructor.school_id))
                            .map((company) => (
                              <option key={company.id} value={company.id}>
                                {company.name}
                              </option>
                          ))}
                        </select>
                      </div>

                      <div className="form-field">
                        <label className="form-label">Platoon</label>
                        <select
                          value={assignment.platoon_id || ""}
                          onChange={(e) =>
                            updateAssignment(
                              assignment.id,
                              "platoon_id",
                              parseInt(e.target.value) || null
                            )
                          }
                          className="form-select"
                          disabled={!assignment.company_id}
                        >
                          <option value="">Select Platoon</option>
                          {assignment.company_id &&
                            getPlatoonsByCompany(assignment.company_id).map(
                              (platoon) => (
                                <option key={platoon.id} value={platoon.id}>
                                  {platoon.name}
                                </option>
                              )
                            )}
                        </select>
                      </div>
                    </div>

                    {assignment.company_id && assignment.platoon_id && (
                      <div className="mt-2 p-2 bg-green-50 rounded text-sm text-green-800">
                        ✓ {getCompanyName(assignment.company_id)} -{" "}
                        {getPlatoonName(assignment.platoon_id)}
                      </div>
                    )}
                  </div>
                ))}

                {selectedAssignments.length === 0 && (
                  <div className="text-center py-8 text-gray-500">
                    No assignments yet. Click "Add New Assignment" to get
                    started.
                  </div>
                )}
              </div>

              <div className="modal-actions">
                <button onClick={closeModal} className="modal-cancel">
                  Cancel
                </button>
                <button onClick={saveAssignments} className="modal-submit">
                  Save
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default InstructorManagement;