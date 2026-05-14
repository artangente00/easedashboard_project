import {
  FilingRequest,
  ResolvedFee,
  EntityType,
  DomesticOrForeign,
  ExpediteLevel,
  DeliveryMethod,
} from "../../models/filings";
import certificateOfAuthorityRaw from "../../data/certificate_of_authority.json";

// Type definitions for certificate of authority JSON structure
type CertificateOfAuthorityData =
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
    fees: Array<{
      scenario: string;
      fee_type: string;
      delivery_method: string;
      processing_speed: string;
      entity_type_applicability?: string | string[];
      amount: number;
      currency?: string;
      notes?: string;
    }>;
  }>;
};

type FormEntry = JurisdictionEntry["forms"][number];
type FeeEntry = FormEntry["fees"][number];

/**
 * Normalizes the certificate of authority data structure to always be an array of jurisdictions
 */
function normalizeJurisdictions(
  data: CertificateOfAuthorityData
): JurisdictionEntry[] {
  if (Array.isArray(data)) {
    return data;
  }
  if (data && typeof data === "object" && "jurisdictions" in data) {
    return (data as { jurisdictions: JurisdictionEntry[] }).jurisdictions;
  }
  throw new Error("Invalid certificate_of_authority.json structure");
}

/**
 * Maps EntityType enum to strings used in applies_to_entities arrays
 */
function entityTypeMatches(
  entityType: EntityType,
  appliesToEntities: string[]
): boolean {
  const entityTypeStr = entityType.toString();

  // Check for exact matches or partial matches
  for (const appliesTo of appliesToEntities) {
    const appliesToLower = appliesTo.toLowerCase();

    // Direct matches
    if (
      appliesToLower.includes("corporation") &&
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
      speedLower === "24_hour" ||
      speedLower.includes("24")
    );
  }

  if (levelUpper === "SAME_DAY") {
    return speedLower === "same_day" || speedLower.includes("same");
  }

  if (levelUpper === "TWO_HOUR") {
    return (
      speedLower === "two_hour" ||
      speedLower.includes("2-hour") ||
      speedLower.includes("2 hour")
    );
  }

  // For ultra expedited or one hour, check for those specific values
  if (
    speedLower === "one_hour" ||
    speedLower.includes("1-hour") ||
    speedLower.includes("1 hour")
  ) {
    return levelUpper === "TWO_HOUR"; // Map to closest available
  }

  return false;
}

/**
 * Maps DeliveryMethod to delivery_method values in JSON
 */
function deliveryMethodMatches(
  deliveryMethod: DeliveryMethod,
  jsonDeliveryMethod: string
): boolean {
  const methodUpper = deliveryMethod.toString();
  const jsonLower = jsonDeliveryMethod.toLowerCase();

  if (methodUpper === "ONLINE" || methodUpper === "PORTAL") {
    return (
      jsonLower.includes("online") ||
      jsonLower === "online_only" ||
      jsonLower === "online_or_paper" ||
      jsonLower === "paper_or_online"
    );
  }

  if (methodUpper === "PAPER_MAIL" || methodUpper === "IN_PERSON") {
    return (
      jsonLower.includes("paper") ||
      jsonLower === "paper_or_online" ||
      jsonLower === "online_or_paper"
    );
  }

  // If JSON says "paper_or_online" or "online_or_paper", it matches both
  if (jsonLower === "paper_or_online" || jsonLower === "online_or_paper") {
    return true;
  }

  return false;
}

/**
 * Gets priority for processing speed (higher = faster)
 */
function getSpeedPriority(processingSpeed: string): number {
  const speedLower = processingSpeed.toLowerCase();
  if (speedLower === "one_hour" || speedLower.includes("1-hour")) return 6;
  if (speedLower === "two_hour" || speedLower.includes("2-hour")) return 5;
  if (speedLower === "same_day" || speedLower.includes("same")) return 4;
  if (speedLower === "24_hour" || speedLower.includes("24")) return 3;
  if (speedLower === "expedited") return 2;
  if (speedLower === "standard" || speedLower === "unknown") return 1;
  return 1;
}

/**
 * Resolves Certificate of Authority (Foreign Qualification) fees
 * Note: Certificate of Authority is specifically for FOREIGN entities
 */
