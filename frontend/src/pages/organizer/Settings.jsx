import { useEffect, useState } from 'react';
import { User, MessageCircle, AtSign, CheckCircle, AlertCircle, Lock, Upload, Mail } from 'lucide-react';
import api from '../../services/api';
import useAuthStore from '../../store/authStore';

function OrganizerSettings() {
  const [formData, setFormData] = useState({
    name: '',
    instagram_handle: '',
    whatsapp_number: '',
    twitter_handle: '',
    profile_picture: '',
  });
  const [username, setUsername] = useState('');
  const [accountEmail, setAccountEmail] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [errors, setErrors] = useState([]);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const response = await api.get('/organizer/settings');
      const s = response.data.settings || {};
      setUsername(s.username || '');
      setAccountEmail(s.email || '');
      setFormData({
        name: s.name || '',
        instagram_handle: s.instagram_handle || '',
        whatsapp_number: s.whatsapp_number || '',
        twitter_handle: s.twitter_handle || '',
        profile_picture: s.profile_picture || '',
      });
    } catch (err) {
      console.error('Failed to load settings', err);
      setErrors(['Failed to load settings. Please refresh.']);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    setErrors([]);
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setErrors(['Please select an image file.']);
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setErrors(['Image must be less than 5MB.']);
      return;
    }

    setUploading(true);
    setErrors([]);

    try {
      const uploadData = new FormData();
      uploadData.append('profile_picture', file);

      const response = await api.post('/organizer/settings/profile-picture', uploadData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      setFormData(prev => ({ ...prev, profile_picture: response.data.profile_picture }));
      const currentUser = useAuthStore.getState().user || {};
      useAuthStore.getState().setUser({
        ...currentUser,
        profile_picture: response.data.profile_picture,
      });
      setSuccessMessage('Profile picture updated successfully!');
      setTimeout(() => setSuccessMessage(''), 4000);
    } catch (err) {
      console.error('Failed to upload profile picture', err);
      setErrors([err.response?.data?.message || 'Failed to upload profile picture.']);
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErrors([]);
    setSuccessMessage('');
    try {
      const payload = {
        name: formData.name,
        instagram_handle: formData.instagram_handle,
        whatsapp_number: formData.whatsapp_number,
        twitter_handle: formData.twitter_handle,
      };

      const response = await api.patch('/organizer/settings', payload);
      setSuccessMessage('Settings updated successfully!');
      const s = response.data.settings || {};
      setFormData({
        name: s.name || '',
        instagram_handle: s.instagram_handle || '',
        whatsapp_number: s.whatsapp_number || '',
        twitter_handle: s.twitter_handle || '',
        profile_picture: s.profile_picture || '',
      });
      const currentUser = useAuthStore.getState().user || {};
      useAuthStore.getState().setUser({
        ...currentUser,
        name: s.name || currentUser.name,
        instagram_handle: s.instagram_handle,
        whatsapp_number: s.whatsapp_number,
        twitter_handle: s.twitter_handle,
        profile_picture: s.profile_picture || currentUser.profile_picture,
      });
      setTimeout(() => setSuccessMessage(''), 4000);
    } catch (err) {
      console.error('Failed to update settings', err);
      const res = err.response?.data;
      if (res?.message) {
        setErrors([res.message]);
      } else if (res?.error) {
        setErrors([res.error]);
      } else {
        setErrors(['Failed to update settings. Please try again.']);
      }
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="w-8 h-8 border-4 border-purple-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 animate-fade-in">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 tracking-tight">Organizer Settings</h1>
        <p className="text-gray-500 mt-1">Manage your profile, public brand identity, and social links.</p>
      </div>

      {successMessage && (
        <div className="mb-6 flex items-center gap-3 p-4 bg-emerald-50 text-emerald-800 rounded-xl text-sm border border-emerald-200">
          <CheckCircle className="w-5 h-5 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {errors.length > 0 && (
        <div className="mb-6 p-4 bg-red-50 text-red-800 rounded-xl text-sm border border-red-200 space-y-1">
          {errors.map((error, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          ))}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Profile Card */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-6">
          <h2 className="text-sm font-bold text-gray-500 uppercase tracking-wider pb-1 border-b border-gray-100">
            Brand Profile
          </h2>

          {/* Profile Picture */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Profile / Logo Photo</label>
            <div className="flex items-center gap-6">
              <div className="relative w-24 h-24 rounded-2xl overflow-hidden border-2 border-purple-100 bg-gray-50 shadow-inner">
                {formData.profile_picture ? (
                  <img
                    src={formData.profile_picture}
                    alt="Profile"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-purple-100 to-purple-50">
                    <User className="w-8 h-8 text-purple-400" />
                  </div>
                )}
                {uploading && (
                  <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                    <div className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  </div>
                )}
              </div>
              <div className="flex-1">
                <input
                  type="file"
                  id="profile_picture"
                  accept="image/*"
                  onChange={handleImageUpload}
                  disabled={uploading}
                  className="hidden"
                />
                <label
                  htmlFor="profile_picture"
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition cursor-pointer ${
                    uploading
                      ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                      : 'bg-purple-50 text-purple-700 hover:bg-purple-100'
                  }`}
                >
                  <Upload className="w-4 h-4" />
                  {uploading ? 'Uploading...' : 'Upload New'}
                </label>
                <p className="text-xs text-gray-400 mt-1.5">JPG, PNG or WebP. Max 5MB.</p>
              </div>
            </div>
          </div>

          {/* Username — read-only */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">
              <span className="flex items-center gap-2">
                <AtSign className="w-4 h-4 text-purple-500" />
                Username / Handle
              </span>
            </label>
            <div className="flex rounded-xl shadow-sm overflow-hidden border border-gray-200 bg-gray-50">
              <span className="inline-flex items-center px-3 text-gray-400 text-sm bg-gray-50 border-r border-gray-200">
                twodawn.com.ng/
              </span>
              <input
                type="text"
                value={username}
                readOnly
                className="w-full px-4 py-3 bg-gray-50 text-gray-500 text-sm font-semibold cursor-not-allowed"
              />
              <span className="inline-flex items-center px-3 text-xs text-gray-400 bg-gray-50 border-l border-gray-200 whitespace-nowrap flex items-center">
                <Lock className="w-4 h-4 mr-1" />
                Permanent
              </span>
            </div>
            <p className="text-xs text-gray-400 mt-1.5">Your username cannot be changed after onboarding.</p>
          </div>

          {/* Account Email — read-only */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">
              <span className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-purple-500" />
                Account Email
              </span>
            </label>
            <div className="flex rounded-xl shadow-sm overflow-hidden border border-gray-200 bg-gray-50">
              <input
                type="email"
                value={accountEmail}
                readOnly
                className="w-full px-4 py-3 bg-gray-50 text-gray-500 text-sm cursor-not-allowed"
              />
              <span className="inline-flex items-center px-3 text-xs text-gray-400 bg-gray-50 border-l border-gray-200 whitespace-nowrap">
                <Lock className="w-4 h-4 mr-1" />
                Read only
              </span>
            </div>
            <p className="text-xs text-gray-400 mt-1.5">Your login email cannot be changed here.</p>
          </div>

          {/* Organizer / Brand Name */}
          <div>
            <label htmlFor="name" className="block text-sm font-semibold text-gray-700 mb-1.5">
              Brand / Host Name
            </label>
            <input
              type="text"
              id="name"
              value={formData.name}
              onChange={(e) => handleChange('name', e.target.value)}
              className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-purple-400"
              placeholder="e.g. 2DAWN Events"
            />
            <p className="text-xs text-gray-400 mt-1.5">This appears as "Hosted by [name]" on your event pages.</p>
          </div>
        </div>

        {/* Contact / Social Card */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-5">
          <h2 className="text-sm font-bold text-gray-500 uppercase tracking-wider pb-1 border-b border-gray-100">
            Contact &amp; Social
          </h2>
          <p className="text-sm text-gray-500">These links appear on your event pages so attendees can reach you.</p>

          {/* Instagram */}
          <div>
            <label htmlFor="instagram" className="block text-sm font-semibold text-gray-700 mb-1.5">
              <span className="flex items-center gap-2">
                <span className="text-pink-500 font-bold text-sm">IG</span>
                Instagram
              </span>
            </label>
            <div className="flex rounded-xl overflow-hidden border border-gray-200 shadow-sm">
              <span className="inline-flex items-center px-3 text-gray-400 text-sm bg-gray-50 border-r border-gray-200">
                instagram.com/
              </span>
              <input
                type="text"
                id="instagram"
                value={formData.instagram_handle}
                onChange={(e) => handleChange('instagram_handle', e.target.value.replace(/^@/, ''))}
                className="w-full px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400"
                placeholder="yourhandle"
              />
            </div>
          </div>

          {/* WhatsApp */}
          <div>
            <label htmlFor="whatsapp" className="block text-sm font-semibold text-gray-700 mb-1.5">
              <span className="flex items-center gap-2">
                <MessageCircle className="w-4 h-4 text-emerald-500" />
                WhatsApp Number
              </span>
            </label>
            <input
              type="text"
              id="whatsapp"
              value={formData.whatsapp_number}
              onChange={(e) => handleChange('whatsapp_number', e.target.value)}
              className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-purple-400 shadow-sm"
              placeholder="+2348012345678"
            />
          </div>

          {/* Twitter / X */}
          <div>
            <label htmlFor="twitter" className="block text-sm font-semibold text-gray-700 mb-1.5">
              <span className="flex items-center gap-2">
                <span className="font-bold text-sm text-gray-900">𝕏</span>
                Twitter / X Handle
              </span>
            </label>
            <div className="flex rounded-xl overflow-hidden border border-gray-200 shadow-sm">
              <span className="inline-flex items-center px-3 text-gray-400 text-sm bg-gray-50 border-r border-gray-200">
                x.com/
              </span>
              <input
                type="text"
                id="twitter"
                value={formData.twitter_handle}
                onChange={(e) => handleChange('twitter_handle', e.target.value.replace(/^@/, ''))}
                className="w-full px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400"
                placeholder="yourhandle"
              />
            </div>
          </div>
        </div>

        {/* Submit Button */}
        <div className="flex justify-end pt-4">
          <button
            type="submit"
            disabled={saving}
            className="px-8 py-3 bg-[#8b5cf6] hover:bg-[#7c3aed] text-white font-bold rounded-xl shadow-lg shadow-purple-200 transition-all disabled:opacity-50"
          >
            {saving ? 'Saving Settings...' : 'Save Settings'}
          </button>
        </div>
      </form>
    </div>
  );
}

export default OrganizerSettings;
