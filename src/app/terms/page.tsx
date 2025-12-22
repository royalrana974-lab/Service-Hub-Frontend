'use client';

import Link from 'next/link';

export default function TermsPage() {
  return (
    <main className="w-full min-h-screen bg-gradient-to-b from-gray-50 to-white">
      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-slate-900 via-gray-900 to-black text-white py-20 md:py-28 overflow-hidden">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px] opacity-20"></div>
        <div className="absolute top-0 right-0 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl"></div>
        
        <div className="max-w-7xl mx-auto px-6 relative z-10">
          <div className="max-w-4xl">
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-black mb-6">
              Terms of <span className="bg-gradient-to-r from-amber-400 via-orange-400 to-pink-400 bg-clip-text text-transparent">Service</span>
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
            <h2 className="text-2xl font-black text-gray-900 mb-4">1. Acceptance of Terms</h2>
            <p className="text-gray-700 leading-relaxed">
              By accessing and using ServiceHub, you accept and agree to be bound by the terms and provision of this agreement. If you do not agree to these Terms of Service, please do not use our platform.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-black text-gray-900 mb-4">2. Use of Service</h2>
            <p className="text-gray-700 leading-relaxed mb-4">
              ServiceHub provides a platform that connects customers with service providers. You agree to:
            </p>
            <ul className="list-disc list-inside space-y-2 text-gray-700 ml-4">
              <li>Use the platform only for lawful purposes</li>
              <li>Provide accurate and complete information</li>
              <li>Maintain the security of your account credentials</li>
              <li>Not interfere with or disrupt the platform's operation</li>
              <li>Respect the rights of other users and service providers</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-black text-gray-900 mb-4">3. Booking and Payment</h2>
            <h3 className="text-xl font-bold text-gray-900 mb-3 mt-4">Booking Services</h3>
            <p className="text-gray-700 leading-relaxed mb-4">
              When you book a service through ServiceHub:
            </p>
            <ul className="list-disc list-inside space-y-2 text-gray-700 ml-4">
              <li>You enter into a direct contract with the service provider</li>
              <li>ServiceHub acts as an intermediary platform</li>
              <li>All service terms are between you and the provider</li>
            </ul>

            <h3 className="text-xl font-bold text-gray-900 mb-3 mt-6">Payment Terms</h3>
            <p className="text-gray-700 leading-relaxed mb-4">
              Payment terms:
            </p>
            <ul className="list-disc list-inside space-y-2 text-gray-700 ml-4">
              <li>Payments are processed securely through our payment partners</li>
              <li>All prices are displayed in EUR unless otherwise stated</li>
              <li>Refunds are subject to our Refund Policy</li>
              <li>ServiceHub may charge a platform fee as disclosed at booking</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-black text-gray-900 mb-4">4. Service Provider Responsibilities</h2>
            <p className="text-gray-700 leading-relaxed mb-4">
              Service providers on our platform agree to:
            </p>
            <ul className="list-disc list-inside space-y-2 text-gray-700 ml-4">
              <li>Provide services in a professional and timely manner</li>
              <li>Maintain appropriate licenses and insurance</li>
              <li>Honor all bookings and commitments</li>
              <li>Comply with all applicable laws and regulations</li>
              <li>Resolve customer disputes in good faith</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-black text-gray-900 mb-4">5. Cancellation and Refunds</h2>
            <p className="text-gray-700 leading-relaxed mb-4">
              Cancellation policies:
            </p>
            <ul className="list-disc list-inside space-y-2 text-gray-700 ml-4">
              <li>Customers may cancel bookings according to the provider's cancellation policy</li>
              <li>Refunds are processed according to our Refund Policy</li>
              <li>ServiceHub reserves the right to cancel bookings in cases of fraud or abuse</li>
              <li>No-shows may result in forfeiture of payment</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-black text-gray-900 mb-4">6. Limitation of Liability</h2>
            <p className="text-gray-700 leading-relaxed">
              ServiceHub acts as an intermediary platform. We are not responsible for the quality, safety, or legality of services provided by service providers. We do not guarantee the accuracy of information provided by service providers. Your use of the platform is at your own risk.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-black text-gray-900 mb-4">7. Intellectual Property</h2>
            <p className="text-gray-700 leading-relaxed">
              All content on ServiceHub, including text, graphics, logos, and software, is the property of ServiceHub or its content suppliers and is protected by copyright and other intellectual property laws.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-black text-gray-900 mb-4">8. Termination</h2>
            <p className="text-gray-700 leading-relaxed">
              We reserve the right to terminate or suspend your account and access to the platform at our sole discretion, without prior notice, for conduct that we believe violates these Terms of Service or is harmful to other users, us, or third parties.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-black text-gray-900 mb-4">9. Changes to Terms</h2>
            <p className="text-gray-700 leading-relaxed">
              We reserve the right to modify these Terms of Service at any time. We will notify users of any material changes by posting the new Terms of Service on this page and updating the "Last updated" date.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-black text-gray-900 mb-4">10. Contact Information</h2>
            <p className="text-gray-700 leading-relaxed">
              If you have any questions about these Terms of Service, please contact us at:
            </p>
            <p className="text-gray-700 leading-relaxed mt-4">
              <strong>Email:</strong> legal@servicehub.com<br />
              <strong>Address:</strong> 123 Service Street, City, State 12345
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}

