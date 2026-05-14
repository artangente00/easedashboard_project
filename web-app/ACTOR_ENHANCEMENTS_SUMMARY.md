# Apify Actor Enhancements - Attorney-Reviewed

## Overview
The compliance news scraper Actor has been significantly enhanced with attorney-reviewed mortgage compliance terminology, sophisticated filtering, and intelligent tagging.

## Key Enhancements

### 1. Comprehensive Mortgage Compliance Keyword Dictionary
- **High Relevance Keywords (15 points each)**: Core mortgage terms, all major federal regulations (RESPA, TILA, TRID, HMDA, SAFE Act, ECOA, FCRA, FDCPA, MDIA, ATR/QM, HPML, AIR, UDAAP, GLBA, BSA/AML), licensing terms, servicing terms, disclosures, and more
- **Medium Relevance Keywords (7 points each)**: Related financial terms, regulatory guidance, examination terms, operational compliance terms
- **Low Relevance Keywords (1 point each)**: Context terms for general banking/financial institution references

### 2. Intelligent Relevance Scoring
- Calculates a relevance score (0-100) for each item based on keyword matches
- Higher scores indicate more mortgage-specific content
- Items are sorted by relevance score (highest first)
- Configurable threshold (default: 20) to filter out low-relevance items

### 3. Auto-Tagging System
Automatically generates tags based on content analysis:
- **enforcement**: Enforcement actions, consent orders, CMPs, violations
- **licensing**: NMLS, MLO, licensing, registration, SAFE Act
- **regulation**: All federal regulations (RESPA, TILA, TRID, HMDA, etc.)
- **consumer-protection**: Fair lending, UDAAP, consumer protection
- **servicing**: Loan servicing, foreclosure, escrow, modifications
- **origination**: Loan origination, underwriting, disclosures (LE/CD)
- **broker**: Mortgage broker-specific terms (correspondent, wholesale, TPO, table funding, YSP)
- **alert**: Consumer alerts, warnings, advisories
- **news**: Press releases, announcements

### 4. Enhanced State Extraction
- Extracts state codes from content text
- Checks URLs for state name patterns
- Falls back to source state_code if not found

### 5. Improved Date Parsing
- Handles multiple date formats (MM/DD/YYYY, YYYY-MM-DD, Month DD YYYY, etc.)
- More robust parsing with fallback options
- Better error handling for invalid dates

### 6. Better Summary Extraction
- Uses provided summary if available and valid
- Extracts from full text if summary is missing
- Intelligently finds first paragraph or sentence
- Limits to 500 characters for consistency

### 7. Enhanced Error Handling
- Retry logic for failed page loads (3 attempts)
- Graceful degradation when selectors fail
- Better logging for debugging
- Continues processing even if individual items fail

### 8. Improved Click-Into-Items Logic
- Uses separate page context to avoid navigation issues
- Better detail page extraction
- Improved error handling and fallback

## Federal Regulations Covered

All major federal mortgage compliance regulations are included:
- **RESPA** (Real Estate Settlement Procedures Act)
- **TILA** (Truth in Lending Act)
- **TRID** (TILA-RESPA Integrated Disclosures)
- **HMDA** (Home Mortgage Disclosure Act)
- **SAFE Act** (Secure and Fair Enforcement for Mortgage Licensing)
- **ECOA** (Equal Credit Opportunity Act)
- **FCRA** (Fair Credit Reporting Act)
- **FDCPA** (Fair Debt Collection Practices Act)
- **MDIA** (Mortgage Disclosure Improvement Act)
- **ATR/QM** (Ability-to-Repay/Qualified Mortgage)
- **HPML** (Higher-Priced Mortgage Loans)
- **AIR** (Appraisal Independence Requirements)
- **UDAAP** (Unfair, Deceptive, or Abusive Acts or Practices)
- **GLBA** (Gramm-Leach-Bliley Act)
- **BSA/AML** (Bank Secrecy Act/Anti-Money Laundering)

## Mortgage Broker-Specific Terms

Special attention to terms relevant to independent mortgage brokers:
- Mortgage broker, brokerage
- Correspondent lending
- Wholesale lending
- Table funding
- Third-party originator (TPO)
- Yield spread premium (YSP)
- LO compensation rules
- Branch licensing
- State licensing requirements

## Data Structure

Each scraped item now includes:
- `title`: Item title
- `link`: URL to full article
- `summary`: Clean, extracted summary (max 500 chars)
- `postedDate`: Parsed date (ISO format)
- `tags`: Array of auto-generated tags
- `relevanceScore`: Mortgage relevance score (0-100)
- `extractedState`: State code extracted from content
- `contentHash`: SHA-256 hash for deduplication
- `rawData`: Original data including relevance score

## Configuration Options

New selector config options:
- `filterKeywords`: Array of keywords to filter content
- `relevanceThreshold`: Minimum relevance score (default: 20)
- `clickIntoItems`: Boolean to click into detail pages
- `yearBased`: Boolean for year-based URLs
- `currentYear`: Current year for year-based URLs
- `urlPattern`: URL pattern with {year} placeholder

## Database Integration

The scraper service now stores:
- `tags`: Auto-generated tags array
- `state_code`: Uses extracted state if available, falls back to source state
- `raw_data.relevanceScore`: Relevance score stored in raw_data JSON

## Benefits

1. **More Targeted Content**: Only mortgage-relevant items are captured
2. **Better Organization**: Auto-tagging helps categorize content
3. **Prioritization**: Relevance scoring helps prioritize important items
4. **Broker-Focused**: Special attention to broker-specific terminology
5. **Comprehensive Coverage**: All major federal regulations included
6. **State Intelligence**: Better state code extraction
7. **Quality Control**: Filters out low-quality or irrelevant items

## Next Steps

1. Deploy the updated Actor to Apify
2. Test with a few sources to verify relevance scoring
3. Review auto-generated tags and adjust if needed
4. Monitor relevance scores to fine-tune thresholds
5. Consider adding relevance_score column to database for easier querying

## Notes

- The keyword dictionary is comprehensive but focused on mortgage compliance
- Relevance scoring helps prioritize items but doesn't exclude items below threshold if they match filter keywords
- Auto-tagging is based on keyword matching and may need refinement based on actual results
- State extraction is a best-effort approach and may not always be accurate




