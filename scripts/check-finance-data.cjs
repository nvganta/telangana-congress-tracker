// Sanity checks for data/finance/budget-annual.json.
// Run: node scripts/check-finance-data.cjs
// Fails if receipts and spending don't balance for a year, if a source key is
// unknown, or if a required number is missing.
const fs = require("fs");
const path = require("path");

const file = path.join(__dirname, "..", "data", "finance", "budget-annual.json");
const data = JSON.parse(fs.readFileSync(file, "utf8"));
const TOLERANCE = 5; // Rs crore, rounding in published tables

const errors = [];
const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);

function checkFigures(label, f) {
  for (const group of ["receipts", "spending"]) {
    for (const [k, v] of Object.entries(f[group])) {
      if (typeof v !== "number" || Number.isNaN(v) || v < 0) {
        errors.push(`${label}: ${group}.${k} is not a valid number (${v})`);
      }
    }
  }
  const r = sum(f.receipts);
  const s = sum(f.spending);
  if (Math.abs(r - s) > TOLERANCE) {
    errors.push(`${label}: receipts ${r} and spending ${s} differ by ${r - s}`);
  }
}

for (const y of data.years) {
  checkFigures(`${y.year} latest`, y.latest);
  if (y.budget) checkFigures(`${y.year} budget`, y.budget);
  for (const ref of y.sourceRefs) {
    if (!data.sources[ref.source]) errors.push(`${y.year}: unknown source ${ref.source}`);
  }
}
for (const [k, v] of Object.entries(data.offBudget)) {
  if (!data.sources[v.source]) errors.push(`offBudget.${k}: unknown source ${v.source}`);
}

if (errors.length) {
  console.error("Finance data check failed:\n- " + errors.join("\n- "));
  process.exit(1);
}
console.log(`Finance data OK: ${data.years.length} years, receipts and spending balance within Rs ${TOLERANCE} crore.`);
