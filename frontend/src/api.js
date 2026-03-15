import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';
const PREFIX = '/api/v1';

const apiClient = axios.create({
  baseURL: `${API_URL}${PREFIX}`,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const startScan = async (subnet) => {
  const response = await apiClient.post('/scan', { subnet });
  return response.data;
};

export const getScanStatus = async () => {
  const response = await apiClient.get('/scan/status');
  return response.data;
};

export const getTopology = async () => {
  const response = await apiClient.get('/topology');
  return response.data;
};
