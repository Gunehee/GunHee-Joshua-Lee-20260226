const axios = require('axios');
const cheerio = require('cheerio');
const { products: mockProducts } = require('./mockData');

const HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
  'Accept-Language': 'ko-KR,ko;q=0.9,en-US;q=0.8,en;q=0.7',
  'Accept-Encoding': 'gzip, deflate, br',
  'Connection': 'keep-alive',
  'Upgrade-Insecure-Requests': '1',
  'Sec-Fetch-Dest': 'document',
  'Sec-Fetch-Mode': 'navigate',
  'Sec-Fetch-Site': 'none',
  'Sec-Fetch-User': '?1',
  'Cache-Control': 'max-age=0',
  'Referer': 'https://www.naver.com/',
};

async function crawlNaverShopping(query) {
  const url = `https://search.shopping.naver.com/search/all?query=${encodeURIComponent(query)}&sort=rel`;
  try {
    const { data } = await axios.get(url, {
      headers: HEADERS,
      timeout: 10000,
      maxRedirects: 5,
    });
    const $ = cheerio.load(data);
    const crawledItems = [];

    // 여러 셀렉터 시도 (네이버 구조 변경 대응)
    const selectors = [
      '[class*="product_item"]',
      '[class*="productItem"]',
      'li.product_item__MDtDF',
      '.product_list_area li',
    ];

    for (const selector of selectors) {
      $(selector).each((i, el) => {
        if (i >= 6) return false;
        const name = $(el)
          .find('[class*="product_title"], [class*="name"], [class*="title"]')
          .first()
          .text()
          .trim();
        const priceText = $(el)
          .find('[class*="price_num"], [class*="price"], strong')
          .first()
          .text()
          .trim();
        const price = parseInt(priceText.replace(/[^0-9]/g, '')) || 0;
        const link = $(el).find('a').first().attr('href') || '';
        if (name && price > 100000) {
          crawledItems.push({
            name,
            price,
            link: link.startsWith('http')
              ? link
              : `https://search.shopping.naver.com${link}`,
            crawled_from: 'naver_shopping',
            crawled_at: new Date().toISOString(),
          });
        }
      });
      if (crawledItems.length > 0) break;
    }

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
