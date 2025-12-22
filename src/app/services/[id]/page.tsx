'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { loadStripe } from '@stripe/stripe-js';
import { Elements, PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js';
import { api } from '@/api';
import { STRIPE_PUBLISHABLE_KEY } from '@/config';
import toast from 'react-hot-toast';

const stripePromise = loadStripe(STRIPE_PUBLISHABLE_KEY);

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
}

interface Review {
  _id: string;
  userId: string | { _id: string; firstName?: string; lastName?: string; email?: string };
  serviceId: string;
  rating: number;
  review?: string;
  createdAt: string;
}

interface RatingDistribution {
  5: number;
  4: number;
  3: number;
  2: number;
  1: number;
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
  rating?: number;
  jobsDone?: number;
  distance?: number | null;
}

// Stripe Payment Form Component
function StripePaymentForm({ 
  clientSecret, 
  paymentIntentId,
  onSuccess,
  onCancel 
}: { 
  clientSecret: string; 
  paymentIntentId: string | null;
  onSuccess: () => void;
  onCancel: () => void;
}) {
  const stripe = useStripe();
  const elements = useElements();
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!stripe || !elements) {
      return;
    }

    setIsProcessing(true);
    setErrorMessage(null);

    try {
      const { error, paymentIntent } = await stripe.confirmPayment({
        elements,
        confirmParams: {
          return_url: window.location.href,
        },
        redirect: 'if_required',
      });

      if (error) {
        setErrorMessage(error.message || 'Payment failed');
        setIsProcessing(false);
      } else if (paymentIntent && paymentIntent.status === 'succeeded') {
        toast.success('Payment successful!');
        onSuccess();
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'An error occurred');
      setIsProcessing(false);
    }
  };

  if (!clientSecret) {
    return null;
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="bg-white border-2 border-gray-200 rounded-lg p-4">
        <PaymentElement />
      </div>
      
      {errorMessage && (
        <div className="bg-red-50 border-2 border-red-200 rounded-lg p-3">
          <p className="text-sm text-red-600">{errorMessage}</p>
        </div>
      )}

      <div className="flex gap-3">
        <button
          type="button"
          onClick={onCancel}
          disabled={isProcessing}
          className="flex-1 px-4 py-3 border-2 border-gray-300 rounded-lg text-gray-700 font-semibold hover:bg-gray-50 transition-colors disabled:opacity-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={!stripe || isProcessing}
          className="flex-1 px-4 py-3 bg-black text-white rounded-lg font-semibold hover:bg-gray-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isProcessing ? 'Processing...' : `Pay Now`}
        </button>
      </div>
    </form>
  );
}

