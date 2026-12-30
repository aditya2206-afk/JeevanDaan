import React from "react";
import { cn } from "../../utils/helpers";

/**
 * Loading Skeleton Component
 * Professional skeleton loaders for better UX during data loading
 */
export const Skeleton = ({
  className,
  height = "h-4",
  width = "w-full",
  ...props
}) => {
  return (
    <div
      className={cn(
        "bg-gray-200 rounded-md animate-pulse",
        height,
        width,
        className,
      )}
      {...props}
    />
  );
};

export const DashboardSkeleton = () => {
  return (
    <div className="space-y-6">
      {/* Header skeleton */}
      <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="space-y-2">
            <Skeleton height="h-8" width="w-48" />
            <Skeleton height="h-4" width="w-64" />
          </div>
          <div className="flex items-center gap-2">
            <Skeleton height="h-9" width="w-24" />
            <Skeleton height="h-10" width="w-32" />
          </div>
        </div>
      </div>

      {/* Stats grid skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="bg-white rounded-2xl border border-gray-100 p-5 shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <Skeleton height="h-4" width="w-24" />
              <Skeleton height="h-9" width="w-9" />
            </div>
            <Skeleton height="h-8" width="w-16" />
          </div>
        ))}
      </div>

      {/* Content skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-xs">
            <div className="space-y-3">
              <Skeleton height="h-6" width="w-40" />
              <Skeleton height="h-4" width="w-full" />
              <Skeleton height="h-10" width="w-full" />
            </div>
          </div>
        </div>
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-xs">
            <Skeleton height="h-6" width="w-32" className="mb-4" />
            <Skeleton height="h-4" width="w-full" className="mb-2" />
            <Skeleton height="h-4" width="w-3/4" />
          </div>
        </div>
      </div>
    </div>
  );
};

export default Skeleton;