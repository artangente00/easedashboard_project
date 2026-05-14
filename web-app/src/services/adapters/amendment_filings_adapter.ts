import {
  FilingRequest,
  ResolvedFee,
  EntityType,
  DomesticOrForeign,
  ExpediteLevel,
  DeliveryMethod,
} from "../../models/filings";
import amendmentFilingsRaw from "../../data/amendment_filings.json";

// Type definitions for amendment filings JSON structure
type JurisdictionEntry = {
  jurisdiction: string;
  filing_type: string;
  scenarios: Array<{
    scenario_name: string;
    description: string;
    online_only: boolean;
    no_specific_form: boolean;
    forms: Array<{
      form_name: string;
      applies_to_entities: string[];
      notes?: string;
      fees: Array<{
        fee_label: string;
        amount: number;
        currency: string;
        filing_method: string;
        processing_speed: string;
        processing_time_estimate?: string;
        domestic_or_foreign?: string;
        profit_or_nonprofit?: string;
        applies_to_entity_subtype?: string;
        additional_components?: Array<{
          component_type: string;
          amount: number;
          basis?: string;
          notes?: string;
        }>;
        fee_notes?: string;
      }>;
    }>;
  }>;
};

type AmendmentData = JurisdictionEntry[] | { jurisdictions: JurisdictionEntry[] };
type ScenarioEntry = JurisdictionEntry["scenarios"][number];
type FormEntry = ScenarioEntry["forms"][number];
type FeeEntry = FormEntry["fees"][number];
type AdditionalComponent = NonNullable<FeeEntry["additional_components"]>[number];

/**
 * Normalizes the amendment data structure to always be an array of jurisdictions
 */
function normalizeJurisdictions(
  data: AmendmentData
): JurisdictionEntry[] {
  if (Array.isArray(data)) {
    return data;
  }
  if (data && typeof data === "object" && "jurisdictions" in data) {
    return (data as { jurisdictions: JurisdictionEntry[] }).jurisdictions;
  }
  throw new Error("Invalid amendment_filings.json structure");
}

/**
 * Maps EntityType and DomesticOrForeign to applies_to_entities strings
 */
