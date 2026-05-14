import {
  FilingRequest,
  ResolvedFee,
  EntityType,
  DomesticOrForeign,
  ExpediteLevel,
  DeliveryMethod,
} from "../../models/filings";
import conversionFilingsRaw from "../../data/conversion_filings.json";

// Type definitions for conversion filings JSON structure
type ConversionData =
  | JurisdictionEntry[]
  | { jurisdictions: JurisdictionEntry[] };

type JurisdictionEntry = {
  jurisdiction: string;
  filing_type?: string;
  no_specific_form?: boolean;
  forms: Array<{
    form_name: string;
    applies_to_entities: string[];
    notes?: string;
    fee_scenarios: Array<{
      scenario: string;
      fee_amount: number;
      fee_type: string;
      expedite_available: boolean;
      expedite_tiers: Array<{
        tier_name: string;
        tier_fee: number;
      }>;
      additional_requirements?: string;
    }>;
  }>;
};

type FormEntry = JurisdictionEntry["forms"][number];
type FeeScenario = FormEntry["fee_scenarios"][number];
type ExpediteTier = FeeScenario["expedite_tiers"][number];

// Conversion-specific input types
type ConversionInputs = {
  origin_entity_domicile: "domestic" | "foreign";
  origin_entity_type: string;
  resulting_entity_domicile: "domestic" | "foreign";
  resulting_entity_type: string;
  transaction_subtype:
    | "entity_type_conversion"
    | "inbound_domestication"
    | "outbound_domestication"
    | "domestic_to_foreign_registered"
    | "domestic_to_foreign_not_registered"
    | "foreign_to_foreign_inbound_conversion"
    | "abandonment";
  filing_mode: "paper" | "online" | "portal" | "paper_or_online";
  processing_speed: "standard" | "expedited" | "next_day" | "same_day" | "two_hour" | string;
  include_certified_copies?: boolean;
  certified_copy_pages?: number;
  include_post_conversion_filings?: boolean;
};

/**
 * Normalizes the conversion data structure to always be an array of jurisdictions
 */
function normalizeJurisdictions(data: ConversionData): JurisdictionEntry[] {
  if (Array.isArray(data)) {
    return data;
  }
  if (data && typeof data === "object" && "jurisdictions" in data) {
    return (data as { jurisdictions: JurisdictionEntry[] }).jurisdictions;
  }
  throw new Error("Invalid conversion_filings.json structure");
}

/**
 * Maps EntityType enum to string values used in JSON
 */
function entityTypeToString(entityType: EntityType): string {
  switch (entityType) {
    case EntityType.CORPORATION:
      return "corporation";
    case EntityType.LLC:
      return "llc";
    case EntityType.LP:
      return "lp";
    case EntityType.LLP:
      return "llp";
    case EntityType.NONPROFIT:
      return "nonprofit";
    default:
      return String(entityType).toLowerCase();
  }
}

/**
 * Checks if an entity type matches applies_to_entities array
 */
