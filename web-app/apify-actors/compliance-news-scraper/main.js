import { Actor } from 'apify';
import { PlaywrightCrawler } from 'crawlee';
import crypto from 'crypto';

Actor.main(async () => {
  const input = await Actor.getInput();
  const {
    url,
    sourceName,
    sourceType = 'news',
    selectorConfig = {},
    maxItems = 50
  } = input;

  // ============================================
  // COMPREHENSIVE MORTGAGE COMPLIANCE KEYWORD DICTIONARY
  // Reviewed by Top-Tier Mortgage Compliance Attorney
  // ============================================
  const MORTGAGE_KEYWORDS = {
    // HIGH RELEVANCE - Core Mortgage Terms (15 points each)
    high: [
      // Core mortgage terms
      'mortgage', 'mortgages', 'mortgagee', 'mortgagor', 'mortgage loan',
      'loan officer', 'loan officers', 'MLO', 'MLOs', 'mortgage loan originator', 'mortgage loan originators',
      'lending', 'lender', 'lenders', 'mortgage lender', 'mortgage lenders',
      'origination', 'originate', 'originated', 'originating', 'loan origination',
      'mortgage broker', 'mortgage brokers', 'mortgage brokerage', 'mortgage brokerages',
      
      // Federal regulations (acronyms and full names)
      'RESPA', 'Real Estate Settlement Procedures Act',
      'TILA', 'Truth in Lending Act',
      'TRID', 'TILA-RESPA Integrated Disclosures', 'TILA-RESPA',
      'HMDA', 'Home Mortgage Disclosure Act',
      'SAFE Act', 'Secure and Fair Enforcement for Mortgage Licensing Act',
      'ECOA', 'Equal Credit Opportunity Act',
      'FCRA', 'Fair Credit Reporting Act',
      'FDCPA', 'Fair Debt Collection Practices Act',
      'MDIA', 'Mortgage Disclosure Improvement Act',
      'ATR', 'Ability-to-Repay', 'ability to repay',
      'QM', 'Qualified Mortgage', 'qualified mortgage',
      'HPML', 'Higher-Priced Mortgage Loan', 'higher-priced mortgage',
      'AIR', 'Appraisal Independence Requirements', 'appraisal independence',
      'UDAAP', 'Unfair Deceptive Abusive Acts Practices', 'unfair deceptive abusive',
      'GLBA', 'Gramm-Leach-Bliley Act',
      'BSA', 'Bank Secrecy Act',
      'AML', 'Anti-Money Laundering', 'anti-money laundering',
      
      // Licensing and registration
      'NMLS', 'Nationwide Mortgage Licensing System', 'Nationwide Mortgage Licensing',
      'state license', 'state licensing', 'mortgage license', 'mortgage licensing',
      'license renewal', 'continuing education',
      
      // Servicing
      'servicing', 'loan servicing', 'mortgage servicing', 'servicer', 'servicers',
      'foreclosure', 'foreclosures', 'foreclose', 'foreclosing',
      'escrow', 'escrow account', 'escrow analysis', 'escrow accounts',
      'loan modification', 'loan modifications', 'modification',
      
      // Reverse mortgages
      'reverse mortgage', 'reverse mortgages', 'HECM', 'Home Equity Conversion Mortgage',
      
      // Refinancing
      'refinance', 'refinancing', 'refi', 'cash-out refinance',
      
      // Home equity
      'home equity', 'HELOC', 'home equity line of credit', 'home equity loan',
      
      // Compensation and fees
      'loan officer compensation', 'LO compensation', 'compensation rule', 'compensation rules',
      'yield spread premium', 'YSP', 'table funding', 'correspondent lending',
      'wholesale lending', 'third-party originator', 'TPO',
      
      // Disclosures
      'Loan Estimate', 'LE', 'Closing Disclosure', 'CD', 'LE/CD',
      'Good Faith Estimate', 'GFE', 'HUD-1', 'HUD-1 Settlement Statement',
      'TIL', 'Truth-in-Lending disclosure',
      
      // Underwriting and processing
      'underwriting', 'underwriter', 'underwrite', 'underwritten',
      'pre-approval', 'preapproval', 'pre-qualification', 'prequalification',
      'rate lock', 'rate-lock', 'lock-in', 'locking',
      
      // Appraisal and valuation
      'appraisal', 'appraiser', 'appraisers', 'property valuation', 'AVM',
      
      // Closing
      'closing', 'closing costs', 'settlement', 'settlement costs',
      'title insurance', 'title company', 'title companies',
      
      // Down payment and insurance
      'down payment', 'downpayment', 'PMI', 'private mortgage insurance',
      'FHA', 'Federal Housing Administration', 'FHA loan',
      'VA loan', 'Veterans Affairs', 'VA mortgage',
      'conventional loan', 'conventional mortgage',
      
      // Compliance and enforcement
      'compliance', 'regulatory compliance', 'mortgage compliance',
      'enforcement action', 'enforcement actions', 'enforcement order', 'enforcement orders',
      'cease and desist', 'consent order', 'consent orders',
      'civil money penalty', 'CMP', 'civil money penalties',
      'suspension', 'license suspension', 'revocation', 'license revocation',
      'settlement agreement', 'settlement agreements',
      
      // Consumer protection
      'consumer protection', 'consumer financial protection',
      'fair lending', 'fair housing',
      'predatory lending', 'predatory practices',
      
      // Credit and debt
      'credit', 'credit report', 'credit reports', 'credit score', 'credit scores',
      'debt', 'debt collection', 'debt collector',
      
      // Interest rates
      'interest rate', 'APR', 'annual percentage rate', 'APR disclosure',
      
      // State-specific terms
      'state regulator', 'state regulation', 'state banking department',
      'department of banking', 'division of banks', 'DFI',
      'department of financial institutions', 'superintendent', 'commissioner',
      'state examination', 'state exam', 'regulatory examination',
      
      // Federal agencies
      'CFPB', 'Consumer Financial Protection Bureau',
      'HUD', 'Department of Housing and Urban Development',
      'FHA', 'Federal Housing Administration',
      'FHFA', 'Federal Housing Finance Agency',
      'Fannie Mae', 'Freddie Mac', 'Ginnie Mae',
      'FDIC', 'Federal Deposit Insurance Corporation',
      'OCC', 'Office of the Comptroller of the Currency',
      'FRB', 'Federal Reserve Board', 'Federal Reserve',
      
      // Mortgage Call Report
      'MCR', 'Mortgage Call Report', 'mortgage call reports',
      
      // Advertising and marketing
      'mortgage advertising', 'advertising compliance', 'marketing compliance',
      'social media compliance', 'website compliance',
      
      // Training and education
      'continuing education', 'CE', 'NMLS continuing education',
      'SAFE Act training', 'training requirements',
      
      // Branch and location
      'branch office', 'branch licensing', 'main office', 'licensed location',
      
      // Complaint management
      'consumer complaint', 'consumer complaints', 'complaint handling',
      'complaint management', 'complaint process'
    ],
    
    // MEDIUM RELEVANCE - Related Financial Terms (7 points each)
    medium: [
      'real estate', 'real estate transaction', 'real estate finance',
      'housing finance', 'housing finance agency', 'HFA',
      'consumer financial protection', 'consumer financial services',
      'financial institution', 'FI', 'non-depository institution',
      'bank', 'banking', 'banker', 'thrift', 'credit union',
      'depository', 'non-depository', 'depository institution',
      'lending practice', 'lending practices', 'lending standards',
      'regulatory guidance', 'regulatory bulletin', 'supervisory guidance',
      'examination', 'exam', 'regulatory exam', 'compliance exam',
      'audit', 'compliance audit', 'regulatory audit',
      'policy', 'policies', 'procedure', 'procedures',
      'risk management', 'operational risk', 'compliance risk',
      'data security', 'information security', 'GLBA privacy',
      'identity theft', 'red flags rule', 'identity theft prevention',
      'BSA compliance', 'AML compliance', 'suspicious activity', 'SAR',
      'money laundering', 'terrorist financing',
      'OFAC', 'Office of Foreign Assets Control', 'sanctions',
      'fair credit', 'equal credit', 'discrimination', 'discriminatory',
      'disparate impact', 'disparate treatment',
      'adverse action', 'adverse actions',
      'credit decision', 'credit decisions', 'underwriting decision',
      'high-cost mortgage', 'HOEPA', 'Home Ownership and Equity Protection Act',
      'ARM', 'adjustable rate mortgage', 'fixed rate mortgage', 'FRM',
      'jumbo loan', 'jumbo mortgage',
      'non-QM', 'non-qualified mortgage',
      'portfolio loan', 'portfolio lending',
      'secondary market', 'secondary markets',
      'investor', 'investors', 'investor guidelines',
      'warehouse line', 'warehouse lending',
      'lock extension', 'lock expiration',
      'closing delay', 'delayed closing',
      'post-closing', 'post closing review',
      'quality control', 'QC', 'quality assurance', 'QA',
      'file review', 'loan file review',
      'compliance review', 'compliance monitoring',
      'regulatory change', 'regulatory update', 'regulatory changes',
      'guidance', 'supervisory guidance', 'examination guidance',
      'industry bulletin', 'industry update',
      'press release', 'announcement', 'regulatory announcement',
      'consumer alert', 'consumer advisory', 'consumer warning',
      'enforcement', 'regulatory enforcement',
      'violation', 'violations', 'regulatory violation',
      'penalty', 'penalties', 'fine', 'fines',
      'sanction', 'sanctions', 'disciplinary action',
      'corrective action', 'remedial action',
      'supervisory action', 'supervisory agreement',
      'memorandum of understanding', 'MOU',
      'stipulation', 'stipulation and consent',
      'order to cease', 'order to desist',
      'temporary restraining order', 'TRO',
      'injunction', 'permanent injunction',
      'license application', 'license renewal application',
      'change of control', 'change in control',
      'acquisition', 'merger', 'consolidation',
      'business model', 'business practices',
      'third-party vendor', 'third-party service provider',
      'vendor management', 'vendor oversight',
      'technology', 'fintech', 'digital lending',
      'e-signature', 'electronic signature', 'e-closing',
      'remote online notarization', 'RON',
      'cybersecurity', 'data breach', 'data privacy',
      'GLBA privacy notice', 'privacy policy',
      'information sharing', 'affiliate marketing',
      'lead generation', 'lead gen', 'mortgage leads',
      'co-marketing', 'co-marketing agreement',
      'affiliated business arrangement', 'ABA',
      'referral fee', 'referral fees',
      'kickback', 'kickbacks', 'prohibited referral',
      'steering', 'loan steering',
      'bait and switch', 'bait-and-switch',
      'deceptive practice', 'deceptive practices',
      'abusive practice', 'abusive practices',
      'unfair practice', 'unfair practices',
      'discriminatory pricing', 'pricing discrimination',
      'redlining', 'reverse redlining',
      'subprime', 'subprime lending',
      'nontraditional mortgage', 'nontraditional product',
      'interest-only', 'IO loan',
      'negative amortization', 'neg am',
      'payment option ARM', 'option ARM',
      'balloon payment', 'balloon mortgage',
      'prepayment penalty', 'prepayment penalties',
      'late fee', 'late fees', 'overlimit fee',
      'junk fee', 'junk fees', 'excessive fees',
      'fee packing', 'fee packing',
      'loan churning', 'loan flipping',
      'equity stripping', 'equity stripping',
      'foreclosure rescue', 'foreclosure rescue scam',
      'loan modification scam', 'modification fraud'
    ],
    
    // LOW RELEVANCE - Context Terms (1 point each)
    low: [
      'bank', 'banking', 'banker',
      'financial institution', 'FI',
      'credit union', 'thrift',
      'depository', 'non-depository',
      'state regulator', 'state regulation',
      'department of banking', 'division of banks',
      'DFI', 'department of financial institutions',
      'superintendent', 'commissioner'
    ]
  };

  // State abbreviations for extraction
  const STATE_ABBREVIATIONS = [
    'AL', 'AK', 'AZ', 'AR', 'CA', 'CO', 'CT', 'DE', 'FL', 'GA',
    'HI', 'ID', 'IL', 'IN', 'IA', 'KS', 'KY', 'LA', 'ME', 'MD',
    'MA', 'MI', 'MN', 'MS', 'MO', 'MT', 'NE', 'NV', 'NH', 'NJ',
    'NM', 'NY', 'NC', 'ND', 'OH', 'OK', 'OR', 'PA', 'RI', 'SC',
    'SD', 'TN', 'TX', 'UT', 'VT', 'VA', 'WA', 'WV', 'WI', 'WY'
  ];

  // ============================================
  // HELPER FUNCTIONS
  // ============================================

  /**
   * Calculate mortgage relevance score (0-100)
   */
  function calculateRelevanceScore(text) {
    if (!text) return 0;
    const lowerText = text.toLowerCase();
    let score = 0;

    // High relevance keywords = 15 points each
    MORTGAGE_KEYWORDS.high.forEach(keyword => {
      const regex = new RegExp(`\\b${keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'gi');
      const matches = lowerText.match(regex);
      if (matches) score += matches.length * 15;
    });

    // Medium relevance keywords = 7 points each
    MORTGAGE_KEYWORDS.medium.forEach(keyword => {
      const regex = new RegExp(`\\b${keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'gi');
      const matches = lowerText.match(regex);
      if (matches) score += matches.length * 7;
    });

    // Low relevance keywords = 1 point each
    MORTGAGE_KEYWORDS.low.forEach(keyword => {
      const regex = new RegExp(`\\b${keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'gi');
      const matches = lowerText.match(regex);
      if (matches) score += matches.length * 1;
    });

    return Math.min(100, score);
  }

  /**
   * Auto-tag content based on keywords
   */
  function generateTags(title, summary, fullText) {
    const text = `${title} ${summary} ${fullText}`.toLowerCase();
    const tags = [];

    // Enforcement tags
    if (text.match(/\b(enforcement|cease and desist|consent order|civil money penalty|CMP|violation|penalty|fine|sanction|suspension|revocation)\b/)) {
      tags.push('enforcement');
    }

    // Licensing tags
    if (text.match(/\b(license|licensing|NMLS|MLO|loan officer|originator|registration|SAFE Act)\b/)) {
      tags.push('licensing');
    }

    // Regulation tags
    if (text.match(/\b(RESPA|TILA|TRID|HMDA|SAFE Act|ECOA|FCRA|FDCPA|MDIA|ATR|QM|HPML|AIR|UDAAP|GLBA|BSA|AML|regulation|regulatory|compliance)\b/)) {
      tags.push('regulation');
    }

    // Consumer protection tags
    if (text.match(/\b(consumer protection|fair lending|fair housing|predatory|disclosure|UDAAP)\b/)) {
      tags.push('consumer-protection');
    }

    // Servicing tags
    if (text.match(/\b(servicing|foreclosure|escrow|loan modification|servicer)\b/)) {
      tags.push('servicing');
    }

    // Origination tags
    if (text.match(/\b(origination|originate|underwriting|pre-approval|closing|Loan Estimate|Closing Disclosure|LE|CD)\b/)) {
      tags.push('origination');
    }

    // Broker-specific tags
    if (text.match(/\b(mortgage broker|brokerage|correspondent|wholesale|TPO|third-party originator|table funding|YSP)\b/)) {
      tags.push('broker');
    }

    // News vs Alert tags
    if (text.match(/\b(alert|warning|advisory|notice|consumer alert)\b/)) {
      tags.push('alert');
    } else if (text.match(/\b(press release|announcement|news)\b/)) {
      tags.push('news');
    }

    return [...new Set(tags)]; // Remove duplicates
  }

  /**
   * Extract state code from content
   */
  function extractStateCode(text, url) {
    if (!text) return null;
    
    // Check for state abbreviations in text
    const upperText = text.toUpperCase();
    for (const state of STATE_ABBREVIATIONS) {
      const regex = new RegExp(`\\b${state}\\b`);
      if (regex.test(upperText)) {
        return state;
      }
    }

    // Check URL for state indicators
    const urlLower = url.toLowerCase();
    const statePatterns = {
      'alaska': 'AK', 'alabama': 'AL', 'arizona': 'AZ', 'arkansas': 'AR',
      'california': 'CA', 'colorado': 'CO', 'connecticut': 'CT', 'delaware': 'DE',
      'florida': 'FL', 'georgia': 'GA', 'hawaii': 'HI', 'idaho': 'ID',
      'illinois': 'IL', 'indiana': 'IN', 'iowa': 'IA', 'kansas': 'KS',
      'kentucky': 'KY', 'louisiana': 'LA', 'maine': 'ME', 'maryland': 'MD',
      'massachusetts': 'MA', 'michigan': 'MI', 'minnesota': 'MN', 'mississippi': 'MS',
      'missouri': 'MO', 'montana': 'MT', 'nebraska': 'NE', 'nevada': 'NV',
      'new-hampshire': 'NH', 'new-hampshire': 'NH', 'new-jersey': 'NJ',
      'new-mexico': 'NM', 'new-york': 'NY', 'north-carolina': 'NC', 'north-dakota': 'ND',
      'ohio': 'OH', 'oklahoma': 'OK', 'oregon': 'OR', 'pennsylvania': 'PA',
      'rhode-island': 'RI', 'south-carolina': 'SC', 'south-dakota': 'SD',
      'tennessee': 'TN', 'texas': 'TX', 'utah': 'UT', 'vermont': 'VT',
      'virginia': 'VA', 'washington': 'WA', 'west-virginia': 'WV',
      'wisconsin': 'WI', 'wyoming': 'WY'
    };

    for (const [stateName, code] of Object.entries(statePatterns)) {
      if (urlLower.includes(stateName)) {
        return code;
      }
    }

    return null;
  }

  /**
   * Parse date from various formats
   */
  function parseDate(dateText) {
    if (!dateText) return null;

    // Try standard Date parsing first
    let date = new Date(dateText);
    if (!isNaN(date.getTime())) {
      return date;
    }

    // Try common formats
    const formats = [
      /(\d{1,2})\/(\d{1,2})\/(\d{4})/, // MM/DD/YYYY
      /(\d{4})-(\d{1,2})-(\d{1,2})/,   // YYYY-MM-DD
      /(\d{1,2})-(\d{1,2})-(\d{4})/,   // MM-DD-YYYY
      /([A-Za-z]+)\s+(\d{1,2}),\s+(\d{4})/, // Month DD, YYYY
      /(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})/,  // DD Month YYYY
    ];

    for (const format of formats) {
      const match = dateText.match(format);
      if (match) {
        date = new Date(dateText);
        if (!isNaN(date.getTime())) {
          return date;
        }
      }
    }

    // Try extracting just the date part
    const dateOnly = dateText.match(/\d{4}-\d{2}-\d{2}|\d{1,2}\/\d{1,2}\/\d{4}/);
    if (dateOnly) {
      date = new Date(dateOnly[0]);
      if (!isNaN(date.getTime())) {
        return date;
      }
    }

    return null;
  }

  /**
   * Extract clean summary from content
   */
  function extractSummary(summary, fullText, maxLength = 500) {
    // Use provided summary if it's good
    if (summary && summary.length > 50 && summary.length < maxLength) {
      return summary.trim();
    }

    // Extract from full text
    if (fullText) {
      // Remove extra whitespace
      const cleanText = fullText.replace(/\s+/g, ' ').trim();
      
      // Try to find first paragraph
      const firstSentence = cleanText.match(/^[^.!?]+[.!?]/);
      if (firstSentence && firstSentence[0].length > 50) {
        return firstSentence[0].substring(0, maxLength).trim();
      }

      // Fall back to first N characters
      return cleanText.substring(0, maxLength).trim();
    }

    return summary || '';
  }

  /**
   * Check if item should be included based on keyword filtering
   */
  function shouldIncludeItem(item, selectorConfig) {
    // If no keyword filter, include everything
    if (!selectorConfig.filterKeywords || !Array.isArray(selectorConfig.filterKeywords) || selectorConfig.filterKeywords.length === 0) {
      return { include: true, score: 50 }; // Default score
    }

    const searchText = `${item.title} ${item.summary} ${item.fullText}`.toLowerCase();
    const keywords = selectorConfig.filterKeywords.map(k => k.toLowerCase());

    // Check if any keyword matches
    const hasKeyword = keywords.some(keyword => {
      const regex = new RegExp(`\\b${keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
      return regex.test(searchText);
    });

    if (!hasKeyword) {
      return { include: false, score: 0 };
    }

    // Calculate relevance score
    const score = calculateRelevanceScore(searchText);
    
    // Include if score is above threshold (default 20)
    const threshold = selectorConfig.relevanceThreshold || 20;
    return {
      include: score >= threshold,
      score
    };
  }

  // Handle year-based URLs
  let finalUrl = url;
  if (selectorConfig.yearBased && selectorConfig.currentYear) {
    const currentYear = new Date().getFullYear();
    if (selectorConfig.urlPattern) {
      finalUrl = selectorConfig.urlPattern.replace('{year}', currentYear.toString());
    } else if (url.includes('2025')) {
      finalUrl = url.replace('2025', currentYear.toString());
    } else if (url.includes('#2025')) {
      finalUrl = url.replace('#2025', `#${currentYear}`);
    }
  }

  const items = [];

  const crawler = new PlaywrightCrawler({
    maxRequestsPerCrawl: maxItems,
    
    async requestHandler({ page, request }) {
      try {
        Actor.log.info(`Scraping ${request.url}...`);

        // Navigate to page with retry logic
        let retries = 3;
        while (retries > 0) {
          try {
            await page.goto(request.url, { 
              waitUntil: 'networkidle',
              timeout: 30000 
            });
            break;
          } catch (error) {
            retries--;
            if (retries === 0) throw error;
            Actor.log.warning(`Retry ${3 - retries} for ${request.url}`);
            await page.waitForTimeout(2000);
          }
        }

        // Wait for content to load
        if (selectorConfig.waitForSelector) {
          try {
            await page.waitForSelector(selectorConfig.waitForSelector, { timeout: 10000 });
          } catch (e) {
            Actor.log.warning(`WaitForSelector not found: ${selectorConfig.waitForSelector}`);
          }
        }

        // Handle "Load More" buttons if needed
        if (selectorConfig.loadMoreButton) {
          try {
            const loadMoreButton = await page.$(selectorConfig.loadMoreButton);
            if (loadMoreButton) {
              await loadMoreButton.click();
              await page.waitForTimeout(2000);
            }
          } catch (e) {
            Actor.log.warning(`LoadMoreButton not found or clickable`);
          }
        }

        // Fill search form if needed
        if (selectorConfig.searchForm) {
          const { inputSelector, buttonSelector, searchTerm } = selectorConfig.searchForm;
          if (inputSelector && buttonSelector) {
            try {
              await page.fill(inputSelector, searchTerm || '');
              await page.click(buttonSelector);
              await page.waitForSelector(selectorConfig.itemSelector || 'body', { timeout: 10000 });
            } catch (e) {
              Actor.log.warning(`Search form interaction failed: ${e.message}`);
            }
          }
        }

        // Extract items based on selector config
        let extractedItems = await page.$$eval(
          selectorConfig.itemSelector || 'article, .news-item, .press-release, .enforcement-item, tr, li',
          (elements, config) => {
            return elements.map(el => {
              const titleEl = el.querySelector(config.titleSelector || 'h1, h2, h3, h4, .title, a, td:first-child');
              const linkEl = el.querySelector(config.linkSelector || 'a');
              const dateEl = el.querySelector(config.dateSelector || '.date, time, .published, .post-date, td:nth-child(2)');
              const summaryEl = el.querySelector(config.summarySelector || '.summary, .excerpt, p, .description');

              const title = titleEl?.textContent?.trim() || '';
              let link = linkEl?.href || linkEl?.getAttribute('href') || '';
              const dateText = dateEl?.textContent?.trim() || dateEl?.getAttribute('datetime') || dateEl?.getAttribute('date') || '';
              const summary = summaryEl?.textContent?.trim() || '';

              // If no link found, try to get from title element if it's an anchor
              if (!link && titleEl?.tagName === 'A') {
                link = titleEl.href || titleEl.getAttribute('href') || '';
              }

              // Resolve relative URLs
              const absoluteLink = link && link.startsWith('http') 
                ? link 
                : link ? new URL(link, window.location.href).href : '';

              return {
                title,
                link: absoluteLink,
                summary,
                dateText,
                rawHtml: el.innerHTML,
                fullText: el.textContent?.trim() || ''
              };
            });
          },
          selectorConfig
        );

        Actor.log.info(`Extracted ${extractedItems.length} raw items from page`);

        // Filter by keywords and calculate relevance
        const filteredItems = [];
        for (const item of extractedItems) {
          const { include, score } = shouldIncludeItem(item, selectorConfig);
          if (include) {
            filteredItems.push({
              ...item,
              relevanceScore: score
            });
          }
        }

        Actor.log.info(`${filteredItems.length} items passed keyword/relevance filtering`);

        // Handle clickIntoItems - click into each item to get full details
        if (selectorConfig.clickIntoItems) {
          const detailedItems = [];
          const itemsToProcess = filteredItems.slice(0, Math.min(maxItems, 20)); // Limit to avoid timeout
          
          for (const item of itemsToProcess) {
            if (!item.link) {
              detailedItems.push(item);
              continue;
            }
            
            try {
              // Use new page context to avoid navigation issues
              const detailPage = await page.context().newPage();
              await detailPage.goto(item.link, { 
                waitUntil: 'networkidle', 
                timeout: 15000 
              });
              
              // Extract additional details from detail page
              const detailData = await detailPage.evaluate(() => {
                const content = document.querySelector('article, .content, .main-content, .post-content, .entry-content, .body-content') 
                  || document.body;
                
                // Get all paragraphs
                const paragraphs = Array.from(content.querySelectorAll('p'))
                  .map(p => p.textContent?.trim())
                  .filter(Boolean)
                  .filter(p => p.length > 20); // Filter out very short paragraphs
                
                // Get summary from first few paragraphs
                const summary = paragraphs.slice(0, 3).join(' ').substring(0, 1000);
                
                // Get full text
                const fullText = content.textContent?.trim() || '';
                
                // Try to find a better date
                const dateEl = content.querySelector('time, .date, .published, .post-date, [datetime]');
                const dateText = dateEl?.textContent?.trim() || 
                                     dateEl?.getAttribute('datetime') || 
                                     dateEl?.getAttribute('date') || '';
                
                return {
                  summary: summary || item.summary,
                  fullText: fullText || item.fullText,
                  dateText: dateText || item.dateText
                };
              });

              detailedItems.push({
                ...item,
                summary: detailData.summary || item.summary,
                fullText: detailData.fullText || item.fullText,
                dateText: detailData.dateText || item.dateText
              });

              await detailPage.close();
              await page.waitForTimeout(1000); // Delay between requests
            } catch (error) {
              Actor.log.warning(`Failed to get details for ${item.link}: ${error.message}`);
              detailedItems.push(item); // Use original item if detail scraping fails
            }
          }
          
          extractedItems = detailedItems;
        } else {
          extractedItems = filteredItems;
        }

        // Process and clean items
        for (const item of extractedItems) {
          if (!item.title || !item.link) {
            Actor.log.warning(`Skipping item with missing title or link`);
            continue;
          }

          // Skip if title is too short (likely not a real item)
          if (item.title.length < 10) {
            Actor.log.warning(`Skipping item with very short title: ${item.title}`);
            continue;
          }

          // Parse date
          const postedDate = parseDate(item.dateText);

          // Extract clean summary
          const cleanSummary = extractSummary(item.summary, item.fullText);

          // Generate tags
          const tags = generateTags(item.title, cleanSummary, item.fullText);

          // Extract state code
          const extractedState = extractStateCode(`${item.title} ${cleanSummary}`, item.link);

          // Create content hash for deduplication
          const contentHash = crypto
            .createHash('sha256')
            .update(`${item.title}|${item.link}`)
            .digest('hex');

          items.push({
            title: item.title.trim(),
            link: item.link,
            summary: cleanSummary,
            postedDate: postedDate ? postedDate.toISOString() : null,
            contentHash,
            tags,
            relevanceScore: item.relevanceScore || calculateRelevanceScore(`${item.title} ${cleanSummary}`),
            extractedState,
            rawData: {
              dateText: item.dateText,
              rawHtml: item.rawHtml?.substring(0, 1000), // Limit size
              originalUrl: request.url
            }
          });
        }

        Actor.log.info(`Processed ${items.length} valid items from ${request.url}`);

        // Handle pagination if needed
        if (selectorConfig.paginationSelector && items.length < maxItems) {
          try {
            const nextButton = await page.$(selectorConfig.paginationSelector);
            if (nextButton) {
              await nextButton.click();
              await page.waitForTimeout(2000);
              // Recursively crawl next page
              await crawler.addRequests([{
                url: page.url()
              }]);
            }
          } catch (e) {
            Actor.log.warning(`Pagination failed: ${e.message}`);
          }
        }

      } catch (error) {
        Actor.log.error(`Error processing ${request.url}:`, error);
        // Don't throw - continue with other items
      }
    },

    failedRequestHandler({ request, error }) {
      Actor.log.error(`Failed to process ${request.url}:`, error);
    }
  });

  // Start crawling
  await crawler.run([finalUrl]);

  // Sort by relevance score (highest first)
  items.sort((a, b) => (b.relevanceScore || 0) - (a.relevanceScore || 0));

  // Return results
  await Actor.pushData({
    sourceName,
    sourceType,
    url: finalUrl,
    itemsFound: items.length,
    items: items,
    scrapedAt: new Date().toISOString(),
    summary: {
      totalItems: items.length,
      averageRelevanceScore: items.length > 0 
        ? Math.round(items.reduce((sum, item) => sum + (item.relevanceScore || 0), 0) / items.length)
        : 0,
      itemsWithTags: items.filter(item => item.tags && item.tags.length > 0).length,
      itemsWithDates: items.filter(item => item.postedDate).length
    }
  });

  Actor.log.info(`✅ Scraped ${items.length} items from ${sourceName} (avg relevance: ${items.length > 0 ? Math.round(items.reduce((sum, item) => sum + (item.relevanceScore || 0), 0) / items.length) : 0})`);
});

