import React from "react";
import ArrowIcon from "../components/ArrowIcon.jsx";

export default function CreateAccountPage({
  applicationFlow,
  setApplicationFlow,
  accountPassword,
  setAccountPassword,
  submissionStatus,
  setSubmissionStatus,
  handleCreateAccount,
  discardSavedApplication,
  supabaseConfigured,
}) {
  return (
    <main className="account-creation-page">
      <section className="account-creation-card">
        {applicationFlow.completed ? (
          <>
            <span className="estimate-pill">APPLICATION RECEIVED</span>
            <h1>Thanks for taking<br />the next step.</h1>
            <p>{submissionStatus?.message}</p>
            <a className="button button-lime" href="/">Return to Upstart <ArrowIcon /></a>
          </>
        ) : (
          <>
            <div className="section-kicker"><span>ACCOUNT SETUP</span> ONE MORE STEP</div>
            <h1>Create your account</h1>
            <p className="account-creation-intro">
              Your application details are saved in this browser. Create an account to submit them to Upstart.
            </p>
            <form className="account-creation-form" onSubmit={handleCreateAccount}>
              <label>
                Application email
                <input
                  className="account-email"
                  type="email"
                  value={applicationFlow.application?.email || ""}
                  readOnly
                  aria-readonly="true"
                />
              </label>
              {!applicationFlow.accountCreated && (
                <label>
                  Create password
                  <input
                    type="password"
                    autoComplete="new-password"
                    minLength="8"
                    required
                    value={accountPassword}
                    onChange={(event) => setAccountPassword(event.target.value)}
                  />
                </label>
              )}
              <p className="account-storage-warning">
                The draft is temporarily stored in this browser’s local storage and may be accessible to someone using this device. Your password is sent only to Supabase Auth and is never saved in the draft.
              </p>
              {submissionStatus && (
                <p className={`application-message is-${submissionStatus.type}`} role="status">
                  {submissionStatus.message}
                </p>
              )}
              <button
                type="submit"
                className="button button-lime account-create-button"
                disabled={!supabaseConfigured || submissionStatus?.type === "pending"}
              >
                {submissionStatus?.type === "pending"
                  ? "Please wait…"
                  : applicationFlow.accountCreated
                    ? "Retry application submission"
                    : "Create account"}
                <ArrowIcon />
              </button>
            </form>
            <div className="account-secondary-actions">
              {!applicationFlow.accountCreated && (
                <button
                  type="button"
                  onClick={() => {
                    setSubmissionStatus(null);
                    setApplicationFlow({ ...applicationFlow, showAccountPage: false });
                  }}
                >
                  Back to application
                </button>
              )}
              <button type="button" onClick={discardSavedApplication}>Discard saved application</button>
            </div>
          </>
        )}
      </section>
    </main>
  );
}
