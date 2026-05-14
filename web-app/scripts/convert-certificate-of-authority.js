const fs = require('fs');
const path = require('path');

// Read the Certificate of Authority data file
const coaDataPath = path.join(__dirname, '../src/data/certificate_of_authority.json');
const coaData = JSON.parse(fs.readFileSync(coaDataPath, 'utf8'));

// Helper functions
function getStateCode(stateName) {
  const stateMap = {
    'Alabama': 'AL', 'Alaska': 'AK', 'Arizona': 'AZ', 'Arkansas': 'AR',
    'California': 'CA', 'Colorado': 'CO', 'Connecticut': 'CT', 'Delaware': 'DE',
    'District of Columbia': 'DC', 'Florida': 'FL', 'Georgia': 'GA', 'Hawaii': 'HI',
    'Idaho': 'ID', 'Illinois': 'IL', 'Indiana': 'IN', 'Iowa': 'IA',
    'Kansas': 'KS', 'Kentucky': 'KY', 'Louisiana': 'LA', 'Maine': 'ME',
    'Maryland': 'MD', 'Massachusetts': 'MA', 'Michigan': 'MI', 'Minnesota': 'MN',
    'Mississippi': 'MS', 'Missouri': 'MO', 'Montana': 'MT', 'Nebraska': 'NE',
    'Nevada': 'NV', 'New Hampshire': 'NH', 'New Jersey': 'NJ', 'New Mexico': 'NM',
    'New York': 'NY', 'North Carolina': 'NC', 'North Dakota': 'ND', 'Ohio': 'OH',
    'Oklahoma': 'OK', 'Oregon': 'OR', 'Pennsylvania': 'PA', 'Puerto Rico': 'PR',
    'Rhode Island': 'RI', 'South Carolina': 'SC', 'South Dakota': 'SD', 'Tennessee': 'TN',
    'Texas': 'TX', 'Utah': 'UT', 'Vermont': 'VT', 'Virginia': 'VA',
    'Washington': 'WA', 'West Virginia': 'WV', 'Wisconsin': 'WI', 'Wyoming': 'WY'
  };
  return stateMap[stateName] || stateName.toUpperCase().substring(0, 2);
}

function mapEntityCategory(category) {
  const lower = (category || '').toLowerCase();
  
  if (lower.includes('foreign_llc') || lower.includes('foreign llc')) return 'LLC';
  if (lower.includes('foreign_corporation') || lower.includes('foreign corp')) return 'Corporation';
  if (lower.includes('foreign_nonprofit') || lower.includes('nonprofit')) return 'Nonprofit';
  if (lower.includes('foreign_professional_corporation') || lower.includes('professional corp')) return 'Corporation'; // Map to Corporation
  if (lower.includes('foreign_professional_llc') || lower.includes('professional llc')) return 'LLC'; // Map to LLC
  if (lower.includes('foreign_lp') || lower.includes('limited partnership')) return 'LP';
  if (lower.includes('foreign_lllp')) return 'LLLP';
  if (lower.includes('foreign_llp')) return 'LLP';
  if (lower.includes('foreign_business_trust')) return 'Business Trust';
  if (lower.includes('foreign_benefit_corporation')) return 'Corporation'; // Map to Corporation
  
  // Default to Corporation for unknown types
  return 'Corporation';
}

function mapFilingMode(mode) {
  const lower = (mode || '').toLowerCase();
  
  if (lower.includes('online') || lower.includes('portal')) return 'ONLINE';
  if (lower.includes('paper') || lower.includes('mail')) return 'PAPER';
  if (lower.includes('in_person') || lower.includes('in-person')) return 'IN_PERSON';
  if (lower.includes('fax')) return 'PAPER';
  
  return 'ONLINE'; // Default
}

