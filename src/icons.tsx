export function MenuIcon() {
  return (
    <svg viewBox="0 0 18 16" width="14.4" height="16" aria-hidden="true">
      <path
        d="M1 .5a.5.5 0 1 0 0 1h15.71a.5.5 0 0 0 0-1H1ZM.5 8a.5.5 0 0 1 .5-.5h15.71a.5.5 0 0 1 0 1H1A.5.5 0 0 1 .5 8Zm0 7a.5.5 0 0 1 .5-.5h15.71a.5.5 0 0 1 0 1H1a.5.5 0 0 1-.5-.5Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function CartIcon() {
  return (
    <svg viewBox="0 0 40 40" width="32" height="32" fill="none" aria-hidden="true">
      <path
        d="m15.75 11.8-3.16-.01-.77 11.61a5 5 0 0 0 4.99 5.34h7.38a5 5 0 0 0 4.99-5.33l-.78-11.61Zm0 1h-2.22l-.71 10.67a4 4 0 0 0 3.99 4.27h7.38a4 4 0 0 0 4-4.27l-.72-10.67h-2.22v.63a4.75 4.75 0 1 1-9.5 0v-.63Zm8.5 0h-7.5v.63a3.75 3.75 0 1 0 7.5 0v-.63Z"
        fill="currentColor"
        fillRule="evenodd"
      />
    </svg>
  );
}

export function EyeIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M2 12c2.5-5 6.5-7 10-7s7.5 2 10 7c-2.5 5-6.5 7-10 7s-7.5-2-10-7Z"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <circle cx="12" cy="12" r="3" fill="currentColor" />
    </svg>
  );
}

const starPath =
  "M12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z";

export function StarRating() {
  return (
    <div className="stars" aria-label="4.5 out of 5 stars" role="img">
      {[0, 1, 2, 3].map((star) => (
        <svg className="star" viewBox="0 0 24 24" key={star} aria-hidden="true">
          <path d={starPath} />
        </svg>
      ))}
      <svg className="star" viewBox="0 0 24 24" aria-hidden="true">
        <defs>
          <clipPath id="half-star">
            <rect x="0" y="0" width="12" height="24" />
          </clipPath>
        </defs>
        <path className="star-bg" d={starPath} />
        <path className="star-fg" clipPath="url(#half-star)" d={starPath} />
      </svg>
    </div>
  );
}

export function DiscountIcon() {
  return (
    <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true">
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M7 0h3a2 2 0 0 1 2 2v3a1 1 0 0 1-.3.7l-6 6a1 1 0 0 1-1.4 0l-4-4a1 1 0 0 1 0-1.4l6-6A1 1 0 0 1 7 0Zm2 2a1 1 0 1 0 2 0 1 1 0 0 0-2 0Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function TimelineIcon({ type }: { type: "cart" | "truck" | "bag" }) {
  if (type === "cart") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="currentColor"
          d="M7 18c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2Zm10 0c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2ZM7.2 14h9.9c.9 0 1.7-.5 2-1.3l2.6-6.1A1 1 0 0 0 21.8 5H6.2L5.8 3.6A1 1 0 0 0 4.8 3H2a1 1 0 1 0 0 2h2.1l2.1 8.4-1 2.1A2 2 0 0 0 7 18h13a1 1 0 1 0 0-2H7l.2-.4Z"
        />
      </svg>
    );
  }

  if (type === "truck") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="currentColor"
          d="M3 6a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v3h2.6a2 2 0 0 1 1.6.8l1.6 2.1a2 2 0 0 1 .2 3.2V17a2 2 0 0 1-2 2h-1.1a3 3 0 0 1-5.8 0H10.9a3 3 0 0 1-5.8 0H5a2 2 0 0 1-2-2V6Zm14 0H5v11h.1a3 3 0 0 1 5.8 0H16V6Zm2 5v6h.1a3 3 0 0 1 5.8 0H23v-1.9l-1.6-2.1H19ZM8 20a1 1 0 1 0 0-2 1 1 0 0 0 0 2Zm11 0a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z"
        />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M7 7V6a5 5 0 0 1 10 0v1h3a1 1 0 0 1 1 1l-1.2 13a2 2 0 0 1-2 2H6.2a2 2 0 0 1-2-2L3 8a1 1 0 0 1 1-1h3Zm2 0h6V6a3 3 0 0 0-6 0v1Zm-2 4a1 1 0 1 0 2 0V9H7v2Zm8 0a1 1 0 1 0 2 0V9h-2v2Z"
      />
    </svg>
  );
}

