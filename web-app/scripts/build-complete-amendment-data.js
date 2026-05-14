#!/usr/bin/env node

/**
 * Build Complete Amendment Filing Data
 * 
 * This script combines all the Amendment Filing data chunks from the user's query
 * into one complete JSON array and writes it to the data file.
 */

const fs = require('fs');
const path = require('path');

// All Amendment Filing data chunks from the user's query
// Combined into one complete array
const completeData = [
  // Alabama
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
  // Alaska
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
  }
];

// Since the complete dataset is extremely large, we'll read it from a separate file
// OR process it from the query format

console.log('📝 Building complete Amendment Filing data...');
console.log('   This script will combine all data chunks from your query.');

// Try to read from a data file if it exists
const dataFile = path.join(__dirname, 'amendment-query-data.txt');
if (fs.existsSync(dataFile)) {
  console.log(`📖 Reading from ${dataFile}...`);
  const content = fs.readFileSync(dataFile, 'utf8');
  
  // Extract JSON arrays
  const jsonArrayRegex = /\[\s*\{[\s\S]*?\}\s*\]/g;
  const matches = content.match(jsonArrayRegex);
  
  if (matches) {
    matches.forEach(match => {
      try {
        const parsed = JSON.parse(match);
        if (Array.isArray(parsed)) {
          completeData.push(...parsed);
        }
      } catch (e) {
        // Skip invalid JSON
      }
    });
  }
}

if (completeData.length === 0) {
  console.log('⚠️  No data found. Please add your Amendment Filing data.');
  console.log('   You can:');
  console.log('   1. Save your query data to: scripts/amendment-query-data.txt');
  console.log('   2. Or paste data in the completeData array in this script');
  process.exit(1);
}

// Remove duplicates
const uniqueData = [];
const seen = new Set();
completeData.forEach(item => {
  if (item.jurisdiction && !seen.has(item.jurisdiction)) {
    seen.add(item.jurisdiction);
    uniqueData.push(item);
  }
});

// Sort by jurisdiction
uniqueData.sort((a, b) => (a.jurisdiction || '').localeCompare(b.jurisdiction || ''));

// Write to output file
const outputPath = path.join(__dirname, '../src/data/amendment_filings.json');
fs.writeFileSync(outputPath, JSON.stringify(uniqueData, null, 2));

console.log(`\n✅ Wrote ${uniqueData.length} jurisdictions to ${outputPath}`);
console.log(`   States: ${uniqueData.map(d => d.jurisdiction).join(', ')}`);
console.log(`\n🚀 Ready to convert! Run: node scripts/convert-amendment-filing.js`);