function mapProcessingSpeed(speed) {
  const lower = (speed || '').toLowerCase();
  
  if (lower.includes('same') && lower.includes('day')) return 'SAME_DAY';
  if (lower.includes('same_day') || lower.includes('same-day')) return 'SAME_DAY';
  if (lower.includes('next') && lower.includes('day')) return 'NEXT_DAY';
  if (lower.includes('next_day') || lower.includes('next-day')) return 'NEXT_DAY';
  if (lower.includes('2') && lower.includes('hour')) return 'TWO_HOUR';
  if (lower.includes('two') && lower.includes('hour')) return 'TWO_HOUR';
  if (lower.includes('expedited') || lower.includes('expedite')) return 'EXPEDITED';
  if (lower.includes('priority')) return 'EXPEDITED';
  if (lower.includes('immediate')) return 'SAME_DAY';
  
  return 'STANDARD';
}

function convertCertificateOfAuthority() {
  const outputDir = path.join(__dirname, '../public/data/filing-fees/certificate-of-authority');
  
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
    console.log(`📁 Created directory: ${outputDir}`);
  }
  
  let totalFiles = 0;
  let totalScenarios = 0;
  
  // Process each jurisdiction
  coaData.forEach(entry => {
    // Only process "Certificate of Authority" entries, not "Certificate of Good Standing"
    if (!entry.filing_type || !entry.filing_type.includes('Certificate of Authority')) {
      return;
    }
    
    const stateCode = getStateCode(entry.jurisdiction);
    const scenarios = [];
    
    // Process each form in the entry
    entry.forms.forEach(form => {
      // Process each fee scenario
      form.fee_scenarios.forEach(feeScenario => {
        const entityType = mapEntityCategory(feeScenario.entity_category);
        const deliveryMethod = mapFilingMode(feeScenario.filing_mode);
        const expediteLevel = mapProcessingSpeed(feeScenario.processing_speed);
        
        // Calculate total state fee
        let totalStateFee = feeScenario.base_fee || 0;
        const additionalFees = [];
        
        if (feeScenario.additional_fees && Array.isArray(feeScenario.additional_fees)) {
          feeScenario.additional_fees.forEach(fee => {
            totalStateFee += fee.amount || 0;
            additionalFees.push({
              description: fee.fee_type || fee.notes || 'Additional fee',
              amount: fee.amount || 0
            });
          });
        }
        
        const scenarioKey = `${stateCode.toLowerCase()}-${entityType.toLowerCase().replace(/\s+/g, '-')}-foreign-${expediteLevel.toLowerCase()}-${deliveryMethod.toLowerCase()}`;
        
        scenarios.push({
          key: scenarioKey,
          entity_type: entityType,
          domestic_or_foreign: 'FOREIGN', // Certificate of Authority is always for foreign entities
          expedite_level: expediteLevel,
          delivery_method: deliveryMethod,
          base_fee: feeScenario.base_fee || 0,
          additional_fees: additionalFees.length > 0 ? additionalFees : undefined,
          total_state_fee: totalStateFee,
          quote_required: false,
          county_level: false,
          publication_required: false,
          notes: feeScenario.notes || form.notes || ''
        });
      });
    });
    
    if (scenarios.length === 0) {
      console.log(`⏭️  No Certificate of Authority scenarios for ${entry.jurisdiction}`);
      return;
    }
    
    const fileData = {
      jurisdiction: stateCode,
      filing_type: 'CERTIFICATE_OF_AUTHORITY',
      scenarios: scenarios
    };
    
    const filePath = path.join(outputDir, `${stateCode}.json`);
    fs.writeFileSync(filePath, JSON.stringify(fileData, null, 2));
    console.log(`✅ Created ${filePath} with ${scenarios.length} scenario(s)`);
    totalFiles++;
    totalScenarios += scenarios.length;
  });
  
  console.log(`\n✨ Conversion complete!`);
  console.log(`   Created ${totalFiles} files with ${totalScenarios} total scenarios`);
  console.log(`   Files located in: ${outputDir}`);
}

// Run conversion
try {
  convertCertificateOfAuthority();
} catch (error) {
  console.error('❌ Error during conversion:', error);
  process.exit(1);
}



