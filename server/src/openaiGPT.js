const OpenAI = require('openai');

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

async function buildConsensusAnalysis({ products, votes, priorities }) {
  const priorityLabels = { noise: '소음', energy: '전기요금', capacity: '용량', as: 'AS·보증', brand: '브랜드', price: '가격' };
  const topPriority = Object.entries(priorities).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k]) => priorityLabels[k] || k).join(', ');
  const productSummary = products.map((p) => ({
    id: p.id,
    name: `${p.brand} ${p.name}`,
    price: p.price,
    scores: p.scores,
    positives: p.review_signals?.positive?.slice(0, 2),
    negatives: p.review_signals?.negative?.slice(0, 1),
  }));
  const voteSummary = votes.map((v) => {
    const prod = products.find((p) => p.id === v.productId);
    return `${v.voterName}: ${prod?.brand} ${prod?.name}${v.reason ? ` (이유: ${v.reason})` : ''}`;
  });

  const prompt = `당신은 한국 가전제품 팀 구매 의사결정을 돕는 AI입니다.
아래 팀의 투표 결과와 제품 정보를 분석해 합의안을 제시해주세요.

[팀 최우선 기준]
${topPriority}

[후보 제품]
${JSON.stringify(productSummary, null, 2)}

[팀원 투표 결과]
${voteSummary.join('\n')}

다음 JSON 형식으로만 응답하세요 (다른 텍스트 없이):
{
  "summary": "팀 합의 상황을 2~3문장으로 요약 (제품명은 **굵게** 표시)",
  "recommendation": "AI 추천 근거를 2~3문장으로 설명",
  "conditionalAdvice": "의견이 갈릴 경우 조건부 결론. 만장일치면 null",
  "buyingTip": "구매 시 참고할 팁 1문장",
  "winnerId": "최종 추천 제품의 id"
}`;

  const completion = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.7,
    max_tokens: 600,
  });

  const raw = completion.choices[0].message.content;
  const clean = raw.replace(/```json|```/g, '').trim();
  const parsed = JSON.parse(clean);
  const winner = products.find((p) => p.id === parsed.winnerId) || products[0];

  const tally = {};
  products.forEach((p) => (tally[p.id] = { product: p, count: 0, reasons: [] }));
  votes.forEach((v) => {
    if (tally[v.productId]) {
      tally[v.productId].count += 1;
      if (v.reason) tally[v.productId].reasons.push(`${v.voterName}: "${v.reason}"`);
    }
  });
  const voteResult = Object.values(tally)
    .filter((s) => s.count > 0)
    .sort((a, b) => b.count - a.count)
    .map((s) => ({
      product: { id: s.product.id, brand: s.product.brand, name: s.product.name },
      count: s.count,
      reasons: s.reasons,
    }));

  return { summary: parsed.summary, recommendation: parsed.recommendation, conditionalAdvice: parsed.conditionalAdvice || null, buyingTip: parsed.buyingTip, winner, voteResult, generatedBy: 'gpt-4o-mini' };
}

module.exports = { buildConsensusAnalysis };
