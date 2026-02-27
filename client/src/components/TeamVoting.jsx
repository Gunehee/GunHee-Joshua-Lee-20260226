import { useState } from 'react';

export default function TeamVoting({ products, onSubmit }) {
  const [members, setMembers] = useState([{ id: 1, name: '', vote: null, reason: '' }]);
  const [newMemberName, setNewMemberName] = useState('');

  const addMember = () => {
    const trimmed = newMemberName.trim();
    if (!trimmed) return;
    setMembers((prev) => [
      ...prev,
      { id: Date.now(), name: trimmed, vote: null, reason: '' },
    ]);
    setNewMemberName('');
  };

  const updateVote = (memberId, productId) => {
    setMembers((prev) =>
      prev.map((m) => (m.id === memberId ? { ...m, vote: productId } : m))
    );
  };

  const updateReason = (memberId, reason) => {
    setMembers((prev) =>
      prev.map((m) => (m.id === memberId ? { ...m, reason } : m))
    );
  };

  const removeMember = (memberId) => {
    if (members.length <= 1) return;
    setMembers((prev) => prev.filter((m) => m.id !== memberId));
  };

  const handleSubmit = () => {
    const namedMembers = members.filter((m) => m.name.trim() && m.vote);
    if (namedMembers.length === 0) {
      alert('최소 1명의 이름과 선택이 필요합니다.');
      return;
    }
    const votes = namedMembers.map((m) => ({
      voterName: m.name,
      productId: m.vote,
      reason: m.reason,
    }));
    onSubmit(votes);
  };

  // Vote tally for live display
  const tally = {};
  products.forEach((p) => (tally[p.id] = 0));
  members.forEach((m) => { if (m.vote && tally[m.vote] !== undefined) tally[m.vote]++; });
  const votedCount = members.filter((m) => m.name.trim() && m.vote).length;

  return (
    <div className="voting-view">
      <div className="voting-header">
        <div className="ai-badge">🗳️ 팀 투표</div>
        <p className="voting-desc">
          팀원별 선호 제품을 선택하고 이유를 남겨주세요.
          <br />
          AI가 의견 차이를 분석해 합의안을 제안합니다.
        </p>
      </div>

      {/* Live tally */}
      <div className="live-tally">
        {products.map((p) => (
          <div key={p.id} className="tally-item">
            <div className="tally-product">
              <span className="tally-brand">{p.brand}</span> {p.name}
            </div>
            <div className="tally-bar-wrap">
              <div
                className="tally-bar"
                style={{
                  width: votedCount > 0 ? `${(tally[p.id] / members.length) * 100}%` : '0%',
                }}
              />
            </div>
            <div className="tally-count">{tally[p.id]}표</div>
          </div>
        ))}
      </div>

      {/* Member rows */}
      <div className="member-list">
        {members.map((member, idx) => (
          <div key={member.id} className="member-row">
            <div className="member-top">
              <input
                className="member-name-input"
                placeholder={`팀원 ${idx + 1} 이름`}
                value={member.name}
                onChange={(e) => {
                  const val = e.target.value;
                  setMembers((prev) =>
                    prev.map((m) => (m.id === member.id ? { ...m, name: val } : m))
                  );
                }}
              />
              {members.length > 1 && (
                <button className="remove-member-btn" onClick={() => removeMember(member.id)}>
                  ✕
                </button>
              )}
            </div>

            <div className="vote-options">
              {products.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className={`vote-option ${member.vote === p.id ? 'selected' : ''}`}
                  onClick={() => updateVote(member.id, p.id)}
                >
                  <div className="vote-brand">{p.brand}</div>
                  <div className="vote-name">{p.name}</div>
                  <div className="vote-price">{p.price.toLocaleString()}원</div>
                </button>
              ))}
            </div>

            {member.vote && (
              <input
                className="reason-input"
                placeholder="선택 이유 (선택사항) — 예: 소음이 가장 중요해서, AS 때문에..."
                value={member.reason}
                onChange={(e) => updateReason(member.id, e.target.value)}
              />
            )}
          </div>
        ))}
      </div>

      {/* Add member */}
      <div className="add-member-row">
        <input
          className="add-member-input"
          placeholder="새 팀원 이름 입력"
          value={newMemberName}
          onChange={(e) => setNewMemberName(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && addMember()}
        />
        <button className="add-member-btn" onClick={addMember}>
          + 팀원 추가
        </button>
      </div>

      <button
        className="next-btn"
        onClick={handleSubmit}
        disabled={votedCount === 0}
      >
        AI 합의 분석 받기 →
      </button>
    </div>
  );
}
