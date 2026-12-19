// Небольшие иконки в виде SVG — без сторонних библиотек.
type Props = { className?: string };

const base = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  viewBox: "0 0 24 24",
  "aria-hidden": true,
};

export function WifiIcon({ className = "size-5" }: Props) {
  return (
    <svg {...base} className={className}>
      <path d="M2 8.8a15 15 0 0 1 20 0" />
      <path d="M5 12.4a10 10 0 0 1 14 0" />
      <path d="M8.5 15.9a5 5 0 0 1 7 0" />
      <circle cx="12" cy="19.5" r="1" fill="currentColor" />
    </svg>
  );
}

export function WifiOffIcon({ className = "size-5" }: Props) {
  return (
    <svg {...base} className={className}>
      <path d="M2 2l20 20" />
      <path d="M8.5 15.9a5 5 0 0 1 7 0" />
      <path d="M5 12.4a10 10 0 0 1 4.2-2.6" />
      <path d="M2 8.8a15 15 0 0 1 4.3-2.9" />
      <path d="M10.7 5.1A15 15 0 0 1 22 8.8" />
      <path d="M16.9 10.5A10 10 0 0 1 19 12.4" />
      <circle cx="12" cy="19.5" r="1" fill="currentColor" />
    </svg>
  );
}

export function LeaveIcon({ className = "size-5" }: Props) {
  return (
    <svg {...base} className={className}>
      <path d="M14 4h5a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-5" />
      <path d="M10 16l-4-4 4-4" />
      <path d="M6 12h10" />
    </svg>
  );
}

export function CheckIcon({ className = "size-5" }: Props) {
  return (
    <svg {...base} className={className}>
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}

export function ClockIcon({ className = "size-5" }: Props) {
  return (
    <svg {...base} className={className}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  );
}

export function DownloadIcon({ className = "size-5" }: Props) {
  return (
    <svg {...base} className={className}>
      <path d="M12 4v11" />
      <path d="M7 10l5 5 5-5" />
      <path d="M5 20h14" />
    </svg>
  );
}

export function TrashIcon({ className = "size-5" }: Props) {
  return (
    <svg {...base} className={className}>
      <path d="M4 7h16" />
      <path d="M9 7V4h6v3" />
      <path d="M6 7l1 13h10l1-13" />
    </svg>
  );
}

export function PlusIcon({ className = "size-5" }: Props) {
  return (
    <svg {...base} className={className}>
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

export function UsersIcon({ className = "size-5" }: Props) {
  return (
    <svg {...base} className={className}>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5" />
      <path d="M16 4.6a3.5 3.5 0 0 1 0 6.8" />
      <path d="M18.5 14.8c1.6.8 2.6 2.5 3 5.2" />
    </svg>
  );
}

// Клавиша Enter: стрелка вниз и влево
export function EnterIcon({ className = "size-5" }: Props) {
  return (
    <svg {...base} strokeWidth={2.5} className={className}>
      <path d="M19 5v6a3 3 0 0 1-3 3H6" />
      <path d="M10 9.5 5.5 14l4.5 4.5" />
    </svg>
  );
}

export function PlayIcon({ className = "size-5" }: Props) {
  return (
    <svg {...base} className={className}>
      <path d="M8 5.8v12.4a1 1 0 0 0 1.5.86l10.1-6.2a1 1 0 0 0 0-1.72L9.5 4.94A1 1 0 0 0 8 5.8z" fill="currentColor" />
    </svg>
  );
}

export function ArrowRightIcon({ className = "size-5" }: Props) {
  return (
    <svg {...base} strokeWidth={2.5} className={className}>
      <path d="M5 12h14" />
      <path d="m13 6 6 6-6 6" />
    </svg>
  );
}

export function InfoIcon({ className = "size-5" }: Props) {
  return (
    <svg {...base} className={className}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5" />
      <circle cx="12" cy="7.8" r="0.6" fill="currentColor" />
    </svg>
  );
}

// Презентация: экран на подставке
export function SlidesIcon({ className = "size-5" }: Props) {
  return (
    <svg {...base} className={className}>
      <path d="M3 4h18" />
      <path d="M5 4v10h14V4" />
      <path d="M12 14v3M8 20l4-3 4 3" />
    </svg>
  );
}

// Открывается в новой вкладке
export function ExternalIcon({ className = "size-5" }: Props) {
  return (
    <svg {...base} className={className}>
      <path d="M14 4h6v6" />
      <path d="M20 4l-9 9" />
      <path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
    </svg>
  );
}

export function FlameIcon({ className = "size-5" }: Props) {
  return (
    <svg {...base} className={className} fill="currentColor" stroke="none">
      <path d="M12.6 2.2c.3 2.9-1 4.6-2.4 6.2C8.7 10 7 11.8 7 14.8 7 18.8 9.6 22 12.8 22c3.5 0 6.2-2.8 6.2-6.7 0-3-1.5-5-2.7-6.4-.3 1.4-1 2.5-2 3 .4-3.8-.5-7.3-1.7-9.7Zm-.2 10.5c1.7 1.5 2.9 3 2.9 4.9 0 1.7-1.2 3-2.7 3-1.6 0-2.8-1.3-2.8-3 0-1.4.9-2.5 1.8-3.4.2.8.6 1.4 1.3 1.7-.1-1.1-.1-2.1-.5-3.2Z" />
    </svg>
  );
}

export function PauseIcon({ className = "size-5" }: Props) {
  return (
    <svg {...base} className={className}>
      <path d="M9 5v14M15 5v14" />
    </svg>
  );
}

export function CrossIcon({ className = "size-5" }: Props) {
  return (
    <svg {...base} className={className}>
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  );
}
