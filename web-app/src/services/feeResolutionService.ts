import { FilingRequest, FilingPricing, ResolvedFee } from "../models/filings";
import { resolveStateRegistrationLlcFee } from "./adapters/state_registration_llc_adapter";
import { resolveStateRegistrationCorpFee } from "./adapters/state_registration_corp_adapter";
import { resolveDbaTradeNameFee } from "./adapters/dba_trade_name_adapter";
import { resolveStatementOfChangeRaRoFee } from "./adapters/statement_of_change_ra_ro_adapter";
import { resolveAmendmentRaRoFee } from "./adapters/amendment_filings_adapter";
import { resolveCertificateOfAuthorityFee } from "./adapters/certificate_of_authority_adapter";
import { resolveConversionFee } from "./adapters/conversion_filings_adapter";
import { resolveReinstatementCureFee } from "./adapters/reinstatement_cure_delinquency_adapter";

/**
 * Resolves fees for a filing request and calculates total pricing
 */
export function resolveFeeForFilingRequest(
  request: FilingRequest,
  eliteMargin: number
): FilingPricing {
  let resolvedFee: ResolvedFee;

  switch (request.filingType) {
    case "CERTIFICATE_OF_AUTHORITY":
      resolvedFee = resolveCertificateOfAuthorityFee(request);
      break;

    case "STATE_REGISTRATION":
      if (request.entityType === "LLC") {
        resolvedFee = resolveStateRegistrationLlcFee(request);
      } else if (request.entityType === "CORPORATION") {
        resolvedFee = resolveStateRegistrationCorpFee(request);
      } else {
        throw new Error(
          `STATE_REGISTRATION fee resolution not implemented for entityType=${request.entityType}`
        );
      }
      break;

    case "DBA_TRADE_NAME":
      resolvedFee = resolveDbaTradeNameFee(request);
      break;

    case "STATEMENT_OF_CHANGE":
      resolvedFee = resolveStatementOfChangeRaRoFee(request);
      break;

    case "AMENDMENT":
      resolvedFee = resolveAmendmentRaRoFee(request);
      break;

    case "CONVERSION":
      resolvedFee = resolveConversionFee(request);
      break;

    case "REINSTATEMENT":
    case "STATEMENT_CURING_DELINQUENCY":
      resolvedFee = resolveReinstatementCureFee(request);
      break;

    default:
      throw new Error(
        `Fee resolution not implemented yet for filingType=${request.filingType}`
      );
  }

  // Calculate total client charge
  const totalClientCharge = resolvedFee.stateFeeTotal + eliteMargin;

  return {
    resolvedFee,
    eliteMargin,
    totalClientCharge,
  };
}

