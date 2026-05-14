// Core filing models and types

export enum FilingType {
  STATE_REGISTRATION = "STATE_REGISTRATION",
  DBA_TRADE_NAME = "DBA_TRADE_NAME",
  STATEMENT_OF_CHANGE = "STATEMENT_OF_CHANGE",
  AMENDMENT = "AMENDMENT",
  CERTIFICATE_OF_AUTHORITY = "CERTIFICATE_OF_AUTHORITY",
  CERTIFICATE_OF_GOOD_STANDING = "CERTIFICATE_OF_GOOD_STANDING",
  PERIODIC_REPORT = "PERIODIC_REPORT",
  CONVERSION = "CONVERSION",
  REINSTATEMENT = "REINSTATEMENT",
  STATEMENT_CURING_DELINQUENCY = "STATEMENT_CURING_DELINQUENCY",
  COMPANY_STATUS_REPORT = "COMPANY_STATUS_REPORT",
  COMPANY_CERTIFIED_COPY = "COMPANY_CERTIFIED_COPY",
  AD_HOC = "AD_HOC",
}

export enum EntityType {
  LLC = "LLC",
  CORPORATION = "CORPORATION",
  LP = "LP",
  LLP = "LLP",
  NONPROFIT = "NONPROFIT",
}

export enum DomesticOrForeign {
  DOMESTIC = "DOMESTIC",
  FOREIGN = "FOREIGN",
}

export enum ExpediteLevel {
  STANDARD = "STANDARD",
  EXPEDITED_STANDARD = "EXPEDITED_STANDARD",
  NEXT_DAY = "NEXT_DAY",
  SAME_DAY = "SAME_DAY",
  TWO_HOUR = "TWO_HOUR",
}

export enum DeliveryMethod {
  ONLINE = "ONLINE",
  PAPER_MAIL = "PAPER_MAIL",
  PORTAL = "PORTAL",
  IN_PERSON = "IN_PERSON",
}

export interface FilingRequest {
  filingType: FilingType;
  entityType: EntityType;
  jurisdiction: string; // State name or code
  domesticOrForeign: DomesticOrForeign | null;
  expediteLevel: ExpediteLevel;
  deliveryMethod: DeliveryMethod;
  additionalParameters?: Record<string, any>;
}

export interface ResolvedFee {
  baseFee: number;
  additionalFees: Array<{
    description: string;
    amount: number;
  }>;
  stateFeeTotal: number;
  quoteRequired: boolean;
  feeScenarioKey: string;
  notes?: string;
}

export interface FilingPricing {
  resolvedFee: ResolvedFee;
  eliteMargin: number;
  totalClientCharge: number;
}





