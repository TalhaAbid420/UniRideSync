import { apiRequest } from './api';

export async function sendMessage(message, conversationId) {
  const response = await apiRequest('/chatbot/message', {
    method: 'POST',
    body: JSON.stringify({ message, conversationId }),
  });
  return response.data;
}
