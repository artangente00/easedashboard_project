const fs = require('fs');
const path = require('path');

// Read the Statement of Change data file
const socDataPath = path.join(__dirname, '../src/data/statement_of_change_ra_ro.json');
const socData = JSON.parse(fs.readFileSync(socDataPath, 'utf8'));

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

function mapEntityType(entityTypeStr) {
  if (!entityTypeStr) return null;
  
  const lower = entityTypeStr.toLowerCase();
  
  // Handle common entity types
  if (lower.includes('corporation') && !lower.includes('nonprofit') && !lower.includes('non-profit')) {
    return 'Corporation';
  }
  if (lower.includes('llc') || lower.includes('limited liability company')) {
    return 'LLC';
  }
  if (lower.includes('nonprofit') || lower.includes('non-profit') || lower.includes('non-stock')) {
    return 'Nonprofit';
  }
  if (lower.includes('lp') && !lower.includes('llp')) {
    return 'LP';
  }
  if (lower.includes('llp')) {
    return 'LLP';
  }
  if (lower.includes('business trust')) {
    return 'Business Trust';
  }
  
  // Default to Corporation for unknown types
  return 'Corporation';
}

function mapDeliveryMethod(method) {
  const lower = (method || '').toLowerCase();
  
  if (lower.includes('online_only') || lower.includes('online-only')) {
    return ['ONLINE'];
  }
  if (lower.includes('paper_or_online') || lower.includes('paper_or_online') || lower.includes('online_or_paper')) {
    return ['ONLINE', 'PAPER']; // Create scenarios for both
  }
  if (lower.includes('online')) {
    return ['ONLINE'];
  }
  if (lower.includes('paper') || lower.includes('mail')) {
    return ['PAPER'];
  }
  if (lower.includes('portal')) {
    return ['PORTAL'];
  }
  if (lower.includes('in_person') || lower.includes('in-person')) {
    return ['IN_PERSON'];
  }
  
  return ['ONLINE']; // Default
}

function mapProcessingSpeed(speed) {
  const lower = (speed || '').toLowerCase();
  
  if (lower.includes('same') && lower.includes('day')) return 'SAME_DAY';
  if (lower.includes('same_day') || lower.includes('same-day')) return 'SAME_DAY';
  if (lower.includes('24_hour') || lower.includes('24-hour') || lower.includes('24 hour')) return 'NEXT_DAY';
  if (lower.includes('next') && lower.includes('day')) return 'NEXT_DAY';
  if (lower.includes('2') && lower.includes('hour') && !lower.includes('24')) return 'TWO_HOUR';
  if (lower.includes('two') && lower.includes('hour')) return 'TWO_HOUR';
  if (lower.includes('1') && lower.includes('hour') && !lower.includes('24')) return 'TWO_HOUR'; // Map 1-hour to TWO_HOUR
  if (lower.includes('one') && lower.includes('hour')) return 'TWO_HOUR';
  if (lower.includes('expedited') || lower.includes('expedite')) return 'EXPEDITED';
  if (lower.includes('priority')) return 'EXPEDITED';
  if (lower.includes('immediate')) return 'SAME_DAY';
  
  return 'STANDARD';
}

