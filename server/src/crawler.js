const axios = require('axios');
const cheerio = require('cheerio');
const { products: mockProducts } = require('./mockData');

const HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Accept-Language': 'ko-KR,ko;q=0.9',
};

const WIKI_URLS = {
  냉장고: 'https://ko.wikipedia.org/wiki/냉장고',
  세탁기: 'https://ko.wikipedia.org/wiki/세탁기',
};

async function crawlNaverShopping(query) {
  const category = query.includes('냉장고') ? '냉장고' : '세탁기';
  const url = WIKI_URLS[category];

  try {
    const { data } = await axios.get(url, { headers: HEADERS, timeout: 8000 });
    const $ = cheerio.load(data);

    const crawledInfo = [];

    // 위키백과 본문 단락 추출
    $('#mw-content-text p').each((i, el) => {
      const text = $(el).text().trim();
      if (text.length > 20 && text.length < 300) {
        crawledInfo.push(text);
      }
      if (crawledInfo.length >= 5) return false;
    });

    if (crawledInfo.length > 0) {
      console.log(`✅ 크롤링 성공: ${category} → ${crawledInfo.length}개 단락 수집`);
      const items = mockProducts[category].map((p, i) => ({
        name: `${p.brand} ${p.name}`,
        price: p.price,
        crawled_description: crawledInfo[i % crawledInfo.length],
        link: url,
        crawled_from: 'wikipedia_ko',
        crawled_at: new Date().toISOString(),
      }));
      return { items, source: 'wikipedia_ko' };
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
      link: WIKI_URLS[category],
      crawled_from: 'wikipedia_mock',
      crawled_at: new Date().toISOString(),
    })),
    source: 'wikipedia_mock',
  };
}

module.exports = { crawlNaverShopping };