export default function ServiceDetailPage() {
  const params = useParams();
  const serviceId = params.id as string;
  const [service, setService] = useState<Service | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [providers, setProviders] = useState<Provider[]>([]);
  const [loading, setLoading] = useState(true);
  const [providersLoading, setProvidersLoading] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [selectedRating, setSelectedRating] = useState<number>(0);
  const [reviewText, setReviewText] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [userReview, setUserReview] = useState<Review | null>(null);
  const [ratingDistribution, setRatingDistribution] = useState<RatingDistribution>({
    5: 0,
    4: 0,
    3: 0,
    2: 0,
    1: 0,
  });
  
  // Booking flow state
  const [selectedProvider, setSelectedProvider] = useState<Provider | null>(null);
  const [bookingStep, setBookingStep] = useState<1 | 2 | 3>(1);
  const [bookingData, setBookingData] = useState({
    date: '',
    time: '',
    fullName: '',
    phoneNumber: '',
    email: '',
    address: '',
  });
  const [isSubmittingBooking, setIsSubmittingBooking] = useState(false);
  const [paymentClientSecret, setPaymentClientSecret] = useState<string | null>(null);
  const [paymentIntentId, setPaymentIntentId] = useState<string | null>(null);
  const [showStripePayment, setShowStripePayment] = useState(false);
  const [unavailableSlots, setUnavailableSlots] = useState<Set<string>>(new Set());
  const [checkingSlot, setCheckingSlot] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string>('');

  // Check if a time slot is available
  const checkSlotAvailability = async (date: string, time: string) => {
    if (!selectedProvider || !date || !time) {
      return false;
    }

    try {
      const response = await api.post('/bookings/check-slot', {
        providerId: selectedProvider._id,
        bookingDate: date,
        bookingTime: time,
      });

      return response.data.available;
    } catch (error: any) {
      console.error('Error checking slot availability:', error);
      return false;
    }
  };

  // Validate email format
  const validateEmail = (email: string): boolean => {
    if (!email) return true; // Email is optional, so empty is valid
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  // Validate date and time
  const validateDateTime = (date: string, time: string): { valid: boolean; message?: string } => {
    // If only validating date (time is empty), just check the date
    if (date && !time) {
      const selectedDate = new Date(date);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      selectedDate.setHours(0, 0, 0, 0);

      if (selectedDate < today) {
        return { valid: false, message: 'Cannot book services for past dates. Please select today or a future date.' };
      }
      return { valid: true };
    }

    // If both date and time are required (for final validation)
    if (!date || !time) {
      return { valid: false, message: 'Please select both date and time' };
    }

    // Check if date is in the past
    const selectedDate = new Date(date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    selectedDate.setHours(0, 0, 0, 0);

    if (selectedDate < today) {
      return { valid: false, message: 'Cannot book services for past dates. Please select today or a future date.' };
    }

    // If booking is for today, check if time is in the past
    const now = new Date();
    if (selectedDate.getTime() === today.getTime()) {
      const timeRegex = /(\d+):(\d+)\s*(AM|PM)/i;
      const match = time.match(timeRegex);
      
      if (match) {
        let hours = parseInt(match[1], 10);
        const minutes = parseInt(match[2], 10);
        const period = match[3].toUpperCase();

        if (period === 'PM' && hours !== 12) {
          hours += 12;
        } else if (period === 'AM' && hours === 12) {
          hours = 0;
        }

        const selectedTime = new Date();
        selectedTime.setHours(hours, minutes, 0, 0);

        if (selectedTime <= now) {
          return { valid: false, message: 'Cannot book services for past time slots. Please select a future time.' };
        }
      }
    }

    return { valid: true };
  };

  // Handle booking confirmation
  const handleConfirmBooking = async (paymentIntentId: string | null) => {
    if (!selectedProvider || !service) {
      toast.error('Please select a provider and service');
      return;
    }

    // Validate booking data
    if (!bookingData.date || !bookingData.time || !bookingData.fullName || !bookingData.phoneNumber || !bookingData.email || !bookingData.address) {
      toast.error('Please fill in all required fields');
      return;
    }

    setIsSubmittingBooking(true);
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        toast.error('Please login to confirm booking');
        return;
      }

      const bookingPayload: any = {
        serviceId: service._id,
        providerId: selectedProvider._id,
        bookingDate: bookingData.date,
        bookingTime: bookingData.time,
        customerName: bookingData.fullName,
        customerPhone: bookingData.phoneNumber,
        customerEmail: bookingData.email,
        customerAddress: bookingData.address,
        amount: service.price || 0,
      };

      if (paymentIntentId) {
        bookingPayload.paymentIntentId = paymentIntentId;
        bookingPayload.paymentMethod = 'STRIPE';
      }

      await api.post('/bookings', bookingPayload);
      toast.success('Booking confirmed successfully!');
      
      // Reset booking flow
      setSelectedProvider(null);
      setBookingStep(1);
      setShowStripePayment(false);
      setPaymentClientSecret(null);
      setPaymentIntentId(null);
      setBookingData({ date: '', time: '', fullName: '', phoneNumber: '', email: '', address: '' });
    } catch (error: any) {
      console.error('Error confirming booking:', error);
      const errorMsg = error?.response?.data?.message || error?.message || 'Failed to confirm booking';
      toast.error(errorMsg);
    } finally {
      setIsSubmittingBooking(false);
    }
  };

  // Get user from localStorage
  useEffect(() => {
    const userData = localStorage.getItem('user');
    if (userData) {
      try {
        const parsedUser = JSON.parse(userData);
        setUser(parsedUser);
      } catch (error) {
        console.error('Error parsing user data:', error);
      }
    }
  }, []);

  useEffect(() => {
    async function loadServiceData() {
      try {
        setLoading(true);
        const [serviceRes, reviewsRes] = await Promise.all([
          api.get(`/services/${serviceId}`),
          api.get(`/service-reviews/service/${serviceId}`).catch(() => ({ data: [] })),
        ]);

        setService(serviceRes.data);
        const reviewsData = reviewsRes.data || [];
        setReviews(reviewsData);

        // Check if current user has already reviewed
        const userData = localStorage.getItem('user');
        if (userData) {
          try {
            const parsedUser = JSON.parse(userData);
            const existingReview = reviewsData.find(
              (r: Review) =>
                (typeof r.userId === 'object' && r.userId?._id === parsedUser._id) ||
                r.userId === parsedUser._id
            );
            if (existingReview) {
              setUserReview(existingReview);
              setSelectedRating(existingReview.rating);
              setReviewText(existingReview.review || '');
            }
          } catch (error) {
            console.error('Error checking user review:', error);
          }
        }

        // Fetch providers for this service's category
        const serviceData = serviceRes.data;
        const categoryId = typeof serviceData.categoryId === 'object' 
          ? serviceData.categoryId._id 
          : serviceData.categoryId;
        
        if (categoryId) {
          try {
            setProvidersLoading(true);
            const providersRes = await api.get(`/provider-registration/category/${categoryId}`);
            setProviders(providersRes.data || []);
          } catch (error: any) {
            console.error('Error fetching providers:', error);
            // Don't show error toast, just log it - providers might not exist yet
            setProviders([]);
          } finally {
            setProvidersLoading(false);
          }
        }

        // Calculate rating distribution
        const distribution: RatingDistribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
        reviewsData.forEach((review: Review) => {
          const rating = Math.round(review.rating);
          if (rating >= 1 && rating <= 5) {
            distribution[rating as keyof RatingDistribution]++;
          }
        });
        setRatingDistribution(distribution);
      } catch (error: any) {
        console.error('Error loading service:', error);
        toast.error(error?.response?.data?.message || 'Failed to load service details');
      } finally {
        setLoading(false);
      }
    }

    if (serviceId) {
      loadServiceData();
    }
  }, [serviceId]);

  const handleSubmitReview = async () => {
    if (!user) {
      toast.error('Please login to submit a review');
      return;
    }

    const token = localStorage.getItem('token');
    if (!token) {
      toast.error('Please login to submit a review');
      return;
    }

    if (selectedRating === 0) {
      toast.error('Please select a rating');
      return;
    }

    try {
      setIsSubmitting(true);
      console.log('Submitting review:', { serviceId, rating: selectedRating, review: reviewText.trim() || undefined });
      const response = await api.post('/service-reviews', {
        serviceId,
        rating: selectedRating,
        review: reviewText.trim() || undefined,
      });
      console.log('Review submitted successfully:', response.data);

      toast.success(userReview ? 'Review updated successfully!' : 'Review submitted successfully!');
      setShowReviewForm(false);
      
      // Reload reviews
      const reviewsRes = await api.get(`/service-reviews/service/${serviceId}`);
      const reviewsData = reviewsRes.data || [];
      setReviews(reviewsData);

      // Reload service to get updated rating
      const serviceRes = await api.get(`/services/${serviceId}`);
      setService(serviceRes.data);

      // Recalculate rating distribution
      const distribution: RatingDistribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
      reviewsData.forEach((review: Review) => {
        const rating = Math.round(review.rating);
        if (rating >= 1 && rating <= 5) {
          distribution[rating as keyof RatingDistribution]++;
        }
      });
      setRatingDistribution(distribution);

      // Update user review state
      const userData = localStorage.getItem('user');
      if (userData) {
        try {
          const parsedUser = JSON.parse(userData);
          const existingReview = reviewsData.find(
            (r: Review) =>
              (typeof r.userId === 'object' && r.userId?._id === parsedUser._id) ||
              r.userId === parsedUser._id
          );
          if (existingReview) {
            setUserReview(existingReview);
          }
        } catch (error) {
          console.error('Error updating user review:', error);
        }
      }
    } catch (error: any) {
      console.error('Error submitting review:', error);
      const errorMessage = 
        error?.response?.data?.message || 
        error?.response?.data?.error || 
        error?.message || 
        'Failed to submit review';
      
      // If it's an array of messages, join them
      const finalMessage = Array.isArray(errorMessage) 
        ? errorMessage.join(', ') 
        : errorMessage;
      
      toast.error(finalMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-gray-200 border-t-gray-900"></div>
          <p className="text-gray-500 text-sm mt-4 font-semibold">Loading service details...</p>
        </div>
      </div>
    );
  }

  if (!service) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white flex items-center justify-center">
        <div className="text-center">
          <div className="w-20 h-20 mx-auto mb-6 bg-gray-100 rounded-full flex items-center justify-center">
            <svg className="w-10 h-10 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <p className="text-gray-600 text-xl font-bold mb-4">Service not found</p>
          <Link href="/services" className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-gray-900 to-black text-white rounded-xl font-bold hover:shadow-xl transform hover:-translate-y-1 transition-all">
            <span>←</span>
            Back to Services
          </Link>
        </div>
      </div>
    );
  }

  const firstLetter = service.name.charAt(0).toUpperCase();
  const displayPrice = service.price ? `€${service.price}` : 'Price on request';
  const displayRating = service.rating || 0;
  const displayDuration = service.duration || 'Duration varies';
  const totalReviews = reviews.length || service.reviewsCount || 0;
  const averageRating = displayRating || (reviews.length > 0
    ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
    : 0);

  // Calculate percentage for each rating
  const getRatingPercentage = (rating: number) => {
    if (totalReviews === 0) return 0;
    return Math.round((ratingDistribution[rating as keyof RatingDistribution] / totalReviews) * 100);
  };

  return (
    <main className="w-full bg-gradient-to-b from-gray-50 to-white min-h-screen">
      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Back Button */}
        <Link
          href="/services"
          className="inline-flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-8 transition-colors font-semibold group"
        >
          <svg className="w-5 h-5 group-hover:-translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          Back to Services
        </Link>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column - Main Content */}
          <div className="lg:col-span-2 space-y-8">
            {/* Service Image & Basic Info */}
            <div className="bg-white rounded-3xl border-2 border-gray-200 overflow-hidden shadow-xl hover:shadow-2xl transition-all duration-300">
              <div className="relative h-96 bg-gradient-to-br from-blue-500 via-purple-500 to-pink-500 flex items-center justify-center text-9xl overflow-hidden">
                <div className="absolute inset-0 bg-black/10"></div>
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(255,255,255,0.1),transparent_50%)]"></div>
                <span className="relative z-10 drop-shadow-2xl">{service.icon || firstLetter}</span>
              </div>
              <div className="p-8">
                <div className="flex justify-between items-start mb-6">
                  <h1 className="text-4xl md:text-5xl font-black text-gray-900">{service.name}</h1>
                  <span className="bg-gradient-to-r from-amber-400 to-orange-400 text-black px-4 py-2 rounded-xl text-sm font-black flex items-center gap-1 shadow-lg">
                    <span className="text-lg">★</span> {averageRating.toFixed(1)} <span className="text-xs">({totalReviews})</span>
                  </span>
                </div>
                <p className="text-gray-700 mb-6 leading-relaxed text-lg">
                  {service.description || 'Professional service available with expert care and attention to detail.'}
                </p>
                <div className="flex items-center gap-8 text-base">
                  <div className="flex items-center gap-3 bg-gray-50 px-4 py-2 rounded-xl">
                    <svg className="w-6 h-6 text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                      />
                    </svg>
                    <span className="font-semibold text-gray-900">{displayDuration}</span>
                  </div>
                  <div className="text-2xl font-black bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">
                    {displayPrice} {service.price && <span className="text-lg text-gray-500 font-normal">onwards</span>}
                  </div>
                </div>
              </div>
            </div>

            {/* What's Included */}
            <div className="bg-white rounded-3xl border-2 border-gray-200 p-8 shadow-lg">
              <h2 className="text-3xl font-black text-gray-900 mb-6">What's Included</h2>
              <ul className="space-y-4">
                {[
                  'Professional service by verified experts',
                  'High-quality tools and products',
                  'Post-service cleanup',
                  '30-day service warranty',
                  'Customer support assistance',
                ].map((item, index) => (
                  <li key={index} className="flex items-center gap-4 group">
                    <div className="w-10 h-10 bg-gradient-to-br from-green-100 to-emerald-100 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform shadow-md">
                      <svg className="w-6 h-6 text-green-600 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                      </svg>
                    </div>
                    <span className="text-gray-700 font-semibold text-lg">{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Provider Statistics */}
            <div className="grid grid-cols-3 gap-4">
              <div className="group bg-white rounded-2xl border-2 border-gray-200 p-6 text-center hover:border-green-400 hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1">
                <div className="w-16 h-16 bg-gradient-to-br from-green-100 to-emerald-100 rounded-2xl flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform shadow-lg">
                  <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
                    />
                  </svg>
                </div>
                <p className="font-black text-gray-900 text-lg">Verified</p>
                <p className="text-sm text-gray-600 font-semibold">Background checked</p>
              </div>
              <div className="group bg-white rounded-2xl border-2 border-gray-200 p-6 text-center hover:border-blue-400 hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1">
                <div className="w-16 h-16 bg-gradient-to-br from-blue-100 to-cyan-100 rounded-2xl flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform shadow-lg">
                  <svg className="w-8 h-8 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
                    />
                  </svg>
                </div>
                <p className="font-black text-gray-900 text-lg">2000+</p>
                <p className="text-sm text-gray-600 font-semibold">Trained professionals</p>
              </div>
              <div className="group bg-white rounded-2xl border-2 border-gray-200 p-6 text-center hover:border-amber-400 hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1">
                <div className="w-16 h-16 bg-gradient-to-br from-amber-100 to-orange-100 rounded-2xl flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform shadow-lg">
                  <svg className="w-8 h-8 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z"
                    />
                  </svg>
                </div>
                <p className="font-black text-gray-900 text-lg">4.8★</p>
                <p className="text-sm text-gray-600 font-semibold">Customer rating</p>
              </div>
            </div>

            {/* Available Service Providers */}
            <div className="bg-white rounded-3xl border-2 border-gray-200 p-8 shadow-lg">
              <h2 className="text-3xl font-black text-gray-900 mb-3">Available Service Providers</h2>
              <p className="text-gray-600 mb-8 text-lg font-semibold">Select a provider to continue booking</p>
              {providersLoading ? (
                <div className="text-center py-8">
                  <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
                  <p className="text-gray-500 text-sm mt-4">Loading providers...</p>
                </div>
              ) : providers.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-gray-500">No providers available for this service category yet.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {providers.map((provider) => {
                    const providerName = provider.businessName || 
                      `${provider.firstName || ''} ${provider.lastName || ''}`.trim() || 
                      'Provider';
                    const userId = typeof provider.userId === 'object' ? provider.userId : null;
                    const firstName = provider.firstName || userId?.firstName || '';
                    const lastName = provider.lastName || userId?.lastName || '';
                    const initials = firstName && lastName 
                      ? `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase()
                      : providerName.charAt(0).toUpperCase();
                    const categoryName = provider.selectedServices?.[0]?.name?.toLowerCase() || 'service';
                    const rating = provider.rating || 4.8;
                    const jobsDone = provider.jobsDone || 0;

                    return (
                      <div
                        key={provider._id}
                        className="group border-2 border-gray-200 rounded-2xl p-6 hover:border-gray-900 hover:shadow-2xl transition-all duration-300 cursor-pointer transform hover:-translate-y-1"
                      >
                        <div className="flex items-center gap-5">
                          <div className="w-20 h-20 bg-gradient-to-br from-blue-100 to-purple-100 rounded-2xl flex items-center justify-center text-2xl font-black text-gray-700 shadow-lg group-hover:scale-110 transition-transform">
                            {initials}
                          </div>
                          <div className="flex-1">
                            <div className="flex justify-between items-start mb-3">
                              <div>
                                <h3 className="font-black text-gray-900 text-xl mb-1">{providerName}</h3>
                                <p className="text-sm text-gray-600 font-semibold">{categoryName}</p>
                              </div>
                              <span className="bg-gradient-to-r from-amber-400 to-orange-400 text-black text-xs px-3 py-1.5 rounded-xl font-black flex items-center gap-1 shadow-lg">
                                <span>★</span> {rating.toFixed(1)}
                              </span>
                            </div>
                            <div className="flex items-center gap-6 mt-3 text-sm">
                              <div className="flex items-center gap-2 bg-green-50 px-3 py-1.5 rounded-xl">
                                <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                </svg>
                                <span className="font-bold text-gray-900">{jobsDone} jobs done</span>
                              </div>
                              {provider.address && (
                                <div className="flex items-center gap-2 text-gray-600">
                                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      strokeWidth={2}
                                      d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                                    />
                                    <path
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      strokeWidth={2}
                                      d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                                    />
                                  </svg>
                                  <span className="font-semibold">{provider.address}</span>
                                </div>
                              )}
                            </div>
                            {/* Recent Review - Show only if reviews exist */}
                            {(() => {
                              // Find the most recent review for this service that has review text
                              const recentReview = reviews
                                .filter((r: Review) => r.review && r.review.trim().length > 0)
                                .sort((a: Review, b: Review) => {
                                  const dateA = new Date(a.createdAt).getTime();
                                  const dateB = new Date(b.createdAt).getTime();
                                  return dateB - dateA; // Most recent first
                                })[0];

                              // Only show if there's a review with text
                              if (!recentReview) return null;

                              return (
                                <div className="mt-4 p-4 bg-gradient-to-br from-gray-50 to-gray-100 rounded-xl border border-gray-200">
                                  <p className="text-sm italic text-gray-700 font-medium">
                                    "{recentReview.review}"
                                  </p>
                                  <p className="text-xs text-gray-500 mt-2 font-semibold">- Recent review</p>
                                </div>
                              );
                            })()}
                          </div>
                        </div>
                        <div className="mt-6 flex justify-end gap-3">
                          {user && (() => {
                            // Get the provider's user ID (could be object or string)
                            const providerUserId = typeof provider.userId === 'object' 
                              ? provider.userId._id 
                              : provider.userId;
                            return providerUserId ? (
                              <button
                                onClick={() => {
                                  // Update URL without navigation to trigger widget
                                  const url = new URL(window.location.href);
                                  url.searchParams.set('providerId', providerUserId);
                                  if (service?._id) {
                                    url.searchParams.set('serviceId', service._id);
                                  }
                                  window.history.replaceState({}, '', url.toString());
                                  // Trigger custom event for widget
                                  window.dispatchEvent(new CustomEvent('openChat', { 
                                    detail: { providerId: providerUserId, serviceId: service?._id } 
                                  }));
                                }}
                                className="px-6 py-3 bg-blue-500 text-white rounded-xl font-black hover:bg-blue-600 transition-all duration-300 transform hover:scale-105 flex items-center gap-2"
                              >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                                  />
                                </svg>
                                Message
                              </button>
                            ) : null;
                          })()}
                          {selectedProvider?._id === provider._id ? (
                            <button
                              className="px-8 py-3 bg-gradient-to-r from-green-500 to-emerald-500 text-white rounded-xl font-black flex items-center gap-2 shadow-lg transform scale-105"
                              disabled
                            >
                              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                              </svg>
                              Selected
                            </button>
                          ) : (
                            <button
                              onClick={() => {
                                setSelectedProvider(provider);
                                setBookingStep(1);
                                setBookingData({ date: '', time: '', fullName: '', phoneNumber: '', email: '', address: '' });
                              }}
                              className="px-8 py-3 border-2 border-gray-900 rounded-xl font-black hover:bg-gray-900 hover:text-white transition-all duration-300 transform hover:scale-105"
                            >
                              Select Provider
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Write a Review Form */}
            {!user && (
              <div className="bg-white rounded-3xl border-2 border-gray-200 p-8 text-center shadow-lg">
                <div className="w-16 h-16 bg-gradient-to-br from-blue-100 to-purple-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                </div>
                <p className="text-gray-600 mb-6 text-lg font-semibold">Want to share your experience?</p>
                <Link
                  href="/login"
                  className="inline-block px-8 py-3 bg-gradient-to-r from-gray-900 to-black text-white rounded-xl font-black hover:shadow-xl transform hover:-translate-y-1 transition-all"
                >
                  Login to Write a Review
                </Link>
              </div>
            )}

            {user && (
              <div className="bg-white rounded-3xl border-2 border-gray-200 p-8 shadow-lg">
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-3xl font-black text-gray-900">
                    {userReview ? 'Your Review' : 'Write a Review'}
                  </h2>
                  {!showReviewForm && !userReview && (
                    <button
                      onClick={() => setShowReviewForm(true)}
                      className="px-6 py-3 bg-gradient-to-r from-gray-900 to-black text-white rounded-xl font-black hover:shadow-xl transform hover:-translate-y-1 transition-all"
                    >
                      Write Review
                    </button>
                  )}
                </div>

                {(showReviewForm || userReview) && (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Rating *</label>
                      <div className="flex items-center gap-2">
                        {[1, 2, 3, 4, 5].map((rating) => (
                          <button
                            key={rating}
                            type="button"
                            onClick={() => setSelectedRating(rating)}
                            className={`transition-transform hover:scale-110 ${
                              selectedRating >= rating ? 'text-yellow-400' : 'text-gray-300'
                            }`}
                          >
                            <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 24 24">
                              <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                            </svg>
                          </button>
                        ))}
                        {selectedRating > 0 && (
                          <span className="ml-2 text-sm text-gray-600">
                            {selectedRating === 5
                              ? 'Excellent'
                              : selectedRating === 4
                              ? 'Very Good'
                              : selectedRating === 3
                              ? 'Good'
                              : selectedRating === 2
                              ? 'Fair'
                              : 'Poor'}
                          </span>
                        )}
                      </div>
                    </div>

                    <div>
                      <label htmlFor="review-text" className="block text-sm font-medium text-gray-700 mb-2">
                        Your Review (Optional)
                      </label>
                      <textarea
                        id="review-text"
                        rows={4}
                        value={reviewText}
                        onChange={(e) => setReviewText(e.target.value)}
                        placeholder="Share your experience with this service..."
                        className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent"
                      />
                    </div>

                    <div className="flex items-center gap-3">
                      <button
                        onClick={handleSubmitReview}
                        disabled={isSubmitting || selectedRating === 0}
                        className={`px-6 py-2 rounded-lg font-semibold transition-colors ${
                          isSubmitting || selectedRating === 0
                            ? 'bg-gray-400 cursor-not-allowed'
                            : 'bg-black text-white hover:bg-gray-800'
                        }`}
                      >
                        {isSubmitting
                          ? 'Submitting...'
                          : userReview
                          ? 'Update Review'
                          : 'Submit Review'}
                      </button>
                      {showReviewForm && (
                        <button
                          onClick={() => {
                            setShowReviewForm(false);
                            if (!userReview) {
                              setSelectedRating(0);
                              setReviewText('');
                            }
                          }}
                          className="px-6 py-2 border border-gray-300 rounded-lg font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Customer Reviews */}
            <div className="bg-white rounded-3xl border-2 border-gray-200 p-8 shadow-lg">
              <h2 className="text-3xl font-black text-gray-900 mb-8">CUSTOMER REVIEWS</h2>
              
              {/* Rating Summary */}
              <div className="flex items-start gap-8 mb-8 pb-8 border-b-2 border-gray-200">
                <div className="text-center">
                  <div className="text-6xl font-black bg-gradient-to-r from-amber-500 to-orange-500 bg-clip-text text-transparent mb-3">{averageRating.toFixed(1)}</div>
                  <div className="flex items-center justify-center gap-1 mb-3">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <svg
                        key={star}
                        className={`w-7 h-7 ${star <= Math.round(averageRating) ? 'text-amber-400 fill-amber-400' : 'text-gray-300'}`}
                        fill="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                      </svg>
                    ))}
                  </div>
                  <div className="text-sm font-bold text-gray-600">{totalReviews} Reviews</div>
                </div>
                <div className="flex-1 space-y-2">
                  {[5, 4, 3, 2, 1].map((rating) => {
                    const percentage = getRatingPercentage(rating);
                    return (
                      <div key={rating} className="flex items-center gap-3">
                        <span className="text-sm text-gray-600 w-8">{rating}★</span>
                        <div className="flex-1 bg-gray-200 rounded-full h-2">
                          <div
                            className="bg-black h-2 rounded-full transition-all"
                            style={{ width: `${percentage}%` }}
                          ></div>
                        </div>
                        <span className="text-sm text-gray-600 w-10 text-right">{percentage}%</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Reviews List */}
              <div className="space-y-6">
                {reviews.length === 0 ? (
                  <p className="text-gray-500 text-center py-8">No reviews yet. Be the first to review!</p>
                ) : (
                  reviews.map((review) => {
                    const userName =
                      typeof review.userId === 'object' && review.userId !== null
                        ? `${review.userId.firstName || ''} ${review.userId.lastName || ''}`.trim() ||
                          review.userId.email ||
                          'Anonymous'
                        : 'Anonymous';
                    return (
                      <div key={review._id} className="border-b border-gray-100 pb-6 last:border-0">
                        <div className="flex items-start justify-between mb-2">
                          <div>
                            <p className="font-semibold text-gray-900">{userName}</p>
                            <div className="flex items-center gap-1 mt-1">
                              {[1, 2, 3, 4, 5].map((star) => (
                                <svg
                                  key={star}
                                  className={`w-4 h-4 ${star <= review.rating ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300'}`}
                                  fill="currentColor"
                                  viewBox="0 0 24 24"
                                >
                                  <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                                </svg>
                              ))}
                            </div>
                          </div>
                          <span className="text-sm text-gray-500">
                            {new Date(review.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                        {review.review && <p className="text-gray-700 mt-2">{review.review}</p>}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {/* Right Column - Booking Sidebar */}
          <div className="lg:col-span-1">
            {selectedProvider ? (
              <div className="bg-white rounded-3xl border-2 border-gray-900 p-6 sticky top-8 shadow-2xl">
                {/* Selected Provider Header */}
                <div className="flex items-center gap-4 mb-6 pb-6 border-b-2 border-gray-200">
                  <div className="w-14 h-14 bg-gradient-to-br from-blue-100 to-purple-100 rounded-2xl flex items-center justify-center shadow-lg">
                    <svg className="w-7 h-7 text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                  </div>
                  <div className="flex-1">
                    <p className="text-xs text-gray-600 font-semibold mb-1">Selected Provider</p>
                    <p className="font-black text-gray-900 text-lg">
                      {selectedProvider.businessName || `${selectedProvider.firstName} ${selectedProvider.lastName}`.trim()}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 bg-amber-50 px-3 py-1.5 rounded-xl">
                    <svg className="w-5 h-5 text-amber-500" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.538 1.118l-2.8-2.034a1 1 0 00-1.176 0l-2.8 2.034c-.783.57-1.838-.197-1.538-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                    </svg>
                    <span className="font-black text-gray-900">{(selectedProvider.rating || 4.8).toFixed(1)}</span>
                  </div>
                </div>

                {/* Step Indicator */}
                <div className="flex border-2 border-gray-200 rounded-xl mb-6 overflow-hidden">
                  <button
                    className={`flex-1 px-4 py-3 font-black text-sm transition-all duration-300 ${
                      bookingStep === 1
                        ? 'bg-gradient-to-r from-gray-900 to-black text-white shadow-lg'
                        : 'bg-white text-gray-700 hover:bg-gray-50'
                    }`}
                    onClick={() => setBookingStep(1)}
                  >
                    1. Schedule
                  </button>
                  <button
                    className={`flex-1 px-4 py-3 font-black text-sm transition-all duration-300 border-l-2 border-gray-200 ${
                      bookingStep === 2
                        ? 'bg-gradient-to-r from-gray-900 to-black text-white shadow-lg'
                        : 'bg-white text-gray-700 hover:bg-gray-50'
                    }`}
                    onClick={() => bookingStep > 1 && setBookingStep(2)}
                    disabled={bookingStep < 2}
                  >
                    2. Details
                  </button>
                  <button
                    className={`flex-1 px-4 py-3 font-black text-sm transition-all duration-300 border-l-2 border-gray-200 ${
                      bookingStep === 3
                        ? 'bg-gradient-to-r from-gray-900 to-black text-white shadow-lg'
                        : 'bg-white text-gray-700 hover:bg-gray-50'
                    }`}
                    onClick={() => bookingStep > 2 && setBookingStep(3)}
                    disabled={bookingStep < 3}
                  >
                    3. Confirm
                  </button>
                </div>

                {/* Step 1: Schedule */}
                {bookingStep === 1 && (
                  <div className="space-y-6">
                    <div>
                      <label className="block text-sm font-bold text-gray-900 mb-2">Select Date</label>
                      <div className="relative">
                        <input
                          type="date"
                          value={bookingData.date}
                          onChange={async (e) => {
                            const newDate = e.target.value;
                            
                            // Validate date only (time will be empty when selecting date)
                            const validation = validateDateTime(newDate, '');
                            if (!validation.valid && validation.message) {
                              toast.error(validation.message);
                              setBookingData({ ...bookingData, date: '', time: '' });
                              setUnavailableSlots(new Set());
                              return;
                            }
                            
                            // If date is valid, update and clear time
                            setBookingData({ ...bookingData, date: newDate, time: '' }); // Clear time when date changes
                            setUnavailableSlots(new Set()); // Clear unavailable slots
                          }}
                          min={new Date().toISOString().split('T')[0]}
                          className="w-full border-2 border-gray-300 rounded-lg px-4 py-3 pl-12 focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent"
                        />
                        <svg className="w-5 h-5 text-gray-400 absolute left-4 top-1/2 transform -translate-y-1/2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-bold text-gray-900 mb-2">Select Time Slot</label>
                      <div className="grid grid-cols-3 gap-2">
                        {['9:00 AM', '10:00 AM', '11:00 AM', '12:00 PM', '2:00 PM', '3:00 PM', '4:00 PM', '5:00 PM', '6:00 PM'].map((time) => {
                          const slotKey = `${bookingData.date}_${time}`;
                          const isUnavailable = unavailableSlots.has(slotKey);
                          const isChecking = checkingSlot === slotKey;
                          const isPastTime = (() => {
                            if (!bookingData.date) return false;
                            const selectedDate = new Date(bookingData.date);
                            const today = new Date();
                            today.setHours(0, 0, 0, 0);
                            selectedDate.setHours(0, 0, 0, 0);
                            
                            if (selectedDate.getTime() === today.getTime()) {
                              const timeRegex = /(\d+):(\d+)\s*(AM|PM)/i;
                              const match = time.match(timeRegex);
                              if (match) {
                                let hours = parseInt(match[1], 10);
                                const minutes = parseInt(match[2], 10);
                                const period = match[3].toUpperCase();
                                if (period === 'PM' && hours !== 12) hours += 12;
                                else if (period === 'AM' && hours === 12) hours = 0;
                                const selectedTime = new Date();
                                selectedTime.setHours(hours, minutes, 0, 0);
                                return selectedTime <= new Date();
                              }
                            }
                            return false;
                          })();
                          const isDisabled = !bookingData.date || isUnavailable || isPastTime || isChecking;

                          return (
                            <button
                              key={time}
                              onClick={async () => {
                                // Prevent clicking if disabled - show appropriate message
                                if (isDisabled) {
                                  if (!bookingData.date) {
                                    toast.error('Please select a date first');
                                  } else if (isPastTime) {
                                    toast.error('This time slot has already passed. Please select a future time.');
                                  } else if (isUnavailable) {
                                    toast.error('This time slot is already booked. Please select another time.');
                                  }
                                  return;
                                }

                                // Validate date and time first
                                const validation = validateDateTime(bookingData.date, time);
                                if (!validation.valid) {
                                  toast.error(validation.message || 'Invalid date or time');
                                  return;
                                }

                                // Check slot availability before allowing selection
                                setCheckingSlot(slotKey);
                                try {
                                  const response = await api.post('/bookings/check-slot', {
                                    providerId: selectedProvider._id,
                                    bookingDate: bookingData.date,
                                    bookingTime: time,
                                  });

                                  if (response.data?.available) {
                                    // Slot is available - allow selection
                                    setBookingData({ ...bookingData, time });
                                    setUnavailableSlots(prev => {
                                      const newSet = new Set(prev);
                                      newSet.delete(slotKey);
                                      return newSet;
                                    });
                                  } else {
                                    // Slot is not available
                                    const message = response.data?.message || 'This time slot is not available';
                                    toast.error(message);
                                    setUnavailableSlots(prev => new Set(prev).add(slotKey));
                                    // Clear selected time if it was this slot
                                    if (bookingData.time === time) {
                                      setBookingData({ ...bookingData, time: '' });
                                    }
                                  }
                                } catch (error: any) {
                                  console.error('Error checking slot availability:', error);
                                  const errorMessage = error.response?.data?.message || 'Failed to check slot availability. Please try again.';
                                  toast.error(errorMessage);
                                  setUnavailableSlots(prev => new Set(prev).add(slotKey));
                                  // Clear selected time if it was this slot
                                  if (bookingData.time === time) {
                                    setBookingData({ ...bookingData, time: '' });
                                  }
                                } finally {
                                  setCheckingSlot(null);
                                }
                              }}
                              disabled={isDisabled}
                              className={`px-4 py-3 border-2 rounded-xl font-black text-sm transition-all duration-300 relative ${
                                isDisabled
                                  ? 'bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed'
                                  : bookingData.time === time
                                  ? 'bg-gradient-to-r from-gray-900 to-black text-white border-gray-900 shadow-lg transform scale-105'
                                  : 'bg-white text-gray-900 border-gray-300 hover:border-gray-900 hover:shadow-md transform hover:-translate-y-0.5'
                              }`}
                              title={
                                isPastTime
                                  ? 'This time slot has passed'
                                  : isUnavailable
                                  ? 'This time slot is already booked'
                                  : ''
                              }
                            >
                              {isChecking ? (
                                <span className="flex items-center justify-center">
                                  <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                  </svg>
                                </span>
                              ) : (
                                <>
                                  {time}
                                  {isUnavailable && <span className="ml-1 text-red-500">✗</span>}
                                </>
                              )}
                            </button>
                          );
                        })}
                      </div>
                      {unavailableSlots.size > 0 && (
                        <p className="text-xs text-red-600 mt-2">Some time slots are already booked</p>
                      )}
                    </div>

                    <button
                      onClick={async () => {
                        if (!bookingData.date || !bookingData.time) {
                          toast.error('Please select both date and time');
                          return;
                        }

                        // Validate date and time
                        const validation = validateDateTime(bookingData.date, bookingData.time);
                        if (!validation.valid) {
                          toast.error(validation.message || 'Invalid date or time');
                          return;
                        }

                        // Final validation: Check slot availability before proceeding
                        const slotKey = `${bookingData.date}_${bookingData.time}`;
                        if (unavailableSlots.has(slotKey)) {
                          toast.error('This time slot is not available. Please select another time.');
                          return;
                        }

                        // Re-validate slot availability to ensure it's still available
                        try {
                          const response = await api.post('/bookings/check-slot', {
                            providerId: selectedProvider._id,
                            bookingDate: bookingData.date,
                            bookingTime: bookingData.time,
                          });

                          if (!response.data?.available) {
                            const message = response.data?.message || 'This time slot is not available. Please select another time.';
                            toast.error(message);
                            setUnavailableSlots(prev => new Set(prev).add(slotKey));
                            setBookingData({ ...bookingData, time: '' }); // Clear invalid time
                            return;
                          }
                        } catch (error: any) {
                          console.error('Error validating slot availability:', error);
                          const errorMessage = error.response?.data?.message || 'Failed to validate time slot. Please try again.';
                          toast.error(errorMessage);
                          return;
                        }

                        setBookingStep(2);
                      }}
                      className="w-full py-4 px-4 bg-gradient-to-r from-gray-900 to-black text-white rounded-xl font-black hover:shadow-xl transform hover:-translate-y-1 transition-all duration-300 relative overflow-hidden group"
                    >
                      <span className="absolute inset-0 bg-gradient-to-r from-blue-600 to-purple-600 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></span>
                      <span className="relative z-10 flex items-center justify-center gap-2">
                        Continue
                        <span className="group-hover:translate-x-1 transition-transform">→</span>
                      </span>
                    </button>
                  </div>
                )}

                {/* Step 2: Details */}
                {bookingStep === 2 && (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-bold text-gray-900 mb-2">Full Name</label>
                      <input
                        type="text"
                        value={bookingData.fullName}
                        onChange={(e) => setBookingData({ ...bookingData, fullName: e.target.value })}
                        placeholder="Enter your full name"
                        className="w-full border-2 border-gray-300 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-bold text-gray-900 mb-2">Phone Number</label>
                      <input
                        type="tel"
                        value={bookingData.phoneNumber}
                        onChange={(e) => {
                          // Only allow numbers (integers)
                          const value = e.target.value.replace(/[^0-9]/g, '');
                          setBookingData({ ...bookingData, phoneNumber: value });
                        }}
                        placeholder="9876543210"
                        className="w-full border-2 border-gray-300 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-bold text-gray-900 mb-2">Email (Optional)</label>
                      <input
                        type="email"
                        value={bookingData.email}
                        onChange={(e) => {
                          const emailValue = e.target.value;
                          setBookingData({ ...bookingData, email: emailValue });
                          // Validate email if it's not empty
                          if (emailValue && !validateEmail(emailValue)) {
                            setEmailError('Please enter a valid email address');
                          } else {
                            setEmailError('');
                          }
                        }}
                        onBlur={(e) => {
                          // Validate on blur as well
                          const emailValue = e.target.value;
                          if (emailValue && !validateEmail(emailValue)) {
                            setEmailError('Please enter a valid email address');
                          } else {
                            setEmailError('');
                          }
                        }}
                        placeholder="your@email.com"
                        className={`w-full border-2 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent ${
                          emailError ? 'border-red-500 focus:ring-red-500' : 'border-gray-300'
                        }`}
                      />
                      {emailError && (
                        <p className="mt-1 text-sm text-red-600">{emailError}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-bold text-gray-900 mb-2">Service Address</label>
                      <textarea
                        value={bookingData.address}
                        onChange={(e) => setBookingData({ ...bookingData, address: e.target.value })}
                        placeholder="Enter your complete address with landmark"
                        rows={4}
                        className="w-full border-2 border-gray-300 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent resize-none"
                      />
                    </div>

                    <div className="flex gap-3">
                      <button
                        onClick={() => setBookingStep(1)}
                        className="flex-1 px-4 py-3 border-2 border-gray-300 rounded-xl text-gray-700 font-black hover:bg-gray-50 transition-all duration-300"
                      >
                        Back
                      </button>
                      <button
                        onClick={() => {
                          // Validate email if provided
                          if (bookingData.email && !validateEmail(bookingData.email)) {
                            setEmailError('Please enter a valid email address');
                            toast.error('Please enter a valid email address');
                            return;
                          }
                          
                          if (bookingData.fullName && bookingData.phoneNumber && bookingData.address) {
                            setBookingStep(3);
                          } else {
                            toast.error('Please fill in all required fields');
                          }
                        }}
                        className="flex-1 px-4 py-3 bg-gradient-to-r from-gray-900 to-black text-white rounded-xl font-black hover:shadow-xl transform hover:-translate-y-1 transition-all duration-300 relative overflow-hidden group"
                      >
                        <span className="absolute inset-0 bg-gradient-to-r from-blue-600 to-purple-600 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></span>
                        <span className="relative z-10">Review Booking</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* Step 3: Confirm */}
                {bookingStep === 3 && (
                  <div className="space-y-4">
                    <div className="border-2 border-gray-200 rounded-lg p-4 space-y-3">
                      <div>
                        <h3 className="text-lg font-bold text-gray-900 mb-1">{service?.name}</h3>
                        <p className="text-gray-600 text-sm">{service?.duration || '4-5 hours'}</p>
                      </div>

                      <div className="flex justify-between items-center pt-2 border-t border-gray-200">
                        <span className="text-gray-600 text-sm">Provider</span>
                        <div className="flex items-center gap-1">
                          <span className="font-bold text-gray-900 text-sm">
                            {selectedProvider.businessName || `${selectedProvider.firstName} ${selectedProvider.lastName}`.trim()}
                          </span>
                          <svg className="w-4 h-4 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
                            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.538 1.118l-2.8-2.034a1 1 0 00-1.176 0l-2.8 2.034c-.783.57-1.838-.197-1.538-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                          </svg>
                          <span className="font-semibold text-gray-900 text-sm">{(selectedProvider.rating || 4.8).toFixed(1)}</span>
                        </div>
                      </div>

                      <div className="flex justify-between pt-1">
                        <span className="text-gray-600 text-sm">Date</span>
                        <span className="font-bold text-gray-900 text-sm">
                          {new Date(bookingData.date).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
                        </span>
                      </div>

                      <div className="flex justify-between pt-1">
                        <span className="text-gray-600 text-sm">Time</span>
                        <span className="font-bold text-gray-900 text-sm">{bookingData.time}</span>
                      </div>

                      <div className="flex justify-between pt-1">
                        <span className="text-gray-600 text-sm">Name</span>
                        <span className="font-bold text-gray-900 text-sm">{bookingData.fullName}</span>
                      </div>

                      <div className="flex justify-between pt-1">
                        <span className="text-gray-600 text-sm">Phone</span>
                        <span className="font-bold text-gray-900 text-sm">{bookingData.phoneNumber}</span>
                      </div>

                      <div className="pt-1">
                        <span className="text-gray-600 text-sm block mb-1">Address</span>
                        <span className="font-bold text-gray-900 text-sm block">{bookingData.address}</span>
                      </div>

                      <div className="flex justify-between items-center pt-3 border-t-2 border-gray-900">
                        <span className="text-base font-bold text-gray-900">Total Amount</span>
                        <span className="text-xl font-bold text-gray-900">
                          {service?.price ? `₹${service.price}` : 'Price on request'}
                        </span>
                      </div>
                    </div>

                    {!showStripePayment ? (
                      <>
                        <div className="bg-blue-50 border-2 border-blue-200 rounded-lg p-3">
                          <div className="flex items-center gap-2 mb-2">
                            <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                            </svg>
                            <span className="font-bold text-gray-900 text-sm">Choose Payment Method</span>
                          </div>
                          <div className="flex gap-3">
                            <button
                              onClick={async () => {
                                // Cash on Delivery - proceed directly
                                await handleConfirmBooking(null);
                              }}
                              disabled={isSubmittingBooking}
                              className="flex-1 px-4 py-3 bg-gray-100 border-2 border-gray-300 rounded-xl text-gray-700 font-black hover:bg-gray-200 transition-all duration-300 disabled:opacity-50"
                            >
                              Cash on Delivery
                            </button>
                            <button
                              onClick={async () => {
                                // Stripe Payment - create payment intent first
                                if (!service?.price || service.price <= 0) {
                                  toast.error('Invalid service price');
                                  return;
                                }
                                
                                setIsSubmittingBooking(true);
                                try {
                                  console.log('Creating payment intent with:', {
                                    amount: service.price,
                                    currency: 'eur',
                                    customerEmail: bookingData.email,
                                    customerName: bookingData.fullName,
                                  });

                                  const response = await api.post('/payment/create-intent', {
                                    amount: service.price,
                                    currency: 'eur',
                                    customerEmail: bookingData.email,
                                    customerName: bookingData.fullName,
                                  });
                                  
                                  console.log('Payment intent created:', response.data);
                                  
                                  if (!response.data.clientSecret) {
                                    throw new Error('No client secret received from server');
                                  }
                                  
                                  setPaymentClientSecret(response.data.clientSecret);
                                  setPaymentIntentId(response.data.paymentIntentId);
                                  setShowStripePayment(true);
                                } catch (error: any) {
                                  console.error('Error creating payment intent:', error);
                                  console.error('Error response:', error?.response);
                                  console.error('Error data:', error?.response?.data);
                                  
                                  let errorMessage = 'Failed to initialize payment';
                                  if (error?.response?.data?.message) {
                                    errorMessage = error.response.data.message;
                                  } else if (error?.message) {
                                    errorMessage = error.message;
                                  } else if (error?.response?.status === 401) {
                                    errorMessage = 'Please login to continue';
                                  } else if (error?.response?.status === 400) {
                                    errorMessage = error?.response?.data?.message || 'Invalid payment request';
                                  }
                                  
                                  toast.error(errorMessage);
                                } finally {
                                  setIsSubmittingBooking(false);
                                }
                              }}
                              disabled={isSubmittingBooking}
                              className="flex-1 px-4 py-3 bg-gradient-to-r from-gray-900 to-black text-white rounded-xl font-black hover:shadow-xl transform hover:-translate-y-1 transition-all duration-300 disabled:opacity-50 relative overflow-hidden group"
                            >
                              <span className="absolute inset-0 bg-gradient-to-r from-blue-600 to-purple-600 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></span>
                              <span className="relative z-10">Pay with Card</span>
                            </button>
                          </div>
                        </div>

                        <div className="flex gap-3">
                          <button
                            onClick={() => setBookingStep(2)}
                            className="flex-1 px-4 py-3 border-2 border-gray-300 rounded-xl text-gray-700 font-black hover:bg-gray-50 transition-all duration-300"
                          >
                            Back
                          </button>
                        </div>
                      </>
                    ) : paymentClientSecret ? (
                      <Elements
                        stripe={stripePromise}
                        options={{
                          clientSecret: paymentClientSecret,
                          appearance: {
                            theme: 'stripe',
                          },
                        }}
                      >
                        <StripePaymentForm
                          clientSecret={paymentClientSecret}
                          paymentIntentId={paymentIntentId}
                          onSuccess={async () => {
                            await handleConfirmBooking(paymentIntentId);
                          }}
                          onCancel={() => {
                            setShowStripePayment(false);
                            setPaymentClientSecret(null);
                            setPaymentIntentId(null);
                          }}
                        />
                      </Elements>
                    ) : null}
                  </div>
                )}
              </div>
            ) : (
              <div className="bg-white rounded-3xl border-2 border-gray-200 p-8 sticky top-8 shadow-xl">
                <div className="w-20 h-20 bg-gradient-to-br from-gray-100 to-gray-200 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg">
                  <svg className="w-10 h-10 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                    />
                  </svg>
                </div>
                <h3 className="text-2xl font-black text-gray-900 text-center mb-3">Select a Provider</h3>
                <p className="text-sm text-gray-600 text-center font-semibold">
                  Please select a service provider from the list above to continue with your booking.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

    </main>
  );
}

