import { useEffect, useState } from "react";
import { MapPin, Phone, Clock, Send, ArrowLeft, AlertTriangle } from "lucide-react";
import { toast } from "react-hot-toast";
import { Link, useNavigate } from "react-router-dom";
import { AlertBanner } from "@/components/ui/AlertBanner";
import { cn } from "@/utils/helpers";
import api from "@/utils/api";

const bloodTypes = ["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"];

const HospitalRequestBlood = () => {
  const navigate = useNavigate();
  const [labs, setLabs] = useState([]);
  const [form, setForm] = useState({
    labId: "",
    bloodType: "",
    units: "",
    urgency: "normal",
    requiredDate: "",
    notes: "",
  });
  const [loading, setLoading] = useState(false);
  const [labsLoading, setLabsLoading] = useState(true);

  useEffect(() => {
    const loadLabs = async () => {
      try {
        setLabsLoading(true);
        const res = await api.get("/api/facility/labs");
        setLabs(res.data?.data?.labs || res.data?.labs || []);
      } catch {
        toast.error("Failed to load verified blood labs");
      } finally {
        setLabsLoading(false);
      }
    };
    loadLabs();
  }, []);

  const submitRequest = async (e) => {
    e.preventDefault();
    const unitsNum = Number(form.units);
    if (!form.labId || !form.bloodType || !Number.isFinite(unitsNum) || unitsNum < 1 || unitsNum > 100) {
      toast.error("Please select a lab, blood group, and valid unit count (1–100).");
      return;
    }

    setLoading(true);
    try {
      const res = await api.post("/api/hospital/blood/request", {
        ...form,
        units: unitsNum,
      });
      if (res.data?.success) {
        toast.success("Blood request sent successfully!");
        setForm({ labId: "", bloodType: "", units: "", urgency: "normal", requiredDate: "", notes: "" });
        navigate("/hospital/request-history");
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to send request");
    } finally {
      setLoading(false);
    }
  };

  const selectedLab = labs.find((lab) => lab._id === form.labId);

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-10">
      <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-xs flex items-center gap-4">
        <Link to="/hospital" className="w-10 h-10 rounded-xl bg-gray-100 text-gray-600 hover:bg-[#FFF1F2] hover:text-[#C8102E] flex items-center justify-center">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Request Blood</h1>
          <p className="text-sm text-gray-500 mt-0.5">Submit a blood request to a verified blood bank</p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-xs">
        <form onSubmit={submitRequest} className="space-y-5">
          {!labsLoading && labs.length === 0 && (
            <AlertBanner
              type="warning"
              icon={AlertTriangle}
              title="No Blood Labs Available"
              description="No approved blood laboratories are currently available for requests."
            />
          )}

          <div>
            <label className="text-xs font-bold text-gray-600 uppercase tracking-wider mb-1.5 block">Blood Lab</label>
            <select
              value={form.labId}
              onChange={(e) => setForm({ ...form, labId: e.target.value })}
              className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-[#C8102E] outline-none"
              required
              disabled={labsLoading || labs.length === 0}
            >
              <option value="">{labsLoading ? "Loading blood labs..." : "-- Select Blood Lab --"}</option>
              {labs.map((lab) => (
                <option key={lab._id} value={lab._id}>
                  {lab.name} — {lab.address?.city || "Verified"}
                </option>
              ))}
            </select>
          </div>

          {selectedLab && (
            <div className="p-4 bg-blue-50 rounded-xl border border-blue-100 text-xs text-blue-800 space-y-1">
              <div className="font-bold text-blue-900 text-sm">{selectedLab.name}</div>
              <div>{[selectedLab.address?.street, selectedLab.address?.city, selectedLab.address?.state, selectedLab.address?.pincode].filter(Boolean).join(", ")}</div>
              <div className="flex flex-wrap gap-4 pt-1">
                <span className="inline-flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> {selectedLab.operatingHours?.open || "--"} – {selectedLab.operatingHours?.close || "--"}</span>
                <span className="inline-flex items-center gap-1"><Phone className="w-3.5 h-3.5" /> {selectedLab.phone}</span>
              </div>
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold text-gray-600 uppercase tracking-wider mb-1.5 block">Blood Group</label>
              <select
                value={form.bloodType}
                onChange={(e) => setForm({ ...form, bloodType: e.target.value })}
                className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-[#C8102E] outline-none"
                required
              >
                <option value="">-- Select Blood Group --</option>
                {bloodTypes.map((type) => <option key={type} value={type}>{type}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs font-bold text-gray-600 uppercase tracking-wider mb-1.5 block">Units Required (1–100)</label>
              <input
                type="number"
                min="1"
                max="100"
                value={form.units}
                onChange={(e) => setForm({ ...form, units: e.target.value })}
                placeholder="e.g. 2"
                className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-[#C8102E] outline-none"
                required
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold text-gray-600 uppercase tracking-wider mb-1.5 block">Urgency</label>
              <select
                value={form.urgency}
                onChange={(e) => setForm({ ...form, urgency: e.target.value })}
                className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-[#C8102E] outline-none"
              >
                <option value="normal">Normal</option>
                <option value="urgent">Urgent</option>
                <option value="emergency">Emergency</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-bold text-gray-600 uppercase tracking-wider mb-1.5 block">Required By (Optional)</label>
              <input
                type="date"
                value={form.requiredDate}
                onChange={(e) => setForm({ ...form, requiredDate: e.target.value })}
                className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-[#C8102E] outline-none"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-gray-600 uppercase tracking-wider mb-1.5 block">Notes (Optional)</label>
            <textarea
              rows={3}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Additional clinical or delivery instructions..."
              className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-[#C8102E] outline-none resize-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading || labs.length === 0}
            className={cn(
              "w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold transition-all",
              loading || labs.length === 0
                ? "bg-gray-300 text-gray-500 cursor-not-allowed"
                : "bg-[#C8102E] hover:bg-[#800D1B] text-white"
            )}
          >
            <Send className="w-4 h-4" />
            {loading ? "Sending Request..." : "Send Blood Request"}
          </button>
        </form>
      </div>

      {labs.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-xs">
          <h3 className="text-base font-bold text-gray-900 mb-4 flex items-center gap-2">
            <MapPin className="w-5 h-5 text-[#C8102E]" /> Verified Blood Banks ({labs.length})
          </h3>
          <div className="grid gap-3">
            {labs.map((lab) => (
              <div key={lab._id} className="flex flex-col md:flex-row md:items-center md:justify-between p-4 border border-gray-200 rounded-xl">
                <div>
                  <div className="text-sm font-semibold text-gray-900">{lab.name}</div>
                  <div className="text-xs text-gray-500">{[lab.address?.street, lab.address?.city, lab.address?.state].filter(Boolean).join(", ")}</div>
                </div>
                <div className="text-xs text-gray-500 mt-1 md:mt-0 flex items-center gap-4">
                  <span className="inline-flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> {lab.operatingHours?.open || "--"} – {lab.operatingHours?.close || "--"}</span>
                  <span className="inline-flex items-center gap-1"><Phone className="w-3.5 h-3.5" /> {lab.phone}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default HospitalRequestBlood;
