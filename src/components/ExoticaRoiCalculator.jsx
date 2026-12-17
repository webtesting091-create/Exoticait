import { useEffect, useMemo, useRef, useState } from "react";
import "./Roi.css";
const auditEmailHref = "mailto:info@exoticaitsolutions.com?subject=Free%20AI%20Audit";
export const presetHours = {
  Construction: [6, 8, 5, 3],
  "Property Management": [5, 6, 4, 8],
  "Real Estate": [6, 5, 2, 10],
  "Home & Field Services": [5, 3, 6, 6],
  Other: [5, 5, 4, 5]
};
export const nonnegative = (value) => Number.isFinite(value) ? Math.max(0, value) : 0;
export function estimateRoi(hours, checked, cost, leaks, leakCost, budget) {
  const weeklyHours = hours.reduce((total, value, i) => total + (checked[i] ? nonnegative(value) : 0), 0);
  const base = weeklyHours * nonnegative(cost) * 52 + nonnegative(leaks) * nonnegative(leakCost) * 12;
  const conservative = base * 0.4, likely = base * 0.6, strong = base * 0.75;
  return {
    base,
    conservative,
    likely,
    strong,
    hoursBack: weeklyHours * 0.6,
    payback: budget > 0 && base > 0 ? [Math.max(1, budget / (strong / 12)), Math.max(1, budget / (conservative / 12))] : null
  };
}
export function roiEmail(industry, currency, result) {
  const body = `Industry: ${industry}
Currency: ${currency}
Estimated yearly range: ${result.conservative.toFixed(2)} to ${result.strong.toFixed(2)} ${currency}
Likely yearly figure: ${result.likely.toFixed(2)} ${currency}`;
  return `${auditEmailHref}&body=${encodeURIComponent(body)}`;
}
const tasks = ["Re-keying data between systems", "Chasing paperwork and approvals", "Matching invoices and payments", "Following up leads and enquiries"];
export function RoiCalculator({ industry: lockedIndustry }) {
  const [industry, setIndustry] = useState(lockedIndustry ?? "Construction");
  const [currency, setCurrency] = useState("USD");
  const [hours, setHours] = useState([...presetHours[lockedIndustry ?? "Construction"]]);
  const [checked, setChecked] = useState([true, true, true, true]);
  const [cost, setCost] = useState(35), [leaks, setLeaks] = useState(0), [leakCost, setLeakCost] = useState(0), [budget, setBudget] = useState(0);
  const result = useMemo(() => estimateRoi(hours, checked, cost, leaks, leakCost, budget), [hours, checked, cost, leaks, leakCost, budget]);
  const [display, setDisplay] = useState(result);
  const current = useRef(result);
  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    const finish = () => {
      cancelAnimationFrame(frame);
      current.current = result;
      setDisplay(result);
    };
    if (motion.matches || !window.requestAnimationFrame) {
      finish();
      return;
    }
    const from = current.current;
    const start = performance.now();
    const tick = (now) => {
      const progress = Math.min(1, Math.max(0, (now - start) / 400));
      const eased = 1 - (1 - progress) ** 3;
      const mix = (a, b) => a + (b - a) * eased;
      const next = { base: mix(from.base, result.base), conservative: mix(from.conservative, result.conservative), likely: mix(from.likely, result.likely), strong: mix(from.strong, result.strong), hoursBack: mix(from.hoursBack, result.hoursBack), payback: result.payback?.map((value, i) => mix(from.payback?.[i] ?? value, value)) ?? null };
      current.current = next;
      setDisplay(next);
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    const change = () => {
      if (motion.matches) finish();
    };
    motion.addEventListener("change", change);
    return () => {
      cancelAnimationFrame(frame);
      motion.removeEventListener("change", change);
    };
  }, [result]);
  const money = (value) => new Intl.NumberFormat("en-CA", { style: "currency", currency, currencyDisplay: "narrowSymbol", maximumFractionDigits: 0 }).format(value);
  return <div className="roi-calculator">
    <div className="roi-inputs">
      <div className="roi-fields">
        {!lockedIndustry && <label>Industry<select aria-label="Industry" value={industry} onChange={(e) => {
    const value = e.target.value;
    setIndustry(value);
    setHours([...presetHours[value]]);
    setChecked([true, true, true, true]);
  }}>{Object.keys(presetHours).map((name) => <option key={name}>{name}</option>)}</select></label>}
        <label>Currency<select aria-label="Currency" value={currency} onChange={(e) => setCurrency(e.target.value)}><option>CAD</option><option>USD</option></select></label>
      </div>
      <p className="roi-note">Starting points for your industry. Untick what doesn't apply and edit the hours per week.</p>
      <div className="roi-tasks">{tasks.map((task, i) => <div className="roi-task" key={task}>
        <label className="roi-check"><input type="checkbox" checked={checked[i] ?? false} onChange={(e) => setChecked(checked.map((value, index) => index === i ? e.target.checked : value))} /><span>{task}</span></label>
        <label className="roi-hours">Hours/week<input aria-label={`${task} hours/week`} type="number" min="0" step="0.5" value={hours[i] ?? 0} disabled={!checked[i]} onChange={(e) => setHours(hours.map((value, index) => index === i ? nonnegative(Number(e.target.value)) : value))} /></label>
      </div>)}</div>
      <div className="roi-fields">
        <label>Cost per hour<input type="number" min="0" value={cost} onChange={(e) => setCost(nonnegative(Number(e.target.value)))} /></label>
        <label>Invoices or payments that go wrong each month (optional)<input type="number" min="0" value={leaks} onChange={(e) => setLeaks(nonnegative(Number(e.target.value)))} /></label>
        <label>Average cost of each (optional)<input type="number" min="0" value={leakCost} onChange={(e) => setLeakCost(nonnegative(Number(e.target.value)))} /></label>
        <label>Budget you're considering (optional)<input type="number" min="0" value={budget} onChange={(e) => setBudget(nonnegative(Number(e.target.value)))} /></label>
      </div>
    </div>
    <div className="roi-output" aria-live="polite">
      <p className="roi-currency">{currency}</p>
      <h3>Estimated yearly value of time freed and losses prevented</h3>
      <p className="roi-range">{money(display.conservative)} – {money(display.strong)}</p>
      <p>Most likely about {money(display.likely)} a year, or {Number(display.hoursBack.toFixed(1))} hours a week back.</p>
      <div className="roi-bars">{[["Conservative", display.conservative, 40], ["Likely", display.likely, 60], ["Strong", display.strong, 75]].map(([label, value, percent]) => <div key={label}><div className="roi-bar-label"><span>{label}</span><strong>{money(Number(value))}</strong></div><div className="roi-track"><div className={`roi-bar roi-bar-${percent}`} /></div></div>)}</div>
      <p>{display.payback ? `Payback range: about ${display.payback[0]?.toFixed(1)} to ${display.payback[1]?.toFixed(1)} months on a ${money(budget)} budget.` : "Payback: discuss your return target in your free AI Audit."}</p>
      <details><summary>How we calculated this</summary><div className="roi-formulas"><p>Base = checked hours per week × cost per hour × 52 + invoices or payments that go wrong each month × average cost of each × 12.</p><p>Conservative = 40% of base. Likely = 60%. Strong = 75%. Hours back per week = checked hours × 0.6.</p><p>Payback months = budget ÷ (yearly value ÷ 12), from Strong to Conservative, with a minimum of 1 month.</p><p>This is value of time freed, not cash saved. It leaves out revenue upside and the cost of the solution. A conservative first pass.</p></div></details>
      <a className="btn btnp roi-audit" href={roiEmail(industry, currency, result)}>Book a Free AI Audit</a>
    </div>
  </div>;
}
