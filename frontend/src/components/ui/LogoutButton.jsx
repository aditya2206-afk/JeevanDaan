import { LogOut } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/utils/helpers";

export function LogoutButton({
  variant = "outline",
  label = "Logout",
  showLabel = true,
  className,
  onBeforeOpen,
  ariaLabel,
  title,
}) {
  const { requestLogout } = useAuth();

  const handleClick = () => {
    if (typeof onBeforeOpen === "function") {
      onBeforeOpen();
    }
    requestLogout();
  };

  const variants = {
    outline:
      "inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl border border-red-200 bg-red-50 text-[#C8102E] hover:bg-[#C8102E] hover:text-white hover:border-[#C8102E] text-sm font-semibold transition-all duration-150 shadow-xs",
    solid:
      "inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[#C8102E] hover:bg-[#800D1B] text-white text-sm font-semibold transition-colors shadow-sm shadow-red-900/20",
    sidebar:
      "w-full flex items-center gap-3 px-3 py-2.5 rounded-xl bg-red-50/70 text-[#C8102E] hover:bg-[#C8102E] hover:text-white border border-red-100 hover:border-[#C8102E] transition-all duration-150 font-semibold text-sm",
    menu:
      "w-full flex items-center gap-2.5 px-4 py-2.5 text-sm font-semibold text-[#C8102E] hover:bg-red-50 transition-colors text-left",
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={ariaLabel || label}
      title={title}
      className={cn(
        "cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8102E] focus-visible:ring-offset-1",
        variants[variant] || variants.outline,
        className
      )}
    >
      <LogOut className="w-4 h-4 shrink-0" />
      {showLabel && <span className="truncate">{label}</span>}
    </button>
  );
}

export default LogoutButton;
