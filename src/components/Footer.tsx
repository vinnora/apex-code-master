import { VinnoraLogo } from "./Orbi";

// Site footer. The root layout shows it under every page; the problem workspace fills the screen,
// so it places its own copy at the end of the right-hand pane instead.
export default function Footer({ className = "" }: { className?: string }) {
  return (
    <footer className={`foot ${className}`}>
      <span>Code compiles and runs in a real Salesforce org. Every run is rolled back, so no test data is saved.</span>
      <span className="foot-brand">
        Apex Code Master is powered by
        <a href="https://www.vinnora.com" target="_blank" rel="noopener noreferrer" className="foot-logo">
          <VinnoraLogo height={11} />
        </a>
        <span>Vinnorasoft Tech Solutions Pvt Ltd</span>
      </span>
    </footer>
  );
}
