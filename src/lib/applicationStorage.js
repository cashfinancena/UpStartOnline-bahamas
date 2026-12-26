export const PENDING_APPLICATION_KEY = "upstart.pendingLoanApplication";
export const DASHBOARD_SUMMARY_KEY = "upstart.dashboardSummary";

export function restorePendingApplication() {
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

export function readDashboardSummary() {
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
