import financeData from "@/data/finance/budget-annual.json";

export type Stage = "actual" | "revised" | "budget";

export type Receipts = {
  ownTax: number;
  ownNonTax: number;
  centralTaxShare: number;
  centralGrants: number;
  otherReceipts: number;
  borrowing: number;
};

export type Spending = {
  revenue: number;
  capitalOutlay: number;
  loansGiven: number;
  other: number;
};

export type OwnTaxBreakdown = {
  gst: number;
  salesTaxVat: number;
  excise: number;
  stampsRegistration: number;
  vehicles: number;
  electricity: number;
  landRevenue: number;
};

export type Sectors = Record<SectorKey, number>;

export type Figures = {
  receipts: Receipts;
  spending: Spending;
  ownTaxBreakdown: OwnTaxBreakdown | null;
  sectors: Sectors | null;
  interest?: number | null;
  pension?: number | null;
  debtOutstanding?: number | null;
};

export type FinanceYear = {
  year: string;
  latestStage: Stage;
  latest: Figures;
  budget: Figures | null;
  sourceRefs: { source: string; where: string }[];
};

export type FinanceData = {
  unit: string;
  fiscalYear: string;
  lastChecked: string;
  notes: string[];
  sources: Record<string, { title: string; url: string }>;
  years: FinanceYear[];
  offBudget: {
    guaranteesOutstanding: { amount: number; asOf: string; source: string };
    directCentralTransfers: { amount: number; year: string; source: string; where: string };
  };
};

export const finance = financeData as FinanceData;

export const RECEIPT_LABELS: Record<keyof Receipts, string> = {
  ownTax: "State's own taxes",
  ownNonTax: "State's own non-tax income",
  centralTaxShare: "Share of central taxes",
  centralGrants: "Grants from the Centre",
  otherReceipts: "Loan recoveries and other",
  borrowing: "Borrowing (net)",
};

export const RECEIPT_EXPLAIN: Record<keyof Receipts, string> = {
  ownTax: "GST, VAT, liquor excise, stamps and registration, vehicle tax",
  ownNonTax: "Mining royalties, fees, land sales, dividends",
  centralTaxShare: "Telangana's share of taxes the Centre collects, set by the Finance Commission",
  centralGrants: "Money from the Centre for specific schemes and purposes",
  otherReceipts: "Repaid loans and small capital receipts",
  borrowing: "Money borrowed to cover the gap between spending and income (the fiscal deficit)",
};

export const SPENDING_LABELS: Record<keyof Spending, string> = {
  revenue: "Day-to-day spending",
  capitalOutlay: "Building assets",
  loansGiven: "Loans given",
  other: "Inter-state settlements",
};

export const SPENDING_EXPLAIN: Record<keyof Spending, string> = {
  revenue: "Salaries, pensions, interest, subsidies and scheme payments",
  capitalOutlay: "Roads, irrigation projects, buildings and other assets",
  loansGiven: "Loans to state corporations, power companies and others",
  other: "Settlements with other states",
};

export const OWN_TAX_LABELS: Record<keyof OwnTaxBreakdown, string> = {
  gst: "State GST",
  salesTaxVat: "Sales tax / VAT",
  excise: "State excise (liquor)",
  stampsRegistration: "Stamps and registration",
  vehicles: "Vehicle tax",
  electricity: "Electricity duty",
  landRevenue: "Land revenue",
};

export const SECTOR_LABELS = {
  welfare: "SC, ST, OBC and minority welfare",
  education: "Education, sports, arts and culture",
  agriculture: "Agriculture and allied",
  socialWelfare: "Social welfare and nutrition",
  energy: "Energy",
  health: "Health and family welfare",
  irrigation: "Irrigation and flood control",
  urban: "Urban development",
  transport: "Transport",
  police: "Police",
} as const;

export type SectorKey = keyof typeof SECTOR_LABELS;

export const STAGE_LABELS: Record<Stage, string> = {
  actual: "Actual",
  revised: "Revised estimate",
  budget: "Budget estimate",
};

export const sum = (obj: Record<string, number>) =>
  Object.values(obj).reduce((a, b) => a + b, 0);

export const totalReceipts = (f: Figures) => sum(f.receipts);
export const totalSpending = (f: Figures) => sum(f.spending);

/** Money from the Centre (tax share + grants) as a share of receipts other than borrowing. */
export const centreShare = (f: Figures) => {
  const r = f.receipts;
  const nonBorrowed = totalReceipts(f) - r.borrowing;
  return (r.centralTaxShare + r.centralGrants) / nonBorrowed;
};

export const pctChange = (from: number, to: number) => (to - from) / from;

export const formatCrore = (n: number) =>
  `₹${Math.round(n).toLocaleString("en-IN")} cr`;

export const formatLakhCrore = (n: number) =>
  `₹${(n / 100000).toLocaleString("en-IN", { maximumFractionDigits: 2 })} lakh cr`;

export const formatPct = (x: number, signed = false) => {
  const v = Math.round(x * 100);
  return `${signed && v > 0 ? "+" : ""}${v}%`;
};
