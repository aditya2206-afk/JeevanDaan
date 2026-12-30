"use client";
import { useState, useRef } from "react";
import toast from "react-hot-toast";
import { useNavigate, Link } from "react-router-dom";
import {
  User,
  HeartPulse,
  MapPin,
  Droplet,
  Check,
  AlertCircle,
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  Sparkles
} from "lucide-react";
import Header from "../../components/Header";
import Footer from "../../components/Footer";

// Constants for better maintainability
const GENDERS = ["Male", "Female", "Other"];
const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

const STATES = {
  Maharashtra: ["Mumbai", "Pune", "Nagpur"],
  Karnataka: ["Bengaluru", "Mysuru", "Mangalore"],
  Gujarat: ["Ahmedabad", "Surat", "Vadodara"],
  Delhi: ["New Delhi", "Rohini", "Dwarka"],
  "Tamil Nadu": ["Chennai", "Madurai", "Coimbatore"],
};

// Validation functions
const validators = {
  fullName: (value) => (!value.trim() ? "Full name is required" : ""),
  email: (value) => {
    if (!value.trim()) return "Email is required";
    if (!/^\S+@\S+\.\S+$/.test(value))
      return "Please enter a valid email address";
    return "";
  },
  password: (value) => {
    if (!value) return "Password is required";
    if (value.length < 8) return "Password must be at least 8 characters";
    return "";
  },
  phone: (value) => {
    if (!value) return "Phone number is required";
    if (value.length !== 10) return "Phone number must be exactly 10 digits";
    if (!/^[6-9][0-9]{9}$/.test(value))
      return "Phone number must start with 6-9";
    return "";
  },
  emergencyContact: (value) => {
    if (!value) return "Emergency contact is required";
    if (value.length !== 10)
      return "Emergency contact must be exactly 10 digits";
    if (!/^[6-9][0-9]{9}$/.test(value))
      return "Emergency contact must start with 6-9";
    return "";
  },
  dob: (value) => {
    if (!value) return "Date of birth is required";
    const age = calculateAge(value);
    if (age < 18 || age > 65)
      return "Donor must be between 18 and 65 years old";
    return "";
  },
  gender: (value) => (!value ? "Gender is required" : ""),
  bloodGroup: (value) => (!value ? "Blood group is required" : ""),
  "healthInfo.weight": (value) => {
    if (!value) return "Weight is required";
    if (parseFloat(value) < 45) return "Minimum weight is 45kg";
    return "";
  },
  "healthInfo.height": (value) => (!value ? "Height is required" : ""),
  "address.street": (value) =>
    !value.trim() ? "Street address is required" : "",
  "address.city": (value) => (!value.trim() ? "City is required" : ""),
  "address.state": (value) => (!value.trim() ? "State is required" : ""),
  "address.pincode": (value) => {
    if (!value) return "Pincode is required";
    if (!/^[1-9][0-9]{5}$/.test(value)) return "Pincode must be 6 digits";
    return "";
  },
};

// Helper function to calculate age
const calculateAge = (dobString) => {
  if (!dobString) return null;
  const birthDate = new Date(dobString);
  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();

  if (
    monthDiff < 0 ||
    (monthDiff === 0 && today.getDate() < birthDate.getDate())
  ) {
    age--;
  }
  return age;
};

const stepMeta = [
  { id: 1, label: "Personal Info", icon: User },
  { id: 2, label: "Health & Eligibility", icon: HeartPulse },
  { id: 3, label: "Address & Emergency", icon: MapPin },
];

