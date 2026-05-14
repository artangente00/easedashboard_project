const fs = require('fs');
const path = require('path');

// Read the existing DBA data file
const dbaDataPath = path.join(__dirname, '../src/data/dba_trade_name.json');
const dbaData = JSON.parse(fs.readFileSync(dbaDataPath, 'utf8'));

// Mapping functions
function mapFilingSpeedToExpediteLevel(filingSpeed) {
  if (!filingSpeed) return 'STANDARD';
  const speed = filingSpeed.toLowerCase();
  const mapping = {
    'standard': 'STANDARD',
    'expedited': 'EXPEDITED',
    'ultra_expedited': 'SAME_DAY',
    'unknown': 'STANDARD'
  };
  return mapping[speed] || 'STANDARD';
}

function mapEntityType(oldType) {
  if (!oldType) return null;
  const mapping = {
    'any': null, // null means any entity type
    'corp': 'Corporation',
    'llc': 'LLC',
    'np': 'Nonprofit',
    'corp_llc': null, // Will create separate scenarios for both
    'corp_llc_np_series': null,
    'gp_lp_llp_lllp': null,
    'llc_corp': null,
    'any_non_np': null
  };
  return mapping[oldType] || null;
}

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

// Convert scenarios
function convertScenarios(oldScenarios, stateCode) {
  const newScenarios = [];
  
  oldScenarios.forEach((oldScenario) => {
    const expediteLevel = mapFilingSpeedToExpediteLevel(oldScenario.filing_speed);
    const entityType = mapEntityType(oldScenario.entity_type);
    
    // Default to ONLINE delivery method (can be customized later)
    const deliveryMethods = ['ONLINE'];
    
    // If entity_type is null (any), create scenarios for common types
    let entityTypes = [];
    if (entityType) {
      entityTypes = [entityType];
    } else {
      // Handle special cases
      if (oldScenario.entity_type === 'corp_llc' || oldScenario.entity_type === 'llc_corp') {
        entityTypes = ['LLC', 'Corporation'];
      } else if (oldScenario.entity_type === 'corp_llc_np_series') {
        entityTypes = ['LLC', 'Corporation', 'Nonprofit'];
      } else if (oldScenario.entity_type === 'gp_lp_llp_lllp') {
        entityTypes = ['LP', 'LLP']; // These are partnership types
      } else if (oldScenario.entity_type === 'any_non_np') {
        entityTypes = ['LLC', 'Corporation'];
      } else {
        // Default: create for LLC and Corporation (most common)
        entityTypes = ['LLC', 'Corporation'];
      }
    }
    
    // Create scenarios for each delivery method and entity type combination
    deliveryMethods.forEach(deliveryMethod => {
      entityTypes.forEach(et => {
        const scenarioKey = `${stateCode.toLowerCase()}-${(et || 'any').toLowerCase().replace(/\s+/g, '-')}-${expediteLevel.toLowerCase()}-${deliveryMethod.toLowerCase()}`;
        
        // Calculate total state fee (include publication fee if separate)
        let totalStateFee = oldScenario.state_fee || 0;
        if (oldScenario.publication_fee && !oldScenario.publication_included_in_fee) {
          totalStateFee += oldScenario.publication_fee;
        }
        if (oldScenario.business_license_fee && oldScenario.business_license_required) {
          totalStateFee += oldScenario.business_license_fee;
        }
        
        const additionalFees = [];
        
        // Add publication fee as additional fee if separate
        if (oldScenario.publication_fee && !oldScenario.publication_included_in_fee) {
          additionalFees.push({
            description: 'Publication fee',
            amount: oldScenario.publication_fee
          });
        }
        
        // Add business license fee as additional fee if separate
        if (oldScenario.business_license_fee && oldScenario.business_license_required) {
          additionalFees.push({
            description: 'Business license fee',
            amount: oldScenario.business_license_fee
          });
        }
        
        const newScenario = {
          key: scenarioKey,
          entity_type: et,
          domestic_or_foreign: null, // DBA doesn't typically distinguish
          expedite_level: expediteLevel,
          delivery_method: deliveryMethod,
          base_fee: oldScenario.state_fee || 0,
          additional_fees: additionalFees.length > 0 ? additionalFees : undefined,
          total_state_fee: totalStateFee,
          quote_required: oldScenario.quote_required || false,
          county_level: oldScenario.county_level || false,
          publication_required: oldScenario.publication_required || false,
          notes: oldScenario.description || ''
        };
        
        // Add special notes if available
        if (oldScenario.special_notes) {
          newScenario.notes = newScenario.notes 
            ? `${newScenario.notes}. ${oldScenario.special_notes}`
            : oldScenario.special_notes;
        }
        
        newScenarios.push(newScenario);
      });
    });
  });
  
  return newScenarios;
}

// Main conversion function
function convertDBAFees() {
  const outputDir = path.join(__dirname, '../public/data/filing-fees/dba-trade-name');
  
  // Create directory if it doesn't exist
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
    console.log(`📁 Created directory: ${outputDir}`);
  }
  
  let totalFiles = 0;
  let totalScenarios = 0;
  
  dbaData.jurisdictions.forEach(jurisdiction => {
    if (!jurisdiction.allows_dba || !jurisdiction.scenarios || jurisdiction.scenarios.length === 0) {
      console.log(`⏭️  Skipping ${jurisdiction.state} - DBA not allowed or no scenarios`);
      return;
    }
    
    const stateCode = getStateCode(jurisdiction.state);
    const newScenarios = convertScenarios(jurisdiction.scenarios, stateCode);
    
    if (newScenarios.length === 0) {
      console.log(`⚠️  No scenarios generated for ${jurisdiction.state}`);
      return;
    }
    
    const newFileData = {
      jurisdiction: stateCode,
      filing_type: 'DBA_TRADE_NAME',
      scenarios: newScenarios
    };
    
    const filePath = path.join(outputDir, `${stateCode}.json`);
    fs.writeFileSync(filePath, JSON.stringify(newFileData, null, 2));
    console.log(`✅ Created ${filePath} with ${newScenarios.length} scenario(s)`);
    totalFiles++;
    totalScenarios += newScenarios.length;
  });
  
  console.log(`\n✨ Conversion complete!`);
  console.log(`   Created ${totalFiles} files with ${totalScenarios} total scenarios`);
  console.log(`   Files located in: ${outputDir}`);
}

// Run conversion
try {
  convertDBAFees();
} catch (error) {
  console.error('❌ Error during conversion:', error);
  process.exit(1);
}



