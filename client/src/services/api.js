const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach(({ resolve, reject }) => {
    if (error) reject(error);
    else resolve(token);
  });
  failedQueue = [];
};

export async function apiRequest(endpoint, options = {}) {
  const token = localStorage.getItem('uniride_token');

  const config = {
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
      ...options.headers,
    },
    ...options,
  };

  const response = await fetch(`${BASE_URL}${endpoint}`, config);

  if (response.status === 401 && token && !endpoint.includes('/auth/')) {
    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        failedQueue.push({ resolve, reject });
      }).then((newToken) => {
        config.headers.Authorization = `Bearer ${newToken}`;
        return fetch(`${BASE_URL}${endpoint}`, config).then((res) => {
          if (!res.ok) {
            return res.json().then((err) => {
              throw new Error(err.message || `HTTP ${res.status}`);
            });
          }
          return res.json();
        });
      });
    }

    isRefreshing = true;
    const refreshToken = localStorage.getItem('uniride_refresh_token');

    if (!refreshToken) {
      isRefreshing = false;
      localStorage.removeItem('uniride_token');
      localStorage.removeItem('uniride_refresh_token');
      window.location.href = '/login';
      throw new Error('No refresh token');
    }

    try {
      const refreshResponse = await fetch(`${BASE_URL}/auth/refresh-token`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      });

      if (!refreshResponse.ok) {
        throw new Error('Refresh failed');
      }

      const refreshData = await refreshResponse.json();
      const { accessToken, refreshToken: newRefreshToken } = refreshData.data;
      localStorage.setItem('uniride_token', accessToken);
      localStorage.setItem('uniride_refresh_token', newRefreshToken);

      processQueue(null, accessToken);

      config.headers.Authorization = `Bearer ${accessToken}`;
      const retryResponse = await fetch(`${BASE_URL}${endpoint}`, config);
      if (!retryResponse.ok) {
        const err = await retryResponse.json().catch(() => ({ message: 'Request failed' }));
        throw new Error(err.message || `HTTP ${retryResponse.status}`);
      }
      return await retryResponse.json();
    } catch (err) {
      processQueue(err, null);
      localStorage.removeItem('uniride_token');
      localStorage.removeItem('uniride_refresh_token');
      localStorage.removeItem('uniride_user');
      window.location.href = '/login';
      throw err;
    } finally {
      isRefreshing = false;
    }
  }

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: 'Request failed' }));
    throw new Error(error.message || `HTTP ${response.status}`);
  }

  return await response.json();
}

export { BASE_URL };
