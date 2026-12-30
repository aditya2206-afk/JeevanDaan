/**
 * Utility helper functions
 */

export function cn(...classes) {
  return classes
    .flatMap((cls) => {
      if (typeof cls === 'string') {
        return cls.split(/\s+/).filter(Boolean);
      }
      if (Array.isArray(cls)) {
        return cls.flatMap((item) => {
          if (typeof item === 'string') {
            return item.split(/\s+/).filter(Boolean);
          }
          return [];
        });
      }
      return [];
    })
    .join(' ');
}