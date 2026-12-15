const drawings = {
  pocket: `
    <path d="M17 31Q48 41 79 31L76 62Q75 69 68 72L52 80Q48 82 44 80L28 72Q21 69 20 62Z"/>
    <path stroke="var(--label-3)" stroke-dasharray="4 5" d="M25 42L27 61Q27 64 31 66L48 74L65 66Q69 64 69 61L71 42"/>
    <path stroke="var(--label-3)" d="M29 23l-5-6m43 6 5-6M48 18v-8"/>
    <path d="M42 49q6 8 12 0"/>`,
  coins: `
    <g stroke="var(--label-3)">
      <ellipse cx="38" cy="33" rx="24" ry="9"/>
      <path d="M14 33v29c0 6 14 10 29 9M14 43c0 5 12 9 26 9M14 53c0 5 12 9 26 9M62 33v6"/>
    </g>
    <circle cx="62" cy="60" r="19"/>
    <path d="M56 51l6 8 6-8m-6 8v10m-6-10h12m-12 5h12M70 15v12m-6-6h12"/>`,
  search: `
    <circle cx="41" cy="40" r="25"/>
    <path d="M56 60l19 19a4 4 0 0 0 6-6L62 54"/>
    <path stroke="var(--label-3)" d="M25 40a16 16 0 0 1 16-16M32 45h18M73 24l6-6m-5 17h9M23 71l-5 5"/>`,
};

export function illustration(name) {
  return `<svg width="96" height="96" viewBox="0 0 96 96" fill="none" stroke="var(--accent-text)"
    stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${drawings[name]}</svg>`;
}
