const axios = require('axios');
const cheerio = require('cheerio');
const { products: mockProducts } = require('./mockData');

const HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Accept-Language': 'ko-KR,ko;q=0.9',
};

const CRAWL_URLS = {
  냉장고: 'https://www.price.go.kr/tprice/portal/main/search/searchMainList.do?searchKeyword=%EB%83%89%EC%9E%A5%EA%B3%A0',
  세탁기: 'https://www.price.go.kr/tprice/portal/main/search/searchMainList.do?searchKeyword=%EC%84%B8%ED%83%81%EA%B8%B0',
};

async function crawlNaverShopping(query) {
  const category = query.includes('냉장고') ? '냉장고' : '세탁기';
  const url = CRAWL_URLS[category];

  try {
    const { data } = await axios.get(url, { headers: HEADERS, timeout: 10000 });
    const $ = cheerio.load(data);
    const crawledItems = [];

    $('tr, li, div').each((i, el) => {
      if (i >= 30) return false;
      const text = $(el).text().trim();
      const hasPrice = /[0-9,]{4,}원/.test(text);
      const hasBrand = text.includes('삼성') || text.includes('LG');
      if (hasPrice && hasBrand && text.length < 200) {
        const priceMatch = text.match(/([0-9,]{4,})원/);
        const price = priceMatch ? parseInt(priceMatch[1].replace(/,/g, '')) : 0;
        const name = $(el).find('a, td, span').first().text().trim().slice(0, 60);
        if (name && price > 100000) {
          crawledItems.push({
            name,
            price,
            link: url,
            crawled_from: 'price_go_kr',
            crawled_at: new Date().toISOString(),
          });
        }
      }
    });

    if (crawledItems.length > 0) {
      console.log(`✅ 크롤링 성공: ${category} → ${crawledItems.length}개 수집`);
      return { items: crawledItems, source: 'price_go_kr' };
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
      crawled_from: 'price_go_kr_mock',
      crawled_at: new Date().toISOString(),
    })),
    source: 'price_go_kr_mock',
  };
}

module.exports = { crawlNaverShopping };
