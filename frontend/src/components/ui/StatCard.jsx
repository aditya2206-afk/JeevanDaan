import React from "react";
import { cn } from "../../utils/helpers";

export const StatCard = ({
  icon: Icon,
  label,
  title,
  value,
  suffix,
  change,
  changeType = "default",
  trend,
  trendIcon: TrendIcon,
  progress,
  note,
  className,
  accentColor,
  color,
  tone,
  iconBg,
  iconColor,
  ...props
}) => {
  const displayLabel = label || title || "";
  const resolvedAccent = accentColor || color || tone || "default";

  const accentMap = {
    default: { text: "text-gray-900", bg: "bg-gray-50", icon: "text-gray-600" },
    primary: { text: "text-[#C8102E]", bg: "bg-[#FFF1F2]", icon: "text-[#C8102E]" },
    red: { text: "text-[#C8102E]", bg: "bg-[#FFF1F2]", icon: "text-[#C8102E]" },
    success: { text: "text-emerald-700", bg: "bg-emerald-50", icon: "text-emerald-600" },
    emerald: { text: "text-emerald-700", bg: "bg-emerald-50", icon: "text-emerald-600" },
    healthy: { text: "text-emerald-700", bg: "bg-emerald-50", icon: "text-emerald-600" },
    warning: { text: "text-amber-700", bg: "bg-amber-50", icon: "text-amber-600" },
    amber: { text: "text-amber-700", bg: "bg-amber-50", icon: "text-amber-600" },
    danger: { text: "text-red-700", bg: "bg-red-50", icon: "text-red-600" },
    critical: { text: "text-red-700", bg: "bg-red-50", icon: "text-red-600" },
    blue: { text: "text-blue-700", bg: "bg-blue-50", icon: "text-blue-600" },
    purple: { text: "text-purple-700", bg: "bg-purple-50", icon: "text-purple-600" },
  };

  const palette = accentMap[resolvedAccent] || accentMap.default;

  const changeColors = {
    default: "text-gray-500",
    positive: "text-emerald-600",
    negative: "text-red-600",
  };

  const { trendColor: _tc, ...domProps } = props;

  return (
    <div
      className={cn(
        "rounded-2xl border border-gray-100 bg-white p-5 shadow-xs hover:shadow-md transition-all duration-200",
        className
      )}
      {...domProps}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider truncate">
          {displayLabel}
        </span>
        {Icon && (
          <div
            className={cn(
              "w-9 h-9 rounded-xl flex items-center justify-center shrink-0",
              iconBg || palette.bg,
              iconColor || palette.icon
            )}
          >
            {typeof Icon === "string" ? (
              <span className="text-lg font-bold">{Icon}</span>
            ) : (
              <Icon className="w-4 h-4" />
            )}
          </div>
        )}
      </div>
      <div className="mt-3 flex items-baseline gap-2 flex-wrap">
        <span className={cn("text-2xl font-extrabold tracking-tight", palette.text)}>
          {value}
        </span>
        {suffix && <span className="text-xs font-medium text-gray-500">{suffix}</span>}
        {change && (
          <span className={cn("text-xs font-medium", changeColors[changeType])}>
            {change}
          </span>
        )}
      </div>
      {typeof trend === "string" && (
        <p className="mt-1.5 text-xs font-medium text-gray-500">{trend}</p>
      )}
      {progress && (
        <div className="mt-3">
          <div className="flex justify-between text-[11px] text-gray-500 mb-1">
            <span>{progress.label || "Milestone"}</span>
            <span>{progress.value}%</span>
          </div>
          <div className="w-full bg-gray-100 rounded-full h-1.5 overflow-hidden">
            <div
              className={cn(
                "h-1.5 rounded-full transition-all duration-500",
                progress.color || "bg-[#C8102E]"
              )}
              style={{ width: `${Math.min(100, Math.max(0, progress.value))}%` }}
            />
          </div>
        </div>
      )}
      {note && <p className="mt-2 text-xs text-gray-500">{note}</p>}
    </div>
  );
};

export default StatCard;
