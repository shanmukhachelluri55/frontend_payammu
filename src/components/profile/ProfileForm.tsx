import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Camera, Loader2, Building2, Phone, Mail, UserCircle, MapPin, Receipt, BadgeCheck } from 'lucide-react';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { fetchProfile, updateProfile } from '../../services/profileService';

interface User {
  user_id: number;
  email: string;
  role: string;
  phone_number: string;
  shop_name: string;
  subscription: string;
  category: string;
  address: string;
  gstin: string;
  image: string | null;
  licence_name: string;
}

export function ProfileForm() {
  const [isLoading, setIsLoading] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [formData, setFormData] = useState<Partial<User>>({});
  const [isEditing, setIsEditing] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  // Fetch profile data
  const fetchUserProfile = useCallback(async () => {
    const userId = localStorage.getItem('userID');
    if (!userId) {
      toast.error('User ID not found in localStorage');
      return;
    }

    const profile = await fetchProfile(userId);
    if (profile) {
      setUser(profile);
      setFormData(profile);
    }
  }, []);

  // Load profile data on component mount
  useEffect(() => {
    fetchUserProfile();
  }, [fetchUserProfile]);

  // Restore focus after re-render
  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isEditing]);

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  }, []);

  const handleImageChange = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData((prev) => ({ ...prev, image: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  }, []);

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      setIsLoading(true);

      try {
        const userId = localStorage.getItem('userID');
        if (!userId) {
          throw new Error('User ID not found');
        }

        // Update profile
        await updateProfile(userId, formData);

        // Re-fetch profile data to reload the component with updated data
        await fetchUserProfile();

        toast.success('Profile updated successfully, please login again');
        setIsEditing(false);
      } catch (error) {
        toast.error('Failed to update profile');
      } finally {
        setIsLoading(false);
      }
    },
    [formData, fetchUserProfile]
  );

  const handleEditToggle = useCallback(() => {
    if (isEditing) {
      // Reset form data to user data when canceling edit
      setFormData(user || {});
    }
    setIsEditing(!isEditing);
  }, [isEditing, user]);

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
      </div>
    );
  }

  return (
    <div className="bg-gradient-to-br from-white to-gray-50 shadow-lg overflow-hidden">
      <div className="relative h-24 bg-gradient-to-r from-indigo-600 to-purple-600">
        <div className="absolute -bottom-12 left-6">
          <div className="relative">
            <img
              src={formData.image || '/default-profile.jpg'}
              alt="Profile"
              className="w-24 h-24 rounded-full object-cover border-4 border-white shadow-lg"
            />
            {isEditing && (
              <label className="absolute bottom-0 right-0 bg-white rounded-full p-1.5 shadow-sm cursor-pointer hover:bg-gray-50 transition-colors">
                <Camera className="w-4 h-4 text-gray-600" />
                <input type="file" className="hidden" accept="image/*" onChange={handleImageChange} />
              </label>
            )}
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="p-6 pt-16 space-y-2">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <div>
              <label htmlFor="phone_number" className="flex items-center text-xs font-medium text-gray-700 mb-1">
                <Phone className="w-3 h-3 mr-2 text-gray-400" />
                Phone Number
              </label>
              <input
                ref={inputRef}
                id="phone_number"
                type="tel"
                name="phone_number"
                value={formData.phone_number || ''}
                onChange={handleChange}
                className={`w-full px-3 py-1.5 text-sm rounded-md border border-gray-300 
                  ${isEditing ? 'bg-white' : 'bg-gray-50'} 
                  ${isEditing ? 'focus:ring-2 focus:ring-indigo-500 focus:border-transparent' : ''} 
                  transition-all`}
                placeholder="Phone Number"
                required
                disabled={!isEditing}
              />
            </div>
            <div>
              <label htmlFor="shop_name" className="flex items-center text-xs font-medium text-gray-700 mb-1">
                <Building2 className="w-3 h-3 mr-2 text-gray-400" />
                Shop Name
              </label>
              <input
                id="shop_name"
                type="text"
                name="shop_name"
                value={formData.shop_name || ''}
                onChange={handleChange}
                className={`w-full px-3 py-1.5 text-sm rounded-md border border-gray-300 
                  ${isEditing ? 'bg-white' : 'bg-gray-50'} 
                  ${isEditing ? 'focus:ring-2 focus:ring-indigo-500 focus:border-transparent' : ''} 
                  transition-all`}
                placeholder="Shop Name"
                disabled={!isEditing}
              />
            </div>
            <div>
                <label htmlFor="category" className="flex items-center text-xs font-medium text-gray-700 mb-1">
                  <BadgeCheck className="w-3 h-3 mr-2 text-gray-400" />
                  Category
                </label>

                {!isEditing ? (
                  // Display only the fetched category in a text format when not editing
                  <p className="w-full px-3 py-1.5 text-sm rounded-md bg-gray-100 border border-gray-300 text-gray-800">
                    {formData.category || 'Not Available'}
                  </p>
                ) : (
                  // Allow editing only if isEditing is true
                  <input
                    id="category"
                    type="text"
                    name="category"
                    value={formData.category || ''}
                    onChange={handleChange}
                    className="w-full px-3 py-1.5 text-sm rounded-md border border-gray-300 
                              bg-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                  />
                )}
              </div>
            <div>
              <label htmlFor="gstin" className="flex items-center text-xs font-medium text-gray-700 mb-1">
                <Receipt className="w-3 h-3 mr-2 text-gray-400" />
                GSTIN
              </label>
              <input
                id="gstin"
                type="text"
                name="gstin"
                value={formData.gstin || ''}
                onChange={handleChange}
                className={`w-full px-3 py-1.5 text-sm rounded-md border border-gray-300 
                  ${isEditing ? 'bg-white' : 'bg-gray-50'} 
                  ${isEditing ? 'focus:ring-2 focus:ring-indigo-500 focus:border-transparent' : ''} 
                  transition-all`}
                placeholder="GSTIN"
                disabled={!isEditing}
              />
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label htmlFor="licence_name" className="flex items-center text-xs font-medium text-gray-700 mb-1">
                <UserCircle className="w-3 h-3 mr-2 text-gray-400" />
                License Name
              </label>
              <input
                id="licence_name"
                type="text"
                name="licence_name"
                value={formData.licence_name || ''}
                onChange={handleChange}
                className={`w-full px-3 py-1.5 text-sm rounded-md border border-gray-300 
                  ${isEditing ? 'bg-white' : 'bg-gray-50'} 
                  ${isEditing ? 'focus:ring-2 focus:ring-indigo-500 focus:border-transparent' : ''} 
                  transition-all`}
                placeholder="License Name"
                required
                disabled={!isEditing}
              />
            </div>
            <div className="space-y-3">
              {['email', 'role', 'subscription'].map((field) => (
                <div key={field} className="flex items-center space-x-2 p-2 bg-gray-50 rounded-md">
                  {field === 'email' && <Mail className="w-4 h-4 text-gray-400" />}
                  {field === 'role' && <UserCircle className="w-4 h-4 text-gray-400" />}
                  {field === 'subscription' && <Receipt className="w-4 h-4 text-gray-400" />}
                  <div>
                    <p className="text-xs text-gray-500 capitalize">{field}</p>
                    <p className="text-sm font-medium text-gray-900">{user[field as keyof User]}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div>
          <label htmlFor="address" className="flex items-center text-xs font-medium text-gray-700 mb-1">
            <MapPin className="w-3 h-3 mr-2 text-gray-400" />
            Address
          </label>
          <textarea
            id="address"
            name="address"
            value={formData.address || ''}
            onChange={handleChange}
            rows={3}
            className={`w-full px-3 py-1.5 text-sm rounded-md border border-gray-300 
              ${isEditing ? 'bg-white' : 'bg-gray-50'} 
              ${isEditing ? 'focus:ring-2 focus:ring-indigo-500 focus:border-transparent' : ''} 
              transition-all`}
            disabled={!isEditing}
          />
        </div>

        <div className="flex justify-end space-x-3">
          <button
            type="button"
            onClick={handleEditToggle}
            className="px-4 py-2 border border-gray-300 text-xs font-medium rounded-md text-gray-700 
              bg-red-600 text-white hover:bg-gray-900 focus:outline-none focus:ring-2 focus:ring-offset-2 
              focus:ring-indigo-500 transition-all"
          >
            {isEditing ? 'Cancel' : 'Edit'}
          </button>
          {isEditing && (
            <button
              type="submit"
              disabled={isLoading}
              className="inline-flex items-center px-4 py-2 border border-transparent text-xs 
                font-medium rounded-md text-white bg-gradient-to-r from-indigo-600 to-purple-600 
                hover:from-indigo-700 hover:to-purple-700 focus:outline-none focus:ring-2 
                focus:ring-offset-2 focus:ring-indigo-500 transition-all disabled:opacity-50 
                disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                'Save'
              )}
            </button>
          )}
        </div>
      </form>
      <ToastContainer position="top-right" autoClose={3000} />
    </div>
  );
}

export default function App() {
  return (
    <div className="min-h-screen bg-gray-100 p-4 sm:p-6 lg:p-8">
      <ProfileForm />
    </div>
  );
}