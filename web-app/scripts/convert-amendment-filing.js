const fs = require('fs');
const path = require('path');

// Read the Amendment Filing data file
// Place your complete JSON data in: web-app/src/data/amendment_filings.json
const amendmentDataPath = path.join(__dirname, '../src/data/amendment_filings.json');
let amendmentData = [];

// Try to read from file, otherwise use inline data
if (fs.existsSync(amendmentDataPath)) {
  amendmentData = JSON.parse(fs.readFileSync(amendmentDataPath, 'utf8'));
  console.log(`📖 Loaded data from ${amendmentDataPath}`);
} else {
  console.log(`⚠️  Data file not found at ${amendmentDataPath}`);
  console.log(`   Please create the file with your Amendment Filing JSON data.`);
  console.log(`   For now, using minimal inline data for testing...`);
  
  // Minimal inline data for testing
  amendmentData = [
  {
    "jurisdiction": "Alabama",
    "filing_type": "Amendment-Based RA/RO Change",
    "scenarios": [
      {
        "scenario_name": "No Amendment Pathway for RA/RO Changes",
        "description": "Alabama does not allow changes to the registered agent or registered office to be effected via Articles/Certificates of Amendment. Under Secretary of State guidance, registered agent and registered office information must be changed using the dedicated \"Change of Registered Agent or Registered Office by Entity\" form (or related agent forms). Amendment forms may reference the change for internal consistency, but the RA/RO change in the public records is effected only through the Change of Registered Agent/Registered Office filings, not through amendments.",
        "online_only": false,
        "no_specific_form": true,
        "forms": []
      }
    ]
  },
  {
    "jurisdiction": "Alaska",
    "filing_type": "Amendment-Based RA/RO Change",
    "scenarios": [
      {
        "scenario_name": "No Amendment Pathway for RA/RO Changes",
        "description": "Alaska requires changes to the registered agent or registered agent address to be filed using the \"Change of Registered Agent (Statement of Change)\" forms for each entity type. The Division of Corporations explicitly instructs filers to update registered agent information via the Statement of Change (form 08-409 and related variants), not through Articles of Amendment. Articles of Amendment are used for other changes to the Articles/Certificates, while RA/RO changes are handled only by Statement of Change (and, in practice, sometimes via biennial reports). Because Articles of Amendment do not serve as a recognized method to effect an RA/RO change in the state's records, there is no amendment-based RA/RO pathway.",
        "online_only": false,
        "no_specific_form": true,
        "forms": []
      }
    ]
  },
  {
    "jurisdiction": "Arizona",
    "filing_type": "Amendment-Based RA/RO Change",
    "scenarios": [
      {
        "scenario_name": "Articles of Amendment – Domestic LLC (Statutory Agent and Registered Office Changes)",
        "description": "Domestic Arizona LLCs may change statutory agent (registered agent) and the statutory agent's address as part of filing Articles of Amendment (Form L015). The Articles of Amendment form contains specific sections for statutory agent changes and principal address changes. When a new statutory agent is appointed, a separate Statutory Agent Acceptance form (Form M002) must be submitted. The Arizona Corporation Commission (ACC) notes that a dedicated Statement of Change is generally preferred for RA/RO-only changes, but Articles of Amendment can be used when RA/RO changes are combined with other amendments to the Articles of Organization.",
        "online_only": false,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Articles of Amendment (Form L015)",
            "applies_to_entities": [
              "domestic_llc"
            ],
            "notes": "Used to amend Articles of Organization for domestic LLCs, including changes to statutory agent and principal address when combined with other amendments. A Statutory Agent Acceptance (Form M002) is required when appointing a new statutory agent. For RA/RO-only changes, the ACC generally directs filers to use the LLC Statement of Change of Principal Address or Statutory Agent form instead.",
            "fees": [
              {
                "fee_label": "Articles of Amendment – Domestic LLC – regular processing",
                "amount": 25.00,
                "currency": "USD",
                "filing_method": "other",
                "processing_speed": "standard",
                "processing_time_estimate": "Standard ACC processing time; see current ACC processing time guidance.",
                "domestic_or_foreign": "domestic",
                "profit_or_nonprofit": "both",
                "applies_to_entity_subtype": "domestic_llc",
                "additional_components": [],
                "fee_notes": "Fee based on ACC LLC fee schedule for Articles of Amendment (regular processing)."
              },
              {
                "fee_label": "Articles of Amendment – Domestic LLC – expedited processing",
                "amount": 60.00,
                "currency": "USD",
                "filing_method": "other",
                "processing_speed": "expedited",
                "processing_time_estimate": "Expedited ACC processing; see current ACC processing time guidance.",
                "domestic_or_foreign": "domestic",
                "profit_or_nonprofit": "both",
                "applies_to_entity_subtype": "domestic_llc",
                "additional_components": [],
                "fee_notes": "Total expedited fee based on ACC LLC fee schedule (Articles of Amendment – expedited). ACC also offers higher-tier accelerated services (e.g., same-day/next-day) for additional surcharges; those amounts are not enumerated here and should be confirmed against the current ACC fee schedule."
              }
            ]
          }
        ]
      },
      {
        "scenario_name": "Articles of Amendment to Foreign Registration Statement – Foreign LLC (Statutory Agent and Registered Office Changes)",
        "description": "Foreign LLCs registered in Arizona may change their statutory agent and the statutory agent's address as part of filing Articles of Amendment to Foreign Registration Statement (Form L017). The form includes sections for a new statutory agent and associated address information. As with domestic LLCs, the ACC prefers that RA/RO-only changes be made via the dedicated Statement of Change form, but Articles of Amendment to Foreign Registration Statement can be used when RA/RO changes are included with other amendments to the foreign registration.",
        "online_only": false,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Articles of Amendment to Foreign Registration Statement (Form L017)",
            "applies_to_entities": [
              "foreign_llc"
            ],
            "notes": "Used by foreign LLCs to amend their foreign registration in Arizona, including a change of statutory agent and/or statutory agent address when combined with other amendments. A Statutory Agent Acceptance (Form M002) is required when appointing a new statutory agent. For RA/RO-only changes, the ACC directs filers to use the LLC Statement of Change of Principal Address or Statutory Agent form instead.",
            "fees": [
              {
                "fee_label": "Articles of Amendment to Foreign Registration Statement – Foreign LLC – regular processing",
                "amount": 25.00,
                "currency": "USD",
                "filing_method": "other",
                "processing_speed": "standard",
                "processing_time_estimate": "Standard ACC processing time; see current ACC processing time guidance.",
                "domestic_or_foreign": "foreign",
                "profit_or_nonprofit": "both",
                "applies_to_entity_subtype": "foreign_llc",
                "additional_components": [],
                "fee_notes": "Fee based on ACC LLC fee schedule for Articles of Amendment to Foreign Registration Statement (regular processing)."
              },
              {
                "fee_label": "Articles of Amendment to Foreign Registration Statement – Foreign LLC – expedited processing",
                "amount": 60.00,
                "currency": "USD",
                "filing_method": "other",
                "processing_speed": "expedited",
                "processing_time_estimate": "Expedited ACC processing; see current ACC processing time guidance.",
                "domestic_or_foreign": "foreign",
                "profit_or_nonprofit": "both",
                "applies_to_entity_subtype": "foreign_llc",
                "additional_components": [],
                "fee_notes": "Total expedited fee based on ACC LLC fee schedule (Articles of Amendment to Foreign Registration Statement – expedited). ACC also offers higher-tier accelerated services (e.g., same-day/next-day) for additional surcharges; those amounts are not enumerated here and should be confirmed against the current ACC fee schedule."
              }
            ]
          }
        ]
      },
      {
        "scenario_name": "Articles of Amendment – Corporations (For-Profit and Nonprofit) – RA/RO Information Updated in Connection with Other Amendments",
        "description": "For Arizona domestic corporations (for-profit and nonprofit), Articles of Amendment may be used to restate or update information in the Articles of Incorporation, including address-related information that may overlap with the corporation's statutory agent or known place of business. ACC guidance explains that if a corporation is changing only its known place of business or statutory agent information, it should use the dedicated Statement of Change form instead of Articles of Amendment. However, when a corporation is making broader amendments (e.g., name changes, share structure changes) and also updating statutory agent or address information in its Articles for consistency, the Articles of Amendment filings for for-profit (C014) and nonprofit (C015) corporations may be used alongside, and must be coordinated with, the separate Statement of Change filing that actually updates the statutory agent record.",
        "online_only": false,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Articles of Amendment – For-Profit Corporation (Form C014)",
            "applies_to_entities": [
              "domestic_corporation_for_profit"
            ],
            "notes": "Used to amend Articles of Incorporation for domestic for-profit corporations, including amendments that may reference statutory agent or known place of business changes when combined with other amendments. ACC instructions state that if the only change is to the corporation's address or statutory agent information, filers should instead use the Corporation Statement of Change form. Any substantive change to the statutory agent for service of process must still be properly reflected via the dedicated Statement of Change filing.",
            "fees": [
              {
                "fee_label": "Articles of Amendment – For-Profit Corporation – regular processing",
                "amount": 25.00,
                "currency": "USD",
                "filing_method": "other",
                "processing_speed": "standard",
                "processing_time_estimate": "Standard ACC processing time; see current ACC processing time guidance.",
                "domestic_or_foreign": "domestic",
                "profit_or_nonprofit": "for_profit",
                "applies_to_entity_subtype": "domestic_for_profit_corporation",
                "additional_components": [],
                "fee_notes": "Filing fee from Form C014 and ACC corporations fee schedule for Articles of Amendment (regular processing)."
              },
              {
                "fee_label": "Articles of Amendment – For-Profit Corporation – expedited processing",
                "amount": 60.00,
                "currency": "USD",
                "filing_method": "other",
                "processing_speed": "expedited",
                "processing_time_estimate": "Expedited ACC processing; see current ACC processing time guidance.",
                "domestic_or_foreign": "domestic",
                "profit_or_nonprofit": "for_profit",
                "applies_to_entity_subtype": "domestic_for_profit_corporation",
                "additional_components": [],
                "fee_notes": "Total expedited fee based on ACC fee schedule for corporations (Articles of Amendment or other documents – expedited). ACC guidance indicates additional accelerated tiers (Next Day, Same Day, Two-Hour) with separate surcharges; those are not numerically enumerated here and should be confirmed directly against the current ACC corporations fee schedule."
              }
            ]
          },
          {
            "form_name": "Articles of Amendment – Nonprofit Corporation (Form C015)",
            "applies_to_entities": [
              "domestic_corporation_nonprofit"
            ],
            "notes": "Used to amend Articles of Incorporation for Arizona nonprofit corporations. Similar to for-profit corporations, if a filing only changes statutory agent or address information, ACC instructions indicate that the dedicated Statement of Change form is preferred. Articles of Amendment may still be used when nonprofit corporations are making broader amendments and updating RA/RO-related information in the Articles for consistency; any change to the statutory agent's appointment for service must still be properly reflected via the dedicated Statement of Change filing.",
            "fees": [
              {
                "fee_label": "Articles of Amendment – Nonprofit Corporation – regular processing",
                "amount": 25.00,
                "currency": "USD",
                "filing_method": "other",
                "processing_speed": "standard",
                "processing_time_estimate": "Standard ACC processing time; see current ACC processing time guidance.",
                "domestic_or_foreign": "domestic",
                "profit_or_nonprofit": "nonprofit",
                "applies_to_entity_subtype": "domestic_nonprofit_corporation",
                "additional_components": [],
                "fee_notes": "Filing fee from Form C015 instructions and ACC corporations fee schedule for Articles of Amendment (regular processing)."
              },
              {
                "fee_label": "Articles of Amendment – Nonprofit Corporation – expedited processing",
                "amount": 60.00,
                "currency": "USD",
                "filing_method": "other",
                "processing_speed": "expedited",
                "processing_time_estimate": "Expedited ACC processing; see current ACC processing time guidance.",
                "domestic_or_foreign": "domestic",
                "profit_or_nonprofit": "nonprofit",
                "applies_to_entity_subtype": "domestic_nonprofit_corporation",
                "additional_components": [],
                "fee_notes": "Total expedited fee based on ACC corporations fee schedule (Articles of Amendment or other documents – expedited). ACC also offers additional accelerated tiers (Next Day, Same Day, Two-Hour) at higher surcharges; those specific surcharges are not numerically enumerated here and should be confirmed directly against the current ACC corporations fee schedule."
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "jurisdiction": "Arkansas",
    "filing_type": "Amendment-Based RA/RO Change",
    "scenarios": [
      {
        "scenario_name": "No Amendment Pathway for RA/RO Changes",
        "description": "Arkansas uses dedicated Registered Agent/Registered Office change forms (e.g., Notice of Change of Registered Agent Information or corporation/LLC-specific RA/RO change forms) to update the registered agent and registered office. Secretary of State guidance and practitioner materials indicate that RA/RO changes are handled via these specialized forms, not via Articles/Certificates of Amendment. While Articles of Amendment may be used for other changes (e.g., name, share structure, etc.), they are not the operative filings for changing RA/RO in state records.",
        "online_only": false,
        "no_specific_form": true,
        "forms": []
      }
    ]
  }
  ];
}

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
  
  if (lower.includes('online')) {
    return 'ONLINE';
  }
  if (lower.includes('paper') || lower.includes('mail')) {
    return 'PAPER';
  }
  if (lower.includes('portal')) {
    return 'PORTAL';
  }
  if (lower.includes('in_person') || lower.includes('in-person') || lower.includes('walk-in')) {
    return 'IN_PERSON';
  }
  if (lower.includes('fax')) {
    return 'PAPER'; // Map fax to paper
  }
  
  return 'ONLINE'; // Default
}

