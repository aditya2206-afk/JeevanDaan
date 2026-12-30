import React, { useEffect, useState } from "react";
import axios from "axios";
import {
  Droplets,
  PlusCircle,
  MinusCircle,
  RefreshCw,
  AlertTriangle,
  CheckCircle,
  Clock,
} from "lucide-react";
import { toast } from "react-hot-toast";
import { StatCard } from "@/components/ui/StatCard";
import { StatusBadge, StatusDot } from "@/components/ui/StatusBadge";
import { AlertBanner } from "@/components/ui/AlertBanner";
import { Skeleton } from "@/components/ui/Skeleton";
import { cn } from "@/utils/helpers";

const BloodStock = () => {
  const [stock, setStock] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [action, setAction] = useState("add");
  const [form, setForm] = useState({
    bloodType: "",
    quantity: "",
  });

  const token = localStorage.getItem("token");
  // Use relative path to go through Vite proxy in development
  const API_URL = "/api/blood-lab";

  // Blood types for dropdown
  const bloodTypes = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

  // Fetch current stock
  const fetchStock = async () => {
    try {
      setLoading(true);
      const { data } = await axios.get(`${API_URL}/blood/stock`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      console.log("Fetched Stock Data:", data);
      if (data.success) {
        setStock(data.data || []);
      } else {
        toast.error("Failed to load blood stock");
      }
    } catch (error) {
      console.error("Fetch Stock Error:", error);
      toast.error(
        error.response?.data?.message || "Failed to load blood stock",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStock();
  }, []);

  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.bloodType || !form.quantity) {
      toast.error("Please fill all fields");
      return;
    }

    if (form.quantity <= 0) {
      toast.error("Quantity must be greater than 0");
      return;
    }

    setSubmitting(true);

    try {
      const endpoint = action === "add" ? "/blood/add" : "/blood/remove";
      const { data } = await axios.post(`${API_URL}${endpoint}`, form, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (data.success) {
        toast.success(data.message);
        setForm({ bloodType: "", quantity: "" });
        fetchStock();
      } else {
        toast.error(data.message || "Operation failed");
      }
    } catch (error) {
      console.error("Stock Update Error:", error);
      toast.error(
        error.response?.data?.message ||
          `Error ${action === "add" ? "adding" : "removing"} blood stock`,
      );
    } finally {
      setSubmitting(false);
    }
  };

  // Check for low/exhausted stock items
  const lowStockItems = stock.filter((item) => item.quantity < 10);
  const criticalItems = stock.filter((item) => item.quantity < 5);

  // Calculate total units
  const totalUnits = stock.reduce((sum, item) => sum + item.quantity, 0);

  // Get status for blood item
  const getBloodStatus = (item) => {
    if (item.isExpired || new Date(item.expiryDate) <= new Date()) return { tone: "critical", label: "Expired" };
    if (item.quantity < 5) return { tone: "critical", label: "Critical" };
    if (item.quantity < 10) return { tone: "warning", label: "Low Stock" };
    return { tone: "healthy", label: "Adequate" };
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-50/50 to-white p-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
            <div className="p-2 bg-red-100 rounded-xl">
              <Droplets className="w-6 h-6 text-red-600" />
            </div>
            Blood Stock Management
          </h1>
          <p className="text-gray-600 mt-2">
            Manage your blood inventory and track stock levels
          </p>
        </div>

        <button
          onClick={fetchStock}
          disabled={loading}
          className="mt-4 lg:mt-0 flex items-center gap-2 px-4 py-2 bg-white border border-red-200 rounded-lg text-red-600 hover:bg-red-50 transition-colors disabled:opacity-50"
        >
          <RefreshCw className={cn("w-4 h-4", loading && "animate-spin")} />
          {loading ? "Refreshing..." : "Refresh Stock"}
        </button>
      </div>

      {/* Critical Alert Banner */}
      {criticalItems.length > 0 && (
        <AlertBanner
          type="danger"
          className="mb-6"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 mt-0.5" />
            <div>
              <p className="font-semibold text-red-900">Critical Stock Levels</p>
              <p className="text-red-700 text-sm mt-1">
                {criticalItems.map(item => item.bloodGroup).join(", ")} have fewer than 5 units. Immediate restock needed.
              </p>
            </div>
          </div>
        </AlertBanner>
      )}

      {/* Low Stock Alert Banner */}
      {lowStockItems.length > 0 && criticalItems.length === 0 && (
        <AlertBanner
          type="warning"
          className="mb-6"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 mt-0.5" />
            <div>
              <p className="font-semibold text-amber-900">Low Stock Alert</p>
              <p className="text-amber-700 text-sm mt-1">
                {lowStockItems.map(item => item.bloodGroup).join(", ")} have low inventory.
              </p>
            </div>
          </div>
        </AlertBanner>
      )}

      {/* KPI Stats Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        <StatCard
          value={totalUnits}
          label="Total Units"
          icon={Droplets}
          tone="primary"
        />
        <StatCard
          value={stock.length}
          label="Blood Types"
          icon={CheckCircle}
          tone="success"
        />
        <StatCard
          value={`${lowStockItems.length} low`}
          label="Low Stock Items"
          icon={Clock}
          tone={lowStockItems.length > 0 ? "warning" : "healthy"}
        />
      </div>

      {/* Stock Management Form */}
      <div className="bg-white rounded-2xl shadow-lg border border-red-100 p-6 mb-8">
        <h2 className="text-xl font-semibold text-gray-800 mb-4 flex items-center gap-2">
          <div className="p-1.5 bg-red-100 rounded-lg">
            <PlusCircle className="w-5 h-5 text-red-600" />
          </div>
          {action === "add" ? "Add Blood Stock" : "Remove Blood Stock"}
        </h2>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-5 gap-4">
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Blood Type
            </label>
            <select
              value={form.bloodType}
              onChange={(e) => setForm({ ...form, bloodType: e.target.value })}
              className={cn(
                "w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent",
                form.bloodType && "border-red-300"
              )}
              required
            >
              <option value="">Select Blood Type</option>
              {bloodTypes.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Quantity (Units)
            </label>
            <input
              type="number"
              min="1"
              placeholder="0"
              value={form.quantity}
              onChange={(e) => setForm({ ...form, quantity: e.target.value })}
              className={cn(
                "w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent",
                form.quantity && "border-red-300"
              )}
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Action
            </label>
            <select
              value={action}
              onChange={(e) => setAction(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
            >
              <option value="add">Add Stock</option>
              <option value="remove">Remove Stock</option>
            </select>
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              disabled={submitting || !form.bloodType || !form.quantity}
              className={cn(
                "w-full flex items-center justify-center gap-2 py-2 px-4 rounded-lg text-white font-medium transition-colors",
                action === "add"
                  ? "bg-green-600 hover:bg-green-700 disabled:bg-green-400"
                  : "bg-red-600 hover:bg-red-700 disabled:bg-red-400"
              )}
            >
              {submitting ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : action === "add" ? (
                <PlusCircle className="w-4 h-4" />
              ) : (
                <MinusCircle className="w-4 h-4" />
              )}
              {submitting
                ? "Processing..."
                : action === "add"
                  ? "Add Units"
                  : "Remove Units"
              }
            </button>
          </div>
        </form>
      </div>

      {/* Blood Stock Table */}
      <div className="bg-white rounded-2xl shadow-lg border border-red-100 p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold text-gray-800 flex items-center gap-2">
            <Droplets className="w-5 h-5 text-red-600" />
            Current Blood Inventory
          </h2>
          <div className="text-sm text-gray-500">
            Total: {stock.reduce((sum, item) => sum + item.quantity, 0)} units in {stock.length} types
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4">
          {loading ? (
            <div className="space-y-4">
              {[...Array(4)].map((_, i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : stock.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <Droplets className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500">No blood stock available.</p>
              <p className="text-sm">
                Start by adding some blood units to your inventory.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-gray-50 border-b">
                    <th className="text-left p-3 font-medium text-gray-700">Blood Type</th>
                    <th className="text-left p-3 font-medium text-gray-700">Quantity</th>
                    <th className="text-left p-3 font-medium text-gray-700">Status</th>
                    <th className="text-left p-3 font-medium text-gray-700">Expiry Date</th>
                    <th className="text-left p-3 font-medium text-gray-700">Last Updated</th>
                  </tr>
                </thead>
                <tbody>
                  {stock.map((item) => {
                    const { tone, label } = getBloodStatus(item);

                    return (
                      <tr
                        key={item._id}
                        className="border-b hover:bg-gray-50 transition-colors"
                      >
                        <td className="p-3">
                          <div className="flex items-center gap-2">
                            <StatusDot tone={tone} />
                            <span className="font-medium text-gray-800">
                              {item.bloodGroup}
                            </span>
                          </div>
                        </td>
                        <td className="p-3">
                          <span className="font-bold text-gray-800">
                            {item.quantity} units
                          </span>
                        </td>
                        <td className="p-3">
                          <StatusBadge tone={tone} label={label} />
                        </td>
                        <td className="p-3 text-gray-600">
                          {new Date(item.expiryDate).toLocaleDateString()}
                        </td>
                        <td className="p-3 text-gray-600">
                          {new Date(
                            item.updatedAt || item.createdAt,
                          ).toLocaleDateString()}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default BloodStock;