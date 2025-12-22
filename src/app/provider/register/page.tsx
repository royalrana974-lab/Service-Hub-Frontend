"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/api";
import toast from "react-hot-toast";
import Link from "next/link";

export default function ProviderRegisterPage() {
  const router = useRouter();
  const [isLogin, setIsLogin] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    firstName: "",
    lastName: "",
    phoneNumber: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      let response;
      if (isLogin) {
        response = await api.post("/provider-registration/login", {
          email: formData.email,
          password: formData.password,
        });
      } else {
        // Prepare payload - only include non-empty optional fields
        const payload: any = {
          email: formData.email.trim(),
          password: formData.password,
          firstName: formData.firstName.trim(),
        };
        
        // Only include optional fields if they have values
        if (formData.lastName && formData.lastName.trim()) {
          payload.lastName = formData.lastName.trim();
        }
        if (formData.phoneNumber && formData.phoneNumber.trim()) {
          payload.phoneNumber = formData.phoneNumber.trim();
        }
        
        console.log("Sending registration request to:", "/provider-registration/step1");
        console.log("Payload:", payload);
        response = await api.post("/provider-registration/step1", payload);
      }

      // Store user data and token
      if (response.data.user) {
        localStorage.setItem("user", JSON.stringify(response.data.user));
      }
      if (response.data.token) {
        localStorage.setItem("token", response.data.token);
      } else if (response.data.access_token) {
        localStorage.setItem("token", response.data.access_token);
      }

      toast.success(isLogin ? "Login successful!" : "Registration successful!");

      // Redirect based on mode
      if (isLogin) {
        router.push("/provider/dashboard");
      } else {
        router.push("/provider/business-details");
      }
    } catch (error: any) {
      console.error("Registration Error:", error);
      console.error("Error Response:", error?.response);
      console.error("Error Status:", error?.response?.status);
      console.error("Error URL:", error?.config?.url);
      
      if (error?.response?.status === 404) {
        toast.error("API endpoint not found. Please check if the backend server is running.");
      } else {
        const message = error?.response?.data?.message || error?.message || "Something went wrong";
        toast.error(message);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-blue-50 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Background decorations */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-gradient-to-br from-blue-400/20 to-purple-400/20 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-gradient-to-br from-yellow-400/20 to-orange-400/20 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }}></div>
      </div>
      
      <div className="max-w-lg w-full space-y-8 relative z-10">
        <div className="mb-8 text-center">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-blue-500 to-purple-600 rounded-3xl mb-6 shadow-2xl">
            <span className="text-4xl"></span>
          </div>
          <h2 className="text-4xl md:text-5xl font-black text-gray-900 mb-3">
            Become a <span className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">Provider</span>
          </h2>
          <p className="text-lg font-semibold text-gray-600">
            Join our network and grow your business
          </p>
        </div>

        <div className="relative bg-white/95 backdrop-blur-xl border-2 border-gray-200 rounded-3xl shadow-2xl overflow-hidden">
          {/* Decorative gradient background */}
          <div className="absolute inset-0 bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 opacity-50"></div>
          <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-blue-400/20 to-purple-400/20 rounded-full blur-3xl -mr-32 -mt-32"></div>
          
          <div className="relative z-10 p-8 md:p-10">
            {/* Toggle Login/Register */}
            <div className="flex bg-gray-100 rounded-2xl p-1.5 mb-8 border-2 border-gray-200">
              <button
                type="button"
                onClick={() => setIsLogin(false)}
                className={`flex-1 py-3 px-4 rounded-xl font-black text-sm transition-all duration-300 ${
                  !isLogin
                    ? 'bg-gradient-to-r from-gray-900 to-black text-white shadow-lg transform scale-105'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-white'
                }`}
              >
                Register
              </button>
              <button
                type="button"
                onClick={() => setIsLogin(true)}
                className={`flex-1 py-3 px-4 rounded-xl font-black text-sm transition-all duration-300 ${
                  isLogin
                    ? 'bg-gradient-to-r from-gray-900 to-black text-white shadow-lg transform scale-105'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-white'
                }`}
              >
                Login
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              {!isLogin && (
                <>
                  <div>
                    <label htmlFor="firstName" className="block text-sm font-black text-gray-900 mb-3 flex items-center gap-2">
                      First Name *
                    </label>
                    <input
                      id="firstName"
                      name="firstName"
                      type="text"
                      autoComplete="given-name"
                      required
                      value={formData.firstName}
                      onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                      className="w-full px-5 py-4 border-2 border-gray-200 rounded-2xl text-gray-900 font-semibold focus:border-blue-500 focus:ring-4 focus:ring-blue-500/20 transition-all duration-300 outline-none shadow-sm hover:shadow-md bg-white/80 backdrop-blur-sm"
                      placeholder="John"
                    />
                  </div>
                  <div>
                    <label htmlFor="lastName" className="block text-sm font-black text-gray-900 mb-3 flex items-center gap-2">
                      Last Name
                    </label>
                    <input
                      id="lastName"
                      name="lastName"
                      type="text"
                      autoComplete="family-name"
                      value={formData.lastName}
                      onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                      className="w-full px-5 py-4 border-2 border-gray-200 rounded-2xl text-gray-900 font-semibold focus:border-blue-500 focus:ring-4 focus:ring-blue-500/20 transition-all duration-300 outline-none shadow-sm hover:shadow-md bg-white/80 backdrop-blur-sm"
                      placeholder="Doe"
                    />
                  </div>
                  <div>
                    <label htmlFor="phoneNumber" className="block text-sm font-black text-gray-900 mb-3 flex items-center gap-2">
                      Phone Number
                    </label>
                    <input
                      id="phoneNumber"
                      name="phoneNumber"
                      type="tel"
                      autoComplete="tel"
                      value={formData.phoneNumber}
                      onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
                      className="w-full px-5 py-4 border-2 border-gray-200 rounded-2xl text-gray-900 font-semibold focus:border-blue-500 focus:ring-4 focus:ring-blue-500/20 transition-all duration-300 outline-none shadow-sm hover:shadow-md bg-white/80 backdrop-blur-sm"
                      placeholder="+919876543210"
                    />
                  </div>
                </>
              )}

              <div>
                <label htmlFor="email" className="block text-sm font-black text-gray-900 mb-3 flex items-center gap-2">
                  Email *
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full px-5 py-4 border-2 border-gray-200 rounded-2xl text-gray-900 font-semibold focus:border-blue-500 focus:ring-4 focus:ring-blue-500/20 transition-all duration-300 outline-none shadow-sm hover:shadow-md bg-white/80 backdrop-blur-sm"
                  placeholder="you@example.com"
                />
              </div>
              <div>
                <label htmlFor="password" className="block text-sm font-black text-gray-900 mb-3 flex items-center gap-2">
                  Password *
                </label>
                <input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete={isLogin ? "current-password" : "new-password"}
                  required
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="w-full px-5 py-4 border-2 border-gray-200 rounded-2xl text-gray-900 font-semibold focus:border-blue-500 focus:ring-4 focus:ring-blue-500/20 transition-all duration-300 outline-none shadow-sm hover:shadow-md bg-white/80 backdrop-blur-sm"
                  placeholder="********"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className={`w-full flex justify-center items-center gap-2 py-4 px-6 border border-transparent rounded-2xl shadow-xl text-base font-black text-white transition-all duration-300 ${
                  loading 
                    ? "bg-gray-400 cursor-not-allowed" 
                    : "bg-gradient-to-r from-gray-900 via-gray-800 to-black hover:shadow-2xl transform hover:-translate-y-1 hover:scale-[1.02] active:scale-95 relative overflow-hidden group"
                } focus:outline-none focus:ring-4 focus:ring-offset-2 focus:ring-gray-900`}
              >
                {loading ? (
                  <>
                    <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
                    {isLogin ? "Logging in..." : "Registering..."}
                  </>
                ) : (
                  <>
                    <span className="relative z-10">{isLogin ? "LOGIN" : "REGISTER"}</span>
                    <span className="relative z-10 group-hover:translate-x-1 transition-transform">→</span>
                    <span className="absolute inset-0 bg-gradient-to-r from-blue-600 to-purple-600 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></span>
                  </>
                )}
              </button>
            </form>

            <div className="mt-6 text-center">
              <p className="text-sm font-semibold text-gray-600">
                {isLogin ? "Don't have an account?" : "Already have an account?"}{" "}
                <button
                  type="button"
                  onClick={() => setIsLogin(!isLogin)}
                  className="font-black text-gray-900 hover:text-blue-600 transition-colors"
                >
                  {isLogin ? "Register" : "Login"}
                </button>
              </p>
            </div>
          </div>
        </div>

        <div className="text-center">
          <Link 
            href="/" 
            className="inline-flex items-center gap-2 text-sm font-black text-gray-600 hover:text-gray-900 transition-colors"
          >
            <span>←</span>
            Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}

