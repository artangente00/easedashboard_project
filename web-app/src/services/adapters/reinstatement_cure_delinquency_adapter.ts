import {
  FilingRequest,
  ResolvedFee,
  EntityType,
  DomesticOrForeign,
  ExpediteLevel,
  DeliveryMethod,
} from "../../models/filings";
import reinstatementCureRaw from "../../data/reinstatement_cure_delinquency.json";

// Type definitions for reinstatement cure delinquency JSON structure
type ReinstatementData = JurisdictionEntry[];

type JurisdictionEntry = {
  jurisdiction: string;
  filing_type?: string;
  no_specific_form?: boolean;
  forms: Array<{
    form_name: string;
    agency?: string;
    applies_to_entities: string[];
    online_only?: boolean;
    portal_only?: boolean;
    ra_ro_change_allowed?: boolean;
    ra_ro_update_allowed_in_reinstatement?: boolean;
    notes?: string;
    fee_scenarios: Array<{
      scenario_name: string;
      entity_types_applicable?: string[];
      agency?: string;
      filing_method?: string;
      base_fee?: number;
      fee_amount?: number;
      expedite?: Array<{
        tier_name?: string;
        tier_fee?: number;
      }>;
      other_fees?: Array<{
        description: string;
        amount: number | null;
        notes?: string;
      }>;
      tax_penalties_interest?: string;
      local_or_third_party_fees?: Array<{
        description: string;
        amount: number | null;
        notes?: string;
      }>;
      fee_variables?: {
        per_missing_report?: boolean;
        per_year_delinquent?: boolean;
        [key: string]: any;
      };
    }>;
  }>;
};

type FormEntry = JurisdictionEntry["forms"][number];
type FeeScenario = FormEntry["fee_scenarios"][number];

/**
 * Maps EntityType enum to string values used in JSON
 */
function entityTypeToString(entityType: EntityType, domesticOrForeign: DomesticOrForeign | null): string {
  const entityStr = entityType.toString();
  const prefix = domesticOrForeign === DomesticOrForeign.DOMESTIC ? "Domestic " : 
                 domesticOrForeign === DomesticOrForeign.FOREIGN ? "Foreign " : "";
  
  switch (entityType) {
    case EntityType.CORPORATION:
      return `${prefix}Corporation`;
    case EntityType.LLC:
      return `${prefix}LLC`;
    case EntityType.LP:
      return `${prefix}LP`;
    case EntityType.LLP:
      return `${prefix}LLP`;
    case EntityType.NONPROFIT:
      return `${prefix}Nonprofit`;
    default:
      return `${prefix}${entityStr}`;
  }
}

/**
 * Checks if an entity type matches applies_to_entities array
 */
function entityTypeMatches(
  entityType: EntityType,
  domesticOrForeign: DomesticOrForeign | null,
  appliesToEntities: string[]
): boolean {
  const entityTypeStr = entityTypeToString(entityType, domesticOrForeign);
  const entityTypeLower = entityTypeStr.toLowerCase();
  const entityTypeBase = entityType.toString().toLowerCase();

  for (const appliesTo of appliesToEntities) {
    const appliesToLower = appliesTo.toLowerCase();

    // Direct matches
    if (
      (appliesToLower.includes("corporation") || appliesToLower.includes("corp")) &&
      entityType === EntityType.CORPORATION
    ) {
      // Check domestic/foreign if specified
      if (domesticOrForeign === DomesticOrForeign.DOMESTIC && appliesToLower.includes("domestic")) {
        return true;
      }
      if (domesticOrForeign === DomesticOrForeign.FOREIGN && appliesToLower.includes("foreign")) {
        return true;
      }
      if (!appliesToLower.includes("domestic") && !appliesToLower.includes("foreign")) {
        return true; // Applies to both
      }
    }

    if (appliesToLower.includes("llc") && entityType === EntityType.LLC) {
      if (domesticOrForeign === DomesticOrForeign.DOMESTIC && appliesToLower.includes("domestic")) {
        return true;
      }
      if (domesticOrForeign === DomesticOrForeign.FOREIGN && appliesToLower.includes("foreign")) {
        return true;
      }
      if (!appliesToLower.includes("domestic") && !appliesToLower.includes("foreign")) {
        return true;
      }
    }

    if (
      (appliesToLower.includes("nonprofit") ||
        appliesToLower.includes("non-profit") ||
        appliesToLower.includes("non-stock")) &&
      entityType === EntityType.NONPROFIT
    ) {
      if (domesticOrForeign === DomesticOrForeign.DOMESTIC && appliesToLower.includes("domestic")) {
        return true;
      }
      if (domesticOrForeign === DomesticOrForeign.FOREIGN && appliesToLower.includes("foreign")) {
        return true;
      }
      if (!appliesToLower.includes("domestic") && !appliesToLower.includes("foreign")) {
        return true;
      }
    }

    if (appliesToLower.includes("lp") && entityType === EntityType.LP) {
      if (domesticOrForeign === DomesticOrForeign.DOMESTIC && appliesToLower.includes("domestic")) {
        return true;
      }
      if (domesticOrForeign === DomesticOrForeign.FOREIGN && appliesToLower.includes("foreign")) {
        return true;
      }
      if (!appliesToLower.includes("domestic") && !appliesToLower.includes("foreign")) {
        return true;
      }
    }

    if (appliesToLower.includes("llp") && entityType === EntityType.LLP) {
      if (domesticOrForeign === DomesticOrForeign.DOMESTIC && appliesToLower.includes("domestic")) {
        return true;
      }
      if (domesticOrForeign === DomesticOrForeign.FOREIGN && appliesToLower.includes("foreign")) {
        return true;
      }
      if (!appliesToLower.includes("domestic") && !appliesToLower.includes("foreign")) {
        return true;
      }
    }

    // Generic matches
    if (
      appliesToLower.includes("all") ||
      appliesToLower.includes("any") ||
      appliesToLower.includes("business entities") ||
      appliesToLower.includes("entities")
    ) {
      return true;
    }
  }

  return false;
}

