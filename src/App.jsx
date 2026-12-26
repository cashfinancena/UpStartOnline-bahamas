import React, { useEffect, useRef, useState } from "react";
import brandLogo from "../image/upstart-logo-blended.png";
import { supabase } from "./supabaseClient.js";

const MIN_LOAN_AMOUNT = 500;
const MAX_LOAN_AMOUNT = 50000;
const MIN_APR = 9;
const MAX_APR = 16;
const ILLUSTRATIVE_APR = (MIN_APR + MAX_APR) / 2;
const MIN_TERM_MONTHS = 6;
const MAX_TERM_MONTHS = 84;
const PENDING_APPLICATION_KEY = "upstart.pendingLoanApplication";
const DASHBOARD_SUMMARY_KEY = "upstart.dashboardSummary";

function restorePendingApplication() {
  try {
    const savedDraft = window.localStorage.getItem(PENDING_APPLICATION_KEY);
    if (!savedDraft) {
      return { application: null, accountCreated: false, emailConfirmationRequired: false, showAccountPage: false, completed: false };
    }

    const parsedDraft = JSON.parse(savedDraft);
    if (!parsedDraft || !parsedDraft.application || typeof parsedDraft.application !== "object") {
      throw new Error("Saved application draft has an invalid format.");
    }

    return {
      application: parsedDraft.application,
      accountCreated: parsedDraft.accountCreated === true,
      emailConfirmationRequired: parsedDraft.emailConfirmationRequired === true,
      showAccountPage: true,
      completed: false,
    };
  } catch (error) {
    console.error("Could not restore the saved application.", error);
    return {
      application: null,
      accountCreated: false,
      emailConfirmationRequired: false,
      showAccountPage: false,
      completed: false,
      storageError: "The saved application couldn’t be restored. You can start again below.",
    };
  }
}

const services = [
  {
    number: "01",
    title: "Personal loans",
    copy: "For the plans, projects, and possibilities that matter to you.",
    icon: "↗",
  },
  {
    number: "02",
    title: "Debt consolidation",
    copy: "Bring your borrowing into one conversation with our team.",
    icon: "↔",
  },
  {
    number: "03",
    title: "Auto loans",
    copy: "Get moving toward your next set of keys with a little help.",
    icon: "⌁",
  },
];

const steps = [
  ["01", "Tell us what you need", "Share a little about your plans and what you’re looking for."],
  ["02", "Talk it through", "Our team will help you understand your options and next steps."],
  ["03", "Move forward", "If it’s the right fit, we’ll guide you through the application."],
];

function ArrowIcon({ diagonal = false }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      className="arrow-icon"
      fill="none"
    >
      {diagonal ? (
        <path d="M5 15 15 5M6 5h9v9" />
      ) : (
        <path d="M3.5 10h12m-5-5 5 5-5 5" />
      )}
    </svg>
  );
}

function formatBSD(amount, fractionDigits = 0) {
  return `BSD $${new Intl.NumberFormat("en-US", {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(amount)}`;
}

function monthlyPayment(principal, months, annualRate) {
  const monthlyRate = annualRate / 1200;
  return (principal * monthlyRate) / (1 - (1 + monthlyRate) ** -months);
}

function describeServiceError(error) {
  const message = error && typeof error.message === "string"
    ? error.message
    : "Unknown Supabase error.";
  const code = error && typeof error.code === "string" ? ` (${error.code})` : "";
  return `${message}${code}`;
}

function readDashboardSummary() {
  try {
    const savedSummary = window.localStorage.getItem(DASHBOARD_SUMMARY_KEY);
    if (!savedSummary) return null;

    const summary = JSON.parse(savedSummary);
    if (
      !summary ||
      typeof summary.fullName !== "string" ||
      typeof summary.email !== "string" ||
      !Number.isFinite(summary.loanAmount) ||
      !Number.isFinite(summary.loanTermMonths) ||
      typeof summary.loanPurpose !== "string"
    ) {
      throw new Error("Saved dashboard summary has an invalid format.");
    }

    return summary;
  } catch (error) {
    console.error("Could not restore the dashboard summary.", error);
    return null;
  }
}

