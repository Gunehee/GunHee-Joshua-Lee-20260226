const axios = require('axios');
const cheerio = require('cheerio');
const { products: mockProducts } = require('./mockData');

const HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'Accept-Language': 'ko-KR,ko;q=0.9',
};

const CRAWL_URLS = {
  냉장고: 'https://www.samsung.com/sec/refrigerators/all-refrigerators/',
  세탁기: 'https://www.samsung.com/sec/washing-machines/all-washing-machines/',
};

async function crawlNaverShopping(query) {
  const category = query.includes('냉장고') ? '냉장고' : '세탁기';
  const url = CRAWL_URLS[category];

  try {
    const { data } = await axios.get(url, { headers: HEADERS, timeout: 10000 });
    const $ = cheerio.load(data);
    const crawledItems = [];

    // 삼성 공식몰 상품 카드
    $('[class*="product"], [class*="item"], article').each((i, el) => {
      if (i >= 6) return false;

      const name = $(el)
        .find('[class*="model-name"], [class*="product-name"], [class*="title"], h3, h4')
        .first()
        .text()
        .trim();

      const priceText = $(el)
        .find('[class*="price"]')
        .first()
        .text()
        .trim();

      const price = parseInt(priceText.replace(/[^0-9]/g, '')) || 0;
      const link = $(el).find('a').first().attr('href') || '';

      if (name && name.length > 3) {
        crawledItems.push({
          name,
          price: price > 100000 ? price : null,
          link: link.startsWith('http') ? link : `https://www.samsung.com${link}`,
          crawled_from: 'samsung_official',
          crawled_at: new Date().toISOString(),
        });
      }
    });

    if (crawledItems.length > 0) {
      console.log(`✅ 크롤링 성공: ${category} → ${crawledItems.length}개 수집`);
      return { items: crawledItems, source: 'samsung_official' };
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
      crawled_from: 'samsung_official_mock',
      crawled_at: new Date().toISOString(),
    })),
    source: 'samsung_official_mock',
  };
}

module.exports = { crawlNaverShopping };
