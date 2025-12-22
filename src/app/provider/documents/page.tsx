"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/api";
import toast from "react-hot-toast";
import Link from "next/link";

interface ProviderRegistrationData {
  documents?: {
    idProof?: string;
    businessLicense?: string;
    taxId?: string;
    otherDocuments?: string[];
  };
  currentStep: number;
}

export default function DocumentsPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    idProof: "",
    businessLicense: "",
    taxId: "",
    otherDocuments: [] as string[],
  });
  const [fileNames, setFileNames] = useState({
    idProof: "",
    businessLicense: "",
    taxId: "",
  });

  // Fetch existing provider data on mount
  useEffect(() => {
    async function loadData() {
      try {
        const token = localStorage.getItem("token");
        if (token) {
          const providerRes = await api.get("/provider-registration/me");
          const providerData: ProviderRegistrationData = providerRes.data;

          if (providerData?.documents) {
            setFormData({
              idProof: providerData.documents.idProof || "",
              businessLicense: providerData.documents.businessLicense || "",
              taxId: providerData.documents.taxId || "",
              otherDocuments: providerData.documents.otherDocuments || [],
            });
          }
        }
      } catch (error: any) {
        console.error("Error loading data:", error);
        if (error.response?.status !== 401) {
          toast.error(error.message || "Failed to load data");
        }
      }
    }
    loadData();
  }, []);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>, field: keyof typeof formData) => {
    // In a real app, you'd upload the file to a cloud storage (e.g., S3)
    // and get a URL back. For now, we'll just simulate with a dummy URL.
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      console.log(`Simulating upload for ${file.name} to ${field}`);
      // Simulate a URL
      const dummyUrl = `https://example.com/uploads/${field}/${file.name}`;
      setFormData((prev) => ({ ...prev, [field]: dummyUrl }));
      setFileNames((prev) => ({ ...prev, [field]: file.name }));
      toast.success(`File selected: ${file.name}`);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const token = localStorage.getItem("token");
      if (!token) {
        toast.error("Authentication token not found. Please log in.");
        router.push("/provider/register");
        return;
      }

      await api.put("/provider-registration/step3", formData, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      toast.success("Documents uploaded! Your application is under review.");
      router.push("/provider/complete");
    } catch (error: any) {
      console.error("Error:", error);
      const message = error?.response?.data?.message || error?.message || "Something went wrong";
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const FileUploadField = ({ 
    id, 
    label, 
    icon, 
    field, 
    value, 
    fileName 
  }: { 
    id: string; 
    label: string; 
    icon: string; 
    field: keyof typeof formData; 
    value: string;
    fileName: string;
  }) => (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-sm font-black text-gray-900 flex items-center gap-2">
        <span className="text-lg">{icon}</span>
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type="file"
          onChange={(e) => handleFileUpload(e, field)}
          className="hidden"
          accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
        />
        <label
          htmlFor={id}
          className={`flex items-center justify-between p-5 border-2 rounded-2xl cursor-pointer transition-all duration-300 ${
            value
              ? "border-green-500 bg-green-50"
              : "border-gray-200 bg-white hover:border-blue-500 hover:bg-blue-50/30"
          }`}
        >
          <div className="flex items-center gap-3">
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
              value
                ? "bg-green-500"
                : "bg-gradient-to-br from-blue-500 to-purple-600"
            }`}>
              <span className="text-2xl text-white">
              </span>
            </div>
            <div>
              <p className={`font-bold ${value ? "text-green-700" : "text-gray-700"}`}>
                {value ? fileName || "File uploaded" : "Choose file"}
              </p>
              <p className="text-xs text-gray-500 mt-0.5">
                {value ? "Click to change" : "PDF, JPG, PNG, DOC (Max 10MB)"}
              </p>
            </div>
          </div>
          <div className={`px-4 py-2 rounded-xl font-bold text-sm ${
            value
              ? "bg-green-500 text-white"
              : "bg-gradient-to-r from-blue-600 to-purple-600 text-white"
          }`}>
            {value ? "Change" : "Browse"}
          </div>
        </label>
      </div>
    </div>
  );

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
            <div className="w-10 h-10 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-full flex items-center justify-center font-black text-sm shadow-lg">
              2
            </div>
            <div className="w-20 h-1 bg-gradient-to-r from-blue-600 to-purple-600"></div>
          </div>
          <div className="w-10 h-10 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-full flex items-center justify-center font-black text-sm shadow-lg">
            3
          </div>
        </div>

        {/* Main Card */}
        <div className="bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl border-2 border-gray-200 overflow-hidden">
          {/* Card Header */}
          <div className="bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 px-8 py-6">
            <h2 className="text-2xl font-black text-white flex items-center gap-3">
              Upload Documents
            </h2>
            <p className="text-blue-100 font-semibold mt-1">Step 3 of 3 - Upload required documents</p>
          </div>

          {/* Form Content */}
          <form onSubmit={handleSubmit} className="p-8 space-y-6">
            {/* ID Proof */}
            <FileUploadField
                id="idProof"
              label="ID Proof (e.g., Aadhar, Passport)"
              icon=""
              field="idProof"
              value={formData.idProof}
              fileName={fileNames.idProof}
            />

            {/* Business License */}
            <FileUploadField
                id="businessLicense"
              label="Business License"
              icon=""
              field="businessLicense"
              value={formData.businessLicense}
              fileName={fileNames.businessLicense}
            />

            {/* Tax ID */}
            <FileUploadField
                id="taxId"
              label="Tax ID / GSTIN"
              icon=""
              field="taxId"
              value={formData.taxId}
              fileName={fileNames.taxId}
            />

            {/* Info Box */}
            <div className="bg-blue-50 border-2 border-blue-200 rounded-2xl p-5">
              <div className="flex items-start gap-3">
                <div>
                  <p className="font-bold text-blue-900 mb-1">Document Requirements</p>
                  <ul className="text-sm text-blue-800 space-y-1 list-disc list-inside">
                    <li>All documents should be clear and readable</li>
                    <li>Accepted formats: PDF, JPG, PNG, DOC, DOCX</li>
                    <li>Maximum file size: 10MB per document</li>
                    <li>Your application will be reviewed within 1-3 business days</li>
                  </ul>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex justify-between gap-4 pt-6 border-t-2 border-gray-200 mt-8">
              <Link
                href="/provider/business-details"
                className="flex-1 px-6 py-4 border-2 border-gray-300 rounded-2xl text-gray-700 font-bold hover:bg-gray-50 hover:border-gray-400 transition-all duration-300 text-center"
              >
                Back
              </Link>
              <button
                type="submit"
                disabled={loading}
                className={`flex-1 px-6 py-4 bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 text-white rounded-2xl font-black hover:shadow-xl transform hover:-translate-y-1 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none ${
                  loading ? "opacity-50 cursor-not-allowed" : ""
                }`}
              >
                {loading ? "Uploading..." : "Complete Registration →"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
