const axios = require('axios');
const cheerio = require('cheerio');
const { products: mockProducts } = require('./mockData');

const HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Accept-Language': 'ko-KR,ko;q=0.9',
  Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  Referer: 'https://www.naver.com/',
};

async function crawlNaverShopping(query) {
  const url = `https://search.shopping.naver.com/search/all?query=${encodeURIComponent(query)}&sort=rel`;
  try {
    const { data } = await axios.get(url, { headers: HEADERS, timeout: 8000 });
    const $ = cheerio.load(data);
    const crawledItems = [];
    $('[class*="product_item"]').each((i, el) => {
      if (i >= 6) return false;
      const name = $(el).find('[class*="product_title"], [class*="name"]').first().text().trim();
      const priceText = $(el).find('[class*="price_num"], [class*="price"]').first().text().trim();
      const price = parseInt(priceText.replace(/[^0-9]/g, '')) || 0;
      const link = $(el).find('a').first().attr('href') || '';
      if (name && price > 0) {
        crawledItems.push({
          name, price,
          link: link.startsWith('http') ? link : `https://search.shopping.naver.com${link}`,
          crawled_from: 'naver_shopping',
          crawled_at: new Date().toISOString(),
        });
      }
    });
    if (crawledItems.length > 0) {
      console.log(`✅ 크롤링 성공: ${query} → ${crawledItems.length}개 수집`);
      return { items: crawledItems, source: 'naver_shopping' };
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
      link: `https://search.shopping.naver.com/search/all?query=${encodeURIComponent(p.brand + ' ' + p.name)}`,
      crawled_from: 'naver_shopping_mock',
      crawled_at: new Date().toISOString(),
    })),
    source: 'naver_shopping_mock',
  };
}

module.exports = { crawlNaverShopping };