function entityTypeMatches(
  entityType: EntityType,
  domesticOrForeign: DomesticOrForeign | null,
  appliesToEntities: string[]
): boolean {
  const entityTypeStr = entityType.toString().toLowerCase();
  const isDomestic = domesticOrForeign === DomesticOrForeign.DOMESTIC;
  const isForeign = domesticOrForeign === DomesticOrForeign.FOREIGN;
  const isCorporation = entityType === EntityType.CORPORATION;
  const isLLC = entityType === EntityType.LLC;
  const isNonprofit = entityType === EntityType.NONPROFIT;

  for (const appliesTo of appliesToEntities) {
    const appliesToLower = appliesTo.toLowerCase();

    // Check for exact entity type matches
    if (isLLC) {
      if (
        appliesToLower.includes("llc") &&
        (!appliesToLower.includes("corporation") &&
          !appliesToLower.includes("corp"))
      ) {
        // Check domestic/foreign if specified
        if (isDomestic && appliesToLower.includes("domestic")) {
          return true;
        }
        if (isForeign && appliesToLower.includes("foreign")) {
          return true;
        }
        if (!appliesToLower.includes("domestic") && !appliesToLower.includes("foreign")) {
          return true; // Applies to both
        }
      }
    }

    if (isCorporation) {
      if (
        (appliesToLower.includes("corporation") ||
          appliesToLower.includes("corp")) &&
        !appliesToLower.includes("llc")
      ) {
        // Check for profit/nonprofit
        if (isNonprofit) {
          if (
            appliesToLower.includes("nonprofit") ||
            appliesToLower.includes("non-profit") ||
            appliesToLower.includes("non-stock")
          ) {
            if (isDomestic && appliesToLower.includes("domestic")) {
              return true;
            }
            if (isForeign && appliesToLower.includes("foreign")) {
              return true;
            }
            if (!appliesToLower.includes("domestic") && !appliesToLower.includes("foreign")) {
              return true;
            }
          }
        } else {
          // For-profit
          if (
            appliesToLower.includes("for_profit") ||
            appliesToLower.includes("for-profit") ||
            (!appliesToLower.includes("nonprofit") &&
              !appliesToLower.includes("non-profit") &&
              !appliesToLower.includes("non-stock"))
          ) {
            if (isDomestic && appliesToLower.includes("domestic")) {
              return true;
            }
            if (isForeign && appliesToLower.includes("foreign")) {
              return true;
            }
            if (!appliesToLower.includes("domestic") && !appliesToLower.includes("foreign")) {
              return true;
            }
          }
        }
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
 * Checks if domestic_or_foreign matches
 */
function domesticOrForeignMatches(
  requestDomesticOrForeign: DomesticOrForeign | null,
  feeDomesticOrForeign: string
): boolean {
  if (!requestDomesticOrForeign) {
    return feeDomesticOrForeign === "both";
  }
  if (feeDomesticOrForeign === "both") {
    return true;
  }
  const requestLower =
    requestDomesticOrForeign === DomesticOrForeign.DOMESTIC
      ? "domestic"
      : "foreign";
  return feeDomesticOrForeign.toLowerCase() === requestLower;
}

/**
 * Checks if profit_or_nonprofit matches
 */
function profitOrNonprofitMatches(
  entityType: EntityType,
  feeProfitOrNonprofit: string
): boolean {
  if (feeProfitOrNonprofit === "both") {
    return true;
  }
  const isNonprofit = entityType === EntityType.NONPROFIT;
  if (isNonprofit) {
    return feeProfitOrNonprofit.toLowerCase() === "nonprofit";
  }
  // For corporations that are not nonprofits, check for_profit
  if (entityType === EntityType.CORPORATION) {
    return feeProfitOrNonprofit.toLowerCase() === "for_profit";
  }
  // LLCs and other entities can be either, so "both" should match
  return feeProfitOrNonprofit === "both";
}

/**
 * Maps DeliveryMethod to filing_method values
 */
function deliveryMethodMatches(
  deliveryMethod: DeliveryMethod,
  filingMethod: string
): boolean {
  const methodUpper = deliveryMethod.toString();
  const filingLower = filingMethod.toLowerCase();

  if (methodUpper === "ONLINE" || methodUpper === "PORTAL") {
    return filingLower === "online";
  }
  if (methodUpper === "PAPER_MAIL" || methodUpper === "IN_PERSON") {
    return filingLower === "paper" || filingLower === "mail";
  }
  return false;
}

/**
 * Maps ExpediteLevel to processing_speed values
 */
function expediteLevelMatches(
  expediteLevel: ExpediteLevel,
  processingSpeed: string
): boolean {
  const speedLower = processingSpeed.toLowerCase();
  const levelUpper = expediteLevel.toString();

  if (levelUpper === "STANDARD") {
    return speedLower === "standard" || speedLower === "unknown";
  }

  if (levelUpper === "EXPEDITED_STANDARD" || levelUpper === "NEXT_DAY") {
    return (
      speedLower === "expedited" ||
      speedLower === "expedite_24_hour" ||
      speedLower.includes("24")
    );
  }

  if (levelUpper === "SAME_DAY") {
    return (
      speedLower === "same_day" ||
      speedLower === "expedite_same_day" ||
      speedLower.includes("same")
    );
  }

  if (levelUpper === "TWO_HOUR") {
    return (
      speedLower === "two_hour" ||
      speedLower === "expedite_2_hour" ||
      speedLower.includes("2-hour") ||
      speedLower.includes("2 hour")
    );
  }

  return false;
}

/**
 * Gets priority for processing speed (higher = faster)
 */
function getSpeedPriority(processingSpeed: string): number {
  const speedLower = processingSpeed.toLowerCase();
  if (speedLower.includes("1-hour") || speedLower.includes("1_hour")) return 6;
  if (speedLower.includes("2-hour") || speedLower.includes("2_hour")) return 5;
  if (speedLower.includes("same") || speedLower === "same_day") return 4;
  if (speedLower.includes("24") || speedLower === "expedite_24_hour") return 3;
  if (speedLower === "expedited") return 2;
  if (speedLower === "standard" || speedLower === "unknown") return 1;
  return 1;
}

/**
 * Maps component_type to ExpediteLevel
 */
function componentMatchesExpediteLevel(
  componentType: string,
  expediteLevel: ExpediteLevel
): boolean {
  const componentLower = componentType.toLowerCase();
  const levelUpper = expediteLevel.toString();

  if (levelUpper === "STANDARD") {
    return false; // No expedite components for standard
  }

  if (levelUpper === "EXPEDITED_STANDARD" || levelUpper === "NEXT_DAY") {
    return (
      componentLower.includes("24") ||
      componentLower === "expedite_24_hour" ||
      componentLower === "expedite_fee"
    );
  }

  if (levelUpper === "SAME_DAY") {
    return (
      componentLower.includes("same") ||
      componentLower === "expedite_same_day"
    );
  }

  if (levelUpper === "TWO_HOUR") {
    return (
      componentLower.includes("2-hour") ||
      componentLower.includes("2_hour") ||
      componentLower === "expedite_2_hour"
    );
  }

  return false;
}

/**
 * Resolves Amendment-based RA/RO change fees
 */
export function resolveAmendmentRaRoFee(
  request: FilingRequest
): ResolvedFee {
  const jurisdictions = normalizeJurisdictions(amendmentFilingsRaw);

  // Find jurisdiction
  const jurisdiction = jurisdictions.find(
    (entry) =>
      entry.jurisdiction.toLowerCase() === request.jurisdiction.toLowerCase()
  );

  if (!jurisdiction) {
    throw new Error(
      `Jurisdiction not found in amendment_filings.json: ${request.jurisdiction}`
    );
  }

  if (!jurisdiction.scenarios || jurisdiction.scenarios.length === 0) {
    throw new Error(
      `No scenarios found for Amendment in ${request.jurisdiction}`
    );
  }

  // Check for "No Amendment Pathway" scenarios
  const noPathwayScenario = jurisdiction.scenarios.find(
    (scenario) =>
      scenario.scenario_name
        ?.toLowerCase()
        .includes("no amendment pathway") ||
      scenario.scenario_name?.toLowerCase().includes("no pathway")
  );

  if (noPathwayScenario) {
    throw new Error(
      `No amendment pathway available for RA/RO changes in ${request.jurisdiction}. ${noPathwayScenario.description || "Use dedicated RA/RO statement of change form instead."}`
    );
  }

  // Filter scenarios by entity type and other criteria
  const matchingScenarios: ScenarioEntry[] = [];

  for (const scenario of jurisdiction.scenarios) {
    // Check if scenario has forms that match
    if (!scenario.forms || scenario.forms.length === 0) {
      continue;
    }

    const hasMatchingForm = scenario.forms.some((form) =>
      entityTypeMatches(
        request.entityType,
        request.domesticOrForeign,
        form.applies_to_entities
      )
    );

    if (hasMatchingForm) {
      matchingScenarios.push(scenario);
    }
  }

  if (matchingScenarios.length === 0) {
    throw new Error(
      `No matching scenarios found for Amendment in ${request.jurisdiction} with entity type ${request.entityType}`
    );
  }

  // If multiple scenarios, prefer the first one (could be enhanced to ask user)
  const chosenScenario = matchingScenarios[0];

  // Filter forms within the scenario
  const matchingForms = chosenScenario.forms.filter((form) =>
    entityTypeMatches(
      request.entityType,
      request.domesticOrForeign,
      form.applies_to_entities
    )
  );

  if (matchingForms.length === 0) {
    throw new Error(
      `No matching forms found for Amendment in ${request.jurisdiction}`
    );
  }

  // If multiple forms, prefer the first one
  const chosenForm = matchingForms[0];

  // Filter fees within the form
  const candidateFees: FeeEntry[] = [];

  for (const fee of chosenForm.fees) {
    // Check domestic_or_foreign
    if (
      fee.domestic_or_foreign &&
      !domesticOrForeignMatches(
        request.domesticOrForeign,
        fee.domestic_or_foreign
      )
    ) {
      continue;
    }

    // Check profit_or_nonprofit
    if (
      fee.profit_or_nonprofit &&
      !profitOrNonprofitMatches(request.entityType, fee.profit_or_nonprofit)
    ) {
      continue;
    }

    // Check applies_to_entity_subtype if present
    if (fee.applies_to_entity_subtype) {
      const subtypeLower = fee.applies_to_entity_subtype.toLowerCase();
      const entityTypeLower = request.entityType.toString().toLowerCase();
      if (
        !subtypeLower.includes(entityTypeLower) &&
        !subtypeLower.includes("both") &&
        !subtypeLower.includes("all")
      ) {
        continue;
      }
    }

    // Check delivery method
    if (
      fee.filing_method &&
      !deliveryMethodMatches(request.deliveryMethod, fee.filing_method)
    ) {
      continue;
    }

    // Check processing speed (base fee should match standard for base, or expedite level)
    if (fee.processing_speed) {
      if (request.expediteLevel === ExpediteLevel.STANDARD) {
        if (
          fee.processing_speed.toLowerCase() !== "standard" &&
          fee.processing_speed.toLowerCase() !== "unknown"
        ) {
          continue; // Skip expedited fees when standard is requested
        }
      } else {
        // For expedited, prefer fees that match the expedite level
        if (!expediteLevelMatches(request.expediteLevel, fee.processing_speed)) {
          // Still consider it if it's a base fee with expedite components
          if (fee.processing_speed.toLowerCase() === "standard") {
            // This is a base fee, check if it has matching expedite components
            const hasMatchingExpediteComponent =
              fee.additional_components?.some((comp) =>
                componentMatchesExpediteLevel(comp.component_type, request.expediteLevel)
              );
            if (!hasMatchingExpediteComponent) {
              continue;
            }
          } else {
            continue;
          }
        }
      }
    }

    candidateFees.push(fee);
  }

  if (candidateFees.length === 0) {
    throw new Error(
      `No matching fees found for Amendment in ${request.jurisdiction} with the specified criteria`
    );
  }

  // Choose best base fee (prefer standard if standard requested, otherwise prefer matching expedite)
  let chosenFee: FeeEntry;

  if (request.expediteLevel === ExpediteLevel.STANDARD) {
    // Prefer standard processing speed
    const standardFees = candidateFees.filter(
      (f) =>
        !f.processing_speed ||
        f.processing_speed.toLowerCase() === "standard" ||
        f.processing_speed.toLowerCase() === "unknown"
    );
    if (standardFees.length > 0) {
      // Sort by amount (lowest first)
      chosenFee = standardFees.sort(
        (a, b) => (a.amount ?? Infinity) - (b.amount ?? Infinity)
      )[0];
    } else {
      chosenFee = candidateFees[0];
    }
  } else {
    // For expedited, prefer fees that match the expedite level, then lowest amount
    const matchingExpediteFees = candidateFees.filter((f) =>
      expediteLevelMatches(request.expediteLevel, f.processing_speed || "")
    );
    if (matchingExpediteFees.length > 0) {
      chosenFee = matchingExpediteFees.sort(
        (a, b) => (a.amount ?? Infinity) - (b.amount ?? Infinity)
      )[0];
    } else {
      // Fall back to standard fee with expedite components
      chosenFee = candidateFees.sort(
        (a, b) => (a.amount ?? Infinity) - (b.amount ?? Infinity)
      )[0];
    }
  }

  // Calculate fees
  const baseFee = chosenFee.amount ?? 0;
  const additionalFees: Array<{ description: string; amount: number }> = [];

  // Add expedite components if applicable
  if (
    chosenFee.additional_components &&
    request.expediteLevel !== ExpediteLevel.STANDARD
  ) {
    for (const component of chosenFee.additional_components) {
      if (
        componentMatchesExpediteLevel(
          component.component_type,
          request.expediteLevel
        )
      ) {
        const componentAmount = component.amount ?? 0;
        if (componentAmount > 0) {
          additionalFees.push({
            description:
              component.notes ||
              `${component.component_type.replace(/_/g, " ")}`,
            amount: componentAmount,
          });
        }
      }
    }
  }

  // Add other components (technology fees, paper processing fees, etc.)
  if (chosenFee.additional_components) {
    for (const component of chosenFee.additional_components) {
      // Skip expedite components (already handled)
      if (
        component.component_type.includes("expedite") ||
        component.component_type.includes("24") ||
        component.component_type.includes("same") ||
        component.component_type.includes("2-hour") ||
        component.component_type.includes("1-hour")
      ) {
        continue;
      }

      // Add other components based on delivery method or other criteria
      if (
        component.component_type === "technology_fee" &&
        (request.deliveryMethod === DeliveryMethod.ONLINE ||
          request.deliveryMethod === DeliveryMethod.PORTAL)
      ) {
        const componentAmount = component.amount ?? 0;
        if (componentAmount > 0) {
          additionalFees.push({
            description: component.notes || "Technology fee",
            amount: componentAmount,
          });
        }
      }

      if (
        component.component_type === "paper_processing_fee" &&
        (request.deliveryMethod === DeliveryMethod.PAPER_MAIL ||
          request.deliveryMethod === DeliveryMethod.IN_PERSON)
      ) {
        const componentAmount = component.amount ?? 0;
        if (componentAmount > 0) {
          additionalFees.push({
            description: component.notes || "Paper processing fee",
            amount: componentAmount,
          });
        }
      }

      // Add publication costs if present
      if (component.component_type === "publication_cost") {
        const componentAmount = component.amount ?? 0;
        if (componentAmount > 0) {
          additionalFees.push({
            description: component.notes || "Publication cost",
            amount: componentAmount,
          });
        }
      }
    }
  }

  // Calculate total
  const additionalTotal = additionalFees.reduce(
    (sum, fee) => sum + fee.amount,
    0
  );
  const stateFeeTotal = baseFee + additionalTotal;

  // Build notes
  const notesParts: string[] = [];

  if (chosenScenario.description) {
    notesParts.push(chosenScenario.description);
  }

  if (chosenForm.notes) {
    notesParts.push(chosenForm.notes);
  }

  if (chosenFee.fee_notes) {
    notesParts.push(chosenFee.fee_notes);
  }

  if (chosenFee.processing_time_estimate) {
    notesParts.push(`Processing time: ${chosenFee.processing_time_estimate}`);
  }

  const notes = notesParts.join(". ");

  // Build fee scenario key
  const feeScenarioKey = [
    jurisdiction.jurisdiction.toLowerCase().replace(/\s+/g, "_"),
    "amendment_ra_ro",
    chosenScenario.scenario_name
      ?.toLowerCase()
      .replace(/\s+/g, "_")
      .replace(/[^a-z0-9_]/g, "") || "scenario",
    chosenForm.form_name
      ?.toLowerCase()
      .replace(/\s+/g, "_")
      .replace(/[^a-z0-9_]/g, "") || "form",
    chosenFee.fee_label
      ?.toLowerCase()
      .replace(/\s+/g, "_")
      .replace(/[^a-z0-9_]/g, "") || "fee",
  ].join("__");

  // Build and return ResolvedFee
  return {
    baseFee,
    additionalFees,
    stateFeeTotal,
    quoteRequired: false, // Amendments typically don't require quotes
    feeScenarioKey,
    notes: notes || undefined,
  };
}

