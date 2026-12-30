import { useEffect, useRef } from "react";
import { LogOut, X, Loader2 } from "lucide-react";

export function LogoutConfirmDialog({
  isOpen,
  onConfirm,
  onCancel,
  isLoggingOut = false,
  userName,
}) {
  const cancelBtnRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return undefined;

    cancelBtnRef.current?.focus();

    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !isLoggingOut) {
        onCancel();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, isLoggingOut, onCancel]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="logout-dialog-title"
      aria-describedby="logout-dialog-description"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/45 backdrop-blur-xs transition-opacity"
        onClick={() => {
          if (!isLoggingOut) onCancel();
        }}
        aria-hidden="true"
      />

      {/* Dialog Card */}
      <div className="relative z-10 w-full max-w-md bg-white rounded-2xl border border-gray-100 shadow-2xl p-6 animate-in fade-in zoom-in-95 duration-150">
        <button
          type="button"
          onClick={onCancel}
          disabled={isLoggingOut}
          aria-label="Close logout dialog"
          className="absolute top-4 right-4 p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors disabled:opacity-50"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-red-50 border border-red-100 flex items-center justify-center text-[#C8102E] shrink-0">
            <LogOut className="w-6 h-6" />
          </div>

          <div className="flex-1 min-w-0 pr-6">
            <h2
              id="logout-dialog-title"
              className="text-lg font-bold text-gray-900"
            >
              Confirm Logout
            </h2>
            <p
              id="logout-dialog-description"
              className="text-sm text-gray-600 mt-1.5 leading-relaxed"
            >
              {userName
                ? `Are you sure you want to log out of ${userName}'s session?`
                : "Are you sure you want to log out of your account?"}{" "}
              Your current session and cached data will be cleared, and you will
              be redirected to the login page.
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
          <button
            ref={cancelBtnRef}
            type="button"
            onClick={onCancel}
            disabled={isLoggingOut}
            className="px-4 py-2.5 rounded-xl border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 text-sm font-semibold transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isLoggingOut}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#C8102E] hover:bg-[#800D1B] text-white text-sm font-semibold shadow-sm shadow-red-900/20 transition-colors disabled:opacity-60"
          >
            {isLoggingOut ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Logging out...</span>
              </>
            ) : (
              <>
                <LogOut className="w-4 h-4" />
                <span>Logout</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

export default LogoutConfirmDialog;
