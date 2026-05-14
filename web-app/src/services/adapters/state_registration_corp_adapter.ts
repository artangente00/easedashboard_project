import { FilingRequest, ResolvedFee } from "../../models/filings";
import stateRegistrationCorpRaw from "../../data/state_registration_corp.json";

type CorpRegistrationData = typeof stateRegistrationCorpRaw;
type StateEntry = CorpRegistrationData["state_corp_registration_fees"][number];

interface FilingOption {
  id: string;
  fee_usd: number;
  details: string | null;
}

interface AnnualReportBlock {
  required: boolean;
  type: "fixed" | "variable" | "not_applicable";
  scenarios: Array<{
    id: string;
    fee_usd: number;
    details: string | null;
  }>;
}

/**
 * Resolves state registration Corporation fees from JSON data
 */
export function resolveStateRegistrationCorpFee(
  request: FilingRequest
): ResolvedFee {
  // Validate entity type
  if (request.entityType !== "CORPORATION") {
    throw new Error(
      `resolveStateRegistrationCorpFee only supports CORPORATION entity type, got: ${request.entityType}`
    );
  }

  // Validate domestic/foreign
  if (!request.domesticOrForeign || (request.domesticOrForeign !== "DOMESTIC" && request.domesticOrForeign !== "FOREIGN")) {
    throw new Error(
      `domesticOrForeign must be "DOMESTIC" or "FOREIGN", got: ${request.domesticOrForeign}`
    );
  }

  // Find state entry
  const stateEntry = stateRegistrationCorpRaw.state_corp_registration_fees.find(
    (entry) => entry.state.toLowerCase() === request.jurisdiction.toLowerCase()
  );

  if (!stateEntry) {
    throw new Error(
      `State not found in state_registration_corp.json: ${request.jurisdiction}`
    );
  }

  // Handle annual report if requested
  if (request.additionalParameters?.filingSubType === "ANNUAL_REPORT") {
    return resolveAnnualReportFee(request, stateEntry);
  }

  // Handle regular state registration filing
  return resolveRegistrationFilingFee(request, stateEntry);
}

/**
 * Resolves annual report fees
 */
function resolveAnnualReportFee(
  request: FilingRequest,
  stateEntry: StateEntry
): ResolvedFee {
  if (!request.domesticOrForeign) {
    throw new Error('domesticOrForeign is required for annual report resolution');
  }
  const annualReportBlock: AnnualReportBlock =
    (request.domesticOrForeign === "DOMESTIC"
      ? stateEntry.domestic_annual_report
      : stateEntry.foreign_annual_report) as AnnualReportBlock;

  if (!annualReportBlock) {
    throw new Error(
      `Annual report block not found for ${request.domesticOrForeign} in ${request.jurisdiction}`
    );
  }

  if (annualReportBlock.type === "not_applicable") {
    throw new Error(
      `Annual reports are not applicable for ${request.domesticOrForeign} Corporations in ${request.jurisdiction}`
    );
  }

  // Get the first scenario (as per requirements)
  const annualScenario = annualReportBlock.scenarios[0];

  if (!annualScenario) {
    throw new Error(
      `No annual report scenarios found for ${request.domesticOrForeign} in ${request.jurisdiction}`
    );
  }

  let baseFee: number;
  let quoteRequired: boolean;

  if (annualReportBlock.type === "fixed") {
    baseFee = annualScenario.fee_usd;
    quoteRequired = false;
  } else if (annualReportBlock.type === "variable") {
    baseFee = 0;
    quoteRequired = true;
  } else {
    throw new Error(
      `Unsupported annual report type: ${annualReportBlock.type}`
    );
  }

  const feeScenarioKey = [
    request.jurisdiction.toLowerCase().replace(/\s+/g, "_"),
    request.domesticOrForeign === "DOMESTIC" ? "domestic_corp_annual" : "foreign_corp_annual",
    annualScenario.id,
  ].join("__");

  return {
    baseFee,
    additionalFees: [],
    stateFeeTotal: baseFee,
    quoteRequired,
    feeScenarioKey,
    notes: annualScenario.details || undefined,
  };
}

/**
 * Resolves regular state registration filing fees
 */