function mapProcessingSpeed(speed) {
  const lower = (speed || '').toLowerCase();
  
  if (lower.includes('same') && lower.includes('day')) return 'SAME_DAY';
  if (lower.includes('same_day') || lower.includes('same-day')) return 'SAME_DAY';
  if (lower.includes('24_hour') || lower.includes('24-hour') || lower.includes('24 hour') || (lower.includes('next') && lower.includes('day'))) return 'NEXT_DAY';
  if (lower.includes('2') && lower.includes('hour') && !lower.includes('24')) return 'TWO_HOUR';
  if (lower.includes('two') && lower.includes('hour')) return 'TWO_HOUR';
  if (lower.includes('1') && lower.includes('hour') && !lower.includes('24')) return 'TWO_HOUR'; // Map 1-hour to TWO_HOUR
  if (lower.includes('one') && lower.includes('hour')) return 'TWO_HOUR';
  if (lower.includes('expedited') || lower.includes('expedite')) return 'EXPEDITED';
  if (lower.includes('priority')) return 'EXPEDITED';
  if (lower.includes('immediate')) return 'SAME_DAY';
  
  return 'STANDARD';
}

function mapDomesticOrForeign(domesticOrForeign) {
  if (!domesticOrForeign) return null;
  const lower = domesticOrForeign.toLowerCase();
  if (lower === 'domestic') return 'DOMESTIC';
  if (lower === 'foreign') return 'FOREIGN';
  if (lower === 'both') return null; // null means applies to both
  return null;
}

