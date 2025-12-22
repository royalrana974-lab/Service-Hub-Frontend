"use client";

import Link from "next/link";

export default function CompletePage() {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8 text-center">
        <div className="mb-8">
          <h2 className="text-3xl font-extrabold text-gray-900">Registration Complete!</h2>
          <p className="mt-2 text-sm text-gray-600">
            Thank you for registering as a provider. Your application is now under review.
          </p>
        </div>

        <div className="bg-white rounded-lg shadow-md p-8 space-y-6">
          <div className="text-green-500 text-6xl mx-auto"></div>
          <p className="text-lg font-medium text-gray-900">
            We will notify you once your application has been approved.
          </p>
          <Link
            href="/"
            className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-black hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-black"
          >
            Go to Home
          </Link>
        </div>
      </div>
    </div>
  );
}

