import React, { useState } from "react";
import brandLogo from "../../image/upstart-logo-blended.png";
import ArrowIcon from "../components/ArrowIcon.jsx";
import { formatBSD } from "../lib/loan.js";
import {
  DASHBOARD_SUMMARY_KEY,
  PENDING_APPLICATION_KEY,
  readDashboardSummary,
} from "../lib/applicationStorage.js";

export default function DashboardPage() {
  const [summary] = useState(readDashboardSummary);
  const [clearError, setClearError] = useState("");

  function clearDashboardSummary() {
    try {
      window.localStorage.removeItem(DASHBOARD_SUMMARY_KEY);
      window.localStorage.removeItem(PENDING_APPLICATION_KEY);
      window.location.assign("/");
    } catch (error) {
      console.error("Could not clear the dashboard summary.", error);
      setClearError("We couldn’t clear this dashboard summary from the browser.");
    }
  }

  const firstName = summary?.fullName.trim().split(/\s+/)[0];
  const submittedDate = summary?.submittedAt && Number.isFinite(Date.parse(summary.submittedAt))
    ? new Intl.DateTimeFormat("en-BS", { dateStyle: "medium" }).format(new Date(summary.submittedAt))
    : "recently";

  return (
    <div className="application-page dashboard-page">
      <header className="application-header">
        <a className="application-brand" href="/" aria-label="Upstart Loans home">
          <img src={brandLogo} alt="Upstart Ltd. Loans" />
        </a>
        <a className="application-back" href="/">← Back to home</a>
      </header>
      <main className="dashboard-main">
        {summary ? (
          <>
            <section className="dashboard-welcome">
              <div className="section-kicker"><span>UPSTART LTD. LOANS</span> CLIENT DASHBOARD</div>
              <h1>Welcome, {firstName}.</h1>
              <p>Your loan application overview. We’ve received your application and will keep you updated about the next steps.</p>
              <div className="dashboard-account-email">Account email <strong>{summary.email}</strong></div>
            </section>

            <section className="dashboard-status-card" aria-label="Application status">
              <div>
                <span className="dashboard-card-label">APPLICATION STATUS</span>
                <h2>Application received</h2>
                <p>Submitted {submittedDate}</p>
              </div>
              <span className="dashboard-status-badge">RECEIVED</span>
            </section>

            <section className="dashboard-summary-grid" aria-label="Application summary">
              <article className="dashboard-summary-item">
                <span>REQUESTED AMOUNT</span>
                <strong>{formatBSD(summary.loanAmount)}</strong>
              </article>
              <article className="dashboard-summary-item">
                <span>REPAYMENT TERM</span>
                <strong>{summary.loanTermMonths} months</strong>
              </article>
              <article className="dashboard-summary-item">
                <span>LOAN PURPOSE</span>
                <strong>{summary.loanPurpose}</strong>
              </article>
            </section>

            {summary.emailConfirmationRequired && (
              <aside className="dashboard-confirmation-note" role="status">
                <strong>Confirm your email address.</strong>
                <span>Check your inbox for the confirmation link to finish setting up your account.</span>
              </aside>
            )}

            <section className="dashboard-next-steps">
              <div>
                <span className="dashboard-card-label">WHAT HAPPENS NEXT</span>
                <h2>We’ll take it from here.</h2>
              </div>
              <ol>
                <li><span>01</span><div><strong>Application received</strong><small>Your details have been sent to Upstart.</small></div></li>
                <li><span>02</span><div><strong>Team review</strong><small>Our team will review your request.</small></div></li>
                <li><span>03</span><div><strong>We’ll be in touch</strong><small>We’ll contact you about the next steps.</small></div></li>
              </ol>
            </section>

            <p className="dashboard-local-notice">
              This is an application summary, not an authenticated banking portal; it does not show balances or transactions. The summary is saved in this browser and may be visible to others using this device, so clear it on shared devices.
            </p>
            {summary.draftCleanupWarning && (
              <p className="application-message is-error" role="alert">
                The browser could not clear your saved application draft. Clear this site’s local data before sharing this device.
              </p>
            )}
            {clearError && <p className="application-message is-error" role="alert">{clearError}</p>}
            <div className="dashboard-actions">
              <a className="button button-lime" href="/">Return to Upstart <ArrowIcon /></a>
              <button type="button" onClick={clearDashboardSummary}>Clear dashboard summary</button>
            </div>
          </>
        ) : (
          <section className="dashboard-empty">
            <div className="section-kicker"><span>UPSTART LTD. LOANS</span> CLIENT DASHBOARD</div>
            <h1>No application summary found.</h1>
            <p>There isn’t a submitted application summary saved in this browser.</p>
            <a className="button button-lime" href="/apply">Start an application <ArrowIcon /></a>
          </section>
        )}
      </main>
      <footer className="application-footer">
        <span>UPSTART LTD. LOANS · THE BAHAMAS</span>
        <a href="/">Return to home ↑</a>
      </footer>
    </div>
  );
}

