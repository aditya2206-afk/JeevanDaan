import { Routes, Route, Link } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import Login from "./pages/auth/Login";
import LandingPage from "./pages/Landing";
import FacilityForm from "./pages/auth/FacultyRegister";
import DonorRegister from "./pages/auth/DonorRegister";
import DonorDashboard from "./pages/donor/DonorDashboard";
import ProtectedRoute from "./components/ProtectedRoute";
import DashboardLayout from "./components/layouts/DashboardLayout";
import DonorProfile from "./pages/donor/DonorProfile";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminFacilities from "./pages/admin/AdminFacilities";
import AdminDonations from "./pages/admin/AdminDonations";
import AdminCamps from "./pages/admin/AdminCamps";
import AdminBloodInventory from "./pages/admin/AdminBloodInventory";
import AdminProfile from "./pages/admin/AdminProfile";
import HospitalDashboard from "./pages/hospital/HospitalDashboard";
import BloodCamps from "./pages/bloodlab/BloodCamps";
import BloodlabDashboard from "./pages/bloodlab/BloodlabDashboard";
import BloodStock from "./pages/bloodlab/BloodStock";
import LabProfile from "./pages/bloodlab/LabProfile";
import GetAllFacilities from "./pages/admin/GetAllFacilities";
import GetAllDonors from "./pages/admin/GetAllDonors";
import DonorCampsList from "./pages/donor/DonorCampsList";
import LabManageRequests from "./pages/bloodlab/LabManageRequests";
import HospitalRequestBlood from "./pages/hospital/HospitalRequestBlood";
import HospitalRequestHistory from "./pages/hospital/HospitalRequestHistory";
import HospitalBloodStock from "./pages/hospital/HospitalBloodStock";
import BloodLabDonor from "./pages/bloodlab/BloodLabDonor";
import DonorDirectory from "./pages/hospital/DonorDirectory";
import About from "./components/about/About";
import Contact from "./components/contact/Contact";
import DonorDonationHistory from "./pages/donor/DonorDonationHistory";
import PublicAvailability from "./pages/PublicAvailability";
import PublicCamps from "./pages/PublicCamps";

function NotFoundPage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#F8F8FA] p-6 text-center">
      <div className="text-7xl font-black text-[#C8102E]">404</div>
      <h1 className="text-2xl font-bold text-gray-900 mt-3">Page Not Found</h1>
      <p className="text-sm text-gray-500 mt-2 max-w-md">
        The page you are looking for does not exist or may have been moved.
      </p>
      <Link
        to="/"
        className="mt-6 px-6 py-2.5 bg-[#C8102E] hover:bg-[#800D1B] text-white text-sm font-semibold rounded-xl transition-colors"
      >
        Back to Home
      </Link>
    </div>
  );
}

function App() {
  return (
    <>
      <Toaster
        position="bottom-right"
        toastOptions={{
          duration: 3500,
          style: { fontSize: "14px", borderRadius: "12px" },
        }}
      />
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/availability" element={<PublicAvailability />} />
        <Route path="/camps" element={<PublicCamps />} />
        <Route path="/register/donor" element={<DonorRegister />} />
        <Route path="/register/facility" element={<FacilityForm />} />
        <Route path="/login" element={<Login />} />
        <Route path="/about" element={<About />} />
        <Route path="/contact" element={<Contact />} />

        {/* Donor Portal */}
        <Route
          path="/donor"
          element={
            <ProtectedRoute allowedRoles={["donor"]}>
              <DashboardLayout userRole="donor" />
            </ProtectedRoute>
          }
        >
          <Route index element={<DonorDashboard />} />
          <Route path="profile" element={<DonorProfile />} />
          <Route path="camps" element={<DonorCampsList />} />
          <Route path="history" element={<DonorDonationHistory />} />
        </Route>

        {/* Hospital Portal */}
        <Route
          path="/hospital"
          element={
            <ProtectedRoute allowedRoles={["hospital"]}>
              <DashboardLayout userRole="hospital" />
            </ProtectedRoute>
          }
        >
          <Route index element={<HospitalDashboard />} />
          <Route path="request-blood" element={<HospitalRequestBlood />} />
          <Route path="request-history" element={<HospitalRequestHistory />} />
          <Route path="inventory" element={<HospitalBloodStock />} />
          <Route path="donors" element={<DonorDirectory />} />
          <Route path="profile" element={<LabProfile />} />
        </Route>

        {/* Blood Lab Portal */}
        <Route
          path="/lab"
          element={
            <ProtectedRoute allowedRoles={["blood-lab"]}>
              <DashboardLayout userRole="blood-lab" />
            </ProtectedRoute>
          }
        >
          <Route index element={<BloodlabDashboard />} />
          <Route path="inventory" element={<BloodStock />} />
          <Route path="camps" element={<BloodCamps />} />
          <Route path="profile" element={<LabProfile />} />
          <Route path="requests" element={<LabManageRequests />} />
          <Route path="donor" element={<BloodLabDonor />} />
        </Route>

        {/* Admin Portal */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRoles={["admin", "superadmin"]}>
              <DashboardLayout userRole="admin" />
            </ProtectedRoute>
          }
        >
          <Route index element={<AdminDashboard />} />
          <Route path="verification" element={<AdminFacilities />} />
          <Route path="donors" element={<GetAllDonors />} />
          <Route path="facilities" element={<GetAllFacilities />} />
          <Route path="donations" element={<AdminDonations />} />
          <Route path="camps" element={<AdminCamps />} />
          <Route path="inventory" element={<AdminBloodInventory />} />
          <Route path="blood-inventory" element={<AdminBloodInventory />} />
          <Route path="profile" element={<AdminProfile />} />
        </Route>

        {/* 404 Fallback */}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </>
  );
}

export default App;