export default function DonorRegisterForm() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    password: "",
    phone: "",
    emergencyContact: "",
    dob: "",
    gender: "",
    bloodGroup: "",
    healthInfo: {
      weight: "",
      height: "",
      hasDiseases: false,
      diseaseDetails: "",
    },
    address: {
      street: "",
      city: "",
      state: "",
      pincode: "",
    },
  });

  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submitRef = useRef(false); // 🔒 Prevents multiple concurrent submissions
  const [touched, setTouched] = useState({});

  // Handle form field changes
  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setFormData((prev) => {
      if (name.startsWith("healthInfo.")) {
        const field = name.split(".")[1];
        return {
          ...prev,
          healthInfo: {
            ...prev.healthInfo,
            [field]: type === "checkbox" ? checked : value,
          },
        };
      } else if (name.startsWith("address.")) {
        const field = name.split(".")[1];
        return {
          ...prev,
          address: { ...prev.address, [field]: value },
        };
      }

      return {
        ...prev,
        [name]: type === "checkbox" ? checked : value,
      };
    });

    // Mark field as touched
    setTouched((prev) => ({ ...prev, [name]: true }));

    // Clear error when user starts typing
    if (errors[name]) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[name];
        return newErrors;
      });
    }
  };

  // Handle blur events for validation
  const handleBlur = (e) => {
    const { name } = e.target;
    setTouched((prev) => ({ ...prev, [name]: true }));

    // Validate single field
    validateField(name);
  };

  // Validate single field
  const validateField = (fieldName) => {
    let value;

    if (fieldName.includes(".")) {
      const [parent, child] = fieldName.split(".");
      if (parent === "healthInfo") {
        value = formData.healthInfo[child];
      } else if (parent === "address") {
        value = formData.address[child];
      }
    } else {
      value = formData[fieldName];
    }

    const error = validators[fieldName]?.(value, formData);

    setErrors((prev) => {
      if (error) {
        return { ...prev, [fieldName]: error };
      } else {
        const newErrors = { ...prev };
        delete newErrors[fieldName];
        return newErrors;
      }
    });
  };

  // Validate current step
  const validateStep = () => {
    const newErrors = {};

    const stepValidations = {
      1: ["fullName", "email", "password", "phone", "emergencyContact"],
      2: [
        "dob",
        "gender",
        "bloodGroup",
        "healthInfo.weight",
        "healthInfo.height",
      ],
      3: ["address.street", "address.city", "address.state", "address.pincode"],
    };

    stepValidations[step].forEach((field) => {
      let value;

      if (field.includes(".")) {
        const [parent, child] = field.split(".");
        if (parent === "healthInfo") {
          value = formData.healthInfo[child];
        } else if (parent === "address") {
          value = formData.address[child];
        }
      } else {
        value = formData[field];
      }

      const error = validators[field]?.(value, formData);
      if (error) newErrors[field] = error;
    });

    setErrors(newErrors);

    // Mark all step fields as touched to show errors
    const newTouched = { ...touched };
    stepValidations[step].forEach((field) => {
      newTouched[field] = true;
    });
    setTouched(newTouched);

    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    if (validateStep()) {
      setStep(step + 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      // Scroll to first error
      const firstErrorField = Object.keys(errors)[0];
      const element = document.querySelector(`[name="${firstErrorField}"]`);
      if (element) {
        element.scrollIntoView({ behavior: "smooth", block: "center" });
        element.focus();
      }
    }
  };

  const handleBack = () => {
    setStep(step - 1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubmit = async (e) => {
    if (e && typeof e.preventDefault === "function") {
      e.preventDefault();
    }

    if (!validateStep()) {
      console.log("Validation failed on step 3. Data not submitted.");
      return;
    }

    // 🔒 Prevent multiple concurrent submissions
    if (submitRef.current) return;
    submitRef.current = true;

    setIsSubmitting(true);

    const age = calculateAge(formData.dob);
    const submissionPayload = {
      fullName: formData.fullName,
      email: formData.email,
      password: formData.password,
      phone: formData.phone,
      emergencyContact: formData.emergencyContact,
      age: age,
      gender: formData.gender,
      bloodGroup: formData.bloodGroup,
      weight: parseFloat(formData.healthInfo.weight),
      height: parseFloat(formData.healthInfo.height),
      address: formData.address,
      role: "donor",
    };

    // Use relative path to go through Vite proxy in development
const API_URL = "/api/auth/register";

    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(submissionPayload),
      });

      if (response.ok) {
        const result = await response.json();
        console.log("Donor Registered Successfully:", result);
        toast.success("🎉 Donor Registered Successfully!");
        navigate("/login");
      } else {
        const errorData = await response.json();
        console.error("Registration failed:", response.status, errorData);

        // 🔒 Duplicate email / phone (409) — show error beside the relevant field
        if (response.status === 409 && errorData.field) {
          const fieldError = {};
          fieldError[errorData.field] = errorData.message;
          setErrors((prev) => ({ ...prev, ...fieldError }));
          setTouched((prev) => ({ ...prev, [errorData.field]: true }));
          // Scroll to the field with the error
          const element = document.querySelector(`[name="${errorData.field}"]`);
          if (element) {
            element.scrollIntoView({ behavior: "smooth", block: "center" });
            element.focus();
          }
          toast.error(errorData.message || "Registration failed.");
          return;
        }

        // 🛡️ Field-specific validation errors (400)
        if (response.status === 400 && errorData.errors && typeof errorData.errors === "object") {
          const fieldErrors = {};
          const newTouched = { ...touched };
          for (const [field, message] of Object.entries(errorData.errors)) {
            fieldErrors[field] = message;
            // Support nested fields like "address.pincode" or "healthInfo.weight"
            newTouched[field] = true;
          }
          setErrors((prev) => ({ ...prev, ...fieldErrors }));
          setTouched(newTouched);
          // Scroll to the first field with an error
          const firstField = Object.keys(fieldErrors)[0];
          const element = document.querySelector(`[name="${firstField}"]`);
          if (element) {
            element.scrollIntoView({ behavior: "smooth", block: "center" });
            element.focus();
          }
          toast.error(errorData.message || "Please fix the highlighted errors.");
          return;
        }

        // 🚨 Generic server / network error
        toast.error(errorData.message || "Registration failed due to a server error. Please try again later.");
      }
    } catch (error) {
      console.error("Network or fetch error:", error);
      toast.error(
        "❌ Registration failed due to a network error. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
      submitRef.current = false; // 🔒 Allow retries after submission completes
    }
  };

  // Helper to check if field should show error
  const shouldShowError = (fieldName) => {
    return touched[fieldName] && errors[fieldName];
  };

  const progressPercentage = (step / 3) * 100;

  // Reusable input style resolver
  const inputCls = (fieldName) =>
    `w-full px-4 py-3 bg-[#F8F8FA] border rounded-xl text-sm font-medium text-gray-900 placeholder-gray-400 focus:bg-white focus:ring-2 focus:border-transparent outline-none transition disabled:opacity-50 ${
      shouldShowError(fieldName)
        ? "border-red-400 ring-1 ring-red-200 focus:ring-[#C8102E]"
        : "border-gray-200 focus:ring-[#C8102E]"
    }`;

  const ErrorText = ({ field }) =>
    shouldShowError(field) ? (
      <p className="text-xs text-red-600 mt-1.5 flex items-center gap-1 font-medium">
        <AlertCircle className="w-3.5 h-3.5" />
        {errors[field]}
      </p>
    ) : null;

  const FieldLabel = ({ htmlFor, children, optional }) => (
    <label
      htmlFor={htmlFor}
      className="block text-xs font-bold uppercase tracking-wider text-gray-700 mb-1.5"
    >
      {children}{" "}
      {optional ? (
        <span className="text-gray-400 normal-case font-medium">(Optional)</span>
      ) : (
        <span className="text-[#C8102E]">*</span>
      )}
    </label>
  );

  return (
    <div className="min-h-screen bg-[#F8F8FA] text-[#202124] flex flex-col pt-16">
      <Header />

      <main className="flex-1 py-10 px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mx-auto space-y-6">

          {/* Intro Banner */}
          <div className="text-center space-y-1.5">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-red-100 text-[#C8102E] text-xs font-bold">
              <Sparkles className="w-3.5 h-3.5" />
              Voluntary Donor Enrollment
            </div>
            <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">
              Become a JeevanDaan Life-Saver
            </h1>
            <p className="text-sm text-gray-600 max-w-lg mx-auto">
              Complete the 3-step verification below. Your information stays private and is only used for emergency matching.
            </p>
          </div>

          <div className="bg-white rounded-3xl shadow-xl border border-gray-200 overflow-hidden">

            {/* Step Tracker Header */}
            <div className="bg-gradient-to-r from-[#800D1B] via-[#9B1123] to-[#C8102E] p-6 sm:p-8 text-white">
              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center">
                    <Droplet className="w-5 h-5 fill-white" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold leading-tight">Donor Registration</h2>
                    <p className="text-xs text-red-100/90">Takes about 3 minutes to complete</p>
                  </div>
                </div>
                <div className="text-right hidden sm:block">
                  <div className="text-2xl font-black">{progressPercentage.toFixed(0)}%</div>
                  <div className="text-[10px] uppercase tracking-wider text-red-100/80 font-semibold">Complete</div>
                </div>
              </div>

              {/* Step Indicator Pills */}
              <div className="grid grid-cols-3 gap-2 sm:gap-3">
                {stepMeta.map((meta) => {
                  const StepIcon = meta.icon;
                  const isActive = step === meta.id;
                  const isComplete = step > meta.id;

                  return (
                    <div
                      key={meta.id}
                      className={`flex items-center gap-2 p-2.5 rounded-xl border transition-all ${
                        isActive
                          ? "bg-white text-[#800D1B] border-white shadow-md font-bold"
                          : isComplete
                          ? "bg-white/15 border-white/30 text-white"
                          : "bg-white/5 border-white/10 text-red-200/70"
                      }`}
                    >
                      <div
                        className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 ${
                          isActive
                            ? "bg-[#C8102E] text-white"
                            : isComplete
                            ? "bg-emerald-400 text-white"
                            : "bg-white/10 text-red-200/70"
                        }`}
                      >
                        {isComplete ? <Check className="w-4 h-4 stroke-[3]" /> : <StepIcon className="w-4 h-4" />}
                      </div>
                      <span className="text-[10px] sm:text-xs leading-tight truncate">{meta.label}</span>
                    </div>
                  );
                })}
              </div>

              {/* Progress Line */}
              <div className="mt-4 w-full bg-white/20 rounded-full h-1.5 overflow-hidden">
                <div
                  className="bg-white h-1.5 rounded-full transition-all duration-500 ease-out"
                  style={{ width: `${progressPercentage}%` }}
                />
              </div>
            </div>

            {/* Form Body */}
            <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-6">

              {/* STEP 1 */}
              {step === 1 && (
                <div className="space-y-5 animate-in fade-in slide-in-from-bottom-2 duration-300">
                  <div className="flex items-center gap-2 pb-1 border-b border-gray-100 pb-3">
                    <User className="w-4 h-4 text-[#C8102E]" />
                    <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider">Personal Information</h3>
                  </div>

                  <div>
                    <FieldLabel htmlFor="fullName">Full Name</FieldLabel>
                    <input
                      id="fullName"
                      type="text"
                      name="fullName"
                      value={formData.fullName}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      className={inputCls("fullName")}
                      placeholder="e.g. Aarav Sharma"
                    />
                    <ErrorText field="fullName" />
                  </div>

                  <div>
                    <FieldLabel htmlFor="email">Email Address</FieldLabel>
                    <input
                      id="email"
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      className={inputCls("email")}
                      placeholder="you@example.com"
                    />
                    <ErrorText field="email" />
                  </div>

                  <div>
                    <FieldLabel htmlFor="password">Password</FieldLabel>
                    <div className="relative">
                      <input
                        id="password"
                        type={showPassword ? "text" : "password"}
                        name="password"
                        value={formData.password}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        className={`${inputCls("password")} pr-10`}
                        placeholder="Minimum 8 characters"
                      />
                      <button
                        type="button"
                        className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-gray-400 hover:text-gray-600 transition-colors"
                        onClick={() => setShowPassword(!showPassword)}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    <ErrorText field="password" />
                    <p className="text-[11px] text-gray-400 mt-1.5 flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                      Stored with industry-standard bcrypt hashing — never in plain text.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <FieldLabel htmlFor="phone">Phone Number</FieldLabel>
                      <input
                        id="phone"
                        type="tel"
                        name="phone"
                        value={formData.phone}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        className={inputCls("phone")}
                        placeholder="10-digit mobile"
                        maxLength="10"
                      />
                      <ErrorText field="phone" />
                    </div>

                    <div>
                      <FieldLabel htmlFor="emergencyContact">Emergency Contact</FieldLabel>
                      <input
                        id="emergencyContact"
                        type="tel"
                        name="emergencyContact"
                        value={formData.emergencyContact}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        className={inputCls("emergencyContact")}
                        placeholder="10-digit mobile"
                        maxLength="10"
                      />
                      <ErrorText field="emergencyContact" />
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 2 */}
              {step === 2 && (
                <div className="space-y-5 animate-in fade-in slide-in-from-bottom-2 duration-300">
                  <div className="flex items-center gap-2 pb-3 border-b border-gray-100">
                    <HeartPulse className="w-4 h-4 text-[#C8102E]" />
                    <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider">Health & Eligibility</h3>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <FieldLabel htmlFor="dob">Date of Birth</FieldLabel>
                      <input
                        id="dob"
                        type="date"
                        name="dob"
                        value={formData.dob}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        className={inputCls("dob")}
                      />
                      <ErrorText field="dob" />
                      {formData.dob && !errors.dob && (
                        <p className="text-[11px] text-emerald-700 font-semibold mt-1.5 flex items-center gap-1">
                          <Check className="w-3.5 h-3.5" />
                          You are {calculateAge(formData.dob)} years old — eligible age bracket
                        </p>
                      )}
                    </div>

                    <div>
                      <FieldLabel htmlFor="gender">Gender</FieldLabel>
                      <select
                        id="gender"
                        name="gender"
                        value={formData.gender}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        className={inputCls("gender")}
                      >
                        <option value="">Select Gender</option>
                        {GENDERS.map((gender) => (
                          <option key={gender} value={gender}>
                            {gender}
                          </option>
                        ))}
                      </select>
                      <ErrorText field="gender" />
                    </div>
                  </div>

                  <div>
                    <FieldLabel htmlFor="bloodGroup">Blood Group</FieldLabel>
                    <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                      {BLOOD_GROUPS.map((group) => (
                        <button
                          key={group}
                          type="button"
                          onClick={() => {
                            setFormData((prev) => ({ ...prev, bloodGroup: group }));
                            setTouched((prev) => ({ ...prev, bloodGroup: true }));
                            if (errors.bloodGroup) {
                              setErrors((prev) => {
                                const next = { ...prev };
                                delete next.bloodGroup;
                                return next;
                              });
                            }
                          }}
                          className={`py-2.5 rounded-xl text-sm font-bold border transition-all ${
                            formData.bloodGroup === group
                              ? "bg-[#C8102E] text-white border-[#C8102E] shadow-sm scale-[1.03]"
                              : "bg-[#F8F8FA] text-gray-700 border-gray-200 hover:border-[#C8102E] hover:text-[#C8102E]"
                          }`}
                        >
                          {group}
                        </button>
                      ))}
                    </div>
                    <ErrorText field="bloodGroup" />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <FieldLabel htmlFor="weight">Weight (kg)</FieldLabel>
                      <input
                        id="weight"
                        type="number"
                        name="healthInfo.weight"
                        value={formData.healthInfo.weight}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        className={inputCls("healthInfo.weight")}
                        placeholder="Minimum 45 kg"
                        min="45"
                        step="0.1"
                      />
                      <ErrorText field="healthInfo.weight" />
                    </div>

                    <div>
                      <FieldLabel htmlFor="height">Height (cm)</FieldLabel>
                      <input
                        id="height"
                        type="number"
                        name="healthInfo.height"
                        value={formData.healthInfo.height}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        className={inputCls("healthInfo.height")}
                        placeholder="e.g. 170"
                        min="100"
                        step="0.1"
                      />
                      <ErrorText field="healthInfo.height" />
                      <p className="text-[11px] text-gray-400 mt-1.5">
                        Used to calculate a healthy BMI estimate during screening.
                      </p>
                    </div>
                  </div>

                  <div className="bg-[#F8F8FA] rounded-2xl p-4 border border-gray-200">
                    <label className="flex items-center gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        id="hasDiseases"
                        name="healthInfo.hasDiseases"
                        checked={formData.healthInfo.hasDiseases}
                        onChange={handleChange}
                        className="w-4 h-4 accent-[#C8102E] rounded"
                      />
                      <span className="text-sm font-medium text-gray-800">
                        I have existing medical conditions or take regular medication
                      </span>
                    </label>

                    {formData.healthInfo.hasDiseases && (
                      <div className="mt-3 pt-3 border-t border-gray-200">
                        <label
                          htmlFor="diseaseDetails"
                          className="block text-xs font-bold uppercase tracking-wider text-gray-700 mb-1.5"
                        >
                          Medical Condition Details <span className="text-[#C8102E]">*</span>
                        </label>
                        <textarea
                          id="diseaseDetails"
                          name="healthInfo.diseaseDetails"
                          value={formData.healthInfo.diseaseDetails}
                          onChange={handleChange}
                          rows="3"
                          className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-[#C8102E] focus:border-transparent outline-none transition"
                          placeholder="Describe conditions, allergies, or ongoing medications..."
                        />
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* STEP 3 */}
              {step === 3 && (
                <div className="space-y-5 animate-in fade-in slide-in-from-bottom-2 duration-300">
                  <div className="flex items-center gap-2 pb-3 border-b border-gray-100">
                    <MapPin className="w-4 h-4 text-[#C8102E]" />
                    <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider">Address Details</h3>
                  </div>

                  <div>
                    <FieldLabel htmlFor="street">Street Address</FieldLabel>
                    <input
                      id="street"
                      type="text"
                      name="address.street"
                      value={formData.address.street}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      className={inputCls("address.street")}
                      placeholder="House no, street, locality"
                    />
                    <ErrorText field="address.street" />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div>
                      <FieldLabel htmlFor="state">State</FieldLabel>
                      <select
                        id="state"
                        name="address.state"
                        value={formData.address.state}
                        onChange={(e) => {
                          handleChange(e);
                          setFormData((prev) => ({
                            ...prev,
                            address: { ...prev.address, city: "" },
                          }));
                        }}
                        onBlur={handleBlur}
                        className={inputCls("address.state")}
                      >
                        <option value="">Select State</option>
                        {Object.keys(STATES).map((state) => (
                          <option key={state} value={state}>
                            {state}
                          </option>
                        ))}
                      </select>
                      <ErrorText field="address.state" />
                    </div>

                    <div>
                      <FieldLabel htmlFor="city">City</FieldLabel>
                      <select
                        id="city"
                        name="address.city"
                        value={formData.address.city}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        className={`${inputCls("address.city")} disabled:bg-gray-100 disabled:text-gray-400`}
                        disabled={!formData.address.state}
                      >
                        <option value="">Select City</option>
                        {formData.address.state &&
                          STATES[formData.address.state].map((city) => (
                            <option key={city} value={city}>
                              {city}
                            </option>
                          ))}
                      </select>
                      <ErrorText field="address.city" />
                    </div>

                    <div>
                      <FieldLabel htmlFor="pincode">Pincode</FieldLabel>
                      <input
                        id="pincode"
                        type="text"
                        name="address.pincode"
                        value={formData.address.pincode}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        className={inputCls("address.pincode")}
                        placeholder="6-digit code"
                        maxLength="6"
                      />
                      <ErrorText field="address.pincode" />
                    </div>
                  </div>

                  {/* Summary Panel */}
                  <div className="bg-red-50 border border-red-100 rounded-2xl p-5 space-y-2.5">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[#800D1B] mb-3">
                      Review Your Details
                    </h4>
                    <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
                      <div className="flex justify-between border-b border-red-100/60 pb-1">
                        <span className="text-gray-500">Name:</span>
                        <span className="font-bold text-gray-900 truncate max-w-[140px]">{formData.fullName || "—"}</span>
                      </div>
                      <div className="flex justify-between border-b border-red-100/60 pb-1">
                        <span className="text-gray-500">Blood Group:</span>
                        <span className="font-bold text-gray-900">{formData.bloodGroup || "—"}</span>
                      </div>
                      <div className="flex justify-between border-b border-red-100/60 pb-1">
                        <span className="text-gray-500">Phone:</span>
                        <span className="font-bold text-gray-900">{formData.phone || "—"}</span>
                      </div>
                      <div className="flex justify-between border-b border-red-100/60 pb-1">
                        <span className="text-gray-500">City:</span>
                        <span className="font-bold text-gray-900">{formData.address.city || "—"}</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Navigation Buttons */}
              <div
                className={`flex ${
                  step > 1 ? "justify-between" : "justify-end"
                } pt-6 border-t border-gray-100`}
              >
                {step > 1 && (
                  <button
                    type="button"
                    onClick={handleBack}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-white border border-gray-200 text-gray-700 rounded-xl hover:bg-gray-50 transition font-semibold text-sm"
                    disabled={isSubmitting}
                  >
                    <ArrowLeft className="w-4 h-4" />
                    Back
                  </button>
                )}

                {step < 3 ? (
                  <button
                    type="button"
                    onClick={handleNext}
                    className="inline-flex items-center gap-2 px-6 py-2.5 bg-gradient-to-r from-[#800D1B] to-[#C8102E] text-white rounded-xl hover:from-[#700B17] hover:to-[#B50E28] shadow-md transition font-bold text-sm"
                  >
                    Continue
                    <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="inline-flex items-center gap-2 px-6 py-2.5 bg-gradient-to-r from-[#800D1B] to-[#C8102E] text-white rounded-xl hover:from-[#700B17] hover:to-[#B50E28] shadow-md transition font-bold text-sm disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {isSubmitting ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        <span>Registering...</span>
                      </>
                    ) : (
                      <>
                        <HeartPulse className="w-4 h-4" />
                        <span>Complete Registration</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </form>

            {/* Bottom reassurance strip */}
            <div className="px-8 py-4 bg-[#F8F8FA] border-t border-gray-100 flex items-center justify-between text-[11px] text-gray-500">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                HIPAA-aligned data handling
              </span>
              <span>
                Already registered?{" "}
                <Link to="/login" className="text-[#C8102E] font-bold hover:underline">
                  Sign In
                </Link>
              </span>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}