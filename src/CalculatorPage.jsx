import { useState, useEffect, useRef } from 'react';
import {
  parseMoney,
  sanitizeWholeNumberInput,
  formatCurrency,
  formatPercent
} from './formatters';
import {
  BONUS_NON_CONFORMING_STATES,
  STATE_OPTIONS,
  getFederalOrdinaryBrackets,
  getFederalOrdinaryMarginalRate,
  getFederalLtcgBrackets,
  getFederalLtcgMarginalRate,
  getStateRate,
  calculateProgressiveTax
} from './taxData';

// Annual cap on bonus depreciation usable against W-2 income specifically.
// Net Business Income, Retirement Conversions, and LTCG are NOT subject to this cap.
// Any depreciation that would apply to W-2 income beyond this cap carries forward
// to future tax years.
const W2_DEPRECIATION_CAP_SINGLE = 256000;
const W2_DEPRECIATION_CAP_JOINT = 512000;

const InputCard = ({ label, children }) => (
  <div className="bg-white rounded-xl border-2 border-slate-200 p-4 shadow-sm">
    <label className="block text-sm font-semibold text-slate-700 mb-2">{label}</label>
    {children}
  </div>
);

const OutputCard = ({ label, value, valueClassName = 'text-slate-900', subtext = '' }) => (
  <div className="bg-slate-50 rounded-xl border-2 border-slate-200 p-4">
    <p className="text-sm font-semibold text-slate-600 mb-1">{label}</p>
    <p className={`text-2xl font-bold ${valueClassName}`}>{value}</p>
    {subtext && <p className="text-xs text-slate-500 mt-1">{subtext}</p>}
  </div>
);

const ResultCard = ({ label, value, valueClassName = 'text-slate-900', subtext = '', highlight = false }) => (
  <div className={`rounded-xl border-2 p-5 ${highlight ? 'bg-green-50 border-green-300' : 'bg-white border-slate-200'}`}>
    <p className="text-sm font-semibold text-slate-600 mb-1">{label}</p>
    <p className={`text-3xl font-bold ${valueClassName}`}>{value}</p>
    {subtext && <p className="text-xs text-slate-500 mt-1">{subtext}</p>}
  </div>
);

const BonusDepreciationModal = ({ onClose }) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
    <div className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
      <div className="bg-gradient-to-r from-red-600 to-red-700 px-6 py-4">
        <h3 className="text-xl font-bold text-white">Bonus Depreciation Notice</h3>
      </div>
      <div className="p-6">
        <p className="text-slate-700 leading-7">
          This state does not conform to bonus depreciation. On the investor's 1040,
          the deduction will be spread out over 5 years and their deduction in the
          year of purchase will be 20% of the total purchase price. The investor
          should be made aware in order to plan with their accountant.
        </p>
        <div className="mt-6 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-3 rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-700 transition-colors"
          >
            I Understand
          </button>
        </div>
      </div>
    </div>
  </div>
);

const inputClass = 'w-full px-4 py-3 rounded-lg border-2 border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none';
const selectClass = 'w-full px-4 py-3 rounded-lg border-2 border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500';