function entityTypeMatches(
  entityType: EntityType,
  appliesToEntities: string[]
): boolean {
  const entityTypeStr = entityTypeToString(entityType);
  const entityTypeLower = entityTypeStr.toLowerCase();

  for (const appliesTo of appliesToEntities) {
    const appliesToLower = appliesTo.toLowerCase();

    // Direct matches
    if (
      (appliesToLower.includes("corporation") || appliesToLower.includes("corp")) &&
      entityType === EntityType.CORPORATION
    ) {
      return true;
    }
    if (appliesToLower.includes("llc") && entityType === EntityType.LLC) {
      return true;
    }
    if (
      (appliesToLower.includes("nonprofit") ||
        appliesToLower.includes("non-profit") ||
        appliesToLower.includes("non-stock")) &&
      entityType === EntityType.NONPROFIT
    ) {
      return true;
    }
    if (appliesToLower.includes("lp") && entityType === EntityType.LP) {
      return true;
    }
    if (appliesToLower.includes("llp") && entityType === EntityType.LLP) {
      return true;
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
 * Maps ExpediteLevel to processing speed strings
 */
function expediteLevelToProcessingSpeed(expediteLevel: ExpediteLevel): string {
  switch (expediteLevel) {
    case ExpediteLevel.STANDARD:
      return "standard";
    case ExpediteLevel.EXPEDITED_STANDARD:
    case ExpediteLevel.NEXT_DAY:
      return "expedited";
    case ExpediteLevel.SAME_DAY:
      return "same_day";
    case ExpediteLevel.TWO_HOUR:
      return "two_hour";
    default:
      return "standard";
  }
}

/**
 * Maps DeliveryMethod to filing_mode strings
 */
function deliveryMethodToFilingMode(deliveryMethod: DeliveryMethod): string {
  switch (deliveryMethod) {
    case DeliveryMethod.ONLINE:
    case DeliveryMethod.PORTAL:
      return "online";
    case DeliveryMethod.PAPER_MAIL:
    case DeliveryMethod.IN_PERSON:
      return "paper";
    default:
      return "paper_or_online";
  }
}

/**
 * Gets priority for expedite tier (higher = faster)
 */
function getExpediteTierPriority(tierName: string): number {
  const tierLower = tierName.toLowerCase();
  if (tierLower.includes("1-hour") || tierLower.includes("1_hour")) return 5;
  if (tierLower.includes("2-hour") || tierLower.includes("2_hour")) return 4;
  if (tierLower.includes("same") || tierLower === "same_day") return 3;
  if (tierLower.includes("24") || tierLower.includes("24_hour") || tierLower.includes("next")) return 2;
  if (tierLower === "expedited") return 1;
  return 0;
}

/**
 * Checks if a scenario matches the conversion inputs
 */
function scenarioMatches(
  scenario: FeeScenario,
  inputs: ConversionInputs,
  originEntityType: EntityType,
  resultingEntityType: EntityType
): boolean {
  const scenarioLower = scenario.scenario.toLowerCase();
  const originTypeStr = entityTypeToString(originEntityType).toLowerCase();
  const resultingTypeStr = entityTypeToString(resultingEntityType).toLowerCase();

  // Check if scenario mentions origin entity type
  if (
    !scenarioLower.includes(originTypeStr) &&
    !scenarioLower.includes("any") &&
    !scenarioLower.includes("all")
  ) {
    // Try alternative names
    if (originEntityType === EntityType.CORPORATION) {
      if (!scenarioLower.includes("corp") && !scenarioLower.includes("corporation")) {
        return false;
      }
    }
  }

  // Check if scenario mentions resulting entity type
  if (
    !scenarioLower.includes(resultingTypeStr) &&
    !scenarioLower.includes("any") &&
    !scenarioLower.includes("all")
  ) {
    // Try alternative names
    if (resultingEntityType === EntityType.CORPORATION) {
      if (!scenarioLower.includes("corp") && !scenarioLower.includes("corporation")) {
        return false;
      }
    }
  }

  // Check transaction subtype patterns
  if (inputs.transaction_subtype === "entity_type_conversion") {
    if (
      inputs.origin_entity_domicile === "domestic" &&
      inputs.resulting_entity_domicile === "domestic"
    ) {
      // Should mention domestic to domestic
      if (
        !scenarioLower.includes("domestic") ||
        scenarioLower.includes("foreign")
      ) {
        // Allow if it's clearly a domestic conversion
        if (!scenarioLower.includes("entity-type") && !scenarioLower.includes("conversion")) {
          return false;
        }
      }
    }
  }

  if (inputs.transaction_subtype === "inbound_domestication") {
    if (
      !scenarioLower.includes("foreign") ||
      !scenarioLower.includes("domestic") ||
      !scenarioLower.includes("domestication")
    ) {
      return false;
    }
  }

  if (inputs.transaction_subtype === "outbound_domestication") {
    if (
      !scenarioLower.includes("domestic") ||
      !scenarioLower.includes("foreign") ||
      (!scenarioLower.includes("outbound") && !scenarioLower.includes("domestication"))
    ) {
      return false;
    }
  }

  if (inputs.transaction_subtype === "abandonment") {
    if (!scenarioLower.includes("abandonment")) {
      return false;
    }
  }

  // Check filing mode
  if (inputs.filing_mode === "online" || inputs.filing_mode === "portal") {
    if (scenarioLower.includes("paper only") || scenarioLower.includes("mail filing")) {
      return false;
    }
  }

  if (inputs.filing_mode === "paper") {
    if (scenarioLower.includes("online only")) {
      return false;
    }
  }

  return true;
}

/**
 * Selects the best expedite tier based on processing speed
 */
function selectExpediteTier(
  expediteTiers: ExpediteTier[],
  processingSpeed: string
): ExpediteTier | null {
  if (processingSpeed === "standard") {
    return null;
  }

  const speedLower = processingSpeed.toLowerCase();

  // Sort by priority (highest first)
  const sorted = [...expediteTiers].sort(
    (a, b) => getExpediteTierPriority(b.tier_name) - getExpediteTierPriority(a.tier_name)
  );

  // Find matching tier
  for (const tier of sorted) {
    const tierLower = tier.tier_name.toLowerCase();
    if (speedLower.includes("same") && tierLower.includes("same")) {
      return tier;
    }
    if (speedLower.includes("2-hour") && tierLower.includes("2-hour")) {
      return tier;
    }
    if (speedLower.includes("1-hour") && tierLower.includes("1-hour")) {
      return tier;
    }
    if (speedLower.includes("24") && tierLower.includes("24")) {
      return tier;
    }
    if (speedLower.includes("next") && tierLower.includes("next")) {
      return tier;
    }
    if (speedLower.includes("expedited") && tierLower.includes("expedited")) {
      return tier;
    }
  }

  // If no exact match, return the fastest available
  return sorted.length > 0 ? sorted[0] : null;
}

/**
 * Resolves Conversion filing fees
 */
export function resolveConversionFee(request: FilingRequest): ResolvedFee {
  // Extract conversion-specific inputs from additionalParameters
  const params = request.additionalParameters || {};
  const inputs: ConversionInputs = {
    origin_entity_domicile:
      params.origin_entity_domicile || request.domesticOrForeign?.toLowerCase() || "domestic",
    origin_entity_type: params.origin_entity_type || entityTypeToString(request.entityType),
    resulting_entity_domicile:
      params.resulting_entity_domicile || request.domesticOrForeign?.toLowerCase() || "domestic",
    resulting_entity_type:
      params.resulting_entity_type || entityTypeToString(request.entityType),
    transaction_subtype: params.transaction_subtype || "entity_type_conversion",
    filing_mode:
      params.filing_mode || deliveryMethodToFilingMode(request.deliveryMethod),
    processing_speed:
      params.processing_speed || expediteLevelToProcessingSpeed(request.expediteLevel),
    include_certified_copies: params.include_certified_copies || false,
    certified_copy_pages: params.certified_copy_pages || 0,
    include_post_conversion_filings: params.include_post_conversion_filings || false,
  };

  // Parse entity types
  const originEntityType =
    (params.origin_entity_type &&
      Object.values(EntityType).find(
        (e) => entityTypeToString(e) === params.origin_entity_type.toLowerCase()
      )) ||
    request.entityType;

  const resultingEntityType =
    (params.resulting_entity_type &&
      Object.values(EntityType).find(
        (e) => entityTypeToString(e) === params.resulting_entity_type.toLowerCase()
      )) ||
    request.entityType;

  const jurisdictions = normalizeJurisdictions(conversionFilingsRaw);

  // Find jurisdiction
  const jurisdiction = jurisdictions.find(
    (entry) =>
      entry.jurisdiction.toLowerCase() === request.jurisdiction.toLowerCase() &&
      (!entry.filing_type || entry.filing_type.toLowerCase() === "conversion")
  );

  if (!jurisdiction) {
    throw new Error(
      `Jurisdiction not found in conversion_filings.json: ${request.jurisdiction}`
    );
  }

  if (!jurisdiction.forms || jurisdiction.forms.length === 0) {
    throw new Error(
      `No forms found for Conversion in ${request.jurisdiction}`
    );
  }

  // Filter forms by entity type and transaction direction
  const candidateForms: FormEntry[] = [];

  for (const form of jurisdiction.forms) {
    // Check if form applies to origin or resulting entity type
    const appliesToOrigin = entityTypeMatches(originEntityType, form.applies_to_entities);
    const appliesToResulting = entityTypeMatches(resultingEntityType, form.applies_to_entities);

    // Form should apply to at least one of the entity types
    if (!appliesToOrigin && !appliesToResulting) {
      continue;
    }

    // Check form name/notes for transaction direction hints
    const formNameLower = form.form_name.toLowerCase();
    const formNotesLower = (form.notes || "").toLowerCase();

    // Match transaction subtype to form characteristics
    if (inputs.transaction_subtype === "entity_type_conversion") {
      if (
        formNameLower.includes("domestic entity") ||
        formNameLower.includes("entity-type") ||
        formNameLower.includes("conversion")
      ) {
        if (
          !formNameLower.includes("foreign") ||
          formNameLower.includes("domestic") ||
          formNotesLower.includes("domestic")
        ) {
          candidateForms.push(form);
          continue;
        }
      }
    }

    if (inputs.transaction_subtype === "inbound_domestication") {
      if (
        formNameLower.includes("domestication") ||
        formNameLower.includes("foreign") ||
        formNotesLower.includes("foreign") ||
        formNotesLower.includes("domestication")
      ) {
        candidateForms.push(form);
        continue;
      }
    }

    if (inputs.transaction_subtype === "outbound_domestication") {
      if (
        formNameLower.includes("outbound") ||
        formNameLower.includes("domestication") ||
        formNotesLower.includes("outbound") ||
        formNotesLower.includes("transfer")
      ) {
        candidateForms.push(form);
        continue;
      }
    }

    if (inputs.transaction_subtype === "abandonment") {
      if (formNameLower.includes("abandonment")) {
        candidateForms.push(form);
        continue;
      }
    }

    // If no specific match, include if entity types match
    if (appliesToOrigin || appliesToResulting) {
      candidateForms.push(form);
    }
  }

  if (candidateForms.length === 0) {
    throw new Error(
      `No matching forms found for Conversion in ${request.jurisdiction} with the specified criteria`
    );
  }

  // Prefer the first matching form (could be enhanced to ask user if multiple)
  const chosenForm = candidateForms[0];

  // Filter fee scenarios within the chosen form
  const candidateScenarios: FeeScenario[] = [];

  for (const scenario of chosenForm.fee_scenarios) {
    // Skip non-base fee types for initial selection
    if (
      scenario.fee_type !== "base" &&
      scenario.fee_type !== "base_online" &&
      scenario.fee_type !== "base_paper" &&
      scenario.fee_type !== "base_conversion" &&
      scenario.fee_type !== "base_online_conversion_submission" &&
      scenario.fee_type !== "formation_resulting_entity" &&
      scenario.fee_type !== "outbound_conversion_no_fee"
    ) {
      continue;
    }

    if (scenarioMatches(scenario, inputs, originEntityType, resultingEntityType)) {
      candidateScenarios.push(scenario);
    }
  }

  if (candidateScenarios.length === 0) {
    throw new Error(
      `No matching fee scenarios found for Conversion in ${request.jurisdiction}`
    );
  }

  // Choose best scenario (prefer lowest fee for base)
  const chosenScenario = candidateScenarios.sort(
    (a, b) => a.fee_amount - b.fee_amount
  )[0];

  // Calculate base fee
  let baseFee = chosenScenario.fee_amount;
  const additionalFees: Array<{ description: string; amount: number }> = [];

  // Add expedite fee if applicable
  if (
    inputs.processing_speed !== "standard" &&
    chosenScenario.expedite_available &&
    chosenScenario.expedite_tiers.length > 0
  ) {
    const expediteTier = selectExpediteTier(
      chosenScenario.expedite_tiers,
      inputs.processing_speed
    );
    if (expediteTier) {
      additionalFees.push({
        description: `Expedited processing (${expediteTier.tier_name})`,
        amount: expediteTier.tier_fee,
      });
    }
  }

  // Handle certified copies
  if (inputs.include_certified_copies) {
    // Find certificate fee scenarios
    for (const form of jurisdiction.forms) {
      for (const scenario of form.fee_scenarios) {
        if (scenario.fee_type === "certificate" || scenario.fee_type === "certified_copy") {
          additionalFees.push({
            description: "Certified copy certification fee",
            amount: scenario.fee_amount,
          });
          break;
        }
      }
    }

    // Find per-page copy fees
    if (inputs.certified_copy_pages && inputs.certified_copy_pages > 0) {
      for (const form of jurisdiction.forms) {
        for (const scenario of form.fee_scenarios) {
          if (scenario.fee_type === "copy_per_page") {
            // Try to match page count from scenario description
            const scenarioLower = scenario.scenario.toLowerCase();
            const pageMatch = scenarioLower.match(/(\d+)\s*page/);
            if (pageMatch) {
              const pageCount = parseInt(pageMatch[1], 10);
              if (pageCount === inputs.certified_copy_pages) {
                additionalFees.push({
                  description: `Copy fee (${inputs.certified_copy_pages} pages)`,
                  amount: scenario.fee_amount,
                });
                break;
              }
            } else {
              // Per-page rate (multiply by page count)
              const perPageAmount = scenario.fee_amount;
              additionalFees.push({
                description: `Copy fee (${inputs.certified_copy_pages} pages @ $${perPageAmount}/page)`,
                amount: perPageAmount * inputs.certified_copy_pages,
              });
              break;
            }
          }
        }
      }
    }
  }

  // Handle post-conversion filings
  if (inputs.include_post_conversion_filings) {
    for (const form of jurisdiction.forms) {
      for (const scenario of form.fee_scenarios) {
        if (scenario.fee_type === "mandatory_post_conversion") {
          // Check if it applies to resulting entity type
          const scenarioLower = scenario.scenario.toLowerCase();
          const resultingTypeStr = entityTypeToString(resultingEntityType).toLowerCase();
          if (
            scenarioLower.includes(resultingTypeStr) ||
            scenarioLower.includes("all") ||
            scenarioLower.includes("any")
          ) {
            additionalFees.push({
              description: scenario.scenario || "Post-conversion filing",
              amount: scenario.fee_amount,
            });
          }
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

  if (chosenForm.notes) {
    notesParts.push(chosenForm.notes);
  }

  if (chosenScenario.additional_requirements) {
    notesParts.push(chosenScenario.additional_requirements);
  }

  const notes = notesParts.join(". ");

  // Build fee scenario key
  const feeScenarioKey = [
    jurisdiction.jurisdiction.toLowerCase().replace(/\s+/g, "_"),
    "conversion",
    chosenForm.form_name
      ?.toLowerCase()
      .replace(/\s+/g, "_")
      .replace(/[^a-z0-9_]/g, "") || "form",
    chosenScenario.scenario
      ?.toLowerCase()
      .replace(/\s+/g, "_")
      .replace(/[^a-z0-9_]/g, "") || "scenario",
  ].join("__");

  // Build and return ResolvedFee
  return {
    baseFee,
    additionalFees,
    stateFeeTotal,
    quoteRequired: false,
    feeScenarioKey,
    notes: notes || undefined,
  };
}





