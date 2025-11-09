import React from 'react';
import { 
  Plus,
  Search,
  Edit2,
  Trash2
} from 'lucide-react';
import './Admin.css';

const GenericTable = ({ title, data, fields, type, searchTerm, setSearchTerm, openModal, handleDelete, searchPlaceholder }) => (
  <div className="table-container">
    <div className="table-header">
      <h2 className="table-title">{title}</h2>
      <div className="table-actions">
        <div className="search-container">
          <Search className="search-icon" />
          <input
            type="text"
            placeholder={searchPlaceholder}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
        </div>
        <button
          onClick={() => openModal(type)}
          className="add-button"
        >
          <Plus style={{height: '1rem', width: '1rem'}} />
          Add New
        </button>
      </div>
    </div>
    
    <div className="overflow-x-auto">
      <table className="table">
        <thead className="table-head">
          <tr>
            {fields.map((field) => (
              <th key={field.key} className="table-head-cell">
                {field.label}
              </th>
            ))}
            <th className="table-head-cell text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="table-body">
          {data.map((item) => (
            <tr key={item.id} className="table-row">
              {fields.map((field) => (
                <td key={field.key} className="table-cell text-sm text-gray-900">
                  {field.render ? field.render(item) : item[field.key]}
                </td>
              ))}
              <td className="table-cell text-right text-sm font-medium">
                <div className="action-buttons">
                  <button 
                    onClick={() => openModal(type, item)}
                    className="action-button" 
                    title="Edit"
                  >
                    <Edit2 style={{height: '1rem', width: '1rem'}} />
                  </button>
                  <button 
                    onClick={() => handleDelete(type, item.id)}
                    className="delete-button" 
                    title="Delete"
                  >
                    <Trash2 style={{height: '1rem', width: '1rem'}} />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </div>
);

export default GenericTable;