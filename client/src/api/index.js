const API_URL = import.meta.env.VITE_API_URL || '';

async function post(path, body) {
  const res = await fetch(`${API_URL}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || '서버 오류가 발생했습니다.');
  }
  return res.json();
}

export const getRecommendations = (requirements) =>
  post('/api/recommend', requirements);

export const getConsensus = (data) =>
  post('/api/consensus', data);