/**
 * Checks if a fee scenario applies to the given entity type
 */
function scenarioAppliesToEntityType(
  scenario: FeeScenario,
  entityType: EntityType,
  domesticOrForeign: DomesticOrForeign | null
): boolean {
  if (!scenario.entity_types_applicable || scenario.entity_types_applicable.length === 0) {
    return true; // If not specified, assume it applies
  }

  return entityTypeMatches(entityType, domesticOrForeign, scenario.entity_types_applicable);
}

/**
 * Maps DeliveryMethod to filing_method values
 */
function deliveryMethodMatches(
  deliveryMethod: DeliveryMethod,
  filingMethod: string | undefined
): boolean {
  if (!filingMethod) {
    return true; // If not specified, assume it matches
  }

  const methodUpper = deliveryMethod.toString();
  const filingLower = filingMethod.toLowerCase();

  if (methodUpper === "ONLINE" || methodUpper === "PORTAL") {
    return (
      filingLower.includes("online") ||
      filingLower.includes("portal") ||
      filingLower.includes("electronic")
    );
  }

  if (methodUpper === "PAPER_MAIL" || methodUpper === "IN_PERSON") {
    return (
      filingLower.includes("paper") ||
      filingLower.includes("mail") ||
      filingLower.includes("in-person") ||
      filingLower.includes("walk-in")
    );
  }

  return true; // Default to matching
}

/**
 * Resolves Reinstatement / Cure Delinquency fees
 */
