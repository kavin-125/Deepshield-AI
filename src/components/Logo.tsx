interface LogoProps {
  className?: string;
  showWordmark?: boolean;
}

export function DeepShieldLogo({ className = '', showWordmark = true }: LogoProps) {
  return (
    <span className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 ${className}`}>
      <svg
        width="28"
        height="28"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <path
          d="M16 2.5L5.2 6.8V15.4C5.2 22.1 9.8 27.6 16 29.5C22.2 27.6 26.8 22.1 26.8 15.4V6.8L16 2.5Z"
          fill="#0E1A33"
          stroke="#22D3EE"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path
          d="M16 7.5L10.5 11.2V16.8L16 20.5L21.5 16.8V11.2L16 7.5Z"
          stroke="#22D3EE"
          strokeOpacity="0.65"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <circle cx="16" cy="14" r="2.2" fill="#22D3EE" />
        <path
          d="M16 7.5V11.8M16 16.2V20.5M10.5 11.2L14 13M21.5 11.2L18 13M10.5 16.8L14 15M21.5 16.8L18 15"
          stroke="#22D3EE"
          strokeOpacity="0.55"
          strokeWidth="1"
        />
      </svg>
      {showWordmark && (
        <span className="font-display text-[17px] font-bold tracking-tight text-slate-50">
          DeepShield <span className="text-cyan-400">AI</span>
        </span>
      )}
    </span>
  );
}