function getEntityTypesFromForm(form, fee) {
  const entityTypes = new Set();
  
  // First, try to get from applies_to_entity_subtype in fee
  if (fee.applies_to_entity_subtype) {
    const mapped = mapEntityType(fee.applies_to_entity_subtype);
    if (mapped) entityTypes.add(mapped);
  }
  
  // Then try applies_to_entities from form
  if (form.applies_to_entities && Array.isArray(form.applies_to_entities)) {
    form.applies_to_entities.forEach(entityStr => {
      const mapped = mapEntityType(entityStr);
      if (mapped) entityTypes.add(mapped);
    });
  }
  
  // If still no entity types, try to infer from fee_label or description
  if (entityTypes.size === 0) {
    const feeLabel = (fee.fee_label || '').toLowerCase();
    if (feeLabel.includes('corporation') && !feeLabel.includes('nonprofit')) {
      entityTypes.add('Corporation');
    }
    if (feeLabel.includes('llc') || feeLabel.includes('limited liability')) {
      entityTypes.add('LLC');
    }
    if (feeLabel.includes('nonprofit') || feeLabel.includes('non-profit')) {
      entityTypes.add('Nonprofit');
    }
  }
  
  // Default to both if still empty
  if (entityTypes.size === 0) {
    entityTypes.add('Corporation');
    entityTypes.add('LLC');
  }
  
  return Array.from(entityTypes);
}

