import React from "react";
import { Link } from "react-router-dom";
import { Heart, Droplet, Building2, Activity, ArrowRight, ShieldCheck } from "lucide-react";

const Footer = () => {
  const currentYear = new Date().getFullYear();

  const quickLinks = [
    { name: "Home", path: "/" },
    { name: "Blood Availability", path: "/availability" },
    { name: "Donation Camps", path: "/camps" },
    { name: "About JeevanDaan", path: "/about" },
    { name: "Contact Support", path: "/contact" },
  ];

  const donorResources = [
    { name: "Register as Donor", path: "/register/donor" },
    { name: "Donor Sign In", path: "/login" },
    { name: "Upcoming Camps", path: "/camps" },
    { name: "Eligibility Guidelines", path: "/about" },
  ];

  const hospitalResources = [
    { name: "Facility Registration", path: "/register/facility" },
    { name: "Hospital & Lab Login", path: "/login" },
    { name: "Live Stock Availability", path: "/availability" },
    { name: "Contact Administration", path: "/contact" },
  ];

  return (
    <footer className="bg-[#1A1D20] text-gray-300 relative border-t border-gray-800">
      <div className="border-b border-gray-800/80 bg-gradient-to-r from-[#800D1B]/40 via-[#C8102E]/30 to-[#800D1B]/40 py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="space-y-1 text-center md:text-left">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-red-500/20 text-red-300 border border-red-500/30">
                <Activity className="w-3.5 h-3.5" /> Connected Healthcare Network
              </span>
              <h3 className="text-2xl font-bold text-white tracking-tight">
                Are you a licensed hospital or blood bank?
              </h3>
              <p className="text-sm text-gray-300 max-w-xl">
                Register your facility to manage real-time blood inventory, request units, and coordinate voluntary donation camps.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/register/facility"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold text-white bg-[#C8102E] hover:bg-[#E63946] shadow-lg transition-all"
              >
                <Building2 className="w-4 h-4" />
                Register Facility
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/register/donor"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold text-white bg-white/10 hover:bg-white/20 border border-white/10 transition-all"
              >
                <Heart className="w-4 h-4 text-red-400 fill-current" />
                Become a Donor
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10">
          <div className="lg:col-span-2 space-y-4">
            <Link to="/" className="inline-flex items-center gap-3 group">
              <div className="w-10 h-10 flex items-center justify-center rounded-xl bg-gradient-to-br from-[#800D1B] to-[#C8102E] shadow-md">
                <Droplet className="w-5 h-5 text-white fill-white" />
              </div>
              <div className="flex flex-col">
                <span className="text-xl font-bold tracking-tight text-white">
                  Jeevan<span className="text-[#E63946]">Daan</span>
                </span>
                <span className="text-[10px] tracking-wider uppercase font-semibold text-gray-400 -mt-1">
                  जीवनदान • Every Drop Can Save a Life.
                </span>
              </div>
            </Link>

            <p className="text-sm text-gray-400 leading-relaxed max-w-sm">
              JeevanDaan connects voluntary blood donors, verified blood banks, and hospitals through a single secure inventory and blood-request platform.
            </p>

            <div className="flex items-center gap-2 text-xs text-gray-400 pt-1">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>Role-based access control &amp; protected donor privacy</span>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-bold text-white uppercase tracking-wider mb-4 flex items-center gap-2">
              <span className="w-1 h-3.5 bg-[#C8102E] rounded-full" />
              Platform
            </h4>
            <ul className="space-y-2.5 text-sm">
              {quickLinks.map((link) => (
                <li key={link.name}>
                  <Link to={link.path} className="text-gray-400 hover:text-white hover:underline transition-colors">
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-bold text-white uppercase tracking-wider mb-4 flex items-center gap-2">
              <span className="w-1 h-3.5 bg-[#C8102E] rounded-full" />
              For Donors
            </h4>
            <ul className="space-y-2.5 text-sm">
              {donorResources.map((link) => (
                <li key={link.name}>
                  <Link to={link.path} className="text-gray-400 hover:text-white hover:underline transition-colors">
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-bold text-white uppercase tracking-wider mb-4 flex items-center gap-2">
              <span className="w-1 h-3.5 bg-[#C8102E] rounded-full" />
              For Facilities
            </h4>
            <ul className="space-y-2.5 text-sm">
              {hospitalResources.map((link) => (
                <li key={link.name}>
                  <Link to={link.path} className="text-gray-400 hover:text-white hover:underline transition-colors">
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <div className="border-t border-gray-800/80 bg-[#141618]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-gray-500">
          <div>
            &copy; {currentYear} JeevanDaan (जीवनदान). Every Drop Can Save a Life.
          </div>
          <div className="flex items-center gap-6">
            <Link to="/about" className="hover:text-gray-300 transition-colors">About</Link>
            <Link to="/availability" className="hover:text-gray-300 transition-colors">Availability</Link>
            <Link to="/contact" className="hover:text-gray-300 transition-colors">Contact</Link>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
