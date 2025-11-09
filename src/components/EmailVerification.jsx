import React from "react";
import "./emailverification.css";

const VerifyEmail = () => {
  return (
    <div className="verify-email-overlay">
      <div className="verify-email-modal">
        <h2 className="verify-email-title">✅ Email Verified</h2>
        <p className="verify-email-message">
          Your email has been successfully verified.
        </p>
        <p className="verify-email-subtext">
          You can now close this window and return to the application.
        </p>
      </div>
    </div>
  );
};

export default VerifyEmail;
