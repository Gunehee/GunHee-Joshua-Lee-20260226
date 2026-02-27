import { useState } from 'react';

const PRIORITIES = [
  { key: 'noise', label: '소음', icon: '🔇', desc: '작동 소리가 조용할수록 좋다' },
  { key: 'energy', label: '전기요금', icon: '⚡', desc: '에너지 효율이 높을수록 좋다' },
  { key: 'capacity', label: '용량', icon: '📦', desc: '내용물을 많이 담을수록 좋다' },
  { key: 'as', label: 'AS · 보증', icon: '🔧', desc: 'AS가 빠르고 보증 기간이 길수록 좋다' },
  { key: 'brand', label: '브랜드', icon: '🏆', desc: '신뢰할 수 있는 브랜드가 중요하다' },
  { key: 'price', label: '가격', icon: '💰', desc: '가능한 저렴한 것이 좋다' },
];

const BUDGET_OPTIONS = [
  { label: '100만원 이하', value: 1000000 },
  { label: '150만원 이하', value: 1500000 },
  { label: '200만원 이하', value: 2000000 },
  { label: '250만원 이하', value: 2500000 },
  { label: '300만원 이하', value: 3000000 },
  { label: '300만원 초과', value: 99000000 },
];

export default function RequirementsForm({ onSubmit }) {
  const [category, setCategory] = useState('냉장고');
  const [budget, setBudget] = useState(2500000);
  const [priorities, setPriorities] = useState({
    noise: 60,
    energy: 60,
    capacity: 60,
    as: 60,
    brand: 60,
    price: 60,
  });

  const handlePriority = (key, value) => {
    setPriorities((prev) => ({ ...prev, [key]: Number(value) }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({ category, budget, priorities });
  };

  const getSliderLabel = (val) => {
    if (val <= 20) return '낮음';
    if (val <= 45) return '보통';
    if (val <= 70) return '중요';
    return '매우 중요';
  };

  const getSliderColor = (val) => {
    if (val <= 20) return '#94A3B8';
    if (val <= 45) return '#60A5FA';
    if (val <= 70) return '#F59E0B';
    return '#FF6B35';
  };

  return (
    <form className="requirements-form" onSubmit={handleSubmit}>
      {/* Category */}
      <div className="form-section">
        <h3 className="form-section-title">어떤 제품을 찾고 계신가요?</h3>
        <div className="category-toggle">
          {['냉장고', '세탁기'].map((cat) => (
            <button
              key={cat}
              type="button"
              className={`category-btn ${category === cat ? 'active' : ''}`}
              onClick={() => setCategory(cat)}
            >
              <span className="category-icon">{cat === '냉장고' ? '🧊' : '🌀'}</span>
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Budget */}
      <div className="form-section">
        <h3 className="form-section-title">예산 상한</h3>
        <div className="budget-options">
          {BUDGET_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              className={`budget-btn ${budget === opt.value ? 'active' : ''}`}
              onClick={() => setBudget(opt.value)}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Priorities */}
      <div className="form-section">
        <h3 className="form-section-title">
          팀 우선순위
          <span className="section-subtitle">슬라이더로 각 항목의 중요도를 설정하세요</span>
        </h3>
        <div className="priority-grid">
          {PRIORITIES.map(({ key, label, icon, desc }) => (
            <div key={key} className="priority-item">
              <div className="priority-header">
                <span className="priority-icon">{icon}</span>
                <span className="priority-label">{label}</span>
                <span
                  className="priority-value-badge"
                  style={{ background: getSliderColor(priorities[key]) + '20', color: getSliderColor(priorities[key]) }}
                >
                  {getSliderLabel(priorities[key])}
                </span>
              </div>
              <p className="priority-desc">{desc}</p>
              <div className="slider-container">
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="5"
                  value={priorities[key]}
                  onChange={(e) => handlePriority(key, e.target.value)}
                  className="priority-slider"
                  style={{ '--accent': getSliderColor(priorities[key]) }}
                />
                <div className="slider-track-fill" style={{ width: `${priorities[key]}%`, background: getSliderColor(priorities[key]) }} />
              </div>
            </div>
          ))}
        </div>
      </div>

      <button type="submit" className="submit-btn">
        <span>AI 추천 받기</span>
        <span className="submit-arrow">→</span>
      </button>
    </form>
  );
}
