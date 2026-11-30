// Site footer. The root layout shows it under every page; the problem workspace fills the screen,
// so it places its own copy at the end of the right-hand pane instead.
export default function Footer({ className = "" }: { className?: string }) {
  return (
    <footer className={`foot ${className}`}>
      <span>Code compiles and runs in a real Salesforce org. Every run is rolled back, so no test data is saved.</span>
      <span>
        Apex Code Master is powered by <strong>Vinnora</strong> · Vinnorasoft Tech Solutions Pvt Ltd · www.vinnora.com
      </span>
    </footer>
  );
}
