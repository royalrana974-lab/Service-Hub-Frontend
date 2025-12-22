'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { api } from '@/api';
import toast from 'react-hot-toast';

interface Booking {
  _id: string;
  bookingId?: string;
  userId: string | { _id: string; firstName?: string; lastName?: string; email?: string };
  serviceId: string | { _id: string; name: string };
  providerId: string | { _id: string; businessName?: string };
  bookingDate: string;
  bookingTime: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  customerAddress: string;
  status: 'PENDING' | 'ACCEPTED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
  amount: number;
  createdAt?: string;
}

interface Provider {
  _id: string;
  businessName?: string;
  userId?: string | { _id: string; firstName?: string; lastName?: string };
  selectedServices?: Array<{ _id: string; name: string } | string>;
}

interface Category {
  _id: string;
  name: string;
  refId: string;
  icon?: string;
}

export default function ProviderDashboard() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'new' | 'active' | 'history'>('new');
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [provider, setProvider] = useState<Provider | null>(null);
  const [loading, setLoading] = useState(true);
  const [updatingStatus, setUpdatingStatus] = useState<string | null>(null);
  
  // Service creation state
  const [isServiceModalOpen, setIsServiceModalOpen] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [isSubmittingService, setIsSubmittingService] = useState(false);
  const [serviceForm, setServiceForm] = useState({
    name: '',
    categoryId: '',
    description: '',
    price: '',
    duration: '',
  });

  useEffect(() => {
    // Check authentication
    const token = localStorage.getItem('token');
    const userData = localStorage.getItem('user');

    if (!token || !userData) {
      toast.error('Please login to access provider dashboard');
      router.push('/login');
      return;
    }

    try {
      const user = JSON.parse(userData);
      if (user.role?.toLowerCase() !== 'provider') {
        toast.error('Access denied. Provider role required.');
        router.push('/login');
        return;
      }
    } catch (error) {
      toast.error('Invalid user data. Please login again.');
      router.push('/login');
      return;
    }

    fetchProviderData();
    fetchBookings();
    fetchCategories();
  }, [router]);

  const fetchProviderData = async () => {
    try {
      const response = await api.get('/provider-registration/me');
      setProvider(response.data);
    } catch (error: any) {
      console.error('Error fetching provider data:', error);
    }
  };

  const fetchCategories = async () => {
    try {
      const response = await api.get('/categories');
      const categoriesData = response.data || [];
      setCategories(categoriesData);
      console.log('Categories loaded:', categoriesData.length);
    } catch (error: any) {
      console.error('Error fetching categories:', error);
      toast.error('Failed to load categories');
    }
  };

  const handleCreateService = async () => {
    if (!serviceForm.name.trim() || !serviceForm.categoryId) {
      toast.error('Please fill in required fields (Name and Category)');
      return;
    }

    try {
      setIsSubmittingService(true);
      const payload: any = {
        name: serviceForm.name.trim(),
        categoryId: serviceForm.categoryId,
      };

      if (serviceForm.description.trim()) payload.description = serviceForm.description.trim();
      if (serviceForm.price) payload.price = parseFloat(serviceForm.price);
      if (serviceForm.duration.trim()) payload.duration = serviceForm.duration.trim();

      await api.post('/services', payload);
      toast.success('Service created successfully!');
      
      // Reset form and close modal
      setServiceForm({
        name: '',
        categoryId: '',
        description: '',
        price: '',
        duration: '',
      });
      setIsServiceModalOpen(false);
    } catch (error: any) {
      console.error('Error creating service:', error);
      toast.error(error?.response?.data?.message || 'Failed to create service');
    } finally {
      setIsSubmittingService(false);
    }
  };

  const openServiceModal = async () => {
    // Ensure categories are loaded before opening modal
    if (categories.length === 0) {
      await fetchCategories();
    }
    
    setServiceForm({
      name: '',
      categoryId: '',
      description: '',
      price: '',
      duration: '',
    });
    setIsServiceModalOpen(true);
  };

  const closeServiceModal = () => {
    setIsServiceModalOpen(false);
    setServiceForm({
      name: '',
      categoryId: '',
      description: '',
      price: '',
      duration: '',
    });
  };

  const fetchBookings = async () => {
    try {
      setLoading(true);
      const response = await api.get('/bookings/provider/my-bookings');
      console.log('Bookings response:', response.data);
      setBookings(response.data || []);
    } catch (error: any) {
      console.error('Error fetching bookings:', error);
      console.error('Error response:', error?.response?.data);
      // Don't show error toast if it's just "not found" - might be normal for new providers
      if (error?.response?.status !== 404) {
        toast.error(error?.response?.data?.message || 'Failed to load bookings');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateStatus = async (bookingId: string, status: 'ACCEPTED' | 'CANCELLED' | 'IN_PROGRESS' | 'COMPLETED') => {
    try {
      setUpdatingStatus(bookingId);
      console.log(`Updating booking ${bookingId} to status ${status}`);
      
      const response = await api.put(`/bookings/${bookingId}/status`, { status });
      console.log('Update status response:', response.data);
      
      toast.success(`Booking ${status.toLowerCase()} successfully`);
      await fetchBookings(); // Refresh bookings
    } catch (error: any) {
      console.error('Error updating booking status:', error);
      console.error('Error response:', error?.response);
      console.error('Error data:', error?.response?.data);
      
      // Extract error message
      let errorMessage = 'Failed to update booking status';
      if (error?.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error?.response?.data?.error) {
        errorMessage = error.response.data.error;
      } else if (error?.message) {
        errorMessage = error.message;
      }
      
      // If it's a validation error, show the details
      if (error?.response?.data?.message && Array.isArray(error.response.data.message)) {
        errorMessage = error.response.data.message.join(', ');
      }
      
      toast.error(errorMessage);
    } finally {
      setUpdatingStatus(null);
    }
  };

  // Filter bookings by status
  const newJobs = bookings.filter((b) => b.status === 'PENDING');
  const activeJobs = bookings.filter((b) => b.status === 'ACCEPTED' || b.status === 'IN_PROGRESS');
  const historyJobs = bookings.filter((b) => b.status === 'COMPLETED' || b.status === 'CANCELLED');

  // Calculate stats
  const stats = {
    newRequests: newJobs.length,
    activeJobs: activeJobs.length,
    completed: bookings.filter((b) => b.status === 'COMPLETED').length,
    earnings: bookings.filter((b) => b.status === 'COMPLETED').reduce((sum, b) => sum + (b.amount || 0), 0),
  };

  const providerName = provider?.businessName || 'Provider';

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    const dayName = days[date.getDay()];
    const day = date.getDate();
    const month = months[date.getMonth()];
    const year = date.getFullYear();
    return `${dayName} ${day} ${month}, ${year}`;
  };

  const getCurrentBookings = () => {
    switch (activeTab) {
      case 'new':
        return newJobs;
      case 'active':
        return activeJobs;
      case 'history':
        return historyJobs;
      default:
        return [];
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
      {/* Header */}
      <header className="relative bg-gradient-to-r from-slate-900 via-gray-900 to-black text-white shadow-xl overflow-hidden">
        {/* Background decoration */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px] opacity-20"></div>
        <div className="absolute top-0 right-0 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl"></div>
        
        <div className="relative z-10 max-w-7xl mx-auto px-6 py-6 flex justify-between items-center">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-2xl flex items-center justify-center shadow-lg">
              <span className="text-white font-black text-lg"></span>
            </div>
            <div>
              <h1 className="text-2xl font-black text-white">Provider Portal</h1>
              <p className="text-sm font-semibold text-gray-300">{providerName}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="flex items-center gap-2 px-5 py-2.5 bg-white/10 backdrop-blur-sm border border-white/20 rounded-xl hover:bg-white/20 transition-all duration-300 font-semibold"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
              </svg>
              <span>Main Site</span>
            </Link>
            <Link
              href="/provider/profile"
              className="flex items-center gap-2 px-5 py-2.5 bg-white/10 backdrop-blur-sm border border-white/20 rounded-xl hover:bg-white/20 transition-all duration-300 font-semibold"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                />
              </svg>
              <span>Profile</span>
            </Link>
            <button
              onClick={() => {
                localStorage.removeItem('token');
                localStorage.removeItem('user');
                sessionStorage.clear();
                toast.success('Logged out successfully');
                router.push('/login');
              }}
              className="flex items-center gap-2 px-5 py-2.5 bg-red-500/20 backdrop-blur-sm border border-red-400/30 rounded-xl hover:bg-red-500/30 transition-all duration-300 font-semibold"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                />
              </svg>
              <span>Logout</span>
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-6 py-10">
        {/* Welcome Section */}
        <div className="mb-10 flex items-center justify-between flex-wrap gap-4">
          <div>
          <h2 className="text-4xl md:text-5xl font-black text-gray-900 mb-3">
            Welcome back, <span className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">Provider!</span>
          </h2>
          <p className="text-lg font-semibold text-gray-600">Here's your job dashboard for today.</p>
          </div>
          <button
            onClick={openServiceModal}
            className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl font-black hover:shadow-xl transform hover:-translate-y-1 transition-all duration-300 shadow-lg"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            <span>Create Service</span>
          </button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
          {/* New Requests */}
          <div className="group bg-white rounded-2xl border-2 border-gray-200 p-6 shadow-lg hover:border-amber-400 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-2">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-gray-600 mb-2">New Requests</p>
                <p className="text-4xl md:text-5xl font-black bg-gradient-to-r from-amber-500 to-orange-500 bg-clip-text text-transparent">{stats.newRequests}</p>
              </div>
              <div className="w-16 h-16 bg-gradient-to-br from-amber-100 to-orange-100 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform shadow-lg">
                <svg className="w-8 h-8 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
            </div>
          </div>

          {/* Active Jobs */}
          <div className="group bg-white rounded-2xl border-2 border-gray-200 p-6 shadow-lg hover:border-blue-400 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-2">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-gray-600 mb-2">Active Jobs</p>
                <p className="text-4xl md:text-5xl font-black bg-gradient-to-r from-blue-500 to-cyan-500 bg-clip-text text-transparent">{stats.activeJobs}</p>
              </div>
              <div className="w-16 h-16 bg-gradient-to-br from-blue-100 to-cyan-100 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform shadow-lg">
                <svg className="w-8 h-8 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
              </div>
            </div>
          </div>

          {/* Completed */}
          <div className="group bg-white rounded-2xl border-2 border-gray-200 p-6 shadow-lg hover:border-green-400 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-2">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-gray-600 mb-2">Completed</p>
                <p className="text-4xl md:text-5xl font-black bg-gradient-to-r from-green-500 to-emerald-500 bg-clip-text text-transparent">{stats.completed}</p>
              </div>
              <div className="w-16 h-16 bg-gradient-to-br from-green-100 to-emerald-100 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform shadow-lg">
                <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
            </div>
          </div>

          {/* Earnings */}
          <div className="group bg-white rounded-2xl border-2 border-gray-200 p-6 shadow-lg hover:border-purple-400 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-2">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-gray-600 mb-2">Earnings</p>
                <p className="text-4xl md:text-5xl font-black bg-gradient-to-r from-purple-500 to-pink-500 bg-clip-text text-transparent">€{stats.earnings.toFixed(2)}</p>
              </div>
              <div className="w-16 h-16 bg-gradient-to-br from-purple-100 to-pink-100 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform shadow-lg">
                <svg className="w-8 h-8 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 10v1m-5.536-1.536l-.707.707M17.071 10.929l.707-.707M14 12h1m-7 0H9m6.536 4.536l.707.707M6.929 10.929l-.707-.707M12 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
            </div>
          </div>
        </div>

        {/* Job Navigation Tabs */}
        <div className="bg-white rounded-lg border border-gray-200 mb-6 overflow-hidden">
          <div className="flex border-b border-gray-200">
            <button
              onClick={() => setActiveTab('new')}
              className={`flex-1 px-6 py-4 font-semibold text-sm transition-colors relative ${
                activeTab === 'new'
                  ? 'bg-black text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-50'
              }`}
            >
              New Jobs {newJobs.length > 0 && <span className="ml-2">({newJobs.length})</span>}
            </button>
            <button
              onClick={() => setActiveTab('active')}
              className={`flex-1 px-6 py-4 font-semibold text-sm transition-colors ${
                activeTab === 'active'
                  ? 'bg-black text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-50'
              }`}
            >
              Active {activeJobs.length > 0 && <span className="ml-2">({activeJobs.length})</span>}
            </button>
            <button
              onClick={() => setActiveTab('history')}
              className={`flex-1 px-6 py-4 font-semibold text-sm transition-colors ${
                activeTab === 'history'
                  ? 'bg-black text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-50'
              }`}
            >
              History {historyJobs.length > 0 && <span className="ml-2">({historyJobs.length})</span>}
            </button>
          </div>
        </div>

        {/* Job Cards */}
        <div className="space-y-6">
          {loading ? (
            <div className="text-center py-12">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
              <p className="text-gray-500 text-sm mt-4">Loading jobs...</p>
            </div>
          ) : getCurrentBookings().length === 0 ? (
            <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
              <p className="text-gray-500 text-lg">No jobs found in this category.</p>
            </div>
          ) : (
            getCurrentBookings().map((booking) => {
              const serviceName = typeof booking.serviceId === 'object' ? booking.serviceId?.name : 'Unknown Service';
              const bookingId = booking.bookingId || `#${booking._id.substring(0, 6).toUpperCase()}`;
              const statusColors: Record<string, string> = {
                PENDING: 'border-yellow-300 bg-yellow-50 text-yellow-800',
                ACCEPTED: 'border-blue-300 bg-blue-50 text-blue-800',
                IN_PROGRESS: 'border-purple-300 bg-purple-50 text-purple-800',
                COMPLETED: 'border-green-300 bg-green-50 text-green-800',
                CANCELLED: 'border-red-300 bg-red-50 text-red-800',
              };

              return (
                <div key={booking._id} className="bg-white rounded-lg border-2 border-gray-900 p-6">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <p className="text-sm text-gray-600 mb-1">Job ID: {bookingId}</p>
                      <h3 className="text-2xl font-bold text-gray-900">{serviceName}</h3>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${statusColors[booking.status] || statusColors.PENDING}`}>
                      {booking.status}
                    </span>
                  </div>

                  <div className="space-y-3 mb-6">
                    <div className="flex items-center gap-3 text-gray-700">
                      <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                      <span>{formatDate(booking.bookingDate)}</span>
                    </div>
                    <div className="flex items-center gap-3 text-gray-700">
                      <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <span>{booking.bookingTime}</span>
                    </div>
                    <div className="flex items-center gap-3 text-gray-700">
                      <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                      <span>{booking.customerAddress}</span>
                    </div>
                    <div className="flex items-center gap-3 text-gray-700">
                      <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                      </svg>
                      <span>{booking.customerName}</span>
                    </div>
                    <div className="flex items-center gap-3 text-gray-700">
                      <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                      </svg>
                      <span>{booking.customerPhone}</span>
                    </div>
                  </div>

                  <div className="flex justify-between items-center pt-4 border-t border-gray-200">
                    <p className="text-2xl font-bold text-gray-900">€{booking.amount?.toFixed(2) || '0.00'}</p>
                    {booking.status === 'PENDING' && (
                      <div className="flex gap-3">
                        <button
                          onClick={() => handleUpdateStatus(booking._id, 'ACCEPTED')}
                          disabled={updatingStatus === booking._id}
                          className="px-6 py-2 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {updatingStatus === booking._id ? 'Processing...' : 'Accept'}
                        </button>
                        <button
                          onClick={() => handleUpdateStatus(booking._id, 'CANCELLED')}
                          disabled={updatingStatus === booking._id}
                          className="px-6 py-2 bg-red-600 text-white rounded-lg font-semibold hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {updatingStatus === booking._id ? 'Processing...' : 'Reject'}
                        </button>
                      </div>
                    )}
                    {booking.status === 'ACCEPTED' && (
                      <button
                        onClick={() => handleUpdateStatus(booking._id, 'IN_PROGRESS')}
                        disabled={updatingStatus === booking._id}
                        className="px-6 py-2 bg-purple-600 text-white rounded-lg font-semibold hover:bg-purple-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {updatingStatus === booking._id ? 'Processing...' : 'Start Job'}
                      </button>
                    )}
                    {booking.status === 'IN_PROGRESS' && (
                      <button
                        onClick={() => handleUpdateStatus(booking._id, 'COMPLETED')}
                        disabled={updatingStatus === booking._id}
                        className="px-6 py-2 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {updatingStatus === booking._id ? 'Processing...' : 'Mark Complete'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Create Service Modal */}
      {isServiceModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full border-2 border-gray-200 overflow-hidden max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 px-8 py-6">
              <h3 className="text-2xl font-black text-white flex items-center gap-3">
                <span className="text-3xl"></span>
                Create New Service
              </h3>
              <p className="text-blue-100 font-semibold mt-1">Add a new service to your offerings</p>
            </div>

            {/* Modal Body */}
            <div className="p-8 space-y-6">
              {/* Service Name */}
              <div className="space-y-2">
                <label className="block text-sm font-black text-gray-900 flex items-center gap-2">
                  Service Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={serviceForm.name}
                  onChange={(e) => setServiceForm({ ...serviceForm, name: e.target.value })}
                  className="w-full px-5 py-4 border-2 border-gray-200 rounded-2xl focus:outline-none focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500 transition-all duration-300 bg-white font-semibold text-gray-900 placeholder-gray-400"
                  placeholder="e.g., Deep Home Cleaning"
                  required
                />
              </div>

              {/* Category */}
              <div className="space-y-2">
                <label className="block text-sm font-black text-gray-900 flex items-center gap-2">
                  Category <span className="text-red-500">*</span>
                </label>
                <select
                  value={serviceForm.categoryId}
                  onChange={(e) => setServiceForm({ ...serviceForm, categoryId: e.target.value })}
                  className="w-full px-5 py-4 border-2 border-gray-200 rounded-2xl focus:outline-none focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500 transition-all duration-300 bg-white font-semibold text-gray-900"
                  required
                >
                  <option value="">Select a category</option>
                  {categories.length === 0 ? (
                    <option value="" disabled>Loading categories...</option>
                  ) : (
                    categories
                      .filter(cat => {
                        // If provider has selected services, filter by them
                        if (provider?.selectedServices && provider.selectedServices.length > 0) {
                          const providerCategoryIds = provider.selectedServices.map((s: any) => 
                            typeof s === 'object' ? s._id || s : s
                          ).filter(Boolean);
                          // If provider has selected services, only show those
                          if (providerCategoryIds.length > 0) {
                            return providerCategoryIds.includes(cat._id);
                          }
                        }
                        // If no selected services or empty array, show all categories
                        return true;
                      })
                      .map((category) => (
                        <option key={category._id} value={category._id}>
                          {category.name}
                        </option>
                      ))
                  )}
                </select>
                {categories.length === 0 && (
                  <p className="text-xs text-gray-500 mt-1">Please wait while categories load...</p>
                )}
              </div>

              {/* Description */}
              <div className="space-y-2">
                <label className="block text-sm font-black text-gray-900 flex items-center gap-2">
                  Description
                </label>
                <textarea
                  value={serviceForm.description}
                  onChange={(e) => setServiceForm({ ...serviceForm, description: e.target.value })}
                  rows={4}
                  className="w-full px-5 py-4 border-2 border-gray-200 rounded-2xl focus:outline-none focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500 transition-all duration-300 bg-white font-semibold text-gray-900 placeholder-gray-400 resize-none"
                  placeholder="Describe your service in detail..."
                />
              </div>

              {/* Price */}
              <div className="space-y-2">
                <label className="block text-sm font-black text-gray-900 flex items-center gap-2">
                  Price (€)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={serviceForm.price}
                  onChange={(e) => setServiceForm({ ...serviceForm, price: e.target.value })}
                  className="w-full px-5 py-4 border-2 border-gray-200 rounded-2xl focus:outline-none focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500 transition-all duration-300 bg-white font-semibold text-gray-900 placeholder-gray-400"
                  placeholder="0.00"
                />
              </div>

              {/* Duration */}
              <div className="space-y-2">
                <label className="block text-sm font-black text-gray-900 flex items-center gap-2">
                  Duration
                </label>
                <input
                  type="text"
                  value={serviceForm.duration}
                  onChange={(e) => setServiceForm({ ...serviceForm, duration: e.target.value })}
                  className="w-full px-5 py-4 border-2 border-gray-200 rounded-2xl focus:outline-none focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500 transition-all duration-300 bg-white font-semibold text-gray-900 placeholder-gray-400"
                  placeholder="e.g., 4-6 hours"
                />
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-8 py-6 bg-gray-50 border-t-2 border-gray-200 flex gap-4">
              <button
                onClick={closeServiceModal}
                disabled={isSubmittingService}
                className="flex-1 px-6 py-4 bg-gray-200 text-gray-700 rounded-2xl font-black hover:bg-gray-300 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateService}
                disabled={isSubmittingService || !serviceForm.name.trim() || !serviceForm.categoryId}
                className="flex-1 px-6 py-4 bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 text-white rounded-2xl font-black hover:shadow-xl transform hover:-translate-y-1 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
              >
                {isSubmittingService ? 'Creating...' : 'Create Service'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

