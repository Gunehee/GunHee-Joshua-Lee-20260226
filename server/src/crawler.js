const axios = require('axios');
const cheerio = require('cheerio');
const { products: mockProducts } = require('./mockData');

const HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'Accept-Language': 'ko-KR,ko;q=0.9',
  'Referer': 'https://www.danawa.com/',
};

async function crawlNaverShopping(query) {
  const url = `https://search.danawa.com/dsearch.php?query=${encodeURIComponent(query)}&tab=main`;
  try {
    const { data } = await axios.get(url, { headers: HEADERS, timeout: 10000 });
    const $ = cheerio.load(data);
    const crawledItems = [];

    // 다나와 셀렉터 여러 개 시도
    const nameSelectors = ['.prod-name', '.prod_name', '.product_name', 'p.prod-name', 'a.prod-name'];
    const priceSelectors = ['.price-sect strong', '.prod_price strong', '.low_price strong', 'span.price strong', '.price strong'];

    $('li.prod-item, li.productUnit, div.prod-item').each((i, el) => {
      if (i >= 6) return false;

      let name = '';
      for (const sel of nameSelectors) {
        name = $(el).find(sel).first().text().trim();
        if (name) break;
      }

      let priceText = '';
      for (const sel of priceSelectors) {
        priceText = $(el).find(sel).first().text().trim();
        if (priceText) break;
      }

      const price = parseInt(priceText.replace(/[^0-9]/g, '')) || 0;
      const link = $(el).find('a').first().attr('href') || '';

      if (name && price > 100000) {
        crawledItems.push({
          name,
          price,
          link: link.startsWith('http') ? link : `https://www.danawa.com${link}`,
          crawled_from: 'danawa',
          crawled_at: new Date().toISOString(),
        });
      }
    });

    // 셀렉터 실패 시 텍스트 기반으로 재시도
    if (crawledItems.length === 0) {
      $('li').each((i, el) => {
        if (i >= 20) return false;
        const text = $(el).text();
        const hasPrice = /[0-9]{3,3},[0-9]{3}/.test(text);
        const hasKeyword = text.includes('삼성') || text.includes('LG') || text.includes('Samsung');
        if (hasPrice && hasKeyword) {
          const priceMatch = text.match(/([0-9]{3,3},[0-9]{3,3})/);
          const price = priceMatch ? parseInt(priceMatch[0].replace(/,/g, '')) : 0;
          const name = $(el).find('a').first().text().trim().slice(0, 50);
          if (name && price > 100000) {
            crawledItems.push({
              name,
              price,
              link: `https://search.danawa.com/dsearch.php?query=${encodeURIComponent(query)}`,
              crawled_from: 'danawa',
              crawled_at: new Date().toISOString(),
            });
          }
        }
      });
    }

    if (crawledItems.length > 0) {
      console.log(`✅ 크롤링 성공: ${query} → ${crawledItems.length}개 수집`);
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
      link: `https://search.danawa.com/dsearch.php?query=${encodeURIComponent(p.brand + ' ' + p.name)}`,
      crawled_from: 'danawa_mock',
      crawled_at: new Date().toISOString(),
    })),
    source: 'danawa_mock',
  };
}

module.exports = { crawlNaverShopping };
