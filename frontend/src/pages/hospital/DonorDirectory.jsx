import { useState, useEffect } from "react";
import axios from "axios";
import { toast } from "react-hot-toast";
import {
  Search,
  User,
  Phone,
  Mail,
  MapPin,
  Droplet,
  Calendar,
  Filter,
  Heart,
  Shield,
  Clock,
  ChevronDown,
  ChevronUp,
  PhoneCall,
  MessageCircle,
  Mail as MailIcon,
  ArrowLeft,
  X,
} from "lucide-react";
import { Link } from "react-router-dom";
import { StatCard } from "@/components/ui/StatCard";
import { StatusBadge, StatusDot } from "@/components/ui/StatusBadge";
import { AlertBanner } from "@/components/ui/AlertBanner";
import { DashboardSkeleton } from "@/components/ui/Skeleton";
import { cn } from "@/utils/helpers";

const DonorDirectory = () => {
  const [donors, setDonors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [filters, setFilters] = useState({
    bloodGroup: "all",
    city: "all",
    availability: "all",
    sortBy: "lastDonation",
  });
  const [showFilters, setShowFilters] = useState(false);
  const [selectedDonor, setSelectedDonor] = useState(null);
  const [showContactModal, setShowContactModal] = useState(false);
  const [stats, setStats] = useState({
    total: 0,
    available: 0,
    rareBlood: 0,
  });

  // Fetch all donors
  const fetchDonors = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      const queryParams = new URLSearchParams({
        search: searchTerm,
        bloodGroup: filters.bloodGroup,
        city: filters.city,
        availability: filters.availability,
        sortBy: filters.sortBy,
      });

      const res = await axios.get(
        `/api/hospital/donors?${queryParams}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      const payload = res.data?.data || res.data || {};
      setDonors(payload.donors || []);
      setStats(payload.stats || { total: 0, available: 0, rareBlood: 0 });
    } catch (err) {
      console.error("Fetch donors error:", err);
      toast.error("Failed to load donors");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDonors();
  }, [filters, searchTerm]);

  // Contact donor
  const contactDonor = (donor) => {
    setSelectedDonor(donor);
    setShowContactModal(true);

    // Log contact attempt in history
    logContactAttempt(donor._id);
  };

  const logContactAttempt = async (donorId) => {
    try {
      const token = localStorage.getItem("token");
      await axios.post(
        `/api/hospital/donors/${donorId}/contact`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
    } catch (err) {
      console.error("Log contact error:", err);
    }
  };

  const getAvailabilityStatus = (lastDonationDate) => {
    if (!lastDonationDate) return { status: "available", text: "Available", tone: "healthy" };

    const lastDonation = new Date(lastDonationDate);
    const threeMonthsAgo = new Date();
    threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);

    if (lastDonation < threeMonthsAgo) {
      return { status: "available", text: "Available", tone: "healthy" };
    }

    const nextDonationDate = new Date(lastDonation);
    nextDonationDate.setMonth(nextDonationDate.getMonth() + 3);
    const daysUntilAvailable = Math.ceil((nextDonationDate - new Date()) / (1000 * 60 * 60 * 24));

    if (daysUntilAvailable <= 7) {
      return { status: "soon", text: `In ${daysUntilAvailable} days`, tone: "warning" };
    }

    return { status: "unavailable", text: "Recently donated", tone: "critical" };
  };

  const getTimeSinceLastDonation = (lastDonationDate) => {
    if (!lastDonationDate) return "Never donated";

    const lastDonation = new Date(lastDonationDate);
    const now = new Date();
    const diffTime = Math.abs(now - lastDonation);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return "Today";
    if (diffDays === 1) return "Yesterday";
    if (diffDays < 30) return `${diffDays} days ago`;

    const diffMonths = Math.floor(diffDays / 30);
    return `${diffMonths} month${diffMonths > 1 ? "s" : ""} ago`;
  };

  const isRareBloodGroup = (bloodGroup) => {
    return ["O-", "AB-", "B-", "A-"].includes(bloodGroup);
  };

  const bloodGroups = ["all", "A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-10">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-xs hover:shadow-md transition-all">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-4">
            <Link
              to="/hospital"
              className="w-10 h-10 rounded-xl bg-gray-100 text-gray-600 hover:bg-[#FFF1F2] hover:text-[#C8102E] flex items-center justify-center transition-all"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Donor Directory</h1>
              <p className="text-sm text-gray-500 mt-1">
                Find and contact verified blood donors for emergency requirements
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <StatCard
          label="Total Donors"
          value={stats.total}
          accentColor="primary"
          icon={Heart}
          iconBg="bg-[#FFF1F2]"
          iconColor="text-[#C8102E]"
          note="Registered in directory"
        />

        <StatCard
          label="Available Now"
          value={stats.available}
          accentColor="success"
          icon={User}
          iconBg="bg-emerald-50"
          iconColor="text-emerald-600"
          note="Eligible for donation today"
        />

        <StatCard
          label="Rare Blood Donors"
          value={stats.rareBlood}
          accentColor="primary"
          icon={Shield}
          iconBg="bg-purple-50"
          iconColor="text-purple-600"
          note="O-, AB-, B-, A- groups"
        />
      </div>

      {/* Search and Filters */}
      <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-xs hover:shadow-md transition-all">
        <div className="flex flex-col lg:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3.5 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <input
              type="text"
              placeholder="Search by name, email, phone, or city..."
              className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-[#C8102E] focus:border-transparent transition-colors"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <button
            onClick={() => setShowFilters(!showFilters)}
            className="flex items-center justify-center gap-2 px-4 py-2.5 bg-gray-50 border border-gray-200 hover:bg-gray-100 rounded-xl text-sm font-medium text-gray-700 transition-colors"
          >
            <Filter className="w-4 h-4" />
            <span>Filters</span>
            {showFilters ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>

        {/* Expanded Filters */}
        {showFilters && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-4 pt-4 border-t border-gray-100">
            <div>
              <label className="text-xs font-semibold text-gray-600 uppercase tracking-wider mb-1.5 block">
                Blood Group
              </label>
              <select
                value={filters.bloodGroup}
                onChange={(e) => setFilters({ ...filters, bloodGroup: e.target.value })}
                className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-[#C8102E] focus:border-transparent"
              >
                <option value="all">All Groups</option>
                {bloodGroups.filter((bg) => bg !== "all").map((bg) => (
                  <option key={bg} value={bg}>{bg}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-gray-600 uppercase tracking-wider mb-1.5 block">
                City
              </label>
              <select
                value={filters.city}
                onChange={(e) => setFilters({ ...filters, city: e.target.value })}
                className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-[#C8102E] focus:border-transparent"
              >
                <option value="all">All Cities</option>
                <option value="Mumbai">Mumbai</option>
                <option value="Delhi">Delhi</option>
                <option value="Bangalore">Bangalore</option>
                <option value="Chennai">Chennai</option>
                <option value="Kolkata">Kolkata</option>
                <option value="Hyderabad">Hyderabad</option>
                <option value="Pune">Pune</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-gray-600 uppercase tracking-wider mb-1.5 block">
                Availability
              </label>
              <select
                value={filters.availability}
                onChange={(e) => setFilters({ ...filters, availability: e.target.value })}
                className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-[#C8102E] focus:border-transparent"
              >
                <option value="all">All Donors</option>
                <option value="available">Available Now</option>
                <option value="soon">Available Soon</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-gray-600 uppercase tracking-wider mb-1.5 block">
                Sort By
              </label>
              <select
                value={filters.sortBy}
                onChange={(e) => setFilters({ ...filters, sortBy: e.target.value })}
                className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-[#C8102E] focus:border-transparent"
              >
                <option value="lastDonation">Last Donation Date</option>
                <option value="name">Name</option>
                <option value="bloodGroup">Blood Group</option>
                <option value="city">City</option>
              </select>
            </div>
          </div>
        )}
      </div>

      {/* Donors Grid */}
      {loading ? (
        <DashboardSkeleton />
      ) : donors.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center shadow-xs">
          <div className="w-16 h-16 rounded-2xl bg-gray-50 text-gray-400 flex items-center justify-center mx-auto mb-4">
            <User className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-bold text-gray-900 mb-1">No donors found</h3>
          <p className="text-sm text-gray-500">
            {searchTerm || filters.bloodGroup !== "all" || filters.city !== "all"
              ? "Try adjusting your search filters"
              : "No donors registered in the system"}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {donors.map((donor) => {
            const availability = getAvailabilityStatus(donor.lastDonationDate);
            const isRare = isRareBloodGroup(donor.bloodGroup);

            return (
              <div
                key={donor._id}
                className="bg-white rounded-2xl border border-gray-100 p-6 shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#800D1B] to-[#C8102E] text-white flex items-center justify-center font-bold text-sm shrink-0">
                        {donor.bloodGroup}
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-bold text-gray-900 truncate flex items-center gap-1.5">
                          {donor.fullName}
                          {isRare && <Shield className="w-3.5 h-3.5 text-purple-600 shrink-0" />}
                        </h3>
                        <p className="text-xs text-gray-500">
                          {donor.address?.city ? `${donor.address.city}, ${donor.address.state || ""}` : "Location not specified"}
                        </p>
                      </div>
                    </div>
                    <StatusBadge
                      status={availability.text}
                      tone={availability.tone}
                    />
                  </div>

                  <div className="space-y-2 text-xs text-gray-600 py-3 border-y border-gray-100 my-3">
                    <div className="flex items-center gap-2">
                      <Phone className="w-3.5 h-3.5 text-[#C8102E] shrink-0" />
                      <span className="font-medium text-gray-900">{donor.phone}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Mail className="w-3.5 h-3.5 text-[#C8102E] shrink-0" />
                      <span className="truncate">{donor.email}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Calendar className="w-3.5 h-3.5 text-[#C8102E] shrink-0" />
                      <span>Last donation: {getTimeSinceLastDonation(donor.lastDonationDate)}</span>
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => contactDonor(donor)}
                  disabled={availability.status === "unavailable"}
                  className="w-full mt-2 flex items-center justify-center gap-2 py-2.5 px-4 bg-[#C8102E] hover:bg-[#800D1B] disabled:bg-gray-100 disabled:text-gray-400 text-white rounded-xl text-sm font-semibold transition-all shadow-xs"
                >
                  <PhoneCall className="w-4 h-4" />
                  <span>Contact Donor</span>
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Contact Modal */}
      {showContactModal && selectedDonor && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 border border-gray-100">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-gray-900">
                Contact Donor
              </h3>
              <button
                onClick={() => setShowContactModal(false)}
                className="w-8 h-8 rounded-lg bg-gray-100 text-gray-500 hover:bg-gray-200 flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-sm text-gray-500 mb-5">
              Connect directly with {selectedDonor.fullName} for emergency requirements.
            </p>

            <div className="space-y-3">
              <a
                href={`tel:${selectedDonor.phone}`}
                className="w-full flex items-center justify-between p-3.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 rounded-xl border border-emerald-200 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-emerald-600 text-white flex items-center justify-center">
                    <PhoneCall className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-sm font-bold">Call Phone</div>
                    <div className="text-xs text-emerald-700">{selectedDonor.phone}</div>
                  </div>
                </div>
              </a>

              <a
                href={`sms:${selectedDonor.phone}`}
                className="w-full flex items-center justify-between p-3.5 bg-blue-50 hover:bg-blue-100 text-blue-900 rounded-xl border border-blue-200 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-blue-600 text-white flex items-center justify-center">
                    <MessageCircle className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-sm font-bold">Send SMS</div>
                    <div className="text-xs text-blue-700">Send an emergency message</div>
                  </div>
                </div>
              </a>

              <a
                href={`mailto:${selectedDonor.email}`}
                className="w-full flex items-center justify-between p-3.5 bg-purple-50 hover:bg-purple-100 text-purple-900 rounded-xl border border-purple-200 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-purple-600 text-white flex items-center justify-center">
                    <MailIcon className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-sm font-bold">Send Email</div>
                    <div className="text-xs text-purple-700">{selectedDonor.email}</div>
                  </div>
                </div>
              </a>
            </div>

            <div className="mt-5 p-3.5 bg-gray-50 rounded-xl border border-gray-100 text-xs text-gray-600 space-y-1">
              <div><strong>Blood Group:</strong> {selectedDonor.bloodGroup}</div>
              <div><strong>Last Donation:</strong> {getTimeSinceLastDonation(selectedDonor.lastDonationDate)}</div>
              {selectedDonor.address?.city && (
                <div><strong>Location:</strong> {selectedDonor.address.city}, {selectedDonor.address.state}</div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DonorDirectory;