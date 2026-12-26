import React, { useState } from "react";
import brandLogo from "../../image/upstart-logo-blended.png";
import ArrowIcon from "../components/ArrowIcon.jsx";
import CreateAccountPage from "./CreateAccountPage.jsx";
import { supabase } from "../supabaseClient.js";
import {
  ILLUSTRATIVE_APR,
  MAX_LOAN_AMOUNT,
  MAX_TERM_MONTHS,
  MIN_LOAN_AMOUNT,
  MIN_TERM_MONTHS,
  formatBSD,
  monthlyPayment,
} from "../lib/loan.js";
import {
  DASHBOARD_SUMMARY_KEY,
  PENDING_APPLICATION_KEY,
  restorePendingApplication,
} from "../lib/applicationStorage.js";

function describeServiceError(error) {
  const message = error && typeof error.message === "string"
    ? error.message
    : "Unknown Supabase error.";
  const code = error && typeof error.code === "string" ? " (" + error.code + ")" : "";
  return message + code;
}

export default function ApplyPage() {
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
        <CreateAccountPage
          applicationFlow={applicationFlow}
          setApplicationFlow={setApplicationFlow}
          accountPassword={accountPassword}
          setAccountPassword={setAccountPassword}
          submissionStatus={submissionStatus}
          setSubmissionStatus={setSubmissionStatus}
          handleCreateAccount={handleCreateAccount}
          discardSavedApplication={discardSavedApplication}
          supabaseConfigured={Boolean(supabase)}
        />
      )}
      <footer className="application-footer">
        <span>UPSTART LTD. LOANS · THE BAHAMAS</span>
        <a href="/">Return to home ↑</a>
      </footer>
    </div>
  );
}

