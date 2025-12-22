'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { api } from '@/api';
import toast from 'react-hot-toast';

interface Booking {
  _id: string;
  bookingId?: string;
  serviceId: string | { _id: string; name: string; icon?: string };
  providerId: string | { _id: string; businessName?: string; firstName?: string; lastName?: string };
  bookingDate: string | Date;
  bookingTime: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  customerAddress: string;
  status: string;
  amount: number;
  paymentMethod?: string;
  paymentStatus?: string;
}

export default function MyBookingsPage() {
  const router = useRouter();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'upcoming' | 'completed' | 'cancelled'>('upcoming');

  useEffect(() => {
    // Check authentication
    const token = localStorage.getItem('token');
    const userData = localStorage.getItem('user');

    console.log('Bookings page - Auth check:', { hasToken: !!token, hasUserData: !!userData });

    if (!token || !userData) {
      console.log('No token or user data, redirecting to login');
      toast.error('Please login to view your bookings');
      router.push('/login');
      return;
    }

    // Verify user data is valid
    try {
      const user = JSON.parse(userData);
      console.log('User data:', { id: user._id || user.id, role: user.role });
    } catch (error) {
      console.error('Invalid user data:', error);
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      toast.error('Invalid session. Please login again.');
      router.push('/login');
      return;
    }

    fetchBookings();
  }, [router]);

  const fetchBookings = async () => {
    try {
      setLoading(true);
      console.log('Fetching bookings from /bookings/my-bookings');
      const response = await api.get('/bookings/my-bookings');
      console.log('Bookings response:', response.data);
      setBookings(response.data || []);
    } catch (error: any) {
      console.error('Error fetching bookings:', error);
      console.error('Error details:', {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status,
        statusText: error.response?.statusText,
      });
      
      if (error.response?.status === 401) {
        toast.error('Please login to view your bookings');
        router.push('/login');
      } else if (error.response?.status === 403) {
        toast.error('Access denied. Please login again.');
        router.push('/login');
      } else if (error.code === 'ERR_NETWORK' || error.message === 'Network Error') {
        toast.error('Network error. Please check if the server is running.');
      } else {
        const errorMessage = error.response?.data?.message || error.message || 'Failed to load bookings';
        toast.error(errorMessage);
      }
      setBookings([]);
    } finally {
      setLoading(false);
    }
  };

  const handleCancelBooking = async (bookingId: string) => {
    if (!confirm('Are you sure you want to cancel this booking?')) {
      return;
    }

    try {
      const response = await api.delete(`/bookings/${bookingId}`);
      console.log('Cancel booking response:', response);
      toast.success('Booking cancelled successfully');
      // Refresh bookings after cancellation
      await fetchBookings();
    } catch (error: any) {
      console.error('Error cancelling booking:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Failed to cancel booking';
      toast.error(errorMessage);
    }
  };

  // Filter bookings by status
  const getFilteredBookings = () => {
    if (activeTab === 'upcoming') {
      return bookings.filter(
        (b) => b.status !== 'COMPLETED' && b.status !== 'CANCELLED'
      );
    } else if (activeTab === 'completed') {
      return bookings.filter((b) => b.status === 'COMPLETED');
    } else {
      return bookings.filter((b) => b.status === 'CANCELLED');
    }
  };

  // Calculate stats
  const stats = {
    total: bookings.length,
    upcoming: bookings.filter(
      (b) => b.status !== 'COMPLETED' && b.status !== 'CANCELLED'
    ).length,
    completed: bookings.filter((b) => b.status === 'COMPLETED').length,
    cancelled: bookings.filter((b) => b.status === 'CANCELLED').length,
  };

  // Format date
  const formatDate = (date: string | Date) => {
    const d = new Date(date);
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    return `${days[d.getDay()]} ${d.getDate()} ${months[d.getMonth()]}, ${d.getFullYear()}`;
  };

  // Get status color
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'PENDING':
        return 'bg-yellow-100 text-yellow-800';
      case 'ACCEPTED':
        return 'bg-blue-100 text-blue-800';
      case 'IN_PROGRESS':
        return 'bg-purple-100 text-purple-800';
      case 'COMPLETED':
        return 'bg-green-100 text-green-800';
      case 'CANCELLED':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  // Get service name
  const getServiceName = (serviceId: string | { _id: string; name: string; icon?: string }) => {
    if (typeof serviceId === 'object' && serviceId !== null) {
      return serviceId.name;
    }
    return 'Service';
  };

  // Get provider name
  const getProviderName = (providerId: string | { _id: string; businessName?: string; firstName?: string; lastName?: string }) => {
    if (typeof providerId === 'object' && providerId !== null) {
      return providerId.businessName || `${providerId.firstName || ''} ${providerId.lastName || ''}`.trim() || 'Provider';
    }
    return 'Provider';
  };

  const filteredBookings = getFilteredBookings();

  return (
    <main className="w-full min-h-screen bg-gradient-to-b from-gray-50 to-white">
      {/* Header Section */}
      <section className="relative bg-gradient-to-br from-slate-900 via-gray-900 to-black text-white py-16 md:py-20 overflow-hidden">
        {/* Background decoration */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px] opacity-20"></div>
        <div className="absolute top-0 right-0 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl"></div>
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl"></div>
        
        <div className="max-w-7xl mx-auto px-6 relative z-10">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
            <div>
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-black mb-3">
                My <span className="bg-gradient-to-r from-amber-400 via-orange-400 to-pink-400 bg-clip-text text-transparent">Bookings</span>
              </h1>
              <p className="text-gray-300 text-lg md:text-xl">Track and manage your service bookings</p>
            </div>
            <Link
              href="/services"
              className="group relative bg-gradient-to-r from-amber-400 via-orange-400 to-pink-400 text-black px-8 py-4 rounded-xl font-black text-lg shadow-2xl hover:shadow-amber-400/50 transform hover:-translate-y-1 hover:scale-105 transition-all duration-300 flex items-center gap-2 overflow-hidden"
            >
              <span className="absolute inset-0 bg-gradient-to-r from-yellow-300 to-orange-300 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></span>
              <span className="relative z-10">Book New Service</span>
              <span className="relative z-10 group-hover:translate-x-1 transition-transform">→</span>
            </Link>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-6 py-10">

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6 mb-10">
          <div className="group bg-white rounded-2xl border-2 border-gray-200 p-6 text-center hover:border-gray-900 hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1">
            <div className="w-14 h-14 bg-gradient-to-br from-gray-100 to-gray-200 rounded-2xl flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">
              <svg className="w-7 h-7 text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
            <div className="text-4xl md:text-5xl font-black bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent mb-2">{stats.total}</div>
            <div className="text-sm font-semibold text-gray-600">Total Bookings</div>
          </div>

          <div className="group bg-white rounded-2xl border-2 border-gray-200 p-6 text-center hover:border-blue-500 hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1">
            <div className="w-14 h-14 bg-gradient-to-br from-blue-100 to-cyan-100 rounded-2xl flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">
              <svg className="w-7 h-7 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div className="text-4xl md:text-5xl font-black bg-gradient-to-r from-blue-600 to-cyan-600 bg-clip-text text-transparent mb-2">{stats.upcoming}</div>
            <div className="text-sm font-semibold text-gray-600">Upcoming</div>
          </div>

          <div className="group bg-white rounded-2xl border-2 border-gray-200 p-6 text-center hover:border-green-500 hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1">
            <div className="w-14 h-14 bg-gradient-to-br from-green-100 to-emerald-100 rounded-2xl flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">
              <svg className="w-7 h-7 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <div className="text-4xl md:text-5xl font-black bg-gradient-to-r from-green-600 to-emerald-600 bg-clip-text text-transparent mb-2">{stats.completed}</div>
            <div className="text-sm font-semibold text-gray-600">Completed</div>
          </div>

          <div className="group bg-white rounded-2xl border-2 border-gray-200 p-6 text-center hover:border-red-500 hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1">
            <div className="w-14 h-14 bg-gradient-to-br from-red-100 to-rose-100 rounded-2xl flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">
              <svg className="w-7 h-7 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </div>
            <div className="text-4xl md:text-5xl font-black bg-gradient-to-r from-red-600 to-rose-600 bg-clip-text text-transparent mb-2">{stats.cancelled}</div>
            <div className="text-sm font-semibold text-gray-600">Cancelled</div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-8 border-b-2 border-gray-200 bg-white rounded-t-2xl p-2">
          <button
            onClick={() => setActiveTab('upcoming')}
            className={`px-6 py-3 font-black text-sm rounded-xl transition-all duration-300 ${
              activeTab === 'upcoming'
                ? 'bg-gradient-to-r from-blue-500 to-cyan-500 text-white shadow-lg transform scale-105'
                : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
            }`}
          >
            Upcoming ({stats.upcoming})
          </button>
          <button
            onClick={() => setActiveTab('completed')}
            className={`px-6 py-3 font-black text-sm rounded-xl transition-all duration-300 ${
              activeTab === 'completed'
                ? 'bg-gradient-to-r from-green-500 to-emerald-500 text-white shadow-lg transform scale-105'
                : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
            }`}
          >
            Completed ({stats.completed})
          </button>
          <button
            onClick={() => setActiveTab('cancelled')}
            className={`px-6 py-3 font-black text-sm rounded-xl transition-all duration-300 ${
              activeTab === 'cancelled'
                ? 'bg-gradient-to-r from-red-500 to-rose-500 text-white shadow-lg transform scale-105'
                : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
            }`}
          >
            Cancelled ({stats.cancelled})
          </button>
        </div>

        {/* Bookings List */}
        {loading ? (
          <div className="text-center py-20">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-gray-200 border-t-gray-900"></div>
            <p className="text-gray-500 text-sm mt-4 font-medium">Loading bookings...</p>
          </div>
        ) : filteredBookings.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-3xl border-2 border-gray-200">
            <div className="w-20 h-20 mx-auto mb-6 bg-gray-100 rounded-full flex items-center justify-center">
              <svg className="w-10 h-10 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
            </div>
            <p className="text-gray-600 font-black text-xl mb-2">No {activeTab} bookings</p>
            <p className="text-gray-500 text-sm mb-6">You don't have any {activeTab} bookings yet.</p>
            <Link
              href="/services"
              className="inline-block bg-gradient-to-r from-gray-900 to-black text-white px-8 py-3 rounded-xl font-black hover:shadow-xl transform hover:-translate-y-1 transition-all"
            >
              Book a Service
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredBookings.map((booking) => {
              const statusColors: { [key: string]: { bg: string; text: string; border: string } } = {
                PENDING: { bg: 'bg-amber-50', text: 'text-amber-800', border: 'border-amber-300' },
                ACCEPTED: { bg: 'bg-blue-50', text: 'text-blue-800', border: 'border-blue-300' },
                IN_PROGRESS: { bg: 'bg-purple-50', text: 'text-purple-800', border: 'border-purple-300' },
                COMPLETED: { bg: 'bg-green-50', text: 'text-green-800', border: 'border-green-300' },
                CANCELLED: { bg: 'bg-red-50', text: 'text-red-800', border: 'border-red-300' },
              };
              const statusStyle = statusColors[booking.status] || { bg: 'bg-gray-50', text: 'text-gray-800', border: 'border-gray-300' };
              
              return (
                <div
                  key={booking._id}
                  className="group bg-white rounded-3xl border-2 border-gray-200 p-6 hover:border-gray-900 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-2 overflow-hidden relative"
                >
                  {/* Gradient overlay on hover */}
                  <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 to-purple-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                  
                  <div className="relative z-10">
                    <div className="flex justify-between items-start mb-5">
                      <div className="flex-1">
                        <h3 className="text-xl font-black text-gray-900 mb-2 group-hover:text-black">
                          {getServiceName(booking.serviceId)}
                        </h3>
                        <p className="text-sm font-semibold text-gray-500">Booking #{booking.bookingId || booking._id.slice(-6).toUpperCase()}</p>
                      </div>
                      <span className={`px-4 py-2 rounded-xl text-xs font-black ${statusStyle.bg} ${statusStyle.text} border-2 ${statusStyle.border} whitespace-nowrap`}>
                        {booking.status}
                      </span>
                    </div>

                    <div className="space-y-3 mb-5">
                      <div className="flex items-center gap-3 text-sm">
                        <div className="w-10 h-10 bg-gray-100 rounded-xl flex items-center justify-center">
                          <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                        </div>
                        <span className="font-semibold text-gray-700">{formatDate(booking.bookingDate)}</span>
                      </div>

                      <div className="flex items-center gap-3 text-sm">
                        <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center">
                          <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                        </div>
                        <span className="font-semibold text-gray-700">{booking.bookingTime}</span>
                      </div>

                      <div className="flex items-center gap-3 text-sm">
                        <div className="w-10 h-10 bg-green-100 rounded-xl flex items-center justify-center">
                          <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                          </svg>
                        </div>
                        <span className="font-semibold text-gray-700 line-clamp-1">{booking.customerAddress}</span>
                      </div>

                      <div className="flex items-center gap-3 text-sm">
                        <div className="w-10 h-10 bg-purple-100 rounded-xl flex items-center justify-center">
                          <svg className="w-5 h-5 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                          </svg>
                        </div>
                        <span className="font-semibold text-gray-700">Provider: {getProviderName(booking.providerId)}</span>
                      </div>

                      <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                        <div>
                          <span className="text-2xl font-black text-gray-900">€{booking.amount}</span>
                          {booking.paymentMethod && (
                            <span className="text-xs text-gray-500 ml-2 font-medium">({booking.paymentMethod})</span>
                          )}
                        </div>
                      </div>
                    </div>

                    {booking.status !== 'COMPLETED' && booking.status !== 'CANCELLED' && (
                      <button
                        onClick={() => handleCancelBooking(booking._id)}
                        className="w-full mt-4 px-6 py-3 border-2 border-red-300 text-red-600 rounded-xl font-black hover:bg-red-50 hover:border-red-400 transition-all duration-300 transform hover:scale-105"
                      >
                        Cancel Booking
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}

