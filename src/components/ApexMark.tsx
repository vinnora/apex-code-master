// The Apex Code Master mark: a summit caret over a pair of code brackets, with a star at the peak.
// The caret uses currentColor so it turns light on dark themes; the brackets and star stay orange.
export default function ApexMark({ size = 32, className = "" }: { size?: number; className?: string }) {
  return (
    <svg className={`apex-mark ${className}`} viewBox="100 100 1054 1054" width={size} height={size} aria-hidden="true" focusable="false">
      <path d="M184 1079 L626 443 L1068 1079" fill="none" stroke="currentColor" strokeWidth="143" strokeLinecap="round" strokeLinejoin="round" />
      <path
        d="M559 862 L450 960 L559 1063 M693 862 L802 960 L693 1063"
        fill="none"
        stroke="#F36B21"
        strokeWidth="84"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M626 120 L660 196 L736 230 L660 264 L626 340 L592 264 L516 230 L592 196 Z" fill="#F36B21" stroke="#F36B21" strokeWidth="14" strokeLinejoin="round" />
    </svg>
  );
}
