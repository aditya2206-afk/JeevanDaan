import React from "react";
import { Link } from "react-router-dom";
import { Heart, Users, Shield, Target, Droplet, Clock, Building2, ArrowRight } from "lucide-react";
import Footer from "../Footer";
import Header from "../Header";

const AboutUs = () => {
  const values = [
    {
      icon: Heart,
      title: "Compassion",
      description: "Voluntary blood donation is a selfless act that directly strengthens communities and saves lives.",
    },
    {
      icon: Shield,
      title: "Verification & Safety",
      description: "Only administrator-verified hospitals and blood banks can manage inventory or place blood requests.",
    },
    {
      icon: Users,
      title: "Connected Ecosystem",
      description: "Brings voluntary donors, blood banks, hospitals, and administrators onto one coordinated platform.",
    },
    {
      icon: Target,
      title: "Transparency",
      description: "Real-time availability, expiry tracking, and clear status transitions prevent stockouts and duplication.",
    },
  ];

  const roles = [
    { icon: Heart, title: "Donors", desc: "Register, track donation history, monitor 90-day cooldown eligibility, and join upcoming donation camps." },
    { icon: Droplet, title: "Blood Banks / Labs", desc: "Manage expiry-tracked blood inventory, record donations, host camps, and fulfill hospital requests." },
    { icon: Building2, title: "Hospitals", desc: "Browse verified blood banks, submit urgent blood requests, track fulfillment, and maintain stock." },
    { icon: Shield, title: "Administrators", desc: "Verify facility registrations, monitor live stock levels, audit donations, and oversee platform camps." },
  ];

  return (
    <div className="min-h-screen bg-[#F8F8FA] flex flex-col pt-16">
      <Header />

      <section className="relative py-20 bg-gradient-to-br from-[#800D1B] to-[#C8102E] text-white px-4">
        <div className="max-w-4xl mx-auto text-center">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-xs font-semibold mb-4">
            JeevanDaan • जीवनदान
          </span>
          <h1 className="text-4xl sm:text-5xl font-extrabold mb-4 tracking-tight">
            Every Drop Can Save a Life.
          </h1>
          <p className="text-base sm:text-xl text-red-100 max-w-3xl mx-auto leading-relaxed">
            JeevanDaan is a centralized blood bank management platform designed to connect voluntary donors, licensed blood banks, and hospitals with real-time clarity and accountability.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center mt-8">
            <Link
              to="/register/donor"
              className="inline-flex items-center justify-center gap-2 bg-white text-[#800D1B] px-7 py-3 rounded-xl font-bold hover:bg-red-50 transition-colors"
            >
              Join as a Donor <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/availability"
              className="inline-flex items-center justify-center gap-2 border border-white/40 text-white px-7 py-3 rounded-xl font-semibold hover:bg-white/10 transition-colors"
            >
              View Blood Availability
            </Link>
          </div>
        </div>
      </section>

      {/* Mission & Objectives */}
      <section className="py-16 bg-white border-b border-gray-200 px-4">
        <div className="max-w-7xl mx-auto grid md:grid-cols-2 gap-12 items-center">
          <div>
            <h2 className="text-3xl font-extrabold text-gray-900 mb-4">Our Mission</h2>
            <p className="text-base text-gray-600 leading-relaxed mb-6">
              Manual records and disconnected communication slow down emergency blood access. JeevanDaan replaces fragmented spreadsheets with a unified, role-based system where stock levels, donor eligibility, donation camps, and hospital requests stay synchronized in real time.
            </p>
            <div className="space-y-3 text-sm text-gray-700">
              <div className="flex items-center gap-3">
                <Clock className="w-5 h-5 text-[#C8102E] shrink-0" />
                <span>Real-time visibility across all eight blood groups (A+, A-, B+, B-, AB+, AB-, O+, O-)</span>
              </div>
              <div className="flex items-center gap-3">
                <Shield className="w-5 h-5 text-[#C8102E] shrink-0" />
                <span>Strict admin verification before hospitals or labs access protected workflows</span>
              </div>
              <div className="flex items-center gap-3">
                <Droplet className="w-5 h-5 text-[#C8102E] shrink-0" />
                <span>Expiry-aware inventory with First-Expired-First-Out deduction</span>
              </div>
            </div>
          </div>

          <div className="bg-[#FFF1F2] border border-red-100 rounded-3xl p-8">
            <h3 className="text-2xl font-bold text-gray-900 mb-4">Why Blood Donation Matters</h3>
            <p className="text-sm text-gray-700 leading-relaxed mb-4">
              Blood cannot be manufactured artificially; voluntary donors remain the only reliable source for trauma care, surgeries, cancer therapy, maternal emergencies, and chronic blood disorders.
            </p>
            <p className="text-sm text-gray-700 leading-relaxed">
              By making donation camps easy to discover and eligibility tracking transparent, JeevanDaan helps communities maintain steady, safe reserves.
            </p>
          </div>
        </div>
      </section>

      {/* How the System Connects Everyone */}
      <section className="py-16 px-4 max-w-7xl mx-auto w-full">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-extrabold text-gray-900">How JeevanDaan Connects the Network</h2>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {roles.map((r) => {
            const Icon = r.icon;
            return (
              <div key={r.title} className="bg-white rounded-2xl p-6 border border-gray-200 shadow-xs">
                <div className="w-12 h-12 rounded-xl bg-red-50 text-[#C8102E] flex items-center justify-center mb-4">
                  <Icon className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-gray-900 mb-2">{r.title}</h3>
                <p className="text-sm text-gray-600 leading-relaxed">{r.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Core Values */}
      <section className="py-16 bg-white border-t border-gray-200 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-extrabold text-gray-900">Core Principles</h2>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {values.map((v) => {
              const Icon = v.icon;
              return (
                <div key={v.title} className="p-6 rounded-2xl bg-[#F8F8FA] border border-gray-200 text-center">
                  <div className="w-14 h-14 rounded-2xl bg-red-100 text-[#C8102E] flex items-center justify-center mx-auto mb-4">
                    <Icon className="w-7 h-7" />
                  </div>
                  <h3 className="text-base font-bold text-gray-900 mb-2">{v.title}</h3>
                  <p className="text-sm text-gray-600">{v.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-16 bg-gradient-to-r from-[#800D1B] to-[#C8102E] text-white px-4">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-3xl font-extrabold mb-3">Ready to Get Started?</h2>
          <p className="text-red-100 mb-7">
            Register as a voluntary donor or submit your facility for verification today.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link to="/register/donor" className="bg-white text-[#800D1B] px-7 py-3 rounded-xl font-bold hover:bg-red-50">
              Become a Donor
            </Link>
            <Link to="/register/facility" className="border border-white/40 text-white px-7 py-3 rounded-xl font-semibold hover:bg-white/10">
              Register Facility
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default AboutUs;
