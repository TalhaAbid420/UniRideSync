import { apiRequest } from './api';

function mapUser(user) {
  return {
    id: user._id,
    name: user.name || '',
    email: user.email || '',
    avatar: user.profilePhoto || '',
    rating: user.averageRating || 0,
    totalReviews: user.totalRatings || 0,
    isVerified: user.isVerified || false,
    role: user.role || 'student',
  };
}

export async function login(email, password) {
  const response = await apiRequest('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });

  const { accessToken, refreshToken, user } = response.data;
  const mappedUser = mapUser(user);
  localStorage.setItem('uniride_token', accessToken);
  localStorage.setItem('uniride_refresh_token', refreshToken);
  localStorage.setItem('uniride_user', JSON.stringify(mappedUser));

  return { user: mappedUser, token: accessToken };
}

export async function register(data) {
  const response = await apiRequest('/auth/register', {
    method: 'POST',
    body: JSON.stringify(data),
  });

  return response.data;
}

export async function verifyOtp(email, otp) {
  const response = await apiRequest('/auth/verify-otp', {
    method: 'POST',
    body: JSON.stringify({ email, otp }),
  });

  return response.data;
}

export async function resendOtp(email) {
  const response = await apiRequest('/auth/resend-otp', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });

  return response.data;
}

export async function logout() {
  try {
    await apiRequest('/auth/logout', { method: 'POST' });
  } finally {
    localStorage.removeItem('uniride_token');
    localStorage.removeItem('uniride_refresh_token');
    localStorage.removeItem('uniride_user');
  }
}

export function getCurrentUser() {
  const stored = localStorage.getItem('uniride_user');
  return stored ? JSON.parse(stored) : null;
}

export function isAuthenticated() {
  return !!localStorage.getItem('uniride_token');
}
