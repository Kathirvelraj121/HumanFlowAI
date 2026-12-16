import { Link } from "react-router";
import { cn } from "@/utils/cn";

/**
 * Signature octagonal / hexagonal molten-amber glowing CTA button
 * matching the DISCOVER / LEARN MORE / SEND buttons in the reference UI.
 */
export function EmberButton({
  children,
  to,
  href,
  onClick,
  type = "button",
  disabled = false,
  size = "default",
  className,
  innerClassName,
  ...props
}) {
  const sizeStyles = {
    sm: "px-5 py-2 text-[10px]",
    default: "px-8 py-2.5 text-[11px]",
    lg: "px-10 py-3 text-[12px]",
  }[size];

  const inner = (
    <span className={cn("ember-btn-inner", sizeStyles, innerClassName)}>
      {children}
    </span>
  );

  if (to) {
    return (
      <Link to={to} className={cn("ember-btn", className)} {...props}>
        {inner}
      </Link>
    );
  }

  if (href) {
    return (
      <a href={href} className={cn("ember-btn", className)} {...props}>
        {inner}
      </a>
    );
  }

  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={cn("ember-btn disabled:opacity-45 disabled:pointer-events-none", className)}
      {...props}
    >
      {inner}
    </button>
  );
}
