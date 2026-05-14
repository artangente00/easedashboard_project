import { FilingRequest, ResolvedFee, EntityType } from "../../models/filings";
import dbaRaw from "../../data/dba_trade_name.json";

type DbaData = typeof dbaRaw;
type JurisdictionEntry = DbaData["jurisdictions"][number];
type DbaScenario = JurisdictionEntry["scenarios"][number];

/**
 * Determines whether a scenario's entity_type supports the given entity type
 */
function scenarioSupportsEntityType(
  scenarioEntityType: string,
  entityType: EntityType
): boolean {
  const scenarioLower = scenarioEntityType.toLowerCase();

  // "any" supports all entity types
  if (scenarioLower === "any") {
    return true;
  }

  // Single entity type matches
  if (scenarioLower === "corp" && entityType === EntityType.CORPORATION) {
    return true;
  }
  if (scenarioLower === "llc" && entityType === EntityType.LLC) {
    return true;
  }
  if (scenarioLower === "np" && entityType === EntityType.NONPROFIT) {
    return true;
  }

  // Combined entity types
  if (
    (scenarioLower === "corp_llc" || scenarioLower === "llc_corp") &&
    (entityType === EntityType.CORPORATION || entityType === EntityType.LLC)
  ) {
    return true;
  }

  if (
    scenarioLower === "corp_llc_np_series" &&
    (entityType === EntityType.CORPORATION ||
      entityType === EntityType.LLC ||
      entityType === EntityType.NONPROFIT)
  ) {
    return true;
  }

  // "any_non_np" supports all except NONPROFIT
  if (scenarioLower === "any_non_np" && entityType !== EntityType.NONPROFIT) {
    return true;
  }

  // Partnership entities
  if (
    scenarioLower === "gp_lp_llp_lllp" &&
    (entityType === EntityType.LP || entityType === EntityType.LLP)
  ) {
    return true;
  }

  // Unrecognized scenario entity type - no match
  return false;
}

/**
 * Chooses the best scenario based on expedite level
 */
function chooseScenarioBySpeed(
  scenarios: DbaScenario[],
  expediteLevel: string
): DbaScenario {
  if (scenarios.length === 0) {
    throw new Error("No scenarios available to choose from");
  }
  if (scenarios.length === 1) {
    return scenarios[0];
  }

  const isStandard = expediteLevel === "STANDARD";

  // Map filing_speed to a numeric priority (higher = faster)
  const getSpeedPriority = (speed: string): number => {
    const speedLower = speed.toLowerCase();
    if (speedLower === "ultra_expedited") return 3;
    if (speedLower === "expedited") return 2;
    if (speedLower === "standard" || speedLower === "unknown") return 1;
    return 1; // Default to standard priority
  };

  if (isStandard) {
    // For STANDARD: prefer standard/unknown, lowest fee
    const standardScenarios = scenarios.filter(
      (s) =>
        s.filing_speed.toLowerCase() === "standard" ||
        s.filing_speed.toLowerCase() === "unknown"
    );

    if (standardScenarios.length > 0) {
      // Sort by state_fee (lowest first), handling nulls
      const sorted = standardScenarios.sort((a, b) => {
        const feeA = a.state_fee ?? Infinity;
        const feeB = b.state_fee ?? Infinity;
        return feeA - feeB;
      });
      return sorted[0];
    }

    // Fallback: if no standard/unknown, pick lowest fee overall
    const sorted = scenarios.sort((a, b) => {
      const feeA = a.state_fee ?? Infinity;
      const feeB = b.state_fee ?? Infinity;
      return feeA - feeB;
    });
    return sorted[0];
  } else {
    // For non-standard: prefer fastest speed, then lowest fee
    // Sort by speed priority (descending), then by fee (ascending)
    const sorted = scenarios.sort((a, b) => {
      const priorityA = getSpeedPriority(a.filing_speed);
      const priorityB = getSpeedPriority(b.filing_speed);
      if (priorityA !== priorityB) {
        return priorityB - priorityA; // Descending (fastest first)
      }
      // Same speed priority, sort by fee
      const feeA = a.state_fee ?? Infinity;
      const feeB = b.state_fee ?? Infinity;
      return feeA - feeB; // Ascending (lowest first)
    });

    // Get the fastest speed available
    const fastestPriority = getSpeedPriority(sorted[0].filing_speed);
    const fastestScenarios = sorted.filter(
      (s) => getSpeedPriority(s.filing_speed) === fastestPriority
    );

    // Among fastest, pick lowest fee (or first if all fees are null)
    if (fastestScenarios.length === 1) {
      return fastestScenarios[0];
    }

    const feeSorted = fastestScenarios.sort((a, b) => {
      const feeA = a.state_fee ?? Infinity;
      const feeB = b.state_fee ?? Infinity;
      return feeA - feeB;
    });
    return feeSorted[0];
  }
}