function ApplicationPage() {
  const [loanAmount, setLoanAmount] = useState(10000);
  const [termMonths, setTermMonths] = useState(36);
  const [accountPassword, setAccountPassword] = useState("");
  const [applicationFlow, setApplicationFlow] = useState(restorePendingApplication);
  const [submissionStatus, setSubmissionStatus] = useState(null);

  function handleApplicationSubmit(event) {
    event.preventDefault();
    if (!supabase) {
      setSubmissionStatus({
        type: "error",
        message: "Application submission is not configured. Set the Supabase project URL and public anon key to enable submissions.",
      });
      return;
    }

    const formElement = event.currentTarget;
    const formData = new FormData(formElement);
    const optionalText = (name) => String(formData.get(name) || "").trim() || null;
    const applicationDataConsent = formData.get("application_data_consent") === "on";
    const application = {
      full_name: String(formData.get("full_name") || "").trim(),
      email: String(formData.get("email") || "").trim(),
      phone: optionalText("phone"),
      residential_address: String(formData.get("residential_address") || "").trim(),
      city: String(formData.get("city") || "").trim(),
      island: String(formData.get("island") || "").trim(),
      loan_amount: loanAmount,
      loan_term_months: termMonths,
      loan_purpose: String(formData.get("loan_purpose") || ""),
      employment_status: String(formData.get("employment_status") || ""),
      employer_name: optionalText("employer_name"),
      occupation: optionalText("occupation"),
      monthly_gross_income: Number(formData.get("monthly_gross_income")),
      other_monthly_income: Number(formData.get("other_monthly_income") || 0),
      housing_status: String(formData.get("housing_status") || ""),
      monthly_housing_cost: Number(formData.get("monthly_housing_cost")),
      monthly_living_expenses: Number(formData.get("monthly_living_expenses")),
      monthly_debt_payments: Number(formData.get("monthly_debt_payments") || 0),
      contact_consent: formData.get("contact_consent") === "on",
      accuracy_confirmation: formData.get("accuracy_confirmation") === "on",
      privacy_consent: applicationDataConsent,
      application_data_consent: applicationDataConsent,
    };

    try {
      window.localStorage.setItem(PENDING_APPLICATION_KEY, JSON.stringify({
        application,
        accountCreated: false,
        emailConfirmationRequired: false,
      }));
      setApplicationFlow({
        application,
        accountCreated: false,
        emailConfirmationRequired: false,
        showAccountPage: true,
        completed: false,
      });
      setSubmissionStatus(null);
    } catch (error) {
      console.error("Could not save the application draft in local storage.", error);
      setSubmissionStatus({
        type: "error",
        message: "We couldn’t save this application in your browser. Check your browser storage settings and try again.",
      });
    }
  }

  async function submitSavedApplication(application, emailConfirmationRequired) {
    setSubmissionStatus({ type: "pending", message: "Submitting your application…" });
    let draftCleanupWarning = false;
    const dataConsent = application.application_data_consent === true
      || application.privacy_consent === true
      || application.privacy_notice_acknowledgement === true;
    const applicationForSubmission = {
      ...application,
      privacy_consent: dataConsent,
      application_data_consent: dataConsent,
    };
    try {
      const { error } = await supabase.from("loan_applications").insert(applicationForSubmission);
      if (error) {
        console.error("Loan application submission failed.", error);
        setSubmissionStatus({
          type: "error",
          message: `Your account was created, but the application couldn’t be submitted. Supabase: ${describeServiceError(error)}. Retry below after resolving the database issue.`,
        });
        return;
      }

      try {
        window.localStorage.removeItem(PENDING_APPLICATION_KEY);
      } catch (error) {
        console.error("Could not clear the submitted application draft from local storage.", error);
        draftCleanupWarning = true;
      }
      let dashboardSaved = true;
      try {
        window.localStorage.setItem(DASHBOARD_SUMMARY_KEY, JSON.stringify({
          fullName: application.full_name,
          email: application.email,
          loanAmount: application.loan_amount,
          loanTermMonths: application.loan_term_months,
          loanPurpose: application.loan_purpose,
          submittedAt: new Date().toISOString(),
          emailConfirmationRequired,
          draftCleanupWarning,
        }));
      } catch (error) {
        console.error("Could not save the dashboard summary.", error);
        dashboardSaved = false;
      }
      setApplicationFlow({
        application: null,
        accountCreated: true,
        emailConfirmationRequired,
        showAccountPage: true,
        completed: true,
      });
      setAccountPassword("");
      const successMessage = emailConfirmationRequired
        ? "Your application was submitted. Check your email to confirm your new account."
        : "Your account and application were submitted. Upstart’s team will contact you about the next steps.";
      setSubmissionStatus({
        type: "success",
        message: [
          successMessage,
          draftCleanupWarning && "The browser couldn’t clear the saved draft; clear this site’s local data manually.",
          !dashboardSaved && "The browser couldn’t save the dashboard summary, so you’re still on this page.",
        ].filter(Boolean).join(" "),
      });
      if (dashboardSaved) {
        window.location.assign("/dashboard");
      }
    } catch (error) {
      console.error("Loan application submission failed.", error);
      setSubmissionStatus({
        type: "error",
        message: `Your account was created, but we couldn’t reach the application service. Supabase: ${describeServiceError(error)}. Retry below.`,
      });
    }
  }

  async function handleCreateAccount(event) {
    event.preventDefault();
    const application = applicationFlow.application;
    if (!application || !supabase) {
      setSubmissionStatus({
        type: "error",
        message: "The application or Supabase connection is unavailable. Return to the application and try again.",
      });
      return;
    }

    if (applicationFlow.accountCreated) {
      await submitSavedApplication(application, applicationFlow.emailConfirmationRequired);
      return;
    }

    setSubmissionStatus({ type: "pending", message: "Creating your account…" });
    try {
      const { data, error } = await supabase.auth.signUp({
        email: application.email,
        password: accountPassword,
      });
      if (error) {
        console.error("Account creation failed.", error);
        setSubmissionStatus({
          type: "error",
          message: "We couldn’t create your account. Check your password and try again.",
        });
        return;
      }
      if (!data.user) {
        setSubmissionStatus({
          type: "error",
          message: "The account service didn’t confirm account creation. Please try again.",
        });
        return;
      }

      const emailConfirmationRequired = !data.session;
      const updatedFlow = {
        ...applicationFlow,
        accountCreated: true,
        emailConfirmationRequired,
      };
      setApplicationFlow(updatedFlow);
      setAccountPassword("");
      try {
        window.localStorage.setItem(PENDING_APPLICATION_KEY, JSON.stringify({
          application,
          accountCreated: true,
          emailConfirmationRequired,
        }));
      } catch (storageError) {
        console.error("Could not update saved application state.", storageError);
      }
      await submitSavedApplication(application, emailConfirmationRequired);
    } catch (error) {
      console.error("Account creation failed.", error);
      setSubmissionStatus({
        type: "error",
        message: "We couldn’t reach the account service. Please try again.",
      });
    }
  }

  function discardSavedApplication() {
    try {
      window.localStorage.removeItem(PENDING_APPLICATION_KEY);
      setApplicationFlow({
        application: null,
        accountCreated: false,
        emailConfirmationRequired: false,
        showAccountPage: false,
        completed: false,
      });
      setAccountPassword("");
      setSubmissionStatus(null);
    } catch (error) {
      console.error("Could not delete the saved application draft.", error);
      setSubmissionStatus({
        type: "error",
        message: "We couldn’t remove the saved draft from this browser.",
      });
    }
  }

  return (
    <div className="application-page">
      <header className="application-header">
        <a className="application-brand" href="/" aria-label="Upstart Loans home">
          <img src={brandLogo} alt="Upstart Ltd. Loans" />
        </a>
        <a className="application-back" href="/">← Back to home</a>
      </header>
      <main className={applicationFlow.showAccountPage ? "application-content is-hidden" : "application-content"}>
        {applicationFlow.storageError && (
          <p className="application-message is-error" role="alert">{applicationFlow.storageError}</p>
        )}
        <section className="application-intro">
          <div className="section-kicker"><span>UPSTART LTD. LOANS</span> THE BAHAMAS</div>
          <h1>Let’s get you<br /><em>moving higher.</em></h1>
          <p>
            Start with a few details about what you need. Our team can learn more
            about your plans and help you understand the next steps.
          </p>
        </section>
        <div className="application-layout">
          <aside className="application-guidance">
            <span className="estimate-pill">A SIMPLE FIRST STEP</span>
            <h2>Fast, fair finance<br />starts with a conversation.</h2>
            <p>
              Upstart is a Bahamian loan company. This form is a starting point
              for an enquiry, not a credit decision or guarantee of approval.
            </p>
            <ul>
              <li><span>01</span> Tell us how to reach you</li>
              <li><span>02</span> Share what you’re planning</li>
              <li><span>03</span> We’ll explain the next steps</li>
            </ul>
            <div className="application-estimator">
              <div className="application-estimator-title">
                <span>MONTHLY ESTIMATE</span>
                <strong>{formatBSD(loanAmount)}</strong>
              </div>
              <label htmlFor="application-estimate-amount">Loan amount</label>
              <input
                className="application-estimator-range"
                id="application-estimate-amount"
                type="range"
                min={MIN_LOAN_AMOUNT}
                max={MAX_LOAN_AMOUNT}
                step="500"
                value={loanAmount}
                onChange={(event) => setLoanAmount(Number(event.target.value))}
              />
              <label htmlFor="application-estimate-term">Repayment term: {termMonths} months</label>
              <input
                className="application-estimator-range"
                id="application-estimate-term"
                type="range"
                min={MIN_TERM_MONTHS}
                max={MAX_TERM_MONTHS}
                step="1"
                value={termMonths}
                onChange={(event) => setTermMonths(Number(event.target.value))}
              />
              <div className="application-estimator-figure" aria-live="polite">
                <span>Estimated monthly payment</span>
                <strong>{formatBSD(monthlyPayment(loanAmount, termMonths, ILLUSTRATIVE_APR), 2)}</strong>
                <small>Illustrative at {ILLUSTRATIVE_APR}% APR</small>
              </div>
            </div>
            <div className="application-local-note">LOAN AMOUNTS ARE SHOWN IN BSD</div>
          </aside>
          <form className="application-form" onSubmit={handleApplicationSubmit}>
            <div className="application-form-heading">
              <span>PERSONAL LOAN APPLICATION</span>
              <h2>Tell us about your application</h2>
            </div>
            <fieldset className="application-fieldset">
              <legend>01 &nbsp; Contact and address</legend>
              <div className="application-fields">
                <label>
                  Full legal name
                  <input name="full_name" autoComplete="name" minLength="2" maxLength="120" required />
                </label>
                <label>
                  Email address
                  <input name="email" type="email" autoComplete="email" maxLength="254" required />
                </label>
                <label>
                  Phone number <span className="optional-label">Optional</span>
                  <input name="phone" type="tel" autoComplete="tel" maxLength="40" />
                </label>
                <label>
                  Residential street address
                  <input name="residential_address" autoComplete="street-address" maxLength="240" required />
                </label>
                <label>
                  Town or city
                  <input name="city" autoComplete="address-level2" maxLength="100" required />
                </label>
                <label>
                  Island
                  <input name="island" autoComplete="address-level1" maxLength="100" required />
                </label>
              </div>
            </fieldset>

            <fieldset className="application-fieldset">
              <legend>02 &nbsp; Loan request</legend>
              <div className="application-fields">
                <label>
                  Requested amount (BSD)
                  <input
                    name="loan_amount"
                    type="number"
                    min={MIN_LOAN_AMOUNT}
                    max={MAX_LOAN_AMOUNT}
                    step="500"
                    value={loanAmount}
                    onChange={(event) => setLoanAmount(Number(event.target.value) || MIN_LOAN_AMOUNT)}
                    required
                  />
                </label>
                <div className="application-readonly-field">
                  Repayment term
                  <output>{termMonths} months (adjust with estimator)</output>
                </div>
                <label className="application-field-wide">
                  What are you looking to finance?
                  <select name="loan_purpose" defaultValue="" required>
                    <option value="" disabled>Select a loan purpose</option>
                    <option value="Personal expense">Personal expense</option>
                    <option value="Debt consolidation">Debt consolidation</option>
                    <option value="Vehicle purchase">Vehicle purchase</option>
                    <option value="Home improvement">Home improvement</option>
                    <option value="Other">Something else</option>
                  </select>
                </label>
              </div>
            </fieldset>

            <fieldset className="application-fieldset">
              <legend>03 &nbsp; Employment and income</legend>
              <div className="application-fields">
                <label>
                  Employment status
                  <select name="employment_status" defaultValue="" required>
                    <option value="" disabled>Select your status</option>
                    <option value="Employed full-time">Employed full-time</option>
                    <option value="Employed part-time">Employed part-time</option>
                    <option value="Self-employed">Self-employed</option>
                    <option value="Retired">Retired</option>
                    <option value="Not currently employed">Not currently employed</option>
                    <option value="Other">Other</option>
                  </select>
                </label>
                <label>
                  Occupation or type of work <span className="optional-label">Optional</span>
                  <input name="occupation" maxLength="120" />
                </label>
                <label>
                  Employer or business name <span className="optional-label">Optional</span>
                  <input name="employer_name" maxLength="160" />
                </label>
                <label>
                  Gross monthly income (BSD)
                  <input name="monthly_gross_income" type="number" min="0" max="100000000" step="0.01" required />
                </label>
                <label className="application-field-wide">
                  Other monthly income (BSD) <span className="optional-label">Optional</span>
                  <input name="other_monthly_income" type="number" min="0" max="100000000" step="0.01" />
                </label>
              </div>
            </fieldset>

            <fieldset className="application-fieldset">
              <legend>04 &nbsp; Housing and monthly expenses</legend>
              <div className="application-fields">
                <label>
                  Housing situation
                  <select name="housing_status" defaultValue="" required>
                    <option value="" disabled>Select one</option>
                    <option value="Renting">Renting</option>
                    <option value="Own with mortgage">Own with mortgage</option>
                    <option value="Own outright">Own outright</option>
                    <option value="Living with family">Living with family</option>
                    <option value="Other">Other</option>
                  </select>
                </label>
                <label>
                  Monthly rent or mortgage (BSD)
                  <input name="monthly_housing_cost" type="number" min="0" max="100000000" step="0.01" required />
                </label>
                <label>
                  Monthly household expenses, excluding housing (BSD)
                  <input name="monthly_living_expenses" type="number" min="0" max="100000000" step="0.01" required />
                </label>
                <label>
                  Monthly payments on other debts (BSD) <span className="optional-label">Optional</span>
                  <input name="monthly_debt_payments" type="number" min="0" max="100000000" step="0.01" />
                </label>
              </div>
            </fieldset>

            <fieldset className="application-fieldset application-consent">
              <legend>05 &nbsp; Review and consent</legend>
              <label className="application-checkbox">
                <input name="contact_consent" type="checkbox" required />
                I agree Upstart Ltd. Loans may contact me about this application.
              </label>
              <label className="application-checkbox">
                <input name="accuracy_confirmation" type="checkbox" required />
                I confirm the information provided is complete and accurate to the best of my knowledge.
              </label>
              <label className="application-checkbox">
                <input name="application_data_consent" type="checkbox" required />
                I consent to Upstart storing and reviewing these details via Supabase for this application.
              </label>
              <p className="application-disclaimer">
                Submitting an application does not guarantee approval. Do not enter government ID numbers, bank account details, or passwords.
              </p>
            </fieldset>

            <p className="application-connection-note" role="status">
              {!supabase
                ? "Submission is disabled until the Supabase project URL and public anon key are configured in .env.local."
                : "Supabase is configured. Your application will be submitted when you continue."}
            </p>
            <button type="submit" className="button button-lime application-submit" disabled={!supabase || submissionStatus?.type === "pending"}>
              {submissionStatus?.type === "pending" ? "Saving…" : "Continue to create account"} <ArrowIcon />
            </button>
            {!applicationFlow.showAccountPage && submissionStatus && (
              <p className={`application-message is-${submissionStatus.type}`} role="status">
                {submissionStatus.message}
              </p>
            )}
            <p className="application-disclaimer">
              Upstart may request further documentation through a secure process if needed. No government ID or bank credentials are requested on this form.
            </p>
          </form>
        </div>
      </main>
      {applicationFlow.showAccountPage && (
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
                    disabled={!supabase || submissionStatus?.type === "pending"}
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
      )}
      <footer className="application-footer">
        <span>UPSTART LTD. LOANS · THE BAHAMAS</span>
        <a href="/">Return to home ↑</a>
      </footer>
    </div>
  );
}