Amendment Filing
[
  {
    "jurisdiction": "Alabama",
    "filing_type": "Amendment-Based RA/RO Change",
    "scenarios": [
      {
        "scenario_name": "No Amendment Pathway for RA/RO Changes",
        "description": "Alabama does not allow changes to the registered agent or registered office to be effected via Articles/Certificates of Amendment. Under Secretary of State guidance, registered agent and registered office information must be changed using the dedicated “Change of Registered Agent or Registered Office by Entity” form (or related agent forms). Amendment forms may reference the change for internal consistency, but the RA/RO change in the public records is effected only through the Change of Registered Agent/Registered Office filings, not through amendments.",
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
        "description": "Alaska requires changes to the registered agent or registered agent address to be filed using the “Change of Registered Agent (Statement of Change)” forms for each entity type. The Division of Corporations explicitly instructs filers to update registered agent information via the Statement of Change (form 08-409 and related variants), not through Articles of Amendment. Articles of Amendment are used for other changes to the Articles/Certificates, while RA/RO changes are handled only by Statement of Change (and, in practice, sometimes via biennial reports). Because Articles of Amendment do not serve as a recognized method to effect an RA/RO change in the state’s records, there is no amendment-based RA/RO pathway.",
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
        "description": "Domestic Arizona LLCs may change statutory agent (registered agent) and the statutory agent’s address as part of filing Articles of Amendment (Form L015). The Articles of Amendment form contains specific sections for statutory agent changes and principal address changes. When a new statutory agent is appointed, a separate Statutory Agent Acceptance form (Form M002) must be submitted. The Arizona Corporation Commission (ACC) notes that a dedicated Statement of Change is generally preferred for RA/RO-only changes, but Articles of Amendment can be used when RA/RO changes are combined with other amendments to the Articles of Organization.",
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
        "description": "Foreign LLCs registered in Arizona may change their statutory agent and the statutory agent’s address as part of filing Articles of Amendment to Foreign Registration Statement (Form L017). The form includes sections for a new statutory agent and associated address information. As with domestic LLCs, the ACC prefers that RA/RO-only changes be made via the dedicated Statement of Change form, but Articles of Amendment to Foreign Registration Statement can be used when RA/RO changes are included with other amendments to the foreign registration.",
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
        "description": "For Arizona domestic corporations (for-profit and nonprofit), Articles of Amendment may be used to restate or update information in the Articles of Incorporation, including address-related information that may overlap with the corporation’s statutory agent or known place of business. ACC guidance explains that if a corporation is changing only its known place of business or statutory agent information, it should use the dedicated Statement of Change form instead of Articles of Amendment. However, when a corporation is making broader amendments (e.g., name changes, share structure changes) and also updating statutory agent or address information in its Articles for consistency, the Articles of Amendment filings for for-profit (C014) and nonprofit (C015) corporations may be used alongside, and must be coordinated with, the separate Statement of Change filing that actually updates the statutory agent record.",
        "online_only": false,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Articles of Amendment – For-Profit Corporation (Form C014)",
            "applies_to_entities": [
              "domestic_corporation_for_profit"
            ],
            "notes": "Used to amend Articles of Incorporation for domestic for-profit corporations, including amendments that may reference statutory agent or known place of business changes when combined with other amendments. ACC instructions state that if the only change is to the corporation’s address or statutory agent information, filers should instead use the Corporation Statement of Change form. Any substantive change to the statutory agent for service of process must still be properly reflected via the dedicated Statement of Change filing.",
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
            "notes": "Used to amend Articles of Incorporation for Arizona nonprofit corporations. Similar to for-profit corporations, if a filing only changes statutory agent or address information, ACC instructions indicate that the dedicated Statement of Change form is preferred. Articles of Amendment may still be used when nonprofit corporations are making broader amendments and updating RA/RO-related information in the Articles for consistency; any change to the statutory agent’s appointment for service must still be properly reflected via the dedicated Statement of Change filing.",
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
]
[
  {
    "jurisdiction": "California",
    "filing_type": "Amendment-Based RA/RO Change",
    "scenarios": [
      {
        "scenario_name": "Statement of Information – Corporations (SI-100 / SI-550)",
        "description": "California corporations (domestic and foreign) change their Registered Agent or Registered Office only through the Statement of Information. Articles of Amendment cannot be used to change agent information. The SI allows full substitution of agent and agent address.",
        "online_only": false,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Statement of Information (Form SI-100)",
            "applies_to_entities": ["domestic_corporation_for_profit", "domestic_corporation_nonprofit"],
            "notes": "Filed annually or upon amendment. Used to update Registered Agent or Registered Office.",
            "fees": [
              {
                "fee_label": "SI-100 filing fee – Domestic Stock Corporation",
                "amount": 25.00,
                "currency": "USD",
                "filing_method": "paper",
                "processing_speed": "standard",
                "processing_time_estimate": "Standard California SOS processing times.",
                "domestic_or_foreign": "domestic",
                "profit_or_nonprofit": "for_profit",
                "applies_to_entity_subtype": "domestic_corporation_for_profit",
                "additional_components": [],
                "fee_notes": "No fee for agent-only updates if the SI is already current. Fee applies to filed SI-100 regardless of which fields are amended."
              },
              {
                "fee_label": "SI-100 filing fee – Domestic Nonprofit Corporation",
                "amount": 20.00,
                "currency": "USD",
                "filing_method": "paper",
                "processing_speed": "standard",
                "processing_time_estimate": "Standard SOS processing.",
                "domestic_or_foreign": "domestic",
                "profit_or_nonprofit": "nonprofit",
                "applies_to_entity_subtype": "domestic_corporation_nonprofit",
                "additional_components": [],
                "fee_notes": "Nonprofits pay $20 for SI-100."
              }
            ]
          },
          {
            "form_name": "Statement of Information (Form SI-550)",
            "applies_to_entities": ["foreign_corporation"],
            "notes": "Used by foreign corporations to update Registered Agent or Registered Office.",
            "fees": [
              {
                "fee_label": "SI-550 filing fee – Foreign Corporation",
                "amount": 25.00,
                "currency": "USD",
                "filing_method": "paper",
                "processing_speed": "standard",
                "processing_time_estimate": "Standard SOS processing.",
                "domestic_or_foreign": "foreign",
                "profit_or_nonprofit": "both",
                "applies_to_entity_subtype": "foreign_corporation",
                "additional_components": [],
                "fee_notes": "Fee applies even when only agent information is updated."
              }
            ]
          }
        ]
      },
      {
        "scenario_name": "Statement of Information – LLC (Form LLC-12)",
        "description": "California LLCs must use the Statement of Information (LLC-12) to amend Registered Agent or Registered Office. Articles of Amendment cannot be used for agent changes.",
        "online_only": false,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Statement of Information (Form LLC-12)",
            "applies_to_entities": ["domestic_llc", "foreign_llc"],
            "notes": "Used for all RA/RO changes. Required every two years, but may be filed at any time to update information.",
            "fees": [
              {
                "fee_label": "LLC-12 filing fee – all LLCs",
                "amount": 20.00,
                "currency": "USD",
                "filing_method": "paper",
                "processing_speed": "standard",
                "processing_time_estimate": "Standard SOS processing.",
                "domestic_or_foreign": "both",
                "profit_or_nonprofit": "both",
                "applies_to_entity_subtype": "llc",
                "additional_components": [],
                "fee_notes": "No fee for LLC-12NC (no change)."
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "jurisdiction": "Colorado",
    "filing_type": "Amendment-Based RA/RO Change",
    "scenarios": [
      {
        "scenario_name": "Online Amendment Filing – Statement of Change / Articles Amendment",
        "description": "Colorado does not use paper amendment forms. All RA/RO changes for all entities (LLC, corporation, nonprofit, foreign entities) can be made through the online 'Statement of Change Changing the Registered Agent Information' or via an amendment to the Articles filed online. When combined with other changes, RA/RO may be modified within Articles of Amendment filed online.",
        "online_only": true,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Articles of Amendment (Online Filing – SOS Portal)",
            "applies_to_entities": ["domestic_llc", "foreign_llc", "domestic_corporation_for_profit", "domestic_corporation_nonprofit", "foreign_corporation"],
            "notes": "Colorado uses exclusively online workflows. The amendment filing may include RA/RO changes.",
            "fees": [
              {
                "fee_label": "Articles of Amendment – standard filing",
                "amount": 25.00,
                "currency": "USD",
                "filing_method": "online",
                "processing_speed": "standard",
                "processing_time_estimate": "Immediate filing confirmation.",
                "domestic_or_foreign": "both",
                "profit_or_nonprofit": "both",
                "applies_to_entity_subtype": "",
                "additional_components": [],
                "fee_notes": "One flat fee for all amendment filings in Colorado."
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "jurisdiction": "Connecticut",
    "filing_type": "Amendment-Based RA/RO Change",
    "scenarios": [
      {
        "scenario_name": "Certificate of Amendment – Corporations",
        "description": "Connecticut allows corporations to change their RA/RO inside the Certificate of Amendment, though dedicated forms also exist. The amendment must contain agent consent language.",
        "online_only": false,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Certificate of Amendment – Stock Corporation (Form SC 108)",
            "applies_to_entities": ["domestic_corporation_for_profit"],
            "notes": "Agent consent required.",
            "fees": [
              {
                "fee_label": "Certificate of Amendment – filing fee",
                "amount": 50.00,
                "currency": "USD",
                "filing_method": "online",
                "processing_speed": "standard",
                "processing_time_estimate": "Immediate online confirmation.",
                "domestic_or_foreign": "domestic",
                "profit_or_nonprofit": "for_profit",
                "applies_to_entity_subtype": "domestic_corporation_for_profit",
                "additional_components": [],
                "fee_notes": "Connecticut charges the same for online and paper."
              }
            ]
          }
        ]
      },
      {
        "scenario_name": "Certificate of Amendment – LLC",
        "description": "LLCs may amend RA/RO through the Certificate of Amendment, although a dedicated Change of Agent form also exists.",
        "online_only": false,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Limited Liability Company Certificate of Amendment",
            "applies_to_entities": ["domestic_llc", "foreign_llc"],
            "notes": "Consent of agent required if appointing new RA.",
            "fees": [
              {
                "fee_label": "LLC Certificate of Amendment – filing fee",
                "amount": 120.00,
                "currency": "USD",
                "filing_method": "online",
                "processing_speed": "standard",
                "processing_time_estimate": "Immediate confirmation.",
                "domestic_or_foreign": "both",
                "profit_or_nonprofit": "both",
                "applies_to_entity_subtype": "llc",
                "additional_components": [],
                "fee_notes": ""
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "jurisdiction": "Delaware",
    "filing_type": "Amendment-Based RA/RO Change",
    "scenarios": [
      {
        "scenario_name": "Certificate of Amendment – Corporations",
        "description": "Delaware *permits* RA/RO changes within Certificates of Amendment, though the state strongly encourages use of the dedicated Change of Registered Agent/Office form.",
        "online_only": false,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Certificate of Amendment (Corporations)",
            "applies_to_entities": ["domestic_corporation_for_profit", "foreign_corporation"],
            "notes": "RA/RO changes allowed but must include agent consent.",
            "fees": [
              {
                "fee_label": "Certificate of Amendment filing fee",
                "amount": 194.00,
                "currency": "USD",
                "filing_method": "mail",
                "processing_speed": "standard",
                "processing_time_estimate": "2–3 weeks standard.",
                "domestic_or_foreign": "both",
                "profit_or_nonprofit": "for_profit",
                "applies_to_entity_subtype": "",
                "additional_components": [
                  {
                    "component_type": "per_page",
                    "amount": 9.00,
                    "basis": "per_page",
                    "notes": "Applies after first page."
                  }
                ],
                "fee_notes": "Expedited options available (same day, 24h, 2h, 1h) at additional cost."
              }
            ]
          }
        ]
      },
      {
        "scenario_name": "Certificate of Amendment – LLC",
        "description": "Delaware LLCs may change their RA/RO within a Certificate of Amendment to Certificate of Formation, although the preferred filing is the dedicated change form.",
        "online_only": false,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Certificate of Amendment – LLC",
            "applies_to_entities": ["domestic_llc", "foreign_llc"],
            "notes": "RA/RO information can be amended.",
            "fees": [
              {
                "fee_label": "LLC Certificate of Amendment",
                "amount": 200.00,
                "currency": "USD",
                "filing_method": "mail",
                "processing_speed": "standard",
                "processing_time_estimate": "2–3 weeks.",
                "domestic_or_foreign": "both",
                "profit_or_nonprofit": "both",
                "applies_to_entity_subtype": "",
                "additional_components": [
                  {
                    "component_type": "per_page",
                    "amount": 9.00,
                    "basis": "per_page",
                    "notes": "Per-page surcharge beyond first page."
                  }
                ],
                "fee_notes": "Expedite tiers available for additional fees."
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "jurisdiction": "Florida",
    "filing_type": "Amendment-Based RA/RO Change",
    "scenarios": [
      {
        "scenario_name": "Amendment to Articles – Corporations",
        "description": "Florida allows RA/RO changes inside Articles of Amendment, although the state prefers the dedicated Registered Agent/Registered Office change forms.",
        "online_only": false,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Articles of Amendment to Articles of Incorporation",
            "applies_to_entities": ["domestic_corporation_for_profit", "domestic_corporation_nonprofit"],
            "notes": "Must include agent’s written acceptance included in the document.",
            "fees": [
              {
                "fee_label": "Articles of Amendment – for-profit corporation",
                "amount": 35.00,
                "currency": "USD",
                "filing_method": "mail",
                "processing_speed": "standard",
                "processing_time_estimate": "2–5 business days.",
                "domestic_or_foreign": "domestic",
                "profit_or_nonprofit": "for_profit",
                "applies_to_entity_subtype": "",
                "additional_components": [],
                "fee_notes": ""
              },
              {
                "fee_label": "Articles of Amendment – nonprofit corporation",
                "amount": 35.00,
                "currency": "USD",
                "filing_method": "mail",
                "processing_speed": "standard",
                "processing_time_estimate": "2–5 business days.",
                "domestic_or_foreign": "domestic",
                "profit_or_nonprofit": "nonprofit",
                "applies_to_entity_subtype": "",
                "additional_components": [],
                "fee_notes": ""
              }
            ]
          }
        ]
      },
      {
        "scenario_name": "Articles of Amendment – LLC",
        "description": "Florida LLCs may change RA/RO within the Articles of Amendment; agent acceptance required.",
        "online_only": false,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Articles of Amendment – Florida LLC",
            "applies_to_entities": ["domestic_llc", "foreign_llc"],
            "notes": "Agent acceptance must be included.",
            "fees": [
              {
                "fee_label": "LLC Articles of Amendment – filing fee",
                "amount": 25.00,
                "currency": "USD",
                "filing_method": "mail",
                "processing_speed": "standard",
                "processing_time_estimate": "2–5 business days.",
                "domestic_or_foreign": "both",
                "profit_or_nonprofit": "both",
                "applies_to_entity_subtype": "llc",
                "additional_components": [],
                "fee_notes": ""
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "jurisdiction": "Georgia",
    "filing_type": "Amendment-Based RA/RO Change",
    "scenarios": [
      {
        "scenario_name": "Annual Registration Amendment – Corporations & LLCs",
        "description": "Georgia allows RA/RO changes through the Annual Registration (which functions as an amendment when filed off-cycle). This is the primary amendment-based pathway.",
        "online_only": true,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Annual Registration (Online Amendment Filing)",
            "applies_to_entities": ["domestic_llc", "foreign_llc", "domestic_corporation_for_profit", "domestic_corporation_nonprofit", "foreign_corporation"],
            "notes": "Online-only. Any RA/RO changes are made through Annual Registration filings.",
            "fees": [
              {
                "fee_label": "Annual Registration – Corporations",
                "amount": 50.00,
                "currency": "USD",
                "filing_method": "online",
                "processing_speed": "standard",
                "processing_time_estimate": "Immediate confirmation.",
                "domestic_or_foreign": "both",
                "profit_or_nonprofit": "for_profit",
                "applies_to_entity_subtype": "corporation",
                "additional_components": [],
                "fee_notes": "Late fees: $25 additional."
              },
              {
                "fee_label": "Annual Registration – LLC",
                "amount": 50.00,
                "currency": "USD",
                "filing_method": "online",
                "processing_speed": "standard",
                "processing_time_estimate": "Immediate confirmation.",
                "domestic_or_foreign": "both",
                "profit_or_nonprofit": "both",
                "applies_to_entity_subtype": "llc",
                "additional_components": [],
                "fee_notes": "LLC amendments use the same fee structure as annual filing."
              }
            ]
          }
        ]
      }
    ]
  }
]
[
  {
    "jurisdiction": "Hawaii",
    "filing_type": "Amendment-Based RA/RO Change",
    "scenarios": [
      {
        "scenario_name": "Articles of Amendment – Corporations",
        "description": "Hawaii allows corporations to update registered agent or registered office within Articles of Amendment if combined with other amendments. Dedicated RA/RO change filings also exist, but Articles of Amendment can legally include RA/RO updates.",
        "online_only": false,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Articles of Amendment for Domestic Profit Corporation (Form DC-3)",
            "applies_to_entities": ["domestic_corporation_for_profit"],
            "notes": "Agent consent required for new RA appointment.",
            "fees": [
              {
                "fee_label": "Articles of Amendment – domestic profit corporation",
                "amount": 25.00,
                "currency": "USD",
                "filing_method": "online",
                "processing_speed": "standard",
                "processing_time_estimate": "Immediate online timestamp.",
                "domestic_or_foreign": "domestic",
                "profit_or_nonprofit": "for_profit",
                "applies_to_entity_subtype": "",
                "additional_components": [],
                "fee_notes": ""
              }
            ]
          },
          {
            "form_name": "Articles of Amendment for Domestic Nonprofit Corporation (Form DC-3NP)",
            "applies_to_entities": ["domestic_corporation_nonprofit"],
            "notes": "RA/RO may be amended when included with other amendments.",
            "fees": [
              {
                "fee_label": "Articles of Amendment – domestic nonprofit corporation",
                "amount": 25.00,
                "currency": "USD",
                "filing_method": "online",
                "processing_speed": "standard",
                "processing_time_estimate": "Immediate.",
                "domestic_or_foreign": "domestic",
                "profit_or_nonprofit": "nonprofit",
                "applies_to_entity_subtype": "",
                "additional_components": [],
                "fee_notes": ""
              }
            ]
          }
        ]
      },
      {
        "scenario_name": "Articles of Amendment – LLCs",
        "description": "LLCs may update RA/RO through Articles of Amendment if combined with other authorized changes.",
        "online_only": false,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Articles of Amendment for Limited Liability Company (Form LLC-2)",
            "applies_to_entities": ["domestic_llc", "foreign_llc"],
            "notes": "New RA must provide written consent.",
            "fees": [
              {
                "fee_label": "LLC Articles of Amendment",
                "amount": 25.00,
                "currency": "USD",
                "filing_method": "online",
                "processing_speed": "standard",
                "processing_time_estimate": "Immediate electronic timestamp.",
                "domestic_or_foreign": "both",
                "profit_or_nonprofit": "both",
                "applies_to_entity_subtype": "llc",
                "additional_components": [],
                "fee_notes": ""
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "jurisdiction": "Idaho",
    "filing_type": "Amendment-Based RA/RO Change",
    "scenarios": [
      {
        "scenario_name": "Certificate/Articles of Amendment – Corporations",
        "description": "Idaho corporations may change RA/RO in Articles of Amendment, though the state strongly encourages use of dedicated forms.",
        "online_only": false,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Articles of Amendment – Corporations",
            "applies_to_entities": ["domestic_corporation_for_profit", "domestic_corporation_nonprofit"],
            "notes": "Agent consent required.",
            "fees": [
              {
                "fee_label": "Articles of Amendment – standard filing",
                "amount": 30.00,
                "currency": "USD",
                "filing_method": "online",
                "processing_speed": "standard",
                "processing_time_estimate": "Immediate online approval.",
                "domestic_or_foreign": "domestic",
                "profit_or_nonprofit": "both",
                "applies_to_entity_subtype": "",
                "additional_components": [],
                "fee_notes": "Paper filings incur the same fee."
              }
            ]
          }
        ]
      },
      {
        "scenario_name": "Certificate of Amendment – LLC",
        "description": "Idaho LLCs may amend RA/RO through Certificate of Amendment.",
        "online_only": false,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Certificate of Amendment – Idaho LLC",
            "applies_to_entities": ["domestic_llc", "foreign_llc"],
            "notes": "New RA must consent.",
            "fees": [
              {
                "fee_label": "LLC Amendment filing fee",
                "amount": 30.00,
                "currency": "USD",
                "filing_method": "online",
                "processing_speed": "standard",
                "processing_time_estimate": "Immediate confirmation.",
                "domestic_or_foreign": "both",
                "profit_or_nonprofit": "both",
                "applies_to_entity_subtype": "llc",
                "additional_components": [],
                "fee_notes": ""
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "jurisdiction": "Illinois",
    "filing_type": "Amendment-Based RA/RO Change",
    "scenarios": [
      {
        "scenario_name": "Articles of Amendment – Business Corporation",
        "description": "Illinois corporations can change RA/RO in Articles of Amendment, although a dedicated RA/RO form exists.",
        "online_only": false,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Business Corporation Articles of Amendment (Form BCA 10.30)",
            "applies_to_entities": ["domestic_corporation_for_profit"],
            "notes": "Agent change requires agent’s signature.",
            "fees": [
              {
                "fee_label": "BCA 10.30 Amendment filing fee",
                "amount": 50.00,
                "currency": "USD",
                "filing_method": "paper",
                "processing_speed": "standard",
                "processing_time_estimate": "10–20 business days.",
                "domestic_or_foreign": "domestic",
                "profit_or_nonprofit": "for_profit",
                "applies_to_entity_subtype": "",
                "additional_components": [
                  {
                    "component_type": "expedite_fee",
                    "amount": 100.00,
                    "basis": "per_filing",
                    "notes": "Same-day processing."
                  }
                ],
                "fee_notes": ""
              }
            ]
          }
        ]
      },
      {
        "scenario_name": "Articles of Amendment – LLC",
        "description": "Illinois permits RA/RO changes within LLC Articles of Amendment (Form LLC-5.25).",
        "online_only": false,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "LLC Articles of Amendment (Form LLC-5.25)",
            "applies_to_entities": ["domestic_llc", "foreign_llc"],
            "notes": "Agent consent required.",
            "fees": [
              {
                "fee_label": "LLC-5.25 filing fee",
                "amount": 50.00,
                "currency": "USD",
                "filing_method": "paper",
                "processing_speed": "standard",
                "processing_time_estimate": "10–20 business days.",
                "domestic_or_foreign": "both",
                "profit_or_nonprofit": "both",
                "applies_to_entity_subtype": "llc",
                "additional_components": [
                  {
                    "component_type": "expedite_fee",
                    "amount": 100.00,
                    "basis": "per_filing",
                    "notes": "Same-day service."
                  }
                ],
                "fee_notes": ""
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "jurisdiction": "Indiana",
    "filing_type": "Amendment-Based RA/RO Change",
    "scenarios": [
      {
        "scenario_name": "Articles of Amendment – Corporations",
        "description": "Indiana allows corporations to update registered agent or registered office in Articles of Amendment when combined with other structural amendments.",
        "online_only": true,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Articles of Amendment – Domestic Corporation (online filing)",
            "applies_to_entities": ["domestic_corporation_for_profit", "domestic_corporation_nonprofit"],
            "notes": "Indiana is primarily online.",
            "fees": [
              {
                "fee_label": "Articles of Amendment – online filing fee",
                "amount": 30.00,
                "currency": "USD",
                "filing_method": "online",
                "processing_speed": "standard",
                "processing_time_estimate": "Immediate online confirmation.",
                "domestic_or_foreign": "domestic",
                "profit_or_nonprofit": "both",
                "applies_to_entity_subtype": "",
                "additional_components": [],
                "fee_notes": ""
              }
            ]
          }
        ]
      },
      {
        "scenario_name": "Amendment to Articles – LLC",
        "description": "LLCs can amend RA/RO through Articles of Amendment if combined with other amendments.",
        "online_only": true,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Articles of Amendment – LLC (online filing)",
            "applies_to_entities": ["domestic_llc", "foreign_llc"],
            "notes": "Agent consent required when changing RA.",
            "fees": [
              {
                "fee_label": "LLC Amendment filing fee",
                "amount": 20.00,
                "currency": "USD",
                "filing_method": "online",
                "processing_speed": "standard",
                "processing_time_estimate": "Immediate.",
                "domestic_or_foreign": "both",
                "profit_or_nonprofit": "both",
                "applies_to_entity_subtype": "llc",
                "additional_components": [],
                "fee_notes": ""
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "jurisdiction": "Iowa",
    "filing_type": "Amendment-Based RA/RO Change",
    "scenarios": [
      {
        "scenario_name": "Articles of Amendment – Corporations",
        "description": "Iowa allows RA/RO updates inside Articles of Amendment if combined with other changes.",
        "online_only": true,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Articles of Amendment – Iowa Corporation",
            "applies_to_entities": ["domestic_corporation_for_profit", "domestic_corporation_nonprofit"],
            "notes": "Filed online via FastTrack.",
            "fees": [
              {
                "fee_label": "Articles of Amendment – filing fee",
                "amount": 50.00,
                "currency": "USD",
                "filing_method": "online",
                "processing_speed": "standard",
                "processing_time_estimate": "Instant confirmation.",
                "domestic_or_foreign": "domestic",
                "profit_or_nonprofit": "both",
                "applies_to_entity_subtype": "",
                "additional_components": [],
                "fee_notes": ""
              }
            ]
          }
        ]
      },
      {
        "scenario_name": "Certificate of Amendment – LLC",
        "description": "LLCs in Iowa may amend RA/RO through Certificate of Amendment.",
        "online_only": true,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "LLC Certificate of Amendment",
            "applies_to_entities": ["domestic_llc", "foreign_llc"],
            "notes": "Agent's consent must be attached.",
            "fees": [
              {
                "fee_label": "LLC Amendment fee",
                "amount": 50.00,
                "currency": "USD",
                "filing_method": "online",
                "processing_speed": "standard",
                "processing_time_estimate": "Immediate online acceptance.",
                "domestic_or_foreign": "both",
                "profit_or_nonprofit": "both",
                "applies_to_entity_subtype": "llc",
                "additional_components": [],
                "fee_notes": ""
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "jurisdiction": "Kansas",
    "filing_type": "Amendment-Based RA/RO Change",
    "scenarios": [
      {
        "scenario_name": "Amended Annual Report – Corporations and LLCs",
        "description": "Kansas allows RA/RO changes in the Amended Annual Report. This is the primary amendment-based route apart from dedicated agent forms.",
        "online_only": true,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Amended Annual Report (online filing)",
            "applies_to_entities": ["domestic_llc", "foreign_llc", "domestic_corporation_for_profit", "domestic_corporation_nonprofit", "foreign_corporation"],
            "notes": "RA/RO changes permitted; filed through Kansas Business Center.",
            "fees": [
              {
                "fee_label": "Amended Annual Report – filing fee",
                "amount": 55.00,
                "currency": "USD",
                "filing_method": "online",
                "processing_speed": "standard",
                "processing_time_estimate": "Immediate approval.",
                "domestic_or_foreign": "both",
                "profit_or_nonprofit": "both",
                "applies_to_entity_subtype": "",
                "additional_components": [],
                "fee_notes": "Kansas does not offer expedite options for this filing type."
              }
            ]
          }
        ]
      }
    ]
  }
]
[
  {
    "jurisdiction": "Kentucky",
    "filing_type": "Amendment-Based RA/RO Change",
    "scenarios": [
      {
        "scenario_name": "Annual Report – Amendment Mode (Corporations & LLCs)",
        "description": "Kentucky allows entities to update Registered Agent and Registered Office in the Annual Report, which functions as an amendment when filed outside the standard reporting cycle. This is the primary amendment-based RA/RO pathway aside from the dedicated RA/RO change filing.",
        "online_only": true,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Annual Report (Online Amendment Filing)",
            "applies_to_entities": [
              "domestic_corporation_for_profit",
              "domestic_corporation_nonprofit",
              "foreign_corporation",
              "domestic_llc",
              "foreign_llc"
            ],
            "notes": "RA/RO changes permitted when filed as an amended annual report.",
            "fees": [
              {
                "fee_label": "Annual Report – Corporations",
                "amount": 15.00,
                "currency": "USD",
                "filing_method": "online",
                "processing_speed": "standard",
                "processing_time_estimate": "Immediate online confirmation.",
                "domestic_or_foreign": "both",
                "profit_or_nonprofit": "for_profit",
                "applies_to_entity_subtype": "corporation",
                "additional_components": [],
                "fee_notes": "Same fee applies whether report is original or amended."
              },
              {
                "fee_label": "Annual Report – LLC",
                "amount": 15.00,
                "currency": "USD",
                "filing_method": "online",
                "processing_speed": "standard",
                "processing_time_estimate": "Instant filing confirmation.",
                "domestic_or_foreign": "both",
                "profit_or_nonprofit": "both",
                "applies_to_entity_subtype": "llc",
                "additional_components": [],
                "fee_notes": ""
              }
            ]
          }
        ]
      },
      {
        "scenario_name": "Articles of Amendment – Corporations",
        "description": "Corporations in Kentucky may include RA/RO changes when filing Articles of Amendment that also modify other charter provisions.",
        "online_only": false,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Articles of Amendment (Form ABC – Amendment for Corporation)",
            "applies_to_entities": ["domestic_corporation_for_profit", "domestic_corporation_nonprofit"],
            "notes": "RA/RO changes allowed but agent must consent in writing.",
            "fees": [
              {
                "fee_label": "Corporation Articles of Amendment – filing fee",
                "amount": 40.00,
                "currency": "USD",
                "filing_method": "paper",
                "processing_speed": "standard",
                "processing_time_estimate": "3–5 business days.",
                "domestic_or_foreign": "domestic",
                "profit_or_nonprofit": "both",
                "applies_to_entity_subtype": "",
                "additional_components": [],
                "fee_notes": ""
              }
            ]
          }
        ]
      },
      {
        "scenario_name": "Articles of Amendment – LLC",
        "description": "Kentucky LLCs may include RA/RO changes in Articles of Amendment if combined with other amendments to the Articles of Organization.",
        "online_only": false,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Articles of Amendment (LLC Amendment Document)",
            "applies_to_entities": ["domestic_llc", "foreign_llc"],
            "notes": "Agent consent required when appointing a new registered agent.",
            "fees": [
              {
                "fee_label": "LLC Amendment – filing fee",
                "amount": 40.00,
                "currency": "USD",
                "filing_method": "paper",
                "processing_speed": "standard",
                "processing_time_estimate": "3–5 business days.",
                "domestic_or_foreign": "both",
                "profit_or_nonprofit": "both",
                "applies_to_entity_subtype": "llc",
                "additional_components": [],
                "fee_notes": ""
              }
            ]
          }
        ]
      }
    ]
  },

  {
    "jurisdiction": "Louisiana",
    "filing_type": "Amendment-Based RA/RO Change",
    "scenarios": [
      {
        "scenario_name": "Online Amendment – GeauxBiz (Corporations & LLCs)",
        "description": "Louisiana allows Registered Agent and Registered Office updates in the online amendment filing through GeauxBiz. Paper amendment forms are no longer widely used except for special circumstances.",
        "online_only": true,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Online Amendment Filing (GeauxBiz)",
            "applies_to_entities": [
              "domestic_corporation_for_profit",
              "domestic_corporation_nonprofit",
              "foreign_corporation",
              "domestic_llc",
              "foreign_llc"
            ],
            "notes": "Amendment selections allow changing RA/RO.",
            "fees": [
              {
                "fee_label": "Amendment filing – standard",
                "amount": 25.00,
                "currency": "USD",
                "filing_method": "online",
                "processing_speed": "standard",
                "processing_time_estimate": "Same-day electronic filing.",
                "domestic_or_foreign": "both",
                "profit_or_nonprofit": "both",
                "applies_to_entity_subtype": "",
                "additional_components": [
                  {
                    "component_type": "technology_fee",
                    "amount": 5.00,
                    "basis": "per_filing",
                    "notes": "Standard LA portal technology surcharge."
                  }
                ],
                "fee_notes": ""
              }
            ]
          }
        ]
      }
    ]
  },

  {
    "jurisdiction": "Maine",
    "filing_type": "Amendment-Based RA/RO Change",
    "scenarios": [
      {
        "scenario_name": "Articles of Amendment – Corporations",
        "description": "Maine corporations may amend RA/RO information within Articles of Amendment, although a dedicated Registered Agent/Office Statement exists.",
        "online_only": false,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Articles of Amendment (Form MBCA-9)",
            "applies_to_entities": ["domestic_corporation_for_profit", "domestic_corporation_nonprofit"],
            "notes": "New RA must provide acceptance.",
            "fees": [
              {
                "fee_label": "Articles of Amendment – corporation",
                "amount": 50.00,
                "currency": "USD",
                "filing_method": "mail",
                "processing_speed": "standard",
                "processing_time_estimate": "5–10 business days.",
                "domestic_or_foreign": "domestic",
                "profit_or_nonprofit": "both",
                "applies_to_entity_subtype": "",
                "additional_components": [
                  {
                    "component_type": "expedite_fee",
                    "amount": 50.00,
                    "basis": "per_filing",
                    "notes": "24-hour processing"
                  },
                  {
                    "component_type": "expedite_fee",
                    "amount": 100.00,
                    "basis": "per_filing",
                    "notes": "Immediate processing (walk-in only)"
                  }
                ],
                "fee_notes": "Maine imposes two-tiered expedite fees."
              }
            ]
          }
        ]
      },
      {
        "scenario_name": "Certificate of Amendment – LLC",
        "description": "LLCs may amend RA/RO through Certificate of Amendment filings when combined with other changes.",
        "online_only": false,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Certificate of Amendment (Form MLLC-2)",
            "applies_to_entities": ["domestic_llc", "foreign_llc"],
            "notes": "Agent acceptance required.",
            "fees": [
              {
                "fee_label": "LLC Amendment – filing fee",
                "amount": 50.00,
                "currency": "USD",
                "filing_method": "mail",
                "processing_speed": "standard",
                "processing_time_estimate": "5–10 business days.",
                "domestic_or_foreign": "both",
                "profit_or_nonprofit": "both",
                "applies_to_entity_subtype": "llc",
                "additional_components": [
                  {
                    "component_type": "expedite_fee",
                    "amount": 50.00,
                    "basis": "per_filing",
                    "notes": "24-hour expedite"
                  },
                  {
                    "component_type": "expedite_fee",
                    "amount": 100.00,
                    "basis": "per_filing",
                    "notes": "Immediate expedite"
                  }
                ],
                "fee_notes": ""
              }
            ]
          }
        ]
      }
    ]
  },

  {
    "jurisdiction": "Maryland",
    "filing_type": "Amendment-Based RA/RO Change",
    "scenarios": [
      {
        "scenario_name": "Articles of Amendment – Corporations",
        "description": "Maryland allows Registered Agent and Registered Office updates in the Articles of Amendment when submitted with other corporate changes. Maryland SDAT also offers a dedicated RA/RO change form, but amendments remain a valid pathway.",
        "online_only": false,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Articles of Amendment for Corporations",
            "applies_to_entities": ["domestic_corporation_for_profit", "domestic_corporation_nonprofit"],
            "notes": "Agent must sign the acceptance on the amendment form.",
            "fees": [
              {
                "fee_label": "Articles of Amendment – standard processing",
                "amount": 100.00,
                "currency": "USD",
                "filing_method": "mail",
                "processing_speed": "standard",
                "processing_time_estimate": "7–10 business days.",
                "domestic_or_foreign": "domestic",
                "profit_or_nonprofit": "both",
                "applies_to_entity_subtype": "",
                "additional_components": [
                  {
                    "component_type": "expedite_fee",
                    "amount": 50.00,
                    "basis": "per_filing",
                    "notes": "Expedite reduces to 2–3 business days."
                  }
                ],
                "fee_notes": "Maryland expedite is optional and flat-rate."
              }
            ]
          }
        ]
      },
      {
        "scenario_name": "Articles of Amendment – LLC",
        "description": "Maryland LLCs may amend the Articles of Organization to change Registered Agent/Office along with other amendments.",
        "online_only": false,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Articles of Amendment for LLC (SDAT LLC Amendment Form)",
            "applies_to_entities": ["domestic_llc", "foreign_llc"],
            "notes": "Agent must sign acceptance.",
            "fees": [
              {
                "fee_label": "LLC Amendment – standard filing",
                "amount": 100.00,
                "currency": "USD",
                "filing_method": "mail",
                "processing_speed": "standard",
                "processing_time_estimate": "7–10 business days.",
                "domestic_or_foreign": "both",
                "profit_or_nonprofit": "both",
                "applies_to_entity_subtype": "llc",
                "additional_components": [
                  {
                    "component_type": "expedite_fee",
                    "amount": 50.00,
                    "basis": "per_filing",
                    "notes": "Expedited processing available."
                  }
                ],
                "fee_notes": ""
              }
            ]
          }
        ]
      }
    ]
  }
]
[
  {
    "jurisdiction": "Massachusetts",
    "filing_type": "Amendment-Based RA/RO Change",
    "scenarios": [
      {
        "scenario_name": "Articles of Amendment – Corporations",
        "description": "Massachusetts allows corporations to update Registered Agent/Registered Office in Articles of Amendment when combined with other corporate charter changes. Massachusetts also allows RA/RO changes via separate RA/RO forms, but amendments remain a legally valid pathway.",
        "online_only": false,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Articles of Amendment (Form MBC - Articles of Amendment for Corporations)",
            "applies_to_entities": [
              "domestic_corporation_for_profit",
              "domestic_corporation_nonprofit"
            ],
            "notes": "Agent must consent to appointment. If only RA/RO is being changed, state encourages dedicated RA/RO form instead.",
            "fees": [
              {
                "fee_label": "Articles of Amendment – Business Corporation",
                "amount": 100.00,
                "currency": "USD",
                "filing_method": "online",
                "processing_speed": "standard",
                "processing_time_estimate": "Immediate acceptance online.",
                "domestic_or_foreign": "domestic",
                "profit_or_nonprofit": "for_profit",
                "applies_to_entity_subtype": "",
                "additional_components": [
                  {
                    "component_type": "paper_processing_fee",
                    "amount": 20.00,
                    "basis": "per_filing",
                    "notes": "Required if submitted by paper instead of online."
                  }
                ],
                "fee_notes": "Nonprofits pay the same fee."
              }
            ]
          }
        ]
      },
      {
        "scenario_name": "Certificate of Amendment – LLC",
        "description": "Massachusetts LLCs may update RA/RO in a Certificate of Amendment to the Certificate of Organization, though dedicated RA/RO change filings are preferred.",
        "online_only": false,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Certificate of Amendment (LLC)",
            "applies_to_entities": ["domestic_llc", "foreign_llc"],
            "notes": "Agent consent must be attached.",
            "fees": [
              {
                "fee_label": "LLC Certificate of Amendment",
                "amount": 100.00,
                "currency": "USD",
                "filing_method": "online",
                "processing_speed": "standard",
                "processing_time_estimate": "Same-day filing online.",
                "domestic_or_foreign": "both",
                "profit_or_nonprofit": "both",
                "applies_to_entity_subtype": "llc",
                "additional_components": [
                  {
                    "component_type": "paper_processing_fee",
                    "amount": 20.00,
                    "basis": "per_filing",
                    "notes": "Paper filings incur additional fee."
                  }
                ],
                "fee_notes": ""
              }
            ]
          }
        ]
      }
    ]
  },

  {
    "jurisdiction": "Michigan",
    "filing_type": "Amendment-Based RA/RO Change",
    "scenarios": [
      {
        "scenario_name": "Certificate of Amendment – Corporations",
        "description": "Michigan allows corporations to change the Registered Office address (but not the Resident Agent) within a Certificate of Amendment. Changing the Resident Agent requires a dedicated RA/RO form. Therefore, only Registered Office changes qualify under this amendment pathway.",
        "online_only": false,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Certificate of Amendment to Articles of Incorporation (Form 515)",
            "applies_to_entities": [
              "domestic_corporation_for_profit",
              "domestic_corporation_nonprofit"
            ],
            "notes": "May change Registered Office only, not Resident Agent. Dedicated RA/RO form required for agent change.",
            "fees": [
              {
                "fee_label": "Articles of Amendment – Corporations",
                "amount": 10.00,
                "currency": "USD",
                "filing_method": "paper",
                "processing_speed": "standard",
                "processing_time_estimate": "2–4 weeks.",
                "domestic_or_foreign": "domestic",
                "profit_or_nonprofit": "both",
                "applies_to_entity_subtype": "",
                "additional_components": [
                  {
                    "component_type": "expedite_24_hour",
                    "amount": 100.00,
                    "basis": "per_filing",
                    "notes": "24-hour expedite"
                  },
                  {
                    "component_type": "expedite_same_day",
                    "amount": 200.00,
                    "basis": "per_filing",
                    "notes": "Same-day expedite"
                  },
                  {
                    "component_type": "expedite_2_hour",
                    "amount": 500.00,
                    "basis": "per_filing",
                    "notes": "2-hour expedite"
                  },
                  {
                    "component_type": "expedite_1_hour",
                    "amount": 1000.00,
                    "basis": "per_filing",
                    "notes": "1-hour expedite"
                  }
                ],
                "fee_notes": "Michigan has the most aggressive expedite tiers in the U.S."
              }
            ]
          }
        ]
      },
      {
        "scenario_name": "Certificate of Amendment – LLC",
        "description": "Michigan LLCs may amend the Registered Office address within a Certificate of Amendment but cannot change the Resident Agent via amendment.",
        "online_only": false,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Certificate of Amendment to Articles of Organization (Form 700)",
            "applies_to_entities": ["domestic_llc", "foreign_llc"],
            "notes": "May only change Registered Office; Registered Agent changes require dedicated form.",
            "fees": [
              {
                "fee_label": "LLC Amendment – standard",
                "amount": 25.00,
                "currency": "USD",
                "filing_method": "paper",
                "processing_speed": "standard",
                "processing_time_estimate": "2–4 weeks.",
                "domestic_or_foreign": "both",
                "profit_or_nonprofit": "both",
                "applies_to_entity_subtype": "llc",
                "additional_components": [
                  {
                    "component_type": "expedite_24_hour",
                    "amount": 100.00,
                    "basis": "per_filing",
                    "notes": "24-hour processing"
                  },
                  {
                    "component_type": "expedite_same_day",
                    "amount": 200.00,
                    "basis": "per_filing",
                    "notes": "Same-day expedite"
                  },
                  {
                    "component_type": "expedite_2_hour",
                    "amount": 500.00,
                    "basis": "per_filing",
                    "notes": "2-hour processing"
                  },
                  {
                    "component_type": "expedite_1_hour",
                    "amount": 1000.00,
                    "basis": "per_filing",
                    "notes": "1-hour processing"
                  }
                ],
                "fee_notes": ""
              }
            ]
          }
        ]
      }
    ]
  },

  {
    "jurisdiction": "Minnesota",
    "filing_type": "Amendment-Based RA/RO Change",
    "scenarios": [
      {
        "scenario_name": "Amendment to Articles – Corporations",
        "description": "Minnesota allows corporations to use Articles of Amendment to change the Registered Office but NOT the Registered Agent. RA changes must be done through the dedicated RA form.",
        "online_only": false,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Amendment to Articles of Incorporation (Corporations)",
            "applies_to_entities": ["domestic_corporation_for_profit", "domestic_corporation_nonprofit"],
            "notes": "Registered Office change only; Registered Agent change not permitted via amendment.",
            "fees": [
              {
                "fee_label": "Articles of Amendment – standard processing",
                "amount": 35.00,
                "currency": "USD",
                "filing_method": "paper",
                "processing_speed": "standard",
                "processing_time_estimate": "1–2 weeks.",
                "domestic_or_foreign": "domestic",
                "profit_or_nonprofit": "both",
                "applies_to_entity_subtype": "",
                "additional_components": [
                  {
                    "component_type": "expedite_fee",
                    "amount": 20.00,
                    "basis": "per_filing",
                    "notes": "Expedite reduces processing to 24 hours."
                  }
                ],
                "fee_notes": ""
              }
            ]
          }
        ]
      },
      {
        "scenario_name": "Amendment to Articles – LLCs",
        "description": "LLCs in Minnesota may use Articles of Amendment to change the Registered Office but cannot change the Registered Agent through this filing.",
        "online_only": false,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Amendment of Articles of Organization (LLC)",
            "applies_to_entities": ["domestic_llc", "foreign_llc"],
            "notes": "Only Registered Office address may be amended; Registered Agent must be changed through dedicated form.",
            "fees": [
              {
                "fee_label": "LLC Amendment – standard",
                "amount": 35.00,
                "currency": "USD",
                "filing_method": "paper",
                "processing_speed": "standard",
                "processing_time_estimate": "1–2 weeks.",
                "domestic_or_foreign": "both",
                "profit_or_nonprofit": "both",
                "applies_to_entity_subtype": "llc",
                "additional_components": [
                  {
                    "component_type": "expedite_fee",
                    "amount": 20.00,
                    "basis": "per_filing",
                    "notes": "24-hour expedite"
                  }
                ],
                "fee_notes": ""
              }
            ]
          }
        ]
      }
    ]
  },

  {
    "jurisdiction": "Mississippi",
    "filing_type": "Amendment-Based RA/RO Change",
    "scenarios": [
      {
        "scenario_name": "Online Amendment Filing (Corporations & LLCs)",
        "description": "Mississippi requires all amendment filings through the online portal. Registered Agent and Registered Office changes may be included in the Articles/Certificate of Amendment when combined with other changes.",
        "online_only": true,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Articles/Certificate of Amendment (Online Filing Only)",
            "applies_to_entities": [
              "domestic_corporation_for_profit",
              "domestic_corporation_nonprofit",
              "foreign_corporation",
              "domestic_llc",
              "foreign_llc"
            ],
            "notes": "No paper forms accepted. RA/RO changes permissible within amendment.",
            "fees": [
              {
                "fee_label": "Amendment filing fee – all entities",
                "amount": 50.00,
                "currency": "USD",
                "filing_method": "online",
                "processing_speed": "standard",
                "processing_time_estimate": "Immediate online approval.",
                "domestic_or_foreign": "both",
                "profit_or_nonprofit": "both",
                "applies_to_entity_subtype": "",
                "additional_components": [],
                "fee_notes": "Mississippi does not offer expedited service."
              }
            ]
          }
        ]
      }
    ]
  }
]
[
  {
    "jurisdiction": "Missouri",
    "filing_type": "Amendment-Based RA/RO Change",
    "scenarios": [
      {
        "scenario_name": "Articles of Amendment – Corporations",
        "description": "Missouri corporations may change the Registered Office address through Articles of Amendment, but Registered Agent changes must be made using the dedicated RA/RO change filing. Therefore, only RO changes qualify as amendment-based RA/RO changes.",
        "online_only": false,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Articles of Amendment (Form Corp. 14)",
            "applies_to_entities": [
              "domestic_corporation_for_profit",
              "domestic_corporation_nonprofit"
            ],
            "notes": "Registered Office can be amended; Registered Agent changes require the dedicated Statement of Change form.",
            "fees": [
              {
                "fee_label": "Articles of Amendment – standard processing",
                "amount": 25.00,
                "currency": "USD",
                "filing_method": "mail",
                "processing_speed": "standard",
                "processing_time_estimate": "7–10 business days.",
                "domestic_or_foreign": "domestic",
                "profit_or_nonprofit": "both",
                "applies_to_entity_subtype": "",
                "additional_components": [
                  {
                    "component_type": "expedite_fee",
                    "amount": 50.00,
                    "basis": "per_filing",
                    "notes": "24-hour processing available at additional cost."
                  }
                ],
                "fee_notes": ""
              }
            ]
          }
        ]
      },
      {
        "scenario_name": "Articles of Amendment – LLCs",
        "description": "Missouri LLCs may change only the Registered Office address in an amendment. Registered Agent changes must be filed using a dedicated agent change form.",
        "online_only": false,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Articles of Amendment – LLC (Form LLC 1A)",
            "applies_to_entities": ["domestic_llc", "foreign_llc"],
            "notes": "Only Registered Office may be changed. Registered Agent must be updated using the mandated Statement of Change form.",
            "fees": [
              {
                "fee_label": "LLC Amendment – standard",
                "amount": 25.00,
                "currency": "USD",
                "filing_method": "mail",
                "processing_speed": "standard",
                "processing_time_estimate": "7–10 business days.",
                "domestic_or_foreign": "both",
                "profit_or_nonprofit": "both",
                "applies_to_entity_subtype": "llc",
                "additional_components": [
                  {
                    "component_type": "expedite_fee",
                    "amount": 50.00,
                    "basis": "per_filing",
                    "notes": "Expedited 24-hour option available."
                  }
                ],
                "fee_notes": ""
              }
            ]
          }
        ]
      }
    ]
  },

  {
    "jurisdiction": "Montana",
    "filing_type": "Amendment-Based RA/RO Change",
    "scenarios": [
      {
        "scenario_name": "Articles of Amendment – Corporations",
        "description": "Montana corporations may update Registered Office and Registered Agent information in Articles of Amendment, although the state also has a dedicated RA/RO change form.",
        "online_only": true,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Articles of Amendment (Online Filing Only – Montana Business Registry)",
            "applies_to_entities": [
              "domestic_corporation_for_profit",
              "domestic_corporation_nonprofit",
              "foreign_corporation"
            ],
            "notes": "Montana uses online-only workflows for amendments.",
            "fees": [
              {
                "fee_label": "Articles of Amendment – corporations",
                "amount": 15.00,
                "currency": "USD",
                "filing_method": "online",
                "processing_speed": "standard",
                "processing_time_estimate": "Immediate online confirmation.",
                "domestic_or_foreign": "both",
                "profit_or_nonprofit": "for_profit",
                "applies_to_entity_subtype": "corporation",
                "additional_components": [],
                "fee_notes": "Nonprofit corporations pay the same fee."
              }
            ]
          }
        ]
      },
      {
        "scenario_name": "Articles of Amendment – LLC",
        "description": "Montana LLCs may amend RA/RO through Articles of Amendment; filings are online only.",
        "online_only": true,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Articles of Amendment – LLC (Online Filing)",
            "applies_to_entities": ["domestic_llc", "foreign_llc"],
            "notes": "New registered agent must consent electronically via the state’s portal.",
            "fees": [
              {
                "fee_label": "LLC Amendment – standard",
                "amount": 15.00,
                "currency": "USD",
                "filing_method": "online",
                "processing_speed": "standard",
                "processing_time_estimate": "Immediate.",
                "domestic_or_foreign": "both",
                "profit_or_nonprofit": "both",
                "applies_to_entity_subtype": "llc",
                "additional_components": [],
                "fee_notes": ""
              }
            ]
          }
        ]
      }
    ]
  },

  {
    "jurisdiction": "Nebraska",
    "filing_type": "Amendment-Based RA/RO Change",
    "scenarios": [
      {
        "scenario_name": "Amendment of Articles – Corporations",
        "description": "Nebraska allows corporations to update Registered Office and Registered Agent through Articles of Amendment if combined with other changes. Nebraska also requires a newspaper publication for certain filings.",
        "online_only": false,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Articles of Amendment – Nebraska Corporation",
            "applies_to_entities": ["domestic_corporation_for_profit", "domestic_corporation_nonprofit"],
            "notes": "Agent acceptance must be included. Publication requirement applies for domestic entities.",
            "fees": [
              {
                "fee_label": "Articles of Amendment filing fee",
                "amount": 30.00,
                "currency": "USD",
                "filing_method": "paper",
                "processing_speed": "standard",
                "processing_time_estimate": "5–7 business days.",
                "domestic_or_foreign": "domestic",
                "profit_or_nonprofit": "both",
                "applies_to_entity_subtype": "",
                "additional_components": [
                  {
                    "component_type": "publication_cost",
                    "amount": 45.00,
                    "basis": "per_filing",
                    "notes": "Estimated newspaper publication cost (varies by county)."
                  }
                ],
                "fee_notes": "Nebraska requires publication for domestic corporations only."
              }
            ]
          }
        ]
      },
      {
        "scenario_name": "Amendment of Certificate of Organization – LLC",
        "description": "Nebraska LLCs may amend RA/RO through Articles of Amendment. Publication is not required for LLC amendments.",
        "online_only": false,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Certificate of Amendment – Nebraska LLC",
            "applies_to_entities": ["domestic_llc", "foreign_llc"],
            "notes": "Registered agent must consent.",
            "fees": [
              {
                "fee_label": "LLC Amendment filing fee",
                "amount": 30.00,
                "currency": "USD",
                "filing_method": "paper",
                "processing_speed": "standard",
                "processing_time_estimate": "5–7 business days.",
                "domestic_or_foreign": "both",
                "profit_or_nonprofit": "both",
                "applies_to_entity_subtype": "llc",
                "additional_components": [],
                "fee_notes": "No publication required for LLC amendments."
              }
            ]
          }
        ]
      }
    ]
  },

  {
    "jurisdiction": "Nevada",
    "filing_type": "Amendment-Based RA/RO Change",
    "scenarios": [
      {
        "scenario_name": "Articles of Amendment – Corporations",
        "description": "Nevada corporations may amend Registered Agent or Registered Office in Articles of Amendment, but Nevada strongly prefers its dedicated agent change form. Fees in Nevada are significantly higher than other jurisdictions.",
        "online_only": false,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Articles of Amendment – Domestic Corporation",
            "applies_to_entities": ["domestic_corporation_for_profit", "domestic_corporation_nonprofit"],
            "notes": "May include RA/RO updates when combined with other corporate changes. Registered Agent must accept the appointment.",
            "fees": [
              {
                "fee_label": "Articles of Amendment – filing fee",
                "amount": 175.00,
                "currency": "USD",
                "filing_method": "paper",
                "processing_speed": "standard",
                "processing_time_estimate": "5–10 business days.",
                "domestic_or_foreign": "domestic",
                "profit_or_nonprofit": "both",
                "applies_to_entity_subtype": "",
                "additional_components": [
                  {
                    "component_type": "expedite_24_hour",
                    "amount": 125.00,
                    "basis": "per_filing",
                    "notes": "24-hour expedite"
                  },
                  {
                    "component_type": "expedite_same_day",
                    "amount": 500.00,
                    "basis": "per_filing",
                    "notes": "Same-day expedite"
                  },
                  {
                    "component_type": "expedite_2_hour",
                    "amount": 1000.00,
                    "basis": "per_filing",
                    "notes": "2-hour expedite"
                  },
                  {
                    "component_type": "expedite_1_hour",
                    "amount": 1250.00,
                    "basis": "per_filing",
                    "notes": "1-hour expedite"
                  }
                ],
                "fee_notes": "Nevada has the highest expedite tier costs in the U.S."
              }
            ]
          }
        ]
      },
      {
        "scenario_name": "Certificate of Amendment – LLC",
        "description": "Nevada LLCs may amend the Registered Agent and Registered Office within the Certificate of Amendment, although the state encourages use of dedicated change-of-agent filings.",
        "online_only": false,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Certificate of Amendment – Nevada LLC",
            "applies_to_entities": ["domestic_llc", "foreign_llc"],
            "notes": "Agent acceptance must be attached.",
            "fees": [
              {
                "fee_label": "LLC Amendment filing fee",
                "amount": 175.00,
                "currency": "USD",
                "filing_method": "paper",
                "processing_speed": "standard",
                "processing_time_estimate": "5–10 business days.",
                "domestic_or_foreign": "both",
                "profit_or_nonprofit": "both",
                "applies_to_entity_subtype": "llc",
                "additional_components": [
                  {
                    "component_type": "expedite_24_hour",
                    "amount": 125.00,
                    "basis": "per_filing",
                    "notes": "24-hour expedite"
                  },
                  {
                    "component_type": "expedite_same_day",
                    "amount": 500.00,
                    "basis": "per_filing",
                    "notes": "Same-day processing"
                  },
                  {
                    "component_type": "expedite_2_hour",
                    "amount": 1000.00,
                    "basis": "per_filing",
                    "notes": "2-hour expedite"
                  },
                  {
                    "component_type": "expedite_1_hour",
                    "amount": 1250.00,
                    "basis": "per_filing",
                    "notes": "1-hour expedite"
                  }
                ],
                "fee_notes": "Nevada expedite fees apply to LLC filings equally."
              }
            ]
          }
        ]
      }
    ]
  },

  {
    "jurisdiction": "New Hampshire",
    "filing_type": "Amendment-Based RA/RO Change",
    "scenarios": [
      {
        "scenario_name": "Articles of Amendment – Corporations",
        "description": "New Hampshire corporations may update Registered Office or Registered Agent through Articles of Amendment when combined with other charter changes. Dedicated RA/RO change filings also exist but amendments still qualify.",
        "online_only": false,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Articles of Amendment (Form 10)",
            "applies_to_entities": [
              "domestic_corporation_for_profit",
              "domestic_corporation_nonprofit"
            ],
            "notes": "Agent appointment acceptance required.",
            "fees": [
              {
                "fee_label": "Articles of Amendment – filing fee",
                "amount": 35.00,
                "currency": "USD",
                "filing_method": "paper",
                "processing_speed": "standard",
                "processing_time_estimate": "5–10 business days.",
                "domestic_or_foreign": "domestic",
                "profit_or_nonprofit": "both",
                "applies_to_entity_subtype": "",
                "additional_components": [],
                "fee_notes": ""
              }
            ]
          }
        ]
      },
      {
        "scenario_name": "Certificate of Amendment – LLC",
        "description": "New Hampshire LLCs may amend RA/RO in the Certificate of Amendment. A dedicated RA/RO form also exists, but this pathway is still valid.",
        "online_only": false,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Certificate of Amendment – LLC (Form LLC-2)",
            "applies_to_entities": ["domestic_llc", "foreign_llc"],
            "notes": "Registered agent must sign acceptance.",
            "fees": [
              {
                "fee_label": "LLC Certificate of Amendment – filing fee",
                "amount": 35.00,
                "currency": "USD",
                "filing_method": "paper",
                "processing_speed": "standard",
                "processing_time_estimate": "5–10 business days.",
                "domestic_or_foreign": "both",
                "profit_or_nonprofit": "both",
                "applies_to_entity_subtype": "llc",
                "additional_components": [],
                "fee_notes": ""
              }
            ]
          }
        ]
      }
    ]
  }
]
[
  {
    "jurisdiction": "New Jersey",
    "filing_type": "Amendment-Based RA/RO Change",
    "scenarios": [
      {
        "scenario_name": "Certificate of Amendment – Corporations",
        "description": "New Jersey allows corporations to update Registered Agent and Registered Office through the Certificate of Amendment, although the state prefers the separate RA/RO change filing. Online filing is dominant and required in most cases.",
        "online_only": true,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Certificate of Amendment – NJ Corporation (Online Filing)",
            "applies_to_entities": [
              "domestic_corporation_for_profit",
              "domestic_corporation_nonprofit",
              "foreign_corporation"
            ],
            "notes": "Registered Agent must consent electronically. NJ uses a unified online amendment workflow.",
            "fees": [
              {
                "fee_label": "Certificate of Amendment – corporations",
                "amount": 75.00,
                "currency": "USD",
                "filing_method": "online",
                "processing_speed": "standard",
                "processing_time_estimate": "Instant confirmation.",
                "domestic_or_foreign": "both",
                "profit_or_nonprofit": "both",
                "applies_to_entity_subtype": "corporation",
                "additional_components": [
                  {
                    "component_type": "technology_fee",
                    "amount": 3.00,
                    "basis": "per_filing",
                    "notes": "Online portal surcharge."
                  }
                ],
                "fee_notes": "NJ charges an online convenience fee for most filings."
              }
            ]
          }
        ]
      },
      {
        "scenario_name": "Certificate of Amendment – LLC",
        "description": "LLCs in New Jersey may amend Registered Agent and Registered Office through the Certificate of Amendment filed online.",
        "online_only": true,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Certificate of Amendment – NJ LLC (Online Filing)",
            "applies_to_entities": ["domestic_llc", "foreign_llc"],
            "notes": "Registered agent must consent through the electronic workflow.",
            "fees": [
              {
                "fee_label": "LLC Certificate of Amendment",
                "amount": 100.00,
                "currency": "USD",
                "filing_method": "online",
                "processing_speed": "standard",
                "processing_time_estimate": "Instant electronic filing.",
                "domestic_or_foreign": "both",
                "profit_or_nonprofit": "both",
                "applies_to_entity_subtype": "llc",
                "additional_components": [
                  {
                    "component_type": "technology_fee",
                    "amount": 3.00,
                    "basis": "per_filing",
                    "notes": "Portal surcharge."
                  }
                ],
                "fee_notes": ""
              }
            ]
          }
        ]
      }
    ]
  },

  {
    "jurisdiction": "New Mexico",
    "filing_type": "Amendment-Based RA/RO Change",
    "scenarios": [
      {
        "scenario_name": "Articles of Amendment – Corporations",
        "description": "Corporations may change Registered Agent and Registered Office information using Articles of Amendment. New Mexico still relies heavily on paper filings and requires notarization in many cases.",
        "online_only": false,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Articles of Amendment (Profit Corporation)",
            "applies_to_entities": ["domestic_corporation_for_profit"],
            "notes": "New RA must sign acceptance; notarization required.",
            "fees": [
              {
                "fee_label": "Articles of Amendment – profit corporation",
                "amount": 100.00,
                "currency": "USD",
                "filing_method": "mail",
                "processing_speed": "standard",
                "processing_time_estimate": "2–4 weeks.",
                "domestic_or_foreign": "domestic",
                "profit_or_nonprofit": "for_profit",
                "applies_to_entity_subtype": "",
                "additional_components": [],
                "fee_notes": "No online filing available."
              }
            ]
          },
          {
            "form_name": "Articles of Amendment (Nonprofit Corporation)",
            "applies_to_entities": ["domestic_corporation_nonprofit"],
            "notes": "Agent must consent; notarization required.",
            "fees": [
              {
                "fee_label": "Articles of Amendment – nonprofit corporation",
                "amount": 25.00,
                "currency": "USD",
                "filing_method": "mail",
                "processing_speed": "standard",
                "processing_time_estimate": "2–4 weeks.",
                "domestic_or_foreign": "domestic",
                "profit_or_nonprofit": "nonprofit",
                "applies_to_entity_subtype": "",
                "additional_components": [],
                "fee_notes": ""
              }
            ]
          }
        ]
      },
      {
        "scenario_name": "Articles of Amendment – LLC",
        "description": "LLCs in New Mexico may use Articles of Amendment to update Registered Agent/Office. Paper-only filing.",
        "online_only": false,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Articles of Amendment – New Mexico LLC",
            "applies_to_entities": ["domestic_llc", "foreign_llc"],
            "notes": "Agent acceptance required; notarization required.",
            "fees": [
              {
                "fee_label": "LLC Amendment filing fee",
                "amount": 50.00,
                "currency": "USD",
                "filing_method": "mail",
                "processing_speed": "standard",
                "processing_time_estimate": "2–4 weeks.",
                "domestic_or_foreign": "both",
                "profit_or_nonprofit": "both",
                "applies_to_entity_subtype": "llc",
                "additional_components": [],
                "fee_notes": "No online filing option."
              }
            ]
          }
        ]
      }
    ]
  },

  {
    "jurisdiction": "New York",
    "filing_type": "Amendment-Based RA/RO Change",
    "scenarios": [
      {
        "scenario_name": "Certificate of Amendment – Corporations",
        "description": "New York permits corporations to change Registered Office (the county) in a Certificate of Amendment, but Registered Agent changes typically require the designated RA/RO form. NY does not maintain street addresses for RO.",
        "online_only": false,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Certificate of Amendment of Certificate of Incorporation (Form DOS-1554-f)",
            "applies_to_entities": ["domestic_corporation_for_profit", "domestic_corporation_nonprofit"],
            "notes": "Only the county of the Registered Office may be changed; Registered Agent appointment requires separate form.",
            "fees": [
              {
                "fee_label": "Certificate of Amendment – corporation",
                "amount": 60.00,
                "currency": "USD",
                "filing_method": "mail",
                "processing_speed": "standard",
                "processing_time_estimate": "4–6 weeks standard; expedited available.",
                "domestic_or_foreign": "domestic",
                "profit_or_nonprofit": "both",
                "applies_to_entity_subtype": "",
                "additional_components": [
                  {
                    "component_type": "expedite_24_hour",
                    "amount": 25.00,
                    "basis": "per_filing",
                    "notes": "24-hour expedite"
                  },
                  {
                    "component_type": "expedite_same_day",
                    "amount": 75.00,
                    "basis": "per_filing",
                    "notes": "Same-day expedite"
                  },
                  {
                    "component_type": "expedite_2_hour",
                    "amount": 150.00,
                    "basis": "per_filing",
                    "notes": "2-hour processing"
                  }
                ],
                "fee_notes": "Expedite fees apply per filing."
              }
            ]
          }
        ]
      },
      {
        "scenario_name": "Articles of Amendment – LLC",
        "description": "New York LLCs may change the county of the Registered Office via Articles of Amendment. Registered Agents are optional in NY, and RA appointment changes require separate filings.",
        "online_only": false,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Articles of Amendment – LLC (Form DOS-1361-f)",
            "applies_to_entities": ["domestic_llc"],
            "notes": "Only county of RO may be changed; RA appointment handled separately.",
            "fees": [
              {
                "fee_label": "LLC Amendment filing fee",
                "amount": 60.00,
                "currency": "USD",
                "filing_method": "mail",
                "processing_speed": "standard",
                "processing_time_estimate": "4–6 weeks standard; expedited available.",
                "domestic_or_foreign": "domestic",
                "profit_or_nonprofit": "both",
                "applies_to_entity_subtype": "domestic_llc",
                "additional_components": [
                  {
                    "component_type": "expedite_24_hour",
                    "amount": 25.00,
                    "basis": "per_filing",
                    "notes": "24-hour expedite"
                  },
                  {
                    "component_type": "expedite_same_day",
                    "amount": 75.00,
                    "basis": "per_filing",
                    "notes": "Same-day expedite"
                  },
                  {
                    "component_type": "expedite_2_hour",
                    "amount": 150.00,
                    "basis": "per_filing",
                    "notes": "2-hour expedite"
                  }
                ],
                "fee_notes": ""
              }
            ]
          }
        ]
      }
    ]
  },

  {
    "jurisdiction": "North Carolina",
    "filing_type": "Amendment-Based RA/RO Change",
    "scenarios": [
      {
        "scenario_name": "Articles of Amendment – Corporations",
        "description": "North Carolina allows corporations to update Registered Office address in Articles of Amendment. Registered Agent changes require the dedicated RA/RO form, not amendment.",
        "online_only": false,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Articles of Amendment – NC Corporation (Form B-02)",
            "applies_to_entities": [
              "domestic_corporation_for_profit",
              "domestic_corporation_nonprofit"
            ],
            "notes": "Only RO may be changed. RA changes not permitted through amendment.",
            "fees": [
              {
                "fee_label": "Articles of Amendment filing fee",
                "amount": 50.00,
                "currency": "USD",
                "filing_method": "mail",
                "processing_speed": "standard",
                "processing_time_estimate": "10–15 business days.",
                "domestic_or_foreign": "domestic",
                "profit_or_nonprofit": "both",
                "applies_to_entity_subtype": "",
                "additional_components": [
                  {
                    "component_type": "expedite_same_day",
                    "amount": 200.00,
                    "basis": "per_filing",
                    "notes": "Same-day expedite"
                  },
                  {
                    "component_type": "expedite_24_hour",
                    "amount": 100.00,
                    "basis": "per_filing",
                    "notes": "24-hour expedite"
                  }
                ],
                "fee_notes": "NC expedite services are optional."
              }
            ]
          }
        ]
      },
      {
        "scenario_name": "Articles of Amendment – LLC",
        "description": "LLCs in North Carolina may amend Registered Office only; Registered Agent changes must use the mandated agent change form.",
        "online_only": false,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Articles of Amendment – NC LLC (Form L-17)",
            "applies_to_entities": ["domestic_llc", "foreign_llc"],
            "notes": "Registered Agent cannot be changed via amendment; only RO address changes allowed.",
            "fees": [
              {
                "fee_label": "LLC Amendment filing fee",
                "amount": 50.00,
                "currency": "USD",
                "filing_method": "mail",
                "processing_speed": "standard",
                "processing_time_estimate": "10–15 business days.",
                "domestic_or_foreign": "both",
                "profit_or_nonprofit": "both",
                "applies_to_entity_subtype": "llc",
                "additional_components": [
                  {
                    "component_type": "expedite_same_day",
                    "amount": 200.00,
                    "basis": "per_filing",
                    "notes": "Optional same-day expedite"
                  },
                  {
                    "component_type": "expedite_24_hour",
                    "amount": 100.00,
                    "basis": "per_filing",
                    "notes": "Optional 24-hour expedite"
                  }
                ],
                "fee_notes": ""
              }
            ]
          }
        ]
      }
    ]
  },

  {
    "jurisdiction": "North Dakota",
    "filing_type": "Amendment-Based RA/RO Change",
    "scenarios": [
      {
        "scenario_name": "Amendment – Corporations",
        "description": "North Dakota allows changes to Registered Office in Articles of Amendment, but Registered Agent changes must be done using the dedicated RA/RO form.",
        "online_only": true,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Articles of Amendment – ND Corporation (Online)",
            "applies_to_entities": [
              "domestic_corporation_for_profit",
              "domestic_corporation_nonprofit",
              "foreign_corporation"
            ],
            "notes": "Registered Agent cannot be changed by amendment; only RO address is permitted.",
            "fees": [
              {
                "fee_label": "Articles of Amendment filing fee",
                "amount": 40.00,
                "currency": "USD",
                "filing_method": "online",
                "processing_speed": "standard",
                "processing_time_estimate": "Immediate acceptance.",
                "domestic_or_foreign": "both",
                "profit_or_nonprofit": "both",
                "applies_to_entity_subtype": "corporation",
                "additional_components": [],
                "fee_notes": "ND is almost entirely online."
              }
            ]
          }
        ]
      },
      {
        "scenario_name": "Amendment – LLC",
        "description": "North Dakota LLCs may amend Registered Office in Articles of Amendment. Registered Agent changes must use ND’s dedicated form.",
        "online_only": true,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Articles of Amendment – ND LLC (Online)",
            "applies_to_entities": ["domestic_llc", "foreign_llc"],
            "notes": "RA changes not allowed by amendment; RO may be updated.",
            "fees": [
              {
                "fee_label": "LLC Amendment filing fee",
                "amount": 50.00,
                "currency": "USD",
                "filing_method": "online",
                "processing_speed": "standard",
                "processing_time_estimate": "Immediate confirmation.",
                "domestic_or_foreign": "both",
                "profit_or_nonprofit": "both",
                "applies_to_entity_subtype": "llc",
                "additional_components": [],
                "fee_notes": ""
              }
            ]
          }
        ]
      }
    ]
  }
]
[
  {
    "jurisdiction": "Ohio",
    "filing_type": "Amendment-Based RA/RO Change",
    "scenarios": [
      {
        "scenario_name": "Amended Articles – Corporations",
        "description": "Ohio corporations may amend the Registered Agent and/or Registered Office through the Amended Articles filing. Ohio’s online system (Ohio Business Central) is the dominant filing method.",
        "online_only": true,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Amended Articles (Form 540)",
            "applies_to_entities": [
              "domestic_corporation_for_profit",
              "domestic_corporation_nonprofit",
              "foreign_corporation"
            ],
            "notes": "Agent must consent via statutory form or online acceptance.",
            "fees": [
              {
                "fee_label": "Amended Articles – corporate filing",
                "amount": 50.00,
                "currency": "USD",
                "filing_method": "online",
                "processing_speed": "standard",
                "processing_time_estimate": "1–2 business days.",
                "domestic_or_foreign": "both",
                "profit_or_nonprofit": "both",
                "applies_to_entity_subtype": "corporation",
                "additional_components": [],
                "fee_notes": "No expedite option available."
              }
            ]
          }
        ]
      },
      {
        "scenario_name": "Amended Articles – LLC",
        "description": "Ohio LLCs may change Registered Agent and Registered Office using Amended Articles.",
        "online_only": true,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Amended Articles – LLC (Form 544)",
            "applies_to_entities": ["domestic_llc", "foreign_llc"],
            "notes": "Agent consent required; filing is through Ohio Business Central.",
            "fees": [
              {
                "fee_label": "LLC Amendment filing fee",
                "amount": 50.00,
                "currency": "USD",
                "filing_method": "online",
                "processing_speed": "standard",
                "processing_time_estimate": "1–2 business days.",
                "domestic_or_foreign": "both",
                "profit_or_nonprofit": "both",
                "applies_to_entity_subtype": "llc",
                "additional_components": [],
                "fee_notes": "Foreign LLCs have identical fee."
              }
            ]
          }
        ]
      }
    ]
  },

  {
    "jurisdiction": "Oklahoma",
    "filing_type": "Amendment-Based RA/RO Change",
    "scenarios": [
      {
        "scenario_name": "Amended Certificate / Articles – Corporations",
        "description": "Corporations may amend Registered Office and Registered Agent through Amended Certificate filings. Oklahoma allows both paper and online filings.",
        "online_only": false,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Amended Certificate of Incorporation (Domestic Corporation)",
            "applies_to_entities": ["domestic_corporation_for_profit", "domestic_corporation_nonprofit"],
            "notes": "Agent must consent. RO and RA can both be amended.",
            "fees": [
              {
                "fee_label": "Corporate Amendment filing fee",
                "amount": 50.00,
                "currency": "USD",
                "filing_method": "paper",
                "processing_speed": "standard",
                "processing_time_estimate": "7–10 business days.",
                "domestic_or_foreign": "domestic",
                "profit_or_nonprofit": "both",
                "applies_to_entity_subtype": "",
                "additional_components": [],
                "fee_notes": ""
              },
              {
                "fee_label": "Corporate Amendment – online",
                "amount": 25.00,
                "currency": "USD",
                "filing_method": "online",
                "processing_speed": "standard",
                "processing_time_estimate": "Immediate confirmation.",
                "domestic_or_foreign": "domestic",
                "profit_or_nonprofit": "both",
                "applies_to_entity_subtype": "",
                "additional_components": [],
                "fee_notes": "Oklahoma offers reduced fees online."
              }
            ]
          }
        ]
      },
      {
        "scenario_name": "Amended Articles – LLC",
        "description": "LLCs may file Articles of Amendment to change Registered Agent and/or Registered Office.",
        "online_only": false,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Articles of Amendment – LLC",
            "applies_to_entities": ["domestic_llc", "foreign_llc"],
            "notes": "Agent consent required.",
            "fees": [
              {
                "fee_label": "LLC Amendment (paper)",
                "amount": 50.00,
                "currency": "USD",
                "filing_method": "paper",
                "processing_speed": "standard",
                "processing_time_estimate": "7–10 business days.",
                "domestic_or_foreign": "both",
                "profit_or_nonprofit": "both",
                "applies_to_entity_subtype": "llc",
                "additional_components": []
              },
              {
                "fee_label": "LLC Amendment (online)",
                "amount": 25.00,
                "currency": "USD",
                "filing_method": "online",
                "processing_speed": "standard",
                "processing_time_estimate": "Same-day processing.",
                "domestic_or_foreign": "both",
                "profit_or_nonprofit": "both",
                "applies_to_entity_subtype": "",
                "additional_components": [],
                "fee_notes": "Online filing discounted."
              }
            ]
          }
        ]
      }
    ]
  },

  {
    "jurisdiction": "Oregon",
    "filing_type": "Amendment-Based RA/RO Change",
    "scenarios": [
      {
        "scenario_name": "Articles of Amendment – Corporations",
        "description": "Oregon permits corporations to change Registered Agent and/or Registered Office using Articles of Amendment, but most RA/RO changes occur in annual reports. Oregon uses online filings almost exclusively.",
        "online_only": true,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Articles of Amendment – Oregon Corporation (Online Filing)",
            "applies_to_entities": [
              "domestic_corporation_for_profit",
              "domestic_corporation_nonprofit",
              "foreign_corporation"
            ],
            "notes": "Agent must provide written consent retained by corporation.",
            "fees": [
              {
                "fee_label": "Articles of Amendment – corporate",
                "amount": 100.00,
                "currency": "USD",
                "filing_method": "online",
                "processing_speed": "standard",
                "processing_time_estimate": "Immediate.",
                "domestic_or_foreign": "both",
                "profit_or_nonprofit": "both",
                "additional_components": [],
                "fee_notes": ""
              }
            ]
          }
        ]
      },
      {
        "scenario_name": "Articles of Amendment – LLC",
        "description": "Oregon LLCs may change Registered Agent and Registered Office through Articles of Amendment. Online-only process.",
        "online_only": true,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Articles of Amendment – Oregon LLC (Online Filing)",
            "applies_to_entities": ["domestic_llc", "foreign_llc"],
            "notes": "Agent consent required but not submitted.",
            "fees": [
              {
                "fee_label": "LLC Amendment filing fee",
                "amount": 100.00,
                "currency": "USD",
                "filing_method": "online",
                "processing_speed": "standard",
                "processing_time_estimate": "Immediate confirmation.",
                "domestic_or_foreign": "both",
                "profit_or_nonprofit": "both",
                "additional_components": [],
                "fee_notes": ""
              }
            ]
          }
        ]
      }
    ]
  },

  {
    "jurisdiction": "Pennsylvania",
    "filing_type": "Amendment-Based RA/RO Change",
    "scenarios": [
      {
        "scenario_name": "Articles of Amendment – Corporations",
        "description": "Pennsylvania allows corporations to change the Registered Office address via Articles of Amendment. Registered Agents are optional in PA; RA changes are handled on specialized forms.",
        "online_only": false,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Articles of Amendment – Domestic Corporation (DSCB:15-1915)",
            "applies_to_entities": ["domestic_corporation_for_profit", "domestic_corporation_nonprofit"],
            "notes": "May amend RO; RA not universally required in PA.",
            "fees": [
              {
                "fee_label": "Corporate Amendment filing fee",
                "amount": 70.00,
                "currency": "USD",
                "filing_method": "paper",
                "processing_speed": "standard",
                "processing_time_estimate": "15–20 business days.",
                "domestic_or_foreign": "domestic",
                "profit_or_nonprofit": "both",
                "additional_components": []
              }
            ]
          }
        ]
      },
      {
        "scenario_name": "Restated Certificate / Amendment – LLC",
        "description": "LLCs may amend Registered Office address through the Certificate of Amendment. PA does not require Registered Agents generally.",
        "online_only": false,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Certificate of Amendment – LLC (DSCB:15-8822)",
            "applies_to_entities": ["domestic_llc", "foreign_llc"],
            "notes": "Only RO address may be changed.",
            "fees": [
              {
                "fee_label": "LLC Amendment filing fee",
                "amount": 70.00,
                "currency": "USD",
                "filing_method": "paper",
                "processing_speed": "standard",
                "processing_time_estimate": "15–20 business days.",
                "domestic_or_foreign": "both",
                "profit_or_nonprofit": "both",
                "additional_components": []
              }
            ]
          }
        ]
      }
    ]
  },

  {
    "jurisdiction": "Rhode Island",
    "filing_type": "Amendment-Based RA/RO Change",
    "scenarios": [
      {
        "scenario_name": "Articles of Amendment – Corporations",
        "description": "Corporations may amend Registered Office and Registered Agent through Articles of Amendment. RI strongly prefers online filings.",
        "online_only": true,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Articles of Amendment – Domestic Corporation (Online)",
            "applies_to_entities": [
              "domestic_corporation_for_profit",
              "domestic_corporation_nonprofit"
            ],
            "notes": "Registered Agent must consent electronically.",
            "fees": [
              {
                "fee_label": "Corporate Amendment filing fee",
                "amount": 50.00,
                "currency": "USD",
                "filing_method": "online",
                "processing_speed": "standard",
                "processing_time_estimate": "Immediate filing.",
                "domestic_or_foreign": "domestic",
                "profit_or_nonprofit": "both",
                "additional_components": []
              }
            ]
          }
        ]
      },
      {
        "scenario_name": "Articles of Amendment – LLC",
        "description": "LLCs may amend Registered Agent and/or Registered Office through the Amendment to Articles of Organization.",
        "online_only": true,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Amendment to Articles of Organization – LLC (Online)",
            "applies_to_entities": ["domestic_llc", "foreign_llc"],
            "notes": "",
            "fees": [
              {
                "fee_label": "LLC Amendment filing fee",
                "amount": 50.00,
                "currency": "USD",
                "filing_method": "online",
                "processing_speed": "standard",
                "processing_time_estimate": "Immediate acceptance.",
                "domestic_or_foreign": "both",
                "profit_or_nonprofit": "both",
                "additional_components": []
              }
            ]
          }
        ]
      }
    ]
  },

  {
    "jurisdiction": "South Carolina",
    "filing_type": "Amendment-Based RA/RO Change",
    "scenarios": [
      {
        "scenario_name": "Articles of Amendment – Corporations",
        "description": "South Carolina allows corporations to change Registered Office and Registered Agent via Articles of Amendment when combined with other changes. Dedicated RA/RO forms exist but amendment remains a valid path.",
        "online_only": false,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Articles of Amendment – Profit Corporation (Form AMEND-ART)",
            "applies_to_entities": ["domestic_corporation_for_profit"],
            "notes": "Agent must consent in writing.",
            "fees": [
              {
                "fee_label": "Articles of Amendment filing fee",
                "amount": 110.00,
                "currency": "USD",
                "filing_method": "mail",
                "processing_speed": "standard",
                "processing_time_estimate": "7–10 business days.",
                "domestic_or_foreign": "domestic",
                "profit_or_nonprofit": "for_profit",
                "additional_components": []
              }
            ]
          },
          {
            "form_name": "Articles of Amendment – Nonprofit Corporation (Form AMEND-NP)",
            "applies_to_entities": ["domestic_corporation_nonprofit"],
            "notes": "",
            "fees": [
              {
                "fee_label": "Nonprofit Amendment filing fee",
                "amount": 10.00,
                "currency": "USD",
                "filing_method": "mail",
                "processing_speed": "standard",
                "processing_time_estimate": "7–10 days.",
                "domestic_or_foreign": "domestic",
                "profit_or_nonprofit": "nonprofit",
                "additional_components": []
              }
            ]
          }
        ]
      },
      {
        "scenario_name": "Articles of Amendment – LLC",
        "description": "LLCs in South Carolina may amend Registered Agent and Registered Office using Articles of Amendment.",
        "online_only": false,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Articles of Amendment – South Carolina LLC",
            "applies_to_entities": ["domestic_llc", "foreign_llc"],
            "notes": "",
            "fees": [
              {
                "fee_label": "LLC Amendment filing fee",
                "amount": 110.00,
                "currency": "USD",
                "filing_method": "mail",
                "processing_speed": "standard",
                "processing_time_estimate": "7–10 days.",
                "domestic_or_foreign": "both",
                "profit_or_nonprofit": "both",
                "additional_components": []
              }
            ]
          }
        ]
      }
    ]
  }
]
[
  {
    "jurisdiction": "South Dakota",
    "filing_type": "Amendment-Based RA/RO Change",
    "scenarios": [
      {
        "scenario_name": "Articles of Amendment – Corporations",
        "description": "South Dakota corporations may amend Registered Agent and/or Registered Office using Articles of Amendment. Paper and online filings are both allowed.",
        "online_only": false,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Articles of Amendment – Domestic Business Corporation",
            "applies_to_entities": ["domestic_corporation_for_profit"],
            "notes": "Agent consent must be included.",
            "fees": [
              {
                "fee_label": "Corporate Amendment (online)",
                "amount": 60.00,
                "currency": "USD",
                "filing_method": "online",
                "processing_speed": "standard",
                "processing_time_estimate": "Immediate online acceptance.",
                "domestic_or_foreign": "domestic",
                "profit_or_nonprofit": "for_profit",
                "applies_to_entity_subtype": "",
                "additional_components": []
              },
              {
                "fee_label": "Corporate Amendment (paper)",
                "amount": 85.00,
                "currency": "USD",
                "filing_method": "mail",
                "processing_speed": "standard",
                "processing_time_estimate": "3–5 business days.",
                "domestic_or_foreign": "domestic",
                "profit_or_nonprofit": "for_profit",
                "additional_components": []
              }
            ]
          },
          {
            "form_name": "Articles of Amendment – Nonprofit Corporation",
            "applies_to_entities": ["domestic_corporation_nonprofit"],
            "notes": "",
            "fees": [
              {
                "fee_label": "Nonprofit Amendment (online)",
                "amount": 25.00,
                "currency": "USD",
                "filing_method": "online",
                "processing_speed": "standard",
                "processing_time_estimate": "Immediate.",
                "domestic_or_foreign": "domestic",
                "profit_or_nonprofit": "nonprofit",
                "additional_components": []
              },
              {
                "fee_label": "Nonprofit Amendment (paper)",
                "amount": 45.00,
                "currency": "USD",
                "filing_method": "mail",
                "processing_speed": "standard",
                "processing_time_estimate": "3–5 business days.",
                "domestic_or_foreign": "domestic",
                "profit_or_nonprofit": "nonprofit",
                "additional_components": []
              }
            ]
          }
        ]
      },
      {
        "scenario_name": "Articles of Amendment – LLC",
        "description": "South Dakota LLCs may amend Registered Agent and Office using Articles of Amendment.",
        "online_only": false,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Articles of Amendment – South Dakota LLC",
            "applies_to_entities": ["domestic_llc", "foreign_llc"],
            "notes": "Agent consent required.",
            "fees": [
              {
                "fee_label": "LLC Amendment (online)",
                "amount": 60.00,
                "currency": "USD",
                "filing_method": "online",
                "processing_speed": "standard",
                "processing_time_estimate": "Immediate online approval.",
                "domestic_or_foreign": "both",
                "profit_or_nonprofit": "both",
                "additional_components": []
              },
              {
                "fee_label": "LLC Amendment (paper)",
                "amount": 85.00,
                "currency": "USD",
                "filing_method": "mail",
                "processing_speed": "standard",
                "processing_time_estimate": "3–5 business days.",
                "domestic_or_foreign": "both",
                "profit_or_nonprofit": "both",
                "additional_components": []
              }
            ]
          }
        ]
      }
    ]
  },

  {
    "jurisdiction": "Tennessee",
    "filing_type": "Amendment-Based RA/RO Change",
    "scenarios": [
      {
        "scenario_name": "Articles of Amendment – Corporations",
        "description": "Tennessee allows corporations to amend RA/RO in their Articles of Amendment. Tennessee uses differentiated fees for profit and nonprofit entities.",
        "online_only": false,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Articles of Amendment – For-Profit Corporation",
            "applies_to_entities": ["domestic_corporation_for_profit"],
            "notes": "Agent change allowed when accompanied by agent consent.",
            "fees": [
              {
                "fee_label": "Corporate Amendment filing fee (for-profit)",
                "amount": 20.00,
                "currency": "USD",
                "filing_method": "mail",
                "processing_speed": "standard",
                "processing_time_estimate": "5–10 business days.",
                "domestic_or_foreign": "domestic",
                "profit_or_nonprofit": "for_profit",
                "additional_components": []
              }
            ]
          },
          {
            "form_name": "Articles of Amendment – Nonprofit Corporation",
            "applies_to_entities": ["domestic_corporation_nonprofit"],
            "notes": "",
            "fees": [
              {
                "fee_label": "Nonprofit Amendment filing fee",
                "amount": 20.00,
                "currency": "USD",
                "filing_method": "mail",
                "processing_speed": "standard",
                "processing_time_estimate": "5–10 business days.",
                "domestic_or_foreign": "domestic",
                "profit_or_nonprofit": "nonprofit",
                "additional_components": []
              }
            ]
          }
        ]
      },
      {
        "scenario_name": "Articles of Amendment – LLC",
        "description": "Tennessee LLCs use Articles of Amendment to change Registered Agent and/or Office.",
        "online_only": false,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Articles of Amendment – Tennessee LLC",
            "applies_to_entities": ["domestic_llc", "foreign_llc"],
            "notes": "",
            "fees": [
              {
                "fee_label": "LLC Amendment fee",
                "amount": 20.00,
                "currency": "USD",
                "filing_method": "mail",
                "processing_speed": "standard",
                "processing_time_estimate": "5–10 business days.",
                "domestic_or_foreign": "both",
                "profit_or_nonprofit": "both",
                "additional_components": []
              }
            ]
          }
        ]
      }
    ]
  },

  {
    "jurisdiction": "Texas",
    "filing_type": "Amendment-Based RA/RO Change",
    "scenarios": [
      {
        "scenario_name": "Certificate of Amendment – Corporations",
        "description": "Texas permits RA/RO changes in a Certificate of Amendment, though Texas also maintains a dedicated Statement of Change form. Texas uses Form 424 for amendments.",
        "online_only": false,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Certificate of Amendment (Form 424)",
            "applies_to_entities": [
              "domestic_corporation_for_profit",
              "domestic_corporation_nonprofit",
              "domestic_professional_corporation"
            ],
            "notes": "Agent consent required on Form 401-A.",
            "fees": [
              {
                "fee_label": "Certificate of Amendment – for-profit corporation",
                "amount": 150.00,
                "currency": "USD",
                "filing_method": "paper",
                "processing_speed": "standard",
                "processing_time_estimate": "5–7 business days.",
                "domestic_or_foreign": "domestic",
                "profit_or_nonprofit": "for_profit",
                "additional_components": []
              },
              {
                "fee_label": "Certificate of Amendment – nonprofit corporation",
                "amount": 25.00,
                "currency": "USD",
                "filing_method": "paper",
                "processing_speed": "standard",
                "processing_time_estimate": "5–7 business days.",
                "domestic_or_foreign": "domestic",
                "profit_or_nonprofit": "nonprofit",
                "additional_components": []
              }
            ]
          }
        ]
      },
      {
        "scenario_name": "Certificate of Amendment – LLC",
        "description": "Texas LLCs may update RA/RO via Certificate of Amendment (Form 424).",
        "online_only": false,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Certificate of Amendment – Texas LLC (Form 424)",
            "applies_to_entities": ["domestic_llc", "foreign_llc"],
            "notes": "Agent must sign consent (Form 401-A).",
            "fees": [
              {
                "fee_label": "LLC Amendment filing fee",
                "amount": 150.00,
                "currency": "USD",
                "filing_method": "paper",
                "processing_speed": "standard",
                "processing_time_estimate": "5–7 business days.",
                "domestic_or_foreign": "both",
                "profit_or_nonprofit": "both",
                "applies_to_entity_subtype": "llc",
                "additional_components": []
              }
            ]
          }
        ]
      }
    ]
  },

  {
    "jurisdiction": "Utah",
    "filing_type": "Amendment-Based RA/RO Change",
    "scenarios": [
      {
        "scenario_name": "Articles of Amendment – Corporations",
        "description": "Utah allows corporations to amend RA/RO via Articles of Amendment, filed online in most cases.",
        "online_only": true,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Articles of Amendment – Utah Corporation (Online Filing Only)",
            "applies_to_entities": [
              "domestic_corporation_for_profit",
              "domestic_corporation_nonprofit",
              "foreign_corporation"
            ],
            "notes": "",
            "fees": [
              {
                "fee_label": "Corporate Amendment fee",
                "amount": 37.00,
                "currency": "USD",
                "filing_method": "online",
                "processing_speed": "standard",
                "processing_time_estimate": "Immediate.",
                "domestic_or_foreign": "both",
                "profit_or_nonprofit": "both",
                "additional_components": []
              }
            ]
          }
        ]
      },
      {
        "scenario_name": "Certificate of Amendment – LLC",
        "description": "Utah LLCs amend RA/RO using the Certificate of Amendment filed online.",
        "online_only": true,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Certificate of Amendment – Utah LLC (Online)",
            "applies_to_entities": ["domestic_llc", "foreign_llc"],
            "notes": "",
            "fees": [
              {
                "fee_label": "LLC Amendment fee",
                "amount": 37.00,
                "currency": "USD",
                "filing_method": "online",
                "processing_speed": "standard",
                "processing_time_estimate": "Immediate.",
                "domestic_or_foreign": "both",
                "additional_components": []
              }
            ]
          }
        ]
      }
    ]
  },

  {
    "jurisdiction": "Vermont",
    "filing_type": "Amendment-Based RA/RO Change",
    "scenarios": [
      {
        "scenario_name": "Articles of Amendment – Corporations",
        "description": "Vermont allows corporations to amend RA/RO via Articles of Amendment, primarily filed online.",
        "online_only": true,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Articles of Amendment – Vermont Corporation (Online)",
            "applies_to_entities": [
              "domestic_corporation_for_profit",
              "domestic_corporation_nonprofit"
            ],
            "notes": "",
            "fees": [
              {
                "fee_label": "Corporate Amendment fee",
                "amount": 25.00,
                "currency": "USD",
                "filing_method": "online",
                "processing_speed": "standard",
                "processing_time_estimate": "Immediate confirmation.",
                "domestic_or_foreign": "domestic",
                "profit_or_nonprofit": "both",
                "additional_components": []
              }
            ]
          }
        ]
      },
      {
        "scenario_name": "Articles of Amendment – LLC",
        "description": "Vermont LLCs may change RA/RO through Articles of Amendment.",
        "online_only": true,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Articles of Amendment – Vermont LLC (Online)",
            "applies_to_entities": ["domestic_llc", "foreign_llc"],
            "notes": "",
            "fees": [
              {
                "fee_label": "LLC Amendment fee",
                "amount": 25.00,
                "currency": "USD",
                "filing_method": "online",
                "processing_speed": "standard",
                "processing_time_estimate": "Immediate filing.",
                "domestic_or_foreign": "both",
                "applies_to_entity_subtype": "llc",
                "additional_components": []
              }
            ]
          }
        ]
      }
    ]
  },

  {
    "jurisdiction": "Virginia",
    "filing_type": "Amendment-Based RA/RO Change",
    "scenarios": [
      {
        "scenario_name": "Articles of Amendment – Corporations",
        "description": "Virginia allows RA/RO changes via Articles of Amendment, although dedicated RA/RO forms also exist. All filings are online via SCC eFile.",
        "online_only": true,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Articles of Amendment – Virginia Corporation (Online)",
            "applies_to_entities": [
              "domestic_corporation_for_profit",
              "domestic_corporation_nonprofit"
            ],
            "notes": "",
            "fees": [
              {
                "fee_label": "Corporate Amendment fee",
                "amount": 25.00,
                "currency": "USD",
                "filing_method": "online",
                "processing_speed": "standard",
                "processing_time_estimate": "Immediate acceptance.",
                "domestic_or_foreign": "domestic",
                "profit_or_nonprofit": "both",
                "additional_components": []
              }
            ]
          }
        ]
      },
      {
        "scenario_name": "Articles of Amendment – LLC",
        "description": "Virginia LLCs may change RA/RO by filing Articles of Amendment online.",
        "online_only": true,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Articles of Amendment – Virginia LLC (Online)",
            "applies_to_entities": ["domestic_llc", "foreign_llc"],
            "notes": "",
            "fees": [
              {
                "fee_label": "LLC Amendment fee",
                "amount": 25.00,
                "currency": "USD",
                "filing_method": "online",
                "processing_speed": "standard",
                "processing_time_estimate": "Immediate acceptance.",
                "domestic_or_foreign": "both",
                "additional_components": []
              }
            ]
          }
        ]
      }
    ]
  },

  {
    "jurisdiction": "Washington",
    "filing_type": "Amendment-Based RA/RO Change",
    "scenarios": [
      {
        "scenario_name": "Amendment – Corporations",
        "description": "Washington allows RA/RO changes via Articles of Amendment or in the Annual Report (not included unless RA/RO changes are explicitly allowed, which they are).",
        "online_only": true,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Articles of Amendment – Washington Corporation (Online)",
            "applies_to_entities": ["domestic_corporation_for_profit", "domestic_corporation_nonprofit"],
            "notes": "",
            "fees": [
              {
                "fee_label": "Corporate Amendment fee",
                "amount": 30.00,
                "currency": "USD",
                "filing_method": "online",
                "processing_speed": "standard",
                "processing_time_estimate": "Instant processing.",
                "domestic_or_foreign": "domestic",
                "additional_components": []
              }
            ]
          },
          {
            "form_name": "Annual Report (Allows RA/RO Change)",
            "applies_to_entities": [
              "domestic_corporation_for_profit",
              "domestic_corporation_nonprofit",
              "domestic_llc",
              "foreign_llc",
              "foreign_corporation"
            ],
            "notes": "Annual report explicitly supports RA/RO changes.",
            "fees": [
              {
                "fee_label": "Annual Report – corporations",
                "amount": 60.00,
                "currency": "USD",
                "filing_method": "online",
                "processing_speed": "standard",
                "processing_time_estimate": "Immediate.",
                "domestic_or_foreign": "both",
                "profit_or_nonprofit": "both",
                "additional_components": []
              },
              {
                "fee_label": "Annual Report – LLCs",
                "amount": 30.00,
                "currency": "USD",
                "filing_method": "online",
                "processing_speed": "standard",
                "processing_time_estimate": "Immediate.",
                "domestic_or_foreign": "both",
                "profit_or_nonprofit": "both",
                "additional_components": []
              }
            ]
          }
        ]
      }
    ]
  },

  {
    "jurisdiction": "West Virginia",
    "filing_type": "Amendment-Based RA/RO Change",
    "scenarios": [
      {
        "scenario_name": "Amendment Filing – Corporations & LLCs",
        "description": "West Virginia uses the Business4WV online portal for amendments, including RA/RO changes. WV is online-only.",
        "online_only": true,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Business Amendment Filing (Online)",
            "applies_to_entities": [
              "domestic_corporation_for_profit",
              "domestic_corporation_nonprofit",
              "foreign_corporation",
              "domestic_llc",
              "foreign_llc"
            ],
            "notes": "Unified amendment process for all entity types.",
            "fees": [
              {
                "fee_label": "Amendment filing fee",
                "amount": 25.00,
                "currency": "USD",
                "filing_method": "online",
                "processing_speed": "standard",
                "processing_time_estimate": "Immediate confirmation.",
                "domestic_or_foreign": "both",
                "profit_or_nonprofit": "both",
                "additional_components": []
              }
            ]
          }
        ]
      }
    ]
  },

  {
    "jurisdiction": "Wisconsin",
    "filing_type": "Amendment-Based RA/RO Change",
    "scenarios": [
      {
        "scenario_name": "Articles of Amendment – Corporations",
        "description": "Wisconsin allows RA/RO changes in Articles of Amendment, although the state strongly prefers the dedicated RA/RO form. Online filing is available.",
        "online_only": false,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Articles of Amendment – Wisconsin Corporation (Form 4)",
            "applies_to_entities": [
              "domestic_corporation_for_profit",
              "domestic_corporation_nonprofit",
              "foreign_corporation"
            ],
            "notes": "",
            "fees": [
              {
                "fee_label": "Corporate Amendment fee (paper)",
                "amount": 40.00,
                "currency": "USD",
                "filing_method": "mail",
                "processing_speed": "standard",
                "processing_time_estimate": "5–7 days.",
                "domestic_or_foreign": "domestic",
                "additional_components": []
              },
              {
                "fee_label": "Corporate Amendment fee (online)",
                "amount": 25.00,
                "currency": "USD",
                "filing_method": "online",
                "processing_speed": "standard",
                "processing_time_estimate": "Same-day processing.",
                "domestic_or_foreign": "domestic",
                "additional_components": []
              }
            ]
          }
        ]
      },
      {
        "scenario_name": "Articles of Amendment – LLC",
        "description": "Wisconsin LLCs may modify RA/RO through Articles of Amendment filed online or via paper.",
        "online_only": false,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Articles of Amendment – Wisconsin LLC (Form 504)",
            "applies_to_entities": ["domestic_llc", "foreign_llc"],
            "notes": "",
            "fees": [
              {
                "fee_label": "LLC Amendment (paper)",
                "amount": 40.00,
                "currency": "USD",
                "filing_method": "mail",
                "processing_speed": "standard",
                "processing_time_estimate": "5–7 days.",
                "domestic_or_foreign": "both",
                "additional_components": []
              },
              {
                "fee_label": "LLC Amendment (online)",
                "amount": 25.00,
                "currency": "USD",
                "filing_method": "online",
                "processing_speed": "standard",
                "processing_time_estimate": "Same-day.",
                "domestic_or_foreign": "both",
                "additional_components": []
              }
            ]
          }
        ]
      }
    ]
  },

  {
    "jurisdiction": "Wyoming",
    "filing_type": "Amendment-Based RA/RO Change",
    "scenarios": [
      {
        "scenario_name": "Articles of Amendment – Corporations",
        "description": "Wyoming corporations may change RA/RO in Articles of Amendment. Wyoming is heavily online-focused for business filings.",
        "online_only": true,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Articles of Amendment – Wyoming Corporation (Online)",
            "applies_to_entities": [
              "domestic_corporation_for_profit",
              "domestic_corporation_nonprofit",
              "foreign_corporation"
            ],
            "notes": "",
            "fees": [
              {
                "fee_label": "Corporate Amendment fee",
                "amount": 50.00,
                "currency": "USD",
                "filing_method": "online",
                "processing_speed": "standard",
                "processing_time_estimate": "Instant filing.",
                "domestic_or_foreign": "both",
                "additional_components": []
              }
            ]
          }
        ]
      },
      {
        "scenario_name": "Articles of Amendment – LLC",
        "description": "Wyoming LLCs can amend RA/RO via Articles of Amendment filed online.",
        "online_only": true,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Articles of Amendment – Wyoming LLC (Online)",
            "applies_to_entities": ["domestic_llc", "foreign_llc"],
            "notes": "",
            "fees": [
              {
                "fee_label": "LLC Amendment fee",
                "amount": 50.00,
                "currency": "USD",
                "filing_method": "online",
                "processing_speed": "standard",
                "processing_time_estimate": "Immediate confirmation.",
                "domestic_or_foreign": "both",
                "additional_components": []
              }
            ]
          }
        ]
      }
    ]
  },

  {
    "jurisdiction": "District of Columbia",
    "filing_type": "Amendment-Based RA/RO Change",
    "scenarios": [
      {
        "scenario_name": "Articles of Amendment – Corporations & LLCs",
        "description": "DC allows RA/RO changes in Articles of Amendment, although most RA/RO changes are submitted through the dedicated agent change form. All DC filings are online via CorpOnline.",
        "online_only": true,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Articles of Amendment – DC (Online Unified Filing)",
            "applies_to_entities": [
              "domestic_corporation_for_profit",
              "domestic_corporation_nonprofit",
              "foreign_corporation",
              "domestic_llc",
              "foreign_llc"
            ],
            "notes": "DC uses a unified online amendment workflow covering all entity types.",
            "fees": [
              {
                "fee_label": "Amendment filing – domestic for-profit",
                "amount": 80.00,
                "currency": "USD",
                "filing_method": "online",
                "processing_speed": "standard",
                "processing_time_estimate": "Immediate.",
                "domestic_or_foreign": "domestic",
                "profit_or_nonprofit": "for_profit",
                "additional_components": []
              },
              {
                "fee_label": "Amendment filing – domestic nonprofit",
                "amount": 40.00,
                "currency": "USD",
                "filing_method": "online",
                "processing_speed": "standard",
                "processing_time_estimate": "Immediate.",
                "domestic_or_foreign": "domestic",
                "profit_or_nonprofit": "nonprofit",
                "additional_components": []
              },
              {
                "fee_label": "Amendment filing – foreign entity",
                "amount": 220.00,
                "currency": "USD",
                "filing_method": "online",
                "processing_speed": "standard",
                "processing_time_estimate": "Immediate.",
                "domestic_or_foreign": "foreign",
                "profit_or_nonprofit": "both",
                "additional_components": []
              }
            ]
          }
        ]
      }
    ]
  },

  {
    "jurisdiction": "Puerto Rico",
    "filing_type": "Amendment-Based RA/RO Change",
    "scenarios": [
      {
        "scenario_name": "Certificate of Amendment – All Entities",
        "description": "Puerto Rico requires RA/RO changes to be completed through a Certificate of Amendment filed online through the Departamento de Estado system. There are no paper forms. Fees differ by entity type.",
        "online_only": true,
        "no_specific_form": false,
        "forms": [
          {
            "form_name": "Certificado de Enmienda (Certificate of Amendment – Online Filing Only)",
            "applies_to_entities": [
              "domestic_corporation_for_profit",
              "domestic_corporation_nonprofit",
              "foreign_corporation",
              "domestic_llc",
              "foreign_llc"
            ],
            "notes": "Agent consent required. Entirely online.",
            "fees": [
              {
                "fee_label": "Amendment filing – domestic for-profit corporation",
                "amount": 150.00,
                "currency": "USD",
                "filing_method": "online",
                "processing_speed": "standard",
                "processing_time_estimate": "1–2 business days.",
                "domestic_or_foreign": "domestic",
                "profit_or_nonprofit": "for_profit",
                "additional_components": []
              },
              {
                "fee_label": "Amendment filing – domestic nonprofit corporation",
                "amount": 75.00,
                "currency": "USD",
                "filing_method": "online",
                "processing_speed": "standard",
                "processing_time_estimate": "1–2 business days.",
                "domestic_or_foreign": "domestic",
                "profit_or_nonprofit": "nonprofit",
                "additional_components": []
              },
              {
                "fee_label": "Amendment filing – LLC (domestic or foreign)",
                "amount": 150.00,
                "currency": "USD",
                "filing_method": "online",
                "processing_speed": "standard",
                "processing_time_estimate": "1–2 business days.",
                "domestic_or_foreign": "both",
                "profit_or_nonprofit": "both",
                "applies_to_entity_subtype": "llc",
                "additional_components": []
              },
              {
                "fee_label": "Amendment filing – foreign corporation",
                "amount": 150.00,
                "currency": "USD",
                "filing_method": "online",
                "processing_speed": "standard",
                "processing_time_estimate": "1–2 business days.",
                "domestic_or_foreign": "foreign",
                "additional_components": []
              }
            ]
          }
        ]
      }
    ]
  }
]


