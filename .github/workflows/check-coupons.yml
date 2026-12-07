const { chromium } = require("playwright");
const fs = require("fs");

function todayYYYYMMDD() {
  const d = new Date();
  // Use Hong Kong time (UTC+8)
  const hk = new Date(d.getTime() + 8 * 60 * 60 * 1000);
  return hk.toISOString().slice(0, 10).replace(/-/g, "");
}

function addDays(yyyymmdd, days) {
  const d = new Date(yyyymmdd.slice(0, 4), yyyymmdd.slice(4, 6) - 1, yyyymmdd.slice(6, 8));
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10).replace(/-/g, "");
}

function generateDates(start, end) {
  const dates = [];
  let d = start;
  while (d <= end) {
    dates.push(d);
    d = addDays(d, 1);
  }
  return dates;
}

// Resolve dates
let END_DATE = (process.env.END_DATE || "").trim();
let START_DATE = (process.env.START_DATE || "").trim();
const DAYS_BACK = parseInt(process.env.DAYS_BACK || "30", 10);
const LOC_ID = process.env.LOC_ID || "20210";
const CONCURRENCY = Math.min(Math.max(parseInt(process.env.CONCURRENCY || "4", 10), 1), 8);

if (!END_DATE) {
  END_DATE = todayYYYYMMDD();
}
if (!START_DATE) {
  START_DATE = addDays(END_DATE, -DAYS_BACK);
}

console.log(`Date range : ${START_DATE} → ${END_DATE}`);
console.log(`Location   : ${LOC_ID}`);
console.log(`Concurrency: ${CONCURRENCY}`);
console.log(`Stop early : yes (first valid date)\n`);

async function checkOne(browser, date) {
  const context = await browser.newContext();
  const page = await context.newPage();
  const url = `https://pms.apps.hkjebn.com/event/\( {date}_2coupon/CouponStamp?int_loc_id= \){LOC_ID}`;

  try {
    await page.goto(url, { waitUntil: "networkidle", timeout: 20000 });
    await page.waitForTimeout(2800);

    const finalUrl = page.url();
    const valid = !finalUrl.includes("fail-wrong-url");

    console.log(`${date} → ${valid ? "✅ VALID" : "❌ FAIL"}`);
    return { date, valid, finalUrl };
  } catch (err) {
    console.log(`${date} → ERROR: ${err.message}`);
    return { date, valid: false, error: err.message };
  } finally {
    await context.close();
  }
}

(async () => {
  const dates = generateDates(START_DATE, END_DATE);
  const browser = await chromium.launch({ headless: true });
  const results = [];

  // Process in batches so we can stop early
  for (let i = 0; i < dates.length; i += CONCURRENCY) {
    const batch = dates.slice(i, i + CONCURRENCY);
    const batchResults = await Promise.all(batch.map(date => checkOne(browser, date)));

    results.push(...batchResults);

    // Stop as soon as we find a valid date
    const found = batchResults.find(r => r.valid);
    if (found) {
      console.log(`\n🎉 Found valid date: ${found.date}`);
      console.log(`URL: https://pms.apps.hkjebn.com/event/\( {found.date}_2coupon/CouponStamp?int_loc_id= \){LOC_ID}`);
      break;
    }
  }

  await browser.close();

  fs.writeFileSync("results.json", JSON.stringify(results, null, 2));

  const validOnes = results.filter(r => r.valid).map(r => r.date);
  console.log("\n=== Summary ===");
  console.log(validOnes.length ? `Valid date(s): ${validOnes.join(", ")}` : "No valid date found in the range");
})();
