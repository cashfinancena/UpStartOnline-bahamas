create table if not exists public.loan_applications (
  id uuid primary key default gen_random_uuid(),
  submitted_at timestamptz not null default now(),
  full_name text not null check (char_length(btrim(full_name)) between 2 and 120),
  email text not null check (char_length(email) between 3 and 254),
  phone text check (phone is null or char_length(phone) <= 40),
  residential_address text not null check (char_length(btrim(residential_address)) between 5 and 240),
  city text not null check (char_length(btrim(city)) between 1 and 100),
  island text not null check (char_length(btrim(island)) between 1 and 100),
  loan_amount numeric(12, 2) not null check (
    loan_amount between 500 and 50000 and mod(loan_amount, 500) = 0
  ),
  loan_term_months integer not null check (loan_term_months between 6 and 84),
  loan_purpose text not null check (
    loan_purpose in ('Personal expense', 'Debt consolidation', 'Vehicle purchase', 'Home improvement', 'Other')
  ),
  employment_status text not null check (
    employment_status in ('Employed full-time', 'Employed part-time', 'Self-employed', 'Retired', 'Not currently employed', 'Other')
  ),
  employer_name text check (employer_name is null or char_length(employer_name) <= 160),
  occupation text check (occupation is null or char_length(occupation) <= 120),
  monthly_gross_income numeric(12, 2) not null check (monthly_gross_income between 0 and 100000000),
  other_monthly_income numeric(12, 2) not null default 0 check (other_monthly_income between 0 and 100000000),
  housing_status text not null check (
    housing_status in ('Renting', 'Own with mortgage', 'Own outright', 'Living with family', 'Other')
  ),
  monthly_housing_cost numeric(12, 2) not null check (monthly_housing_cost between 0 and 100000000),
  monthly_living_expenses numeric(12, 2) not null check (monthly_living_expenses between 0 and 100000000),
  monthly_debt_payments numeric(12, 2) not null default 0 check (monthly_debt_payments between 0 and 100000000),
  contact_consent boolean not null check (contact_consent),
  accuracy_confirmation boolean not null check (accuracy_confirmation),
  privacy_consent boolean not null check (privacy_consent),
  application_data_consent boolean not null check (application_data_consent)
);

alter table public.loan_applications
  add column if not exists application_data_consent boolean not null default false;

alter table public.loan_applications
  add column if not exists privacy_consent boolean not null default false;

alter table public.loan_applications
  drop constraint if exists loan_applications_privacy_notice_acknowledgement_check;

alter table public.loan_applications enable row level security;

revoke all on table public.loan_applications from public, anon, authenticated;
grant insert on table public.loan_applications to anon, authenticated;

drop policy if exists "Allow application submissions" on public.loan_applications;
create policy "Allow application submissions"
  on public.loan_applications
  for insert
  to anon, authenticated
  with check (contact_consent and accuracy_confirmation and privacy_consent and application_data_consent);
