import React, { useEffect, useRef, useState } from "react";
import brandLogo from "../image/upstart-logo-blended.png";
import ArrowIcon from "./components/ArrowIcon.jsx";
import ApplyPage from "./pages/ApplyPage.jsx";
import DashboardPage from "./pages/DashboardPage.jsx";
import {
  ILLUSTRATIVE_APR,
  MAX_APR,
  MAX_LOAN_AMOUNT,
  MAX_TERM_MONTHS,
  MIN_APR,
  MIN_LOAN_AMOUNT,
  MIN_TERM_MONTHS,
  formatBSD,
  monthlyPayment,
} from "./lib/loan.js";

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
  if (window.location.pathname === "/apply") return <ApplyPage />;
  if (window.location.pathname === "/dashboard") return <DashboardPage />;
  return <LandingPage />;
}

export default App;
