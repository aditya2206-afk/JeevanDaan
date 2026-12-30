import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Heart,
  Users,
  Droplet,
  Shield,
  Calendar,
  FileText,
  Search,
  Bell,
  Activity,
  Building2,
  Check,
  MapPin,
  Clock,
  ChevronDown,
  Lock,
} from "lucide-react";
import Header from "../components/Header";
import Footer from "../components/Footer";
import api from "../utils/api";
import { computeCampStatus, formatCampDateIST, formatCampTimeIST } from "../utils/campStatus";
import { useLiveTime } from "../hooks/useLiveTime";

const BLOOD_GROUPS = ["ALL", "A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

const FAQS = [
  {
    q: "Who is eligible to donate blood?",
    a: "Generally healthy individuals aged 18–65 weighing at least 45 kg who have waited at least 90 days since their last whole blood donation. Final eligibility is always determined by medical screening at the facility.",
  },
  {
    q: "Is my personal donor information kept private?",
    a: "Yes. Public pages only display aggregated blood availability and camp information. Donor contact details are never shown publicly.",
  },
  {
    q: "How do hospitals and blood banks join JeevanDaan?",
    a: "Facilities register through the Facility Registration form with their official registration number and proof. An administrator reviews and approves each facility before it can access inventory or request tools.",
  },
  {
    q: "How often does blood availability update?",
    a: "Blood availability reflects real-time non-expired stock stored in MongoDB by verified blood banks.",
  },
];

export default function LandingPage() {
  const [stats, setStats] = useState(null);
  const [availability, setAvailability] = useState([]);
  const [camps, setCamps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterGroup, setFilterGroup] = useState("ALL");
  const [openFaq, setOpenFaq] = useState(0);
  const now = useLiveTime(camps, 10000);

  useEffect(() => {
    let active = true;
    const loadPublicData = async () => {
      try {
        const [statsRes, availRes, campsRes] = await Promise.allSettled([
          api.get("/api/public/stats"),
          api.get("/api/public/blood-availability"),
          api.get("/api/public/camps", { params: { limit: 3 } }),
        ]);

        if (!active) return;
        if (statsRes.status === "fulfilled" && statsRes.value.data?.success) {
          setStats(statsRes.value.data.data);
        }
        if (availRes.status === "fulfilled" && availRes.value.data?.success) {
          setAvailability(availRes.value.data.data?.summary || []);
        }
        if (campsRes.status === "fulfilled" && campsRes.value.data?.success) {
          setCamps(campsRes.value.data.data?.camps || []);
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    loadPublicData();
    return () => {
      active = false;
    };
  }, []);

  const filteredStock =
    filterGroup === "ALL"
      ? availability
      : availability.filter((item) => item.bloodGroup === filterGroup);

  const statCards = [
    { icon: Users, label: "Registered Donors", value: stats ? stats.totalDonors.toLocaleString() : "—" },
    { icon: Droplet, label: "Recorded Donations", value: stats ? stats.totalDonations.toLocaleString() : "—" },
    { icon: Building2, label: "Verified Facilities", value: stats ? stats.approvedFacilities.toLocaleString() : "—" },
    { icon: Calendar, label: "Upcoming Camps", value: stats ? stats.upcomingCamps.toLocaleString() : "—" },
  ];

  const processSteps = [
    { step: "01", icon: FileText, title: "Register & Verify", desc: "Donors sign up directly. Hospitals and blood banks submit credentials for admin verification." },
    { step: "02", icon: Search, title: "Real-Time Stock Tracking", desc: "Verified blood banks maintain accurate, expiry-tracked inventory across all 8 blood groups." },
    { step: "03", icon: Bell, title: "Structured Blood Requests", desc: "Hospitals request units from verified labs and receive instant in-app status updates." },
    { step: "04", icon: Heart, title: "Donate & Save Lives", desc: "Donors join upcoming camps, track donation history, and monitor their 90-day eligibility window." },
  ];

  const eligibilityCriteria = [
    "Age between 18 and 65 years",
    "Weight at least 45 kg",
    "At least 90 days since last whole blood donation",
    "Free from active infections at the time of donation",
    "Final clearance through on-site medical screening",
  ];

  return (
    <div className="min-h-screen bg-[#F8F8FA] text-[#202124] flex flex-col pt-16">
      <Header />

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#800D1B] via-[#9B1123] to-[#C8102E] text-white py-20 lg:py-24">
        <div className="absolute inset-0 opacity-10 pointer-events-none bg-[radial-gradient(#ffffff_1px,transparent_1px)] [background-size:20px_20px]" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-xs font-semibold tracking-wide text-red-100">
                <Droplet className="w-3.5 h-3.5 fill-current" />
                <span>JeevanDaan • जीवनदान</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.12]">
                Every Drop Can Save a Life.
              </h1>

              <p className="text-base sm:text-lg text-red-100/90 max-w-2xl leading-relaxed mx-auto lg:mx-0">
                Connecting voluntary blood donors, verified blood banks, and hospitals with real-time inventory visibility, camp coordination, and streamlined blood request tracking.
              </p>

              <div className="flex flex-col sm:flex-row items-center gap-3 pt-2 justify-center lg:justify-start">
                <Link
                  to="/register/donor"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl font-bold text-[#800D1B] bg-white hover:bg-red-50 shadow-xl transition-all text-sm"
                >
                  <Heart className="w-4 h-4 text-[#C8102E] fill-current" />
                  Donate Blood
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/register/facility"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl font-semibold text-white bg-white/15 hover:bg-white/25 border border-white/30 transition-all text-sm"
                >
                  <Building2 className="w-4 h-4" />
                  Request Blood (Facility)
                </Link>
                <Link
                  to="/login"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl font-semibold text-white border border-white/30 hover:bg-white/10 transition-all text-sm"
                >
                  Login
                </Link>
              </div>

              <div className="pt-5 border-t border-white/15 grid grid-cols-3 gap-4 text-xs text-red-100">
                <div className="flex items-center gap-2 justify-center lg:justify-start">
                  <Shield className="w-4 h-4 shrink-0" />
                  <span>Admin-Verified Facilities</span>
                </div>
                <div className="flex items-center gap-2 justify-center lg:justify-start">
                  <Lock className="w-4 h-4 shrink-0" />
                  <span>Protected Donor Privacy</span>
                </div>
                <div className="flex items-center gap-2 justify-center lg:justify-start">
                  <Activity className="w-4 h-4 shrink-0" />
                  <span>Live MongoDB Stock</span>
                </div>
              </div>
            </div>

            {/* Live Availability Card */}
            <div className="lg:col-span-5">
              <div className="bg-white rounded-2xl shadow-2xl p-6 text-[#202124] border border-gray-100">
                <div className="flex items-center justify-between pb-4 border-b border-gray-100 mb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-red-50 flex items-center justify-center text-[#C8102E]">
                      <Droplet className="w-5 h-5 fill-current" />
                    </div>
                    <div>
                      <h2 className="font-bold text-gray-900 text-base">Live Available Units</h2>
                      <p className="text-xs text-gray-500">From verified blood banks</p>
                    </div>
                  </div>
                  <span className="text-lg font-black text-[#C8102E]">
                    {stats ? stats.availableUnits : "—"}
                  </span>
                </div>

                {loading ? (
                  <p className="text-sm text-gray-500 py-8 text-center">Loading live stock...</p>
                ) : availability.length === 0 ? (
                  <p className="text-sm text-gray-500 py-8 text-center">
                    Live stock summary will appear once blood banks connect and add inventory.
                  </p>
                ) : (
                  <div className="grid grid-cols-4 gap-2.5 mb-5">
                    {availability.map((item) => (
                      <div
                        key={item.bloodGroup}
                        className={`rounded-xl p-2.5 text-center border ${
                          item.status === "Critical"
                            ? "bg-red-50 border-red-200"
                            : item.status === "Low"
                            ? "bg-amber-50 border-amber-200"
                            : "bg-emerald-50 border-emerald-200"
                        }`}
                      >
                        <div className="text-sm font-black text-gray-900">{item.bloodGroup}</div>
                        <div className="text-xs font-semibold text-gray-700">{item.availableUnits} u</div>
                      </div>
                    ))}
                  </div>
                )}

                <Link
                  to="/availability"
                  className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-[#800D1B] to-[#C8102E] hover:opacity-95 transition-all"
                >
                  View Full Blood Availability
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Platform Stats Strip (Real MongoDB Data) */}
      <section className="bg-white border-b border-gray-200 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-2 md:grid-cols-4 gap-6">
          {statCards.map((s) => {
            const Icon = s.icon;
            return (
              <div key={s.label} className="flex items-center gap-4 p-2">
                <div className="w-12 h-12 rounded-xl bg-[#FFF1F2] text-[#C8102E] flex items-center justify-center shrink-0">
                  <Icon className="w-6 h-6" />
                </div>
                <div>
                  <div className="text-2xl sm:text-3xl font-extrabold text-gray-900">{s.value}</div>
                  <div className="text-xs font-medium text-gray-500 uppercase tracking-wider">{s.label}</div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Blood Availability Section */}
      <section className="py-16 bg-[#F8F8FA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span className="inline-block px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-red-100 text-[#C8102E] mb-3">
              Live Inventory
            </span>
            <h2 className="text-3xl font-extrabold text-gray-900">Blood Availability Status</h2>
            <p className="mt-2 text-sm text-gray-600">
              Aggregated non-expired units currently available across verified blood banks.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2 mt-5">
              {BLOOD_GROUPS.map((grp) => (
                <button
                  key={grp}
                  onClick={() => setFilterGroup(grp)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    filterGroup === grp
                      ? "bg-[#C8102E] text-white"
                      : "bg-white text-gray-600 border border-gray-200 hover:border-[#C8102E]"
                  }`}
                >
                  {grp}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {filteredStock.map((item) => (
              <div key={item.bloodGroup} className="bg-white rounded-2xl p-5 border border-gray-200 shadow-xs hover:shadow-md transition-all">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-2xl font-black text-gray-900">{item.bloodGroup}</span>
                  <span
                    className={`text-[11px] font-bold px-2.5 py-1 rounded-full uppercase ${
                      item.status === "Critical"
                        ? "bg-red-100 text-red-700"
                        : item.status === "Low"
                        ? "bg-amber-100 text-amber-800"
                        : item.status === "Moderate"
                        ? "bg-blue-100 text-blue-700"
                        : "bg-emerald-100 text-emerald-700"
                    }`}
                  >
                    {item.status}
                  </span>
                </div>
                <div className="text-2xl font-bold text-[#C8102E]">
                  {item.availableUnits} <span className="text-xs font-medium text-gray-500">units</span>
                </div>
                <p className="text-[11px] text-gray-500 mt-1">
                  {item.lastUpdated ? `Updated ${new Date(item.lastUpdated).toLocaleDateString()}` : "Awaiting stock update"}
                </p>
                <Link
                  to="/register/donor"
                  className="mt-4 w-full flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold text-[#C8102E] bg-red-50 hover:bg-red-100 transition-colors"
                >
                  Donate {item.bloodGroup}
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Upcoming Donation Camps */}
      <section className="py-16 bg-white border-y border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <span className="inline-block px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-red-100 text-[#C8102E] mb-2">
                Community Drives
              </span>
              <h2 className="text-3xl font-extrabold text-gray-900">Upcoming Donation Camps</h2>
            </div>
            <Link to="/camps" className="text-sm font-semibold text-[#C8102E] hover:underline inline-flex items-center gap-1">
              View All Camps <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {camps.length === 0 ? (
            <div className="bg-[#F8F8FA] rounded-2xl border border-gray-200 p-10 text-center">
              <Calendar className="w-10 h-10 text-red-200 mx-auto mb-2" />
              <p className="text-sm font-medium text-gray-700">No upcoming donation camps scheduled right now.</p>
              <p className="text-xs text-gray-500 mt-1">Register as a donor to stay informed when new drives are posted.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {camps.map((camp) => {
                const liveStatus = computeCampStatus(camp, now);
                return (
                <div key={camp._id} className="bg-[#F8F8FA] rounded-2xl border border-gray-200 p-6 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <h3 className="font-bold text-gray-900 text-lg">{camp.title}</h3>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase shrink-0 ${liveStatus === "Ongoing" ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-[#C8102E]"}`}>
                        {liveStatus}
                      </span>
                    </div>
                    <div className="space-y-1.5 text-sm text-gray-600">
                      <p className="flex items-center gap-2 text-[#C8102E] font-medium">
                        <Building2 className="w-4 h-4" /> {camp.hospital?.name || "Verified Facility"}
                      </p>
                      <p className="flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-gray-400" />
                        {[camp.location?.venue, camp.location?.city].filter(Boolean).join(", ")}
                      </p>
                      <p className="flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-gray-400" />
                        {formatCampDateIST(camp.date)}
                      </p>
                      <p className="flex items-center gap-2">
                        <Clock className="w-4 h-4 text-gray-400" />
                        {formatCampTimeIST(camp)}
                      </p>
                    </div>
                  </div>
                  <Link
                    to="/camps"
                    className="mt-5 inline-flex items-center justify-center gap-1.5 py-2.5 bg-[#C8102E] hover:bg-[#800D1B] text-white rounded-xl text-sm font-semibold"
                  >
                    View Details <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* How It Works */}
      <section className="py-16 bg-[#F8F8FA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-3xl font-extrabold text-gray-900">How JeevanDaan Works</h2>
            <p className="text-sm text-gray-600 mt-2">A transparent end-to-end blood management lifecycle.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {processSteps.map((s) => {
              const Icon = s.icon;
              return (
                <div key={s.step} className="bg-white rounded-2xl p-6 border border-gray-200 shadow-xs">
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-3xl font-black text-red-100">{s.step}</span>
                    <div className="w-10 h-10 rounded-xl bg-red-50 text-[#C8102E] flex items-center justify-center">
                      <Icon className="w-5 h-5" />
                    </div>
                  </div>
                  <h3 className="font-bold text-gray-900 mb-1.5">{s.title}</h3>
                  <p className="text-xs text-gray-600 leading-relaxed">{s.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Eligibility & FAQ */}
      <section className="py-16 bg-white border-t border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-12">
          <div>
            <h2 className="text-2xl font-extrabold text-gray-900 mb-4">Donor Eligibility Overview</h2>
            <p className="text-sm text-gray-600 mb-5">
              This checklist is for general awareness only and does not replace professional medical screening at a blood bank.
            </p>
            <div className="space-y-3">
              {eligibilityCriteria.map((item) => (
                <div key={item} className="flex items-start gap-3 p-3 rounded-xl bg-[#F8F8FA] border border-gray-200">
                  <div className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0 mt-0.5">
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                  </div>
                  <span className="text-sm font-medium text-gray-800">{item}</span>
                </div>
              ))}
            </div>
            <Link
              to="/register/donor"
              className="mt-6 inline-flex items-center gap-2 px-6 py-3 rounded-xl font-bold text-white bg-[#C8102E] hover:bg-[#800D1B] text-sm"
            >
              Register as Donor <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div>
            <h2 className="text-2xl font-extrabold text-gray-900 mb-4">Frequently Asked Questions</h2>
            <div className="space-y-3">
              {FAQS.map((faq, idx) => (
                <div key={faq.q} className="border border-gray-200 rounded-xl overflow-hidden">
                  <button
                    onClick={() => setOpenFaq(openFaq === idx ? -1 : idx)}
                    className="w-full px-5 py-4 text-left flex items-center justify-between gap-3 bg-[#F8F8FA] hover:bg-gray-100 transition-colors"
                  >
                    <span className="text-sm font-bold text-gray-900">{faq.q}</span>
                    <ChevronDown className={`w-4 h-4 text-gray-500 transition-transform ${openFaq === idx ? "rotate-180" : ""}`} />
                  </button>
                  {openFaq === idx && (
                    <div className="px-5 py-4 text-sm text-gray-600 bg-white leading-relaxed">{faq.a}</div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
