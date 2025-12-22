'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import LoginBox from '@/components/LoginBox';
import toast from 'react-hot-toast';
import { useAppSelector } from '@/store/hooks';

function LoginPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = useAppSelector((state) => state.auth.token);
  const user = useAppSelector((state) => state.user.user);
  const [hasCheckedRedirect, setHasCheckedRedirect] = useState(false);
  const [isRedirecting, setIsRedirecting] = useState(false);

  // Check if user is already logged in and redirect to appropriate dashboard
  useEffect(() => {
    if (hasCheckedRedirect || isRedirecting) return; // Only check once
    
    // Check if this is a redirect from a protected page (to avoid redirect loops)
    const authRedirect = sessionStorage.getItem('auth_redirect');
    if (authRedirect === 'true') {
      // Clear the flag and allow user to see login page
      sessionStorage.removeItem('auth_redirect');
      setHasCheckedRedirect(true);
      return;
    }
    
    // Helper function to get user data from multiple sources
    const getUserData = () => {
      // Priority 1: Redux state (most up-to-date)
      if (user && token) {
        return { user, token };
      }
      
      // Priority 2: localStorage (fallback)
      const localToken = localStorage.getItem('token');
      const localUser = localStorage.getItem('user');
      
      if (localToken && localUser) {
        try {
          const parsedUser = typeof localUser === 'string' ? JSON.parse(localUser) : localUser;
          return { user: parsedUser, token: localToken };
        } catch (error) {
          console.error('Error parsing user data from localStorage:', error);
          // Clear invalid data
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          return null;
        }
      }
      
      return null;
    };

    const authData = getUserData();
    
    // If user is logged in, redirect to appropriate dashboard
    if (authData && authData.user && authData.token) {
      try {
        const role = authData.user?.role?.toLowerCase();
        
        setHasCheckedRedirect(true);
        
        // Redirect immediately based on role (silent redirect, no loading state)
        // Use window.location for instant redirect without showing loading state
        if (role === 'admin') {
          window.location.href = '/admin';
        } else if (role === 'provider') {
          window.location.href = '/provider/dashboard';
        } else {
          // Customer or default - redirect to home
          window.location.href = '/';
        }
      } catch (error) {
        // If parsing fails, clear invalid data and let user login
        console.error('Error processing user data:', error);
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        setHasCheckedRedirect(true);
        setIsRedirecting(false);
      }
    } else {
      // No valid auth data - mark as checked so we don't keep checking
      setHasCheckedRedirect(true);
    }
  }, [router, hasCheckedRedirect, isRedirecting, token, user]);

  // Handle Google OAuth callback
  useEffect(() => {
    const token = searchParams.get('token');
    const error = searchParams.get('error');
    const user = searchParams.get('user');

    if (error) {
      toast.error(error || 'Google authentication failed');
      // Clean up URL
      window.history.replaceState({}, document.title, window.location.pathname);
      return;
    }

    if (token && user) {
      try {
        // Decode token and user (they come URL-encoded from backend)
        const decodedToken = decodeURIComponent(token);
        const decodedUser = decodeURIComponent(user);
        
        console.log('Received token length:', decodedToken.length);
        console.log('Received user data:', decodedUser);
        
        // Store token and user data (Redux will sync automatically via persist)
        localStorage.setItem('token', decodedToken);
        localStorage.setItem('user', decodedUser);

        // Verify storage
        const storedToken = localStorage.getItem('token');
        const storedUser = localStorage.getItem('user');
        console.log('Stored token:', storedToken ? 'Yes' : 'No', 'Length:', storedToken?.length);
        console.log('Stored user:', storedUser ? 'Yes' : 'No');

        // Parse user data to get role and verification status
        const userData = JSON.parse(decodedUser);
        const role = userData?.role?.toLowerCase();
        const isVerified = userData?.isEmailVerified;

        console.log('Google auth successful - User:', userData, 'Role:', role, 'Verified:', isVerified);

        toast.success('Google sign-in successful! Redirecting...');

        // Use window.location for full page reload to ensure auth state is recognized
        // Small delay to ensure localStorage is written
        setTimeout(() => {
          // If user is verified, redirect to homepage regardless of role
          if (isVerified) {
            window.location.href = '/';
          } else if (role === 'admin') {
            window.location.href = '/admin';
          } else if (role === 'provider') {
            window.location.href = '/provider/dashboard';
          } else {
            window.location.href = '/';
          }
        }, 300);
      } catch (err) {
        console.error('Error processing Google auth callback:', err);
        console.error('Token:', token);
        console.error('User:', user);
        toast.error('Failed to process Google authentication');
      }
    }
  }, [searchParams, router]);

  // Show loading state while checking redirect
  if (isRedirecting) {
    return (
      <main className="flex justify-center items-center min-h-screen">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
          <p className="text-gray-500 text-sm mt-4">Redirecting to dashboard...</p>
        </div>
      </main>
    );
  }

  return (
    <main className="flex justify-center items-start py-20">
      <LoginBox />
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={
      <main className="flex justify-center items-start py-20">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
          <p className="text-gray-500 text-sm mt-4">Loading...</p>
        </div>
      </main>
    }>
      <LoginPageContent />
    </Suspense>
  );
}
