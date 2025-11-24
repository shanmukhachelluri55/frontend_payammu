import { toast } from 'react-toastify';
import { BASE_URL } from '.././services/service';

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

export const fetchProfile = async (userId: string): Promise<User | null> => {
  try {
    const response = await fetch(`${BASE_URL}/api/profile/profile?user_id=${userId}`);
    if (!response.ok) throw new Error('Failed to fetch profile');
    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Error fetching profile:', error);
    toast.error('Failed to fetch profile. Please try again.');
    return null;
  }
};

export const updateProfile = async (userId: string, formData: Partial<User>): Promise<User | null> => {
  try {
    const response = await fetch(`${BASE_URL}/api/profile/profile?user_id=${userId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...formData, user_id: Number(userId) }),
    });
    if (!response.ok) throw new Error('Failed to update profile');
    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Error updating profile:', error);
    toast.error('Failed to update profile. Please try again.');
    return null;
  }
};