function convertAmendmentFiling() {
  const outputDir = path.join(__dirname, '../public/data/filing-fees/amendment');
  
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
    console.log(`📁 Created directory: ${outputDir}`);
  }
  
  let totalFiles = 0;
  let totalScenarios = 0;
  
  // Process each jurisdiction
  amendmentData.forEach(entry => {
    // Only process "Amendment-Based RA/RO Change" entries
    if (!entry.filing_type || !entry.filing_type.includes('Amendment')) {
      return;
    }
    
    const stateCode = getStateCode(entry.jurisdiction);
    const scenarios = [];
    
    // Process each scenario
    if (entry.scenarios && Array.isArray(entry.scenarios)) {
      entry.scenarios.forEach(scenario => {
        // Skip scenarios with no_specific_form or no forms
        if (scenario.no_specific_form || !scenario.forms || scenario.forms.length === 0) {
          return;
        }
        
        // Process each form in the scenario
        scenario.forms.forEach(form => {
          if (!form.fees || !Array.isArray(form.fees) || form.fees.length === 0) {
            return;
          }
          
          // Process each fee
          form.fees.forEach(fee => {
            const entityTypes = getEntityTypesFromForm(form, fee);
            const deliveryMethod = mapDeliveryMethod(fee.filing_method);
            const expediteLevel = mapProcessingSpeed(fee.processing_speed);
            const domesticOrForeign = mapDomesticOrForeign(fee.domestic_or_foreign);
            
            // Calculate base fee and additional fees
            let baseFee = fee.amount || 0;
            const additionalFees = [];
            let totalStateFee = baseFee;
            
            // Process additional_components
            if (fee.additional_components && Array.isArray(fee.additional_components)) {
              fee.additional_components.forEach(component => {
                const componentAmount = component.amount || 0;
                totalStateFee += componentAmount;
                additionalFees.push({
                  description: component.component_type || component.notes || 'Additional fee',
                  amount: componentAmount
                });
              });
            }
            
            // Create scenarios for each entity type and domestic/foreign combination
            entityTypes.forEach(entityType => {
              // If domestic_or_foreign is null (both), create scenarios for both
              const domesticForeignOptions = domesticOrForeign === null 
                ? ['DOMESTIC', 'FOREIGN'] 
                : [domesticOrForeign];
              
              domesticForeignOptions.forEach(dof => {
                const scenarioKey = `${stateCode.toLowerCase()}-${entityType.toLowerCase().replace(/\s+/g, '-')}-${dof.toLowerCase()}-${expediteLevel.toLowerCase()}-${deliveryMethod.toLowerCase()}`;
                
                scenarios.push({
                  key: scenarioKey,
                  entity_type: entityType,
                  domestic_or_foreign: dof,
                  expedite_level: expediteLevel,
                  delivery_method: deliveryMethod,
                  base_fee: baseFee,
                  additional_fees: additionalFees.length > 0 ? additionalFees : undefined,
                  total_state_fee: totalStateFee,
                  quote_required: false,
                  county_level: false,
                  publication_required: false,
                  notes: fee.fee_notes || form.notes || scenario.description || ''
                });
              });
            });
          });
        });
      });
    }
    
    if (scenarios.length === 0) {
      console.log(`⏭️  No Amendment scenarios for ${entry.jurisdiction}`);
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
      filing_type: 'AMENDMENT',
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
  convertAmendmentFiling();
} catch (error) {
  console.error('❌ Error during conversion:', error);
  process.exit(1);
}

