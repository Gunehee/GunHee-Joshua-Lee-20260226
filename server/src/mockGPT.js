/**
 * mockGPT.js
 * Simulates ChatGPT API responses for consensus generation.
 * In production: replace generateConsensus() body with real OpenAI API call.
 *
 * Real API call example (drop-in replacement):
 *
 * const { OpenAI } = require('openai');
 * const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
 * const completion = await openai.chat.completions.create({
 *   model: 'gpt-4o',
 *   messages: [{ role: 'user', content: buildPrompt(data) }],
 * });
 * return JSON.parse(completion.choices[0].message.content);
 */

function buildConsensusAnalysis({ products, votes, priorities }) {
  // Tally votes
  const tally = {};
  products.forEach((p) => (tally[p.id] = { product: p, count: 0, reasons: [] }));
  votes.forEach((v) => {
    if (tally[v.productId]) {
      tally[v.productId].count += 1;
      if (v.reason) tally[v.productId].reasons.push(`${v.voterName}: "${v.reason}"`);
    }
  });

  const sorted = Object.values(tally).sort((a, b) => b.count - a.count);
  const winner = sorted[0];
  const runner = sorted[1];
  const isUnanimous = winner.count === votes.length;
  const isTie = sorted[0].count === sorted[1].count;

  // Identify top priority
  const topPriority = Object.entries(priorities).sort((a, b) => b[1] - a[1])[0];
  const priorityLabels = {
    noise: '소음',
    energy: '전기요금',
    capacity: '용량',
    as: 'AS/보증',
    brand: '브랜드',
    price: '가격',
  };

  const topPriorityLabel = priorityLabels[topPriority[0]] || topPriority[0];
  const topPriorityProduct = products.reduce((best, p) =>
    p.scores[topPriority[0]] > best.scores[topPriority[0]] ? p : best
  );

  // Generate analysis
  let summary, recommendation, conditionalAdvice, buyingTip;

  if (isUnanimous) {
    summary = `팀 전원이 **${winner.product.brand} ${winner.product.name}**을 선택했습니다. 완벽한 합의가 이루어졌습니다.`;
    recommendation = `모든 팀원이 동의한 제품입니다. 팀 우선순위(${topPriorityLabel})에서도 높은 점수를 기록해 빠른 구매를 권장합니다.`;
    conditionalAdvice = null;
    buyingTip = `현재 ${winner.product.originalPrice.toLocaleString()}원에서 ${winner.product.price.toLocaleString()}원으로 할인 중입니다. 가격 변동 전 구매를 권장합니다.`;
  } else if (isTie) {
    summary = `팀 내 의견이 **${sorted[0].product.brand} ${sorted[0].product.name}**과 **${sorted[1].product.brand} ${sorted[1].product.name}**으로 정확히 나뉘었습니다.`;
    recommendation = `두 제품 모두 팀 기준에 부합합니다. 최우선 기준인 "${topPriorityLabel}" 점수를 비교해 최종 결정하세요.`;
    conditionalAdvice = `• ${topPriorityLabel}이 가장 중요하다면 → **${topPriorityProduct.brand} ${topPriorityProduct.name}** 추천\n• 가격 부담을 줄이고 싶다면 → **${products.reduce((b, p) => p.price < b.price ? p : b).brand} ${products.reduce((b, p) => p.price < b.price ? p : b).name}** 추천`;
    buyingTip = `합의가 어려울 경우, 두 제품 중 재고/딜 조건이 유리한 쪽으로 결정하는 것도 좋은 전략입니다.`;
  } else {
    const minority = sorted.filter((s) => s.count > 0 && s.product.id !== winner.product.id);
    const minorityReasons = minority.flatMap((m) => m.reasons).slice(0, 2);
    summary = `팀 과반수가 **${winner.product.brand} ${winner.product.name}**을 선호합니다. ${minority.length > 0 ? `일부 팀원은 다른 선택을 했습니다.` : ''}`;
    recommendation = `다수결 기준으로 ${winner.product.brand} ${winner.product.name}이 선택되었습니다. ${minorityReasons.length > 0 ? `소수 의견 이유: ${minorityReasons.join(' / ')}` : ''}`;
    conditionalAdvice = winner.product.scores[topPriority[0]] < 70
      ? `⚠️ 선택된 제품의 "${topPriorityLabel}" 점수가 다소 낮습니다. 이 기준이 정말 중요하다면 **${topPriorityProduct.brand} ${topPriorityProduct.name}**을 재검토해보세요.`
      : null;
    buyingTip = `${winner.product.review_count.toLocaleString()}명의 구매 후기와 평점 ${winner.product.rating}점으로 신뢰도가 높습니다.`;
  }

  return {
    summary,
    recommendation,
    conditionalAdvice,
    buyingTip,
    winner: winner.product,
    voteResult: sorted.filter((s) => s.count > 0).map((s) => ({
      product: { id: s.product.id, brand: s.product.brand, name: s.product.name },
      count: s.count,
      reasons: s.reasons,
    })),
    generatedBy: 'mock_gpt_4o', // Change to 'gpt-4o' when using real API
  };
}

module.exports = { buildConsensusAnalysis };
