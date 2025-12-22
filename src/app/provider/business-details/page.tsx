"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/api";
import toast from "react-hot-toast";
import Link from "next/link";

interface Category {
  _id: string;
  name: string;
  refId: string;
  icon?: string;
}

interface ProviderRegistrationData {
  businessName?: string;
  address?: string;
  yearsOfExperience?: string;
  selectedServices?: string[] | { _id: string }[];
  currentStep: number;
}

export default function BusinessDetailsPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [formData, setFormData] = useState({
    businessName: "",
    address: "",
    yearsOfExperience: "",
    selectedServices: [] as string[],
  });

  // Fetch categories and existing provider data on mount
  useEffect(() => {
    async function loadData() {
      try {
        // Fetch categories
        console.log("[Business Details] Fetching categories...");
        const categoriesRes = await api.get("/categories");
        console.log("[Business Details] Categories loaded:", categoriesRes.data?.length || 0);
        setCategories(categoriesRes.data || []);

        // Fetch existing provider data (only if token exists)
        const token = localStorage.getItem("token");
        if (token) {
          try {
            console.log("[Business Details] Fetching provider registration data...");
            const providerRes = await api.get("/provider-registration/me");
            const providerData: ProviderRegistrationData = providerRes.data;

            if (providerData) {
              console.log("[Business Details] Provider data found, populating form");
              setFormData({
                businessName: providerData.businessName || "",
                address: providerData.address || "",
                yearsOfExperience: providerData.yearsOfExperience || "",
                selectedServices:
                  providerData.selectedServices?.map((s: any) =>
                    typeof s === "object" ? s._id : s
                  ) || [],
              });
            }
          } catch (providerError: any) {
            // If 404, provider registration doesn't exist yet (first time), which is fine
            // If 401, interceptor will handle redirect
            if (providerError.response?.status === 404) {
              console.log("[Business Details] No existing provider data found - starting fresh registration (this is normal)");
              // This is normal for first-time registration, don't show error
            } else if (providerError.response?.status === 401) {
              console.log("[Business Details] Unauthorized - interceptor will handle redirect");
              // Interceptor will handle this
            } else {
              console.error("[Business Details] Error loading provider data:", providerError);
              console.error("[Business Details] Error status:", providerError.response?.status);
              console.error("[Business Details] Error URL:", providerError.config?.url);
            }
          }
        } else {
          console.log("[Business Details] No token found, skipping provider data fetch");
        }
      } catch (error: any) {
        console.error("[Business Details] Error loading categories:", error);
        console.error("[Business Details] Error status:", error.response?.status);
        console.error("[Business Details] Error URL:", error.config?.url);
        // If 401, interceptor will handle redirect. For others, show toast.
        if (error.response?.status === 404) {
          toast.error("Categories endpoint not found. Please check if the backend server is running.");
        } else if (error.response?.status !== 401) {
          toast.error(error.message || "Failed to load categories");
        }
      }
    }
    loadData();
  }, []);

  const handleServiceToggle = (categoryId: string) => {
    setFormData((prev) => ({
      ...prev,
      selectedServices: prev.selectedServices.includes(categoryId)
        ? prev.selectedServices.filter((id) => id !== categoryId)
        : [...prev.selectedServices, categoryId],
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (formData.selectedServices.length === 0) {
      toast.error("Please select at least one service");
      return;
    }

    setLoading(true);

    try {
      console.log("Frontend sending data:", formData);
      await api.put("/provider-registration/step2", formData);

      toast.success("Business details saved!");
      router.push("/provider/documents");
    } catch (error: any) {
      console.error("Error:", error);
      const message = error?.response?.data?.message || error?.message || "Something went wrong";
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50/30 to-purple-50/30 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto">
        {/* Header Section */}
        <div className="text-center mb-10">
          <h1 className="text-4xl md:text-5xl font-black text-gray-900 mb-3">
            Become a <span className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">Provider</span>
          </h1>
          <p className="text-lg font-semibold text-gray-600">
            Join our network and grow your business
          </p>
        </div>

        {/* Progress Indicator */}
        <div className="flex items-center justify-center space-x-2 mb-10">
          <div className="flex items-center">
            <div className="w-10 h-10 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-full flex items-center justify-center font-black text-sm shadow-lg">
              1
            </div>
            <div className="w-20 h-1 bg-gradient-to-r from-blue-600 to-purple-600"></div>
          </div>
          <div className="flex items-center">
            <div className="w-10 h-10 border-2 border-gray-300 text-gray-400 rounded-full flex items-center justify-center font-bold text-sm bg-white">
              2
            </div>
            <div className="w-20 h-1 bg-gray-300"></div>
          </div>
          <div className="w-10 h-10 border-2 border-gray-300 text-gray-400 rounded-full flex items-center justify-center font-bold text-sm bg-white">
            3
          </div>
        </div>

        {/* Main Card */}
        <div className="bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl border-2 border-gray-200 overflow-hidden">
          {/* Card Header */}
          <div className="bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 px-8 py-6">
            <h2 className="text-2xl font-black text-white flex items-center gap-3">
              <span className="text-3xl"></span>
              Business Details
            </h2>
            <p className="text-blue-100 font-semibold mt-1">Step 2 of 3 - Tell us about your business</p>
          </div>

          {/* Form Content */}
          <form onSubmit={handleSubmit} className="p-8 space-y-6">
            {/* Business Name */}
            <div className="space-y-2">
              <label htmlFor="businessName" className="block text-sm font-black text-gray-900 flex items-center gap-2">
                <span className="text-lg"></span>
                Business Name <span className="text-red-500">*</span>
              </label>
              <input
                id="businessName"
                type="text"
                required
                value={formData.businessName}
                onChange={(e) => setFormData({ ...formData, businessName: e.target.value })}
                className="w-full px-5 py-4 border-2 border-gray-200 rounded-2xl focus:outline-none focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500 transition-all duration-300 bg-white font-semibold text-gray-900 placeholder-gray-400"
                placeholder="Enter your business name"
              />
            </div>

            {/* Address */}
            <div className="space-y-2">
              <label htmlFor="address" className="block text-sm font-black text-gray-900 flex items-center gap-2">
                <span className="text-lg"></span>
                Business Address <span className="text-red-500">*</span>
              </label>
              <textarea
                id="address"
                required
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                rows={3}
                className="w-full px-5 py-4 border-2 border-gray-200 rounded-2xl focus:outline-none focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500 transition-all duration-300 bg-white font-semibold text-gray-900 placeholder-gray-400 resize-none"
                placeholder="Enter full address with pincode"
              />
            </div>

            {/* Years of Experience */}
            <div className="space-y-2">
              <label htmlFor="yearsOfExperience" className="block text-sm font-black text-gray-900 flex items-center gap-2">
                Years of Experience <span className="text-red-500">*</span>
              </label>
              <input
                id="yearsOfExperience"
                type="text"
                required
                value={formData.yearsOfExperience}
                onChange={(e) => setFormData({ ...formData, yearsOfExperience: e.target.value })}
                className="w-full px-5 py-4 border-2 border-gray-200 rounded-2xl focus:outline-none focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500 transition-all duration-300 bg-white font-semibold text-gray-900 placeholder-gray-400"
                placeholder="e.g., 5 years"
              />
            </div>

            {/* Service Selection */}
            <div className="space-y-3">
              <label className="block text-sm font-black text-gray-900 flex items-center gap-2">
                <span className="text-lg"></span>
                Select Services <span className="text-red-500">*</span>
              </label>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {categories.map((category) => {
                  const isSelected = formData.selectedServices.includes(category._id);
                  return (
                    <button
                      key={category._id}
                      type="button"
                      onClick={() => handleServiceToggle(category._id)}
                      className={`relative p-4 rounded-2xl border-2 transition-all duration-300 transform hover:scale-105 ${
                        isSelected
                          ? "border-blue-500 bg-gradient-to-br from-blue-50 to-purple-50 shadow-lg"
                          : "border-gray-200 bg-white hover:border-gray-300 hover:shadow-md"
                      }`}
                    >
                      {isSelected && (
                        <div className="absolute top-2 right-2 w-6 h-6 bg-gradient-to-r from-blue-600 to-purple-600 rounded-full flex items-center justify-center">
                          <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                          </svg>
                        </div>
                      )}
                      <div className="text-center">
                        {category.icon && (
                          <div className="text-3xl mb-2">{category.icon}</div>
                        )}
                        <span className={`text-sm font-bold ${isSelected ? "text-gray-900" : "text-gray-700"}`}>
                          {category.name}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
              {formData.selectedServices.length === 0 && (
                <p className="text-sm text-red-500 font-semibold mt-2">Please select at least one service</p>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex justify-between gap-4 pt-6 border-t-2 border-gray-200 mt-8">
              <Link
                href="/provider/register"
                className="flex-1 px-6 py-4 border-2 border-gray-300 rounded-2xl text-gray-700 font-bold hover:bg-gray-50 hover:border-gray-400 transition-all duration-300 text-center"
              >
                Back
              </Link>
              <button
                type="submit"
                disabled={loading || formData.selectedServices.length === 0}
                className={`flex-1 px-6 py-4 bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 text-white rounded-2xl font-black hover:shadow-xl transform hover:-translate-y-1 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none ${
                  loading ? "opacity-50 cursor-not-allowed" : ""
                }`}
              >
                {loading ? "Saving..." : "Next Step →"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
