'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { api } from '@/api';

interface Category {
  _id: string;
  name: string;
  refId: string;
  icon?: string;
}

interface Service {
  _id: string;
  name: string;
  categoryId: string | Category;
  description?: string;
  icon?: string;
  price?: number;
  rating?: number;
  duration?: string;
  reviewsCount?: number;
}

function ServicesPageContent() {
  const searchParams = useSearchParams();
  // Read category from URL immediately on mount
  const initialCategoryId = searchParams.get('category');
  
  const [categories, setCategories] = useState<Category[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [selected, setSelected] = useState<string>('All Services');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(initialCategoryId);
  const [loading, setLoading] = useState(true);
  const [servicesLoading, setServicesLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [displayedCount, setDisplayedCount] = useState(6);
  const [loadingMore, setLoadingMore] = useState(false);
  const itemsPerPage = 6;

  // Fetch categories
  useEffect(() => {
    async function loadCategories() {
      try {
        setError(null);
        const res = await api.get('/categories');
        setCategories(res.data || []);
      } catch (error: any) {
        console.error('Error loading categories:', error);
        setError(error.message || 'Failed to load categories');
        setCategories([]);
      }
    }
    loadCategories();
  }, []);

  // Read category from URL parameter on mount and when categories load
  useEffect(() => {
    const categoryParam = searchParams.get('category');
    
    if (categoryParam) {
      // Set category ID immediately so services can load
      setSelectedCategoryId(categoryParam);
      
      // If categories are loaded, find and set the category name
      if (categories.length > 0) {
        const category = categories.find((cat) => cat._id === categoryParam);
        if (category) {
          setSelected(category.name);
        }
      }
    } else {
      // No category in URL, show all services
      setSelected('All Services');
      setSelectedCategoryId(null);
    }
  }, [searchParams, categories]);

  // Fetch services based on selected category
  useEffect(() => {
    async function loadServices() {
      try {
        setServicesLoading(true);
        setError(null);

        let res;
        // Check if we have a valid category ID selected
        if (selectedCategoryId) {
          // Fetch services by category
          console.log('Fetching services for category:', selectedCategoryId);
          res = await api.get(`/services/category/${selectedCategoryId}`);
        } else {
          // Fetch all services
          console.log('Fetching all services');
          res = await api.get('/services');
        }

        setServices(res.data || []);
        console.log('Loaded services:', res.data?.length || 0);
        // Reset displayed count when services change
        setDisplayedCount(6);
      } catch (error: any) {
        console.error('Error loading services:', error);
        setError(error.message || 'Failed to load services');
        setServices([]);
      } finally {
        setServicesLoading(false);
        setLoading(false);
      }
    }
    
    loadServices();
  }, [selectedCategoryId]);

  // Reset displayed count when search query changes
  useEffect(() => {
    setDisplayedCount(6);
  }, [searchQuery]);

  // Handle "Load More" button click
  const handleLoadMore = async () => {
    setLoadingMore(true);
    // Show loader for 1 second, then load next items
    await new Promise(resolve => setTimeout(resolve, 1000));
    setDisplayedCount(prev => prev + itemsPerPage);
    setLoadingMore(false);
  };

  return (
    <main className="w-full bg-gradient-to-b from-gray-50 to-white">
      {/* HEADER */}
      <section className="relative bg-gradient-to-br from-slate-900 via-gray-900 to-black text-white py-16 md:py-24 overflow-hidden">
        {/* Background decoration */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px] opacity-20"></div>
        <div className="absolute top-0 right-0 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl"></div>
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl"></div>
        
        <div className="max-w-7xl mx-auto px-6 relative z-10">
          <div className="max-w-3xl">
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-black mb-4">
              All <span className="bg-gradient-to-r from-amber-400 via-orange-400 to-pink-400 bg-clip-text text-transparent">Services</span>
            </h1>
            <p className="text-gray-300 text-lg md:text-xl mb-6">
              Find and book professional home services from verified experts
            </p>
            {error && (
              <div className="mt-4 p-4 bg-red-500/20 backdrop-blur-sm border border-red-400/50 text-red-200 rounded-xl">
                <span className="font-semibold">Error:</span> {error}
              </div>
            )}
            {loading && (
              <div className="mt-4 flex items-center gap-3 text-gray-300">
                <div className="animate-spin rounded-full h-5 w-5 border-2 border-gray-300 border-t-white"></div>
                <span>Loading services...</span>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* SEARCH + FILTER BAR */}
      <section className="sticky top-0 z-50 bg-white/95 backdrop-blur-xl border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-6 py-6">
          <div className="flex flex-col md:flex-row items-start md:items-center gap-4">
            {/* SEARCH BOX */}
            <div className="relative flex-1 w-full md:w-auto">
              <div className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
              <input
                type="text"
                placeholder="Search services..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-12 pr-4 py-3 border-2 border-gray-200 rounded-xl focus:border-gray-900 focus:ring-2 focus:ring-gray-900/20 outline-none transition-all bg-white font-medium"
              />
            </div>

            {/* CATEGORY TABS */}
            <div className="flex flex-wrap gap-2 w-full md:w-auto">
              <button
                onClick={() => {
                  setSelected('All Services');
                  setSelectedCategoryId(null);
                }}
                className={`px-5 py-2.5 rounded-xl text-sm font-bold transition-all duration-300 transform hover:-translate-y-0.5 ${
                  selected === 'All Services'
                    ? 'bg-gradient-to-r from-gray-900 to-black text-white shadow-lg'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200 border-2 border-transparent hover:border-gray-300'
                }`}
              >
                All Services
              </button>

              {categories.map((cat) => (
                <button
                  key={cat._id}
                  onClick={() => {
                    setSelected(cat.name);
                    setSelectedCategoryId(cat._id);
                  }}
                  className={`px-5 py-2.5 rounded-xl text-sm font-bold transition-all duration-300 transform hover:-translate-y-0.5 ${
                    selected === cat.name
                      ? 'bg-gradient-to-r from-gray-900 to-black text-white shadow-lg'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200 border-2 border-transparent hover:border-gray-300'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* FILTER TAG + COUNT */}
      <section className="max-w-7xl mx-auto px-6 py-6">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-3">
            {selected !== 'All Services' && (
              <div className="flex items-center gap-2">
                <span className="text-sm text-gray-500 font-medium">Filtered by:</span>
                <span
                  className="bg-gradient-to-r from-gray-900 to-black text-white px-4 py-2 text-sm font-bold rounded-xl cursor-pointer hover:shadow-lg transform hover:-translate-y-0.5 transition-all flex items-center gap-2"
                  onClick={() => {
                    setSelected('All Services');
                    setSelectedCategoryId(null);
                  }}
                >
                  {selected}
                  <span className="text-lg">✕</span>
                </span>
              </div>
            )}
          </div>
          <p className="text-sm font-semibold text-gray-600">
            <span className="text-gray-900 text-lg">{services.length}</span> {services.length === 1 ? 'service' : 'services'} found
          </p>
        </div>
      </section>

      {/* SERVICE CARDS */}
      <section className="max-w-7xl mx-auto px-6 pb-24">
        {servicesLoading ? (
          <div className="text-center py-20">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-gray-200 border-t-gray-900"></div>
            <p className="text-gray-500 text-sm mt-4 font-medium">Loading services...</p>
          </div>
        ) : services.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-3xl border-2 border-gray-200">
            <div className="w-20 h-20 mx-auto mb-6 bg-gray-100 rounded-full flex items-center justify-center">
              <svg className="w-10 h-10 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <p className="text-gray-600 text-lg font-bold mb-2">No services found</p>
            <p className="text-gray-500 text-sm mb-6">Try adjusting your search or filters</p>
            {selected !== 'All Services' && (
              <button
                onClick={() => {
                  setSelected('All Services');
                  setSelectedCategoryId(null);
                }}
                className="px-6 py-3 bg-gradient-to-r from-gray-900 to-black text-white rounded-xl font-bold hover:shadow-lg transform hover:-translate-y-1 transition-all"
              >
                View All Services
              </button>
            )}
          </div>
        ) : (() => {
          // Filter services based on search query
          const filteredServices = services.filter((service) => {
            if (!searchQuery) return true;
            const query = searchQuery.toLowerCase();
            return (
              service.name.toLowerCase().includes(query) ||
              service.description?.toLowerCase().includes(query)
            );
          });

          // Get services to display (up to displayedCount)
          const displayedServices = filteredServices.slice(0, displayedCount);
          const hasMore = displayedCount < filteredServices.length;

          return (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
                {displayedServices.map((service, index) => {
                const categoryName =
                  typeof service.categoryId === 'object' && service.categoryId !== null
                    ? (service.categoryId as Category).name
                    : 'Unknown Category';

                const firstLetter = service.name.charAt(0).toUpperCase();
                const displayPrice = service.price ? `€${service.price}` : 'Price on request';
                const displayRating = service.rating || 0;
                const displayDuration = service.duration || 'Duration varies';
                const displayReviews = service.reviewsCount || 0;

                // Color gradients for service cards
                const colors = [
                  { gradient: 'from-blue-500 via-cyan-500 to-teal-500', bg: 'bg-blue-50' },
                  { gradient: 'from-purple-500 via-pink-500 to-rose-500', bg: 'bg-purple-50' },
                  { gradient: 'from-emerald-500 via-green-500 to-teal-500', bg: 'bg-emerald-50' },
                  { gradient: 'from-orange-500 via-red-500 to-pink-500', bg: 'bg-orange-50' },
                  { gradient: 'from-indigo-500 via-blue-500 to-cyan-500', bg: 'bg-indigo-50' },
                  { gradient: 'from-amber-500 via-yellow-500 to-orange-500', bg: 'bg-amber-50' },
                ];
                const colorScheme = colors[index % colors.length];

                return (
                  <Link
                    key={service._id}
                    href={`/services/${service._id}`}
                    className="group relative bg-white border-2 border-gray-200 rounded-3xl overflow-hidden hover:border-gray-900 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-2 cursor-pointer block"
                  >
                    {/* Gradient overlay on hover */}
                    <div className={`absolute inset-0 bg-gradient-to-br ${colorScheme.gradient} opacity-0 group-hover:opacity-5 transition-opacity duration-300`}></div>
                    
                    {/* Service Icon/Image */}
                    <div className={`relative h-56 bg-gradient-to-br ${colorScheme.gradient} flex items-center justify-center text-7xl group-hover:scale-110 transition-transform duration-500 overflow-hidden`}>
                      <div className="absolute inset-0 bg-black/5 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                      <span className="relative z-10 drop-shadow-2xl">{service.icon || firstLetter}</span>
                      
                      {/* Rating badge */}
                      <div className="absolute top-4 right-4 bg-white/95 backdrop-blur-sm text-gray-900 text-xs font-black px-3 py-1.5 rounded-full shadow-lg flex items-center gap-1">
                        <span className="text-amber-400">★</span>
                        {displayRating.toFixed(1)}
                      </div>
                    </div>

                    <div className="relative p-6 bg-white">
                      <div className="mb-3">
                        <h3 className="font-black text-xl text-gray-900 group-hover:text-black mb-2 line-clamp-2">
                          {service.name}
                        </h3>
                        <p className="text-gray-600 text-sm line-clamp-2">
                          {service.description || 'Professional service available'}
                        </p>
                      </div>

                      <div className="flex items-center justify-between mb-4 pb-4 border-b border-gray-100">
                        <div>
                          <span className="text-2xl font-black text-gray-900">{displayPrice}</span>
                          {service.price && <span className="text-sm text-gray-500 ml-1">onwards</span>}
                        </div>
                        <div className="flex items-center gap-1 text-sm text-gray-600">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                          {displayDuration}
                        </div>
                      </div>

                      <div className="flex justify-between items-center">
                        <span className="text-sm font-semibold text-gray-600">
                          {displayReviews} {displayReviews === 1 ? 'review' : 'reviews'}
                        </span>
                        <span className="group/btn relative bg-gradient-to-r from-gray-900 to-black text-white px-6 py-2.5 rounded-xl font-bold text-sm hover:shadow-xl transition-all duration-300 transform hover:scale-105 overflow-hidden inline-block">
                          <span className="absolute inset-0 bg-gradient-to-r from-blue-600 to-purple-600 opacity-0 group-hover/btn:opacity-100 transition-opacity duration-300"></span>
                          <span className="relative z-10 flex items-center gap-2">
                            Book Now
                            <span className="group-hover/btn:translate-x-1 transition-transform">→</span>
                          </span>
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })}
              </div>

              {/* Load More Button */}
              {hasMore && (
                <div className="mt-16 flex flex-col items-center gap-6">
                  {loadingMore ? (
                    <div className="flex flex-col items-center gap-4">
                      <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-gray-200 border-t-gray-900"></div>
                      <p className="text-gray-500 text-sm font-medium">Loading more services...</p>
                    </div>
                  ) : (
                    <button
                      onClick={handleLoadMore}
                      className="group relative bg-gradient-to-r from-gray-900 to-black text-white px-8 py-4 rounded-xl font-bold text-base hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1 hover:scale-105 overflow-hidden"
                    >
                      <span className="absolute inset-0 bg-gradient-to-r from-blue-600 to-purple-600 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></span>
                      <span className="relative z-10 flex items-center gap-2">
                        Load More Services
                        <span className="group-hover:translate-x-1 transition-transform">→</span>
                      </span>
                    </button>
                  )}
                </div>
              )}
            </>
          );
        })()}
      </section>
    </main>
  );
}

export default function ServicesPage() {
  return (
    <Suspense fallback={
      <main className="w-full">
        <section className="max-w-6xl mx-auto px-6 py-10">
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
            <p className="text-gray-500 text-sm mt-4">Loading services...</p>
          </div>
        </section>
      </main>
    }>
      <ServicesPageContent />
    </Suspense>
  );
}
