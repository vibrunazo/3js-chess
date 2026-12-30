// Every button is a picture: the game has no words in it.
const svg = (body, box = 48) => `<svg viewBox="0 0 ${box} ${box}" aria-hidden="true">${body}</svg>`;
const line = (d, extra = '') => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;

export const ICONS = {
  swords: svg('<g fill="none" stroke-linecap="round" stroke-linejoin="round"><g stroke="#17386b" stroke-width="9"><path d="M9 7l24 25M39 7L15 32M10 28l10 10M38 28L28 38M13 34l-6 7M35 34l6 7"/></g><g stroke-width="5"><path stroke="#fff" d="M9 7l24 25M39 7L15 32"/><path stroke="#ffcf3f" d="M10 28l10 10M38 28L28 38"/><path stroke="#c9793f" d="M13 35l-5 5M35 35l5 5"/></g></g>'),
  home: svg(line('M8 24L24 9l16 15M13 22v17h22V22')),
  bulb: svg('<path d="M24 5a14 14 0 0 0-8 25c2 1.500 3 3 3 5h10c0-2 1-3.500 3-5A14 14 0 0 0 24 5z" fill="#ffe34d" stroke="#fff" stroke-width="3"/><path d="M19 39h10M21 44h6" stroke="#fff" stroke-width="4" stroke-linecap="round"/>'),
  undo: svg(line('M17 8L7 18l10 10M8 18h19a11 11 0 0 1 0 22H15')),
  sound: svg('<path d="M7 18h8l11-9v30l-11-9H7z" fill="currentColor"/>' + line('M32 17a10 10 0 0 1 0 14M37 11a18 18 0 0 1 0 26')),
  music: svg('<path d="M18 9l22-4v26" fill="none" stroke="currentColor" stroke-width="5" stroke-linejoin="round"/><path d="M18 9v27" stroke="currentColor" stroke-width="5"/><circle cx="13" cy="37" r="6.500" fill="currentColor"/><circle cx="35" cy="32" r="6.500" fill="currentColor"/>'),
  symbols: svg('<path d="M24 7a7 7 0 0 1 4 12.700c3 .6 4 1.200 4 2.500s-1 2-3 2.300c.5 5 2 7.500 4 9.500H15c2-2 3.500-4.500 4-9.500-2-.3-3-1-3-2.300s1-1.900 4-2.500A7 7 0 0 1 24 7zM12 36h24v5H12z" fill="currentColor"/>'),
  full: svg(line('M8 17V8h9M31 8h9v9M40 31v9h-9M17 40H8v-9')),
  check: svg(line('M9 25l10 11L39 12', 'stroke-width="7"')),
  again: svg(line('M38 15A17 17 0 1 0 41 26M40 6v11H29')),
  next: svg('<path d="M15 8l22 16-22 16z" fill="currentColor" stroke="currentColor" stroke-width="5" stroke-linejoin="round"/>'),
  lock: svg('<path d="M15 22v-6a9 9 0 0 1 18 0v6" fill="none" stroke="#dfe6ee" stroke-width="5"/><rect x="9" y="21" width="30" height="22" rx="5" fill="#ffc93b"/><circle cx="24" cy="30" r="4" fill="#7a4a1a"/><path d="M24 31v6" stroke="#7a4a1a" stroke-width="4" stroke-linecap="round"/>'),
  coin: svg('<circle cx="24" cy="24" r="20" fill="#e8a723"/><circle cx="24" cy="24" r="16" fill="#ffd75a"/><path d="M24 13l3.300 7 7.700.9-5.700 5.200 1.600 7.600L24 29.900l-6.900 3.800 1.600-7.600-5.700-5.200 7.700-.9z" fill="#e8a723"/>'),
  star: svg('<path d="M24 4l6 13 14 1.600-10.500 9.700L36.500 43 24 35.800 11.500 43l3-14.700L4 18.600 18 17z" fill="currentColor" stroke="#17386b" stroke-width="2.500" stroke-linejoin="round"/>'),
  hand: svg('<path d="M18 6a4.500 4.500 0 0 1 9 0v15l11 3c3 1 4 3 3.500 6L39 41c-.6 3-3 5-6 5H23c-2.500 0-4.300-1-6-3L7 31c-2-3 1.500-6.500 5-4.500l6 4z" fill="#fff" stroke="#17386b" stroke-width="3" stroke-linejoin="round"/>'),
};
