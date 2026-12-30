import { useEffect, useState, useCallback } from "react";
import { toast } from "react-hot-toast";
import { Save, Edit3, X, Shield, Heart, Droplet, Building } from "lucide-react";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { LogoutButton } from "@/components/ui/LogoutButton";
import { useAuth } from "@/context/AuthContext";
import api from "@/utils/api";

const LabProfile = () => {
  const { updateUser } = useAuth();
  const [facility, setFacility] = useState(null);
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    emergencyContact: "",
    address: { street: "", city: "", state: "", pincode: "" },
    operatingHours: { open: "09:00", close: "18:00" },
    password: "",
  });
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const syncForm = (f) => {
    setFormData({
      name: f.name || "",
      phone: f.phone || "",
      emergencyContact: f.emergencyContact || "",
      address: {
        street: f.address?.street || "",
        city: f.address?.city || "",
        state: f.address?.state || "",
        pincode: f.address?.pincode || "",
      },
      operatingHours: {
        open: f.operatingHours?.open || "09:00",
        close: f.operatingHours?.close || "18:00",
      },
      password: "",
    });
  };

  const fetchProfile = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get("/api/facility/profile");
      const f = res.data?.data?.facility || res.data?.facility;
      if (f) {
        setFacility(f);
        syncForm(f);
      }
    } catch {
      toast.error("Failed to load facility profile");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload = {
        name: formData.name.trim(),
        phone: formData.phone.trim(),
        emergencyContact: formData.emergencyContact.trim(),
        address: formData.address,
        operatingHours: formData.operatingHours,
      };
      if (formData.password) payload.password = formData.password;

      const res = await api.put("/api/facility/profile", payload);
      if (res.data?.success) {
        toast.success("Profile updated successfully!");
        const updated = res.data.data?.facility;
        if (updated) {
          setFacility(updated);
          syncForm(updated);
          updateUser({ name: updated.name });
        } else {
          fetchProfile();
        }
        setIsEditing(false);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Update failed");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="py-20 text-center text-sm text-gray-500">Loading facility profile...</div>;
  }

  if (!facility) {
    return (
      <div className="py-20 text-center space-y-4">
        <p className="text-gray-600">Unable to load facility profile.</p>
        <div className="flex items-center justify-center gap-2">
          <button onClick={fetchProfile} className="bg-[#C8102E] text-white px-5 py-2 rounded-xl text-sm font-semibold">Retry</button>
          <LogoutButton />
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-10">
      <div className="bg-white rounded-2xl shadow-xs border border-gray-100 p-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-red-50 rounded-xl"><Droplet className="w-6 h-6 text-[#C8102E]" /></div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{facility.name}</h1>
            <p className="text-sm text-gray-500 capitalize">
              {facility.facilityType?.replace("-", " ")} • {facility.facilityCategory} • Reg: {facility.registrationNumber}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {isEditing ? (
            <>
              <button onClick={() => { setIsEditing(false); syncForm(facility); }} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-gray-200 text-sm">
                <X size={16} /> Cancel
              </button>
              <button onClick={handleSave} disabled={saving} className="inline-flex items-center gap-1.5 bg-[#C8102E] hover:bg-[#800D1B] text-white px-5 py-2 rounded-xl text-sm font-semibold disabled:opacity-60">
                <Save size={16} /> {saving ? "Saving..." : "Save"}
              </button>
            </>
          ) : (
            <button onClick={() => setIsEditing(true)} className="inline-flex items-center gap-1.5 bg-[#C8102E] hover:bg-[#800D1B] text-white px-5 py-2 rounded-xl text-sm font-semibold">
              <Edit3 size={16} /> Edit Profile
            </button>
          )}
          <LogoutButton ariaLabel="Profile Logout" />
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="space-y-5">
          <div className="bg-white p-6 rounded-2xl shadow-xs border border-gray-100 space-y-3">
            <h3 className="font-bold text-gray-900 flex items-center gap-2"><Shield size={18} className="text-[#C8102E]" /> Verification Status</h3>
            <StatusBadge text={facility.status} tone={facility.status === "approved" ? "success" : "warning"} />
          </div>
          <div className="bg-white p-6 rounded-2xl shadow-xs border border-gray-100 space-y-2">
            <h3 className="font-bold text-gray-900 flex items-center gap-2"><Heart size={18} className="text-[#C8102E]" /> Contact</h3>
            <p className="text-sm text-gray-700">{facility.email}</p>
            <p className="text-sm text-gray-700">{facility.phone}</p>
            <p className="text-xs text-gray-500">Emergency: {facility.emergencyContact}</p>
          </div>
        </div>

        <div className="lg:col-span-2 bg-white p-6 rounded-2xl shadow-xs border border-gray-100 space-y-5">
          <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2"><Building size={18} className="text-[#C8102E]" /> Facility Details</h2>
          <div className="grid md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-bold uppercase text-gray-600 mb-1">Facility Name</label>
              <input disabled={!isEditing} value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} className="w-full p-2.5 border border-gray-200 rounded-xl text-sm disabled:bg-gray-50" />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-gray-600 mb-1">Phone</label>
              <input disabled={!isEditing} value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} className="w-full p-2.5 border border-gray-200 rounded-xl text-sm disabled:bg-gray-50" />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-gray-600 mb-1">Emergency Contact</label>
              <input disabled={!isEditing} value={formData.emergencyContact} onChange={(e) => setFormData({ ...formData, emergencyContact: e.target.value })} className="w-full p-2.5 border border-gray-200 rounded-xl text-sm disabled:bg-gray-50" />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-bold uppercase text-gray-600 mb-1">Street</label>
              <input disabled={!isEditing} value={formData.address.street} onChange={(e) => setFormData({ ...formData, address: { ...formData.address, street: e.target.value } })} className="w-full p-2.5 border border-gray-200 rounded-xl text-sm disabled:bg-gray-50" />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-gray-600 mb-1">City</label>
              <input disabled={!isEditing} value={formData.address.city} onChange={(e) => setFormData({ ...formData, address: { ...formData.address, city: e.target.value } })} className="w-full p-2.5 border border-gray-200 rounded-xl text-sm disabled:bg-gray-50" />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-gray-600 mb-1">State</label>
              <input disabled={!isEditing} value={formData.address.state} onChange={(e) => setFormData({ ...formData, address: { ...formData.address, state: e.target.value } })} className="w-full p-2.5 border border-gray-200 rounded-xl text-sm disabled:bg-gray-50" />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-gray-600 mb-1">Pincode</label>
              <input disabled={!isEditing} value={formData.address.pincode} onChange={(e) => setFormData({ ...formData, address: { ...formData.address, pincode: e.target.value } })} className="w-full p-2.5 border border-gray-200 rounded-xl text-sm disabled:bg-gray-50" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-bold uppercase text-gray-600 mb-1">Opens</label>
                <input type="time" disabled={!isEditing} value={formData.operatingHours.open} onChange={(e) => setFormData({ ...formData, operatingHours: { ...formData.operatingHours, open: e.target.value } })} className="w-full p-2.5 border border-gray-200 rounded-xl text-sm disabled:bg-gray-50" />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-gray-600 mb-1">Closes</label>
                <input type="time" disabled={!isEditing} value={formData.operatingHours.close} onChange={(e) => setFormData({ ...formData, operatingHours: { ...formData.operatingHours, close: e.target.value } })} className="w-full p-2.5 border border-gray-200 rounded-xl text-sm disabled:bg-gray-50" />
              </div>
            </div>
          </div>

          {isEditing && (
            <div className="pt-4 border-t border-gray-100">
              <label className="block text-xs font-bold uppercase text-gray-600 mb-1">New Password (optional)</label>
              <input type="password" value={formData.password} onChange={(e) => setFormData({ ...formData, password: e.target.value })} placeholder="Leave blank to keep current password" className="w-full max-w-sm p-2.5 border border-gray-200 rounded-xl text-sm" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default LabProfile;
