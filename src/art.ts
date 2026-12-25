// All artwork is original and drawn here as SVG. Light comes from the top left.

export const BIRD_COLOURS = [
  { body: "#ff5d5d", shade: "#d93a4c" },
  { body: "#ffc93c", shade: "#e79a1b" },
  { body: "#1fb5a3", shade: "#0f8a86" },
  { body: "#a06bff", shade: "#7443d6" },
] as const;

const BIRD_DETAILS = [
  `<path d="M27 29l16 5" fill="none" stroke="#14234a" stroke-width="4" stroke-linecap="round"/>
   <path d="M58 28c0 3-4 7-4 10a4 4 0 0 0 8 0c0-3-4-7-4-10z" fill="#9ff3ff" stroke="#14234a" stroke-width="2.5"/>`,
  `<path d="M28 20C21 11 27 8 32 16C32 8 37 9 38 20z" fill="#ffc93c" stroke="#e79a1b" stroke-width="1.5"/>
   <path d="M27 58Q38 67 49 58" fill="none" stroke="#14234a" stroke-width="3" stroke-linecap="round"/>
   <ellipse cx="55" cy="68" rx="6" ry="3.5" fill="#ef7184"/>`,
  `<path d="M27 48A11 11 0 0 1 49 48Z" fill="#0f8a86"/>
   <path d="M27 48H49" fill="none" stroke="#14234a" stroke-width="2.5" stroke-linecap="round"/>
   <path d="M93 27h10L93 37h10M108 11h6l-6 6h6" fill="none" stroke="#14234a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`,
  `<path d="M28 29h16" fill="none" stroke="#14234a" stroke-width="4" stroke-linecap="round"/>
   <path d="M28.8 42A11 11 0 0 1 47.2 42Z" fill="#7443d6"/>
   <path d="M28.8 42H47.2" fill="none" stroke="#14234a" stroke-width="2.5" stroke-linecap="round"/>
   <circle class="deadpan-blink-lid" cx="38" cy="48" r="11" fill="#7443d6" stroke="#14234a" stroke-width="2" opacity="0"/>`,
] as const;

