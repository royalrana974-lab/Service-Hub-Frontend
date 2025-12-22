'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/api';

interface Stats {
  totalCustomers: number;
  totalProviders: number;
  totalServices: number;
  averageRating: number;
}

export default function AboutPage() {
  const [stats, setStats] = useState<Stats>({
    totalCustomers: 0,
    totalProviders: 0,
    totalServices: 0,
    averageRating: 4.8,
  });
  const [loading, setLoading] = useState(true);

  // Fetch public statistics
  useEffect(() => {
    async function fetchStats() {
      try {
        const res = await api.get('/services/stats/public');
        setStats(res.data);
      } catch (err) {
        console.error('Error fetching stats:', err);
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
  return (
    <main className="w-full min-h-screen bg-gradient-to-b from-gray-50 to-white">
      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-slate-900 via-gray-900 to-black text-white py-20 md:py-28 overflow-hidden">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px] opacity-20"></div>
        <div className="absolute top-0 right-0 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl"></div>
        
        <div className="max-w-7xl mx-auto px-6 relative z-10">
          <div className="max-w-4xl">
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-black mb-6">
              About <span className="bg-gradient-to-r from-amber-400 via-orange-400 to-pink-400 bg-clip-text text-transparent">ServiceHub</span>
            </h1>
            <p className="text-gray-300 text-lg md:text-xl leading-relaxed">
              Connecting homeowners with trusted service professionals for all their home service needs.
            </p>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-6 py-16">
        {/* Mission Section */}
        <section className="mb-20">
          <div className="bg-white rounded-3xl border-2 border-gray-200 p-8 md:p-12 shadow-xl">
            <h2 className="text-3xl md:text-4xl font-black text-gray-900 mb-6">Our Mission</h2>
            <p className="text-gray-700 text-lg leading-relaxed mb-4">
              At ServiceHub, our mission is to revolutionize the way people access home services. We believe everyone deserves access to reliable, professional, and affordable home service providers.
            </p>
            <p className="text-gray-700 text-lg leading-relaxed">
              We've built a platform that connects homeowners with verified service professionals, ensuring quality work, transparent pricing, and exceptional customer service every step of the way.
            </p>
          </div>
        </section>

        {/* Values Section */}
        <section className="mb-20">
          <h2 className="text-3xl md:text-4xl font-black text-gray-900 mb-12 text-center">Our Core Values</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              {
                title: 'Quality First',
                description: 'We only work with verified professionals who meet our high standards of quality and reliability.',
                icon: '',
                color: 'from-amber-400 to-orange-500',
              },
              {
                title: 'Customer Trust',
                description: 'Your satisfaction is our priority. We ensure transparent communication and reliable service delivery.',
                icon: '🤝',
                color: 'from-blue-400 to-cyan-500',
              },
              {
                title: 'Innovation',
                description: 'We continuously improve our platform to make booking home services easier and more convenient.',
                icon: '💡',
                color: 'from-purple-400 to-pink-500',
              },
            ].map((value, index) => (
              <div key={index} className="bg-white rounded-3xl border-2 border-gray-200 p-8 shadow-lg hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-2">
                <div className={`w-16 h-16 bg-gradient-to-br ${value.color} rounded-2xl flex items-center justify-center text-3xl mb-6 shadow-lg`}>
                  {value.icon}
                </div>
                <h3 className="text-2xl font-black text-gray-900 mb-4">{value.title}</h3>
                <p className="text-gray-600 leading-relaxed">{value.description}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Stats Section */}
        <section className="mb-20">
          <div className="bg-gradient-to-br from-gray-900 to-black text-white rounded-3xl p-8 md:p-12 shadow-2xl">
            <h2 className="text-3xl md:text-4xl font-black mb-12 text-center">Our Impact</h2>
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
                  { number: formatNumber(stats.totalCustomers), label: 'Happy Customers' },
                  { number: formatNumber(stats.totalProviders), label: 'Service Providers' },
                  { number: formatNumber(stats.totalServices), label: 'Services Offered' },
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
            <h2 className="text-3xl md:text-4xl font-black text-gray-900 mb-4">Join the ServiceHub Community</h2>
            <p className="text-gray-600 text-lg mb-8 max-w-2xl mx-auto">
              Whether you're looking for home services or want to become a service provider, we're here to help.
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              <Link
                href="/services"
                className="px-8 py-4 bg-gradient-to-r from-gray-900 to-black text-white rounded-xl font-black hover:shadow-xl transform hover:-translate-y-1 transition-all"
              >
                Browse Services
              </Link>
              <Link
                href="/provider/register"
                className="px-8 py-4 border-2 border-gray-900 text-gray-900 rounded-xl font-black hover:bg-gray-900 hover:text-white transition-all"
              >
                Become a Provider
              </Link>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}

