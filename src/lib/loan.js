export const MIN_LOAN_AMOUNT = 500;
export const MAX_LOAN_AMOUNT = 50000;
export const MIN_APR = 9;
export const MAX_APR = 16;
export const ILLUSTRATIVE_APR = (MIN_APR + MAX_APR) / 2;
export const MIN_TERM_MONTHS = 6;
export const MAX_TERM_MONTHS = 84;

export function formatBSD(amount, fractionDigits = 0) {
  return `BSD $${new Intl.NumberFormat("en-US", {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(amount)}`;
}

export function monthlyPayment(principal, months, annualRate) {
  const monthlyRate = annualRate / 1200;
  return (principal * monthlyRate) / (1 - (1 + monthlyRate) ** -months);
}