function resolveRegistrationFilingFee(
  request: FilingRequest,
  stateEntry: StateEntry
): ResolvedFee {
  if (!request.domesticOrForeign) {
    throw new Error('domesticOrForeign is required for registration filing resolution');
  }
  // Get the appropriate filings array
  const filings: FilingOption[] =
    request.domesticOrForeign === "DOMESTIC"
      ? stateEntry.domestic_corp_filings
      : stateEntry.foreign_corp_filings;

  if (!filings || filings.length === 0) {
    throw new Error(
      `No ${request.domesticOrForeign.toLowerCase()} Corporation filings found for ${request.jurisdiction}`
    );
  }

  // Infer delivery method from details
  const inferredDeliveryMethod = inferDeliveryMethod(request.deliveryMethod);

  // Filter filings by delivery method
  const matchingFilings = filings.filter((filing) => {
    if (!filing.details) return false;
    const detailsLower = filing.details.toLowerCase();

    // Check if details match the inferred delivery method
    if (inferredDeliveryMethod === "ONLINE") {
      return detailsLower.includes("online");
    } else if (inferredDeliveryMethod === "PAPER_MAIL" || inferredDeliveryMethod === "IN_PERSON") {
      return (
        detailsLower.includes("paper") ||
        detailsLower.includes("mail") ||
        detailsLower.includes("walk in") ||
        detailsLower.includes("walk-in") ||
        detailsLower.includes("fax")
      );
    }
    return true; // If we can't determine, include it
  });

  if (matchingFilings.length === 0) {
    // Fallback: use all filings if no match found
    // This is a fallback behavior when no delivery method match is found
    console.warn(
      `No filings matched delivery method ${request.deliveryMethod} for ${request.jurisdiction}, using all options as fallback`
    );
    matchingFilings.push(...filings);
  }

  // Choose the best match based on expedite level
  const chosenFiling = chooseFilingByExpediteLevel(
    matchingFilings,
    request.expediteLevel
  );

  if (!chosenFiling) {
    // Final fallback: use first entry in array
    console.warn(
      `Could not determine filing option for ${request.jurisdiction} with expedite level ${request.expediteLevel}, using first entry as fallback`
    );
    return {
      baseFee: filings[0].fee_usd,
      additionalFees: [],
      stateFeeTotal: filings[0].fee_usd,
      quoteRequired: false,
      feeScenarioKey: [
        request.jurisdiction.toLowerCase().replace(/\s+/g, "_"),
        request.domesticOrForeign === "DOMESTIC" ? "domestic_corp" : "foreign_corp",
        filings[0].id,
      ].join("__"),
      notes: filings[0].details || undefined,
    };
  }

  // Build fee scenario key
  const feeScenarioKey = [
    request.jurisdiction.toLowerCase().replace(/\s+/g, "_"),
    request.domesticOrForeign === "DOMESTIC" ? "domestic_corp" : "foreign_corp",
    chosenFiling.id,
  ].join("__");

  return {
    baseFee: chosenFiling.fee_usd,
    additionalFees: [],
    stateFeeTotal: chosenFiling.fee_usd,
    quoteRequired: false,
    feeScenarioKey,
    notes: chosenFiling.details || undefined,
  };
}

/**
 * Infers delivery method from request
 */
function inferDeliveryMethod(
  deliveryMethod: string
): "ONLINE" | "PAPER_MAIL" | "IN_PERSON" | "PORTAL" {
  const methodUpper = deliveryMethod.toUpperCase();
  if (methodUpper === "ONLINE" || methodUpper === "PORTAL") {
    return "ONLINE";
  }
  if (methodUpper === "IN_PERSON") {
    return "IN_PERSON";
  }
  return "PAPER_MAIL";
}

/**
 * Chooses the best filing option based on expedite level
 */
function chooseFilingByExpediteLevel(
  filings: FilingOption[],
  expediteLevel: string
): FilingOption | null {
  if (filings.length === 0) return null;
  if (filings.length === 1) return filings[0];

  const isStandard = expediteLevel === "STANDARD";

  // Extract time information from details
  const filingsWithTime = filings.map((filing) => {
    const details = filing.details?.toLowerCase() || "";
    const isExpedited =
      details.includes("expedited") || details.includes("priority");
    
    // Extract time (e.g., "2 days", "7 days", "same day", "24 hours")
    let timeDays: number | null = null;
    const timeMatch = details.match(/(\d+)\s*days?/);
    if (timeMatch) {
      timeDays = parseInt(timeMatch[1], 10);
    } else if (details.includes("same day") || details.includes("same-day")) {
      timeDays = 0;
    } else if (details.includes("24 hours") || details.includes("1 day")) {
      timeDays = 1;
    }

    return {
      filing,
      isExpedited,
      timeDays,
    };
  });

  if (isStandard) {
    // For STANDARD: prefer non-expedited, longer time frame
    const nonExpedited = filingsWithTime.filter((f) => !f.isExpedited);
    if (nonExpedited.length > 0) {
      // Sort by time (longest first) and return first
      const sorted = nonExpedited.sort((a, b) => {
        if (a.timeDays === null && b.timeDays === null) return 0;
        if (a.timeDays === null) return 1;
        if (b.timeDays === null) return -1;
        return b.timeDays - a.timeDays; // Descending
      });
      return sorted[0].filing;
    }
    // Fallback: return first non-expedited or first overall
    return filingsWithTime.find((f) => !f.isExpedited)?.filing || filings[0];
  } else {
    // For non-standard: prefer expedited, shorter time frame
    const expedited = filingsWithTime.filter((f) => f.isExpedited);
    if (expedited.length > 0) {
      // Sort by time (shortest first) and return first
      const sorted = expedited.sort((a, b) => {
        if (a.timeDays === null && b.timeDays === null) return 0;
        if (a.timeDays === null) return 1;
        if (b.timeDays === null) return -1;
        return a.timeDays - b.timeDays; // Ascending
      });
      return sorted[0].filing;
    }
    // Fallback: return first expedited or first overall
    return filingsWithTime.find((f) => f.isExpedited)?.filing || filings[0];
  }
}





