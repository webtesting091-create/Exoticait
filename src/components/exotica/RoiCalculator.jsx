import { useState } from "react";
import { presetHours } from "./roi";

const formatCurrency = (amount, currency) =>
  new Intl.NumberFormat("en-CA", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amount);

export function RoiCalculator({ industry }) {
  const [hours, setHours] = useState(presetHours[industry] || presetHours.Other);
  const [hourlyCost, setHourlyCost] = useState(35);
  const [currency, setCurrency] = useState("USD");
  const weeklyHours = Number.isFinite(hours) ? Math.max(0, hours) : 0;
  const hourlyRate = Number.isFinite(hourlyCost) ? Math.max(0, hourlyCost) : 0;
  const annualCost = weeklyHours * hourlyRate * 52;
  const scenarios = [40, 60, 75].map((factor) => Math.round((annualCost * factor) / 100));

  return (
    <div className="roi-calculator">
      <div className="roi-inputs">
        <p className="roi-note">Adjust these assumptions to estimate a potential annual value. This is an illustration, not a guarantee.</p>
        <div className="roi-fields">
          <label>
            Manual hours per week
            <input
              type="number"
              min="0"
              step="0.5"
              value={hours}
              onChange={(event) => setHours(Number(event.target.value))}
            />
          </label>
          <label>
            Labour cost per hour
            <input
              type="number"
              min="0"
              step="1"
              value={hourlyCost}
              onChange={(event) => setHourlyCost(Number(event.target.value))}
            />
          </label>
          <label>
            Currency
            <select value={currency} onChange={(event) => setCurrency(event.target.value)}>
              <option value="CAD">CAD</option>
              <option value="USD">USD</option>
            </select>
          </label>
        </div>
      </div>
      <div className="roi-output" aria-live="polite">
        <p className="roi-currency">{currency} · annual estimate</p>
        <h3>Potential value of time saved</h3>
        <p className="roi-range">
          {formatCurrency(scenarios[0], currency)} – {formatCurrency(scenarios[2], currency)}
        </p>
        <div className="roi-bars">
          {scenarios.map((value, index) => {
            const factor = [40, 60, 75][index];
            return (
              <div key={factor}>
                <div className="roi-bar-label">
                  <span>{factor}% scenario</span>
                  <strong>{formatCurrency(value, currency)}</strong>
                </div>
                <div className="roi-track">
                  <div className={`roi-bar roi-bar-${factor}`} />
                </div>
              </div>
            );
          })}
        </div>
        <p>Estimate based on {weeklyHours} manual hours per week at {formatCurrency(hourlyRate, currency)} per hour.</p>
      </div>
    </div>
  );
}