/**
 * Resolves DBA/Trade Name fees from JSON data
 */
export function resolveDbaTradeNameFee(request: FilingRequest): ResolvedFee {
  // Find jurisdiction entry
  const jurisdiction = dbaRaw.jurisdictions.find(
    (entry) => entry.state.toLowerCase() === request.jurisdiction.toLowerCase()
  );

  if (!jurisdiction) {
    throw new Error(
      `Jurisdiction not found in dba_trade_name.json: ${request.jurisdiction}`
    );
  }

  // Check if DBA is allowed
  if (!jurisdiction.allows_dba) {
    const reason = jurisdiction.not_allowed_reason
      ? `: ${jurisdiction.not_allowed_reason}`
      : "";
    throw new Error(
      `DBA/Trade Name is not allowed in ${request.jurisdiction}${reason}`
    );
  }

  // Check if scenarios exist
  if (!jurisdiction.scenarios || jurisdiction.scenarios.length === 0) {
    throw new Error(
      `No scenarios found for DBA/Trade Name in ${request.jurisdiction}`
    );
  }

  // Filter scenarios by entity type
  let matchingScenarios = jurisdiction.scenarios.filter((scenario) =>
    scenarioSupportsEntityType(scenario.entity_type, request.entityType)
  );

  // Fallback to "any" if no entity-specific match
  if (matchingScenarios.length === 0) {
    matchingScenarios = jurisdiction.scenarios.filter(
      (scenario) => scenario.entity_type.toLowerCase() === "any"
    );
  }

  if (matchingScenarios.length === 0) {
    throw new Error(
      `No scenarios found for entity type ${request.entityType} in ${request.jurisdiction}`
    );
  }

  // Choose scenario by expedite level
  const chosenScenario = chooseScenarioBySpeed(
    matchingScenarios,
    request.expediteLevel
  );

  // Compute fees
  let baseFee: number;
  let stateFeeTotal: number;
  let quoteRequired: boolean;
  const additionalFees: Array<{ description: string; amount: number }> = [];

  if (chosenScenario.quote_required) {
    baseFee = 0;
    stateFeeTotal = 0;
    quoteRequired = true;
  } else {
    baseFee = chosenScenario.state_fee ?? 0;
    quoteRequired = false;

    // Add publication fee if required and not included
    if (chosenScenario.publication_required) {
      if (chosenScenario.publication_included_in_fee) {
        // Publication is included, just note it
        // (will be added to notes later)
      } else {
        // Add separate publication fee
        const pubFee = chosenScenario.publication_fee ?? 0;
        additionalFees.push({
          description: chosenScenario.publication_per_county
            ? "Publication fee (per county)"
            : "Publication fee",
          amount: pubFee,
        });
      }
    }

    // Add business license fee if required
    if (chosenScenario.business_license_required) {
      const licenseFee = chosenScenario.business_license_fee ?? 0;
      additionalFees.push({
        description: "Business license fee",
        amount: licenseFee,
      });
    }

    // Calculate total
    const additionalTotal = additionalFees.reduce(
      (sum, fee) => sum + fee.amount,
      0
    );
    stateFeeTotal = baseFee + additionalTotal;
  }

  // Build notes
  const notesParts: string[] = [];

  if (jurisdiction.special_notes && jurisdiction.special_notes.trim() !== "") {
    notesParts.push(jurisdiction.special_notes);
  }

  notesParts.push(chosenScenario.description);

  if (chosenScenario.county_level) {
    notesParts.push("County-level filing");
  }
  if (chosenScenario.city_level) {
    notesParts.push("City-level filing");
  }

  if (
    chosenScenario.publication_required &&
    chosenScenario.publication_included_in_fee
  ) {
    notesParts.push("Publication included in fee");
  }

  const notes = notesParts.join(". ");

  // Build fee scenario key
  const feeScenarioKey = [
    jurisdiction.state.toLowerCase().replace(/\s+/g, "_"),
    "dba",
    chosenScenario.scenario_code,
  ].join("__");

  // Build and return ResolvedFee
  const resolved: ResolvedFee = {
    baseFee,
    additionalFees,
    stateFeeTotal: quoteRequired ? 0 : stateFeeTotal,
    quoteRequired,
    feeScenarioKey,
    notes: quoteRequired
      ? `Quote required; filing_level=${jurisdiction.filing_level}, description=${chosenScenario.description}${
          chosenScenario.state_fee !== null
            ? `, sample state_fee=${chosenScenario.state_fee}`
            : ""
        }`
      : notes,
  };

  return resolved;
}