export function resolveCertificateOfAuthorityFee(
  request: FilingRequest
): ResolvedFee {
  // Certificate of Authority is for foreign qualification only
  if (request.domesticOrForeign !== DomesticOrForeign.FOREIGN) {
    throw new Error(
      "Certificate of Authority is only applicable for FOREIGN entities. Use STATE_REGISTRATION for domestic entities."
    );
  }

  const jurisdictions = normalizeJurisdictions(certificateOfAuthorityRaw as any);

  // Find jurisdiction
  const jurisdiction = jurisdictions.find(
    (entry) =>
      entry.jurisdiction.toLowerCase() === request.jurisdiction.toLowerCase()
  );

  if (!jurisdiction) {
    throw new Error(
      `Jurisdiction not found in certificate_of_authority.json: ${request.jurisdiction}`
    );
  }

  if (!jurisdiction.forms || jurisdiction.forms.length === 0) {
    throw new Error(
      `No forms found for Certificate of Authority in ${request.jurisdiction}`
    );
  }

  // Filter forms by entity type
  const matchingForms = jurisdiction.forms.filter((form) =>
    entityTypeMatches(request.entityType, form.applies_to_entities)
  );

  if (matchingForms.length === 0) {
    throw new Error(
      `No forms found for entity type ${request.entityType} in ${request.jurisdiction} for Certificate of Authority`
    );
  }

  // For each matching form, find matching fees
  const candidateFees: Array<{
    form: FormEntry;
    fee: FeeEntry;
    isExpediteAddon: boolean;
  }> = [];

  for (const form of matchingForms) {
    for (const fee of form.fees) {
      // Check entity type applicability if specified
      if (fee.entity_type_applicability) {
        const applicability =
          typeof fee.entity_type_applicability === "string"
            ? [fee.entity_type_applicability]
            : fee.entity_type_applicability;
        if (!entityTypeMatches(request.entityType, applicability)) {
          continue;
        }
      }

      // Check delivery method
      if (
        fee.delivery_method &&
        !deliveryMethodMatches(request.deliveryMethod, fee.delivery_method)
      ) {
        continue;
      }

      // Check if this is a base filing fee or expedite addon
      const isExpediteAddon = fee.fee_type === "expedite_addon";

      if (isExpediteAddon) {
        // For expedite addons, check if processing speed matches expedite level
        if (
          fee.processing_speed &&
          expediteLevelMatches(request.expediteLevel, fee.processing_speed)
        ) {
          candidateFees.push({ form, fee, isExpediteAddon: true });
        }
      } else {
        // For base fees, check if processing speed matches (should be standard for base)
        if (
          !fee.processing_speed ||
          fee.processing_speed.toLowerCase() === "standard" ||
          fee.processing_speed.toLowerCase() === "unknown" ||
          (request.expediteLevel === ExpediteLevel.STANDARD &&
            (fee.processing_speed.toLowerCase() === "standard" ||
              fee.processing_speed.toLowerCase() === "unknown"))
        ) {
          candidateFees.push({ form, fee, isExpediteAddon: false });
        }
      }
    }
  }

  if (candidateFees.length === 0) {
    throw new Error(
      `No matching fees found for Certificate of Authority in ${request.jurisdiction} with entity type ${request.entityType}, delivery method ${request.deliveryMethod}, and expedite level ${request.expediteLevel}`
    );
  }

  // Separate base fees from expedite addons
  const baseFees = candidateFees.filter((c) => !c.isExpediteAddon);
  const expediteAddons = candidateFees.filter((c) => c.isExpediteAddon);

  // Choose best base fee (prefer lowest amount, or first if amounts are null)
  let chosenBaseFee: { form: FormEntry; fee: FeeEntry } | null = null;

  if (baseFees.length > 0) {
    // Sort by amount (lowest first), handling nulls
    const sorted = baseFees.sort((a, b) => {
      const amountA = a.fee.amount ?? Infinity;
      const amountB = b.fee.amount ?? Infinity;
      return amountA - amountB;
    });
    chosenBaseFee = { form: sorted[0].form, fee: sorted[0].fee };
  } else {
    // Fallback: use first available fee even if it's an expedite addon
    // (shouldn't happen, but handle gracefully)
    if (expediteAddons.length > 0) {
      chosenBaseFee = {
        form: expediteAddons[0].form,
        fee: expediteAddons[0].fee,
      };
    }
  }

  if (!chosenBaseFee) {
    throw new Error(
      `Could not determine base filing fee for Certificate of Authority in ${request.jurisdiction}`
    );
  }

  // Choose best expedite addon if expedite level is not STANDARD
  let chosenExpediteAddon: FeeEntry | null = null;

  if (
    request.expediteLevel !== ExpediteLevel.STANDARD &&
    expediteAddons.length > 0
  ) {
    // Sort by speed priority (highest first), then by amount (lowest first)
    const sorted = expediteAddons.sort((a, b) => {
      const priorityA = getSpeedPriority(a.fee.processing_speed || "standard");
      const priorityB = getSpeedPriority(b.fee.processing_speed || "standard");
      if (priorityA !== priorityB) {
        return priorityB - priorityA; // Descending (fastest first)
      }
      // Same priority, sort by amount
      const amountA = a.fee.amount ?? Infinity;
      const amountB = b.fee.amount ?? Infinity;
      return amountA - amountB; // Ascending (lowest first)
    });

    // Get the fastest available
    const fastestPriority = getSpeedPriority(
      sorted[0].fee.processing_speed || "standard"
    );
    const fastestAddons = sorted.filter(
      (c) =>
        getSpeedPriority(c.fee.processing_speed || "standard") ===
        fastestPriority
    );

    // Among fastest, pick lowest amount
    const sortedByAmount = fastestAddons.sort((a, b) => {
      const amountA = a.fee.amount ?? Infinity;
      const amountB = b.fee.amount ?? Infinity;
      return amountA - amountB;
    });

    chosenExpediteAddon = sortedByAmount[0].fee;
  }

  // Calculate fees
  const baseFee = chosenBaseFee.fee.amount ?? 0;
  const additionalFees: Array<{ description: string; amount: number }> = [];

  // Add expedite addon if applicable
  if (chosenExpediteAddon) {
    const expediteAmount = chosenExpediteAddon.amount ?? 0;
    if (expediteAmount > 0) {
      additionalFees.push({
        description: `Expedited processing (${chosenExpediteAddon.processing_speed})`,
        amount: expediteAmount,
      });
    }
  }

  // Handle per_entity_addon fees if present (for mass filings)
  for (const candidate of candidateFees) {
    if (
      candidate.fee.fee_type === "per_entity_addon" &&
      candidate.form === chosenBaseFee.form
    ) {
      const addonAmount = candidate.fee.amount ?? 0;
      if (addonAmount > 0) {
        additionalFees.push({
          description: candidate.fee.scenario || "Per entity addon",
          amount: addonAmount,
        });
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

  if (chosenBaseFee.form.notes) {
    notesParts.push(chosenBaseFee.form.notes);
  }

  if (chosenBaseFee.fee.scenario) {
    notesParts.push(chosenBaseFee.fee.scenario);
  }

  if (chosenBaseFee.fee.notes) {
    notesParts.push(chosenBaseFee.fee.notes);
  }

  if (jurisdiction.no_specific_form) {
    notesParts.push(
      "No standalone Certificate of Authority form; filing uses alternative method"
    );
  }

  const notes = notesParts.join(". ");

  // Build fee scenario key
  const feeScenarioKey = [
    jurisdiction.jurisdiction.toLowerCase().replace(/\s+/g, "_"),
    "certificate_of_authority",
    chosenBaseFee.form.form_name
      ?.toLowerCase()
      .replace(/\s+/g, "_")
      .replace(/[^a-z0-9_]/g, "") || "form",
    chosenBaseFee.fee.scenario
      ?.toLowerCase()
      .replace(/\s+/g, "_")
      .replace(/[^a-z0-9_]/g, "") || "standard",
  ].join("__");

  // Build and return ResolvedFee
  return {
    baseFee,
    additionalFees,
    stateFeeTotal,
    quoteRequired: false, // Certificate of Authority typically doesn't require quotes
    feeScenarioKey,
    notes: notes || undefined,
  };
}





