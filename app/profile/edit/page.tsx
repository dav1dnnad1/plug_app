'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  User,
  MapPin,
  Briefcase,
  DollarSign,
  Save,
  ArrowLeft,
  Camera,
  AlertCircle,
  CheckCircle,
  Clock,
  Building,
  CreditCard,
} from 'lucide-react';

export default function EditProfilePage() {
  const router = useRouter();
  const supabase = createClient();

  const [currentUser, setCurrentUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Form state
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [location, setLocation] = useState('');
  const [userBio, setUserBio] = useState('');
  
  // Provider-specific
  const [providerTitle, setProviderTitle] = useState('');
  const [providerBio, setProviderBio] = useState('');
  const [responseTime, setResponseTime] = useState('15');
  const [bankName, setBankName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');

  // University (if student)
  const [campusName, setCampusName] = useState('');

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      router.push('/login');
      return;
    }

    const { data: profile, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single();

    if (error) {
      console.error('Error loading profile:', error);
      setLoading(false);
      return;
    }

    setCurrentUser(profile);
    
    // Populate form
    setFullName(profile.full_name || '');
    setUsername(profile.username || '');
    setLocation(profile.location || '');
    setUserBio(profile.user_bio || '');
    setProviderTitle(profile.provider_title || '');
    setProviderBio(profile.provider_bio || '');
    setResponseTime(profile.response_time?.toString() || '15');
    setBankName(profile.bank_name || '');
    setAccountNumber(profile.bank_account_number || '');
    setCampusName(profile.campus_name || '');
    
    setLoading(false);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);

    try {
      const updates = {
        full_name: fullName.trim(),
        username: username.trim().toLowerCase(),
        location: location.trim(),
        user_bio: userBio.trim(),
        provider_title: providerTitle.trim(),
        provider_bio: providerBio.trim(),
        response_time: parseInt(responseTime) || 15,
        bank_name: bankName.trim(),
        bank_account_number: accountNumber.trim(),
        campus_name: campusName.trim(),
        updated_at: new Date().toISOString(),
      };

      const { error } = await supabase
        .from('profiles')
        .update(updates)
        .eq('id', currentUser.id);

      if (error) throw error;

      setMessage({ type: 'success', text: 'Profile updated successfully!' });
      
      // Redirect after 1.5s
      setTimeout(() => {
        router.push('/profile');
      }, 1500);
    } catch (error: any) {
      console.error('Error saving profile:', error);
      setMessage({ type: 'error', text: error.message || 'Failed to save profile' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 pt-20">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-accent border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600 lowercase">loading profile...</p>
        </div>
      </div>
    );
  }

  if (!currentUser) return null;

  const isProvider = currentUser.account_type === 'service_provider' || currentUser.account_type === 'both';

  return (
    <div className="min-h-screen bg-gray-50 pt-24 pb-16">
      <div className="max-w-4xl mx-auto px-4 md:px-6">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <button
            onClick={() => router.back()}
            className="inline-flex items-center text-gray-600 hover:text-accent transition lowercase text-sm mb-4"
          >
            <ArrowLeft className="w-4 h-4 mr-1" />
            back
          </button>
          
          <h1 className="hero-title text-4xl mb-4 lowercase">
            edit profile<span className="text-accent">.</span>
          </h1>
          <p className="text-gray-600 lowercase">
            update your personal information and preferences
          </p>
        </motion.div>

        {/* Message */}
        {message && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className={`glass-card p-4 mb-6 flex items-center gap-3 ${
              message.type === 'success' ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'
            }`}
          >
            {message.type === 'success' ? (
              <CheckCircle className="w-5 h-5 text-green-600" />
            ) : (
              <AlertCircle className="w-5 h-5 text-red-600" />
            )}
            <p className={`text-sm ${message.type === 'success' ? 'text-green-800' : 'text-red-800'} lowercase`}>
              {message.text}
            </p>
          </motion.div>
        )}

        <form onSubmit={handleSave} className="space-y-6">
          {/* Basic Information */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-card p-6"
          >
            <h2 className="text-xl font-bold mb-6 flex items-center gap-2 lowercase">
              <User className="w-5 h-5 text-accent" />
              basic information
            </h2>

            <div className="space-y-4">
              {/* Full Name */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2 lowercase">
                  full name
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-accent transition"
                  required
                />
              </div>

              {/* Username */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2 lowercase">
                  username
                </label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value.toLowerCase())}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-accent transition lowercase"
                  required
                />
                <p className="text-xs text-gray-500 mt-1 lowercase">
                  your profile url: plug.com/profile/{username || 'username'}
                </p>
              </div>

              {/* Location */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2 lowercase">
                  <MapPin className="w-4 h-4 inline mr-1" />
                  location
                </label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g., Lagos, Nigeria"
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-accent transition"
                />
              </div>

              {/* Campus Name (if student) */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2 lowercase">
                  <Building className="w-4 h-4 inline mr-1" />
                  university / campus (optional)
                </label>
                <input
                  type="text"
                  value={campusName}
                  onChange={(e) => setCampusName(e.target.value)}
                  placeholder="e.g., University of Lagos"
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-accent transition"
                />
              </div>

              {/* User Bio */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2 lowercase">
                  bio
                </label>
                <textarea
                  value={userBio}
                  onChange={(e) => setUserBio(e.target.value)}
                  rows={4}
                  placeholder="tell us about yourself..."
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-accent transition resize-none"
                />
                <p className="text-xs text-gray-500 mt-1">
                  {userBio.length}/500 characters
                </p>
              </div>
            </div>
          </motion.div>

          {/* Provider Information */}
          {isProvider && (
            <>
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="glass-card p-6"
              >
                <h2 className="text-xl font-bold mb-6 flex items-center gap-2 lowercase">
                  <Briefcase className="w-5 h-5 text-accent" />
                  provider information
                </h2>

                <div className="space-y-4">
                  {/* Provider Title */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2 lowercase">
                      professional title
                    </label>
                    <input
                      type="text"
                      value={providerTitle}
                      onChange={(e) => setProviderTitle(e.target.value)}
                      placeholder="e.g., Professional Photographer"
                      className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-accent transition"
                    />
                  </div>

                  {/* Provider Bio */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2 lowercase">
                      professional bio
                    </label>
                    <textarea
                      value={providerBio}
                      onChange={(e) => setProviderBio(e.target.value)}
                      rows={5}
                      placeholder="describe your services and experience..."
                      className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-accent transition resize-none"
                    />
                  </div>

                  {/* Response Time */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2 lowercase">
                      <Clock className="w-4 h-4 inline mr-1" />
                      average response time (minutes)
                    </label>
                    <input
                      type="number"
                      value={responseTime}
                      onChange={(e) => setResponseTime(e.target.value)}
                      min="5"
                      max="1440"
                      className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-accent transition"
                    />
                    <p className="text-xs text-gray-500 mt-1 lowercase">
                      how quickly you typically respond to messages
                    </p>
                  </div>
                </div>
              </motion.div>

              {/* Payment Information */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="glass-card p-6"
              >
                <h2 className="text-xl font-bold mb-6 flex items-center gap-2 lowercase">
                  <CreditCard className="w-5 h-5 text-accent" />
                  payment information
                </h2>

                <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6">
                  <div className="flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 text-blue-600 mt-0.5" />
                    <div>
                      <h3 className="font-semibold text-blue-900 mb-1 lowercase">
                        secure payment details
                      </h3>
                      <p className="text-sm text-blue-700 lowercase">
                        your bank details are encrypted and only used for payouts. earnings are
                        transferred directly to your account after service completion.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  {/* Bank Name */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2 lowercase">
                      bank name
                    </label>
                    <select
                      value={bankName}
                      onChange={(e) => setBankName(e.target.value)}
                      className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-accent transition"
                    >
                      <option value="">select bank</option>
                      <option value="Access Bank">Access Bank</option>
                      <option value="First Bank">First Bank</option>
                      <option value="GTBank">GTBank</option>
                      <option value="UBA">UBA</option>
                      <option value="Zenith Bank">Zenith Bank</option>
                      <option value="Stanbic IBTC">Stanbic IBTC</option>
                      <option value="Sterling Bank">Sterling Bank</option>
                      <option value="Wema Bank">Wema Bank</option>
                      <option value="Union Bank">Union Bank</option>
                      <option value="Polaris Bank">Polaris Bank</option>
                      <option value="Kuda Bank">Kuda Bank</option>
                      <option value="OPay">OPay</option>
                      <option value="PalmPay">PalmPay</option>
                    </select>
                  </div>

                  {/* Account Number */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2 lowercase">
                      account number
                    </label>
                    <input
                      type="text"
                      value={accountNumber}
                      onChange={(e) => setAccountNumber(e.target.value.replace(/\D/g, ''))}
                      placeholder="0123456789"
                      maxLength={10}
                      className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-accent transition"
                    />
                  </div>
                </div>
              </motion.div>
            </>
          )}

          {/* Save Button */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="flex gap-4"
          >
            <button
              type="button"
              onClick={() => router.back()}
              className="flex-1 border-2 border-gray-200 text-gray-700 py-4 rounded-xl font-semibold hover:border-accent hover:text-accent transition lowercase"
            >
              cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 bg-accent text-white py-4 rounded-xl font-bold hover:bg-accent/90 transition disabled:opacity-50 flex items-center justify-center gap-2 lowercase"
            >
              {saving ? (
                <>
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  saving...
                </>
              ) : (
                <>
                  <Save className="w-5 h-5" />
                  save changes
                </>
              )}
            </button>
          </motion.div>
        </form>
      </div>
    </div>
  );
}