import api from './api';
import { isMockEnabled } from './mocks/mockConfig';
import { mockUpload } from './mocks/mockUpload';

export const uploadPDF = async (file, onProgress, errorType = null) => {
  if (isMockEnabled()) {
    return mockUpload(file, onProgress, errorType);
  }

  const formData = new FormData();
  formData.append('file', file);

  return api.post('/upload', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
    onUploadProgress: (progressEvent) => {
      if (onProgress && progressEvent.total) {
        onProgress({
          loaded: progressEvent.loaded,
          total: progressEvent.total,
        });
      }
    },
  });
};
