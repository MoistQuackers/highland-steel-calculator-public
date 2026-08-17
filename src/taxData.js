 export const BONUS_NON_CONFORMING_STATES = new Set([
  'Arizona', 'Arkansas', 'California', 'Connecticut', 'District of Columbia',
  'Florida', 'Georgia', 'Hawaii', 'Indiana', 'Iowa', 'Kentucky', 'Maine',
  'Maryland', 'Massachusetts', 'Minnesota', 'Mississippi', 'New Hampshire',
  'New Jersey', 'New York', 'North Carolina', 'Ohio', 'Pennsylvania',
  'South Carolina', 'Tennessee', 'Texas', 'Vermont', 'Virginia'
]);

export const STATE_OPTIONS = [
  'Alabama','Alaska','Arizona','Arkansas','California','Colorado','Connecticut',
  'Delaware','Florida','Georgia','Hawaii','Idaho','Illinois','Indiana','Iowa',
  'Kansas','Kentucky','Louisiana','Maine','Maryland','Massachusetts','Michigan',
  'Minnesota','Mississippi','Missouri','Montana','Nebraska','Nevada',
  'New Hampshire','New Jersey','New Mexico','New York','North Carolina',
  'North Dakota','Ohio','Oklahoma','Oregon','Pennsylvania','Rhode Island',
  'South Carolina','South Dakota','Tennessee','Texas','Utah','Vermont',
  'Virginia','Washington','West Virginia','Wisconsin','Wyoming',
  'District of Columbia'
];

export const STATE_TAX_DATA = {
  Alabama: { singleRate: 0.05, jointRate: 0.05 },
  Alaska: { singleRate: 0, jointRate: 0 },
  Arizona: { singleRate: 0.025, jointRate: 0.025 },
  Arkansas: { singleRate: 0.039, jointRate: 0.039 },
  California: { singleRate: 0.093, jointRate: 0.093 },
  Colorado: { singleRate: 0.044, jointRate: 0.044 },
  Connecticut: { singleRate: 0.0699, jointRate: 0.0699 },
  Delaware: { singleRate: 0.066, jointRate: 0.066 },
  Florida: { singleRate: 0, jointRate: 0 },
  Georgia: { singleRate: 0.0539, jointRate: 0.0539 },
  Hawaii: { singleRate: 0.0825, jointRate: 0.0825 },
  Idaho: { singleRate: 0.058, jointRate: 0.058 },
  Illinois: { singleRate: 0.0495, jointRate: 0.0495 },
  Indiana: { singleRate: 0.03, jointRate: 0.03 },
  Iowa: { singleRate: 0.038, jointRate: 0.038 },
  Kansas: { singleRate: 0.057, jointRate: 0.057 },
  Kentucky: { singleRate: 0.04, jointRate: 0.04 },
  Louisiana: { singleRate: 0.03, jointRate: 0.03 },
  Maine: { singleRate: 0.0715, jointRate: 0.0715 },
  Maryland: { singleRate: 0.0575, jointRate: 0.0575 },
  Massachusetts: { singleRate: 0.05, jointRate: 0.05 },
  Michigan: { singleRate: 0.0425, jointRate: 0.0425 },
  Minnesota: { singleRate: 0.0985, jointRate: 0.0985 },
  Mississippi: { singleRate: 0.047, jointRate: 0.047 },
  Missouri: { singleRate: 0.047, jointRate: 0.047 },
  Montana: { singleRate: 0.059, jointRate: 0.059 },
  Nebraska: { singleRate: 0.0584, jointRate: 0.0584 },
  Nevada: { singleRate: 0, jointRate: 0 },
  'New Hampshire': { singleRate: 0, jointRate: 0 },
  'New Jersey': { singleRate: 0.0897, jointRate: 0.0897 },
  'New Mexico': { singleRate: 0.059, jointRate: 0.059 },
  'New York': { singleRate: 0.085, jointRate: 0.085 },
  'North Carolina': { singleRate: 0.0425, jointRate: 0.0425 },
  'North Dakota': { singleRate: 0.025, jointRate: 0.025 },
  Ohio: { singleRate: 0.035, jointRate: 0.035 },
  Oklahoma: { singleRate: 0.0475, jointRate: 0.0475 },
  Oregon: { singleRate: 0.0875, jointRate: 0.0875 },
  Pennsylvania: { singleRate: 0.0307, jointRate: 0.0307 },
  'Rhode Island': { singleRate: 0.0599, jointRate: 0.0599 },
  'South Carolina': { singleRate: 0.062, jointRate: 0.062 },
  'South Dakota': { singleRate: 0, jointRate: 0 },
  Tennessee: { singleRate: 0, jointRate: 0 },
  Texas: { singleRate: 0, jointRate: 0 },
  Utah: { singleRate: 0.0455, jointRate: 0.0455 },
  Vermont: { singleRate: 0.0875, jointRate: 0.0875 },
  Virginia: { singleRate: 0.0575, jointRate: 0.0575 },
  Washington: { singleRate: 0, jointRate: 0 },
  'West Virginia': { singleRate: 0.0512, jointRate: 0.0512 },
  Wisconsin: { singleRate: 0.0765, jointRate: 0.0765 },
  Wyoming: { singleRate: 0, jointRate: 0 },
  'District of Columbia': { singleRate: 0.085, jointRate: 0.085 }
};

