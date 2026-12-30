import React, { useEffect, useState } from "react";
import { Calendar, Clock, Users, Plus, Trash2, Edit3, Search, Droplet } from "lucide-react";
import { toast } from "react-hot-toast";
import { StatCard } from "@/components/ui/StatCard";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Skeleton } from "@/components/ui/Skeleton";
import api from "@/utils/api";
import { useLiveTime } from "@/hooks/useLiveTime";
import {
  computeCampStatus,
  formatCampDateIST,
  formatCampTimeIST,
  getCampStatusTone,
  getDateStringInIST,
} from "@/utils/campStatus";

const BloodCamps = () => {
  const [camps, setCamps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingCamp, setEditingCamp] = useState(null);
  const [filters, setFilters] = useState({ status: "all", search: "" });
  const [stats, setStats] = useState({ upcoming: 0, ongoing: 0, completed: 0, cancelled: 0, total: 0 });
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    date: "",
    startTime: "",
    endTime: "",
    venue: "",
    city: "",
    state: "",
    pincode: "",
    expectedDonors: "",
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const now = useLiveTime(camps, 10000);

  const validateForm = (data) => {
    const newErrors = {};
    if (!data.title?.trim()) newErrors.title = "Title is required";
    if (!data.date) newErrors.date = "Date is required";
    if (!data.startTime) newErrors.startTime = "Start time is required";
    if (!data.endTime) newErrors.endTime = "End time is required";
    if (!data.venue?.trim()) newErrors.venue = "Venue is required";
    if (!data.city?.trim()) newErrors.city = "City is required";
    if (!data.state?.trim()) newErrors.state = "State is required";
    if (data.pincode && !/^[1-9][0-9]{5}$/.test(data.pincode)) newErrors.pincode = "Valid 6-digit pincode required";
    if (!data.expectedDonors || Number(data.expectedDonors) < 1) newErrors.expectedDonors = "Must be at least 1";
    const todayIST = getDateStringInIST(new Date());
    if (!editingCamp && data.date && todayIST && data.date < todayIST) {
      newErrors.date = "Date cannot be in the past (IST)";
    }
    if (data.startTime && data.endTime && data.startTime >= data.endTime) {
      newErrors.endTime = "End time must be after start time";
    }
    if (!editingCamp && data.date && data.endTime && todayIST && data.date === todayIST) {
      const endInstant = new Date(`${data.date}T${data.endTime}:00+05:30`);
      if (endInstant.getTime() <= Date.now()) {
        newErrors.endTime = "Camp end time has already passed today (IST)";
      }
    }
    return newErrors;
  };

  const fetchCamps = async () => {
    try {
      setLoading(true);
      const res = await api.get("/api/blood-lab/camps", {
        params: {
          status: filters.status,
          search: filters.search || undefined,
          limit: 30,
        },
      });
      if (res.data?.success) {
        const d = res.data.data || {};
        setCamps(d.camps || []);
        setStats(d.stats || { upcoming: 0, ongoing: 0, completed: 0, cancelled: 0, total: 0 });
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to load blood camps");
      setCamps([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(fetchCamps, 200);
    return () => clearTimeout(t);
  }, [filters]);

  const resetForm = () => {
    setFormData({ title: "", description: "", date: "", startTime: "", endTime: "", venue: "", city: "", state: "", pincode: "", expectedDonors: "" });
    setErrors({});
    setEditingCamp(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const formErrors = validateForm(formData);
    if (Object.keys(formErrors).length > 0) {
      setErrors(formErrors);
      toast.error("Please fix the form errors");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        title: formData.title.trim(),
        description: formData.description.trim(),
        date: formData.date,
        time: { start: formData.startTime, end: formData.endTime },
        location: {
          venue: formData.venue.trim(),
          city: formData.city.trim(),
          state: formData.state.trim(),
          pincode: formData.pincode || undefined,
        },
        expectedDonors: Number(formData.expectedDonors),
      };

      if (editingCamp) {
        await api.put(`/api/blood-lab/camps/${editingCamp._id}`, payload);
        toast.success("Blood camp updated successfully!");
      } else {
        await api.post("/api/blood-lab/camps", payload);
        toast.success("Blood camp created successfully!");
      }
      resetForm();
      setShowForm(false);
      fetchCamps();
    } catch (err) {
      toast.error(err.response?.data?.message || "Error saving camp");
    } finally {
      setSubmitting(false);
    }
  };

  const updateCampStatus = async (campId, newStatus) => {
    try {
      await api.patch(`/api/blood-lab/camps/${campId}/status`, { status: newStatus });
      toast.success(`Camp marked as ${newStatus}`);
      fetchCamps();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update status");
    }
  };

  const handleDeleteCamp = async (id) => {
    if (!window.confirm("Delete this camp? This action cannot be undone.")) return;
    try {
      await api.delete(`/api/blood-lab/camps/${id}`);
      toast.success("Camp deleted successfully!");
      fetchCamps();
    } catch (err) {
      toast.error(err.response?.data?.message || "Error deleting camp");
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-10">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white rounded-2xl p-6 border border-gray-100 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-red-50 rounded-xl"><Droplet className="w-6 h-6 text-[#C8102E]" /></div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Blood Donation Camps</h1>
            <p className="text-sm text-gray-500">Organize camps, manage status, and view registered donors</p>
          </div>
        </div>
        <button
          onClick={() => { resetForm(); setShowForm((s) => !s); }}
          className="inline-flex items-center gap-2 bg-[#C8102E] hover:bg-[#800D1B] text-white px-4 py-2.5 rounded-xl text-sm font-semibold"
        >
          <Plus size={18} />
          {showForm ? "Close Form" : "Add Camp"}
        </button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <StatCard value={stats.total} label="Total Camps" accentColor="primary" />
        <StatCard value={stats.upcoming} label="Upcoming" accentColor="blue" />
        <StatCard value={stats.ongoing} label="Ongoing" accentColor="success" />
        <StatCard value={stats.completed} label="Completed" accentColor="default" />
        <StatCard value={stats.cancelled} label="Cancelled" accentColor="danger" />
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 p-4 flex flex-col sm:flex-row gap-3 shadow-xs">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
          <input
            type="text"
            placeholder="Search camps..."
            value={filters.search}
            onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value }))}
            className="w-full pl-9 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-[#C8102E]"
          />
        </div>
        <select
          value={filters.status}
          onChange={(e) => setFilters((prev) => ({ ...prev, status: e.target.value }))}
          className="px-4 py-2.5 border border-gray-200 rounded-xl text-sm"
        >
          <option value="all">All Status</option>
          <option value="Upcoming">Upcoming</option>
          <option value="Ongoing">Ongoing</option>
          <option value="Completed">Completed</option>
          <option value="Cancelled">Cancelled</option>
        </select>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-4">
          <h2 className="text-lg font-bold text-gray-900">{editingCamp ? "Edit Camp" : "Create New Blood Camp"}</h2>
          <div className="grid md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <input type="text" placeholder="Camp Title *" value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} className="w-full p-2.5 border border-gray-200 rounded-xl text-sm" />
              {errors.title && <p className="text-xs text-red-600 mt-1">{errors.title}</p>}
            </div>
            <div>
              <input type="date" value={formData.date} onChange={(e) => setFormData({ ...formData, date: e.target.value })} className="w-full p-2.5 border border-gray-200 rounded-xl text-sm" />
              {errors.date && <p className="text-xs text-red-600 mt-1">{errors.date}</p>}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <input type="time" value={formData.startTime} onChange={(e) => setFormData({ ...formData, startTime: e.target.value })} className="w-full p-2.5 border border-gray-200 rounded-xl text-sm" />
                {errors.startTime && <p className="text-xs text-red-600 mt-1">{errors.startTime}</p>}
              </div>
              <div>
                <input type="time" value={formData.endTime} onChange={(e) => setFormData({ ...formData, endTime: e.target.value })} className="w-full p-2.5 border border-gray-200 rounded-xl text-sm" />
                {errors.endTime && <p className="text-xs text-red-600 mt-1">{errors.endTime}</p>}
              </div>
            </div>
            <div>
              <input type="text" placeholder="Venue *" value={formData.venue} onChange={(e) => setFormData({ ...formData, venue: e.target.value })} className="w-full p-2.5 border border-gray-200 rounded-xl text-sm" />
              {errors.venue && <p className="text-xs text-red-600 mt-1">{errors.venue}</p>}
            </div>
            <div>
              <input type="text" placeholder="City *" value={formData.city} onChange={(e) => setFormData({ ...formData, city: e.target.value })} className="w-full p-2.5 border border-gray-200 rounded-xl text-sm" />
              {errors.city && <p className="text-xs text-red-600 mt-1">{errors.city}</p>}
            </div>
            <div>
              <input type="text" placeholder="State *" value={formData.state} onChange={(e) => setFormData({ ...formData, state: e.target.value })} className="w-full p-2.5 border border-gray-200 rounded-xl text-sm" />
              {errors.state && <p className="text-xs text-red-600 mt-1">{errors.state}</p>}
            </div>
            <div>
              <input type="text" placeholder="Pincode (6 digits)" maxLength={6} value={formData.pincode} onChange={(e) => setFormData({ ...formData, pincode: e.target.value })} className="w-full p-2.5 border border-gray-200 rounded-xl text-sm" />
              {errors.pincode && <p className="text-xs text-red-600 mt-1">{errors.pincode}</p>}
            </div>
            <div>
              <input type="number" min="1" placeholder="Expected Donors *" value={formData.expectedDonors} onChange={(e) => setFormData({ ...formData, expectedDonors: e.target.value })} className="w-full p-2.5 border border-gray-200 rounded-xl text-sm" />
              {errors.expectedDonors && <p className="text-xs text-red-600 mt-1">{errors.expectedDonors}</p>}
            </div>
            <div className="md:col-span-2">
              <textarea placeholder="Description (optional)" value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} rows={2} className="w-full p-2.5 border border-gray-200 rounded-xl text-sm" />
            </div>
          </div>
          <div className="flex gap-2">
            <button type="submit" disabled={submitting} className="bg-[#C8102E] hover:bg-[#800D1B] text-white px-6 py-2.5 rounded-xl text-sm font-semibold disabled:opacity-60">
              {submitting ? "Saving..." : editingCamp ? "Update Camp" : "Create Camp"}
            </button>
            <button type="button" onClick={() => { resetForm(); setShowForm(false); }} className="px-5 py-2.5 border border-gray-200 rounded-xl text-sm">Cancel</button>
          </div>
        </form>
      )}

      {loading ? (
        <Skeleton className="h-64 w-full rounded-2xl" />
      ) : camps.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center text-gray-500 text-sm">No camps found.</div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {camps.map((camp) => {
            const liveStatus = computeCampStatus(camp, now);
            const isExpired = liveStatus === "Completed";
            return (
            <div key={camp._id} className="bg-white rounded-2xl shadow-xs border border-gray-100 p-5 flex flex-col justify-between">
              <div>
                <div className="flex justify-between items-start gap-2 mb-3">
                  <h3 className="font-bold text-gray-900">{camp.title}</h3>
                  <div className="flex gap-2 shrink-0">
                    <button
                      onClick={() => {
                        setEditingCamp(camp);
                        setFormData({
                          title: camp.title || "",
                          description: camp.description || "",
                          date: camp.campDateIST || getDateStringInIST(camp.date) || "",
                          startTime: camp.time?.start || "",
                          endTime: camp.time?.end || "",
                          venue: camp.location?.venue || "",
                          city: camp.location?.city || "",
                          state: camp.location?.state || "",
                          pincode: camp.location?.pincode || "",
                          expectedDonors: camp.expectedDonors || "",
                        });
                        setShowForm(true);
                      }}
                      className="text-gray-500 hover:text-[#C8102E]"
                      title="Edit camp"
                    >
                      <Edit3 size={16} />
                    </button>
                    <button onClick={() => handleDeleteCamp(camp._id)} className="text-gray-500 hover:text-red-600" title="Delete camp">
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between mb-3">
                  <StatusBadge text={liveStatus} tone={getCampStatusTone(liveStatus)} size="small" />
                  <span className="text-xs text-gray-500 inline-flex items-center gap-1">
                    <Calendar size={12} /> {formatCampDateIST(camp.date)}
                  </span>
                </div>

                <p className="text-sm text-gray-600 mb-3">{camp.location?.venue}, {camp.location?.city}</p>
                <div className="flex flex-wrap gap-3 text-xs text-gray-500 mb-4">
                  <span className="inline-flex items-center gap-1"><Users size={13} /> {camp.registeredCount || 0} / {camp.expectedDonors} registered</span>
                  <span className="inline-flex items-center gap-1"><Clock size={13} /> {formatCampTimeIST(camp)}</span>
                </div>
              </div>

              <div className="pt-3 border-t border-gray-100 flex items-center justify-between gap-2">
                <span className="text-xs text-gray-500 font-medium">Status:</span>
                <select
                  value={liveStatus}
                  onChange={(e) => updateCampStatus(camp._id, e.target.value)}
                  className="text-xs border border-gray-200 rounded-lg px-2.5 py-1.5 bg-white font-medium"
                >
                  <option value="Upcoming" disabled={isExpired}>Upcoming</option>
                  <option value="Ongoing" disabled={isExpired}>Ongoing</option>
                  <option value="Completed">Completed</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
              </div>
            </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default BloodCamps;
