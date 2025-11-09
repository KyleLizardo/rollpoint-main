import React from 'react';
import './Admin.css';

const Modal = ({ showModal, modalType, editingItem, closeModal, companies }) => {
  if (!showModal) return null;

  return (
    <div className="modal">
      <div className="modal-content">
        <h3 className="modal-title">
          {editingItem ? 'Edit' : 'Add New'} {modalType.charAt(0).toUpperCase() + modalType.slice(1, -1)}
        </h3>
        <div className="modal-form">
          <input
            type="text"
            placeholder="Name"
            className="modal-input"
          />
          {modalType === 'platoons' && (
            <select className="modal-input">
              <option value="">Select Company</option>
              {companies.map(company => (
                <option key={company.id} value={company.id}>{company.name}</option>
              ))}
            </select>
          )}
        </div>
        <div className="modal-actions">
          <button
            onClick={closeModal}
            className="modal-cancel"
          >
            Cancel
          </button>
          <button
            onClick={closeModal}
            className="modal-submit"
          >
            {editingItem ? 'Update' : 'Create'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default Modal;