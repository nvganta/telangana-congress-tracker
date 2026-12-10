"use client";

import { useMemo, useState } from "react";
import {
  Sankey,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Legend,
  LineChart,
  Line,
} from "recharts";
import {
  finance,
  Figures,
  Receipts,
  Spending,
  OwnTaxBreakdown,
  SectorKey,
  RECEIPT_LABELS,
  RECEIPT_EXPLAIN,
  SPENDING_LABELS,
  SPENDING_EXPLAIN,
  OWN_TAX_LABELS,
  SECTOR_LABELS,
  STAGE_LABELS,
  totalReceipts,
  totalSpending,
  centreShare,
  pctChange,
  formatCrore,
  formatLakhCrore,
  formatPct,
} from "@/lib/finance";

// Colours: one per money source, reused wherever that source appears.
const SOURCE_COLORS: Record<keyof Receipts, string> = {
  ownTax: "#0099ff",
  ownNonTax: "#33bbff",
  centralTaxShare: "#00ff88",
  centralGrants: "#66ffb3",
  otherReceipts: "#8b949e",
  borrowing: "#ffcc00",
};
const SPEND_COLOR = "#ff6600";

// Short names keep the money map readable on a phone.
const SHORT_RECEIPT: Record<keyof Receipts, string> = {
  ownTax: "Own taxes",
  ownNonTax: "Own non-tax",
  centralTaxShare: "Central tax share",
  centralGrants: "Central grants",
  otherReceipts: "Other",
  borrowing: "Borrowing",
};
const SHORT_SPENDING: Record<keyof Spending, string> = {
  revenue: "Day-to-day",
  capitalOutlay: "Assets",
  loansGiven: "Loans given",
  other: "Other",
};
const MID_COLOR = "#e6edf3";

const tooltipStyle = {
  background: "#111820",
  border: "1px solid #1e2a3a",
  borderRadius: "4px",
  fontSize: "11px",
  color: "#e6edf3",
};

const RECEIPT_KEYS = Object.keys(RECEIPT_LABELS) as (keyof Receipts)[];
const SPENDING_KEYS = Object.keys(SPENDING_LABELS) as (keyof Spending)[];
const OWN_TAX_KEYS = Object.keys(OWN_TAX_LABELS) as (keyof OwnTaxBreakdown)[];
const SECTOR_KEYS = Object.keys(SECTOR_LABELS) as SectorKey[];

function SectionTitle({ children, sub }: { children: React.ReactNode; sub?: string }) {
  return (
    <div className="mb-4">
      <h2 className="text-[11px] tracking-[0.3em] text-text-secondary font-semibold">{children}</h2>
      {sub && <p className="text-[11px] text-text-muted mt-1 leading-relaxed">{sub}</p>}
    </div>
  );
}

type SankeyNodeProps = {
  x: number;
  y: number;
  width: number;
  height: number;
  index: number;
  payload: { name: string; value: number; color: string; side: "left" | "mid" | "right" };
};

function MoneyNode(props: SankeyNodeProps) {
  const { x, y, width, height, payload } = props;
  const isLeft = payload.side === "left";
  const isMid = payload.side === "mid";
  const labelX = isLeft ? x + width + 6 : x - 6;
  const anchor = isLeft ? "start" : "end";
  const cy = y + height / 2;
  return (
    <g>
      <rect x={x} y={y} width={width} height={Math.max(height, 1)} fill={payload.color} fillOpacity={0.9} rx={1} />
      {!isMid && (
        <>
          <text x={labelX} y={cy - 2} textAnchor={anchor} fontSize={10} fill="#e6edf3">
            {payload.name}
          </text>
          <text x={labelX} y={cy + 10} textAnchor={anchor} fontSize={9} fill="#8b949e">
            {formatCrore(payload.value)}
          </text>
        </>
      )}
    </g>
  );
}

