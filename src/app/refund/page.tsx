'use client';

import Link from 'next/link';

export default function RefundPage() {
  return (
    <main className="w-full min-h-screen bg-gradient-to-b from-gray-50 to-white">
      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-slate-900 via-gray-900 to-black text-white py-20 md:py-28 overflow-hidden">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px] opacity-20"></div>
        <div className="absolute top-0 right-0 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl"></div>
        
        <div className="max-w-7xl mx-auto px-6 relative z-10">
          <div className="max-w-4xl">
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-black mb-6">
              Refund <span className="bg-gradient-to-r from-amber-400 via-orange-400 to-pink-400 bg-clip-text text-transparent">Policy</span>
            </h1>
            <p className="text-gray-300 text-lg md:text-xl leading-relaxed">
              Last updated: {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
            </p>
          </div>
        </div>
      </section>

      <div className="max-w-4xl mx-auto px-6 py-16">
        <div className="bg-white rounded-3xl border-2 border-gray-200 p-8 md:p-12 shadow-xl space-y-8">
          <section>
            <h2 className="text-2xl font-black text-gray-900 mb-4">1. Refund Eligibility</h2>
            <p className="text-gray-700 leading-relaxed mb-4">
              ServiceHub offers refunds under the following circumstances:
            </p>
            <ul className="list-disc list-inside space-y-2 text-gray-700 ml-4">
              <li><strong>Service Not Provided:</strong> If the service provider fails to show up or complete the service</li>
              <li><strong>Service Quality Issues:</strong> If the service provided does not meet the agreed-upon standards</li>
              <li><strong>Cancellation:</strong> If you cancel within the allowed cancellation period</li>
              <li><strong>Double Payment:</strong> If you are accidentally charged twice for the same service</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-black text-gray-900 mb-4">2. Refund Request Process</h2>
            <p className="text-gray-700 leading-relaxed mb-4">
              To request a refund:
            </p>
            <ol className="list-decimal list-inside space-y-2 text-gray-700 ml-4">
              <li>Contact our customer support team within 48 hours of service completion</li>
              <li>Provide your booking ID and a detailed explanation of the issue</li>
              <li>Submit any relevant documentation (photos, receipts, etc.)</li>
              <li>Our team will review your request within 5-7 business days</li>
            </ol>
          </section>

          <section>
            <h2 className="text-2xl font-black text-gray-900 mb-4">3. Refund Processing Time</h2>
            <p className="text-gray-700 leading-relaxed mb-4">
              Once your refund is approved:
            </p>
            <ul className="list-disc list-inside space-y-2 text-gray-700 ml-4">
              <li>Refunds to credit/debit cards: 5-10 business days</li>
              <li>Refunds to digital wallets: 3-5 business days</li>
              <li>Cash on delivery refunds: Processed via bank transfer within 7-14 business days</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-black text-gray-900 mb-4">4. Non-Refundable Items</h2>
            <p className="text-gray-700 leading-relaxed mb-4">
              The following are not eligible for refunds:
            </p>
            <ul className="list-disc list-inside space-y-2 text-gray-700 ml-4">
              <li>Services completed as agreed upon</li>
              <li>Cancellations made after the allowed cancellation period</li>
              <li>No-shows without prior cancellation</li>
              <li>Services cancelled due to customer-provided incorrect information</li>
              <li>Platform fees (non-refundable unless service is not provided)</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-black text-gray-900 mb-4">5. Partial Refunds</h2>
            <p className="text-gray-700 leading-relaxed">
              In cases where service is partially completed or quality issues are minor, we may offer partial refunds. The refund amount will be determined based on the extent of the issue and will be communicated to you before processing.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-black text-gray-900 mb-4">6. Dispute Resolution</h2>
            <p className="text-gray-700 leading-relaxed mb-4">
              If you disagree with a refund decision:
            </p>
            <ul className="list-disc list-inside space-y-2 text-gray-700 ml-4">
              <li>You may request a review by our customer support team</li>
              <li>Provide additional evidence or documentation</li>
              <li>We will conduct a thorough investigation and respond within 10 business days</li>
              <li>Final decisions are made at ServiceHub's discretion</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-black text-gray-900 mb-4">7. Contact for Refunds</h2>
            <p className="text-gray-700 leading-relaxed mb-4">
              To request a refund or inquire about refund status, please contact us:
            </p>
            <p className="text-gray-700 leading-relaxed">
              <strong>Email:</strong> refunds@servicehub.com<br />
              <strong>Phone:</strong> +1 (555) 123-4567<br />
              <strong>Hours:</strong> Monday - Friday, 9:00 AM - 6:00 PM
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}

