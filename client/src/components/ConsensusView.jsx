export default function ConsensusView({ consensus, onRestart }) {
  const { summary, recommendation, conditionalAdvice, buyingTip, winner, voteResult } = consensus;

  return (
    <div className="consensus-view">
      <div className="consensus-header">
        <div className="ai-badge">🤝 AI 합의 결과</div>
      </div>

      {/* Summary card */}
      <div className="consensus-card summary-card">
        <div className="consensus-section-title">팀 합의 요약</div>
        <p
          className="summary-text"
          dangerouslySetInnerHTML={{ __html: summary.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>') }}
        />
      </div>

      {/* Vote breakdown */}
      <div className="consensus-card">
        <div className="consensus-section-title">투표 결과</div>
        <div className="vote-breakdown">
          {voteResult.map((v) => (
            <div key={v.product.id} className="vote-row">
              <div className="vote-info">
                <span className="vote-brand-label">{v.product.brand}</span>
                <span className="vote-name-label">{v.product.name}</span>
              </div>
              <div className="vote-bar-wrap">
                <div
                  className="vote-bar-fill"
                  style={{
                    width: `${(v.count / voteResult.reduce((s, r) => s + r.count, 0)) * 100}%`,
                    background: v.product.id === winner?.id ? '#FF6B35' : '#94A3B8',
                  }}
                />
              </div>
              <div className="vote-count-label">{v.count}표</div>
              {v.reasons.length > 0 && (
                <div className="vote-reasons">
                  {v.reasons.map((r, i) => (
                    <div key={i} className="vote-reason-item">💬 {r}</div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* AI Recommendation */}
      <div className="consensus-card recommendation-card">
        <div className="consensus-section-title">🤖 AI 추천</div>
        <p
          className="recommendation-text"
          dangerouslySetInnerHTML={{
            __html: recommendation.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>'),
          }}
        />
        {conditionalAdvice && (
          <div className="conditional-advice">
            <div className="advice-title">조건부 결론</div>
            <p
              dangerouslySetInnerHTML={{
                __html: conditionalAdvice
                  .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
                  .replace(/\n/g, '<br/>'),
              }}
            />
          </div>
        )}
      </div>

      {/* Buying tip */}
      {buyingTip && (
        <div className="consensus-card tip-card">
          <div className="tip-icon">💡</div>
          <p
            dangerouslySetInnerHTML={{
              __html: buyingTip.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>'),
            }}
          />
        </div>
      )}

      {/* Winner highlight + CTA */}
      {winner && (
        <div className="winner-cta-card">
          <div className="winner-label">최종 선택</div>
          <div className="winner-product-name">
            {winner.brand} {winner.name}
          </div>
          <div className="winner-price">{winner.price.toLocaleString()}원</div>
          <div className="cta-buttons">
            <button className="team-buy-btn">
              🛒 팀 구매 시작하기
            </button>
            <button className="share-btn">
              📤 팀원과 공유하기
            </button>
          </div>
          <p className="cta-note">올웨이즈 팀 구매로 추가 할인을 받을 수 있습니다</p>
        </div>
      )}

      <button className="restart-btn" onClick={onRestart}>
        ↩ 처음부터 다시 시작
      </button>
    </div>
  );
}
