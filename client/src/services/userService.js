import { apiRequest } from './api';

function mapProfile(user) {
  return {
    id: user._id,
    name: user.name || '',
    email: user.email || '',
    avatar: user.profilePhoto || '',
    phone: user.phone || '',
    rating: user.averageRating || 0,
    totalReviews: user.totalRatings || 0,
    isVerified: user.isVerified || false,
    verifiedType: user.role === 'admin' ? 'Faculty' : 'Student',
    badges: [],
    major: '',
    year: '',
    bio: '',
    co2Saved: 0,
    routesCount: 0,
    totalRides: 0,
    vehicle: null,
    createdAt: user.createdAt,
  };
}

export async function getUserProfile(id) {
  const response = await apiRequest(`/users/${id}/rating-summary`);
  const data = response.data;
  const user = data.user || data;
  const profile = mapProfile(user);
  profile.totalRides = data.pastRideCount || 0;
  profile.recentRatings = data.recentRatings || [];
  return profile;
}

export async function getMyProfile() {
  const response = await apiRequest('/auth/me');
  return mapProfile(response.data);
}

export async function updateProfile(data) {
  const payload = {};
  if (data.name !== undefined) payload.name = data.name;
  if (data.phone !== undefined) payload.phone = data.phone;
  if (data.profilePhoto !== undefined) payload.profilePhoto = data.profilePhoto;

  const response = await apiRequest('/auth/me', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });

  const profile = mapProfile(response.data);
  localStorage.setItem('uniride_user', JSON.stringify(profile));
  return profile;
}
