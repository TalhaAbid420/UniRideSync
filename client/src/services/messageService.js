import { apiRequest } from './api';

export async function getMessages(rideId, page = 1, limit = 50) {
  const response = await apiRequest(`/rides/${rideId}/messages?page=${page}&limit=${limit}`);
  return response.data;
}

export async function sendMessage(rideId, text) {
  const response = await apiRequest(`/rides/${rideId}/messages`, {
    method: 'POST',
    body: JSON.stringify({ text }),
  });
  return response.data;
}