function MoneyMap({ f }: { f: Figures }) {
  const data = useMemo(() => {
    // Items under 0.5% of the total are too thin to draw and their labels collide.
    const total = totalSpending(f);
    const sources = RECEIPT_KEYS.filter((k) => f.receipts[k] > total * 0.005);
    const sinks = SPENDING_KEYS.filter((k) => f.spending[k] > total * 0.005);
    const nodes = [
      ...sources.map((k) => ({ name: SHORT_RECEIPT[k], color: SOURCE_COLORS[k], side: "left" as const })),
      { name: "State budget", color: MID_COLOR, side: "mid" as const },
      ...sinks.map((k) => ({ name: SHORT_SPENDING[k], color: SPEND_COLOR, side: "right" as const })),
    ];
    const mid = sources.length;
    const links = [
      ...sources.map((k, i) => ({ source: i, target: mid, value: f.receipts[k] })),
      ...sinks.map((k, i) => ({ source: mid, target: mid + 1 + i, value: f.spending[k] })),
    ];
    return { nodes, links };
  }, [f]);

  return (
    <div className="h-[380px] md:h-[420px]">
      <ResponsiveContainer width="100%" height="100%">
        <Sankey
          data={data}
          node={(p: unknown) => <MoneyNode {...(p as SankeyNodeProps)} />}
          link={{ stroke: "#1e3a5f", strokeOpacity: 0.55 }}
          nodePadding={22}
          nodeWidth={8}
          sort={false}
          margin={{ top: 10, bottom: 10, left: 4, right: 4 }}
        >
          <Tooltip
            contentStyle={tooltipStyle}
            formatter={(v) => formatCrore(Number(v))}
          />
        </Sankey>
      </ResponsiveContainer>
    </div>
  );
}

function StatCard({ value, label, note, color }: { value: string; label: string; note?: string; color: string }) {
  return (
    <div className="glow-card p-4">
      <div className={`text-base md:text-xl font-bold ${color}`}>{value}</div>
      <div className="text-[9px] text-text-muted tracking-wider mt-1">{label}</div>
      {note && <div className="text-[10px] text-text-secondary mt-2 leading-snug">{note}</div>}
    </div>
  );
}

function DiffCell({ planned, got }: { planned: number; got: number }) {
  const d = pctChange(planned, got);
  const color = Math.abs(d) < 0.05 ? "text-text-secondary" : d < 0 ? "text-accent-red" : "text-accent-green";
  return <span className={`font-semibold ${color}`}>{formatPct(d, true)}</span>;
}

