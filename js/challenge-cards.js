// Two-ink spot illustrations for the arcade cards. Keep each subject in
// the centre so a narrow phone can show the entire badge.
const designs = {
  'scooter-heist':`
    <g stroke-width="3"><circle cx="27" cy="77" r="8"/><circle cx="77" cy="77" r="8"/>
    <path d="M27 77h32l12-17m6 17L64 25H51" stroke="#22423e" stroke-width="7"/>
    <path d="M27 77h32l12-17m6 17L64 25H51" stroke="#ff9834"/>
    <path d="M17 46h28M26 55h14M11 64h21"/></g>`,
  'storm-field':`
    <path d="M24 20v27h52V20M50 47v31" stroke="#ffbd4d" stroke-width="5"/>
    <g transform="translate(50 61) rotate(-28)">
      <path fill="#cb5728" d="M-32 0Q0-35 32 0Q0 35-32 0"/>
      <path d="M-20-10v20m40-20v20M-10 0h20M-6-4v8m6-8v8m6-8v8"/>
    </g>`,
  'floor-lava':`
    <path d="M23 58q-5-5 2-16t10-16q12 4 5 19l-8 15zM21 62l10 3q-5 15-11 8-3-4 1-11M54 42q-3-13-1-19 9-15 15 4v14zM55 47l12-1q4 13-5 12t-7-11" fill="#ffeec6"/>
    <path d="M12 85q22-5 27-26 0 12 4 12 10 0 8-15 13 2 11 13 10 2 17-33 14 38-2 49z" fill="#ff7a22"/>
    <path d="M31 85q6-6 8-12 8 13 17 0 11 12 23-10L71 85" stroke="none" fill="#ffcd63"/>`,
  'game-day-chaos':`
    <g transform="rotate(-19 50 50)">
      <path d="M23 54h12l-2 24H22z" fill="#ffc85a"/>
      <path d="M13 39h19l34-17v47L32 54H13z" fill="#f5741c"/>
      <path d="M26 39v15M58 27v36M74 30l9-7m-8 21h13M74 57l9 6" stroke-width="4"/>
    </g>`,
  'seal-curse':`
    <g transform="rotate(13 50 50)">
      <path d="M77 71l-43 11-13-54 43-11z" fill="#f99832"/>
      <path d="M27 20h36l11 11v49H27z" fill="#ffeac0"/>
      <path stroke="#204540" d="M35 33h12M35 40h6M35 61h25m-25 8h29M63 20v10h11"/>
      <g stroke="#b33120"><circle cx="57" cy="44" r="13"/><path d="M54 51V38h8m-8 6h6" stroke-width="3"/></g>
    </g>`,
  'late-for-class':`
    <path d="M22 35Q8 24 24 17q10-4 14 5m40 13q14-11-2-18-10-4-14 5M34 74l-8 10m40-10 8 10" fill="#ffad43"/>
    <circle cx="50" cy="52" r="29" fill="#f27727"/>
    <circle cx="50" cy="52" r="23" fill="#ffefc6"/>
    <path stroke="#22423e" stroke-width="4" d="M50 36v16l13 6"/>
    <path d="M17 50H3m16 8h-9m11 8H7"/>`
};

export function challengeBadge(id) {
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 170">
    <defs><pattern id="end" width="20" height="20" patternUnits="userSpaceOnUse">
      <rect width="20" height="20" fill="#f3872d"/><path fill="#f6dbab" d="M0 0h10v10H0zM10 10h10v10H10z"/>
    </pattern></defs>
    <rect width="100" height="170" fill="#264941"/>
    <path fill="url(#end)" d="M0 0h100v20H0zm0 150h100v20H0z"/>
    <path fill="#35645d" d="M0 56L100 26v80L0 136z"/>
    <g transform="translate(0 35)" fill="none" stroke="#ffecc6" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="50" cy="50" r="45" fill="#193832" stroke="#d39a5b" stroke-width="1"/>
      ${designs[id]}
    </g>
    </svg>`;
  return 'data:image/svg+xml;charset=UTF-8,'+encodeURIComponent(svg);
}

export function installCardStyles() {
  if(document.getElementById('challenge-card-styles')) return;
  const style=document.createElement('style');
  style.id='challenge-card-styles';
  style.textContent=`
    #challenge-list .challenge-card img { max-height:none; min-height:0; }
    #challenge-list img.arcade-badge { background:#264941; object-fit:contain; }
    .challenge-medals { color:#875022; font:650 11px/1.35 var(--mono); }
    .challenge-card-action[data-medal=Gold]::after { color:#874403; }
    #challenge-list section[hidden] {display:none}
    .challenge-filters {display:flex; gap:6px; margin:8px 0 11px;}
    .challenge-filters button {flex:1; padding:8px 3px; border-radius:5px; border:1px solid #f3d9ae70;
      color:#ffeac4; background:#193832; font:650 13px/1.3 var(--mono);}
    .challenge-filters button[aria-pressed=true] {background:var(--accent);color:#19302b;}
    #challenge-dialog:has(#restart-challenge:not([hidden])) .challenge-footer {position:sticky;bottom:0;padding:8px;
      border-radius:7px;background:#193832;flex-wrap:wrap;
      /* The second shadow hides the cards in the dialog's padding below. */
      box-shadow:0 1px 0 1px #f3d9ae70,0 32px 0 1px #233d3a;}
    @media (max-width:540px) {
      #challenge-dialog:has(#restart-challenge:not([hidden])) #challenge-total {display:none}
      #challenge-dialog .challenge-footer button {flex:1 0 auto;margin:0}
    }
    #challenge-clock.is-urgent {color:#ffb272;}
  `;
  document.head.append(style);
}