export function resolveReinstatementCureFee(
  request: FilingRequest
): ResolvedFee {
  // Extract reinstatement-specific inputs from additionalParameters
  const params = request.additionalParameters || {};
  const missingReportsCount = params.missing_reports_count as number | undefined;
  const yearsDelinquent = params.years_delinquent as number | undefined;

  // Find jurisdiction
  const jurisdiction = reinstatementCureRaw.find(
    (entry) =>
      entry.jurisdiction.toLowerCase() === request.jurisdiction.toLowerCase() &&
      (!entry.filing_type ||
        entry.filing_type.toLowerCase().includes("reinstatement") ||
        entry.filing_type.toLowerCase().includes("cure"))
  );

  if (!jurisdiction) {
    throw new Error(
      `Jurisdiction not found in reinstatement_cure_delinquency.json: ${request.jurisdiction}`
    );
  }

  if (!jurisdiction.forms || jurisdiction.forms.length === 0) {
    throw new Error(
      `No forms found for Reinstatement / Cure Delinquency in ${request.jurisdiction}`
    );
  }

  // Filter forms by entity type
  const matchingForms = jurisdiction.forms.filter((form) =>
    entityTypeMatches(request.entityType, request.domesticOrForeign, form.applies_to_entities)
  );

  if (matchingForms.length === 0) {
    throw new Error(
      `No forms found for entity type ${request.entityType} in ${request.jurisdiction} for Reinstatement / Cure Delinquency`
    );
  }

  // Prefer the first matching form (could be enhanced to ask user if multiple)
  const chosenForm = matchingForms[0];

  // Filter fee scenarios by entity type and delivery method
  const candidateScenarios: FeeScenario[] = [];

  if (!('fee_scenarios' in chosenForm)) {
    throw new Error(`Form ${chosenForm.form_name} does not have fee_scenarios`);
  }
  for (const scenario of chosenForm.fee_scenarios) {
    // Check entity type applicability
    if (
      !scenarioAppliesToEntityType(
        scenario as any,
        request.entityType,
        request.domesticOrForeign
      )
    ) {
      continue;
    }

    // Check delivery method
    if (
      'filing_method' in scenario &&
      scenario.filing_method &&
      typeof scenario.filing_method === 'string' &&
      !deliveryMethodMatches(request.deliveryMethod, scenario.filing_method)
    ) {
      continue;
    }

    candidateScenarios.push(scenario as any);
  }

  if (candidateScenarios.length === 0) {
    throw new Error(
      `No matching fee scenarios found for Reinstatement / Cure Delinquency in ${request.jurisdiction}`
    );
  }

  // For reinstatement, we may have multiple scenarios (base fee + variable fees)
  // We'll combine them into a single ResolvedFee
  let baseFee = 0;
  const additionalFees: Array<{ description: string; amount: number }> = [];
  const notesParts: string[] = [];

  // Process each scenario
  for (const scenario of candidateScenarios) {
    // Base fee
    const scenarioBaseFee = scenario.base_fee ?? scenario.fee_amount ?? 0;
    if (scenarioBaseFee > 0) {
      baseFee += scenarioBaseFee;
      notesParts.push(
        `${scenario.scenario_name}: $${scenarioBaseFee.toFixed(2)}`
      );
    }

    // Handle fee variables
    if (scenario.fee_variables) {
      if (scenario.fee_variables.per_missing_report) {
        if (missingReportsCount !== undefined && missingReportsCount > 0) {
          // Try to find per-report fee amount in other_fees or use base_fee as per-unit
          let perReportFee = scenarioBaseFee;
          
          // Look for per-report fee in other_fees
          if (scenario.other_fees) {
            const perReportFeeEntry = scenario.other_fees.find(
              (f) =>
                f.description.toLowerCase().includes("report") ||
                f.description.toLowerCase().includes("per")
            );
            if (perReportFeeEntry && perReportFeeEntry.amount !== null) {
              perReportFee = perReportFeeEntry.amount;
            }
          }

          // Only calculate if we have a valid per-unit amount
          if (perReportFee > 0) {
            const totalReportFee = perReportFee * missingReportsCount;
            additionalFees.push({
              description: `Past-due reports (${missingReportsCount} × $${perReportFee.toFixed(2)})`,
              amount: totalReportFee,
            });
            notesParts.push(
              `Per missing report fee: $${perReportFee.toFixed(2)} × ${missingReportsCount} = $${totalReportFee.toFixed(2)}`
            );
          } else {
            notesParts.push(
              `Variable fee: per missing report (${missingReportsCount} reports; per-report amount not specified in data)`
            );
          }
        } else {
          // Variable fee but no count provided - mark as quote required
          notesParts.push(
            `Variable fee: per missing report (missing_reports_count required for calculation)`
          );
        }
      }

      if (scenario.fee_variables.per_year_delinquent) {
        if (yearsDelinquent !== undefined && yearsDelinquent > 0) {
          // Try to find per-year fee amount in other_fees or use base_fee as per-unit
          let perYearFee = scenarioBaseFee;
          
          // Look for per-year fee in other_fees
          if (scenario.other_fees) {
            const perYearFeeEntry = scenario.other_fees.find(
              (f) =>
                f.description.toLowerCase().includes("year") ||
                f.description.toLowerCase().includes("delinquent") ||
                f.description.toLowerCase().includes("penalty")
            );
            if (perYearFeeEntry && perYearFeeEntry.amount !== null) {
              perYearFee = perYearFeeEntry.amount;
            }
          }

          // Only calculate if we have a valid per-unit amount
          if (perYearFee > 0) {
            const totalYearFee = perYearFee * yearsDelinquent;
            additionalFees.push({
              description: `Delinquency penalty (${yearsDelinquent} years × $${perYearFee.toFixed(2)})`,
              amount: totalYearFee,
            });
            notesParts.push(
              `Per year delinquent fee: $${perYearFee.toFixed(2)} × ${yearsDelinquent} = $${totalYearFee.toFixed(2)}`
            );
          } else {
            notesParts.push(
              `Variable fee: per year delinquent (${yearsDelinquent} years; per-year amount not specified in data)`
            );
          }
        } else {
          notesParts.push(
            `Variable fee: per year delinquent (years_delinquent required for calculation)`
          );
        }
      }
    }

    // Other fees
    if (scenario.other_fees) {
      for (const otherFee of scenario.other_fees) {
        if (otherFee.amount !== null && otherFee.amount > 0) {
          additionalFees.push({
            description: otherFee.description,
            amount: otherFee.amount,
          });
        } else if (otherFee.amount === null) {
          notesParts.push(
            `${otherFee.description}: ${otherFee.notes || "Amount varies"}`
          );
        }
      }
    }

    // Local or third-party fees
    if (scenario.local_or_third_party_fees) {
      for (const localFee of scenario.local_or_third_party_fees) {
        if (localFee.amount !== null && localFee.amount > 0) {
          additionalFees.push({
            description: localFee.description,
            amount: localFee.amount,
          });
        } else if (localFee.amount === null) {
          notesParts.push(
            `${localFee.description}: ${localFee.notes || "Amount varies"}`
          );
        }
      }
    }

    // Tax penalties and interest
    if (scenario.tax_penalties_interest) {
      notesParts.push(`Tax/penalties/interest: ${scenario.tax_penalties_interest}`);
    }

    // Expedite fees
    if (scenario.expedite && scenario.expedite.length > 0 && request.expediteLevel !== ExpediteLevel.STANDARD) {
      // Select best matching expedite tier
      const expediteTier = scenario.expedite.find(
        (tier) =>
          tier.tier_name &&
          tier.tier_name.toLowerCase().includes(
            request.expediteLevel.toString().toLowerCase()
          )
      ) || scenario.expedite[0];

      if (expediteTier && expediteTier.tier_fee && expediteTier.tier_fee > 0) {
        additionalFees.push({
          description: `Expedited processing (${expediteTier.tier_name || "expedited"})`,
          amount: expediteTier.tier_fee,
        });
      }
    }
  }

  // Check if quote is required (variable fees without inputs, or null amounts)
  const quoteRequired =
    candidateScenarios.some(
      (s) =>
        s.fee_variables &&
        ((s.fee_variables.per_missing_report && missingReportsCount === undefined) ||
          (s.fee_variables.per_year_delinquent && yearsDelinquent === undefined))
    ) ||
    candidateScenarios.some(
      (s) =>
        (s.other_fees?.some((f) => f.amount === null) ||
          s.local_or_third_party_fees?.some((f) => f.amount === null))
    );

  // Calculate total
  const additionalTotal = additionalFees.reduce(
    (sum, fee) => sum + fee.amount,
    0
  );
  const stateFeeTotal = baseFee + additionalTotal;

  // Build comprehensive notes
  if (chosenForm.notes) {
    notesParts.unshift(chosenForm.notes);
  }

  // Add RA/RO handling info
  if (('ra_ro_change_allowed' in chosenForm && chosenForm.ra_ro_change_allowed) || 
      ('ra_ro_update_allowed_in_reinstatement' in chosenForm && chosenForm.ra_ro_update_allowed_in_reinstatement)) {
    notesParts.push(
      "RA/RO update allowed as part of reinstatement filing."
    );
  } else {
    notesParts.push(
      "RA/RO update requires separate filing (not included in reinstatement)."
    );
  }

  // Add operational flags
  if (('online_only' in chosenForm && chosenForm.online_only) || 
      ('portal_only' in chosenForm && chosenForm.portal_only)) {
    notesParts.push("Online/portal filing only.");
  }

  if (jurisdiction.no_specific_form) {
    notesParts.push(
      "No specific reinstatement form; process involves curing delinquent reports."
    );
  }

  const notes = notesParts.join(" ");

  // Build fee scenario key
  const feeScenarioKey = [
    jurisdiction.jurisdiction.toLowerCase().replace(/\s+/g, "_"),
    "reinstatement_cure",
    chosenForm.form_name
      ?.toLowerCase()
      .replace(/\s+/g, "_")
      .replace(/[^a-z0-9_]/g, "") || "form",
    candidateScenarios[0].scenario_name
      ?.toLowerCase()
      .replace(/\s+/g, "_")
      .replace(/[^a-z0-9_]/g, "") || "scenario",
  ].join("__");

  // Build and return ResolvedFee
  return {
    baseFee,
    additionalFees,
    stateFeeTotal,
    quoteRequired,
    feeScenarioKey,
    notes: notes || undefined,
  };
}

