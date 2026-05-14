const fs = require('fs');
const path = require('path');

// Read the existing State Registration Corp data file
const stateRegDataPath = path.join(__dirname, '../src/data/state_registration_corp.json');
const stateRegData = JSON.parse(fs.readFileSync(stateRegDataPath, 'utf8'));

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

function parseDetails(details) {
  if (!details) return { expedite: 'STANDARD', delivery: 'ONLINE' };
  
  const detailsLower = details.toLowerCase();
  
  // Parse expedite level
  let expedite = 'STANDARD';
  if (detailsLower.includes('expedited') || detailsLower.includes('expedite')) {
    expedite = 'EXPEDITED';
  } else if (detailsLower.includes('same day') || detailsLower.includes('same-day') || detailsLower.includes('same day')) {
    expedite = 'SAME_DAY';
  } else if (detailsLower.includes('1 day') || detailsLower.includes('1day') || detailsLower.includes('1 day')) {
    expedite = 'SAME_DAY';
  } else if (detailsLower.includes('2 day') || detailsLower.includes('2day') || detailsLower.includes('2 day')) {
    expedite = 'NEXT_DAY';
  } else if (detailsLower.includes('3 day') || detailsLower.includes('3day') || detailsLower.includes('3 day')) {
    expedite = 'EXPEDITED';
  } else if (detailsLower.includes('4 hour') || detailsLower.includes('4hours')) {
    expedite = 'TWO_HOUR'; // Closest match for 4-hour expedite
  } else if (detailsLower.includes('24 hour') || detailsLower.includes('24hours')) {
    expedite = 'SAME_DAY';
  } else if (detailsLower.includes('priority')) {
    expedite = 'EXPEDITED';
  }
  
  // Parse delivery method
  let delivery = 'ONLINE';
  if (detailsLower.includes('paper')) {
    delivery = 'PAPER';
  } else if (detailsLower.includes('online')) {
    delivery = 'ONLINE';
  } else if (detailsLower.includes('fax')) {
    delivery = 'PAPER'; // Fax is treated as paper for now
  } else if (detailsLower.includes('walk') || detailsLower.includes('walk-in') || detailsLower.includes('walk in')) {
    delivery = 'IN_PERSON';
  } else if (detailsLower.includes('mail')) {
    delivery = 'MAIL';
  } else if (detailsLower.includes('email')) {
    delivery = 'ONLINE'; // Email treated as online
  } else if (detailsLower.includes('in-person') || detailsLower.includes('in person')) {
    delivery = 'IN_PERSON';
  }
  
  return { expedite, delivery };
}

function convertFilingToScenarios(filings, stateCode, domesticOrForeign, entityType) {
  const scenarios = [];
  
  filings.forEach((filing) => {
    const { expedite, delivery } = parseDetails(filing.details);
    const scenarioKey = `${stateCode.toLowerCase()}-${entityType.toLowerCase()}-${domesticOrForeign.toLowerCase()}-${expedite.toLowerCase()}-${delivery.toLowerCase()}`;
    
    scenarios.push({
      key: scenarioKey,
      entity_type: entityType,
      domestic_or_foreign: domesticOrForeign,
      expedite_level: expedite,
      delivery_method: delivery,
      base_fee: filing.fee_usd || 0,
      total_state_fee: filing.fee_usd || 0,
      quote_required: false,
      county_level: false,
      publication_required: false,
      notes: filing.details || ''
    });
  });
  
  return scenarios;
}

function convertAnnualReport(annualReport, stateCode, domesticOrForeign, entityType) {
  if (!annualReport || !annualReport.required || annualReport.type === 'not_applicable') {
    return [];
  }
  
  if (annualReport.type === 'variable' || !annualReport.scenarios || annualReport.scenarios.length === 0) {
    // Variable or no scenarios - mark as quote required
    return [{
      key: `${stateCode.toLowerCase()}-${entityType.toLowerCase()}-${domesticOrForeign.toLowerCase()}-annual-report-standard-online`,
      entity_type: entityType,
      domestic_or_foreign: domesticOrForeign,
      expedite_level: 'STANDARD',
      delivery_method: 'ONLINE',
      base_fee: 0,
      total_state_fee: 0,
      quote_required: true,
      county_level: false,
      publication_required: false,
      notes: 'Annual report fee varies'
    }];
  }
  
  // Fixed fee annual report
  const fee = annualReport.scenarios[0]?.fee_usd || 0;
  return [{
    key: `${stateCode.toLowerCase()}-${entityType.toLowerCase()}-${domesticOrForeign.toLowerCase()}-annual-report-standard-online`,
    entity_type: entityType,
    domestic_or_foreign: domesticOrForeign,
    expedite_level: 'STANDARD',
    delivery_method: 'ONLINE',
    base_fee: fee,
    total_state_fee: fee,
    quote_required: false,
    county_level: false,
    publication_required: false,
    notes: 'Annual report filing'
  }];
}

