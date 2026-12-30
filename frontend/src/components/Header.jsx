import React, { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  Heart,
  Menu,
  X,
  Droplet,
  Building2,
  LogIn,
  ChevronDown,
  UserPlus,
  LayoutDashboard,
} from "lucide-react";
import { isTokenValid, getUserRole, getDashboardPathForRole } from "../utils/auth";
import { useAuth } from "../context/AuthContext";

export default function Header() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [registerDropdown, setRegisterDropdown] = useState(false);
  const location = useLocation();
  const { isAuthenticated, role: authRole } = useAuth();

  const loggedIn = isAuthenticated && isTokenValid();
  const dashboardPath = loggedIn ? getDashboardPathForRole(authRole || getUserRole()) : null;

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setRegisterDropdown(false);
  }, [location.pathname]);

  const navLinks = [
    { name: "Home", path: "/" },
    { name: "Availability", path: "/availability" },
    { name: "Camps", path: "/camps" },
    { name: "About", path: "/about" },
    { name: "Contact", path: "/contact" },
  ];

  const isActiveLink = (path) => location.pathname === path;

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled
          ? "bg-white/95 backdrop-blur-md shadow-md py-3 border-b border-gray-100"
          : "bg-white/90 backdrop-blur-sm py-3.5 border-b border-gray-100"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-3 group">
            <div className="w-10 h-10 flex items-center justify-center rounded-xl bg-gradient-to-br from-[#800D1B] to-[#C8102E] shadow-md group-hover:shadow-lg transition-all duration-300 group-hover:scale-105">
              <Droplet className="w-5 h-5 text-white fill-white" />
            </div>
            <div className="flex flex-col">
              <span className="text-xl font-bold tracking-tight text-gray-900 group-hover:text-[#C8102E] transition-colors">
                Jeevan<span className="text-[#C8102E]">Daan</span>
              </span>
              <span className="text-[10px] tracking-wider uppercase font-semibold text-gray-500 -mt-1">
                जीवनदान
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-6">
            <div className="flex items-center gap-1">
              {navLinks.map((link) => (
                <Link
                  key={link.name}
                  to={link.path}
                  className={`px-3 py-2 text-sm font-medium rounded-lg transition-all ${
                    isActiveLink(link.path)
                      ? "text-[#C8102E] bg-red-50 font-semibold"
                      : "text-gray-600 hover:text-[#C8102E] hover:bg-gray-50"
                  }`}
                >
                  {link.name}
                </Link>
              ))}
            </div>

            <div className="h-5 w-px bg-gray-200" />

            {loggedIn && dashboardPath ? (
              <Link
                to={dashboardPath}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-gradient-to-r from-[#800D1B] to-[#C8102E] rounded-lg shadow-sm hover:shadow-md transition-all"
              >
                <LayoutDashboard className="w-4 h-4" />
                Go to Dashboard
              </Link>
            ) : (
              <div className="flex items-center gap-3">
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-700 hover:text-[#C8102E] transition-colors"
                >
                  <LogIn className="w-4 h-4" />
                  Sign In
                </Link>

                <div className="relative">
                  <button
                    onClick={() => setRegisterDropdown(!registerDropdown)}
                    className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-gradient-to-r from-[#800D1B] to-[#C8102E] rounded-lg shadow-sm hover:shadow-md transition-all"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>Register</span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform duration-200 ${
                        registerDropdown ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  {registerDropdown && (
                    <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-xl border border-gray-100 py-2 z-50">
                      <Link
                        to="/register/donor"
                        className="flex items-center gap-3 px-4 py-3 text-sm text-gray-700 hover:bg-red-50 hover:text-[#C8102E] transition-colors"
                        onClick={() => setRegisterDropdown(false)}
                      >
                        <div className="w-8 h-8 rounded-lg bg-red-100 flex items-center justify-center text-[#C8102E]">
                          <Heart className="w-4 h-4 fill-current" />
                        </div>
                        <div>
                          <div className="font-medium text-gray-900">As a Donor</div>
                          <div className="text-xs text-gray-500">Donate blood, save lives</div>
                        </div>
                      </Link>
                      <Link
                        to="/register/facility"
                        className="flex items-center gap-3 px-4 py-3 text-sm text-gray-700 hover:bg-red-50 hover:text-[#C8102E] transition-colors border-t border-gray-50"
                        onClick={() => setRegisterDropdown(false)}
                      >
                        <div className="w-8 h-8 rounded-lg bg-red-100 flex items-center justify-center text-[#C8102E]">
                          <Building2 className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="font-medium text-gray-900">As a Facility</div>
                          <div className="text-xs text-gray-500">Hospital or Blood Bank</div>
                        </div>
                      </Link>
                    </div>
                  )}
                </div>
              </div>
            )}
          </nav>

          {/* Mobile Menu Button */}
          <div className="flex md:hidden items-center gap-2">
            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              className="p-2 rounded-lg text-gray-600 hover:text-[#C8102E] hover:bg-gray-100 transition-colors"
              aria-label="Toggle Menu"
            >
              {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation */}
        {mobileOpen && (
          <div className="md:hidden mt-3 border-t border-gray-100 pt-4 pb-3 space-y-2">
            {navLinks.map((link) => (
              <Link
                key={link.name}
                to={link.path}
                className={`block px-3 py-2 rounded-lg text-base font-medium ${
                  isActiveLink(link.path)
                    ? "text-[#C8102E] bg-red-50 font-semibold"
                    : "text-gray-700 hover:bg-gray-50"
                }`}
              >
                {link.name}
              </Link>
            ))}

            <div className="border-t border-gray-100 pt-3 mt-3 space-y-2">
              {loggedIn && dashboardPath ? (
                <Link
                  to={dashboardPath}
                  className="flex items-center gap-2 px-3 py-2.5 text-base font-medium text-white bg-gradient-to-r from-[#800D1B] to-[#C8102E] rounded-lg"
                >
                  <LayoutDashboard className="w-4 h-4" />
                  Go to Dashboard
                </Link>
              ) : (
                <>
                  <Link
                    to="/login"
                    className="flex items-center gap-2 px-3 py-2 text-base font-medium text-gray-700 hover:bg-gray-50 rounded-lg"
                  >
                    <LogIn className="w-4 h-4" />
                    Sign In
                  </Link>
                  <Link
                    to="/register/donor"
                    className="flex items-center gap-2 px-3 py-2.5 text-base font-medium text-white bg-gradient-to-r from-[#800D1B] to-[#C8102E] rounded-lg shadow-sm"
                  >
                    <Heart className="w-4 h-4" />
                    Register as Donor
                  </Link>
                  <Link
                    to="/register/facility"
                    className="flex items-center gap-2 px-3 py-2.5 text-base font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg"
                  >
                    <Building2 className="w-4 h-4" />
                    Register as Facility
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
