import API from './authApi';

export const fetchTodayChallenge = async () => {
  const response = await API.get('/challenges/today');
  return response.data;
};

export const generateChallenge = async () => {
  const response = await API.post('/challenges/generate');
  return response.data;
};

export const fetchChallengeHistory = async () => {
  const response = await API.get('/challenges');
  return response.data;
};

export const completeChallenge = async (challengeId, { proofImage, proofNote = '' }) => {
  const response = await API.post(
    `/challenges/${challengeId}/complete`,
    { proofImage, proofNote }
  );
  return response.data;
};

export const fetchPendingChallengeSubmissions = async () => {
  const response = await API.get('/challenges/admin/pending');
  return response.data;
};

export const verifyChallengeSubmission = async (challengeId, { action, reason = '' }) => {
  const response = await API.post(
    `/challenges/admin/${challengeId}/verify`,
    { action, reason }
  );
  return response.data;
};