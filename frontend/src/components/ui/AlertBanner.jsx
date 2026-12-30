import React from "react";
import { Link } from "react-router-dom";
import { cn } from "../../utils/helpers";

export const AlertBanner = ({
  type = "warning",
  title,
  description,
  message,
  ctaText,
  actionLabel,
  ctaHref,
  onAction,
  action,
  icon: Icon,
  children,
  className,
  ...props
}) => {
  const variants = {
    warning: {
      border: "border-amber-200",
      bg: "bg-gradient-to-r from-amber-50/90 via-amber-50/50 to-white",
      icon: "bg-amber-100 text-amber-700",
      title: "text-amber-900",
      desc: "text-amber-700",
      cta: "bg-amber-600 hover:bg-amber-700 text-white",
    },
    danger: {
      border: "border-red-200",
      bg: "bg-gradient-to-r from-red-50/90 via-red-50/50 to-white",
      icon: "bg-red-100 text-red-700",
      title: "text-red-900",
      desc: "text-red-700",
      cta: "bg-red-600 hover:bg-red-700 text-white",
    },
    info: {
      border: "border-blue-200",
      bg: "bg-gradient-to-r from-blue-50/90 via-blue-50/50 to-white",
      icon: "bg-blue-100 text-blue-700",
      title: "text-blue-900",
      desc: "text-blue-700",
      cta: "bg-blue-600 hover:bg-blue-700 text-white",
    },
    success: {
      border: "border-emerald-200",
      bg: "bg-gradient-to-r from-emerald-50/90 via-emerald-50/50 to-white",
      icon: "bg-emerald-100 text-emerald-700",
      title: "text-emerald-900",
      desc: "text-emerald-700",
      cta: "bg-emerald-600 hover:bg-emerald-700 text-white",
    },
    critical: {
      border: "border-red-200",
      bg: "bg-gradient-to-r from-[#FFF1F2] via-[#FFF1F2]/60 to-white",
      icon: "bg-red-100 text-[#C8102E]",
      title: "text-[#800D1B]",
      desc: "text-red-700",
      cta: "bg-[#C8102E] hover:bg-[#800D1B] text-white",
    },
  };

  const variant = variants[type] || variants.warning;
  const bodyText = description || message;
  const buttonText = ctaText || actionLabel || action?.label;
  const clickHandler = onAction || action?.onClick;

  if (children) {
    return (
      <div
        className={cn(
          "rounded-2xl border p-4 shadow-xs",
          variant.border,
          variant.bg,
          className
        )}
        {...props}
      >
        {children}
      </div>
    );
  }

  return (
    <div
      className={cn(
        "rounded-2xl border p-5 flex items-center justify-between gap-4 shadow-xs transition-all",
        variant.border,
        variant.bg,
        className
      )}
      {...props}
    >
      <div className="flex items-center gap-3.5 min-w-0">
        {Icon && (
          <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center shrink-0", variant.icon)}>
            <Icon className="w-5 h-5" />
          </div>
        )}
        <div className="min-w-0">
          {title && <p className={cn("text-sm font-bold", variant.title)}>{title}</p>}
          {bodyText && <p className={cn("text-xs mt-0.5", variant.desc)}>{bodyText}</p>}
        </div>
      </div>

      {buttonText && ctaHref && (
        <Link
          to={ctaHref}
          className={cn("px-3.5 py-2 rounded-xl text-xs font-semibold shrink-0 transition-colors", variant.cta)}
        >
          {buttonText}
        </Link>
      )}
      {buttonText && !ctaHref && clickHandler && (
        <button
          type="button"
          onClick={clickHandler}
          className={cn("px-3.5 py-2 rounded-xl text-xs font-semibold shrink-0 transition-colors", variant.cta)}
        >
          {buttonText}
        </button>
      )}
    </div>
  );
};

export const InlineAlert = ({ type = "info", title, description, icon: Icon, className, ...props }) => {
  const variants = {
    info: { border: "border-blue-200", bg: "bg-blue-50", icon: "text-blue-600", title: "text-blue-900", desc: "text-blue-700" },
    warning: { border: "border-amber-200", bg: "bg-amber-50", icon: "text-amber-600", title: "text-amber-900", desc: "text-amber-700" },
    danger: { border: "border-red-200", bg: "bg-red-50", icon: "text-red-600", title: "text-red-900", desc: "text-red-700" },
  };
  const variant = variants[type] || variants.info;

  return (
    <div className={cn("rounded-xl border p-4 flex items-start gap-3", variant.border, variant.bg, className)} {...props}>
      {Icon && <Icon className={cn("w-5 h-5 mt-0.5", variant.icon)} />}
      <div>
        <p className={cn("text-sm font-bold", variant.title)}>{title}</p>
        <p className={cn("text-xs", variant.desc)}>{description}</p>
      </div>
    </div>
  );
};

export default AlertBanner;
