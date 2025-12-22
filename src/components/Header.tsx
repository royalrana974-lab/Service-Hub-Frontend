'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { useAppDispatch } from '@/store/hooks';
import { clearToken } from '@/store/slices/authSlice';
import { clearUser } from '@/store/slices/userSlice';

export default function Header() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const [providerPortalUrl, setProviderPortalUrl] = useState('/provider/register');
  const [isAdmin, setIsAdmin] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isCustomer, setIsCustomer] = useState(false);
  const [isProvider, setIsProvider] = useState(false);

  const checkAuthStatus = () => {
    // Check if user is logged in and their role
    const token = localStorage.getItem('token');
    const userData = localStorage.getItem('user');

    if (token && userData) {
      setIsLoggedIn(true);
      try {
        const user = JSON.parse(userData);
        const userRole = user.role?.toLowerCase();
        
        if (userRole === 'provider') {
          setProviderPortalUrl('/provider/dashboard');
          setIsProvider(true);
          setIsAdmin(false);
          setIsCustomer(false);
        } else if (userRole === 'admin') {
          setIsAdmin(true);
          setIsProvider(false);
          setIsCustomer(false);
        } else {
          // User is a customer (not admin, not provider)
          setIsAdmin(false);
          setIsProvider(false);
          setIsCustomer(true);
        }
      } catch (error) {
        // If parsing fails, keep default values
        console.error('Error parsing user data:', error);
        setIsAdmin(false);
        setIsProvider(false);
        setIsCustomer(false);
      }
    } else {
      setIsLoggedIn(false);
      setIsAdmin(false);
      setIsProvider(false);
      setIsCustomer(false);
    }
  };

  useEffect(() => {
    // Check auth status on mount
    checkAuthStatus();

    // Listen for storage changes (when user logs in/out in another tab)
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'token' || e.key === 'user') {
        checkAuthStatus();
      }
    };

    window.addEventListener('storage', handleStorageChange);

    // Also listen for custom events (for same-tab logout)
    const handleAuthChange = () => {
      checkAuthStatus();
    };

    window.addEventListener('authChange', handleAuthChange);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('authChange', handleAuthChange);
    };
  }, []);

  const handleProviderPortal = () => {
    try {
      const userData = localStorage.getItem('user');
      if (userData) {
        const user = JSON.parse(userData);
        const role = user?.role?.toLowerCase();
        if (role === 'provider') {
          router.push('/provider/dashboard');
          return;
        }
      }
    } catch (err) {
      console.error('Error reading user data for provider portal', err);
    }
    router.push('/provider/register');
  };

  const handleLogout = () => {
    // Clear Redux state
    dispatch(clearToken());
    dispatch(clearUser());
    
    // Clear localStorage and sessionStorage
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    sessionStorage.clear();
    
    // Reset component state
    setIsLoggedIn(false);
    setIsAdmin(false);
    setIsProvider(false);
    setIsCustomer(false);
    setProviderPortalUrl('/provider/register');
    
    // Dispatch custom event to update header in same tab
    window.dispatchEvent(new Event('authChange'));
    
    toast.success('Logged out successfully');
    router.push('/');
  };

  return (
    <header className="w-full border-b border-gray-200 bg-white/95 backdrop-blur-sm sticky top-0 z-50 shadow-sm">
      <div className="max-w-7xl mx-auto flex justify-between items-center px-6 py-4">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-3 group">
          <div className="bg-gradient-to-br from-gray-900 to-black text-white w-10 h-10 rounded-lg flex items-center justify-center font-bold text-lg shadow-md group-hover:shadow-lg transition-shadow">
            S
          </div>
          <span className="text-xl font-extrabold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">
            ServiceHub
          </span>
        </Link>

        {/* Menu */}
        <nav className="hidden md:flex items-center gap-8">
          <Link
            href="/"
            className="text-gray-700 hover:text-black font-semibold transition-colors relative group"
          >
            Home
            <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-black group-hover:w-full transition-all duration-300"></span>
          </Link>
          <Link
            href="/services"
            className="text-gray-700 hover:text-black font-semibold transition-colors relative group"
          >
            Services
            <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-black group-hover:w-full transition-all duration-300"></span>
          </Link>
          {isCustomer && (
            <Link
              href="/chat"
              className="text-gray-700 hover:text-black font-semibold transition-colors relative group"
            >
              Messages
              <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-black group-hover:w-full transition-all duration-300"></span>
            </Link>
          )}
          {isCustomer && (
            <Link
              href="/bookings"
              className="text-gray-700 hover:text-black font-semibold transition-colors relative group"
            >
              My Bookings
              <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-black group-hover:w-full transition-all duration-300"></span>
            </Link>
          )}
        </nav>

        {/* Right Buttons */}
        <div className="flex items-center gap-3">
          {isCustomer && (
            <Link
              href="/chat"
              className="relative p-2 text-gray-700 hover:text-black transition-colors"
              title="Messages"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                />
              </svg>
            </Link>
          )}
          <button
            onClick={handleProviderPortal}
            className="hidden sm:block px-5 py-2 text-gray-700 hover:text-black font-semibold transition-colors"
            type="button"
          >
            Provider Portal
          </button>
          {isAdmin && (
            <Link
              href="/admin"
              className="bg-gradient-to-r from-black to-gray-800 text-white px-5 py-2 rounded-lg font-semibold hover:shadow-lg transform hover:-translate-y-0.5 transition-all duration-200"
            >
              Admin
            </Link>
          )}
          {isLoggedIn ? (
            <button
              onClick={handleLogout}
              className="flex items-center gap-2 px-5 py-2 border border-gray-300 rounded-lg text-gray-700 font-semibold hover:bg-gray-50 hover:border-gray-400 transition-colors"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                />
              </svg>
              Logout
            </button>
          ) : (
            <Link
              href="/login"
              className="bg-gradient-to-r from-black to-gray-800 text-white px-5 py-2 rounded-lg font-semibold hover:shadow-lg transform hover:-translate-y-0.5 transition-all duration-200 flex items-center gap-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1"
                />
              </svg>
              Login
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