const CalculatorPage = () => {
  const [filingStatus, setFilingStatus] = useState('Single');
  const [state, setState] = useState('Utah');
  const [stateSearch, setStateSearch] = useState('Utah');
  const [showStateDropdown, setShowStateDropdown] = useState(false);
  const [showBonusModal, setShowBonusModal] = useState(false);

  const [netBusinessIncome, setNetBusinessIncome] = useState('');
  const [w2Income, setW2Income] = useState('');
  const [retirementConversions, setRetirementConversions] = useState('');
  const [longTermCapitalGains, setLongTermCapitalGains] = useState('');

  const [miniBoxQty, setMiniBoxQty] = useState('');
  const [bungalowQty, setBungalowQty] = useState('');
  const [duplexQty, setDuplexQty] = useState('');

  const [miniBoxHalf, setMiniBoxHalf] = useState(false);
  const [bungalowHalf, setBungalowHalf] = useState(false);
  const [duplexHalf, setDuplexHalf] = useState(false);

  const stateDropdownRef = useRef(null);
  const resultsRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (stateDropdownRef.current && !stateDropdownRef.current.contains(e.target)) {
        setShowStateDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredStates = STATE_OPTIONS.filter(s =>
    s.toLowerCase().includes(stateSearch.toLowerCase())
  );

  const handleStateSelect = (stateName) => {
    setState(stateName);
    setStateSearch(stateName);
    setShowStateDropdown(false);
    if (BONUS_NON_CONFORMING_STATES.has(stateName)) setShowBonusModal(true);
  };

  // ── Step 1 calculations ──────────────────────────────────────────────────

  const nbi = parseMoney(netBusinessIncome);
  const w2 = parseMoney(w2Income);
  const conversions = parseMoney(retirementConversions);
  const ltcg = parseMoney(longTermCapitalGains);

  const miniQty = miniBoxHalf ? (miniBoxQty ? 1 : 0) : parseMoney(miniBoxQty);
  const bungalowQuantity = bungalowHalf ? (bungalowQty ? 1 : 0) : parseMoney(bungalowQty);
  const duplexQuantity = duplexHalf ? (duplexQty ? 1 : 0) : parseMoney(duplexQty);

  const totalAgi = nbi + w2 + conversions + ltcg;
  const ordinaryIncomeBase = nbi + w2 + conversions;

  const ordinaryBrackets = getFederalOrdinaryBrackets(filingStatus);
  const federalOrdinaryTaxes = calculateProgressiveTax(ordinaryIncomeBase, ordinaryBrackets);
  const federalOrdinaryMarginalRate = getFederalOrdinaryMarginalRate(filingStatus, ordinaryIncomeBase);

  const ltcgBrackets = getFederalLtcgBrackets(filingStatus);
  const federalLtcgTaxes = calculateProgressiveTax(ltcg, ltcgBrackets);
  const federalLtcgMarginalRate = getFederalLtcgMarginalRate(filingStatus, ltcg);

  const totalFederalTaxes = federalLtcgTaxes + federalOrdinaryTaxes;
  const effectiveFederalIncomeTaxRate = totalAgi > 0 ? totalFederalTaxes / totalAgi : 0;

  const stateConformsWithBonus = !BONUS_NON_CONFORMING_STATES.has(state);
  const effectiveStateIncomeTaxRate = getStateRate(state, filingStatus);
  const totalStateTaxes = totalAgi * effectiveStateIncomeTaxRate;
  const totalTaxesPrePlanning = totalFederalTaxes + totalStateTaxes;

  // ── Step 2 calculations ──────────────────────────────────────────────────

  const miniDownPer = miniBoxHalf ? 35000 : 70000;
  const bungalowDownPer = bungalowHalf ? 50000 : 100000;
  const duplexDownPer = duplexHalf ? 65000 : 130000;

  const miniDeprPer = miniBoxHalf ? 175000 : 350000;
  const bungalowDeprPer = bungalowHalf ? 250000 : 500000;
  const duplexDeprPer = duplexHalf ? 325000 : 650000;

  const totalOutOfPocket = (miniQty * miniDownPer) + (bungalowQuantity * bungalowDownPer) + (duplexQuantity * duplexDownPer);
  const totalUnits = miniQty + bungalowQuantity + duplexQuantity;
  const adminAndProcessFee = totalUnits * 5000; // admin fee is per purchase, full or half — stays $5k
  const requiredCashOutlay = totalOutOfPocket + adminAndProcessFee;
  const depreciationAmount = (miniQty * miniDeprPer) + (bungalowQuantity * bungalowDeprPer) + (duplexQuantity * duplexDeprPer);

  // ── W-2 bonus depreciation cap ───────────────────────────────────────────
  // Depreciation applies first against Net Business Income + Retirement
  // Conversions with no limit. Whatever remains can only offset W-2 income
  // up to the annual cap ($256k Single / $512k Joint). Anything beyond that
  // — whether because the W-2 cap was hit, or because depreciation exceeds
  // all available ordinary income — carries forward to future tax years.

  const w2DepreciationCap = filingStatus === 'Joint' ? W2_DEPRECIATION_CAP_JOINT : W2_DEPRECIATION_CAP_SINGLE;

  const nbiAndConversions = nbi + conversions;
  const depreciationAppliedToNbiConversions = Math.min(depreciationAmount, nbiAndConversions);
  const depreciationRemainingAfterNbiConversions = depreciationAmount - depreciationAppliedToNbiConversions;

  // Can't use more against W-2 than there is actual W-2 income, and never more than the annual cap
  const depreciationAppliedToW2 = Math.min(depreciationRemainingAfterNbiConversions, w2, w2DepreciationCap);

  const depreciationUsedThisYear = depreciationAppliedToNbiConversions + depreciationAppliedToW2;
  const depreciationCarryforward = Math.max(0, depreciationAmount - depreciationUsedThisYear);

  // Was any of the carryforward specifically caused by hitting the annual W-2 cap
  // (as opposed to simply running out of income altogether)?
  const carryforwardCausedByW2Cap = Math.max(0, Math.min(depreciationRemainingAfterNbiConversions, w2) - depreciationAppliedToW2) > 0;

  const totalAgiAfterDepreciation = totalAgi - depreciationUsedThisYear;

  // Tax after applying depreciation — depreciation reduces ordinary income, not LTCG
  const ordinaryIncomeAfterDepr = Math.max(0, ordinaryIncomeBase - depreciationUsedThisYear);
  const federalOrdinaryTaxesAfter = calculateProgressiveTax(ordinaryIncomeAfterDepr, ordinaryBrackets);
  const totalAgiAfterDeprForState = Math.max(0, totalAgi - depreciationUsedThisYear);
  const totalStateTaxesAfter = totalAgiAfterDeprForState * effectiveStateIncomeTaxRate;
  const totalTaxesAfterPlanning = federalOrdinaryTaxesAfter + federalLtcgTaxes + totalStateTaxesAfter;

  const taxSavings = Math.max(0, totalTaxesPrePlanning - totalTaxesAfterPlanning);

  // ── Step 3 calculations (Results) ────────────────────────────────────────
  // Mirrors the Results column (F/G) in Single Filer Calc and Joint Filer Calc:
  //   Carryover Loss  = depreciation not usable this year (annual W-2 cap and/or
  //                     exceeding total available income), carried forward
  //   Gross Benefit   = Net Tax Reduction (total taxes pre - total taxes after)
  //   Strategy Cost   = Required Cash Outlay (down payments + admin fees) — shown as negative
  //   Net Cash Flow   = Gross Benefit + Strategy Cost (savings minus what you spent)
  //   Year 1 ROI      = Net Cash Flow / Strategy Cost * -1 (as a positive %)

  const carryoverLoss = depreciationCarryforward;
  const grossBenefit = taxSavings;
  const strategyCost = requiredCashOutlay; // positive number; displayed as negative outflow
  const netCashFlowIncrease = grossBenefit - strategyCost;
  const yearOneROI = strategyCost > 0 ? netCashFlowIncrease / strategyCost : 0;

  // Only show Step 3 if the user has entered at least some data in both steps
  const hasStep1Data = totalAgi > 0;
  const hasStep2Data = totalUnits > 0;
  const showResults = hasStep1Data && hasStep2Data;

  const scrollToResults = () => {
    resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {showBonusModal && <BonusDepreciationModal onClose={() => setShowBonusModal(false)} />}

      {/* Header */}
      <div className="mb-8 bg-gradient-to-r from-blue-600 to-blue-700 rounded-2xl p-8 text-white shadow-xl">
        <h1 className="text-3xl font-bold mb-2">Tax Strategy Calculator</h1>
        <p className="text-blue-100">
          Model federal and state tax impact with BoxHouse depreciation strategy.
        </p>
      </div>

      {/* Disclaimer */}
      <div className="mb-8 bg-amber-50 border-2 border-amber-200 rounded-xl p-5">
        <p className="text-sm text-amber-900 italic leading-7">
          *Disclaimer: These numbers are hypothetical only and are not financial advice,
          nor is this a general solicitation of any form of security. While this pro forma
          considers applicable federal and state tax rates, these numbers may not exactly
          represent your tax liability and results may vary.*
        </p>
      </div>

      <div className="space-y-10">

        {/* ── STEP 1: Tax Calculations (Pre Planning) ── */}
        <section className="bg-white rounded-2xl shadow-lg border-2 border-slate-200 overflow-hidden">
          <div className="bg-gradient-to-r from-slate-900 to-slate-800 px-6 py-5">
            <h2 className="text-2xl font-bold text-white">1. Tax Calculations (Pre Planning)</h2>
          </div>
          <div className="p-6 space-y-8">

            <div>
              <h3 className="text-lg font-bold text-slate-900 mb-4">Core Inputs</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <InputCard label="Filing Status">
                  <select value={filingStatus} onChange={(e) => setFilingStatus(e.target.value)} className={selectClass}>
                    <option value="Single">Single</option>
                    <option value="Joint">Joint</option>
                  </select>
                </InputCard>

                <InputCard label="State">
                  <div className="relative" ref={stateDropdownRef}>
                    <input
                      type="text"
                      value={stateSearch}
                      onChange={(e) => { setStateSearch(e.target.value); setShowStateDropdown(true); }}
                      onFocus={() => setShowStateDropdown(true)}
                      className={inputClass}
                      placeholder="Search state..."
                    />
                    {showStateDropdown && (
                      <div className="absolute z-20 mt-2 w-full bg-white border-2 border-slate-200 rounded-xl shadow-xl max-h-64 overflow-y-auto">
                        {filteredStates.length > 0 ? filteredStates.map(s => (
                          <button
                            key={s}
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => handleStateSelect(s)}
                            className={`w-full text-left px-4 py-3 hover:bg-blue-50 transition-colors ${state === s ? 'bg-blue-100 text-blue-700 font-semibold' : 'text-slate-700'}`}
                          >
                            {s}
                          </button>
                        )) : (
                          <div className="px-4 py-3 text-slate-500">No matching states found</div>
                        )}
                      </div>
                    )}
                  </div>
                </InputCard>

                <InputCard label="State Conforms with Bonus Depreciation">
                  <div className={`w-full px-4 py-3 rounded-lg border-2 font-semibold ${stateConformsWithBonus ? 'border-green-300 bg-green-50 text-green-700' : 'border-red-300 bg-red-50 text-red-700'}`}>
                    {stateConformsWithBonus ? '✓ Yes — Conforms' : '✗ No — Does Not Conform'}
                  </div>
                </InputCard>
              </div>
            </div>

            <div>
              <h3 className="text-lg font-bold text-slate-900 mb-4">Income Inputs</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
                {[
                  { label: 'Net Business Income', value: netBusinessIncome, set: setNetBusinessIncome },
                  { label: 'W-2 Income', value: w2Income, set: setW2Income },
                  { label: 'Retirement Conversions', value: retirementConversions, set: setRetirementConversions },
                  { label: 'Long Term Capital Gains', value: longTermCapitalGains, set: setLongTermCapitalGains },
                ].map(({ label, value, set }) => (
                  <InputCard key={label} label={label}>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      inputMode="numeric"
                      value={value}
                      onChange={(e) => set(e.target.value)}
                      onWheel={(e) => e.target.blur()}
                      className={inputClass}
                      placeholder="0"
                    />
                  </InputCard>
                ))}
              </div>
              {w2 > 0 && (
                <p className="text-xs text-slate-500 mt-3">
                  Bonus depreciation used against W-2 income is capped at {formatCurrency(w2DepreciationCap)} per year
                  ({filingStatus === 'Joint' ? 'Filing Jointly' : 'Filing Single'}). Net Business Income and Retirement
                  Conversions are not subject to this cap. Any excess carries forward to future tax years.
                </p>
              )}
            </div>

            <div>
              <h3 className="text-lg font-bold text-slate-900 mb-4">Calculated Outputs</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
                <OutputCard label="Total AGI" value={formatCurrency(totalAgi)} />
                <OutputCard label="Federal Ordinary Taxes" value={formatCurrency(federalOrdinaryTaxes)} subtext={`Marginal bracket: ${formatPercent(federalOrdinaryMarginalRate)}`} />
                <OutputCard label="Federal LTCG Taxes" value={formatCurrency(federalLtcgTaxes)} subtext={`Marginal bracket: ${formatPercent(federalLtcgMarginalRate)}`} />
                <OutputCard label="Effective Federal Rate" value={formatPercent(effectiveFederalIncomeTaxRate)} subtext="Total Federal ÷ Total AGI" />
                <OutputCard label="Total Federal Taxes" value={formatCurrency(totalFederalTaxes)} />
                <OutputCard label="Effective State Rate" value={formatPercent(effectiveStateIncomeTaxRate)} />
                <OutputCard label="Total State Taxes" value={formatCurrency(totalStateTaxes)} />
                <OutputCard label="Total Taxes (Pre Planning)" value={formatCurrency(totalTaxesPrePlanning)} valueClassName="text-red-600" />
              </div>
            </div>
          </div>
        </section>

        {/* ── STEP 2: BoxHouse Strategy ── */}
        <section className="bg-white rounded-2xl shadow-lg border-2 border-slate-200 overflow-hidden">
          <div className="bg-gradient-to-r from-blue-700 to-blue-600 px-6 py-5">
            <h2 className="text-2xl font-bold text-white">2. BoxHouse Strategy</h2>
          </div>
          <div className="p-6 space-y-8">

            <div>
              <h3 className="text-lg font-bold text-slate-900 mb-4">Unit Inputs</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {[
                  { label: 'MiniBox', fullPrice: 70000, halfPrice: 35000, value: miniBoxQty, set: setMiniBoxQty, half: miniBoxHalf, setHalf: setMiniBoxHalf },
                  { label: 'Bungalow', fullPrice: 100000, halfPrice: 50000, value: bungalowQty, set: setBungalowQty, half: bungalowHalf, setHalf: setBungalowHalf },
                  { label: 'Duplex', fullPrice: 130000, halfPrice: 65000, value: duplexQty, set: setDuplexQty, half: duplexHalf, setHalf: setDuplexHalf },
                ].map(({ label, fullPrice, halfPrice, value, set, half, setHalf }) => (
                  <InputCard
                    key={label}
                    label={`${label} ${half ? `Half Unit ($${(halfPrice / 1000)}k)` : `Quantity ($${(fullPrice / 1000)}k per unit)`}`}
                  >
                    {half ? (
                      <label className="flex items-center gap-2 cursor-pointer py-1">
                        <input
                          type="checkbox"
                          checked={!!value}
                          onChange={(e) => set(e.target.checked ? '1' : '')}
                          className="w-5 h-5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                        />
                        <span className="text-sm text-slate-600">Include one {label} half unit</span>
                      </label>
                    ) : (
                      <input
                        type="text"
                        inputMode="numeric"
                        value={value}
                        onChange={(e) => set(sanitizeWholeNumberInput(e.target.value))}
                        className={inputClass}
                        placeholder="0"
                      />
                    )}
                    <label className="flex items-center gap-2 cursor-pointer mt-3 pt-3 border-t border-slate-100">
                      <input
                        type="checkbox"
                        checked={half}
                        onChange={(e) => { setHalf(e.target.checked); set(''); }}
                        className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                      />
                      <span className="text-xs font-medium text-slate-500">Half Unit</span>
                    </label>
                  </InputCard>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-lg font-bold text-slate-900 mb-4">Calculated Outputs</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                <OutputCard label="Total Out of Pocket (Down Payment)" value={formatCurrency(totalOutOfPocket)} />
                <OutputCard label="Admin & Process Fee ($5k/unit)" value={formatCurrency(adminAndProcessFee)} />
                <OutputCard label="Required Cash Outlay w/ Admin" value={formatCurrency(requiredCashOutlay)} />
                <OutputCard label="Total Depreciation Amount" value={formatCurrency(depreciationAmount)} subtext="Based on units purchased" />
                <OutputCard
                  label="Depreciation Usable This Year"
                  value={formatCurrency(depreciationUsedThisYear)}
                  valueClassName="text-blue-700"
                  subtext={depreciationCarryforward > 0 ? `${formatCurrency(depreciationCarryforward)} carries forward` : 'Full amount usable this year'}
                />
                <OutputCard
                  label="Total AGI After Depreciation"
                  value={formatCurrency(totalAgiAfterDepreciation)}
                  valueClassName={totalAgiAfterDepreciation < 0 ? 'text-red-600' : 'text-green-700'}
                />
                <OutputCard
                  label="Estimated Tax Savings"
                  value={formatCurrency(Math.max(0, taxSavings))}
                  valueClassName="text-green-700"
                  subtext="Compared to pre-planning tax liability"
                />
              </div>
            </div>

            {/* Scroll to results CTA — only when both steps have data */}
            {showResults && (
              <div className="flex justify-end">
                <button
                  onClick={scrollToResults}
                  className="px-6 py-3 rounded-xl bg-green-600 text-white font-semibold hover:bg-green-700 transition-colors shadow-md"
                >
                  View Full Results ↓
                </button>
              </div>
            )}
          </div>
        </section>

        {/* ── STEP 3: Results ── */}
        {showResults && (
          <section
            ref={resultsRef}
            className="bg-white rounded-2xl shadow-lg border-2 border-green-300 overflow-hidden"
          >
            <div className="bg-gradient-to-r from-green-700 to-green-600 px-6 py-5">
              <h2 className="text-2xl font-bold text-white">3. Results</h2>
              <p className="text-green-100 text-sm mt-1">Year 1 projection — for illustration purposes only</p>
            </div>
            <div className="p-6 space-y-8">

              {/* Primary result cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
                <ResultCard
                  label="Gross Benefit"
                  value={formatCurrency(grossBenefit)}
                  valueClassName="text-green-700"
                  subtext="Estimated total tax reduction"
                  highlight
                />
                <ResultCard
                  label="Total Strategy Cost"
                  value={`(${formatCurrency(strategyCost)})`}
                  valueClassName="text-red-600"
                  subtext="Down payments + admin fees"
                />
                <ResultCard
                  label="Net Cash Flow Increase"
                  value={formatCurrency(netCashFlowIncrease)}
                  valueClassName={netCashFlowIncrease >= 0 ? 'text-green-700' : 'text-red-600'}
                  subtext="Gross benefit minus strategy cost"
                />
                <ResultCard
                  label="Year 1 Rate of Return"
                  value={formatPercent(Math.abs(yearOneROI))}
                  valueClassName={yearOneROI >= 0 ? 'text-green-700' : 'text-red-600'}
                  subtext="Net cash flow ÷ strategy cost"
                  highlight={yearOneROI >= 0}
                />
              </div>

              {/* Carryover loss — only show if some depreciation could not be used this year */}
              {carryoverLoss > 0 && (
                <div className="bg-blue-50 border-2 border-blue-200 rounded-xl p-5">
                  <div className="flex items-start gap-3">
                    <div className="text-blue-600 text-xl mt-0.5">ℹ</div>
                    <div>
                      <p className="font-semibold text-blue-900">Depreciation Carried Forward: {formatCurrency(carryoverLoss)}</p>
                      <p className="text-sm text-blue-700 mt-1 leading-6">
                        {carryforwardCausedByW2Cap ? (
                          <>
                            Bonus depreciation used against W-2 income is capped at {formatCurrency(w2DepreciationCap)} per year
                            when {filingStatus === 'Joint' ? 'filing jointly' : 'filing single'}. The remaining {formatCurrency(carryoverLoss)}{' '}
                            of depreciation cannot be used against W-2 income this year and carries forward to future tax years,
                            potentially generating additional tax savings down the road.
                          </>
                        ) : (
                          <>
                            The depreciation amount exceeds your total available income this year, leaving {formatCurrency(carryoverLoss)}{' '}
                            unused. This carries forward to future tax years, potentially generating additional tax savings beyond Year 1.
                          </>
                        )}
                        {' '}Consult a tax professional to understand the full multi-year benefit.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Side-by-side comparison */}
              <div>
                <h3 className="text-lg font-bold text-slate-900 mb-4">Before vs. After Comparison</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-red-50 border-2 border-red-200 rounded-xl p-5">
                    <p className="text-sm font-bold text-red-700 uppercase tracking-wide mb-3">Without Strategy</p>
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="text-slate-600">Total AGI</span>
                        <span className="font-semibold">{formatCurrency(totalAgi)}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-slate-600">Federal Taxes</span>
                        <span className="font-semibold">{formatCurrency(totalFederalTaxes)}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-slate-600">State Taxes</span>
                        <span className="font-semibold">{formatCurrency(totalStateTaxes)}</span>
                      </div>
                      <div className="border-t border-red-200 pt-2 flex justify-between font-bold">
                        <span className="text-red-700">Total Tax Burden</span>
                        <span className="text-red-700">{formatCurrency(totalTaxesPrePlanning)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="bg-green-50 border-2 border-green-200 rounded-xl p-5">
                    <p className="text-sm font-bold text-green-700 uppercase tracking-wide mb-3">With BoxHouse Strategy</p>
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="text-slate-600">AGI After Depreciation</span>
                        <span className="font-semibold">{formatCurrency(Math.max(0, totalAgiAfterDepreciation))}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-slate-600">Federal Taxes</span>
                        <span className="font-semibold">{formatCurrency(federalOrdinaryTaxesAfter + federalLtcgTaxes)}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-slate-600">State Taxes</span>
                        <span className="font-semibold">{formatCurrency(totalStateTaxesAfter)}</span>
                      </div>
                      <div className="border-t border-green-200 pt-2 flex justify-between font-bold">
                        <span className="text-green-700">Total Tax Burden</span>
                        <span className="text-green-700">{formatCurrency(totalTaxesAfterPlanning)}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Disclaimer reminder */}
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
                <p className="text-xs text-amber-800 italic leading-6">
                  *These results are projections for illustrative purposes only and do not constitute
                  financial or tax advice. Actual results will vary based on individual circumstances,
                  state-specific rules, and professional tax preparation. Always consult a licensed
                  tax professional before making investment decisions.*
                </p>
              </div>
            </div>
          </section>
        )}

        <div className="text-center pt-4 pb-2">
          <p className="text-xs text-slate-400">Powered by Highland Steel</p>
        </div>

      </div>
    </div>
  );
};

export default CalculatorPage;