export function bird(i: number): string {
  const c = BIRD_COLOURS[i]!;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="240" height="240">
  <path d="M88 84l28 6-10 8 6 10-34-8z" fill="${c.shade}"/>
  <path d="M44 104v12M62 104v12" stroke="#14234a" stroke-width="6" stroke-linecap="round"/>
  <path d="M16 62C16 32 36 14 58 14s40 20 42 48-16 46-44 46-40-18-40-46z" fill="${c.body}" stroke="${c.shade}" stroke-width="${i === 1 ? 1.5 : 0}"/>
  <path d="M100 62c2 28-16 46-44 46-13 0-23-4-30-11 34 4 60-14 62-62 7 8 11 17 12 27z" fill="${c.shade}"/>
  <path d="M54 72c16-6 32 0 38 12-10 12-32 12-38-12z" fill="#14234a" opacity=".22"/>
  <path d="M20 54L0 62l21 9z" fill="#fff3d6"/><path d="M21 71L6 64l15-1z" fill="#e8c99a"/>
  <circle cx="38" cy="48" r="${i === 0 ? 12 : 11}" fill="#fff"/><circle cx="35" cy="48" r="${i === 0 ? 4.5 : 5.5}" fill="#14234a"/>
  <path d="M40 22C56 4 88 14 84 46" fill="none" stroke="#14234a" stroke-width="7" stroke-linecap="round"/>
  <rect x="68" y="40" width="22" height="28" rx="10" fill="#14234a"/><rect x="72" y="45" width="6" height="14" rx="3" fill="#5d74b8"/>
  <path d="M76 66C70 84 48 88 30 80" fill="none" stroke="#14234a" stroke-width="4" stroke-linecap="round"/>
  <circle cx="29" cy="79" r="5" fill="#14234a"/>${BIRD_DETAILS[i]}</svg>`;
}

const BUILDINGS = [
  // lighthouse
  `<path d="M104 118l7-78h22l7 78z" fill="#fff6e4"/><path d="M122 40h11l7 78h-18z" fill="#e6d3c0"/>
   <path d="M108.5 70h27l2 20h-31z" fill="#ff5d5d"/><path d="M122 70h13.5l2 20H122z" fill="#d93a4c"/>
   <rect x="106" y="34" width="32" height="7" rx="2" fill="#14234a"/><rect x="112" y="18" width="20" height="16" fill="#ffd95e"/>
   <path d="M108 18l14-13 14 13z" fill="#ff5d5d"/><rect x="117" y="102" width="10" height="16" rx="5" fill="#14234a"/>`,
  // windmill
  `<path d="M100 118l8-62h28l8 62z" fill="#ffc93c"/><path d="M122 56h14l8 62h-22z" fill="#e79a1b"/>
   <path d="M104 57c2-22 34-22 36 0z" fill="#14234a"/><rect x="116" y="98" width="13" height="20" rx="6" fill="#14234a"/>
   <g class="sails"><path d="M122 54l-5-44h16l-7 44zM122 54l44-5v16l-44-7zM122 54l5 44h-16l7-44zM122 54l-44 5V43l44 7z" fill="#fff6e4"/>
   <circle cx="122" cy="54" r="6" fill="#ff5d5d"/></g>`,
  // observatory
  `<rect x="84" y="78" width="74" height="40" fill="#fff6e4"/><path d="M122 78h36v40h-36z" fill="#e6d3c0"/>
   <path d="M82 78c0-50 78-50 78 0z" fill="#1fb5a3"/><path d="M126 41c20 2 34 16 34 37h-26c4-14 2-28-8-37z" fill="#0f8a86"/>
   <path d="M106 52l-22-28 12-9 22 30z" fill="#14234a"/><circle cx="90" cy="19" r="9" fill="#ffd95e"/>
   <rect x="114" y="96" width="14" height="22" rx="7" fill="#14234a"/><circle cx="98" cy="98" r="6" fill="#14234a"/><circle cx="144" cy="98" r="6" fill="#14234a"/>`,
];

export function island(i: number): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 200" class="isle" aria-hidden="true">
  <g transform="translate(0 39.7) scale(1 .68)"><path d="M20 124c14 30 40 42 52 66 10 20 30 44 46 44 14 0 22-30 38-50 18-22 50-30 64-60z" fill="#b0683f"/>
  <path d="M128 124c4 40-6 80-10 110 14 0 22-30 38-50 18-22 50-30 64-60z" fill="#8a4a36"/>
  <path d="M58 150l22 12-8 14zM150 158l24-6-16 24z" fill="#6e3730" opacity=".55"/></g>
  <ellipse cx="120" cy="122" rx="106" ry="24" fill="#4fae5b"/>
  <path d="M226 122c0 13-47 24-106 24-40 0-75-5-93-13 60 6 140 2 178-24 13 4 21 8 21 13z" fill="#2f8a55"/>
  <ellipse cx="146" cy="122" rx="42" ry="8" fill="#1f6b48" opacity=".5"/>
  ${BUILDINGS[i]}
  <g fill="#2f8a55"><circle cx="48" cy="104" r="15"/><circle cx="64" cy="110" r="11"/><circle cx="188" cy="108" r="13"/></g>
  <g fill="#7ccf6a"><circle cx="44" cy="100" r="9"/><circle cx="184" cy="104" r="7"/></g>
  <path class="dome" d="M10 124C10 40 58-6 120-6s110 46 110 130c-20 20-60 28-110 28S30 144 10 124z"/>
  </svg>`;
}

export const storm = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 110" class="storm" aria-hidden="true">
  <path d="M66 72L46 98h14l-6 12 26-24H66l8-14z" fill="#ffd95e"/>
  <path d="M28 78C10 78 4 66 6 56s12-18 22-16C32 20 48 10 64 14c14 2 22 12 24 22 16-2 28 8 27 22S104 78 92 78z" fill="#4b4a8f"/>
  <path d="M28 78c-9 0-15-3-19-8 30 4 74 2 88-30 12 2 19 10 18 20-1 11-11 18-23 18z" fill="#2d2c66"/>
  <path d="M36 44l16 8M84 44l-16 8" stroke="#fff" stroke-width="5" stroke-linecap="round"/>
  <circle cx="47" cy="57" r="5" fill="#fff"/><circle cx="73" cy="57" r="5" fill="#fff"/></svg>`;

export const fog = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 110" class="fog" aria-hidden="true">
  <path d="M44 100C16 100 4 84 8 66s22-26 38-22C52 18 78 4 104 10c14-12 52-10 62 18 26-8 50 6 50 28 14 6 20 18 14 30-4 10-14 14-28 14z" fill="#fffaf0"/>
  <path d="M44 100c-18 0-29-7-34-17 60 12 170 8 206-27 14 6 20 18 14 30-4 10-14 14-28 14z" fill="#dfe6f2"/></svg>`;