// Main conversion function
function convertStateRegistrationCorp() {
  const stateRegOutputDir = path.join(__dirname, '../public/data/filing-fees/state-registration');
  const annualReportOutputDir = path.join(__dirname, '../public/data/filing-fees/periodic-report');
  
  // Create directories if they don't exist
  if (!fs.existsSync(stateRegOutputDir)) {
    fs.mkdirSync(stateRegOutputDir, { recursive: true });
    console.log(`📁 Created directory: ${stateRegOutputDir}`);
  }
  
  if (!fs.existsSync(annualReportOutputDir)) {
    fs.mkdirSync(annualReportOutputDir, { recursive: true });
    console.log(`📁 Created directory: ${annualReportOutputDir}`);
  }
  
  let totalStateRegFiles = 0;
  let totalStateRegScenarios = 0;
  let totalAnnualReportFiles = 0;
  let totalAnnualReportScenarios = 0;
  
  // Check if we need to merge with existing LLC data or create separate files
  // For now, we'll merge Corporation scenarios into existing state-registration files
  // and add Corporation annual reports to existing periodic-report files
  
  stateRegData.state_corp_registration_fees.forEach((stateData) => {
    const stateCode = getStateCode(stateData.state);
    const stateRegScenarios = [];
    const annualReportScenarios = [];
    
    // Convert domestic Corp filings
    if (stateData.domestic_corp_filings && stateData.domestic_corp_filings.length > 0) {
      stateRegScenarios.push(...convertFilingToScenarios(
        stateData.domestic_corp_filings,
        stateCode,
        'DOMESTIC',
        'Corporation'
      ));
    }
    
    // Convert foreign Corp filings
    if (stateData.foreign_corp_filings && stateData.foreign_corp_filings.length > 0) {
      stateRegScenarios.push(...convertFilingToScenarios(
        stateData.foreign_corp_filings,
        stateCode,
        'FOREIGN',
        'Corporation'
      ));
    }
    
    // Convert annual reports (separate filing type: PERIODIC_REPORT)
    if (stateData.domestic_annual_report) {
      annualReportScenarios.push(...convertAnnualReport(
        stateData.domestic_annual_report,
        stateCode,
        'DOMESTIC',
        'Corporation'
      ));
    }
    
    if (stateData.foreign_annual_report) {
      annualReportScenarios.push(...convertAnnualReport(
        stateData.foreign_annual_report,
        stateCode,
        'FOREIGN',
        'Corporation'
      ));
    }
    
    // Merge with existing State Registration file (if it exists from LLC conversion)
    const stateRegFilePath = path.join(stateRegOutputDir, `${stateCode}.json`);
    let existingStateRegData = null;
    
    if (fs.existsSync(stateRegFilePath)) {
      try {
        existingStateRegData = JSON.parse(fs.readFileSync(stateRegFilePath, 'utf8'));
      } catch (e) {
        console.warn(`⚠️  Could not read existing file ${stateRegFilePath}, will create new one`);
      }
    }
    
    // Write State Registration file (merge with existing if present)
    if (stateRegScenarios.length > 0) {
      const stateRegFileData = {
        jurisdiction: stateCode,
        filing_type: 'STATE_REGISTRATION',
        scenarios: existingStateRegData 
          ? [...existingStateRegData.scenarios, ...stateRegScenarios] // Merge with existing LLC scenarios
          : stateRegScenarios
      };
      
      fs.writeFileSync(stateRegFilePath, JSON.stringify(stateRegFileData, null, 2));
      console.log(`✅ Updated State Registration: ${stateRegFilePath} with ${stateRegScenarios.length} Corporation scenario(s) (total: ${stateRegFileData.scenarios.length})`);
      totalStateRegFiles++;
      totalStateRegScenarios += stateRegScenarios.length;
    }
    
    // Merge with existing Annual Report file (if it exists from LLC conversion)
    const annualReportFilePath = path.join(annualReportOutputDir, `${stateCode}.json`);
    let existingAnnualReportData = null;
    
    if (fs.existsSync(annualReportFilePath)) {
      try {
        existingAnnualReportData = JSON.parse(fs.readFileSync(annualReportFilePath, 'utf8'));
      } catch (e) {
        console.warn(`⚠️  Could not read existing file ${annualReportFilePath}, will create new one`);
      }
    }
    
    // Write Annual Report file (merge with existing if present)
    if (annualReportScenarios.length > 0) {
      const annualReportFileData = {
        jurisdiction: stateCode,
        filing_type: 'PERIODIC_REPORT',
        scenarios: existingAnnualReportData
          ? [...existingAnnualReportData.scenarios, ...annualReportScenarios] // Merge with existing LLC annual reports
          : annualReportScenarios
      };
      
      fs.writeFileSync(annualReportFilePath, JSON.stringify(annualReportFileData, null, 2));
      console.log(`✅ Updated Annual Report: ${annualReportFilePath} with ${annualReportScenarios.length} Corporation scenario(s) (total: ${annualReportFileData.scenarios.length})`);
      totalAnnualReportFiles++;
      totalAnnualReportScenarios += annualReportScenarios.length;
    }
  });
  
  console.log(`\n✨ Conversion complete!`);
  console.log(`   State Registration: Added ${totalStateRegScenarios} Corporation scenarios to existing files`);
  console.log(`   Annual Reports: Added ${totalAnnualReportScenarios} Corporation scenarios to existing files`);
  console.log(`   Files located in:`);
  console.log(`     - ${stateRegOutputDir}`);
  console.log(`     - ${annualReportOutputDir}`);
}

// Run conversion
try {
  convertStateRegistrationCorp();
} catch (error) {
  console.error('❌ Error during conversion:', error);
  process.exit(1);
}



