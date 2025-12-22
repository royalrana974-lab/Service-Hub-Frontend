'use client';

import { useState } from 'react';
import Link from 'next/link';
import { api } from '@/api';
import toast from 'react-hot-toast';
import GoogleAuth from './auth/GoogleAuth';
import { useAppDispatch } from '@/store/hooks';
import { setToken } from '@/store/slices/authSlice';
import { setUser } from '@/store/slices/userSlice';

export default function LoginBox() {
  const dispatch = useAppDispatch();
  const [activeTab, setActiveTab] = useState<'phone' | 'email'>('phone');
  const [isLoginMode, setIsLoginMode] = useState(false);

  // PHONE STATES
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);

  // EMAIL STATES
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // ERROR STATES
  const [errors, setErrors] = useState({
    phone: '',
    otp: '',
    email: '',
    password: '',
    confirmPassword: '',
    firstName: '',
    lastName: '',
  });

  const clearErrors = () =>
    setErrors({
      phone: '',
      otp: '',
      email: '',
      password: '',
      confirmPassword: '',
      firstName: '',
      lastName: '',
    });

  // ---------------- SEND OTP ----------------
  const sendOtp = async () => {
    clearErrors();

    if (!phone.trim()) {
      setErrors((prev) => ({ ...prev, phone: 'Phone number is required' }));
      return;
    }

    try {
      await api.post('/auth/phone/send-otp', {
        phoneNumber: '+91' + phone,
      });

      toast.success('OTP Sent Successfully!');
      setOtpSent(true);
    } catch (err: any) {
      setErrors((prev) => ({
        ...prev,
        phone: err.response?.data?.message || 'Failed to send OTP',
      }));
    }
  };

  // ---------------- VERIFY OTP ----------------
  const verifyOtp = async () => {
    clearErrors();

    if (!otpSent) {
      setErrors((prev) => ({ ...prev, otp: 'Please click SEND OTP first' }));
      return;
    }

    if (!otp.trim()) {
      setErrors((prev) => ({ ...prev, otp: 'OTP is required' }));
      return;
    }

    try {
      const response = await api.post('/auth/phone/verify-otp', {
        phoneNumber: '+91' + phone,
        code: otp,
      });

      // Store token and user data in Redux
      if (response.data?.access_token) {
        dispatch(setToken(response.data.access_token));
        localStorage.setItem('token', response.data.access_token); // Keep for backward compatibility
      }
      if (response.data?.user) {
        dispatch(setUser(response.data.user));
        localStorage.setItem('user', JSON.stringify(response.data.user)); // Keep for backward compatibility
      }

      toast.success('OTP Verified Successfully!');

      setTimeout(() => {
        // Redirect based on verification status and user role
        const user = response.data?.user;
        const role = user?.role?.toLowerCase();
        const isVerified = user?.isEmailVerified;
        
        // If user is verified, redirect to homepage regardless of role
        if (isVerified) {
          window.location.href = '/';
        } else if (role === 'admin') {
          window.location.href = '/admin';
        } else if (role === 'provider') {
          window.location.href = '/provider/dashboard';
        } else {
          // Customer or default - redirect to home
          window.location.href = '/';
        }
      }, 1000);
    } catch (err: any) {
      const errorMsg = err.response?.data?.message || 'Invalid OTP';

      toast.error(errorMsg);

      setErrors((prev) => ({
        ...prev,
        otp: errorMsg,
      }));
    }
  };

  // ---------------- EMAIL REGISTER ----------------
  const registerEmail = async () => {
    clearErrors();

    let hasError = false;

    if (!firstName.trim()) {
      setErrors((prev) => ({ ...prev, firstName: 'First name is required' }));
      hasError = true;
    }
    if (!lastName.trim()) {
      setErrors((prev) => ({ ...prev, lastName: 'Last name is required' }));
      hasError = true;
    }
    if (!email.trim()) {
      setErrors((prev) => ({ ...prev, email: 'Email is required' }));
      hasError = true;
    }
    if (!password.trim()) {
      setErrors((prev) => ({ ...prev, password: 'Password is required' }));
      hasError = true;
    }
    if (!confirmPassword.trim()) {
      setErrors((prev) => ({
        ...prev,
        confirmPassword: 'Confirm password is required',
      }));
      hasError = true;
    }

    if (hasError) return;

    const fullName = `${firstName} ${lastName}`;

    try {
      const response = await api.post('/auth/email/register', {
        fullName,
        email,
        password,
        confirmPassword,
      });

      // Store token and user data in Redux
      if (response.data?.access_token) {
        dispatch(setToken(response.data.access_token));
        localStorage.setItem('token', response.data.access_token); // Keep for backward compatibility
      }
      if (response.data?.user) {
        dispatch(setUser(response.data.user));
        localStorage.setItem('user', JSON.stringify(response.data.user)); // Keep for backward compatibility
      }

      toast.success('Registered Successfully! Please verify your email.');

      // Redirect based on verification status and user role
      const user = response.data?.user;
      const role = user?.role?.toLowerCase();
      const isVerified = user?.isEmailVerified;
      
      // If email is not verified, redirect to verification page
      if (!isVerified) {
        window.location.href = `/verify-email?email=${encodeURIComponent(user.email)}`;
      } else if (isVerified) {
        // If user is verified, redirect to homepage regardless of role
        window.location.href = '/';
      } else if (role === 'admin') {
        window.location.href = '/admin';
      } else if (role === 'provider') {
        window.location.href = '/provider/dashboard';
      } else {
        // Customer or default - redirect to home
        window.location.href = '/';
      }
    } catch (err: any) {
      setErrors((prev) => ({
        ...prev,
        email: err.response?.data?.message || 'Registration failed',
      }));
    }
  };

  // ---------------- EMAIL LOGIN ----------------
  const loginEmail = async () => {
    clearErrors();

    if (!email.trim()) {
      setErrors((prev) => ({ ...prev, email: 'Email is required' }));
      return;
    }

    if (!password.trim()) {
      setErrors((prev) => ({ ...prev, password: 'Password is required' }));
      return;
    }

    try {
      const response = await api.post('/auth/email/login', { email, password });

      // Store token and user data in Redux
      if (response.data?.access_token) {
        dispatch(setToken(response.data.access_token));
        localStorage.setItem('token', response.data.access_token); // Keep for backward compatibility
      }
      if (response.data?.user) {
        dispatch(setUser(response.data.user));
        localStorage.setItem('user', JSON.stringify(response.data.user)); // Keep for backward compatibility
      }

      toast.success('Login Successful!');

      // Redirect based on verification status and user role
      const user = response.data?.user;
      const role = user?.role?.toLowerCase();
      const isVerified = user?.isEmailVerified;
      
      console.log('Login successful - User role:', role, 'Verified:', isVerified, 'User data:', user);
      
      // If email is not verified, show message and option to verify
      if (!isVerified && user.email) {
        toast(
          (t) => (
            <div className="flex items-center gap-3">
              <span>📧 Please verify your email address</span>
              <button
                onClick={() => {
                  toast.dismiss(t.id);
                  window.location.href = `/verify-email?email=${encodeURIComponent(user.email)}`;
                }}
                className="px-3 py-1 bg-white text-blue-600 rounded-lg font-semibold hover:bg-gray-100"
              >
                Verify Now
              </button>
            </div>
          ),
          {
            duration: 5000,
          }
        );
      }
      
      // If user is verified, redirect to homepage regardless of role
      if (isVerified) {
        window.location.href = '/';
      } else if (role === 'admin') {
        window.location.href = '/admin';
      } else if (role === 'provider') {
        window.location.href = '/provider/dashboard';
      } else {
        // Customer or default - redirect to home
        console.log('Redirecting customer to home page');
        window.location.href = '/';
      }
    } catch (err: any) {
      setErrors((prev) => ({
        ...prev,
        email: err.response?.data?.message || 'Login failed',
      }));
    }
  };

  return (
    <div className="w-full max-w-lg mx-auto mt-8 mb-8">
      {/* Main Card */}
      <div className="relative bg-white/95 backdrop-blur-xl border-2 border-gray-200 rounded-3xl shadow-2xl overflow-hidden transition-all duration-300 hover:shadow-3xl">
        {/* Decorative gradient background */}
        <div className="absolute inset-0 bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 opacity-50"></div>
        <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-blue-400/20 to-purple-400/20 rounded-full blur-3xl -mr-32 -mt-32"></div>
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-gradient-to-br from-pink-400/20 to-orange-400/20 rounded-full blur-3xl -ml-32 -mb-32"></div>
        
        <div className="relative z-10 px-8 py-10">
          {/* Title */}
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-600 rounded-2xl mb-4 shadow-lg">
              <span className="text-3xl"></span>
            </div>
            <h2 className="text-4xl font-black text-gray-900 mb-2 tracking-tight">
              Welcome to <span className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">ServiceHub</span>
            </h2>
            <p className="text-sm font-semibold text-gray-600">
              {activeTab === 'phone' 
                ? 'Sign up with your phone number' 
                : isLoginMode 
                ? 'Login to your account' 
                : 'Create your account with email'}
            </p>
          </div>

          {/* TABS */}
          <div className="flex bg-gray-100 rounded-2xl p-1.5 mb-6 border-2 border-gray-200">
            <button
              className={`flex-1 py-3 px-4 rounded-xl font-black text-sm transition-all duration-300 ${
                activeTab === 'phone'
                  ? 'bg-gradient-to-r from-gray-900 to-black text-white shadow-lg transform scale-105'
                  : 'text-gray-600 hover:text-gray-900 hover:bg-white'
              }`}
              onClick={() => {
                setActiveTab('phone');
                setIsLoginMode(false);
                clearErrors();
              }}
            >
              PHONE
            </button>

            <button
              className={`flex-1 py-3 px-4 rounded-xl font-black text-sm transition-all duration-300 ${
                activeTab === 'email'
                  ? 'bg-gradient-to-r from-gray-900 to-black text-white shadow-lg transform scale-105'
                  : 'text-gray-600 hover:text-gray-900 hover:bg-white'
              }`}
              onClick={() => {
                setActiveTab('email');
                setIsLoginMode(false);
                clearErrors();
              }}
            >
              EMAIL
            </button>
          </div>

          {/* ---------------- PHONE UI ---------------- */}
          {activeTab === 'phone' && (
            <>
              <div className="mb-6">
                <label className="block text-sm font-black text-gray-900 mb-3 flex items-center gap-2">
                  PHONE NUMBER
                </label>
                <div className="flex items-center border-2 border-gray-200 rounded-2xl w-full px-5 py-4 bg-white/80 backdrop-blur-sm focus-within:border-blue-500 focus-within:ring-4 focus-within:ring-blue-500/20 transition-all duration-300 shadow-sm hover:shadow-md">
                  <span className="mr-3 font-black text-gray-900 text-lg bg-gray-100 px-3 py-1.5 rounded-xl">+91</span>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Enter your phone number"
                    className="flex-1 outline-none text-gray-900 placeholder-gray-400 text-base font-semibold"
                    maxLength={10}
                  />
                </div>
                {errors.phone && (
                  <p className="text-red-600 text-sm mt-2 flex items-center gap-2 font-semibold bg-red-50 px-3 py-2 rounded-xl">
                    {errors.phone}
                  </p>
                )}
              </div>

              <button
                onClick={sendOtp}
                className="w-full bg-gradient-to-r from-gray-900 via-gray-800 to-black text-white px-6 py-4 rounded-2xl font-black text-base shadow-xl hover:shadow-2xl transform hover:-translate-y-1 hover:scale-[1.02] transition-all duration-300 active:scale-95 relative overflow-hidden group"
              >
                <span className="absolute inset-0 bg-gradient-to-r from-blue-600 to-purple-600 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></span>
                <span className="relative z-10 flex items-center justify-center gap-2">
                  SEND OTP
                  <span className="group-hover:translate-x-1 transition-transform">→</span>
                </span>
              </button>

              {/* SHOW OTP FIELD ONLY AFTER SEND OTP */}
              {otpSent && (
                <div className="mt-6 animate-fadeIn">
                  <label className="block text-sm font-black text-gray-900 mb-3 flex items-center gap-2">
                    VERIFY OTP
                  </label>
                  <input
                    type="text"
                    value={otp}
                    placeholder="Enter 6-digit OTP"
                    onChange={(e) => setOtp(e.target.value)}
                    maxLength={6}
                    className="w-full border-2 border-gray-200 rounded-2xl px-4 py-4 text-center text-3xl font-black tracking-[0.5em] text-gray-900 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/20 transition-all duration-300 shadow-sm hover:shadow-md bg-white/80 backdrop-blur-sm"
                  />
                  {errors.otp && (
                    <p className="text-red-600 text-sm mt-2 flex items-center gap-2 font-semibold bg-red-50 px-3 py-2 rounded-xl">
                      {errors.otp}
                    </p>
                  )}

                  <button
                    onClick={verifyOtp}
                    className="w-full bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 text-white py-4 mt-4 rounded-2xl font-black text-base shadow-xl hover:shadow-2xl transform hover:-translate-y-1 hover:scale-[1.02] transition-all duration-300 active:scale-95 relative overflow-hidden group"
                  >
                    <span className="absolute inset-0 bg-gradient-to-r from-purple-600 to-pink-600 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></span>
                    <span className="relative z-10 flex items-center justify-center gap-2">
                      VERIFY & CONTINUE
                      <span className="group-hover:translate-x-1 transition-transform">→</span>
                    </span>
                  </button>
                </div>
              )}

              <div className="flex items-center my-6">
                <span className="flex-grow border-t border-gray-200" />
                <span className="mx-4 text-sm text-gray-500 font-medium">OR</span>
                <span className="flex-grow border-t border-gray-200" />
              </div>

              <GoogleAuth />

              <p className="text-center mt-6 text-sm text-gray-600">
                Already have an account?{' '}
                <span
                  className="text-gray-900 font-semibold cursor-pointer hover:underline transition-all duration-200"
                  onClick={() => {
                    setActiveTab('email');
                    setIsLoginMode(true);
                    clearErrors();
                  }}
                >
                  Login
                </span>
              </p>

            </>
          )}

          {/* ---------------- EMAIL UI ---------------- */}
          {activeTab === 'email' && (
            <>
              {isLoginMode ? (
                <>
                  {/* LOGIN */}
                  <div className="mb-6">
                    <label className="block text-sm font-black text-gray-900 mb-3 flex items-center gap-2">
                      EMAIL
                    </label>
                    <input
                      type="email"
                      className="w-full border-2 border-gray-200 rounded-2xl px-5 py-4 text-gray-900 font-semibold focus:border-blue-500 focus:ring-4 focus:ring-blue-500/20 transition-all duration-300 outline-none shadow-sm hover:shadow-md bg-white/80 backdrop-blur-sm"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Enter your email"
                    />
                    {errors.email && (
                      <p className="text-red-600 text-sm mt-2 flex items-center gap-2 font-semibold bg-red-50 px-3 py-2 rounded-xl">
                        {errors.email}
                      </p>
                    )}
                  </div>

                  <div className="mb-6">
                    <label className="block text-sm font-black text-gray-900 mb-3 flex items-center gap-2">
                      PASSWORD
                    </label>
                    <input
                      type="password"
                      className="w-full border-2 border-gray-200 rounded-2xl px-5 py-4 text-gray-900 font-semibold focus:border-blue-500 focus:ring-4 focus:ring-blue-500/20 transition-all duration-300 outline-none shadow-sm hover:shadow-md bg-white/80 backdrop-blur-sm"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                    />
                    {errors.password && (
                      <p className="text-red-600 text-sm mt-2 flex items-center gap-2 font-semibold bg-red-50 px-3 py-2 rounded-xl">
                        {errors.password}
                      </p>
                    )}
                  </div>

                  <button
                    onClick={loginEmail}
                    className="w-full bg-gradient-to-r from-gray-900 via-gray-800 to-black text-white py-4 rounded-2xl font-black text-base shadow-xl hover:shadow-2xl transform hover:-translate-y-1 hover:scale-[1.02] transition-all duration-300 active:scale-95 relative overflow-hidden group"
                  >
                    <span className="absolute inset-0 bg-gradient-to-r from-blue-600 to-purple-600 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></span>
                    <span className="relative z-10 flex items-center justify-center gap-2">
                      LOGIN
                      <span className="group-hover:translate-x-1 transition-transform">→</span>
                    </span>
                  </button>

                  <div className="flex items-center my-6">
                    <span className="flex-grow border-t border-gray-200" />
                    <span className="mx-4 text-sm text-gray-500 font-medium">OR</span>
                    <span className="flex-grow border-t border-gray-200" />
                  </div>

                  <GoogleAuth />

                  <p className="text-center mt-6 text-sm text-gray-600">
                    Don't have an account?{' '}
                    <span
                      className="text-gray-900 font-semibold cursor-pointer hover:underline transition-all duration-200"
                      onClick={() => {
                        setIsLoginMode(false);
                        clearErrors();
                      }}
                    >
                      Register
                    </span>
                  </p>
                </>
              ) : (
                <>
                  {/* REGISTER */}
                  <div className="mb-5">
                    <label className="block text-sm font-black text-gray-900 mb-3 flex items-center gap-2">
                      FIRST NAME
                    </label>
                    <input
                      type="text"
                      className="w-full border-2 border-gray-200 rounded-2xl px-5 py-4 text-gray-900 font-semibold focus:border-blue-500 focus:ring-4 focus:ring-blue-500/20 transition-all duration-300 outline-none shadow-sm hover:shadow-md bg-white/80 backdrop-blur-sm"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      placeholder="Enter your first name"
                    />
                    {errors.firstName && (
                      <p className="text-red-600 text-sm mt-2 flex items-center gap-2 font-semibold bg-red-50 px-3 py-2 rounded-xl">
                        {errors.firstName}
                      </p>
                    )}
                  </div>

                  <div className="mb-5">
                    <label className="block text-sm font-black text-gray-900 mb-3 flex items-center gap-2">
                      LAST NAME
                    </label>
                    <input
                      type="text"
                      className="w-full border-2 border-gray-200 rounded-2xl px-5 py-4 text-gray-900 font-semibold focus:border-blue-500 focus:ring-4 focus:ring-blue-500/20 transition-all duration-300 outline-none shadow-sm hover:shadow-md bg-white/80 backdrop-blur-sm"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      placeholder="Enter your last name"
                    />
                    {errors.lastName && (
                      <p className="text-red-600 text-sm mt-2 flex items-center gap-2 font-semibold bg-red-50 px-3 py-2 rounded-xl">
                        {errors.lastName}
                      </p>
                    )}
                  </div>

                  <div className="mb-5">
                    <label className="block text-sm font-black text-gray-900 mb-3 flex items-center gap-2">
                      EMAIL
                    </label>
                    <input
                      type="email"
                      className="w-full border-2 border-gray-200 rounded-2xl px-5 py-4 text-gray-900 font-semibold focus:border-blue-500 focus:ring-4 focus:ring-blue-500/20 transition-all duration-300 outline-none shadow-sm hover:shadow-md bg-white/80 backdrop-blur-sm"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Enter your email"
                    />
                    {errors.email && (
                      <p className="text-red-600 text-sm mt-2 flex items-center gap-2 font-semibold bg-red-50 px-3 py-2 rounded-xl">
                        {errors.email}
                      </p>
                    )}
                  </div>

                  <div className="mb-5">
                    <label className="block text-sm font-black text-gray-900 mb-3 flex items-center gap-2">
                      PASSWORD
                    </label>
                    <input
                      type="password"
                      className="w-full border-2 border-gray-200 rounded-2xl px-5 py-4 text-gray-900 font-semibold focus:border-blue-500 focus:ring-4 focus:ring-blue-500/20 transition-all duration-300 outline-none shadow-sm hover:shadow-md bg-white/80 backdrop-blur-sm"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Create a password"
                    />
                    {errors.password && (
                      <p className="text-red-600 text-sm mt-2 flex items-center gap-2 font-semibold bg-red-50 px-3 py-2 rounded-xl">
                        {errors.password}
                      </p>
                    )}
                  </div>

                  <div className="mb-6">
                    <label className="block text-sm font-black text-gray-900 mb-3 flex items-center gap-2">
                      CONFIRM PASSWORD
                    </label>
                    <input
                      type="password"
                      className="w-full border-2 border-gray-200 rounded-2xl px-5 py-4 text-gray-900 font-semibold focus:border-blue-500 focus:ring-4 focus:ring-blue-500/20 transition-all duration-300 outline-none shadow-sm hover:shadow-md bg-white/80 backdrop-blur-sm"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Confirm your password"
                    />
                    {errors.confirmPassword && (
                      <p className="text-red-600 text-sm mt-2 flex items-center gap-2 font-semibold bg-red-50 px-3 py-2 rounded-xl">
                        {errors.confirmPassword}
                      </p>
                    )}
                  </div>

                  <button
                    onClick={registerEmail}
                    className="w-full bg-gradient-to-r from-gray-900 via-gray-800 to-black text-white py-4 rounded-2xl font-black text-base shadow-xl hover:shadow-2xl transform hover:-translate-y-1 hover:scale-[1.02] transition-all duration-300 active:scale-95 relative overflow-hidden group"
                  >
                    <span className="absolute inset-0 bg-gradient-to-r from-blue-600 to-purple-600 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></span>
                    <span className="relative z-10 flex items-center justify-center gap-2">
                      REGISTER
                      <span className="group-hover:translate-x-1 transition-transform">→</span>
                    </span>
                  </button>

                  <div className="flex items-center my-6">
                    <span className="flex-grow border-t border-gray-200" />
                    <span className="mx-4 text-sm text-gray-500 font-medium">OR</span>
                    <span className="flex-grow border-t border-gray-200" />
                  </div>

                  <GoogleAuth />

                  <p className="text-center mt-6 text-sm text-gray-600">
                    Already have an account?{' '}
                    <span
                      className="text-gray-900 font-semibold cursor-pointer hover:underline transition-all duration-200"
                      onClick={() => {
                        setIsLoginMode(true);
                        clearErrors();
                      }}
                    >
                      Login
                    </span>
                  </p>
                </>
              )}
            </>
          )}

          {/* Register as Provider Link */}
          <Link
            href="/provider/register"
            className="w-full border-2 border-gray-200 rounded-2xl py-4 mt-4 text-sm font-black text-gray-700 hover:border-gray-400 hover:bg-gradient-to-r hover:from-gray-50 hover:to-gray-100 transition-all duration-300 active:scale-95 flex items-center justify-center gap-2 shadow-sm hover:shadow-md"
          >
            <span className="text-lg"></span>
            Register as Provider
            <span className="text-lg">→</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
