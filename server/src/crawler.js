const axios = require('axios');
const cheerio = require('cheerio');
const { products: mockProducts } = require('./mockData');

const HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'Accept-Language': 'ko-KR,ko;q=0.9',
  'Referer': 'https://www.danawa.com/',
};

// 냉장고: 102134, 세탁기: 102140
const CATEGORY_CODES = {
  냉장고: '102134',
  세탁기: '102140',
};

async function crawlNaverShopping(query) {
  const category = query.includes('냉장고') ? '냉장고' : '세탁기';
  const cateCode = CATEGORY_CODES[category];
  const url = `https://prod.danawa.com/list/?cate=${cateCode}&limit=10&sort=saveDESC`;

  try {
    const { data } = await axios.get(url, { headers: HEADERS, timeout: 10000 });
    const $ = cheerio.load(data);
    const crawledItems = [];

    $('li.prod-item, ul.product_list li').each((i, el) => {
      if (i >= 6) return false;

      const name = $(el).find('.prod-name a, p.prod-name a').first().text().trim();
      const priceText = $(el).find('.price-sect strong, .lowest_price strong').first().text().trim();
      const price = parseInt(priceText.replace(/[^0-9]/g, '')) || 0;
      const link = $(el).find('.prod-name a').first().attr('href') || '';

      if (name && price > 100000) {
        crawledItems.push({
          name,
          price,
          link: link.startsWith('http') ? link : `https://prod.danawa.com${link}`,
          crawled_from: 'danawa',
          crawled_at: new Date().toISOString(),
        });
      }
    });

    if (crawledItems.length > 0) {
      console.log(`✅ 크롤링 성공: ${category} → ${crawledItems.length}개 수집`);
      return { items: crawledItems, source: 'danawa' };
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
      link: `https://prod.danawa.com/list/?cate=${CATEGORY_CODES[category]}`,
      crawled_from: 'danawa_mock',
      crawled_at: new Date().toISOString(),
    })),
    source: 'danawa_mock',
  };
}

module.exports = { crawlNaverShopping };
