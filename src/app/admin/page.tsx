'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api } from '@/api';
import toast from 'react-hot-toast';

interface Category {
  _id: string;
  refId: string;
  name: string;
  description?: string;
  icon?: string;
}

interface ServiceItem {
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

interface Provider {
  _id: string;
  userId: string | { _id: string; firstName?: string; lastName?: string; email?: string; phoneNumber?: string };
  businessName?: string;
  address?: string;
  yearsOfExperience?: string;
  email?: string;
  phoneNumber?: string;
  firstName?: string;
  lastName?: string;
  selectedServices?: Array<{ _id: string; name: string; refId: string; icon?: string }>;
  status: string;
  rating?: number;
  jobsDone?: number;
  createdAt?: string;
  updatedAt?: string;
  rejectionReason?: string;
}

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

export default function AdminDashboard() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<
    'services' | 'bookings' | 'providers' | 'applications'
  >('services');
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [providers, setProviders] = useState<Provider[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [providersLoading, setProvidersLoading] = useState(false);
  const [bookingsLoading, setBookingsLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingServiceId, setEditingServiceId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [formErrors, setFormErrors] = useState<{ name?: string; categoryId?: string }>({});
  const [newService, setNewService] = useState({
    name: '',
    categoryId: '',
    price: '',
    duration: '',
    description: '',
  });

  // Rejection modal state
  const [isRejectionModalOpen, setIsRejectionModalOpen] = useState(false);
  const [rejectionProviderId, setRejectionProviderId] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [isSubmittingRejection, setIsSubmittingRejection] = useState(false);

  // Edit provider modal state
  const [isEditProviderModalOpen, setIsEditProviderModalOpen] = useState(false);
  const [editingProvider, setEditingProvider] = useState<Provider | null>(null);
  const [isSubmittingProviderEdit, setIsSubmittingProviderEdit] = useState(false);
  const [providerEditForm, setProviderEditForm] = useState({
    businessName: '',
    email: '',
    phoneNumber: '',
    firstName: '',
    lastName: '',
    address: '',
    yearsOfExperience: '',
  });
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [hasCheckedAuth, setHasCheckedAuth] = useState(false);
  const isRedirectingRef = useRef(false);
  const apiCallsBlockedRef = useRef(false);

  // Logout function
  const handleLogout = () => {
    // Clear any stored tokens/credentials
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    sessionStorage.clear();

    toast.success('Logged out successfully');
    router.push('/login');
  };

  const normalizeStatus = (status?: string) => status?.toString().toUpperCase() || '';
  const isPendingStatus = (status?: string) => {
    const s = normalizeStatus(status);
    return s === 'PENDING' || s === 'INCOMPLETE';
  };
  const isApplicationStatus = (status?: string) => {
    const s = normalizeStatus(status);
    return s === 'PENDING' || s === 'INCOMPLETE' || s === 'REJECTED' || s === 'APPROVED';
  };

  // Calculate stats from actual data
  const stats = {
    totalBookings: bookings.length,
    completed: bookings.filter((b) => normalizeStatus(b.status) === 'COMPLETED').length,
    activeProviders: providers.filter((p) => normalizeStatus(p.status) === 'APPROVED').length,
    pendingApps: providers.filter((p) => isPendingStatus(p.status)).length,
  };

  // Check authentication on mount (only once)
  useEffect(() => {
    if (hasCheckedAuth || isRedirectingRef.current) return; // Prevent multiple checks
    
    // Don't check if already on login page
    if (typeof window !== 'undefined' && window.location.pathname.includes('/login')) {
      return;
    }
    
    const token = localStorage.getItem('token');
    const userData = localStorage.getItem('user');

    if (!token || !userData) {
      setHasCheckedAuth(true);
      apiCallsBlockedRef.current = true;
      isRedirectingRef.current = true;
      // Only show toast if not already redirecting
      if (!window.location.pathname.includes('/login')) {
        // Set flag to prevent login page from redirecting back
        sessionStorage.setItem('auth_redirect', 'true');
        toast.error('Please login to access admin panel');
        window.location.href = '/login';
      }
      return;
    }

    try {
      const user = JSON.parse(userData);
      if (user.role?.toLowerCase() !== 'admin') {
        setHasCheckedAuth(true);
        apiCallsBlockedRef.current = true;
        isRedirectingRef.current = true;
        // Set flag to prevent login page from redirecting back
        sessionStorage.setItem('auth_redirect', 'true');
        toast.error('Access denied. Admin role required.');
        window.location.href = '/login';
        return;
      }
      setIsAuthenticated(true);
      setHasCheckedAuth(true);
    } catch (error) {
      setHasCheckedAuth(true);
      apiCallsBlockedRef.current = true;
      isRedirectingRef.current = true;
      // Set flag to prevent login page from redirecting back
      sessionStorage.setItem('auth_redirect', 'true');
      toast.error('Invalid user data. Please login again.');
      window.location.href = '/login';
      return;
    }
  }, [router, hasCheckedAuth]);

  useEffect(() => {
    if (!isAuthenticated || !hasCheckedAuth || apiCallsBlockedRef.current || isRedirectingRef.current) return;
    
    async function fetchData() {
      // Double check before making API call
      if (apiCallsBlockedRef.current || isRedirectingRef.current) return;
      
      const token = localStorage.getItem('token');
      const userData = localStorage.getItem('user');

      if (!token || !userData) {
        apiCallsBlockedRef.current = true;
        return;
      }

      try {
        setLoading(true);
        const [categoriesRes, servicesRes] = await Promise.all([
          api.get('/categories'),
          api.get('/services'),
        ]);
        setCategories(categoriesRes.data || []);
        setServices(servicesRes.data || []);
      } catch (err: any) {
        console.error('Error loading admin data:', err);
        // If 401, block all future API calls - interceptor will redirect
        if (err?.response?.status === 401) {
          apiCallsBlockedRef.current = true;
          isRedirectingRef.current = true;
        } else if (err?.response?.status !== 401) {
          toast.error(err?.message || 'Failed to load data');
        }
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [isAuthenticated, hasCheckedAuth]);

  const fetchProviders = useCallback(async () => {
    if (!isAuthenticated || !hasCheckedAuth || apiCallsBlockedRef.current || isRedirectingRef.current) return;
    
    // Double check before making API call
    if (apiCallsBlockedRef.current || isRedirectingRef.current) return;
    
    try {
      setProvidersLoading(true);
      const providersRes = await api.get('/provider-registration/all');
      setProviders(providersRes.data || []);
    } catch (err: any) {
      console.error('Error loading providers:', err);
      // If 401, block all future API calls - interceptor will redirect
      if (err?.response?.status === 401) {
        apiCallsBlockedRef.current = true;
        isRedirectingRef.current = true;
      } else if (err?.response?.status !== 401) {
        toast.error(err?.message || 'Failed to load providers');
      }
    } finally {
      setProvidersLoading(false);
    }
  }, [isAuthenticated, hasCheckedAuth]);

  // Fetch providers on mount (for stats) and when providers/applications tab is active
  useEffect(() => {
    if (isAuthenticated && hasCheckedAuth) {
      fetchProviders();
    }
  }, [isAuthenticated, hasCheckedAuth, fetchProviders]);

  useEffect(() => {
    if ((activeTab === 'providers' || activeTab === 'applications') && isAuthenticated && hasCheckedAuth) {
      fetchProviders();
    }
  }, [activeTab, isAuthenticated, hasCheckedAuth, fetchProviders]);

  // Fetch bookings when bookings tab is active or on mount
  useEffect(() => {
    if (!isAuthenticated || !hasCheckedAuth || apiCallsBlockedRef.current || isRedirectingRef.current) return;
    
    async function fetchBookings() {
      // Double check before making API call
      if (apiCallsBlockedRef.current || isRedirectingRef.current) return;
      
      try {
        setBookingsLoading(true);
        const bookingsRes = await api.get('/bookings');
        setBookings(bookingsRes.data || []);
      } catch (err: any) {
        console.error('Error loading bookings:', err);
        // If 401, block all future API calls - interceptor will redirect
        if (err?.response?.status === 401) {
          apiCallsBlockedRef.current = true;
          isRedirectingRef.current = true;
        } else if (err?.response?.status !== 401) {
          toast.error(err?.message || 'Failed to load bookings');
        }
      } finally {
        setBookingsLoading(false);
      }
    }

    fetchBookings();
  }, [isAuthenticated, hasCheckedAuth]);

  // Update provider status
  const handleUpdateProviderStatus = async (providerId: string, newStatus: string, rejectionReason?: string) => {
    try {
      const payload: { status: string; rejectionReason?: string } = { status: newStatus };
      if (rejectionReason) {
        payload.rejectionReason = rejectionReason;
      }
      
      await api.put(`/provider-registration/${providerId}/status`, payload);
      toast.success(`Provider status updated to ${newStatus}`);
      
      // Refresh providers list
      await fetchProviders();
    } catch (err: any) {
      console.error('Error updating provider status:', err);
      const msg = err?.response?.data?.message || err?.message || 'Failed to update provider status';
      toast.error(msg);
    }
  };

  // Handle reject button click - opens modal
  const handleRejectClick = (providerId: string) => {
    setRejectionProviderId(providerId);
    setRejectionReason('');
    setIsRejectionModalOpen(true);
  };

  // Handle rejection confirmation
  const handleConfirmRejection = async () => {
    if (!rejectionProviderId) return;
    
    if (!rejectionReason.trim()) {
      toast.error('Please provide a reason for rejection');
      return;
    }

    try {
      setIsSubmittingRejection(true);
      await handleUpdateProviderStatus(rejectionProviderId, 'REJECTED', rejectionReason.trim());
      setIsRejectionModalOpen(false);
      setRejectionProviderId(null);
      setRejectionReason('');
    } catch (error) {
      // Error already handled in handleUpdateProviderStatus
    } finally {
      setIsSubmittingRejection(false);
    }
  };

  // Handle cancel rejection
  const handleCancelRejection = useCallback(() => {
    setIsRejectionModalOpen(false);
    setRejectionProviderId(null);
    setRejectionReason('');
  }, []);

  // Handle Escape key to close rejection modal
  useEffect(() => {
    if (!isRejectionModalOpen) return;
    
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleCancelRejection();
      }
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [isRejectionModalOpen, handleCancelRejection]);

  // Handle edit provider button click
  const handleEditProvider = (provider: Provider) => {
    const userId = typeof provider.userId === 'object' ? provider.userId : null;
    setEditingProvider(provider);
    setProviderEditForm({
      businessName: provider.businessName || '',
      email: provider.email || userId?.email || '',
      phoneNumber: provider.phoneNumber || userId?.phoneNumber || '',
      firstName: provider.firstName || userId?.firstName || '',
      lastName: provider.lastName || userId?.lastName || '',
      address: provider.address || '',
      yearsOfExperience: provider.yearsOfExperience || '',
    });
    setIsEditProviderModalOpen(true);
  };

  // Handle cancel edit provider
  const handleCancelEditProvider = () => {
    setIsEditProviderModalOpen(false);
    setEditingProvider(null);
    setProviderEditForm({
      businessName: '',
      email: '',
      phoneNumber: '',
      firstName: '',
      lastName: '',
      address: '',
      yearsOfExperience: '',
    });
  };

  // Handle save provider edit
  const handleSaveProviderEdit = async () => {
    if (!editingProvider) return;

    try {
      setIsSubmittingProviderEdit(true);
      await api.put(`/provider-registration/${editingProvider._id}`, providerEditForm);
      toast.success('Provider updated successfully');
      handleCancelEditProvider();
      await fetchProviders();
    } catch (err: any) {
      console.error('Error updating provider:', err);
      const msg = err?.response?.data?.message || err?.message || 'Failed to update provider';
      toast.error(msg);
    } finally {
      setIsSubmittingProviderEdit(false);
    }
  };

  // Handle Escape key to close edit provider modal
  useEffect(() => {
    if (!isEditProviderModalOpen) return;
    
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleCancelEditProvider();
      }
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [isEditProviderModalOpen]);

  const filteredServices = services.filter((service) => {
    const query = searchQuery.toLowerCase();
    const catName =
      typeof service.categoryId === 'object' && service.categoryId !== null
        ? (service.categoryId as Category)?.name?.toLowerCase() || ''
        : categories.find((c) => c._id === service.categoryId)?.name?.toLowerCase() || '';
    return (
      service.name.toLowerCase().includes(query) ||
      (typeof service.description === 'string' &&
        service.description.toLowerCase().includes(query)) ||
      catName.includes(query)
    );
  });

  const handleOpenModal = () => {
    setFormErrors({});
    setIsEditMode(false);
    setEditingServiceId(null);
    setNewService({
      name: '',
      categoryId: '',
      price: '',
      duration: '',
      description: '',
    });
    setIsModalOpen(true);
  };

  const handleEditService = (service: ServiceItem) => {
    const categoryId =
      typeof service.categoryId === 'object' && service.categoryId !== null
        ? (service.categoryId as Category)._id
        : (service.categoryId as string);

    setFormErrors({});
    setIsEditMode(true);
    setEditingServiceId(service._id);
    setNewService({
      name: service.name || '',
      categoryId: categoryId || '',
      price: service.price?.toString() || '',
      duration: service.duration || '',
      description: service.description || '',
    });
    setIsModalOpen(true);
  };

  const handleDeleteService = async (serviceId: string) => {
    if (!confirm('Are you sure you want to delete this service? This action cannot be undone.')) {
      return;
    }

    try {
      setIsDeleting(true);
      setDeleteConfirmId(serviceId);
      await api.delete(`/services/${serviceId}`);
      toast.success('Service deleted successfully');

      // Refresh services list
      const res = await api.get('/services');
      setServices(res.data || []);
    } catch (err: any) {
      console.error('Error deleting service:', err);
      const msg = err?.response?.data?.message || err?.message || 'Failed to delete service';
      toast.error(msg);
    } finally {
      setIsDeleting(false);
      setDeleteConfirmId(null);
    }
  };

  const handleAddService = async () => {
    const errors: { name?: string; categoryId?: string } = {};
    if (!newService.name.trim()) errors.name = 'Service name is required';
    if (!newService.categoryId) errors.categoryId = 'Category is required';
    setFormErrors(errors);
    if (Object.keys(errors).length > 0) return;

    try {
      setIsSubmitting(true);
      const payload = {
        name: newService.name,
        categoryId: newService.categoryId,
        price: newService.price ? Number(newService.price) : undefined,
        duration: newService.duration || undefined,
        description: newService.description || undefined,
      };

      if (isEditMode && editingServiceId) {
        // Update existing service
        await api.put(`/services/${editingServiceId}`, payload);
        toast.success('Service updated successfully');
      } else {
        // Create new service
        await api.post('/services', payload);
        toast.success('Service added successfully');
      }

      setIsModalOpen(false);
      setIsEditMode(false);
      setEditingServiceId(null);

      // Refresh services list
      const res = await api.get('/services');
      setServices(res.data || []);
    } catch (err: any) {
      console.error('Error saving service:', err);
      const msg = err?.response?.data?.message || err?.message || 'Failed to save service';
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Early return if redirecting or not authenticated
  if (isRedirectingRef.current || (hasCheckedAuth && !isAuthenticated)) {
    return null; // Don't render anything while redirecting
  }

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
              <div className="grid grid-cols-2 gap-1">
                <div className="w-2.5 h-2.5 bg-white rounded"></div>
                <div className="w-2.5 h-2.5 bg-white rounded"></div>
                <div className="w-2.5 h-2.5 bg-white rounded"></div>
                <div className="w-2.5 h-2.5 bg-white rounded"></div>
              </div>
            </div>
            <h1 className="text-2xl font-black text-white"></h1>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="flex items-center gap-2 px-5 py-2.5 bg-white/10 backdrop-blur-sm border border-white/20 rounded-xl hover:bg-white/20 transition-all duration-300 font-semibold"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"
                />
              </svg>
              <span>Main Site</span>
            </Link>
            <Link
              href="/admin/profile"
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
              onClick={handleLogout}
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
        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
          {/* Total Bookings */}
          <div className="group bg-white rounded-2xl border-2 border-gray-200 p-6 shadow-lg hover:border-blue-400 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-2">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-gray-600 mb-2">Total Bookings</p>
                <p className="text-4xl md:text-5xl font-black bg-gradient-to-r from-blue-500 to-cyan-500 bg-clip-text text-transparent">{stats.totalBookings}</p>
              </div>
              <div className="w-16 h-16 bg-gradient-to-br from-blue-100 to-cyan-100 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform shadow-lg">
                <svg
                  className="w-8 h-8 text-blue-600"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                  />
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
                <svg
                  className="w-8 h-8 text-green-600"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              </div>
            </div>
          </div>

          {/* Active Providers */}
          <div className="group bg-white rounded-2xl border-2 border-gray-200 p-6 shadow-lg hover:border-purple-400 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-2">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-gray-600 mb-2">Active Providers</p>
                <p className="text-4xl md:text-5xl font-black bg-gradient-to-r from-purple-500 to-pink-500 bg-clip-text text-transparent">{stats.activeProviders}</p>
              </div>
              <div className="w-16 h-16 bg-gradient-to-br from-purple-100 to-pink-100 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform shadow-lg">
                <svg
                  className="w-8 h-8 text-purple-600"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
                  />
                </svg>
              </div>
            </div>
          </div>

          {/* Pending Apps */}
          <div className="group bg-white rounded-2xl border-2 border-gray-200 p-6 shadow-lg hover:border-orange-400 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-2">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-gray-600 mb-2">Pending Apps</p>
                <p className="text-4xl md:text-5xl font-black bg-gradient-to-r from-orange-500 to-red-500 bg-clip-text text-transparent">{stats.pendingApps}</p>
              </div>
              <div className="w-16 h-16 bg-gradient-to-br from-orange-100 to-red-100 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform shadow-lg">
                <svg
                  className="w-8 h-8 text-orange-600"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 4v16m8-8H4"
                  />
                </svg>
              </div>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="bg-white rounded-lg border border-gray-200 mb-6 overflow-hidden">
          <div className="flex border-b border-gray-200">
            <button
              onClick={() => setActiveTab('services')}
              className={`flex-1 px-6 py-4 font-semibold text-sm transition-colors ${
                activeTab === 'services'
                  ? 'bg-black text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-50'
              }`}
            >
              Services
            </button>
            <button
              onClick={() => setActiveTab('bookings')}
              className={`flex-1 px-6 py-4 font-semibold text-sm transition-colors ${
                activeTab === 'bookings'
                  ? 'bg-black text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-50'
              }`}
            >
              Bookings
            </button>
            <button
              onClick={() => setActiveTab('providers')}
              className={`flex-1 px-6 py-4 font-semibold text-sm transition-colors ${
                activeTab === 'providers'
                  ? 'bg-black text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-50'
              }`}
            >
              Providers
            </button>
            <button
              onClick={() => setActiveTab('applications')}
              className={`flex-1 px-6 py-4 font-semibold text-sm transition-colors relative ${
                activeTab === 'applications'
                  ? 'bg-black text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-50'
              }`}
            >
              Applications
              {stats.pendingApps > 0 && (
                <span className="absolute top-2 right-4 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
                  {stats.pendingApps}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Main Content Area */}
        {activeTab === 'services' && (
          <div className="bg-white rounded-lg border border-gray-200 shadow-sm">
            {/* Search and Add Button */}
            <div className="p-6 border-b border-gray-200 flex flex-col sm:flex-row justify-between items-center gap-4">
              <div className="relative flex-1 max-w-md">
                <svg
                  className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                  />
                </svg>
                <input
                  type="text"
                  placeholder="Search services..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent"
                />
              </div>
              <button
                onClick={handleOpenModal}
                className="flex items-center gap-2 px-4 py-2 bg-black text-white rounded-lg font-semibold hover:bg-gray-800 transition-colors"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 4v16m8-8H4"
                  />
                </svg>
                Add Service
              </button>
            </div>

            {/* Services Table */}
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                      Service
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                      Category
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                      Price
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                      Rating
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {loading ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-8 text-center text-gray-500">
                        Loading services...
                      </td>
                    </tr>
                  ) : filteredServices.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-8 text-center text-gray-500">
                        No services found
                      </td>
                    </tr>
                  ) : (
                    filteredServices.map((service) => {
                      const cat =
                        typeof service.categoryId === 'object' && service.categoryId !== null
                          ? (service.categoryId as Category)
                          : categories.find((c) => c._id === service.categoryId) || null;
                      const categoryName = cat?.name ?? 'Unassigned';
                      const displayPrice =
                        typeof service.price === 'number' ? `€${service.price}` : '—';
                      const displayRating =
                        typeof service.rating === 'number' ? service.rating.toFixed(1) : '—';

                      return (
                        <tr key={service._id} className="hover:bg-gray-50 transition-colors">
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="text-sm font-medium text-gray-900">{service.name}</div>
                            <div className="text-xs text-gray-500">
                              {service.description || 'No description'}
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                              {categoryName}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {displayPrice}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {displayRating}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                            <div className="flex items-center gap-4">
                              <button
                                onClick={() => handleEditService(service)}
                                className="text-gray-600 hover:text-gray-900 transition-colors"
                                title="Edit service"
                              >
                                <svg
                                  className="w-5 h-5"
                                  fill="none"
                                  stroke="currentColor"
                                  viewBox="0 0 24 24"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                                  />
                                </svg>
                              </button>
                              <button
                                onClick={() => handleDeleteService(service._id)}
                                disabled={isDeleting && deleteConfirmId === service._id}
                                className="text-red-600 hover:text-red-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                title="Delete service"
                              >
                                {isDeleting && deleteConfirmId === service._id ? (
                                  <div className="w-5 h-5 border-2 border-red-600 border-t-transparent rounded-full animate-spin"></div>
                                ) : (
                                  <svg
                                    className="w-5 h-5"
                                    fill="none"
                                    stroke="currentColor"
                                    viewBox="0 0 24 24"
                                  >
                                    <path
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      strokeWidth={2}
                                      d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                                    />
                                  </svg>
                                )}
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Providers Tab */}
        {activeTab === 'providers' && (
          <div className="bg-white rounded-lg border border-gray-200 shadow-sm">
            {providersLoading ? (
              <div className="p-12 text-center">
                <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
                <p className="text-gray-500 text-sm mt-4">Loading providers...</p>
              </div>
            ) : providers.length === 0 ? (
              <div className="p-12 text-center">
                <p className="text-gray-500 text-lg">No providers found.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 p-6">
                {providers.map((provider) => {
                  const status = normalizeStatus(provider.status);
                  const providerName = provider.businessName || 
                    `${provider.firstName || ''} ${provider.lastName || ''}`.trim() || 
                    'Provider';
                  const userId = typeof provider.userId === 'object' ? provider.userId : null;
                  const email = provider.email || userId?.email || 'No email';
                  const phone = provider.phoneNumber || userId?.phoneNumber || 'No phone';
                  const firstName = provider.firstName || userId?.firstName || '';
                  const lastName = provider.lastName || userId?.lastName || '';
                  const initials = firstName && lastName 
                    ? `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase()
                    : providerName.charAt(0).toUpperCase();
                  const isActive = status === 'APPROVED';
                  const rating = provider.rating ?? 0;
                  const jobsDone = provider.jobsDone ?? 0;

                  return (
                    <div key={provider._id} className="border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow">
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center gap-4">
                          <div className="w-16 h-16 bg-gray-200 rounded-lg flex items-center justify-center text-xl font-bold text-gray-600">
                            {initials}
                          </div>
                          <div>
                            <h3 className="font-bold text-gray-900 text-lg">{providerName}</h3>
                            <p className="text-sm text-gray-600">{email}</p>
                          </div>
                        </div>
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-semibold ${
                            isActive
                              ? 'bg-green-100 text-green-800'
                              : 'bg-red-100 text-red-800'
                          }`}
                        >
                          {isActive ? 'Active' : 'Inactive'}
                        </span>
                      </div>

                      <div className="space-y-2 mb-4">
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-600">Phone</span>
                          <span className="text-gray-900 font-medium">{phone}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-600">Rating</span>
                          <span className="text-gray-900 font-medium">
                            {rating > 0 ? `★ ${rating.toFixed(1)}` : '—'}
                          </span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-600">Completed Jobs</span>
                          <span className="text-gray-900 font-medium">{jobsDone}</span>
                        </div>
                      </div>

                      <div className="flex gap-3 pt-4 border-t border-gray-200">
                        <button
                          onClick={() => handleEditProvider(provider)}
                          className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 font-medium hover:bg-gray-50 transition-colors"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => {
                            if (isActive) {
                              // If currently approved, show rejection modal
                              handleRejectClick(provider._id);
                            } else {
                              // If not approved, directly approve
                              handleUpdateProviderStatus(provider._id, 'APPROVED');
                            }
                          }}
                          className={`flex-1 px-4 py-2 rounded-lg font-medium transition-colors ${
                            isActive
                              ? 'bg-red-600 text-white hover:bg-red-700'
                              : 'bg-green-600 text-white hover:bg-green-700'
                          }`}
                        >
                          {isActive ? 'Deactivate' : 'Activate'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Bookings Tab */}
        {activeTab === 'bookings' && (
          <div className="bg-white rounded-lg border border-gray-200 shadow-sm">
            {bookingsLoading ? (
              <div className="p-12 text-center">
                <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
                <p className="text-gray-500 text-sm mt-4">Loading bookings...</p>
              </div>
            ) : bookings.length === 0 ? (
              <div className="p-12 text-center">
                <p className="text-gray-500 text-lg">No bookings found.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                        ID
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                        Service
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                        Customer
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                        Date
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                        Status
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                        Amount
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {bookings.map((booking) => {
                      const serviceName = typeof booking.serviceId === 'object' ? booking.serviceId?.name : 'Unknown Service';
                      const customerName = booking.customerName;
                      const bookingDate = new Date(booking.bookingDate).toLocaleDateString('en-GB', {
                        year: 'numeric',
                        month: '2-digit',
                        day: '2-digit',
                      });
                      const bookingId = booking.bookingId || booking._id.substring(0, 8).toUpperCase();
                      const amount = booking.amount || 0;

                      const getStatusColor = (status: string) => {
                        switch (status) {
                          case 'PENDING':
                            return 'bg-amber-100 text-amber-800';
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

                      return (
                        <tr key={booking._id} className="hover:bg-gray-50">
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                            {bookingId}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {serviceName}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {customerName}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {bookingDate}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span
                              className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusColor(booking.status)}`}
                            >
                              {booking.status}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                            €{amount.toFixed(2)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Applications Tab (All Applications) */}
        {activeTab === 'applications' && (
          <div className="bg-white rounded-lg border border-gray-200 shadow-sm">
            {providersLoading ? (
              <div className="p-12 text-center">
                <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
                <p className="text-gray-500 text-sm mt-4">Loading applications...</p>
              </div>
            ) : providers.length === 0 ? (
              <div className="p-12 text-center">
                <p className="text-gray-500 text-lg">No applications.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 p-6">
            {providers
              .sort((a, b) => {
                // Sort by status: PENDING/INCOMPLETE first, then REJECTED, then APPROVED
                const statusOrder: { [key: string]: number } = {
                  'PENDING': 1,
                  'INCOMPLETE': 1,
                  'REJECTED': 2,
                  'APPROVED': 3,
                };
                const aStatus = normalizeStatus(a.status);
                const bStatus = normalizeStatus(b.status);
                const aOrder = statusOrder[aStatus] || 4;
                const bOrder = statusOrder[bStatus] || 4;
                if (aOrder !== bOrder) return aOrder - bOrder;
                // If same status, sort by date (newest first)
                const aDate = a.createdAt ? new Date(a.createdAt).getTime() : 0;
                const bDate = b.createdAt ? new Date(b.createdAt).getTime() : 0;
                return bDate - aDate;
              })
              .map((provider) => {
                const providerName =
                  provider.businessName ||
                  `${provider.firstName || ''} ${provider.lastName || ''}`.trim() ||
                  'Provider';
                const userId = typeof provider.userId === 'object' ? provider.userId : null;
                const email = provider.email || userId?.email || 'No email';
                const phone = provider.phoneNumber || userId?.phoneNumber || 'No phone';
                const experience = provider.yearsOfExperience || 'N/A';
                const address = provider.address || 'N/A';
                const services =
                  Array.isArray(provider.selectedServices) && provider.selectedServices.length > 0
                    ? provider.selectedServices
                        .map((s: any) => (typeof s === 'object' ? s.name : 'Service'))
                        .filter(Boolean)
                    : ['Not provided'];
                const appliedDate = provider.createdAt
                  ? new Date(provider.createdAt).toLocaleDateString('en-GB')
                  : 'N/A';
                const initials = providerName
                  .split(' ')
                  .filter(Boolean)
                  .map((p) => p.charAt(0).toUpperCase())
                  .join('')
                  .slice(0, 2) || 'P';
                
                // Debug: Log rejected providers to check rejectionReason
                if (normalizeStatus(provider.status) === 'REJECTED') {
                  console.log('Rejected Provider:', {
                    id: provider._id,
                    name: providerName,
                    status: provider.status,
                    rejectionReason: provider.rejectionReason,
                  });
                }

                return (
                  <div
                    key={provider._id}
                    className="border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow bg-white"
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-black text-white flex items-center justify-center font-semibold">
                          {initials}
                        </div>
                        <div>
                          <h3 className="font-bold text-gray-900 text-lg leading-tight">{providerName}</h3>
                          <p className="text-xs text-gray-500">Applied: {appliedDate}</p>
                        </div>
                      </div>
                      {normalizeStatus(provider.status) === 'REJECTED' ? (
                        <span className="px-3 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-800 border border-red-200">
                          Rejected
                        </span>
                      ) : normalizeStatus(provider.status) === 'APPROVED' ? (
                        <span className="px-3 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-800 border border-green-200">
                          Approved
                        </span>
                      ) : (
                        <span className="px-3 py-1 rounded-full text-xs font-semibold bg-orange-100 text-orange-800 border border-orange-200">
                          Pending
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-gray-700 border border-gray-100 rounded-md p-4 bg-gray-50">
                      <div className="space-y-2">
                        <div className="flex items-start gap-2">
                          <span className="font-semibold">Email:</span>
                          <span className="text-gray-800 break-all">{email}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold">Phone:</span>
                          <span className="text-gray-800 break-words">{phone}</span>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold">Experience:</span>
                          <span className="text-gray-800">{experience}</span>
                        </div>
                        <div className="flex items-start gap-2">
                          <span className="font-semibold">Address:</span>
                          <span className="text-gray-800 break-words">{address}</span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-3">
                      <span className="font-semibold text-sm text-gray-800">Services:</span>
                      <div className="flex flex-wrap gap-2 mt-1">
                        {services.map((srv, idx) => (
                          <span
                            key={`${provider._id}-service-${idx}`}
                            className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800"
                          >
                            {srv}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Rejection Reason Box - Show only if rejected */}
                    {normalizeStatus(provider.status) === 'REJECTED' && (
                      <div className="mt-4 p-4 border-2 border-red-300 rounded-lg bg-red-50">
                        <div className="font-bold text-sm text-red-900 mb-2">REJECTION REASON:</div>
                        <p className="text-sm text-red-800 leading-relaxed whitespace-pre-wrap">
                          {provider.rejectionReason || 'Your application did not meet our requirements.'}
                        </p>
                      </div>
                    )}

                    {/* Action Buttons - Show only for pending/incomplete applications */}
                    {(normalizeStatus(provider.status) === 'PENDING' || normalizeStatus(provider.status) === 'INCOMPLETE') && (
                      <div className="flex gap-3 pt-4 border-t border-gray-200 mt-4">
                        <button
                          onClick={() => handleUpdateProviderStatus(provider._id, 'APPROVED')}
                          className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 transition-colors"
                        >
                          Approve
                        </button>
                        <button
                          onClick={() => handleRejectClick(provider._id)}
                          className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg font-medium hover:bg-red-700 transition-colors"
                        >
                          Reject
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Add Service Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 px-4 py-8 overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl relative my-8 transform transition-all">
            {/* Header with gradient */}
            <div className="relative bg-gradient-to-r from-slate-900 via-gray-900 to-black rounded-t-3xl p-6 overflow-hidden">
              {/* Background decoration */}
              <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px] opacity-20"></div>
              <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/10 rounded-full blur-3xl"></div>
              
              <div className="relative z-10 flex items-center justify-between">
                <div>
                  <h2 className="text-2xl md:text-3xl font-black text-white mb-1">
                    {isEditMode ? (
                      <>
                        Edit <span className="bg-gradient-to-r from-amber-400 via-orange-400 to-pink-400 bg-clip-text text-transparent">Service</span>
                      </>
                    ) : (
                      <>
                        Add New <span className="bg-gradient-to-r from-amber-400 via-orange-400 to-pink-400 bg-clip-text text-transparent">Service</span>
                      </>
                    )}
                  </h2>
                  <p className="text-gray-300 text-sm">
                    {isEditMode ? 'Update service details' : 'Create a new service for your platform'}
                  </p>
                </div>
                <button
                  onClick={() => {
                    setIsModalOpen(false);
                    setIsEditMode(false);
                    setEditingServiceId(null);
                    setFormErrors({});
                  }}
                  className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 backdrop-blur-sm text-white flex items-center justify-center transition-all duration-300 hover:scale-110 hover:rotate-90"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>

            {/* Form Content */}
            <div className="p-6 md:p-8 space-y-6 bg-gradient-to-b from-white to-gray-50">
              {/* Service Name */}
              <div className="space-y-2">
                <label className="text-sm font-bold text-gray-900 flex items-center gap-2">
                  <span className="w-1.5 h-1.5 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full"></span>
                  Service Name
                </label>
                <input
                  type="text"
                  value={newService.name}
                  onChange={(e) => setNewService({ ...newService, name: e.target.value })}
                  className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent transition-all bg-white font-medium hover:border-gray-300"
                  placeholder="e.g., Deep Home Cleaning"
                />
                {formErrors.name && (
                  <p className="text-sm text-red-600 font-semibold flex items-center gap-1">
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                    </svg>
                    {formErrors.name}
                  </p>
                )}
              </div>

              {/* Category */}
              <div className="space-y-2">
                <label className="text-sm font-bold text-gray-900 flex items-center gap-2">
                  <span className="w-1.5 h-1.5 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full"></span>
                  Category
                </label>
                <select
                  value={newService.categoryId}
                  onChange={(e) => setNewService({ ...newService, categoryId: e.target.value })}
                  className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent transition-all bg-white font-medium hover:border-gray-300 appearance-none cursor-pointer"
                >
                  <option value="">Select category</option>
                  {categories.map((cat) => (
                    <option key={cat._id} value={cat._id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
                {formErrors.categoryId && (
                  <p className="text-sm text-red-600 font-semibold flex items-center gap-1">
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                    </svg>
                    {formErrors.categoryId}
                  </p>
                )}
              </div>

              {/* Price */}
              <div className="space-y-2">
                <label className="text-sm font-bold text-gray-900 flex items-center gap-2">
                  <span className="w-1.5 h-1.5 bg-gradient-to-r from-green-500 to-emerald-500 rounded-full"></span>
                  Price (€)
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-500 font-bold">€</span>
                  <input
                    type="number"
                    min="0"
                    value={newService.price}
                    onChange={(e) => setNewService({ ...newService, price: e.target.value })}
                    className="w-full border-2 border-gray-200 rounded-xl pl-10 pr-4 py-3 focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent transition-all bg-white font-medium hover:border-gray-300"
                    placeholder="4000"
                  />
                </div>
              </div>

              {/* Duration */}
              <div className="space-y-2">
                <label className="text-sm font-bold text-gray-900 flex items-center gap-2">
                  <span className="w-1.5 h-1.5 bg-gradient-to-r from-cyan-500 to-blue-500 rounded-full"></span>
                  Duration
                </label>
                <input
                  type="text"
                  value={newService.duration}
                  onChange={(e) => setNewService({ ...newService, duration: e.target.value })}
                  className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent transition-all bg-white font-medium hover:border-gray-300"
                  placeholder="e.g., 4-6 hours"
                />
              </div>

              {/* Description */}
              <div className="space-y-2">
                <label className="text-sm font-bold text-gray-900 flex items-center gap-2">
                  <span className="w-1.5 h-1.5 bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full"></span>
                  Description
                </label>
                <textarea
                  value={newService.description}
                  onChange={(e) => setNewService({ ...newService, description: e.target.value })}
                  rows={4}
                  className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent transition-all bg-white font-medium hover:border-gray-300 resize-none"
                  placeholder="Full home deep cleaning with kitchen and bathrooms"
                />
              </div>

              {/* Submit Button */}
              <button
                onClick={handleAddService}
                disabled={isSubmitting}
                className={`group relative w-full py-4 px-6 rounded-xl font-black text-white text-lg overflow-hidden transition-all duration-300 transform ${
                  isSubmitting
                    ? 'bg-gray-400 cursor-not-allowed'
                    : 'bg-gradient-to-r from-gray-900 to-black hover:shadow-2xl hover:scale-[1.02]'
                }`}
              >
                {!isSubmitting && (
                  <span className="absolute inset-0 bg-gradient-to-r from-blue-600 to-purple-600 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></span>
                )}
                <span className="relative z-10 flex items-center justify-center gap-2">
                  {isSubmitting ? (
                    <>
                      <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      <span>{isEditMode ? 'Updating...' : 'Saving...'}</span>
                    </>
                  ) : (
                    <>
                      {isEditMode ? (
                        <>
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                          </svg>
                          Update Service
                        </>
                      ) : (
                        <>
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                          </svg>
                          Create Service
                        </>
                      )}
                    </>
                  )}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Rejection Reason Modal */}
      {isRejectionModalOpen && (
        <div 
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={handleCancelRejection}
        >
          <div 
            className="bg-white rounded-2xl shadow-2xl max-w-md w-full border-2 border-gray-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-red-600 to-red-700 px-6 py-4">
              <h3 className="text-xl font-black text-white flex items-center gap-2">
                Reject Provider Application
              </h3>
            </div>

            {/* Modal Body */}
            <div className="p-6">
              <p className="text-gray-700 font-semibold mb-4">
                Please provide a reason for rejecting this provider application. This reason will be sent to the provider via email.
              </p>
              
              <div className="space-y-2">
                <label className="text-sm font-bold text-gray-900 flex items-center gap-2">
                  <span className="w-1.5 h-1.5 bg-red-500 rounded-full"></span>
                  Rejection Reason <span className="text-red-500">*</span>
                </label>
                <textarea
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  rows={5}
                  className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all bg-white font-medium hover:border-gray-300 resize-none"
                  placeholder="Please provide a detailed reason for rejection..."
                />
                <p className="text-xs text-gray-500 mt-1">
                  This message will be included in the rejection email sent to the provider.
                </p>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 flex gap-3">
              <button
                onClick={handleCancelRejection}
                disabled={isSubmittingRejection}
                className="flex-1 px-4 py-2.5 bg-gray-200 text-gray-700 rounded-xl font-semibold hover:bg-gray-300 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmRejection}
                disabled={isSubmittingRejection || !rejectionReason.trim()}
                className="flex-1 px-4 py-2.5 bg-gradient-to-r from-red-600 to-red-700 text-white rounded-xl font-semibold hover:shadow-lg transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSubmittingRejection ? 'Rejecting...' : 'Confirm Rejection'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Provider Modal */}
      {isEditProviderModalOpen && editingProvider && (
        <div 
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={handleCancelEditProvider}
        >
          <div 
            className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full border-2 border-gray-200 overflow-hidden max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-gray-900 to-black px-6 py-4 sticky top-0 z-10">
              <h3 className="text-xl font-black text-white flex items-center gap-2">
                Edit Provider Information
              </h3>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-bold text-gray-900 flex items-center gap-2">
                    <span className="w-1.5 h-1.5 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-full"></span>
                    Business Name
                  </label>
                  <input
                    type="text"
                    value={providerEditForm.businessName}
                    onChange={(e) => setProviderEditForm({ ...providerEditForm, businessName: e.target.value })}
                    className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent transition-all bg-white font-medium hover:border-gray-300"
                    placeholder="Business Name"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-bold text-gray-900 flex items-center gap-2">
                    <span className="w-1.5 h-1.5 bg-gradient-to-r from-green-500 to-emerald-500 rounded-full"></span>
                    Email
                  </label>
                  <input
                    type="email"
                    value={providerEditForm.email}
                    onChange={(e) => setProviderEditForm({ ...providerEditForm, email: e.target.value })}
                    className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent transition-all bg-white font-medium hover:border-gray-300"
                    placeholder="Email"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-bold text-gray-900 flex items-center gap-2">
                    <span className="w-1.5 h-1.5 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full"></span>
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    value={providerEditForm.phoneNumber}
                    onChange={(e) => setProviderEditForm({ ...providerEditForm, phoneNumber: e.target.value })}
                    className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent transition-all bg-white font-medium hover:border-gray-300"
                    placeholder="Phone Number"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-bold text-gray-900 flex items-center gap-2">
                    <span className="w-1.5 h-1.5 bg-gradient-to-r from-amber-500 to-orange-500 rounded-full"></span>
                    First Name
                  </label>
                  <input
                    type="text"
                    value={providerEditForm.firstName}
                    onChange={(e) => setProviderEditForm({ ...providerEditForm, firstName: e.target.value })}
                    className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent transition-all bg-white font-medium hover:border-gray-300"
                    placeholder="First Name"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-bold text-gray-900 flex items-center gap-2">
                    <span className="w-1.5 h-1.5 bg-gradient-to-r from-red-500 to-rose-500 rounded-full"></span>
                    Last Name
                  </label>
                  <input
                    type="text"
                    value={providerEditForm.lastName}
                    onChange={(e) => setProviderEditForm({ ...providerEditForm, lastName: e.target.value })}
                    className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent transition-all bg-white font-medium hover:border-gray-300"
                    placeholder="Last Name"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-bold text-gray-900 flex items-center gap-2">
                    <span className="w-1.5 h-1.5 bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full"></span>
                    Years of Experience
                  </label>
                  <input
                    type="text"
                    value={providerEditForm.yearsOfExperience}
                    onChange={(e) => setProviderEditForm({ ...providerEditForm, yearsOfExperience: e.target.value })}
                    className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent transition-all bg-white font-medium hover:border-gray-300"
                    placeholder="e.g., 5 years"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-bold text-gray-900 flex items-center gap-2">
                  <span className="w-1.5 h-1.5 bg-gradient-to-r from-teal-500 to-cyan-500 rounded-full"></span>
                  Address
                </label>
                <textarea
                  value={providerEditForm.address}
                  onChange={(e) => setProviderEditForm({ ...providerEditForm, address: e.target.value })}
                  rows={3}
                  className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent transition-all bg-white font-medium hover:border-gray-300 resize-none"
                  placeholder="Business Address"
                />
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 flex gap-3 sticky bottom-0">
              <button
                onClick={handleCancelEditProvider}
                disabled={isSubmittingProviderEdit}
                className="flex-1 px-4 py-2.5 bg-gray-200 text-gray-700 rounded-xl font-semibold hover:bg-gray-300 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveProviderEdit}
                disabled={isSubmittingProviderEdit}
                className="flex-1 px-4 py-2.5 bg-gradient-to-r from-gray-900 to-black text-white rounded-xl font-semibold hover:shadow-lg transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSubmittingProviderEdit ? (
                  <span className="flex items-center justify-center gap-2">
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    Saving...
                  </span>
                ) : (
                  'Save Changes'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
