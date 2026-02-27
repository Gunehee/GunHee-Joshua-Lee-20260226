import { useState } from 'react';

const PRIORITY_LABELS = {
  noise: '소음',
  energy: '전기요금',
  capacity: '용량',
  as: 'AS·보증',
  brand: '브랜드',
  price: '가격',
};

const SCORE_COLOR = (score) => {
  if (score >= 85) return '#22C55E';
  if (score >= 65) return '#F59E0B';
  return '#EF4444';
};

function ScoreBar({ label, score }) {
  return (
    <div className="score-row">
      <span className="score-label">{label}</span>
      <div className="score-bar-track">
        <div
          className="score-bar-fill"
          style={{
            width: `${score}%`,
            background: SCORE_COLOR(score),
          }}
        />
      </div>
      <span className="score-number" style={{ color: SCORE_COLOR(score) }}>
        {score}
      </span>
    </div>
  );
}

function ProductCard({ product, rank, priorities, isHighlighted }) {
  const [showReviews, setShowReviews] = useState(false);

  const topPriorityKeys = Object.entries(priorities)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([k]) => k);

  const discount = Math.round(
    ((product.originalPrice - product.price) / product.originalPrice) * 100
  );

  return (
    <div className={`product-card ${isHighlighted ? 'highlighted' : ''}`}>
      {rank === 1 && <div className="rank-badge">🏆 Best Match</div>}
      {rank === 2 && <div className="rank-badge rank-2">2위</div>}
      {rank === 3 && <div className="rank-badge rank-3">3위</div>}

      <div className="card-header">
        <div className="brand-badge" data-brand={product.brand}>
          {product.brand}
        </div>
        <div className="product-name">{product.name}</div>
        <div className="product-model">{product.model}</div>
      </div>

      <div className="price-section">
        <div className="current-price">
          {product.price.toLocaleString()}
          <span className="price-unit">원</span>
        </div>
        <div className="price-sub">
          <span className="original-price">{product.originalPrice.toLocaleString()}원</span>
          {discount > 0 && (
            <span className="discount-badge">-{discount}%</span>
          )}
        </div>
      </div>

      <div className="specs-grid">
        {product.category === '냉장고' || product.specs.capacity.includes('L') ? (
          <>
            <div className="spec-item">
              <span className="spec-icon">📦</span>
              <span className="spec-val">{product.specs.capacity}</span>
            </div>
            <div className="spec-item">
              <span className="spec-icon">🔇</span>
              <span className="spec-val">{product.specs.noise}dB</span>
            </div>
          </>
        ) : (
          <>
            <div className="spec-item">
              <span className="spec-icon">🌀</span>
              <span className="spec-val">{product.specs.capacity}</span>
            </div>
            <div className="spec-item">
              <span className="spec-icon">🔇</span>
              <span className="spec-val">{product.specs.noise}dB</span>
            </div>
          </>
        )}
        <div className="spec-item">
          <span className="spec-icon">⚡</span>
          <span className="spec-val">{product.specs.energy_grade}등급</span>
        </div>
        <div className="spec-item">
          <span className="spec-icon">🔧</span>
          <span className="spec-val">{product.specs.warranty}</span>
        </div>
      </div>

      {/* Priority Scores */}
      <div className="scores-section">
        <div className="scores-title">팀 기준 점수</div>
        {topPriorityKeys.map((key) => (
          <ScoreBar
            key={key}
            label={PRIORITY_LABELS[key]}
            score={product.scores[key]}
          />
        ))}
      </div>

      {/* Review Signals */}
      <div className="review-section">
        <button
          className="review-toggle"
          onClick={() => setShowReviews(!showReviews)}
        >
          <span>후기 신호 ({product.review_count.toLocaleString()}개 기준)</span>
          <span className="rating-star">★ {product.rating}</span>
          <span className="toggle-icon">{showReviews ? '▲' : '▼'}</span>
        </button>

        {showReviews && (
          <div className="review-signals">
            <div className="signal-group positive">
              {product.review_signals.positive.map((s, i) => (
                <div key={i} className="signal-item">
                  <span className="signal-dot pos" />
                  {s}
                </div>
              ))}
            </div>
            <div className="signal-group negative">
              {product.review_signals.negative.map((s, i) => (
                <div key={i} className="signal-item">
                  <span className="signal-dot neg" />
                  {s}
                </div>
              ))}
            </div>
            <div className="as-info">
              AS 만족도 {product.review_signals.as_rating}점 ({product.review_signals.as_count}건)
              <div className="repeat-issues">
                반복 이슈: {product.review_signals.repeat_issues.join(' / ')}
              </div>
            </div>
            <div className="crawl-badge">
              📡 {product.crawled_from} 수집
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function ProductComparison({ products, explanation, onNext }) {
  return (
    <div className="comparison-view">
      <div className="comparison-header">
        <div className="ai-badge">🤖 AI 분석 완료</div>
        <p className="explanation-text">{explanation}</p>
      </div>

      <div className="product-cards-grid">
        {products.map((product, index) => (
          <ProductCard
            key={product.id}
            product={product}
            rank={index + 1}
            priorities={products._priorities || {}}
            isHighlighted={index === 0}
          />
        ))}
      </div>

      <div className="comparison-footer">
        <p className="footer-note">
          ℹ️ 근거가 명확한 후기 신호만 표시됩니다. 데이터 부족 항목은 강한 추천을 드리지 않습니다.
        </p>
        <button className="next-btn" onClick={onNext}>
          팀 투표 시작하기 →
        </button>
      </div>
    </div>
  );
}
