require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { products } = require('./mockData');
const { buildConsensusAnalysis } = require('./openaiGPT');
const { crawlNaverShopping } = require('./crawler');

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors({
  origin: process.env.CLIENT_URL || '*',
  methods: ['GET', 'POST'],
}));
app.use(express.json());

app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.post('/api/recommend', async (req, res) => {
  try {
    const { category, budget, priorities, dimensions } = req.body;
    if (!category || !products[category]) {
      return res.status(400).json({ error: '유효하지 않은 카테고리입니다.' });
    }
    const crawlResult = await crawlNaverShopping(`${category} 추천`);
    let candidates = products[category].map((p) => {
      const matched = crawlResult.items.find(
        (item) => item.name.includes(p.brand) || item.name.includes(p.name.split(' ')[0])
      );
      return {
        ...p,
        crawled_from: crawlResult.source,
        crawled_at: new Date().toISOString(),
        crawled_price: matched?.price || null,
        crawled_link: matched?.link || null,
      };
    });
    if (budget) candidates = candidates.filter((p) => p.price <= budget);
    if (dimensions?.maxWidth) candidates = candidates.filter((p) => p.specs.dimensions.w <= dimensions.maxWidth);
    if (dimensions?.maxDepth) candidates = candidates.filter((p) => p.specs.dimensions.d <= dimensions.maxDepth);
    if (candidates.length === 0) candidates = [...products[category]];

    const priorityKeys = ['noise', 'energy', 'capacity', 'as', 'brand', 'price'];
    const totalWeight = priorityKeys.reduce((sum, k) => sum + (priorities?.[k] || 0), 0) || 1;
    const scored = candidates.map((p) => {
      const score = priorityKeys.reduce((sum, k) => {
        const weight = (priorities?.[k] || 0) / totalWeight;
        return sum + weight * (p.scores[k] || 0);
      }, 0);
      return { ...p, _totalScore: Math.round(score) };
    });
    scored.sort((a, b) => b._totalScore - a._totalScore);
    const top3 = scored.slice(0, 3);
    const topPriority = priorityKeys.reduce(
      (best, k) => ((priorities?.[k] || 0) > (priorities?.[best] || 0) ? k : best),
      priorityKeys[0]
    );
    const priorityLabels = { noise: '소음', energy: '전기요금', capacity: '용량', as: 'AS/보증', brand: '브랜드', price: '가격' };
    res.json({
      top3,
      scoring_explanation: `예산(${budget ? budget.toLocaleString() + '원' : '제한 없음'}) 필터 후 팀 우선순위 "${priorityLabels[topPriority]}" 가중치 기반으로 점수화했습니다. 총 ${candidates.length}개 후보 중 상위 3개를 선정했습니다.`,
      crawl_meta: { source: crawlResult.source, total_candidates: candidates.length, crawled_count: crawlResult.items.length, timestamp: new Date().toISOString() },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: '추천 생성 중 오류가 발생했습니다.' });
  }
});

app.post('/api/consensus', async (req, res) => {
  try {
    const { products: prods, votes, priorities } = req.body;
    if (!prods || !votes || votes.length === 0) {
      return res.status(400).json({ error: '제품 또는 투표 데이터가 없습니다.' });
    }
    const analysis = await buildConsensusAnalysis({ products: prods, votes, priorities });
    res.json(analysis);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: '합의 분석 중 오류가 발생했습니다.' });
  }
});

app.get('/api/products/:category', (req, res) => {
  const { category } = req.params;
  if (!products[category]) return res.status(404).json({ error: '카테고리를 찾을 수 없습니다.' });
  res.json({ products: products[category] });
});

app.get('/api/debug-crawl', async (req, res) => {
  const axios = require('axios');
  const cheerio = require('cheerio');
  const url = `https://search.danawa.com/dsearch.php?query=${encodeURIComponent('냉장고')}&tab=main`;
  try {
    const { data } = await axios.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept-Language': 'ko-KR,ko;q=0.9',
        'Referer': 'https://www.danawa.com/',
      },
      timeout: 10000,
    });
    const $ = cheerio.load(data);

    // 삼성 또는 LG 텍스트가 포함된 요소 찾기
    const results = [];
    $('*').each((i, el) => {
      const text = $(el).text().trim();
      const tag = el.name;
      const cls = $(el).attr('class') || '';
      if (
        (text.includes('삼성') || text.includes('LG')) &&
        text.length < 100 &&
        text.length > 5 &&
        ['li', 'div', 'p', 'a', 'span'].includes(tag)
      ) {
        results.push({ tag, class: cls, text: text.slice(0, 80) });
      }
      if (results.length >= 15) return false;
    });

    res.json({ results });
  } catch (err) {
    res.json({ error: err.message });
  }
});

app.listen(PORT, () => console.log(`✅ Deal-Agent server running on port ${PORT}`));