export const getFederalOrdinaryBrackets = (filingStatus) => {
  if (filingStatus === 'Joint') {
    return [
      { threshold: 0, rate: 0.10 },
      { threshold: 23850, rate: 0.12 },
      { threshold: 96950, rate: 0.22 },
      { threshold: 206700, rate: 0.24 },
      { threshold: 394600, rate: 0.32 },
      { threshold: 501050, rate: 0.35 },
      { threshold: 751600, rate: 0.37 }
    ];
  }
  return [
    { threshold: 0, rate: 0.10 },
    { threshold: 11925, rate: 0.12 },
    { threshold: 48475, rate: 0.22 },
    { threshold: 103350, rate: 0.24 },
    { threshold: 197300, rate: 0.32 },
    { threshold: 250525, rate: 0.35 },
    { threshold: 626350, rate: 0.37 }
  ];
};

export const getFederalOrdinaryMarginalRate = (filingStatus, ordinaryIncome) => {
  const brackets = getFederalOrdinaryBrackets(filingStatus);
  for (let i = brackets.length - 1; i >= 0; i--) {
    if (ordinaryIncome >= brackets[i].threshold) return brackets[i].rate;
  }
  return 0;
};

export const getFederalLtcgBrackets = (filingStatus) => {
  if (filingStatus === 'Joint') {
    return [
      { threshold: 0, rate: 0.00 },
      { threshold: 98900, rate: 0.15 },
      { threshold: 613700, rate: 0.20 }
    ];
  }
  return [
    { threshold: 0, rate: 0.00 },
    { threshold: 49500, rate: 0.15 },
    { threshold: 545000, rate: 0.20 }
  ];
};

export const getFederalLtcgMarginalRate = (filingStatus, ltcgIncome) => {
  const brackets = getFederalLtcgBrackets(filingStatus);
  for (let i = brackets.length - 1; i >= 0; i--) {
    if (ltcgIncome >= brackets[i].threshold) return brackets[i].rate;
  }
  return 0;
};

export const getStateRate = (state, filingStatus) => {
  const stateData = STATE_TAX_DATA[state];
  if (!stateData) return 0;
  return filingStatus === 'Joint' ? stateData.jointRate : stateData.singleRate;
};

export const calculateProgressiveTax = (income, brackets) => {
  let totalTax = 0;
  const safeIncome = Math.max(0, income);
  for (let i = 0; i < brackets.length; i++) {
    const current = brackets[i];
    const next = brackets[i + 1];
    const upperLimit = next ? next.threshold : Infinity;
    if (safeIncome <= current.threshold) break;
    const taxableAmount = Math.min(safeIncome, upperLimit) - current.threshold;
    if (taxableAmount > 0) totalTax += taxableAmount * current.rate;
  }
  return totalTax;
};