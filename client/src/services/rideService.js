import { apiRequest } from './api';

function mapRide(ride) {
  const d = ride.driver || {};
  return {
    id: ride._id,
    title: `${ride.origin} to ${ride.destination}`,
    driver: {
      id: d._id,
      name: d.name || '',
      avatar: d.profilePhoto || '',
      rating: d.averageRating || 0,
      totalRides: d.totalRatings || 0,
      isVerified: true,
    },
    origin: ride.origin,
    destination: ride.destination,
    departureTime: ride.departureTime,
    date: new Date(ride.departureTime).toLocaleDateString(),
    seatsAvailable: ride.availableSeats,
    totalSeats: ride.totalSeats,
    status: ride.status === 'open' ? 'active' : ride.status,
    notes: ride.notes || '',
    vehicleDescription: ride.vehicleDescription || '',
    participants: [],
    pendingRequests: [],
  };
}

export async function getAvailableRides(filters = {}) {
  const params = new URLSearchParams();
  if (filters.destination) params.set('destination', filters.destination);
  if (filters.origin) params.set('origin', filters.origin);
  if (filters.seats) params.set('minSeats', filters.seats);
  params.set('limit', '50');

  const response = await apiRequest(`/rides?${params.toString()}`);
  return (response.data.rides || []).map(mapRide);
}

export async function getRideById(id) {
  const response = await apiRequest(`/rides/${id}`);
  const ride = mapRide(response.data);

  try {
    const requestsRes = await apiRequest(`/rides/${id}/requests`);
    const requests = requestsRes.data.requests || [];
    ride.participants = requests
      .filter((r) => r.status === 'accepted')
      .map((r) => ({
        id: r._id,
        user: {
          id: r.riderId?._id,
          name: r.riderId?.name || '',
          avatar: r.riderId?.profilePhoto || '',
          rating: r.riderId?.averageRating || 0,
          totalRides: 0,
        },
        status: 'accepted',
      }));
    ride.pendingRequests = requests
      .filter((r) => r.status === 'pending')
      .map((r) => ({
        id: r._id,
        user: {
          id: r.riderId?._id,
          name: r.riderId?.name || '',
          avatar: r.riderId?.profilePhoto || '',
          rating: r.riderId?.averageRating || 0,
          totalRides: 0,
        },
        status: 'pending',
      }));
  } catch {
    // Requests fetch may fail if user is not the driver
  }

  return ride;
}

export async function createRide(data) {
  const payload = {
    origin: data.origin,
    destination: data.destination,
    departureTime: data.departureTime,
    totalSeats: Number(data.totalSeats) || Number(data.seatsAvailable) || 1,
    notes: data.notes || undefined,
    vehicleDescription: data.vehicleDescription || undefined,
  };

  const response = await apiRequest('/rides', {
    method: 'POST',
    body: JSON.stringify(payload),
  });

  return mapRide(response.data);
}

export async function requestToJoin(rideId) {
  const response = await apiRequest(`/rides/${rideId}/requests`, {
    method: 'POST',
  });
  return { success: true, message: response.message || 'Request sent successfully!' };
}

export async function acceptParticipant(rideId, requestId) {
  const response = await apiRequest(`/requests/${requestId}`, {
    method: 'PATCH',
    body: JSON.stringify({ action: 'accept' }),
  });
  return { success: true, data: response.data };
}

export async function declineParticipant(rideId, requestId) {
  const response = await apiRequest(`/requests/${requestId}`, {
    method: 'PATCH',
    body: JSON.stringify({ action: 'reject' }),
  });
  return { success: true, data: response.data };
}

export async function getMyRides() {
  const [offeredRes, myRequestsRes] = await Promise.all([
    apiRequest('/rides/my'),
    apiRequest('/requests/mine').catch(() => ({ data: { requests: [] } })),
  ]);

  const offered = (offeredRes.data || []).map((ride) => ({
    id: ride._id,
    origin: ride.origin,
    destination: ride.destination,
    dateTime: new Date(ride.departureTime).toLocaleString(),
    vehicle: ride.vehicleDescription || '',
    passengerCount: ride.totalSeats - ride.availableSeats,
    passengers: [],
    ratingReceived: 0,
    status: ride.status,
  }));

  const myRequests = myRequestsRes.data?.requests || [];
  const takenRideIds = myRequests
    .filter((r) => r.status === 'accepted' && r.rideId)
    .map((r) => r.rideId);

  const taken = takenRideIds.map((ride) => ({
    id: ride._id || ride,
    origin: ride.origin || '',
    destination: ride.destination || '',
    dateTime: ride.departureTime ? new Date(ride.departureTime).toLocaleString() : '',
    vehicle: ride.vehicleDescription || '',
    passengerCount: 0,
    passengers: [],
    ratingReceived: 0,
    status: ride.status || 'unknown',
  }));

  return { offered, taken };
}

export async function getActiveRide() {
  try {
    const response = await apiRequest('/rides?limit=50');
    const rides = response.data.rides || [];
    const active = rides.find((r) => r.status === 'open' || r.status === 'full');
    return active ? mapRide(active) : null;
  } catch {
    return null;
  }
}

export async function cancelRide(rideId) {
  const response = await apiRequest(`/rides/${rideId}/cancel`, { method: 'PATCH' });
  return { success: true, message: response.message };
}

export async function completeRide(rideId) {
  const response = await apiRequest(`/rides/${rideId}/complete`, { method: 'PATCH' });
  return { success: true, message: response.message };
}
