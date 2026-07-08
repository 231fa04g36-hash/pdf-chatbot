import api from './api';
import { isMockEnabled } from './mocks/mockConfig';
import * as mockConversations from './mocks/mockConversations';

export const getConversations = async () => {
  if (isMockEnabled()) {
    return mockConversations.getConversations();
  }
  const response = await api.get('/conversations');
  return response.data;
};

export const getMessages = async (id) => {
  if (isMockEnabled()) {
    return mockConversations.getMessages(id);
  }
  const response = await api.get(`/conversations/${id}/messages`);
  return response.data;
};

export const renameConversation = async (id, title) => {
  if (isMockEnabled()) {
    return mockConversations.renameConversation(id, title);
  }
  const response = await api.patch(`/conversations/${id}`, { title });
  return response.data;
};

export const createConversation = async (title, initialMessages = []) => {
  if (isMockEnabled()) {
    return mockConversations.createConversation(title, initialMessages);
  }
  const response = await api.post('/conversations', { title, messages: initialMessages });
  return response.data;
};

export const deleteConversation = async (id) => {
  if (isMockEnabled()) {
    return mockConversations.deleteConversation(id);
  }
  const response = await api.delete(`/conversations/${id}`);
  return response.data;
};

export const clearAllConversations = async () => {
  if (isMockEnabled()) {
    return mockConversations.clearAllConversations();
  }
  const response = await api.delete('/conversations');
  return response.data;
};