export default function MoneyPage() {
  const years = finance.years;
  const [yearIdx, setYearIdx] = useState(years.map((yr) => yr.latestStage).lastIndexOf("actual"));
  const y = years[yearIdx];
  const f = y.latest;
  const stageLabel = STAGE_LABELS[y.latestStage];

  const spendTotal = totalSpending(f);
  const ownShare = (f.receipts.ownTax + f.receipts.ownNonTax) / (totalReceipts(f) - f.receipts.borrowing);

  const compareRows = y.budget && y.latestStage !== "budget"
    ? [
        ...RECEIPT_KEYS.filter((k) => k !== "otherReceipts").map((k) => ({
          label: RECEIPT_LABELS[k],
          planned: y.budget!.receipts[k],
          got: f.receipts[k],
        })),
        ...SPENDING_KEYS.filter((k) => k !== "other").map((k) => ({
          label: SPENDING_LABELS[k],
          planned: y.budget!.spending[k],
          got: f.spending[k],
        })),
      ]
    : [];

  const sectorData = f.sectors
    ? SECTOR_KEYS.map((k): Record<string, string | number> => ({
        name: SECTOR_LABELS[k],
        [stageLabel]: f.sectors![k],
        ...(y.budget?.sectors && y.latestStage !== "budget" ? { "Budget estimate": y.budget.sectors[k] } : {}),
      })).sort((a, b) => Number(b[stageLabel]) - Number(a[stageLabel]))
    : null;

  const taxData = f.ownTaxBreakdown
    ? OWN_TAX_KEYS.filter((k) => f.ownTaxBreakdown![k] >= 100).map((k) => ({
        name: OWN_TAX_LABELS[k],
        [stageLabel]: f.ownTaxBreakdown![k],
        ...(y.budget?.ownTaxBreakdown && y.latestStage !== "budget" ? { "Budget estimate": y.budget.ownTaxBreakdown[k] } : {}),
      }))
    : null;

  const trend = years.map((yr) => ({
    year: yr.latestStage === "actual" ? yr.year : `${yr.year} ${yr.latestStage === "revised" ? "(RE)" : "(BE)"}`,
    "Interest": yr.latest.interest ?? null,
    "Pensions": yr.latest.pension ?? null,
    "Borrowing (net)": yr.latest.receipts.borrowing,
    "From the Centre": yr.latest.receipts.centralTaxShare + yr.latest.receipts.centralGrants,
  }));

  const debtRows = years.filter((yr) => yr.latest.debtOutstanding);

  return (
    <div className="fade-in">
      <div className="mb-6">
        <h1 className="text-lg font-bold tracking-[0.15em]">
          WHERE THE <span className="neon-text-blue">MONEY</span> GOES
        </h1>
        <p className="text-[11px] text-text-secondary mt-2 max-w-2xl leading-relaxed">
          How the Telangana government raises money, how much comes from the Centre, how much it borrows, and how it
          spends it. Official figures from the state budget, CAG and PRS Legislative Research. All amounts in ₹ crore.
        </p>
      </div>

      {/* Year picker */}
      <div className="flex flex-wrap gap-2 mb-6" role="tablist" aria-label="Financial year">
        {years.map((yr, i) => (
          <button
            key={yr.year}
            role="tab"
            aria-selected={i === yearIdx}
            onClick={() => setYearIdx(i)}
            className={`px-3 py-1.5 text-[11px] tracking-wider border rounded ${
              i === yearIdx
                ? "border-accent-blue text-accent-blue bg-bg-card"
                : "border-border-default text-text-secondary hover:border-border-glow"
            }`}
          >
            {yr.year}
            <span className="ml-1 text-[9px] text-text-muted">
              {yr.latestStage === "actual" ? "ACTUAL" : yr.latestStage === "revised" ? "RE" : "BE"}
            </span>
          </button>
        ))}
      </div>
      {y.latestStage !== "actual" && (
        <p className="text-[11px] text-accent-yellow mb-4">
          {y.year} figures are {y.latestStage === "revised" ? "revised estimates" : "budget estimates"}, not final
          spending. Actuals come out after the year closes.
        </p>
      )}

      {/* Headline numbers */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <StatCard
          value={formatLakhCrore(spendTotal)}
          label={`TOTAL SPENDING · ${stageLabel.toUpperCase()}`}
          note="Excluding repayment of old debt"
          color="neon-text-blue"
        />
        <StatCard
          value={formatPct(ownShare)}
          label="RAISED BY THE STATE ITSELF"
          note="Own taxes and non-tax income, as a share of income other than borrowing"
          color="neon-text-green"
        />
        <StatCard
          value={formatPct(centreShare(f))}
          label="CAME FROM THE CENTRE"
          note={`${formatCrore(f.receipts.centralTaxShare + f.receipts.centralGrants)}: tax share plus grants`}
          color="neon-text-green"
        />
        <StatCard
          value={formatCrore(f.receipts.borrowing)}
          label="BORROWED TO COVER THE GAP"
          note={`${formatPct(f.receipts.borrowing / spendTotal)} of spending`}
          color="neon-text-yellow"
        />
      </div>

      {/* Money map */}
      <div className="glow-card p-4 mb-6">
        <SectionTitle sub="Where every rupee came from (left) and what kind of spending it went to (right).">
          MONEY MAP · {y.year} · {stageLabel.toUpperCase()}
        </SectionTitle>
        <MoneyMap f={f} />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-1 mt-4 text-[10px] text-text-muted">
          {RECEIPT_KEYS.map((k) => (
            <div key={k}>
              <span style={{ color: SOURCE_COLORS[k] }}>■</span> <span className="text-text-secondary">{SHORT_RECEIPT[k]}:</span>{" "}
              {RECEIPT_EXPLAIN[k]}
            </div>
          ))}
          {SPENDING_KEYS.filter((k) => k !== "other").map((k) => (
            <div key={k}>
              <span style={{ color: SPEND_COLOR }}>■</span> <span className="text-text-secondary">{SHORT_SPENDING[k]}:</span>{" "}
              {SPENDING_EXPLAIN[k]}
            </div>
          ))}
        </div>
      </div>

      {/* Budget vs reality */}
      <div className="glow-card p-4 mb-6">
        <SectionTitle
          sub={
            compareRows.length
              ? `What the budget planned for ${y.year} against what ${y.latestStage === "actual" ? "actually happened" : "the revised estimate now expects"}.`
              : undefined
          }
        >
          BUDGET VS REALITY · {y.year}
        </SectionTitle>
        {compareRows.length ? (
          <div className="overflow-x-auto">
            <table className="w-full text-[11px]">
              <thead>
                <tr className="text-text-muted text-[9px] tracking-wider text-left">
                  <th className="py-2 pr-2 font-normal">ITEM</th>
                  <th className="py-2 px-2 font-normal text-right">PLANNED</th>
                  <th className="py-2 px-2 font-normal text-right">{y.latestStage === "actual" ? "ACTUAL" : "REVISED"}</th>
                  <th className="py-2 pl-2 font-normal text-right">DIFFERENCE</th>
                </tr>
              </thead>
              <tbody>
                {compareRows.map((r) => (
                  <tr key={r.label} className="border-t border-border-default">
                    <td className="py-2 pr-2 text-text-secondary">{r.label}</td>
                    <td className="py-2 px-2 text-right">{formatCrore(r.planned)}</td>
                    <td className="py-2 px-2 text-right">{formatCrore(r.got)}</td>
                    <td className="py-2 pl-2 text-right">
                      <DiffCell planned={r.planned} got={r.got} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-[11px] text-text-secondary">
            {y.year} is the current budget, so there is nothing to compare yet. Monthly collections against this
            budget will appear here once the CAG monthly tracker is added.
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
        {/* Sectors */}
        <div className="glow-card p-4">
          <SectionTitle sub="Ten largest sectors, revenue and capital spending combined. Together they make up about 70% of spending.">
            WHERE IT GOES BY SECTOR
          </SectionTitle>
          {sectorData ? (
            <div className="h-[420px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={sectorData} layout="vertical" margin={{ left: 0, right: 12 }}>
                  <CartesianGrid stroke="#1e2a3a" horizontal={false} />
                  <XAxis type="number" tick={{ fill: "#8b949e", fontSize: 9 }} tickFormatter={(v) => `${Math.round(v / 1000)}k`} />
                  <YAxis type="category" dataKey="name" tick={{ fill: "#8b949e", fontSize: 9 }} width={120} />
                  <Tooltip contentStyle={tooltipStyle} formatter={(v) => formatCrore(Number(v))} />
                  <Legend wrapperStyle={{ fontSize: 10 }} />
                  {y.budget?.sectors && y.latestStage !== "budget" && (
                    <Bar dataKey="Budget estimate" fill="#1e3a5f" radius={[0, 2, 2, 0]} />
                  )}
                  <Bar dataKey={stageLabel} fill="#0099ff" radius={[0, 2, 2, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="text-[11px] text-text-secondary">
              Sector-wise actuals for {y.year} are not in the sources used so far. They will be added from the CAG
              Finance Accounts.
            </p>
          )}
        </div>

        {/* Own taxes */}
        <div className="glow-card p-4">
          <SectionTitle sub="The state's own taxes are its biggest source of money.">
            STATE&apos;S OWN TAXES
          </SectionTitle>
          {taxData ? (
            <div className="h-[420px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={taxData} layout="vertical" margin={{ left: 0, right: 12 }}>
                  <CartesianGrid stroke="#1e2a3a" horizontal={false} />
                  <XAxis type="number" tick={{ fill: "#8b949e", fontSize: 9 }} tickFormatter={(v) => `${Math.round(v / 1000)}k`} />
                  <YAxis type="category" dataKey="name" tick={{ fill: "#8b949e", fontSize: 9 }} width={120} />
                  <Tooltip contentStyle={tooltipStyle} formatter={(v) => formatCrore(Number(v))} />
                  <Legend wrapperStyle={{ fontSize: 10 }} />
                  {y.budget?.ownTaxBreakdown && y.latestStage !== "budget" && (
                    <Bar dataKey="Budget estimate" fill="#14532d" radius={[0, 2, 2, 0]} />
                  )}
                  <Bar dataKey={stageLabel} fill="#00ff88" radius={[0, 2, 2, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="text-[11px] text-text-secondary">
              The tax-by-tax split of {y.year} actuals is not in the sources used so far. Total own taxes were{" "}
              {formatCrore(f.receipts.ownTax)}.
            </p>
          )}
        </div>
      </div>

      {/* Trends */}
      <div className="glow-card p-4 mb-6">
        <SectionTitle sub="Money from the Centre, net borrowing, and two costs the state cannot easily cut. Last two years are estimates.">
          FIVE-YEAR TRENDS
        </SectionTitle>
        <div className="h-[300px]">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={trend} margin={{ left: 0, right: 12, top: 8 }}>
              <CartesianGrid stroke="#1e2a3a" />
              <XAxis dataKey="year" tick={{ fill: "#8b949e", fontSize: 9 }} />
              <YAxis tick={{ fill: "#8b949e", fontSize: 9 }} tickFormatter={(v) => `${Math.round(v / 1000)}k`} width={36} />
              <Tooltip contentStyle={tooltipStyle} formatter={(v) => formatCrore(Number(v))} />
              <Legend wrapperStyle={{ fontSize: 10 }} />
              <Line dataKey="From the Centre" stroke="#00ff88" strokeWidth={2} dot={{ r: 3 }} />
              <Line dataKey="Borrowing (net)" stroke="#ffcc00" strokeWidth={2} dot={{ r: 3 }} />
              <Line dataKey="Interest" stroke="#ff6600" strokeWidth={2} dot={{ r: 3 }} />
              <Line dataKey="Pensions" stroke="#8b949e" strokeWidth={2} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Debt and off the books */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <div className="glow-card p-4">
          <SectionTitle sub="Total debt the state owes at the end of each year.">OUTSTANDING DEBT</SectionTitle>
          <table className="w-full text-[11px]">
            <tbody>
              {debtRows.map((yr) => (
                <tr key={yr.year} className="border-t border-border-default">
                  <td className="py-2 text-text-secondary">
                    {yr.year} <span className="text-text-muted text-[9px]">{STAGE_LABELS[yr.latestStage].toUpperCase()}</span>
                  </td>
                  <td className="py-2 text-right font-semibold">{formatLakhCrore(yr.latest.debtOutstanding!)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="glow-card p-4">
          <SectionTitle sub="Money that does not show up in the totals above.">OFF THE BOOKS</SectionTitle>
          <ul className="text-[11px] text-text-secondary space-y-3 leading-relaxed">
            <li>
              <span className="text-text-primary font-semibold">
                {formatLakhCrore(finance.offBudget.guaranteesOutstanding.amount)}
              </span>{" "}
              in loans to state corporations that the government has guaranteed (as of{" "}
              {finance.offBudget.guaranteesOutstanding.asOf}). If those corporations can&apos;t repay, the state is liable.{" "}
              <a className="text-accent-blue underline" href={finance.sources[finance.offBudget.guaranteesOutstanding.source].url} target="_blank" rel="noopener noreferrer">
                Source
              </a>
            </li>
            <li>
              <span className="text-text-primary font-semibold">
                {formatCrore(finance.offBudget.directCentralTransfers.amount)}
              </span>{" "}
              sent by the Centre straight to state agencies in {finance.offBudget.directCentralTransfers.year}, outside the
              state treasury.{" "}
              <a className="text-accent-blue underline" href={finance.sources[finance.offBudget.directCentralTransfers.source].url} target="_blank" rel="noopener noreferrer">
                Source
              </a>
            </li>
          </ul>
        </div>
      </div>

      {/* Sources */}
      <div className="glow-card p-4 mb-6">
        <SectionTitle>SOURCES FOR {y.year}</SectionTitle>
        <ul className="text-[11px] space-y-2 mb-4">
          {y.sourceRefs.map((ref) => (
            <li key={ref.source + ref.where}>
              <a className="text-accent-blue underline" href={finance.sources[ref.source].url} target="_blank" rel="noopener noreferrer">
                {finance.sources[ref.source].title}
              </a>
              <span className="text-text-muted"> · {ref.where}</span>
            </li>
          ))}
        </ul>
        <div className="text-[10px] text-text-muted space-y-1 leading-relaxed">
          {finance.notes.map((n) => (
            <p key={n}>{n}</p>
          ))}
          <p>Last checked {finance.lastChecked}. Spot an error? Tell us with the feedback button.</p>
        </div>
      </div>
    </div>
  );
}
