import { useEffect, useState, useCallback } from "react";
import { toast } from "react-hot-toast";
import { Loader2, Save, Edit3, X, MapPin, Mail, Phone, User, Award, Heart, Droplets, Calendar, AlertCircle } from "lucide-react";
import { StatusBadge, DashboardSkeleton, LogoutButton } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/utils/helpers";
import api from "@/utils/api";

const GENDER_OPTIONS = [
  { value: "Male", label: "Male" },
  { value: "Female", label: "Female" },
  { value: "Other", label: "Other" },
];

const DonorProfile = () => {
  const { updateUser } = useAuth();
  const [donor, setDonor] = useState(null);
  const [formData, setFormData] = useState({
    fullName: "",
    phone: "",
    age: "",
    gender: "",
    weight: "",
    isAvailable: true,
    address: { street: "", city: "", state: "", pincode: "" },
    currentPassword: "",
    password: "",
  });
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});

  const syncForm = (d) => {
    setFormData({
      fullName: d.fullName || "",
      phone: d.phone || "",
      age: d.age || "",
      gender: d.gender || "",
      weight: d.weight || "",
      isAvailable: d.isAvailable !== false,
      address: {
        street: d.address?.street || "",
        city: d.address?.city || "",
        state: d.address?.state || "",
        pincode: d.address?.pincode || "",
      },
      currentPassword: "",
      password: "",
    });
  };

  const fetchProfile = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get("/api/donor/profile");
      const d = res.data?.data?.donor || res.data?.donor;
      if (d) {
        setDonor(d);
        syncForm(d);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load profile");
      setDonor(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    if (name.startsWith("address.")) {
      const key = name.split(".")[1];
      setFormData((prev) => ({ ...prev, address: { ...prev.address, [key]: value } }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: type === "checkbox" ? checked : value }));
    }
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: null }));
  };

  const validate = () => {
    const e = {};
    if (!formData.fullName.trim()) e.fullName = "Full name is required";
    if (!/^[6-9][0-9]{9}$/.test(formData.phone.trim())) e.phone = "Enter valid 10-digit Indian mobile number";
    if (Number(formData.age) < 18 || Number(formData.age) > 65) e.age = "Age must be between 18 and 65";
    if (!formData.gender) e.gender = "Gender is required";
    if (formData.weight && Number(formData.weight) < 45) e.weight = "Minimum weight is 45 kg";
    if (!formData.address.street.trim()) e["address.street"] = "Street is required";
    if (!formData.address.city.trim()) e["address.city"] = "City is required";
    if (!formData.address.state.trim()) e["address.state"] = "State is required";
    if (!/^[1-9][0-9]{5}$/.test(formData.address.pincode.toString().trim())) e["address.pincode"] = "Enter valid 6-digit pincode";
    if (formData.password && formData.password.length < 6) e.password = "New password must be at least 6 characters";
    return e;
  };

  const handleSave = async () => {
    const v = validate();
    if (Object.keys(v).length > 0) {
      setErrors(v);
      toast.error("Please fix the highlighted errors");
      return;
    }

    try {
      setSaving(true);
      const payload = {
        fullName: formData.fullName.trim(),
        phone: formData.phone.trim(),
        age: Number(formData.age),
        gender: formData.gender,
        weight: formData.weight ? Number(formData.weight) : undefined,
        isAvailable: formData.isAvailable,
        address: {
          street: formData.address.street.trim(),
          city: formData.address.city.trim(),
          state: formData.address.state.trim(),
          pincode: formData.address.pincode.toString().trim(),
        },
      };
      if (formData.password) {
        payload.password = formData.password;
        if (formData.currentPassword) payload.currentPassword = formData.currentPassword;
      }

      const res = await api.put("/api/donor/profile", payload);
      if (res.data?.success) {
        toast.success("Profile updated successfully!");
        const updated = res.data.data?.donor;
        setDonor((prev) => ({ ...prev, ...updated }));
        if (updated) {
          syncForm(updated);
          updateUser({ name: updated.fullName, fullName: updated.fullName });
        }
        setIsEditing(false);
        setErrors({});
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to update profile");
    } finally {
      setSaving(false);
    }
  };

  if (loading && !donor) return <DashboardSkeleton />;

  if (!donor) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="bg-white rounded-2xl border border-gray-100 p-8 text-center max-w-sm shadow-xs">
          <Heart className="w-12 h-12 text-[#C8102E] mx-auto mb-3" />
          <h3 className="font-bold text-gray-900 mb-2">Unable to load profile</h3>
          <div className="flex items-center justify-center gap-2">
            <button onClick={fetchProfile} className="bg-[#C8102E] text-white px-5 py-2 rounded-xl text-sm font-semibold">Retry</button>
            <LogoutButton />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-10">
      <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-red-50 rounded-xl"><Heart className="w-7 h-7 text-[#C8102E]" /></div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{donor.fullName}</h1>
            <p className="text-sm text-gray-500 flex items-center gap-2 mt-0.5">
              <Droplets className="w-4 h-4 text-[#C8102E]" /> {donor.bloodGroup} • {donor.email}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {isEditing ? (
            <>
              <button onClick={() => { setIsEditing(false); setErrors({}); syncForm(donor); }} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-gray-200 text-sm font-medium hover:bg-gray-50">
                <X className="w-4 h-4" /> Cancel
              </button>
              <button onClick={handleSave} disabled={saving} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#C8102E] hover:bg-[#800D1B] text-white text-sm font-semibold disabled:opacity-60">
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Save Changes
              </button>
            </>
          ) : (
            <button onClick={() => setIsEditing(true)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#C8102E] hover:bg-[#800D1B] text-white text-sm font-semibold">
              <Edit3 className="w-4 h-4" /> Edit Profile
            </button>
          )}
          <LogoutButton ariaLabel="Profile Logout" />
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="space-y-5">
          <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-xs space-y-3">
            <h3 className="font-bold text-gray-900 flex items-center gap-2"><Award className="w-5 h-5 text-[#C8102E]" /> Eligibility Summary</h3>
            <div className="flex justify-between items-center text-sm">
              <span className="text-gray-500">Eligibility</span>
              <StatusBadge text={donor.isEligible ? "Eligible" : "Cooldown"} tone={donor.isEligible ? "success" : "warning"} size="small" />
            </div>
            <div className="flex justify-between items-center text-sm">
              <span className="text-gray-500">Blood Group</span>
              <StatusBadge text={donor.bloodGroup} tone="primary" size="small" />
            </div>
            <div className="flex justify-between items-center text-sm">
              <span className="text-gray-500">Total Donations</span>
              <span className="font-bold">{donor.totalDonations || 0}</span>
            </div>
            <div className="flex justify-between items-center text-sm">
              <span className="text-gray-500">Last Donation</span>
              <span className="text-gray-800">{donor.lastDonationDate ? new Date(donor.lastDonationDate).toLocaleDateString() : "Never"}</span>
            </div>
            {donor.nextEligibleDate && (
              <div className="flex justify-between items-center text-sm">
                <span className="text-gray-500">Next Eligible</span>
                <span className="text-gray-800">{new Date(donor.nextEligibleDate).toLocaleDateString()}</span>
              </div>
            )}
            <p className="text-[11px] text-gray-400 pt-2 border-t border-gray-100">
              Note: System eligibility reflects the 90-day cooldown rule and does not replace on-site medical screening.
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-xs space-y-2.5 text-sm text-gray-600">
            <h3 className="font-bold text-gray-900 mb-2">Quick Info</h3>
            <div className="flex items-center gap-2"><Mail className="w-4 h-4 text-[#C8102E]" /> {donor.email}</div>
            <div className="flex items-center gap-2"><Phone className="w-4 h-4 text-[#C8102E]" /> {donor.phone}</div>
            <div className="flex items-center gap-2"><Calendar className="w-4 h-4 text-[#C8102E]" /> {donor.age} years old</div>
          </div>
        </div>

        <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-100 p-6 shadow-xs space-y-6">
          <div>
            <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2"><User className="w-5 h-5 text-[#C8102E]" /> Personal Information</h3>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase text-gray-600 mb-1">Full Name</label>
                <input name="fullName" value={formData.fullName} onChange={handleChange} disabled={!isEditing} className={cn("w-full px-3.5 py-2.5 rounded-xl border text-sm", isEditing ? "bg-white border-gray-300" : "bg-gray-50 border-gray-200", errors.fullName && "border-red-400")} />
                {errors.fullName && <p className="text-xs text-red-600 mt-1 flex items-center gap-1"><AlertCircle className="w-3 h-3" />{errors.fullName}</p>}
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-gray-600 mb-1">Phone</label>
                <input name="phone" value={formData.phone} onChange={handleChange} disabled={!isEditing} className={cn("w-full px-3.5 py-2.5 rounded-xl border text-sm", isEditing ? "bg-white border-gray-300" : "bg-gray-50 border-gray-200", errors.phone && "border-red-400")} />
                {errors.phone && <p className="text-xs text-red-600 mt-1 flex items-center gap-1"><AlertCircle className="w-3 h-3" />{errors.phone}</p>}
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-gray-600 mb-1">Age</label>
                <input type="number" name="age" value={formData.age} onChange={handleChange} disabled={!isEditing} className={cn("w-full px-3.5 py-2.5 rounded-xl border text-sm", isEditing ? "bg-white border-gray-300" : "bg-gray-50 border-gray-200", errors.age && "border-red-400")} />
                {errors.age && <p className="text-xs text-red-600 mt-1">{errors.age}</p>}
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-gray-600 mb-1">Gender</label>
                <select name="gender" value={formData.gender} onChange={handleChange} disabled={!isEditing} className={cn("w-full px-3.5 py-2.5 rounded-xl border text-sm", isEditing ? "bg-white border-gray-300" : "bg-gray-50 border-gray-200")}>
                  <option value="">Select</option>
                  {GENDER_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-gray-600 mb-1">Weight (kg)</label>
                <input type="number" name="weight" value={formData.weight} onChange={handleChange} disabled={!isEditing} className={cn("w-full px-3.5 py-2.5 rounded-xl border text-sm", isEditing ? "bg-white border-gray-300" : "bg-gray-50 border-gray-200")} />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-gray-600 mb-1">Blood Group (Read-only)</label>
                <input value={donor.bloodGroup} disabled className="w-full px-3.5 py-2.5 rounded-xl border bg-gray-50 border-gray-200 text-sm text-gray-600" />
              </div>
            </div>
            <label className="inline-flex items-center gap-2 mt-4 text-sm text-gray-700">
              <input type="checkbox" name="isAvailable" checked={formData.isAvailable} onChange={handleChange} disabled={!isEditing} className="accent-[#C8102E] w-4 h-4" />
              Available to be contacted for emergency blood needs
            </label>
          </div>

          <div className="border-t border-gray-100 pt-5">
            <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2"><MapPin className="w-5 h-5 text-[#C8102E]" /> Address</h3>
            <div className="grid sm:grid-cols-2 gap-4">
              {["street", "city", "state", "pincode"].map((field) => (
                <div key={field} className={field === "street" ? "sm:col-span-2" : ""}>
                  <label className="block text-xs font-bold uppercase text-gray-600 mb-1">{field}</label>
                  <input name={`address.${field}`} value={formData.address[field]} onChange={handleChange} disabled={!isEditing} className={cn("w-full px-3.5 py-2.5 rounded-xl border text-sm", isEditing ? "bg-white border-gray-300" : "bg-gray-50 border-gray-200", errors[`address.${field}`] && "border-red-400")} />
                  {errors[`address.${field}`] && <p className="text-xs text-red-600 mt-1">{errors[`address.${field}`]}</p>}
                </div>
              ))}
            </div>
          </div>

          {isEditing && (
            <div className="border-t border-gray-100 pt-5">
              <h3 className="text-lg font-bold text-gray-900 mb-3">Change Password (Optional)</h3>
              <div className="grid sm:grid-cols-2 gap-4">
                <input type="password" name="currentPassword" value={formData.currentPassword} onChange={handleChange} placeholder="Current password" className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm" />
                <input type="password" name="password" value={formData.password} onChange={handleChange} placeholder="New password (min 6 chars)" className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm" />
              </div>
              {errors.password && <p className="text-xs text-red-600 mt-1">{errors.password}</p>}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DonorProfile;
