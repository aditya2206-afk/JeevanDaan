import React from "react";
import { cn } from "../../utils/helpers";

export const StatusBadge = ({
  status,
  text,
  label,
  tone = "default",
  size = "default",
  icon: Icon,
  iconClassName,
  className,
  ...props
}) => {
  const toneClasses = {
    default: "bg-gray-100 text-gray-700 border border-gray-200",
    primary: "bg-[#FFF1F2] text-[#C8102E] border border-red-200",
    info: "bg-blue-50 text-blue-700 border border-blue-200",
    success: "bg-emerald-50 text-emerald-700 border border-emerald-200",
    warning: "bg-amber-50 text-amber-700 border border-amber-200",
    danger: "bg-red-50 text-red-700 border border-red-200",
    critical: "bg-[#FFF1F2] text-red-700 border border-red-200",
    healthy: "bg-emerald-50 text-emerald-700 border border-emerald-200",
    eligible: "bg-emerald-50 text-emerald-700 border border-emerald-200",
    rest: "bg-amber-50 text-amber-700 border border-amber-200",
  };

  const sizeClasses = {
    small: "px-2 py-0.5 text-[11px]",
    default: "px-2.5 py-1 text-xs",
    large: "px-3 py-1.5 text-sm",
  };

  const displayText = text || label || status || "";

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full font-semibold uppercase tracking-wider whitespace-nowrap",
        toneClasses[tone] || toneClasses.default,
        sizeClasses[size] || sizeClasses.default,
        className
      )}
      {...props}
    >
      {Icon && <Icon className={iconClassName || "w-3 h-3"} />}
      <span>{displayText}</span>
    </span>
  );
};

export const StatusDot = ({ tone = "default", className }) => {
  const toneColors = {
    default: "bg-gray-500",
    primary: "bg-[#C8102E]",
    info: "bg-blue-500",
    success: "bg-emerald-500",
    warning: "bg-amber-500",
    danger: "bg-red-500",
    critical: "bg-red-600",
    healthy: "bg-emerald-500",
  };

  return (
    <span
      className={cn("w-2 h-2 rounded-full inline-block shrink-0", toneColors[tone] || toneColors.default, className)}
    />
  );
};

export const HealthStatus = ({ quantity, expiryDate }) => {
  const today = new Date();
  const expiry = new Date(expiryDate);
  const daysUntilExpiry = Math.ceil((expiry - today) / (1000 * 60 * 60 * 24));

  if (expiry <= today) return { status: "expired", label: "Expired", tone: "critical" };
  if (daysUntilExpiry <= 3) return { status: "critical", label: "Critical", tone: "critical" };
  if (daysUntilExpiry <= 7) return { status: "warning", label: "Expiring Soon", tone: "warning" };
  if (quantity < 5) return { status: "low", label: "Low Stock", tone: "warning" };
  return { status: "good", label: "Healthy", tone: "healthy" };
};

export default StatusBadge;
