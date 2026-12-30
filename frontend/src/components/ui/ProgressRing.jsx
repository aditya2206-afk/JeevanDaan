import React from "react";
import { cn } from "../../utils/helpers";

/**
 * Circular Progress Indicator
 * Displays progress as a ring - perfect for donation goals, health metrics, etc.
 */
export const ProgressRing = ({
  value = 0,
  max = 100,
  size = 48,
  strokeWidth = 4,
  color = "#C8102E",
  bgColor = "#F3F4F6",
  className,
  children,
  ...props
}) => {
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const percentage = Math.min(100, (value / max) * 100);
  const strokeDasharray = circumference;
  const strokeDashoffset = circumference - (percentage / 100) * circumference;

  return (
    <div
      className={cn("relative inline-flex items-center justify-center", className)}
      {...props}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="transform -rotate-90"
      >
        {/* Background circle */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={bgColor}
          strokeWidth={strokeWidth}
        />
        {/* Progress circle */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeDasharray={strokeDasharray}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          className="transition-all duration-500"
        />
      </svg>
      {children && (
        <div className="absolute text-center">
          <div className="text-2xl font-bold text-gray-900">{value}</div>
          {children && (
            <div className="text-xs text-gray-500">{children}</div>
          )}
        </div>
      )}
    </div>
  );
};

export const LinearProgress = ({
  value = 0,
  max = 100,
  height = 8,
  color = "#C8102E",
  backgroundColor = "#E5E7EB",
  className,
  showLabel = true,
  label,
  ...props
}) => {
  const percentage = Math.min(100, (value / max) * 100);

  return (
    <div className={cn("w-full", className)}>
      <div className="flex justify-between items-center mb-1.5">
        {showLabel && label && (
          <span className="text-xs text-gray-600">{label}</span>
        )}
        <span className="text-xs font-medium text-gray-700">
          {percentage.toFixed(0)}%
        </span>
      </div>
      <div
        className={cn(
          "w-full bg-gray-100 rounded-full overflow-hidden",
          height === 8 ? "h-2" : `h-${height}`,
        )}
      >
        <div
          className={cn(
            "bg-gradient-to-r from-[#800D1B] to-[#C8102E] rounded-full transition-all duration-500",
            height === 8 ? "h-2" : `h-${height}`,
          )}
          style={{ width: `${percentage}%` }}
          {...props}
        />
      </div>
    </div>
  );
};

export default ProgressRing;