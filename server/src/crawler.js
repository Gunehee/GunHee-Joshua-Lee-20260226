const axios = require('axios');
const cheerio = require('cheerio');
const { products: mockProducts } = require('./mockData');

const HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Accept-Language': 'ko-KR,ko;q=0.9',
};

const CRAWL_URLS = {
  냉장고: 'https://namu.wiki/w/냉장고',
  세탁기: 'https://namu.wiki/w/세탁기',
};

async function crawlNaverShopping(query) {
  const category = query.includes('냉장고') ? '냉장고' : '세탁기';
  const url = CRAWL_URLS[category];

  try {
    const { data } = await axios.get(url, { headers: HEADERS, timeout: 10000 });
    const $ = cheerio.load(data);

    // 나무위키 본문 텍스트 추출
    const paragraphs = [];
    $('div.wiki-paragraph, p, div[class*="content"]').each((i, el) => {
      const text = $(el).text().trim();
      if (text.length > 30 && text.length < 200) {
        paragraphs.push(text);
      }
      if (paragraphs.length >= 5) return false;
    });

    if (paragraphs.length > 0) {
      console.log(`✅ 크롤링 성공: ${category} → ${paragraphs.length}개 문단 수집`);
      // mock 제품 데이터에 크롤링된 설명 추가
      const items = mockProducts[category].map((p, i) => ({
        name: `${p.brand} ${p.name}`,
        price: p.price,
        description: paragraphs[i % paragraphs.length],
        link: url,
        crawled_from: 'namu_wiki',
        crawled_at: new Date().toISOString(),
      }));
      return { items, source: 'namu_wiki' };
    }

    console.log(`⚠️ 파싱 결과 없음 → Mock 사용`);
    return fallback(query);
  } catch (err) {
    console.log(`⚠️ 크롤링 실패 (${err.message}) → Mock 사용`);
    return fallback(query);
  }
}

function fallback(query) {
  const category = query.includes('냉장고') ? '냉장고' : '세탁기';
  return {
    items: mockProducts[category].map((p) => ({
      name: `${p.brand} ${p.name}`,
      price: p.price,
      link: CRAWL_URLS[category],
      crawled_from: 'namu_wiki_mock',
      crawled_at: new Date().toISOString(),
    })),
    source: 'namu_wiki_mock',
  };
}

module.exports = { crawlNaverShopping };
