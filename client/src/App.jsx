import { useState } from 'react';
import RequirementsForm from './components/RequirementsForm';
import ProductComparison from './components/ProductComparison';
import TeamVoting from './components/TeamVoting';
import ConsensusView from './components/ConsensusView';
import { getRecommendations, getConsensus } from './api/index';

const STEPS = ['요구사항', '제품 비교', '팀 투표', '합의 결과'];

function StepIndicator({ currentStep }) {
  return (
    <div className="step-indicator">
      {STEPS.map((label, i) => (
        <div key={i} className={`step-item ${i <= currentStep ? 'done' : ''} ${i === currentStep ? 'active' : ''}`}>
          <div className="step-dot">
            {i < currentStep ? '✓' : i + 1}
          </div>
          <div className="step-label">{label}</div>
          {i < STEPS.length - 1 && <div className="step-line" />}
        </div>
      ))}
    </div>
  );
}

function LoadingOverlay({ message }) {
  return (
    <div className="loading-overlay">
      <div className="loading-card">
        <div className="loading-spinner" />
        <div className="loading-title">AI 분석 중</div>
        <div className="loading-message">{message}</div>
        <div className="loading-steps">
          <div className="loading-step">📡 네이버 쇼핑 데이터 수집</div>
          <div className="loading-step">⚖️ 팀 우선순위 가중치 적용</div>
          <div className="loading-step">📊 Top 3 후보 선정</div>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [step, setStep] = useState(-1); // -1 = landing
  const [loading, setLoading] = useState(false);
  const [loadingMsg, setLoadingMsg] = useState('');
  const [error, setError] = useState(null);

  const [requirements, setRequirements] = useState(null);
  const [products, setProducts] = useState([]);
  const [explanation, setExplanation] = useState('');
  const [votes, setVotes] = useState([]);
  const [consensus, setConsensus] = useState(null);

  const handleStart = () => setStep(0);

  const handleRequirementsSubmit = async (reqs) => {
    setRequirements(reqs);
    setLoading(true);
    setLoadingMsg('제품 데이터를 분석하고 있습니다...');
    setError(null);
    try {
      const result = await getRecommendations(reqs);
      // Attach priorities reference to products for ProductComparison
      const enriched = result.top3.map((p) => ({ ...p, _priorities: reqs.priorities }));
      enriched._priorities = reqs.priorities;
      setProducts(enriched);
      setExplanation(result.scoring_explanation);
      setStep(1);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleVotesSubmit = async (submittedVotes) => {
    setVotes(submittedVotes);
    setLoading(true);
    setLoadingMsg('팀 의견을 종합해 합의안을 생성하고 있습니다...');
    setError(null);
    try {
      const result = await getConsensus({
        products,
        votes: submittedVotes,
        priorities: requirements?.priorities || {},
      });
      setConsensus(result);
      setStep(3);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRestart = () => {
    setStep(-1);
    setRequirements(null);
    setProducts([]);
    setExplanation('');
    setVotes([]);
    setConsensus(null);
    setError(null);
  };

  return (
    <div className="app">
      {/* Header */}
      <header className="app-header">
        <div className="header-inner">
          <div className="logo" onClick={handleRestart} style={{ cursor: 'pointer' }}>
            <span className="logo-icon">⚡</span>
            <span className="logo-text">딜에이전트</span>
            <span className="logo-sub">by Always</span>
          </div>
          {step >= 0 && (
            <div className="header-badge">
              팀 구매 의사결정 AI
            </div>
          )}
        </div>
      </header>

      {/* Loading overlay */}
      {loading && <LoadingOverlay message={loadingMsg} />}

      {/* Error */}
      {error && (
        <div className="error-banner">
          ⚠️ {error}
          <button onClick={() => setError(null)}>닫기</button>
        </div>
      )}

      <main className="app-main">
        {/* Landing */}
        {step === -1 && (
          <div className="landing">
            <div className="landing-badge">AI 기반 팀 구매 의사결정</div>
            <h1 className="landing-title">
              고가 가전,
              <br />
              <span className="title-accent">이제 함께 결정하세요</span>
            </h1>
            <p className="landing-desc">
              스펙 비교에 지쳤나요? AI가 팀 우선순위에 맞는 Top 3를 골라드립니다.
              <br />
              후기를 분석하고, 가족 의견을 모아 빠르게 합의를 만들어 드립니다.
            </p>
            <div className="landing-features">
              {[
                { icon: '🎯', title: 'Top 3 선정', desc: '예산·치수 필터 + 팀 우선순위 가중치로 딱 3개만' },
                { icon: '📊', title: '후기 신호 분석', desc: 'AS 패턴, 반복 불만을 근거 중심으로 정리' },
                { icon: '🗳️', title: '팀 투표 · 합의', desc: '팀원 의견 수집 → AI 합의안 제안' },
              ].map(({ icon, title, desc }) => (
                <div key={title} className="feature-card">
                  <div className="feature-icon">{icon}</div>
                  <div className="feature-title">{title}</div>
                  <div className="feature-desc">{desc}</div>
                </div>
              ))}
            </div>
            <button className="start-btn" onClick={handleStart}>
              팀 구매 시작하기
              <span className="start-arrow">→</span>
            </button>
            <div className="landing-note">냉장고 · 세탁기 Top 100 SKU 지원</div>
          </div>
        )}

        {/* Step flow */}
        {step >= 0 && (
          <div className="step-container">
            <StepIndicator currentStep={step} />

            <div className="step-content">
              {step === 0 && (
                <div className="step-panel">
                  <h2 className="step-title">요구사항 입력</h2>
                  <p className="step-subtitle">팀이 중요하게 생각하는 기준을 설정해주세요</p>
                  <RequirementsForm onSubmit={handleRequirementsSubmit} />
                </div>
              )}

              {step === 1 && (
                <div className="step-panel wide">
                  <h2 className="step-title">AI 추천 Top 3</h2>
                  <p className="step-subtitle">팀 기준에 맞게 선별된 제품입니다</p>
                  <ProductComparison
                    products={products}
                    explanation={explanation}
                    priorities={requirements?.priorities || {}}
                    onNext={() => setStep(2)}
                  />
                </div>
              )}

              {step === 2 && (
                <div className="step-panel">
                  <h2 className="step-title">팀 투표</h2>
                  <p className="step-subtitle">각 팀원이 선호하는 제품을 선택해주세요</p>
                  <TeamVoting products={products} onSubmit={handleVotesSubmit} />
                </div>
              )}

              {step === 3 && consensus && (
                <div className="step-panel">
                  <h2 className="step-title">합의 결과</h2>
                  <p className="step-subtitle">AI가 팀 의견을 종합했습니다</p>
                  <ConsensusView consensus={consensus} onRestart={handleRestart} />
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      <footer className="app-footer">
        <div>© 2025 딜에이전트 by Always · 팀 구매 완주형 의사결정 AI</div>
      </footer>
    </div>
  );
}
