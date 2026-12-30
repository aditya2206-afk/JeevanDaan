/**
 * Custom hooks for the application
 */

export * from "./useLiveTime";

export const useLink = () => {
  return {
    to: "",
    replace: false,
    state: null,
    action: "Navigate",
  };
};
