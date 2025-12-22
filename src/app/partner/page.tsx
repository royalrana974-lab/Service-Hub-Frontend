'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/api';

interface PartnerStats {
  activePartners: number;
  totalEarnings: number;
  jobsCompleted: number;
  averageRating: number;
}

export default function PartnerPage() {
  const [stats, setStats] = useState<PartnerStats>({
    activePartners: 0,
    totalEarnings: 0,
    jobsCompleted: 0,
    averageRating: 4.8,
  });
  const [loading, setLoading] = useState(true);

  // Fetch partner statistics
  useEffect(() => {
    async function fetchStats() {
      try {
        const res = await api.get('/services/stats/partner');
        setStats(res.data);
      } catch (err) {
        console.error('Error fetching partner stats:', err);
        // Keep default values if fetch fails
      } finally {
        setLoading(false);
      }
    }
    fetchStats();
  }, []);

  // Format numbers for display
  const formatNumber = (num: number): string => {
    if (!num || num === 0) return '0';
    if (num >= 1000) {
      const thousands = (num / 1000).toFixed(1);
      // Remove .0 if it's a whole number
      return `${thousands.replace(/\.0$/, '')}K+`;
    }
    return `${num}+`;
  };

  // Format earnings (amount is stored in base currency unit, e.g., 1499 = €1499.00)
  const formatEarnings = (amount: number): string => {
    if (!amount || amount === 0) return '€0';
    // Amount is already in euros/base currency
    if (amount >= 1000000) {
      const millions = (amount / 1000000).toFixed(1);
      return `€${millions.replace(/\.0$/, '')}M+`;
    } else if (amount >= 1000) {
      const thousands = (amount / 1000).toFixed(1);
      return `€${thousands.replace(/\.0$/, '')}K+`;
    }
    return `€${Math.round(amount)}+`;
  };
  const benefits = [
    {
      title: 'Increased Visibility',
      description: 'Get discovered by thousands of customers looking for your services.',
      icon: '👁️',
      color: 'from-blue-400 to-cyan-500',
    },
    {
      title: 'Easy Booking Management',
      description: 'Manage all your bookings, schedule, and customer communications in one place.',
      icon: '📅',
      color: 'from-purple-400 to-pink-500',
    },
    {
      title: 'Secure Payments',
      description: 'Get paid securely and on time through our integrated payment system.',
      icon: '💳',
      color: 'from-green-400 to-emerald-500',
    },
    {
      title: 'Marketing Support',
      description: 'We help promote your services to reach more customers in your area.',
      icon: '📢',
      color: 'from-orange-400 to-red-500',
    },
  ];

  return (
    <main className="w-full min-h-screen bg-gradient-to-b from-gray-50 to-white">
      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-slate-900 via-gray-900 to-black text-white py-20 md:py-28 overflow-hidden">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px] opacity-20"></div>
        <div className="absolute top-0 right-0 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl"></div>
        
        <div className="max-w-7xl mx-auto px-6 relative z-10">
          <div className="max-w-4xl">
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-black mb-6">
              Partner <span className="bg-gradient-to-r from-amber-400 via-orange-400 to-pink-400 bg-clip-text text-transparent">With Us</span>
            </h1>
            <p className="text-gray-300 text-lg md:text-xl leading-relaxed mb-8">
              Grow your service business with ServiceHub. Join thousands of successful service providers already on our platform.
            </p>
            <Link
              href="/provider/register"
              className="inline-block px-8 py-4 bg-gradient-to-r from-amber-400 via-orange-400 to-pink-400 text-black rounded-xl font-black hover:shadow-xl transform hover:-translate-y-1 transition-all"
            >
              Register as Provider
            </Link>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-6 py-16">
        {/* Benefits Section */}
        <section className="mb-20">
          <h2 className="text-3xl md:text-4xl font-black text-gray-900 mb-12 text-center">Why Partner With Us?</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {benefits.map((benefit, index) => (
              <div key={index} className="bg-white rounded-3xl border-2 border-gray-200 p-8 shadow-lg hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-2">
                <div className={`w-16 h-16 bg-gradient-to-br ${benefit.color} rounded-2xl flex items-center justify-center text-3xl mb-6 shadow-lg`}>
                  {benefit.icon}
                </div>
                <h3 className="text-2xl font-black text-gray-900 mb-4">{benefit.title}</h3>
                <p className="text-gray-600 leading-relaxed">{benefit.description}</p>
              </div>
            ))}
          </div>
        </section>

        {/* How It Works */}
        <section className="mb-20">
          <h2 className="text-3xl md:text-4xl font-black text-gray-900 mb-12 text-center">How It Works</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              {
                step: '01',
                title: 'Register Your Business',
                description: 'Sign up and complete your business profile with services, pricing, and availability.',
                color: 'from-blue-500 to-cyan-500',
              },
              {
                step: '02',
                title: 'Get Verified',
                description: 'Our team reviews your application and verifies your credentials and experience.',
                color: 'from-purple-500 to-pink-500',
              },
              {
                step: '03',
                title: 'Start Receiving Bookings',
                description: 'Once approved, customers can book your services and you start earning.',
                color: 'from-green-500 to-emerald-500',
              },
            ].map((item, index) => (
              <div key={index} className="relative">
                <div className="bg-white rounded-3xl border-2 border-gray-200 p-8 shadow-lg hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-2">
                  <div className="absolute -top-5 left-1/2 transform -translate-x-1/2 bg-gradient-to-r from-amber-400 via-orange-400 to-pink-400 text-white text-sm font-black px-5 py-2 rounded-full shadow-xl">
                    {item.step}
                  </div>
                  <div className={`w-20 h-20 mx-auto bg-gradient-to-br ${item.color} rounded-3xl flex items-center justify-center text-4xl mb-6 shadow-xl mt-4`}>
                    {index === 0 ? '' : index === 1 ? '' : ''}
                  </div>
                  <h3 className="text-2xl font-black text-gray-900 mb-4 text-center">{item.title}</h3>
                  <p className="text-gray-600 leading-relaxed text-center">{item.description}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Stats Section */}
        <section className="mb-20">
          <div className="bg-gradient-to-br from-gray-900 to-black text-white rounded-3xl p-8 md:p-12 shadow-2xl">
            <h2 className="text-3xl md:text-4xl font-black mb-12 text-center">Partner Success</h2>
            {loading ? (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
                {[1, 2, 3, 4].map((index) => (
                  <div key={index} className="text-center">
                    <div className="text-4xl md:text-5xl font-black mb-2">
                      <div className="inline-block animate-pulse bg-gray-700 rounded h-12 w-20"></div>
                    </div>
                    <div className="text-gray-300 font-semibold">
                      <div className="inline-block animate-pulse bg-gray-700 rounded h-4 w-24 mx-auto"></div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
                {[
                  { number: formatNumber(stats.activePartners), label: 'Active Partners' },
                  { number: formatEarnings(stats.totalEarnings), label: 'Total Earnings' },
                  { number: formatNumber(stats.jobsCompleted), label: 'Jobs Completed' },
                  { number: `${stats.averageRating.toFixed(1)}★`, label: 'Average Rating' },
                ].map((stat, index) => (
                  <div key={index} className="text-center">
                    <div className="text-4xl md:text-5xl font-black bg-gradient-to-r from-amber-400 via-orange-400 to-pink-400 bg-clip-text text-transparent mb-2">
                      {stat.number}
                    </div>
                    <div className="text-gray-300 font-semibold">{stat.label}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* CTA Section */}
        <section className="text-center">
          <div className="bg-white rounded-3xl border-2 border-gray-200 p-8 md:p-12 shadow-xl">
            <h2 className="text-3xl md:text-4xl font-black text-gray-900 mb-4">Ready to Get Started?</h2>
            <p className="text-gray-600 text-lg mb-8 max-w-2xl mx-auto">
              Join our platform today and start growing your service business with ServiceHub.
            </p>
            <Link
              href="/provider/register"
              className="inline-block px-8 py-4 bg-gradient-to-r from-gray-900 to-black text-white rounded-xl font-black hover:shadow-xl transform hover:-translate-y-1 transition-all"
            >
              Register Now
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}

