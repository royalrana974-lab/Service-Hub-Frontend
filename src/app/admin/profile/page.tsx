'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { api } from '@/api';
import toast from 'react-hot-toast';

interface UserProfile {
  _id: string;
  phoneNumber?: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  role?: string;
  authMethod?: string;
  isPhoneVerified?: boolean;
  isEmailVerified?: boolean;
  profilePicture?: string;
  createdAt?: string;
  updatedAt?: string;
}

export default function AdminProfile() {
  const router = useRouter();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  
  // Edit states for personal info
  const [editingPersonal, setEditingPersonal] = useState(false);
  const [personalForm, setPersonalForm] = useState({
    firstName: '',
    lastName: '',
    phoneNumber: '',
  });
  const [savingPersonal, setSavingPersonal] = useState(false);

  useEffect(() => {
    // Check authentication
    const token = localStorage.getItem('token');
    const userData = localStorage.getItem('user');

    if (!token || !userData) {
      toast.error('Please login to access profile');
      router.push('/login');
      return;
    }

    try {
      const user = JSON.parse(userData);
      if (user.role?.toLowerCase() !== 'admin') {
        toast.error('Access denied. Admin role required.');
        router.push('/login');
        return;
      }
    } catch (error) {
      toast.error('Invalid user data. Please login again.');
      router.push('/login');
      return;
    }

    fetchProfile();
  }, [router]);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const response = await api.get('/user/profile');
      setProfile(response.data);
      setPersonalForm({
        firstName: response.data.firstName || '',
        lastName: response.data.lastName || '',
        phoneNumber: response.data.phoneNumber || '',
      });
    } catch (error: any) {
      console.error('Error fetching profile:', error);
      if (error?.response?.status === 401) {
        toast.error('Session expired. Please login again.');
        router.push('/login');
      } else {
        toast.error(error?.response?.data?.message || 'Failed to load profile');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSavePersonal = async () => {
    try {
      setSavingPersonal(true);
      const response = await api.put('/user/profile', personalForm);
      setProfile(response.data);
      setEditingPersonal(false);
      toast.success('Personal information updated successfully!');
    } catch (error: any) {
      console.error('Error updating personal info:', error);
      toast.error(error?.response?.data?.message || 'Failed to update personal information');
    } finally {
      setSavingPersonal(false);
    }
  };

  const handleCancelPersonal = () => {
    setPersonalForm({
      firstName: profile?.firstName || '',
      lastName: profile?.lastName || '',
      phoneNumber: profile?.phoneNumber || '',
    });
    setEditingPersonal(false);
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    sessionStorage.clear();
    toast.success('Logged out successfully');
    router.push('/login');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mb-4"></div>
          <p className="text-gray-600 font-semibold">Loading profile...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
      {/* Header */}
      <header className="relative bg-gradient-to-r from-slate-900 via-gray-900 to-black text-white shadow-xl overflow-hidden">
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
            <h1 className="text-2xl font-black text-white">Admin Profile</h1>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/admin"
              className="flex items-center gap-2 px-5 py-2.5 bg-white/10 backdrop-blur-sm border border-white/20 rounded-xl hover:bg-white/20 transition-all duration-300 font-semibold"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              <span>Back to Dashboard</span>
            </Link>
            <button
              onClick={handleLogout}
              className="flex items-center gap-2 px-5 py-2.5 bg-red-500/20 backdrop-blur-sm border border-red-400/30 rounded-xl hover:bg-red-500/30 transition-all duration-300 font-semibold"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
              <span>Logout</span>
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-6 py-10">
        {/* Profile Card */}
        <div className="bg-white rounded-2xl border-2 border-gray-200 shadow-xl overflow-hidden">
          {/* Profile Header */}
          <div className="bg-gradient-to-r from-blue-600 to-purple-600 px-8 py-10 text-white">
            <div className="flex items-center gap-6">
              <div className="w-24 h-24 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center border-4 border-white/30 shadow-lg">
                {profile?.profilePicture ? (
                  <img
                    src={profile.profilePicture}
                    alt="Profile"
                    className="w-full h-full rounded-2xl object-cover"
                  />
                ) : (
                  <span className="text-5xl font-black">
                    {profile?.firstName?.[0]?.toUpperCase() || profile?.email?.[0]?.toUpperCase() || 'A'}
                  </span>
                )}
              </div>
              <div>
                <h2 className="text-3xl font-black mb-2">
                  {profile?.firstName && profile?.lastName
                    ? `${profile.firstName} ${profile.lastName}`
                    : profile?.email || 'Admin User'}
                </h2>
                <p className="text-blue-100 font-semibold text-lg">
                  {profile?.role?.toUpperCase() || 'ADMIN'}
                </p>
              </div>
            </div>
          </div>

          {/* Profile Details */}
          <div className="p-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Personal Information */}
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-xl font-black text-gray-900 flex items-center gap-2">
                    Personal Information
                  </h3>
                  {!editingPersonal && (
                    <button
                      onClick={() => setEditingPersonal(true)}
                      className="flex items-center gap-1 px-3 py-1.5 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-all duration-300 text-sm font-semibold"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                      </svg>
                      Edit
                    </button>
                  )}
                </div>
                
                <div className="space-y-4">
                  <div>
                    <label className="text-sm font-semibold text-gray-600 block mb-1">First Name</label>
                    {editingPersonal ? (
                      <input
                        type="text"
                        value={personalForm.firstName}
                        onChange={(e) => setPersonalForm({ ...personalForm, firstName: e.target.value })}
                        className="w-full border-2 border-gray-200 rounded-xl px-4 py-2.5 text-gray-900 font-semibold focus:border-blue-500 focus:ring-4 focus:ring-blue-500/20 transition-all duration-300 outline-none"
                        placeholder="Enter first name"
                      />
                    ) : (
                      <p className="text-gray-900 font-semibold text-lg">
                        {profile?.firstName || 'Not set'}
                      </p>
                    )}
                  </div>
                  
                  <div>
                    <label className="text-sm font-semibold text-gray-600 block mb-1">Last Name</label>
                    {editingPersonal ? (
                      <input
                        type="text"
                        value={personalForm.lastName}
                        onChange={(e) => setPersonalForm({ ...personalForm, lastName: e.target.value })}
                        className="w-full border-2 border-gray-200 rounded-xl px-4 py-2.5 text-gray-900 font-semibold focus:border-blue-500 focus:ring-4 focus:ring-blue-500/20 transition-all duration-300 outline-none"
                        placeholder="Enter last name"
                      />
                    ) : (
                      <p className="text-gray-900 font-semibold text-lg">
                        {profile?.lastName || 'Not set'}
                      </p>
                    )}
                  </div>
                  
                  <div>
                    <label className="text-sm font-semibold text-gray-600 block mb-1">Email Address</label>
                    <p className="text-gray-900 font-semibold text-lg">
                      {profile?.email || 'Not set'}
                    </p>
                    {profile?.email && (
                      <span className={`inline-flex items-center gap-1 mt-1 px-2 py-1 rounded-lg text-xs font-semibold ${
                        profile.isEmailVerified
                          ? 'bg-green-100 text-green-700'
                          : 'bg-yellow-100 text-yellow-700'
                      }`}>
                        {profile.isEmailVerified ? 'Verified' : 'Not Verified'}
                      </span>
                    )}
                  </div>
                  
                  <div>
                    <label className="text-sm font-semibold text-gray-600 block mb-1">Phone Number</label>
                    {editingPersonal ? (
                      <input
                        type="text"
                        value={personalForm.phoneNumber}
                        onChange={(e) => setPersonalForm({ ...personalForm, phoneNumber: e.target.value })}
                        className="w-full border-2 border-gray-200 rounded-xl px-4 py-2.5 text-gray-900 font-semibold focus:border-blue-500 focus:ring-4 focus:ring-blue-500/20 transition-all duration-300 outline-none"
                        placeholder="Enter phone number"
                      />
                    ) : (
                      <>
                        <p className="text-gray-900 font-semibold text-lg">
                          {profile?.phoneNumber || 'Not set'}
                        </p>
                        {profile?.phoneNumber && (
                          <span className={`inline-flex items-center gap-1 mt-1 px-2 py-1 rounded-lg text-xs font-semibold ${
                            profile.isPhoneVerified
                              ? 'bg-green-100 text-green-700'
                              : 'bg-yellow-100 text-yellow-700'
                          }`}>
                            {profile.isPhoneVerified ? 'Verified' : 'Not Verified'}
                          </span>
                        )}
                      </>
                    )}
                  </div>

                  {editingPersonal && (
                    <div className="flex gap-3 pt-2">
                      <button
                        onClick={handleSavePersonal}
                        disabled={savingPersonal}
                        className="flex-1 bg-gradient-to-r from-blue-600 to-purple-600 text-white px-4 py-2.5 rounded-xl font-semibold hover:shadow-lg transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {savingPersonal ? 'Saving...' : 'Save'}
                      </button>
                      <button
                        onClick={handleCancelPersonal}
                        disabled={savingPersonal}
                        className="flex-1 bg-gray-200 text-gray-700 px-4 py-2.5 rounded-xl font-semibold hover:bg-gray-300 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Account Information */}
              <div className="space-y-6">
                <h3 className="text-xl font-black text-gray-900 mb-4 flex items-center gap-2">
                  <span className="text-2xl"></span>
                  Account Information
                </h3>
                
                <div className="space-y-4">
                  {/* <div>
                    <label className="text-sm font-semibold text-gray-600 block mb-1">User ID</label>
                    <p className="text-gray-900 font-semibold text-sm break-all">
                      {profile?._id || 'N/A'}
                    </p>
                  </div> */}
                  
                  <div>
                    <label className="text-sm font-semibold text-gray-600 block mb-1">Role</label>
                    <span className="inline-flex items-center px-3 py-1 rounded-lg text-sm font-black bg-gradient-to-r from-blue-500 to-purple-600 text-white">
                      {profile?.role?.toUpperCase() || 'ADMIN'}
                    </span>
                  </div>
                  
                  <div>
                    <label className="text-sm font-semibold text-gray-600 block mb-1">Authentication Method</label>
                    <p className="text-gray-900 font-semibold text-lg capitalize">
                      {profile?.authMethod || 'Not set'}
                    </p>
                  </div>
                  
                  <div>
                    <label className="text-sm font-semibold text-gray-600 block mb-1">Account Created</label>
                    <p className="text-gray-900 font-semibold text-lg">
                      {formatDate(profile?.createdAt)}
                    </p>
                  </div>
                  
                  <div>
                    <label className="text-sm font-semibold text-gray-600 block mb-1">Last Updated</label>
                    <p className="text-gray-900 font-semibold text-lg">
                      {formatDate(profile?.updatedAt)}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
