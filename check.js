const { chromium } = require("playwright");
const fs = require("fs");

(async () => {
  const startDate = "20261101";
  const endDate   = "20261215";   // change range here
  const locId     = "20210";
  const results   = [];

  function nextDate(yyyymmdd) {
    const d = new Date(yyyymmdd.slice(0,4), yyyymmdd.slice(4,6)-1, yyyymmdd.slice(6,8));
    d.setDate(d.getDate() + 1);
    return d.toISOString().slice(0,10).replace(/-/g,"");
  }

  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  let date = startDate;
  while (date <= endDate) {
    const url = `https://pms.apps.hkjebn.com/event/\( {date}_2coupon/CouponStamp?int_loc_id= \){locId}`;
    console.log(`Checking ${date}...`);
    try {
      await page.goto(url, { waitUntil: "networkidle", timeout: 20000 });
      await page.waitForTimeout(3000);
      const finalUrl = page.url();
      const valid = !finalUrl.includes("fail-wrong-url");
      results.push({ date, valid, finalUrl });
      console.log(`  ${valid ? "✅ VALID" : "❌ FAIL"}`);
    } catch (e) {
      results.push({ date, valid: false, error: e.message });
      console.log(`  ERROR: ${e.message}`);
    }
    date = nextDate(date);
  }

  await browser.close();

  fs.writeFileSync("results.json", JSON.stringify(results, null, 2));
  const validOnes = results.filter(r => r.valid).map(r => r.date);
  console.log("\n=== Valid dates ===");
  console.log(validOnes.length ? validOnes.join("\n") : "None");
})();
