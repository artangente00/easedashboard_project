// Minimal working version - will add features once this works
console.log('=== SCRIPT STARTED ===');
console.log('Node:', process.version);
console.log('Dir:', process.cwd());

import { Actor } from 'apify';
import { PlaywrightCrawler } from 'crawlee';
import crypto from 'crypto';

console.log('✓ Imports successful');

Actor.main(async () => {
  console.log('=== INSIDE ACTOR.MAIN ===');
  
  try {
    const input = await Actor.getInput();
    console.log('Input:', JSON.stringify(input));
    Actor.log.info('Got input:', input);
    
    if (!input || !input.url || !input.sourceName) {
      throw new Error('Missing required fields: url and sourceName');
    }
    
    const { url, sourceName, selectorConfig = {}, maxItems = 5 } = input;
    
    Actor.log.info(`Starting scrape: ${sourceName} at ${url}`);
    
    const items = [];
    
    const crawler = new PlaywrightCrawler({
      maxRequestsPerCrawl: maxItems,
      async requestHandler({ page, request }) {
        try {
          Actor.log.info(`Loading ${request.url}`);
          await page.goto(request.url, { waitUntil: 'networkidle', timeout: 30000 });
          
          const extracted = await page.$$eval(
            selectorConfig.itemSelector || 'article, .news-item, li, tr',
            (elements, config) => {
              return elements.slice(0, config.maxItems || 5).map(el => {
                const titleEl = el.querySelector(config.titleSelector || 'h1, h2, h3, h4, a, .title');
                const linkEl = el.querySelector(config.linkSelector || 'a');
                
                const title = titleEl?.textContent?.trim() || '';
                let link = linkEl?.href || linkEl?.getAttribute('href') || '';
                
                if (!link && titleEl?.tagName === 'A') {
                  link = titleEl.href || titleEl.getAttribute('href') || '';
                }
                
                if (link && !link.startsWith('http')) {
                  link = new URL(link, window.location.href).href;
                }
                
                return { title, link };
              }).filter(item => item.title && item.link);
            },
            { ...selectorConfig, maxItems }
          );
          
          Actor.log.info(`Extracted ${extracted.length} items`);
          
          for (const item of extracted) {
            const hash = crypto.createHash('sha256')
              .update(`${item.title}|${item.link}`)
              .digest('hex');
            
            items.push({
              title: item.title,
              link: item.link,
              contentHash: hash,
              relevanceScore: 50
            });
          }
        } catch (error) {
          Actor.log.error(`Error: ${error.message}`);
        }
      }
    });
    
    await crawler.run([url]);
    
    Actor.log.info(`✅ Found ${items.length} items`);
    
    await Actor.pushData({
      sourceName,
      url,
      itemsFound: items.length,
      items: items,
      scrapedAt: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('ERROR:', error.message);
    console.error('STACK:', error.stack);
    Actor.log.error('Failed:', error.message);
    Actor.log.error('Stack:', error.stack);
    throw error;
  }
});