function convertStatementOfChange() {
  const outputDir = path.join(__dirname, '../public/data/filing-fees/statement-of-change');
  
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
    console.log(`📁 Created directory: ${outputDir}`);
  }
  
  let totalFiles = 0;
  let totalScenarios = 0;
  
  // Process each jurisdiction
  socData.forEach(entry => {
    // Only process "Change of Registered Agent/Registered Office" entries
    if (!entry.filing_type || !entry.filing_type.includes('Change of Registered Agent')) {
      return;
    }
    
    const stateCode = getStateCode(entry.jurisdiction);
    const scenarios = [];
    
    // Process each form in the entry
    entry.forms.forEach(form => {
      // Get entity types from applies_to_entities
      const entityTypes = [];
      if (form.applies_to_entities && Array.isArray(form.applies_to_entities)) {
        form.applies_to_entities.forEach(entityStr => {
          const mappedType = mapEntityType(entityStr);
          if (mappedType && !entityTypes.includes(mappedType)) {
            entityTypes.push(mappedType);
          }
        });
      }
      
      // If no specific entity types, default to common ones
      if (entityTypes.length === 0) {
        entityTypes.push('Corporation', 'LLC');
      }
      
      // Group fees by base filing fee and expedite addons
      const baseFees = [];
      const expediteFees = [];
      
      form.fees.forEach(fee => {
        if (fee.fee_type === 'filing') {
          baseFees.push(fee);
        } else if (fee.fee_type === 'expedite_addon' || fee.fee_type === 'expedite') {
          expediteFees.push(fee);
        }
      });
      
      // Process each base fee
      baseFees.forEach(baseFee => {
        const deliveryMethods = mapDeliveryMethod(baseFee.delivery_method);
        const baseExpediteLevel = mapProcessingSpeed(baseFee.processing_speed);
        const baseAmount = baseFee.amount || 0;
        
        // Get entity type applicability
        let applicableEntityTypes = entityTypes;
        if (baseFee.entity_type_applicability) {
          if (Array.isArray(baseFee.entity_type_applicability)) {
            applicableEntityTypes = baseFee.entity_type_applicability.map(mapEntityType).filter(Boolean);
          } else {
            // Try to parse from description
            const desc = baseFee.entity_type_applicability.toLowerCase();
            if (desc.includes('corporation') && !desc.includes('nonprofit')) {
              applicableEntityTypes = ['Corporation'];
            } else if (desc.includes('llc')) {
              applicableEntityTypes = ['LLC'];
            } else if (desc.includes('nonprofit')) {
              applicableEntityTypes = ['Nonprofit'];
            }
          }
        }
        
        // Create scenarios for each delivery method and entity type
        deliveryMethods.forEach(deliveryMethod => {
          applicableEntityTypes.forEach(entityType => {
            // Create base scenario
            const scenarioKey = `${stateCode.toLowerCase()}-${entityType.toLowerCase().replace(/\s+/g, '-')}-${baseExpediteLevel.toLowerCase()}-${deliveryMethod.toLowerCase()}`;
            
            scenarios.push({
              key: scenarioKey,
              entity_type: entityType,
              domestic_or_foreign: null, // Statement of Change applies to both
              expedite_level: baseExpediteLevel,
              delivery_method: deliveryMethod,
              base_fee: baseAmount,
              additional_fees: undefined,
              total_state_fee: baseAmount,
              quote_required: false,
              county_level: false,
              publication_required: false,
              notes: baseFee.notes || form.notes || ''
            });
            
            // Add expedite scenarios if there are expedite addons
            expediteFees.forEach(expediteFee => {
              const expediteLevel = mapProcessingSpeed(expediteFee.processing_speed);
              const expediteAmount = expediteFee.amount || 0;
              const totalFee = baseAmount + expediteAmount;
              
              const expediteKey = `${stateCode.toLowerCase()}-${entityType.toLowerCase().replace(/\s+/g, '-')}-${expediteLevel.toLowerCase()}-${deliveryMethod.toLowerCase()}`;
              
              scenarios.push({
                key: expediteKey,
                entity_type: entityType,
                domestic_or_foreign: null,
                expedite_level: expediteLevel,
                delivery_method: deliveryMethod,
                base_fee: baseAmount,
                additional_fees: [{
                  description: 'Expedited processing',
                  amount: expediteAmount
                }],
                total_state_fee: totalFee,
                quote_required: false,
                county_level: false,
                publication_required: false,
                notes: `${baseFee.notes || ''} ${expediteFee.notes || ''}`.trim() || form.notes || ''
              });
            });
          });
        });
      });
    });
    
    if (scenarios.length === 0) {
      console.log(`⏭️  No Statement of Change scenarios for ${entry.jurisdiction}`);
      return;
    }
    
    // Remove duplicate scenarios (same key)
    const uniqueScenarios = [];
    const seenKeys = new Set();
    scenarios.forEach(scenario => {
      if (!seenKeys.has(scenario.key)) {
        seenKeys.add(scenario.key);
        uniqueScenarios.push(scenario);
      }
    });
    
    const fileData = {
      jurisdiction: stateCode,
      filing_type: 'STATEMENT_OF_CHANGE',
      scenarios: uniqueScenarios
    };
    
    const filePath = path.join(outputDir, `${stateCode}.json`);
    fs.writeFileSync(filePath, JSON.stringify(fileData, null, 2));
    console.log(`✅ Created ${filePath} with ${uniqueScenarios.length} scenario(s)`);
    totalFiles++;
    totalScenarios += uniqueScenarios.length;
  });
  
  console.log(`\n✨ Conversion complete!`);
  console.log(`   Created ${totalFiles} files with ${totalScenarios} total scenarios`);
  console.log(`   Files located in: ${outputDir}`);
}

// Run conversion
try {
  convertStatementOfChange();
} catch (error) {
  console.error('❌ Error during conversion:', error);
  process.exit(1);
}



