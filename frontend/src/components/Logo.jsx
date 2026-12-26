function Logo({ light = false, size = "md" }) {
  const iconSize = size === "sm" ? 28 : size === "lg" ? 36 : 32;

  return (
    <span
      className={`brand-logo ${light ? "brand-logo--light" : ""} brand-logo--${size}`}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "10px",
        fontFamily: "var(--font-display)",
        fontWeight: 800,
        letterSpacing: "-0.025em",
        color: light ? "#ffffff" : "var(--slate-900)",
        fontSize: size === "sm" ? "16px" : size === "lg" ? "21px" : "18px",
        lineHeight: 1,
        whiteSpace: "nowrap",
      }}
    >
      <span
        style={{
          width: iconSize,
          height: iconSize,
          borderRadius: "10px",
          background: light
            ? "linear-gradient(135deg, #6366f1, #8b5cf6)"
            : "linear-gradient(135deg, #4f46e5, #7c3aed)",
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          color: "#ffffff",
          boxShadow: light
            ? "0 6px 16px rgba(99, 102, 241, 0.35)"
            : "0 6px 16px rgba(79, 70, 229, 0.28)",
          flexShrink: 0,
        }}
      >
        <svg
          width={Math.round(iconSize * 0.56)}
          height={Math.round(iconSize * 0.56)}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z" />
        </svg>
      </span>
      <span>
        Personalised
        <span style={{ color: light ? "#a5b4fc" : "var(--primary-600)" }}>
          Learner
        </span>
      </span>
    </span>
  );
}

export default Logo;