function DashboardPage() {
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

function LandingPage() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [loanAmount, setLoanAmount] = useState(10000);
  const [termMonths, setTermMonths] = useState(36);
  const [splashVisible, setSplashVisible] = useState(true);
  const [splashLeaving, setSplashLeaving] = useState(false);
  const splashDismissed = useRef(false);
  const splashExitTimer = useRef(null);

  function dismissSplash() {
    if (splashDismissed.current) return;
    splashDismissed.current = true;
    setSplashLeaving(true);
    splashExitTimer.current = window.setTimeout(() => setSplashVisible(false), 500);
  }

  useEffect(() => {
    const timer = window.setTimeout(dismissSplash, 2000);
    return () => {
      window.clearTimeout(timer);
      if (splashExitTimer.current) window.clearTimeout(splashExitTimer.current);
    };
  }, []);

  function handleSubmit(event) {
    event.preventDefault();
    setSubmitted(true);
  }

  function closeMenu() {
    setMenuOpen(false);
  }

  return (
    <>
      {splashVisible && (
        <div
          className={`splash-screen${splashLeaving ? " is-leaving" : ""}`}
          role="dialog"
          aria-modal="true"
          aria-label="Upstart Loans welcome"
        >
          <div className="splash-content">
            <img className="splash-logo" src={brandLogo} alt="Upstart Ltd. Loans" />
            <span className="splash-rule" />
            <p>Fast, fair finance<br /><em>to lift you higher.</em></p>
            <button type="button" className="splash-skip" onClick={dismissSplash}>
              Skip intro <ArrowIcon />
            </button>
          </div>
          <span className="splash-progress" aria-hidden="true" />
        </div>
      )}
      <header className="site-header">
        <div className="header-inner">
          <a className="brand" href="#home" aria-label="Upstart Loans home" onClick={closeMenu}>
            <img src={brandLogo} alt="Upstart Ltd. Loans" />
          </a>
          <button
            type="button"
            className="menu-toggle"
            aria-expanded={menuOpen}
            aria-controls="primary-navigation"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            <span className="sr-only">{menuOpen ? "Close menu" : "Open menu"}</span>
            <span />
            <span />
          </button>
          <nav id="primary-navigation" className={menuOpen ? "navigation is-open" : "navigation"}>
            <a href="#loans" onClick={closeMenu}>Our loans</a>
            <a href="#estimator" onClick={closeMenu}>Estimate</a>
            <a href="#how-it-works" onClick={closeMenu}>How it works</a>
            <a href="#about" onClick={closeMenu}>About us</a>
            <a href="/apply" className="nav-cta" onClick={closeMenu}>
              Apply now <ArrowIcon />
            </a>
          </nav>
        </div>
      </header>

      <main>
        <section className="hero" id="home">
          <div className="hero-orbit hero-orbit-one" />
          <div className="hero-orbit hero-orbit-two" />
          <div className="hero-inner">
            <div className="hero-copy">
              <p className="eyebrow"><span className="eyebrow-mark" /> Proudly Bahamian finance</p>
              <h1>Fast, fair finance<br /><em>to lift you higher.</em></h1>
              <p className="hero-description">
                Whatever you’re working toward, our Bahamian team can help you
                explore a personal loan and understand your next steps. Start with
                a quick estimate, then apply when you’re ready.
              </p>
              <div className="hero-actions">
                <a className="button button-lime" href="/apply">
                  Start an application <ArrowIcon />
                </a>
                <a className="text-link" href="#loans">Explore our loans <span>↓</span></a>
              </div>
              <div className="hero-note">
                <span className="note-star">✳</span>
                <span>Here for your next chapter,<br /><strong>right here in The Bahamas.</strong></span>
              </div>
            </div>
            <div className="hero-art" aria-label="Abstract illustration of a sunrise over the islands">
              <div className="sun-disc"><span /></div>
              <div className="art-line art-line-one" />
              <div className="art-line art-line-two" />
              <div className="art-wave art-wave-back" />
              <div className="art-wave art-wave-front" />
              <div className="art-caption">
                <span className="caption-dot" />
                <span>YOUR NEXT CHAPTER<br /><strong>STARTS HERE</strong></span>
              </div>
              <span className="art-coordinate">25° 02' N &nbsp; 77° 20' W</span>
            </div>
          </div>
          <div className="hero-bottom">
            <span>PERSONAL LOANS, WITH A PERSONAL TOUCH</span>
            <span className="hero-scroll">SCROLL TO EXPLORE <span>↓</span></span>
          </div>
        </section>

        <section className="intro-section" id="about">
          <div className="section-kicker"><span>01</span> A little about us</div>
          <div className="intro-content">
            <h2>Finance for real life<br /><em>in The Bahamas.</em></h2>
            <div className="intro-copy">
              <p>
                Upstart Ltd. Loans is a Bahamian company built around a more personal
                borrowing experience. We know every plan is different, so we focus on
                listening first, explaining your options clearly, and helping you take
                a considered next step.
              </p>
              <a className="text-link dark-link" href="/apply">Talk with our team <ArrowIcon diagonal /></a>
            </div>
          </div>
          <div className="intro-stamp" aria-hidden="true">BAHAMAS<br /><span>MADE FOR</span><br />WHAT’S NEXT</div>
        </section>

        <section className="loans-section" id="loans">
          <div className="loans-header">
            <div>
              <div className="section-kicker light-kicker"><span>02</span> Ways we can help</div>
              <h2>A little help.<br /><em>A lot of possibility.</em></h2>
            </div>
            <p>From a personal expense to consolidating debt, start with the kind of support you’re looking for. Our team can discuss options and terms with you.</p>
          </div>
          <div className="service-grid">
            {services.map((service) => (
              <a className="service-card" href="/apply" aria-label={`Learn more about ${service.title} and apply`} key={service.number}>
                <div className="service-card-top">
                  <span>{service.number}</span>
                  <span className="service-icon">{service.icon}</span>
                </div>
                <h3>{service.title}</h3>
                <p>{service.copy}</p>
                <span className="service-card-link" aria-hidden="true">
                  <ArrowIcon diagonal />
                </span>
              </a>
            ))}
          </div>
          <p className="section-footnote">Loan options, rates, terms, and approval depend on assessment of your application.</p>
        </section>

        <section className="estimator-section" id="estimator">
          <div className="section-kicker"><span>03</span> A clearer place to start</div>
          <div className="estimator-heading">
            <h2>Get a feel for<br /><em>the numbers.</em></h2>
            <p>Choose an amount and repayment term to see one indicative monthly figure. Your final rate and payment depend on your application.</p>
          </div>
          <div className="estimator-layout">
            <div className="estimator-card">
              <div className="estimator-card-top">
                <span>LOAN ESTIMATOR</span>
                <span className="estimate-pill">INDICATIVE ONLY</span>
              </div>
              <label className="estimator-label" htmlFor="loan-amount">
                Loan amount <strong>{formatBSD(loanAmount)}</strong>
              </label>
              <input
                className="estimator-range"
                id="loan-amount"
                type="range"
                min={MIN_LOAN_AMOUNT}
                max={MAX_LOAN_AMOUNT}
                step="500"
                value={loanAmount}
                aria-label="Loan amount in Bahamian dollars"
                onChange={(event) => setLoanAmount(Number(event.target.value))}
              />
              <div className="range-limits"><span>BSD $500 min</span><span>BSD $50,000 max</span></div>

              <label className="estimator-label term-label" htmlFor="loan-term">
                Repayment term <strong>{termMonths} months</strong>
              </label>
              <input
                className="estimator-range"
                id="loan-term"
                type="range"
                min={MIN_TERM_MONTHS}
                max={MAX_TERM_MONTHS}
                step="1"
                value={termMonths}
                aria-label="Repayment term in months"
                onChange={(event) => setTermMonths(Number(event.target.value))}
              />
              <div className="range-limits"><span>6 months</span><span>84 months</span></div>

              <div className="payment-estimate" aria-live="polite">
                <span>Estimated monthly payment</span>
                <strong>
                  {formatBSD(monthlyPayment(loanAmount, termMonths, ILLUSTRATIVE_APR), 2)}
                </strong>
                <small>Illustrative at {ILLUSTRATIVE_APR}% APR</small>
              </div>
              <p className="estimator-disclaimer">
                Illustrative only, calculated using monthly repayments on a reducing balance at the midpoint of the stated {MIN_APR}%–{MAX_APR}% APR range. Fees, final terms, and approval may affect actual payments.
              </p>
              <a className="button button-dark estimator-apply" href="/apply">
                Continue to application <ArrowIcon />
              </a>
            </div>
            <div className="phone-preview" aria-label="Mobile device preview of the loan estimator">
              <div className="phone-frame">
                <div className="phone-screen">
                  <div className="phone-status"><span>9:41</span><span className="phone-status-icons">● ▰</span></div>
                  <div className="phone-app-brand"><span className="phone-brand-mark">U</span> UPSTART</div>
                  <p className="phone-greeting">Your next step,<br /><strong>made a little clearer.</strong></p>
                  <div className="phone-estimate-card">
                    <span>YOUR ESTIMATED PAYMENT</span>
                    <strong>{formatBSD(monthlyPayment(loanAmount, termMonths, ILLUSTRATIVE_APR), 0)}</strong>
                    <small>per month · at {ILLUSTRATIVE_APR}% APR</small>
                    <div className="phone-card-divider" />
                    <span>LOAN AMOUNT</span>
                    <b>{formatBSD(loanAmount)}</b>
                    <span>TERM</span>
                    <b>{termMonths} months</b>
                  </div>
                  <a className="phone-app-button" href="/apply">Explore your estimate <ArrowIcon /></a>
                  <span className="phone-preview-caption">MOBILE EXPERIENCE PREVIEW</span>
                </div>
              </div>
              <span className="phone-orbit phone-orbit-one" />
              <span className="phone-orbit phone-orbit-two" />
            </div>
          </div>
        </section>

        <section className="process-section" id="how-it-works">
          <div className="process-heading">
            <div className="section-kicker"><span>04</span> How the process works</div>
            <h2>Let’s take it<br /><em>one step at a time.</em></h2>
          </div>
          <div className="step-list">
            {steps.map(([number, title, copy]) => (
              <article className="step-row" key={number}>
                <span className="step-number">{number}</span>
                <h3>{title}</h3>
                <p>{copy}</p>
                <span className="step-arrow"><ArrowIcon diagonal /></span>
              </article>
            ))}
          </div>
          <a className="button button-dark process-apply" href="/apply">
            Take the first step <ArrowIcon />
          </a>
        </section>

        <section className="contact-section" id="contact">
          <div className="contact-decoration" aria-hidden="true"><span>U</span></div>
          <div className="contact-content">
            <div className="section-kicker light-kicker"><span>05</span> Start with a hello</div>
            <h2>Your next step<br />starts with <em>a chat.</em></h2>
            <p>Have questions before you apply? Send a quick enquiry, or go straight to the application when you’re ready.</p>
            <a className="button button-lime contact-apply" href="/apply">
              Apply for a loan <ArrowIcon />
            </a>
            <form className="contact-form" onSubmit={handleSubmit}>
              <label htmlFor="email">Your email address</label>
              <div className="input-row">
                <input
                  type="email"
                  id="email"
                  name="email"
                  placeholder="you@example.com"
                  required
                  onChange={() => setSubmitted(false)}
                />
                <button className="button button-lime" type="submit" aria-label="Send your contact request">
                  Let’s talk <ArrowIcon />
                </button>
              </div>
              {submitted && (
                <p className="form-message" role="status">
                  This preview form isn’t connected yet, so your information hasn’t been sent.
                </p>
              )}
              <p className="form-disclaimer">
                This preview form isn’t connected to a live inbox and won’t submit your information.
              </p>
            </form>
          </div>
          <div className="contact-side-note">UPSTART LTD. LOANS <span>•</span> THE BAHAMAS</div>
        </section>
      </main>

      <footer className="site-footer">
        <a className="footer-brand" href="#home"><img src={brandLogo} alt="Upstart Ltd. Loans" /></a>
        <p>Made for what’s next.</p>
        <span>© {new Date().getFullYear()} Upstart Ltd. Loans</span>
        <a className="back-top" href="#home">Back to top ↑</a>
      </footer>
    </>
  );
}

function App() {
  if (window.location.pathname === "/apply") return <ApplicationPage />;
  if (window.location.pathname === "/dashboard") return <DashboardPage />;
  return <LandingPage />;
}

export default App;