export type FieldIconName =
  | "phone"
  | "user"
  | "pin"
  | "home"
  | "mail"
  | "city"
  | "state";

export function FieldIcon({ name }: { name: FieldIconName }) {
  const common = {
    width: 19,
    height: 19,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };

  if (name === "phone") {
    return (
      <svg {...common}>
        <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.69 2.8a2 2 0 0 1-.45 2.11L8.08 9.9a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.9.33 1.84.56 2.8.69A2 2 0 0 1 22 16.92Z" />
      </svg>
    );
  }

  if (name === "user") {
    return (
      <svg {...common}>
        <path d="M20 21a8 8 0 0 0-16 0" />
        <circle cx="12" cy="7" r="4" />
      </svg>
    );
  }

  if (name === "pin") {
    return (
      <svg {...common}>
        <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" />
        <circle cx="12" cy="10" r="2.5" />
      </svg>
    );
  }

  if (name === "home") {
    return (
      <svg {...common}>
        <path d="m3 11 9-8 9 8" />
        <path d="M5 10v10h14V10M9 20v-6h6v6" />
      </svg>
    );
  }

  if (name === "mail") {
    return (
      <svg {...common}>
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="m3 7 9 6 9-6" />
      </svg>
    );
  }

  if (name === "city") {
    return (
      <svg {...common}>
        <path d="M3 21h18M5 21V7l7-4 7 4v14M9 9h1M14 9h1M9 13h1M14 13h1M10 21v-4h4v4" />
      </svg>
    );
  }

  return (
    <svg {...common}>
      <path d="M4 21V5a2 2 0 0 1 2-2h9l5 5v13H4Z" />
      <path d="M14 3v6h6M8 13h8M8 17h6" />
    </svg>
  );
}

export function SocialIcon({ name }: { name: "facebook" | "x" | "instagram" | "linkedin" }) {
  if (name === "facebook") {
    return (
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
        <path
          fill="currentColor"
          d="M13.5 22v-8h2.8l.4-3.2h-3.2V8.7c0-.9.3-1.6 1.7-1.6H17V4.2c-.3 0-1.4-.2-2.6-.2-2.6 0-4.4 1.6-4.4 4.5v2.3H7V14h3v8h3.5Z"
        />
      </svg>
    );
  }

  if (name === "instagram") {
    return (
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.4" cy="6.6" r="1" fill="currentColor" stroke="none" />
      </svg>
    );
  }

  if (name === "linkedin") {
    return (
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
        <path
          fill="currentColor"
          d="M5.2 7.8a2.1 2.1 0 1 0 0-4.2 2.1 2.1 0 0 0 0 4.2ZM3.5 21h3.4V9.5H3.5V21ZM9.2 9.5V21h3.4v-6.1c0-1.7.8-2.7 2.2-2.7 1.3 0 2 .9 2 2.7V21h3.4v-6.8c0-3.3-1.8-5-4.3-5-1.8 0-2.9.8-3.5 1.7h-.1V9.5H9.2Z"
        />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true">
      <path
        fill="currentColor"
        d="M18.9 2H22l-6.8 7.8L23.2 22h-6.3l-4.9-6.4L6.4 22H3.2l7.3-8.4L1 2h6.5l4.4 5.9L18.9 2Zm-1.1 18h1.7L7.1 3.9H5.3L17.8 20Z"
      />
    </svg>
  );
}