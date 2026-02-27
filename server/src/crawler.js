const axios = require('axios');
const cheerio = require('cheerio');
const { products: mockProducts } = require('./mockData');

const HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'Accept-Language': 'ko-KR,ko;q=0.9',
  'Referer': 'https://www.gmarket.co.kr/',
};

async function crawlNaverShopping(query) {
  const category = query.includes('냉장고') ? '냉장고' : '세탁기';
  const keyword = category === '냉장고' ? '삼성 LG 냉장고' : '삼성 LG 세탁기';
  const url = `https://search.gmarket.co.kr/search?keyword=${encodeURIComponent(keyword)}&sort=2`;

  try {
    const { data } = await axios.get(url, { headers: HEADERS, timeout: 10000 });
    const $ = cheerio.load(data);
    const crawledItems = [];

    $('li.itemcase, li.item, div.search-list__item').each((i, el) => {
      if (i >= 6) return false;

      const name = $(el)
        .find('.itemname, .item_name, .name, a.itemname')
        .first()
        .text()
        .trim();

      const priceText = $(el)
        .find('.price, .cost, strong.price')
        .first()
        .text()
        .trim();

      const price = parseInt(priceText.replace(/[^0-9]/g, '')) || 0;
      const link = $(el).find('a').first().attr('href') || '';

      if (name && price > 100000) {
        crawledItems.push({
          name,
          price,
          link: link.startsWith('http') ? link : `https://www.gmarket.co.kr${link}`,
          crawled_from: 'gmarket',
          crawled_at: new Date().toISOString(),
        });
      }
    });

    if (crawledItems.length > 0) {
      console.log(`✅ 크롤링 성공: ${category} → ${crawledItems.length}개 수집`);
      return { items: crawledItems, source: 'gmarket' };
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
  const keyword = category === '냉장고' ? '삼성 LG 냉장고' : '삼성 LG 세탁기';
  return {
    items: mockProducts[category].map((p) => ({
      name: `${p.brand} ${p.name}`,
      price: p.price,
      link: `https://search.gmarket.co.kr/search?keyword=${encodeURIComponent(keyword)}`,
      crawled_from: 'gmarket_mock',
      crawled_at: new Date().toISOString(),
    })),
    source: 'gmarket_mock',
  };
}

module.exports = { crawlNaverShopping };
