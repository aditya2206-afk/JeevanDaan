import React, { useState } from "react";
import { Send, User, Mail, Phone, MessageSquare, FileText, CheckCircle2, AlertCircle, ShieldCheck } from "lucide-react";
import { toast } from "react-hot-toast";
import Header from "../Header";
import Footer from "../Footer";
import api from "../../utils/api";

const Contact = () => {
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    subject: "",
    message: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    if (error) setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!form.name.trim() || !form.email.trim() || !form.subject.trim() || !form.message.trim()) {
      setError("Please fill in your name, email, subject, and message.");
      return;
    }
    if (!/^[\w-.]+@([\w-]+\.)+[\w-]{2,}$/.test(form.email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }

    try {
      setSubmitting(true);
      const res = await api.post("/api/public/contact", form);
      if (res.data?.success) {
        setSubmitted(true);
        setForm({ name: "", email: "", phone: "", subject: "", message: "" });
        toast.success("Message sent successfully!");
      } else {
        throw new Error(res.data?.message || "Failed to send message");
      }
    } catch (err) {
      const msg = err.response?.data?.message || err.message || "Failed to send message. Please try again.";
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F8FA] flex flex-col pt-16">
      <Header />

      <section className="py-16 bg-gradient-to-br from-[#800D1B] to-[#C8102E] text-white text-center px-4">
        <h1 className="text-4xl font-extrabold mb-3">Contact JeevanDaan</h1>
        <p className="text-red-100 text-base max-w-2xl mx-auto">
          Have questions about donor registration, facility verification, or upcoming blood camps? Send a message directly to the platform administrators.
        </p>
      </section>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-12">
        <div className="grid md:grid-cols-5 gap-8">
          <div className="md:col-span-2 space-y-5">
            <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs">
              <div className="w-10 h-10 rounded-xl bg-red-50 text-[#C8102E] flex items-center justify-center mb-3">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h2 className="font-bold text-gray-900 mb-2">Direct Admin Support</h2>
              <p className="text-sm text-gray-600 leading-relaxed">
                All messages submitted here are stored securely in the JeevanDaan database for administrator review.
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs space-y-3 text-sm text-gray-600">
              <h3 className="font-bold text-gray-900">Before You Write</h3>
              <ul className="list-disc pl-5 space-y-1.5">
                <li>Hospitals and blood banks awaiting verification will receive access once approved by an administrator.</li>
                <li>For immediate medical emergencies, please contact local emergency medical services directly.</li>
                <li>Do not include sensitive personal medical records in this form.</li>
              </ul>
            </div>
          </div>

          <div className="md:col-span-3">
            <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 shadow-sm space-y-5">
              <h2 className="text-xl font-bold text-gray-900">Send Us a Message</h2>

              {submitted && (
                <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-4 rounded-xl flex items-start gap-3 text-sm">
                  <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
                  <span>Your message has been saved successfully. Thank you for contacting JeevanDaan.</span>
                </div>
              )}

              {error && (
                <div className="bg-red-50 border border-red-200 text-red-800 p-4 rounded-xl flex items-start gap-3 text-sm">
                  <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 mb-1.5">
                    Full Name <span className="text-[#C8102E]">*</span>
                  </label>
                  <div className="flex items-center border border-gray-200 rounded-xl px-3 bg-[#F8F8FA] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#C8102E]">
                    <User className="w-4 h-4 text-gray-400 mr-2 shrink-0" />
                    <input
                      type="text"
                      name="name"
                      value={form.name}
                      onChange={handleChange}
                      placeholder="Your name"
                      required
                      className="w-full py-2.5 text-sm bg-transparent outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 mb-1.5">
                    Email <span className="text-[#C8102E]">*</span>
                  </label>
                  <div className="flex items-center border border-gray-200 rounded-xl px-3 bg-[#F8F8FA] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#C8102E]">
                    <Mail className="w-4 h-4 text-gray-400 mr-2 shrink-0" />
                    <input
                      type="email"
                      name="email"
                      value={form.email}
                      onChange={handleChange}
                      placeholder="you@example.com"
                      required
                      className="w-full py-2.5 text-sm bg-transparent outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 mb-1.5">
                    Phone (Optional)
                  </label>
                  <div className="flex items-center border border-gray-200 rounded-xl px-3 bg-[#F8F8FA] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#C8102E]">
                    <Phone className="w-4 h-4 text-gray-400 mr-2 shrink-0" />
                    <input
                      type="tel"
                      name="phone"
                      value={form.phone}
                      onChange={handleChange}
                      placeholder="Phone number"
                      className="w-full py-2.5 text-sm bg-transparent outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 mb-1.5">
                    Subject <span className="text-[#C8102E]">*</span>
                  </label>
                  <div className="flex items-center border border-gray-200 rounded-xl px-3 bg-[#F8F8FA] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#C8102E]">
                    <FileText className="w-4 h-4 text-gray-400 mr-2 shrink-0" />
                    <input
                      type="text"
                      name="subject"
                      value={form.subject}
                      onChange={handleChange}
                      placeholder="How can we help?"
                      required
                      className="w-full py-2.5 text-sm bg-transparent outline-none"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 mb-1.5">
                  Message <span className="text-[#C8102E]">*</span>
                </label>
                <div className="flex items-start border border-gray-200 rounded-xl px-3 bg-[#F8F8FA] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#C8102E]">
                  <MessageSquare className="w-4 h-4 text-gray-400 mr-2 mt-3 shrink-0" />
                  <textarea
                    name="message"
                    rows={4}
                    value={form.message}
                    onChange={handleChange}
                    placeholder="Write your message here..."
                    required
                    className="w-full py-2.5 text-sm bg-transparent outline-none resize-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-gradient-to-r from-[#800D1B] to-[#C8102E] hover:opacity-95 disabled:opacity-60 text-white py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all"
              >
                <Send className="w-4 h-4" />
                {submitting ? "Sending..." : "Send Message"}
              </button>
            </form>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default Contact;
