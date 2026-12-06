import React from 'react';
import './Modal.css';

const Modal = ({ isOpen, onClose, children }) => {
  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <button className="close-btn" onClick={onClose}>×</button>
        </div>
        <div className="modal-container">
          <div className="modal-left">
            {children}
          </div>
          <div className="modal-right" />
        </div>
      </div>
    </div>
  );
};

export default Modal;