'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api } from '@/api';

interface Service {
  _id: string;
  name: string;
  categoryId: string | { _id: string; name: string };
  description?: string;
  icon?: string;
  price?: number;
  rating?: number;
  duration?: string;
  reviewsCount?: number;
  jobsDone?: number; // Number of completed bookings for this service
}

interface Stats {
  totalCustomers: number;
  totalProviders: number;
  totalServices: number;
  averageRating: number;
}

export default function Home() {
  const router = useRouter();
  const [categories, setCategories] = useState<any[]>([]);
  const [popularServices, setPopularServices] = useState<Service[]>([]);
  const [showAllCategories, setShowAllCategories] = useState(false);
  const [reviewCounts, setReviewCounts] = useState<{ [key: number]: number }>({});
  const [stats, setStats] = useState<Stats>({
    totalCustomers: 0,
    totalProviders: 0,
    totalServices: 0,
    averageRating: 4.8,
  });

  useEffect(() => {
    async function fetchCategories() {
      try {
        const res = await api.get('/categories');
        setCategories(res.data || []);
      } catch (err) {
        console.error('Error fetching categories:', err);
      }
    }
    fetchCategories();
  }, []);

  // Fetch popular services (top 4 by jobs done - completed bookings)
  useEffect(() => {
    async function fetchPopularServices() {
      try {
        // Fetch services and bookings
        const [servicesRes, bookingsRes] = await Promise.all([
          api.get('/services'),
          api.get('/bookings').catch(() => ({ data: [] })), // Try to fetch bookings, fallback to empty if not authorized
        ]);
        
        const services = servicesRes.data || [];
        const bookings = bookingsRes.data || [];
        
        // Count completed bookings (jobs done) for each service
        const serviceJobsCount: { [key: string]: number } = {};
        bookings.forEach((booking: any) => {
          if (booking.status === 'COMPLETED' && booking.serviceId) {
            const serviceId = typeof booking.serviceId === 'object' 
              ? booking.serviceId._id || booking.serviceId 
              : booking.serviceId;
            const serviceIdStr = serviceId?.toString() || serviceId;
            if (serviceIdStr) {
              serviceJobsCount[serviceIdStr] = (serviceJobsCount[serviceIdStr] || 0) + 1;
            }
          }
        });
        
        // Add jobs done count to each service and sort by jobs done (descending)
        const servicesWithJobs = services.map((service: Service) => ({
          ...service,
          jobsDone: serviceJobsCount[service._id] || 0,
        }));
        
        // Sort by jobs done (descending), then by reviewsCount, then by rating
        const sorted = servicesWithJobs
          .sort((a: any, b: any) => {
            // First sort by jobs done
            if (b.jobsDone !== a.jobsDone) {
              return b.jobsDone - a.jobsDone;
            }
            // Then by reviews count
            const aReviews = a.reviewsCount || 0;
            const bReviews = b.reviewsCount || 0;
            if (bReviews !== aReviews) {
              return bReviews - aReviews;
            }
            // Finally by rating
            return (b.rating || 0) - (a.rating || 0);
          })
          .slice(0, 4);
        
        setPopularServices(sorted);
      } catch (err) {
        console.error('Error fetching popular services:', err);
        // Fallback: fetch services only and sort by reviewsCount
        try {
          const res = await api.get('/services');
          const services = res.data || [];
          const sorted = services
            .sort((a: Service, b: Service) => {
              const aReviews = a.reviewsCount || 0;
              const bReviews = b.reviewsCount || 0;
              if (bReviews !== aReviews) {
                return bReviews - aReviews;
              }
              return (b.rating || 0) - (a.rating || 0);
            })
            .slice(0, 4);
          setPopularServices(sorted);
        } catch (fallbackErr) {
          console.error('Error in fallback:', fallbackErr);
          setPopularServices([]);
        }
      }
    }
    fetchPopularServices();
  }, []);

  // Fetch public statistics
  useEffect(() => {
    async function fetchStats() {
      try {
        const res = await api.get('/services/stats/public');
        setStats(res.data);
      } catch (err) {
        console.error('Error fetching stats:', err);
        // Keep default values if fetch fails
      }
    }
    fetchStats();
  }, []);

  // Generate review counts on client side only to avoid hydration errors
  useEffect(() => {
    const counts: { [key: number]: number } = {};
    for (let i = 0; i < 4; i++) {
      counts[i] = Math.floor(Math.random() * 200) + 50;
    }
    setReviewCounts(counts);
  }, []);

  const displayedCategories = showAllCategories ? categories : categories.slice(0, 8);

  // Handle "Become a Provider" button click
  const handleBecomeProvider = () => {
    try {
      const userData = localStorage.getItem('user');
      if (userData) {
        const user = JSON.parse(userData);
        const role = user?.role?.toLowerCase();
        // If user is logged in as provider, redirect to provider dashboard
        if (role === 'provider') {
          router.push('/provider/dashboard');
          return;
        }
      }
    } catch (err) {
      console.error('Error reading user data for provider portal', err);
    }
    // Otherwise, redirect to registration page
    router.push('/provider/register');
  };

  return (
    <main className="w-full overflow-hidden">
      {/* HERO SECTION */}
      <section className="relative overflow-hidden bg-gradient-to-br from-slate-50 via-white to-blue-50 py-24 md:py-32">
        {/* Animated background elements */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute -top-40 -right-40 w-80 h-80 bg-gradient-to-br from-blue-400/20 to-purple-400/20 rounded-full blur-3xl animate-pulse"></div>
          <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-gradient-to-br from-yellow-400/20 to-orange-400/20 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }}></div>
          <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-gradient-to-br from-green-400/10 to-cyan-400/10 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '2s' }}></div>
        </div>
        
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-2 gap-16 relative z-10">
          {/* LEFT TEXT */}
          <div className="flex flex-col justify-center space-y-6">
            <span className="inline-block bg-gradient-to-r from-amber-400 via-orange-400 to-pink-400 text-white px-5 py-2.5 text-sm font-bold rounded-full shadow-lg w-fit mb-2 animate-fade-in">
              #1 Home Services Platform
            </span>

            <h1 className="text-5xl md:text-6xl lg:text-7xl font-black leading-tight">
              <span className="bg-gradient-to-r from-gray-900 via-gray-800 to-gray-900 bg-clip-text text-transparent">
                Expert Services
              </span>
              <br />
              <span className="bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 bg-clip-text text-transparent">
                At Your Doorstep
              </span>
            </h1>

            <p className="text-gray-600 text-lg md:text-xl leading-relaxed max-w-lg">
              From home cleaning to electrical repairs — book trusted professionals in minutes.
              <span className="font-semibold text-gray-800"> Quality service, guaranteed satisfaction.</span>
            </p>

            <div className="flex flex-wrap gap-4 mt-8">
              <Link 
                href="/services" 
                className="group relative bg-gradient-to-r from-gray-900 to-black text-white px-8 py-4 rounded-xl font-bold shadow-2xl hover:shadow-gray-900/50 transform hover:-translate-y-1 transition-all duration-300 flex items-center gap-2 overflow-hidden"
              >
                <span className="absolute inset-0 bg-gradient-to-r from-blue-600 to-purple-600 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></span>
                <span className="relative z-10">Book a Service</span>
                <span className="relative z-10 group-hover:translate-x-1 transition-transform">→</span>
              </Link>

              <button 
                onClick={handleBecomeProvider}
                className="group relative px-8 py-4 border-2 border-gray-900 rounded-xl font-bold hover:bg-gray-900 hover:text-white transition-all duration-300 transform hover:-translate-y-1 hover:shadow-xl bg-white/80 backdrop-blur-sm"
              >
                Become a Provider
                <span className="ml-2 group-hover:translate-x-1 inline-block transition-transform">→</span>
              </button>
            </div>

            {/* Trust indicators */}
            <div className="flex items-center gap-6 pt-4">
              <div className="flex items-center gap-2">
                <div className="flex -space-x-2">
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-400 to-purple-500 border-2 border-white"></div>
                  ))}
                </div>
                <span className="text-sm font-semibold text-gray-700">Trusted by 50K+ users</span>
              </div>
            </div>
          </div>

          {/* RIGHT CARD STACK */}
          <div className="relative lg:flex items-center justify-center">
            {/* Floating background cards */}
            <div className="absolute top-8 left-8 w-full h-full bg-gradient-to-br from-blue-300/30 to-purple-300/30 rounded-3xl opacity-40 blur-2xl transform rotate-6"></div>
            <div className="absolute top-4 left-4 w-full h-full bg-gradient-to-br from-yellow-300/30 to-orange-300/30 rounded-3xl opacity-30 blur-2xl transform -rotate-6"></div>

            <div className="relative bg-white/90 backdrop-blur-xl rounded-3xl p-8 space-y-5 shadow-2xl border border-gray-200/50">
              {[
                {
                  icon: '',
                  text: 'Verified Professionals',
                  color: 'from-emerald-400 to-green-500',
                  bgColor: 'bg-emerald-50',
                },
                { 
                  icon: '⚡', 
                  text: 'Same Day Service', 
                  color: 'from-blue-400 to-cyan-500',
                  bgColor: 'bg-blue-50',
                },
                { 
                  icon: '', 
                  text: `${stats.averageRating > 0 ? stats.averageRating.toFixed(1) : '4.8'}★ Average Rating`, 
                  color: 'from-amber-400 to-orange-500',
                  bgColor: 'bg-amber-50',
                },
                {
                  icon: '🛡️',
                  text: 'Satisfaction Guaranteed',
                  color: 'from-purple-400 to-pink-500',
                  bgColor: 'bg-purple-50',
                },
              ].map((item, index) => (
                <div
                  key={index}
                  className={`group ${item.bgColor} border-2 border-transparent rounded-2xl p-5 flex items-center gap-4 hover:border-gray-300 hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1 hover:scale-[1.02]`}
                  style={{ animationDelay: `${index * 100}ms` }}
                >
                  <div
                    className={`w-14 h-14 bg-gradient-to-br ${item.color} rounded-xl flex items-center justify-center text-white text-2xl font-bold shadow-lg group-hover:scale-110 group-hover:rotate-3 transition-all duration-300`}
                  >
                    {item.icon}
                  </div>
                  <span className="font-bold text-gray-800 text-lg">{item.text}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* STATS BAR */}
      <section className="relative bg-gradient-to-br from-slate-900 via-gray-900 to-black text-white py-20 overflow-hidden">
        {/* Animated grid background */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px] opacity-40"></div>
        
        {/* Glowing orbs */}
        <div className="absolute top-0 left-1/4 w-64 h-64 bg-blue-500/20 rounded-full blur-3xl"></div>
        <div className="absolute bottom-0 right-1/4 w-64 h-64 bg-purple-500/20 rounded-full blur-3xl"></div>
        
        <div className="max-w-7xl mx-auto grid grid-cols-2 md:grid-cols-4 text-center gap-8 md:gap-12 relative z-10 px-6">
          <div className="group transform hover:scale-110 transition-all duration-300">
            <div className="mb-4 inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-400/20 to-orange-400/20 backdrop-blur-sm border border-amber-400/30">
              <span className="text-2xl">👥</span>
            </div>
            <h2 className="text-4xl md:text-5xl lg:text-6xl font-black bg-gradient-to-r from-amber-400 via-orange-400 to-pink-400 bg-clip-text text-transparent mb-2">
              {stats.totalCustomers >= 1000 
                ? `${(stats.totalCustomers / 1000).toFixed(0)}K+`
                : stats.totalCustomers > 0 
                ? `${stats.totalCustomers}+`
                : '50K+'}
            </h2>
            <p className="text-gray-300 mt-2 font-semibold text-sm md:text-base">Happy Customers</p>
          </div>
          <div className="group transform hover:scale-110 transition-all duration-300">
            <div className="mb-4 inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-400/20 to-cyan-400/20 backdrop-blur-sm border border-blue-400/30">
              <span className="text-2xl">🔧</span>
            </div>
            <h2 className="text-4xl md:text-5xl lg:text-6xl font-black bg-gradient-to-r from-blue-400 via-cyan-400 to-teal-400 bg-clip-text text-transparent mb-2">
              {stats.totalProviders >= 1000 
                ? `${(stats.totalProviders / 1000).toFixed(0)}K+`
                : stats.totalProviders > 0 
                ? `${stats.totalProviders}+`
                : '2000+'}
            </h2>
            <p className="text-gray-300 mt-2 font-semibold text-sm md:text-base">Service Providers</p>
          </div>
          <div className="group transform hover:scale-110 transition-all duration-300">
            <div className="mb-4 inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-400/20 to-green-400/20 backdrop-blur-sm border border-emerald-400/30">
              <span className="text-2xl">✨</span>
            </div>
            <h2 className="text-4xl md:text-5xl lg:text-6xl font-black bg-gradient-to-r from-emerald-400 via-green-400 to-teal-400 bg-clip-text text-transparent mb-2">
              {stats.totalServices > 0 ? `${stats.totalServices}+` : '100+'}
            </h2>
            <p className="text-gray-300 mt-2 font-semibold text-sm md:text-base">Services Offered</p>
          </div>
          <div className="group transform hover:scale-110 transition-all duration-300">
            <div className="mb-4 inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-yellow-400/20 to-orange-400/20 backdrop-blur-sm border border-yellow-400/30">
            </div>
            <h2 className="text-4xl md:text-5xl lg:text-6xl font-black bg-gradient-to-r from-yellow-400 via-orange-400 to-amber-400 bg-clip-text text-transparent mb-2">
              {stats.averageRating > 0 ? `${stats.averageRating.toFixed(1)}★` : '4.8★'}
            </h2>
            <p className="text-gray-300 mt-2 font-semibold text-sm md:text-base">Average Rating</p>
          </div>
        </div>
      </section>

      {/* BROWSE BY CATEGORY (DYNAMIC) */}
      <section className="max-w-7xl mx-auto px-6 py-24 bg-gradient-to-b from-white to-gray-50">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-12 gap-4">
          <div>
            <h2 className="text-4xl md:text-5xl font-black text-gray-900 mb-3">
              Browse By <span className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent"> Category</span>
            </h2>
            <p className="text-gray-600 text-lg">Find the service you need</p>
          </div>
          {categories.length > 8 && (
            <button
              onClick={() => setShowAllCategories(!showAllCategories)}
              className="group px-6 py-3 bg-gray-100 hover:bg-gray-900 text-gray-700 hover:text-white rounded-xl font-bold transition-all duration-300 flex items-center gap-2 transform hover:-translate-y-1 hover:shadow-lg"
            >
              {showAllCategories ? 'Show Less' : 'View All'}
              <span className="group-hover:translate-x-1 transition-transform">→</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-8 gap-4 md:gap-6">
          {categories.length === 0 && (
            <div className="col-span-full text-center py-16">
              <div className="inline-block animate-spin rounded-full h-10 w-10 border-4 border-gray-200 border-t-gray-900"></div>
              <p className="text-gray-500 text-sm mt-4 font-medium">Loading categories...</p>
            </div>
          )}

          {displayedCategories.map((cat: any, index: number) => {
            // Generate consistent color based on category name
            const getCategoryColor = (categoryName: string) => {
              const name = categoryName.toLowerCase();
              
              
              // Color mapping based on category name keywords
              if (name.includes('clean') || name.includes('cleaning')) {
                return { gradient: 'from-green-400 to-emerald-500', bg: 'bg-green-50', border: 'border-green-300' };
              }
              if (name.includes('plumb') || name.includes('pipe') || name.includes('water')) {
                return { gradient: 'from-blue-400 to-cyan-500', bg: 'bg-blue-50', border: 'border-blue-300' };
              }
              if (name.includes('electr') || name.includes('wiring') || name.includes('light')) {
                return { gradient: 'from-yellow-400 to-amber-500', bg: 'bg-yellow-50', border: 'border-yellow-300' };
              }
              if (name.includes('applianc') || name.includes('repair') || name.includes('fix')) {
                return { gradient: 'from-orange-400 to-red-500', bg: 'bg-orange-50', border: 'border-orange-300' };
              }
              if (name.includes('paint') || name.includes('decor') || name.includes('interior')) {
                return { gradient: 'from-purple-400 to-pink-500', bg: 'bg-purple-50', border: 'border-purple-300' };
              }
              if (name.includes('garden') || name.includes('landscap') || name.includes('outdoor')) {
                return { gradient: 'from-emerald-400 to-green-500', bg: 'bg-emerald-50', border: 'border-emerald-300' };
              }
              if (name.includes('carpent') || name.includes('wood') || name.includes('furniture')) {
                return { gradient: 'from-amber-400 to-orange-500', bg: 'bg-amber-50', border: 'border-amber-300' };
              }
              if (name.includes('hvac') || name.includes('air') || name.includes('heat') || name.includes('cool')) {
                return { gradient: 'from-cyan-400 to-blue-500', bg: 'bg-cyan-50', border: 'border-cyan-300' };
              }
              
              // Default colors based on hash of category name for consistency
              const hash = name.split('').reduce((acc: number, char: string) => {
                return char.charCodeAt(0) + ((acc << 5) - acc);
              }, 0);
              
              const defaultColors = [
                { gradient: 'from-blue-400 to-cyan-500', bg: 'bg-blue-50', border: 'border-blue-300' },
                { gradient: 'from-purple-400 to-pink-500', bg: 'bg-purple-50', border: 'border-purple-300' },
                { gradient: 'from-green-400 to-emerald-500', bg: 'bg-green-50', border: 'border-green-300' },
                { gradient: 'from-orange-400 to-red-500', bg: 'bg-orange-50', border: 'border-orange-300' },
                { gradient: 'from-yellow-400 to-amber-500', bg: 'bg-yellow-50', border: 'border-yellow-300' },
                { gradient: 'from-indigo-400 to-blue-500', bg: 'bg-indigo-50', border: 'border-indigo-300' },
                { gradient: 'from-pink-400 to-rose-500', bg: 'bg-pink-50', border: 'border-pink-300' },
                { gradient: 'from-teal-400 to-cyan-500', bg: 'bg-teal-50', border: 'border-teal-300' },
              ];
              
              return defaultColors[Math.abs(hash) % defaultColors.length];
            };
            
            const colorScheme = getCategoryColor(cat.name);
            
            return (
              <Link
                key={cat._id}
                href={`/services?category=${cat._id}`}
                className={`group relative bg-white border-2 border-gray-200 rounded-2xl p-6 hover:border-gray-900 hover:shadow-2xl cursor-pointer text-center transition-all duration-300 transform hover:-translate-y-2 overflow-hidden`}
                style={{ animationDelay: `${index * 50}ms` }}
              >
                
                <div className={`relative w-20 h-20 mx-auto bg-gradient-to-br ${colorScheme.gradient} rounded-2xl mb-4 flex items-center justify-center text-3xl group-hover:scale-110 group-hover:rotate-6 transition-all duration-300 shadow-lg group-hover:shadow-xl`}>
                  <span className="relative z-10">{cat.icon || '🔧'}</span>
                </div>

                <p className="relative z-10 font-bold text-gray-900 group-hover:text-black text-sm md:text-base">{cat.name}</p>
                <p className="relative z-10 text-xs text-gray-500 mt-2 group-hover:text-gray-700 font-medium">
                  View services →
                </p>
              </Link>
            );
          })}
        </div>
      </section>

      {/* POPULAR SERVICES */}
      <section className="bg-gradient-to-b from-white via-gray-50 to-white py-24">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-12 gap-4">
            <div>
              <h2 className="text-4xl md:text-5xl font-black text-gray-900 mb-3">
                <span className="bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">Popular</span>{' '}
                <span className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">Services</span>
              </h2>
              <p className="text-gray-600 text-lg">Most booked services by our customers</p>
            </div>
            <Link 
              href="/services" 
              className="group px-6 py-3 bg-gray-100 hover:bg-gray-900 text-gray-700 hover:text-white rounded-xl font-bold transition-all duration-300 flex items-center gap-2 transform hover:-translate-y-1 hover:shadow-lg"
            >
              View All
              <span className="group-hover:translate-x-1 transition-transform">→</span>
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 md:gap-8">
            {popularServices.length === 0 ? (
              <div className="col-span-full text-center py-16">
                <div className="inline-block animate-spin rounded-full h-10 w-10 border-4 border-gray-200 border-t-gray-900"></div>
                <p className="text-gray-500 text-sm mt-4 font-medium">Loading popular services...</p>
              </div>
            ) : (
              popularServices.map((service, i) => {
                // Enhanced color gradients for different services
                const colors = [
                  { gradient: 'from-blue-500 via-cyan-500 to-teal-500', bg: 'bg-blue-50' },
                  { gradient: 'from-emerald-500 via-green-500 to-teal-500', bg: 'bg-emerald-50' },
                  { gradient: 'from-orange-500 via-red-500 to-pink-500', bg: 'bg-orange-50' },
                  { gradient: 'from-purple-500 via-pink-500 to-rose-500', bg: 'bg-purple-50' },
                ];
                const colorScheme = colors[i % colors.length];
                
                // Get icon or use default
                const icon = service.icon || '🔧';
                
                // Format price
                const displayPrice = service.price ? `€${service.price}` : 'Price on request';
                
                // Get rating
                const displayRating = (service.rating || 4.5).toFixed(1);
                
                // Get reviews count
                const displayReviews = service.reviewsCount || 0;
                
                return (
                  <Link
                    key={service._id}
                    href={`/services/${service._id}`}
                    className="group relative bg-white border-2 border-gray-200 rounded-3xl overflow-hidden hover:border-gray-900 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-3 cursor-pointer block"
                  >
                    {/* Gradient overlay on hover */}
                    <div className={`absolute inset-0 bg-gradient-to-br ${colorScheme.gradient} opacity-0 group-hover:opacity-5 transition-opacity duration-300`}></div>
                    
                    <div
                      className={`relative h-56 bg-gradient-to-br ${colorScheme.gradient} flex items-center justify-center text-7xl group-hover:scale-110 transition-transform duration-500 relative overflow-hidden`}
                    >
                      {/* Animated background pattern */}
                      <div className="absolute inset-0 opacity-20">
                        <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_50%_50%,rgba(255,255,255,0.1),transparent_50%)]"></div>
                      </div>
                      <span className="relative z-10 drop-shadow-lg">{icon}</span>
                      
                      {/* Floating badge */}
                      <div className="absolute top-4 right-4 bg-white/90 backdrop-blur-sm text-gray-900 text-xs font-black px-3 py-1.5 rounded-full shadow-lg">
                        {displayRating}
                      </div>
                    </div>

                    <div className="relative p-6 bg-white">
                      <h3 className="font-black text-xl text-gray-900 group-hover:text-black mb-2 line-clamp-2">
                        {service.name}
                      </h3>

                      <div className="flex items-center gap-2 mb-4">
                        <span className="text-lg font-bold text-gray-900">{displayPrice}</span>
                        {service.price && <span className="text-sm text-gray-500">onwards</span>}
                        {service.duration && (
                          <>
                            <span className="text-gray-300">•</span>
                            <span className="text-sm text-gray-600">{service.duration}</span>
                          </>
                        )}
                      </div>

                      <div className="flex justify-between items-center pt-4 border-t border-gray-100">
                        <span className="text-sm font-semibold text-gray-600">
                          {displayReviews} {displayReviews === 1 ? 'review' : 'reviews'}
                        </span>

                        <span className="group/btn relative bg-gradient-to-r from-gray-900 to-black text-white px-5 py-2.5 rounded-xl font-bold text-sm hover:shadow-xl transition-all duration-300 transform hover:scale-105 overflow-hidden inline-block">
                          <span className="absolute inset-0 bg-gradient-to-r from-blue-600 to-purple-600 opacity-0 group-hover/btn:opacity-100 transition-opacity duration-300"></span>
                          <span className="relative z-10">Book Now</span>
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })
            )}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="text-center py-24 bg-gradient-to-b from-gray-50 to-white relative overflow-hidden">
        {/* Background decoration */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_50%,rgba(59,130,246,0.05),transparent_50%)]"></div>
        
        <div className="max-w-7xl mx-auto px-6 relative z-10">
          <div className="mb-16">
            <h2 className="text-4xl md:text-5xl lg:text-6xl font-black text-gray-900 mb-4">
              How It <span className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">Works</span>
            </h2>
            <p className="text-gray-600 text-lg md:text-xl max-w-2xl mx-auto">
              Get your services done in three simple steps
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-12 max-w-6xl mx-auto">
            {[
              {
                step: '01',
                title: 'Choose a Service',
                desc: 'Browse through our large selection of professional services.',
                icon: '🔍',
                color: 'from-blue-500 via-cyan-500 to-teal-500',
                bgColor: 'bg-blue-50',
              },
              {
                step: '02',
                title: 'Book & Schedule',
                desc: 'Select your preferred date and time for service completion.',
                icon: '📅',
                color: 'from-purple-500 via-pink-500 to-rose-500',
                bgColor: 'bg-purple-50',
              },
              {
                step: '03',
                title: 'Get it Done',
                desc: 'Our verified professionals arrive and complete the service.',
                icon: '',
                color: 'from-emerald-500 via-green-500 to-teal-500',
                bgColor: 'bg-emerald-50',
              },
            ].map((item, i) => (
              <div key={i} className="group relative">
                <div className={`relative p-8 md:p-10 ${item.bgColor} border-2 border-transparent rounded-3xl hover:border-gray-300 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-3`}>
                  {/* Step badge */}
                  <div className="absolute -top-5 left-1/2 transform -translate-x-1/2 bg-gradient-to-r from-amber-400 via-orange-400 to-pink-400 text-white text-sm font-black px-5 py-2 rounded-full shadow-xl">
                    {item.step}
                  </div>
                  
                  <div
                    className={`w-24 h-24 mx-auto bg-gradient-to-br ${item.color} rounded-3xl flex items-center justify-center text-4xl mb-6 shadow-xl group-hover:scale-110 group-hover:rotate-6 transition-all duration-300 relative overflow-hidden`}
                  >
                    <div className="absolute inset-0 bg-white/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                    <span className="relative z-10 drop-shadow-lg">{item.icon}</span>
                  </div>
                  
                  <h3 className="font-black text-2xl text-gray-900 mb-4">{item.title}</h3>
                  <p className="text-gray-600 leading-relaxed text-base">{item.desc}</p>
                </div>
                
                {/* Arrow connector */}
                {i < 2 && (
                  <div className="hidden md:block absolute top-1/2 -right-6 transform -translate-y-1/2 text-gray-300 text-5xl z-0 font-bold">
                    →
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA BOX */}
      <section className="relative bg-gradient-to-br from-slate-900 via-gray-900 to-black text-white py-24 md:py-32 text-center overflow-hidden">
        {/* Animated background */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px] opacity-30"></div>
        
        {/* Glowing orbs */}
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-blue-500/20 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-purple-500/20 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }}></div>
        
        <div className="max-w-5xl mx-auto px-6 relative z-10">
          <h2 className="text-4xl md:text-5xl lg:text-6xl font-black mb-6">
            Ready to get <span className="bg-gradient-to-r from-amber-400 via-orange-400 to-pink-400 bg-clip-text text-transparent">started</span>?
          </h2>
          <p className="text-gray-300 text-lg md:text-xl mb-10 max-w-2xl mx-auto">
            Join thousands of users who trust our platform for quality home services.
          </p>

          <Link 
            href="/services" 
            className="group relative bg-gradient-to-r from-amber-400 via-orange-400 to-pink-400 text-black px-10 py-5 rounded-2xl font-black text-lg md:text-xl shadow-2xl hover:shadow-amber-400/50 transform hover:-translate-y-2 hover:scale-105 transition-all duration-300 flex items-center gap-3 mx-auto inline-block overflow-hidden"
          >
            <span className="absolute inset-0 bg-gradient-to-r from-yellow-300 to-orange-300 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></span>
            <span className="relative z-10">Book Your First Service</span>
            <span className="relative z-10 group-hover:translate-x-2 transition-transform text-2xl">→</span>
          </Link>
          
          {/* Trust badges */}
          <div className="flex flex-wrap justify-center items-center gap-8 mt-12 text-sm text-gray-400">
            <div className="flex items-center gap-2">
              <span className="text-green-400"></span>
              <span>100% Verified</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-blue-400">⚡</span>
              <span>Same Day Service</span>
            </div>
            <div className="flex items-center gap-2">
              <span>{stats.averageRating > 0 ? `${stats.averageRating.toFixed(1)}★` : '4.8★'} Rating</span>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
