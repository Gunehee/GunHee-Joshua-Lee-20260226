require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { products } = require('./mockData');
const { buildConsensusAnalysis } = require('./mockGPT');

const app = express();
const PORT = process.env.PORT || 4000;

// ─── Middleware ───────────────────────────────────────────────
app.use(cors({
  origin: process.env.CLIENT_URL || '*',
  methods: ['GET', 'POST'],
}));
app.use(express.json());

// ─── Health Check ─────────────────────────────────────────────
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ─── POST /api/recommend ──────────────────────────────────────
/**
 * Body:
 *   category: '냉장고' | '세탁기'
 *   budget: number (원)
 *   priorities: { noise: 0-100, energy: 0-100, capacity: 0-100, as: 0-100, brand: 0-100, price: 0-100 }
 *   dimensions?: { maxWidth: number, maxDepth: number }  (mm, optional)
 *
 * Response:
 *   top3: Product[]
 *   scoring_explanation: string
 *   crawl_meta: { source, count, timestamp }
 */
app.post('/api/recommend', async (req, res) => {
  try {
    const { category, budget, priorities, dimensions } = req.body;

    if (!category || !products[category]) {
      return res.status(400).json({ error: '유효하지 않은 카테고리입니다.' });
    }

    // Simulate crawling delay (real UX feel)
    await sleep(1200);

    let candidates = [...products[category]];

    // ── Hard Constraint 1: Budget ──────────────────────────────
    if (budget) {
      candidates = candidates.filter((p) => p.price <= budget);
    }

    // ── Hard Constraint 2: Dimensions ─────────────────────────
    if (dimensions?.maxWidth) {
      candidates = candidates.filter(
        (p) => p.specs.dimensions.w <= dimensions.maxWidth
      );
    }
    if (dimensions?.maxDepth) {
      candidates = candidates.filter(
        (p) => p.specs.dimensions.d <= dimensions.maxDepth
      );
    }

    // If no candidates pass constraints, return all (relaxed fallback)
    if (candidates.length === 0) {
      candidates = [...products[category]];
    }

    // ── Weighted Scoring ───────────────────────────────────────
    const priorityKeys = ['noise', 'energy', 'capacity', 'as', 'brand', 'price'];
    const totalWeight = priorityKeys.reduce(
      (sum, k) => sum + (priorities?.[k] || 0),
      0
    ) || 1;

    const scored = candidates.map((p) => {
      const score = priorityKeys.reduce((sum, k) => {
        const weight = (priorities?.[k] || 0) / totalWeight;
        return sum + weight * (p.scores[k] || 0);
      }, 0);
      return { ...p, _totalScore: Math.round(score) };
    });

    scored.sort((a, b) => b._totalScore - a._totalScore);
    const top3 = scored.slice(0, 3);

    // Build explanation
    const topPriority = priorityKeys.reduce(
      (best, k) =>
        (priorities?.[k] || 0) > (priorities?.[best] || 0) ? k : best,
      priorityKeys[0]
    );
    const priorityLabels = {
      noise: '소음',
      energy: '전기요금',
      capacity: '용량',
      as: 'AS/보증',
      brand: '브랜드',
      price: '가격',
    };

    const scoringExplanation = `예산(${budget ? budget.toLocaleString() + '원' : '제한 없음'}) 필터 후 팀 우선순위 "${priorityLabels[topPriority]}" 가중치 기반으로 점수화했습니다. 총 ${candidates.length}개 후보 중 상위 3개를 선정했습니다.`;

    res.json({
      top3,
      scoring_explanation: scoringExplanation,
      crawl_meta: {
        source: 'naver_shopping_mock',
        total_candidates: candidates.length,
        timestamp: new Date().toISOString(),
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: '추천 생성 중 오류가 발생했습니다.' });
  }
});

// ─── POST /api/consensus ──────────────────────────────────────
/**
 * Body:
 *   products: Product[] (the top3)
 *   votes: { voterName: string, productId: string, reason?: string }[]
 *   priorities: { [key]: number }
 *
 * Response:
 *   consensus analysis from mock GPT
 */
app.post('/api/consensus', async (req, res) => {
  try {
    const { products: prods, votes, priorities } = req.body;

    if (!prods || !votes || votes.length === 0) {
      return res.status(400).json({ error: '제품 또는 투표 데이터가 없습니다.' });
    }

    // Simulate GPT processing delay
    await sleep(1800);

    const analysis = buildConsensusAnalysis({ products: prods, votes, priorities });

    res.json(analysis);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: '합의 분석 중 오류가 발생했습니다.' });
  }
});

// ─── GET /api/products/:category ─────────────────────────────
app.get('/api/products/:category', (req, res) => {
  const { category } = req.params;
  if (!products[category]) {
    return res.status(404).json({ error: '카테고리를 찾을 수 없습니다.' });
  }
  res.json({ products: products[category] });
});

// ─── Helpers ──────────────────────────────────────────────────
function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// ─── Start ────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`✅ Deal-Agent server running on port ${PORT}`);
});
