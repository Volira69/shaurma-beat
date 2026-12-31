// Персонажи нарисованы кодом (inline SVG). Эмоции переключаются через data-emo:
// idle | joy | hurt | lose. У каждого SVG есть группы .emo-*.

const INK = '#2a1b2e';

function stroke(color, width = 6.5) {
  return `fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"`;
}

function emoBlock(idle, joy, hurt, lose) {
  return `
    <g class="emo emo-idle">${idle}</g>
    <g class="emo emo-joy">${joy}</g>
    <g class="emo emo-hurt">${hurt}</g>
    <g class="emo emo-lose">${lose}</g>`;
}

function humanEyes(lx, rx, y, opts = {}) {
  const { ink = INK, iris = '#5b3b2a', brow = '#3a241c', eyeRx = 8.5, eyeRy = 11, browLift = 15 } = opts;
  const eye = (cx) => `
    <ellipse cx="${cx}" cy="${y}" rx="${eyeRx}" ry="${eyeRy}" fill="#fff"/>
    <circle cx="${cx + 1.5}" cy="${y + 1.5}" r="${eyeRx * 0.58}" fill="${iris}"/>
    <circle cx="${cx + 2}" cy="${y + 2}" r="${eyeRx * 0.3}" fill="${ink}"/>
    <circle cx="${cx - 1.5}" cy="${y - 2.5}" r="2.4" fill="#fff"/>`;
  return emoBlock(
    `${eye(lx)}${eye(rx)}
     <path d="M ${lx - 13} ${y - browLift} L ${lx + 9} ${y - browLift - 4}" ${stroke(brow, 5.5)}/>
     <path d="M ${rx - 9} ${y - browLift - 4} L ${rx + 13} ${y - browLift}" ${stroke(brow, 5.5)}/>`,
    `<path d="M ${lx - 12} ${y + 3} Q ${lx} ${y - 13} ${lx + 12} ${y + 3}" ${stroke(ink, 7)}/>
     <path d="M ${rx - 12} ${y + 3} Q ${rx} ${y - 13} ${rx + 12} ${y + 3}" ${stroke(ink, 7)}/>
     <path d="M ${lx - 13} ${y - browLift - 5} Q ${lx} ${y - browLift - 11} ${lx + 10} ${y - browLift - 5}" ${stroke(brow, 5)}/>
     <path d="M ${rx - 10} ${y - browLift - 5} Q ${rx} ${y - browLift - 11} ${rx + 13} ${y - browLift - 5}" ${stroke(brow, 5)}/>`,
    `<ellipse cx="${lx}" cy="${y + 2}" rx="${eyeRx}" ry="${eyeRy - 2}" fill="#fff"/>
     <circle cx="${lx + 3}" cy="${y + 3}" r="${eyeRx * 0.36}" fill="${ink}"/>
     <ellipse cx="${rx}" cy="${y + 2}" rx="${eyeRx}" ry="${eyeRy - 2}" fill="#fff"/>
     <circle cx="${rx - 2}" cy="${y + 3}" r="${eyeRx * 0.36}" fill="${ink}"/>
     <path d="M ${lx - 16} ${y - browLift - 8} L ${lx + 12} ${y - browLift + 2}" ${stroke(brow, 7)}/>
     <path d="M ${rx + 16} ${y - browLift - 8} L ${rx - 12} ${y - browLift + 2}" ${stroke(brow, 7)}/>`,
    `<path d="M ${lx - 10} ${y - 10} L ${lx + 10} ${y + 10} M ${lx + 10} ${y - 10} L ${lx - 10} ${y + 10}" ${stroke(ink, 6.5)}/>
     <path d="M ${rx - 10} ${y - 10} L ${rx + 10} ${y + 10} M ${rx + 10} ${y - 10} L ${rx - 10} ${y + 10}" ${stroke(ink, 6.5)}/>`
  );
}

function humanMouth(x, y, w = 24, opts = {}) {
  const { ink = '#5b2233', lip = '#ff8098', open = '#3b1420' } = opts;
  const h = w / 2;
  return emoBlock(
    `<path d="M ${x - h} ${y} Q ${x} ${y + 10} ${x + h} ${y}" ${stroke(ink, 6)}/>`,
    `<path d="M ${x - h - 2} ${y - 3} Q ${x} ${y + 2} ${x + h + 2} ${y - 3} Q ${x + h - 2} ${y + 23} ${x} ${y + 23} Q ${x - h + 2} ${y + 23} ${x - h - 2} ${y - 3} Z" fill="${open}"/>
     <path d="M ${x - h + 5} ${y + 2} Q ${x} ${y + 6} ${x + h - 5} ${y + 2} L ${x + h - 8} ${y + 8} Q ${x} ${y + 11} ${x - h + 8} ${y + 8} Z" fill="#fff"/>
     <path d="M ${x - h * 0.55} ${y + 15} Q ${x} ${y + 7} ${x + h * 0.55} ${y + 15} Q ${x} ${y + 25} ${x - h * 0.55} ${y + 15} Z" fill="${lip}"/>`,
    `<path d="M ${x - h + 2} ${y + 8} Q ${x - h / 2} ${y - 2} ${x} ${y + 6} Q ${x + h / 2} ${y - 2} ${x + h - 2} ${y + 8}" ${stroke(ink, 6)}/>
     <ellipse cx="${x}" cy="${y + 10}" rx="${h * 0.42}" ry="5" fill="#fff" opacity=".85"/>`,
    `<ellipse cx="${x}" cy="${y + 5}" rx="${h * 0.55}" ry="${h * 0.62}" fill="${open}"/>
     <path d="M ${x - h * 0.4} ${y + 8} Q ${x} ${y + 3} ${x + h * 0.4} ${y + 8}" ${stroke(lip, 4)}/>`
  );
}

/* ============================== ТИМУР ============================== */
export function svgTimur(outfit = 'classic') {
  const skin = '#ffcfa6';
  const skinDark = '#ecae80';
  const hair = '#3b251c';
  const hood = outfit === 'courier' ? '#ffd447' : outfit === 'taster' ? '#8a1c3a' : outfit === 'chef' ? '#e8eef5' : '#22c9e6';
  const hoodDark = outfit === 'courier' ? '#b8860b' : outfit === 'taster' ? '#560f22' : outfit === 'chef' ? '#a9b6c8' : '#128eae';
  const outfitSvg = outfit === 'chef'
    ? `<path d="M118 266 Q160 254 202 266 L214 360 Q160 382 106 360 Z" fill="#fffaf0" stroke="#d4bc92" stroke-width="4"/>
       <path d="M146 262 L146 364 M174 262 L174 364" ${stroke('#e0cba6', 4)}/>
       <rect x="140" y="322" width="40" height="26" rx="6" fill="#f2d093" stroke="#c3924e" stroke-width="3"/>
       <path d="M150 334 Q160 328 170 334" ${stroke('#c3924e', 3)}/>`
    : outfit === 'courier'
      ? `<path d="M78 250 L118 386 L130 380 L92 248 Z" fill="#ff5fa2"/>
         <rect x="88" y="296" width="54" height="40" rx="8" fill="#ff5fa2" stroke="#9c1b5e" stroke-width="4"/>
         <path d="M98 306 L132 306 M98 316 L126 316" ${stroke('#fff3df', 4)}/>
         <path d="M136 250 Q160 264 184 250 L180 268 Q160 278 140 268 Z" fill="#fff" opacity=".75"/>`
      : outfit === 'taster'
        ? `<path d="M118 268 Q160 256 202 268 L210 356 Q160 378 110 356 Z" fill="#2a1b2e"/>
           <path d="M160 264 L160 372" ${stroke('#8a1c3a', 5)}/>
           <path d="M142 272 L156 300 L142 302 Z M178 272 L164 300 L178 302 Z" fill="#ffd447"/>
           <circle cx="160" cy="328" r="13" fill="#ffd447" stroke="#b37a00" stroke-width="3"/>
           <path d="M148 250 Q160 262 172 250 L168 264 Q160 270 152 264 Z" fill="#ffd447"/>`
        : '';
  const glassesSvg = outfit === 'taster' ? `<circle cx="135" cy="151" r="19" fill="rgba(255,255,255,.2)" stroke="#ffd447" stroke-width="4"/><circle cx="185" cy="151" r="19" fill="rgba(255,255,255,.2)" stroke="#ffd447" stroke-width="4"/><path d="M154 151 L166 151" ${stroke('#ffd447', 4)}/>` : '';
  return `<svg viewBox="0 0 320 440" class="char-svg" aria-hidden="true">
    <ellipse cx="160" cy="428" rx="108" ry="12" fill="rgba(0,0,0,.28)"/>
    <!-- левая рука -->
    <path d="M98 272 Q60 308 72 350" ${stroke(hoodDark, 36)}/>
    <circle cx="73" cy="356" r="18" fill="${skin}"/>
    <!-- ноги -->
    <rect x="111" y="350" width="39" height="68" rx="16" fill="#253865"/>
    <rect x="170" y="350" width="39" height="68" rx="16" fill="#253865"/>
    <path d="M106 410 Q128 398 151 410 L153 428 L104 428 Q100 418 106 410 Z" fill="#ffe16b"/>
    <path d="M214 410 Q192 398 169 410 L167 428 L216 428 Q220 418 214 410 Z" fill="#ffe16b"/>
    <path d="M108 422 L152 422 M168 422 L212 422" ${stroke('#c99b2e', 4)}/>
    <!-- толстовка -->
    <path d="M98 248 Q160 214 222 248 L238 366 Q160 394 82 366 Z" fill="${hood}"/>
    <path d="M160 240 L160 384" ${stroke(hoodDark, 5)} opacity=".35"/>
    <path d="M94 330 Q160 350 226 330 L231 352 Q160 378 89 352 Z" fill="${hoodDark}" opacity=".7"/>
    <path d="M118 248 Q160 226 202 248 L194 264 Q160 250 126 264 Z" fill="#7defff" opacity=".75"/>
    <path d="M139 256 Q134 284 138 304 M181 256 Q186 284 182 304" ${stroke('#f4fbff', 5)}/>
    <circle cx="138" cy="306" r="4.5" fill="#ffe16b"/><circle cx="182" cy="306" r="4.5" fill="#ffe16b"/>
    <!-- значок шаурмы -->
    <circle cx="160" cy="296" r="24" fill="#fff3c4" stroke="${hoodDark}" stroke-width="5"/>
    <rect x="148" y="282" width="24" height="32" rx="11" fill="#f0c47b" stroke="#b47a35" stroke-width="3"/>
    <path d="M150 286 Q160 270 170 286" fill="#74cc4e" stroke="#4f9c32" stroke-width="3"/>
    <circle cx="160" cy="297" r="3.5" fill="#e8503a"/>
    ${outfitSvg}
    <!-- правая рука с шаурмой -->
    <path d="M222 270 Q258 298 245 330" ${stroke(hoodDark, 36)}/>
    <g transform="translate(247 303) rotate(20)">
      <rect x="-20" y="-40" width="40" height="86" rx="17" fill="#f2d093" stroke="#c3924e" stroke-width="4"/>
      <path d="M -13 -20 Q 0 -13 13 -20 M -13 -6 Q 0 1 13 -6 M -13 8 Q 0 15 13 8" ${stroke('#d6a65d', 4)} opacity=".8"/>
      <path d="M -18 -38 Q -25 -55 -10 -52 Q -8 -65 4 -56 Q 12 -66 22 -52 L 20 -36 Z" fill="#79c94d" stroke="#4c9835" stroke-width="3"/>
      <path d="M -13 -48 Q -2 -60 9 -48 Q 12 -40 2 -42 Q -8 -43 -13 -48 Z" fill="#8f4a25"/>
      <circle cx="11" cy="-48" r="7" fill="#e8503a"/>
      <circle cx="11" cy="-48" r="2.5" fill="#ffb09a"/>
      <path d="M -20 18 Q 0 26 20 18 L 20 46 Q 0 54 -20 46 Z" fill="#fbf1dc" stroke="#d4bc92" stroke-width="3"/>
      <path d="M -10 28 Q 0 34 10 28" ${stroke('#e0cba6', 3)}/>
    </g>
    <circle cx="245" cy="333" r="18" fill="${skin}"/>
    <path d="M235 326 Q245 336 256 326" ${stroke(skinDark, 4)}/>
    <!-- шея и голова -->
    <rect x="144" y="208" width="32" height="32" rx="12" fill="${skinDark}"/>
    <circle cx="92" cy="160" r="14" fill="${skin}"/>
    <circle cx="228" cy="160" r="14" fill="${skin}"/>
    <ellipse cx="160" cy="155" rx="67" ry="74" fill="${skin}"/>
    <path d="M94 148 Q86 82 138 68 Q158 48 181 68 Q228 66 227 148 Q212 112 194 111 Q180 96 158 110 Q138 97 121 113 Q108 114 94 148 Z" fill="${hair}"/>
    <path d="M125 92 Q140 78 154 78 M175 80 Q193 82 202 96" ${stroke('#6a4633', 6)}/>
    <ellipse cx="119" cy="180" rx="13" ry="8" fill="#ff8c8c" opacity=".45"/>
    <ellipse cx="201" cy="180" rx="13" ry="8" fill="#ff8c8c" opacity=".45"/>
    ${humanEyes(135, 185, 151, { iris: '#4d7d56', brow: hair })}
    ${glassesSvg}
    <path d="M156 162 Q160 170 166 164" ${stroke(skinDark, 4)}/>
    ${humanMouth(160, 192, 25, { ink: '#7a2b39' })}
  </svg>`;
}

/* ============================== БАРСИК ============================== */
export function svgBarsik(boss = false) {
  const orange = '#ff9a3c';
  const orangeDark = '#c96014';
  const stripe = '#d96b18';
  const body = boss ? '#b32052' : '#6a3df2';
  const bodyDark = boss ? '#7c1238' : '#4422b8';
  const trim = boss ? '#ffd447' : '#22e6c9';
  const chain = '#ffd447';
  const catEye = (cx) => `
    <ellipse cx="${cx}" cy="146" rx="16" ry="18" fill="#fff"/>
    <ellipse cx="${cx + 1}" cy="148" rx="11" ry="14" fill="#8ee24c"/>
    <ellipse cx="${cx + 2}" cy="148" rx="4" ry="12" fill="#1d1a2e"/>
    <circle cx="${cx - 5}" cy="140" r="4" fill="#fff"/>
    <path d="M ${cx - 17} 135 Q ${cx} 124 ${cx + 17} 135 L ${cx + 17} 143 Q ${cx} 132 ${cx - 17} 143 Z" fill="#e07a22"/>`;
  const eyes = emoBlock(
    `${catEye(132)}${catEye(188)}`,
    `<path d="M 118 151 Q 132 134 146 151" ${stroke(INK, 7)}/>
     <path d="M 174 151 Q 188 134 202 151" ${stroke(INK, 7)}/>`,
    `<ellipse cx="133" cy="149" rx="15" ry="16" fill="#fff"/>
     <ellipse cx="135" cy="150" rx="5" ry="11" fill="#1d1a2e"/>
     <ellipse cx="187" cy="149" rx="15" ry="16" fill="#fff"/>
     <ellipse cx="185" cy="150" rx="5" ry="11" fill="#1d1a2e"/>
     <path d="M 114 132 L 148 144" ${stroke(orangeDark, 7)}/>
     <path d="M 206 132 L 172 144" ${stroke(orangeDark, 7)}/>
     <path d="M 236 108 Q 244 124 236 132 Q 228 124 236 108 Z" fill="#9ee8ff" stroke="#4b9bc2" stroke-width="3"/>`,
    `<path d="M 121 137 L 143 159 M 143 137 L 121 159" ${stroke(INK, 6.5)}/>
     <path d="M 177 137 L 199 159 M 199 137 L 177 159" ${stroke(INK, 6.5)}/>`
  );
  const mouth = emoBlock(
    `<path d="M 160 176 L 160 184" ${stroke('#7a3418', 4)}/>
     <path d="M 160 184 Q 148 196 134 188" ${stroke('#7a3418', 4.5)}/>
     <path d="M 160 184 Q 173 195 187 184" ${stroke('#7a3418', 4.5)}/>`,
    `<path d="M 132 184 Q 160 198 188 184 Q 182 219 160 219 Q 138 219 132 184 Z" fill="#3b1420"/>
     <path d="M 145 187 L 150 196 L 155 188 Z" fill="#fff"/>
     <path d="M 165 188 L 170 196 L 175 187 Z" fill="#fff"/>
     <path d="M 146 207 Q 160 196 174 207 Q 160 224 146 207 Z" fill="#ff7f96"/>`,
    `<path d="M 136 190 Q 160 201 184 190 Q 179 210 160 210 Q 141 210 136 190 Z" fill="#fff" stroke="#7a3418" stroke-width="4"/>
     <path d="M 146 194 L 144 204 M 155 196 L 155 208 M 165 196 L 165 208 M 174 194 L 176 204" ${stroke('#7a3418', 2.5)}/>`,
    `<ellipse cx="160" cy="194" rx="13" ry="12" fill="#3b1420"/>
     <path d="M 152 196 Q 160 190 168 196 Q 166 220 160 222 Q 154 220 152 196 Z" fill="#ff7f96" stroke="#c94e68" stroke-width="3"/>`
  );
  return `<svg viewBox="0 0 320 440" class="char-svg" aria-hidden="true">
    <ellipse cx="160" cy="430" rx="110" ry="11" fill="rgba(0,0,0,.28)"/>
    ${boss ? `<path d="M 92 258 Q 24 292 40 412 Q 88 432 128 406 L 192 406 Q 232 432 280 412 Q 296 292 228 258 Z" fill="#c4123f"/>
      <path d="M 40 402 Q 88 426 128 400 L 192 400 Q 232 426 280 402 L 276 420 Q 232 438 192 414 L 128 414 Q 88 438 44 420 Z" fill="#fff4df"/>` : ''}
    <path d="M 228 362 Q 300 340 290 280 Q 282 246 254 264" ${stroke('#f08a2e', 25)}/>
    <path d="M 282 308 L 296 313 M 280 286 L 293 281" ${stroke(stripe, 8)}/>
    <ellipse cx="124" cy="416" rx="35" ry="18" fill="${orange}"/>
    <ellipse cx="196" cy="416" rx="35" ry="18" fill="${orange}"/>
    <path d="M 100 418 L 104 428 M 124 420 L 124 432 M 148 418 L 144 428 M 220 418 L 216 428 M 196 420 L 196 432 M 172 418 L 176 428" ${stroke(orangeDark, 3.5)}/>
    <path d="M 98 250 Q 160 216 222 250 L 236 374 Q 160 398 84 374 Z" fill="${body}"/>
    <path d="M 130 252 Q 160 238 190 252 L 186 362 Q 160 372 134 362 Z" fill="${trim}" opacity=".28"/>
    <path d="M 104 354 Q 160 374 216 354" ${stroke(bodyDark, 6)} opacity=".7"/>
    <path d="M 98 270 Q 60 306 72 346" ${stroke(bodyDark, 34)}/>
    <circle cx="73" cy="352" r="18" fill="#ffe0b8"/>
    <path d="M 63 347 L 66 356 M 73 345 L 73 357 M 83 347 L 80 356" ${stroke('#c7a47c', 3.2)}/>
    <path d="M 222 270 Q 268 270 266 226" ${stroke(bodyDark, 34)}/>
    ${boss ? `<g transform="translate(266 194) rotate(8)"><rect x="-8" y="-6" width="16" height="48" rx="8" fill="#241a33"/><circle cx="0" cy="-24" r="20" fill="#dfe7f2" stroke="#7a879c" stroke-width="4"/><path d="M -14 -28 L 14 -28 M -16 -20 L 16 -20 M -8 -42 L -8 -6 M 0 -44 L 0 -4 M 8 -42 L 8 -6" ${stroke('#8b98ad', 2.5)}/><rect x="-8" y="8" width="16" height="5" fill="${trim}"/></g>` : ''}
    <circle cx="266" cy="222" r="18" fill="#ffe0b8"/>
    ${boss ? '' : `<path d="M 258 212 L 258 224 M 267 208 L 267 224 M 276 212 L 276 224" ${stroke('#c7a47c', 3.2)}/>`}
    <path d="M 132 248 Q 160 284 188 248" ${stroke(chain, 6)}/>
    <circle cx="160" cy="292" r="17" fill="${chain}" stroke="#b37a00" stroke-width="4"/>
    <path d="M 152 286 Q 160 274 168 286" fill="${trim === '#ffd447' ? '#22e6c9' : '#ff9a3c'}" stroke="#7a4a12" stroke-width="3"/>
    <path d="M 82 112 L 86 50 L 142 82 Z" fill="${orange}" stroke="${orangeDark}" stroke-width="4" stroke-linejoin="round"/>
    <path d="M 92 102 L 94 68 L 124 84 Z" fill="#ffc0b5"/>
    <path d="M 238 112 L 234 50 L 178 82 Z" fill="${orange}" stroke="${orangeDark}" stroke-width="4" stroke-linejoin="round"/>
    <path d="M 228 102 L 226 68 L 196 84 Z" fill="#ffc0b5"/>
    <ellipse cx="160" cy="145" rx="82" ry="73" fill="${orange}"/>
    <path d="M 142 80 L 146 101 M 160 74 L 160 99 M 178 80 L 174 101" ${stroke(stripe, 8)}/>
    <path d="M 95 141 L 111 146 M 96 157 L 112 156 M 225 141 L 209 146 M 224 157 L 208 156" ${stroke(stripe, 6)}/>
    <path d="M 250 172 L 284 162 M 251 186 L 287 188 M 249 200 L 280 212 M 70 172 L 36 162 M 69 186 L 33 188 M 71 200 L 40 212" ${stroke('#fff3df', 3.5)} opacity=".9"/>
    <ellipse cx="160" cy="181" rx="46" ry="30" fill="#fff3df"/>
    <ellipse cx="119" cy="178" rx="12" ry="7" fill="#ff7f96" opacity=".55"/>
    <ellipse cx="201" cy="178" rx="12" ry="7" fill="#ff7f96" opacity=".55"/>
    ${eyes}
    <path d="M 150 166 L 170 166 L 160 178 Z" fill="#ff6f91" stroke="#a83958" stroke-width="3" stroke-linejoin="round"/>
    ${mouth}
    ${boss
      ? `<path d="M 112 62 L 104 18 L 131 42 L 146 6 L 162 40 L 178 6 L 193 42 L 220 18 L 212 62 Z" fill="#ffd447" stroke="#b97900" stroke-width="4" stroke-linejoin="round"/>
         <rect x="112" y="56" width="100" height="19" rx="7" fill="#ffd447" stroke="#b97900" stroke-width="4"/>
         <circle cx="132" cy="65" r="5" fill="#ff4d6d"/><circle cx="160" cy="65" r="5" fill="#22e6c9"/><circle cx="188" cy="65" r="5" fill="#ff4d6d"/>
         <circle cx="148" cy="45" r="4" fill="#fff" opacity=".7"/>`
      : `<path d="M 82 146 Q 82 48 160 48 Q 238 48 238 146" ${stroke('#1b1630', 19)}/>
         <rect x="62" y="122" width="42" height="68" rx="17" fill="#1b1630"/>
         <rect x="68" y="130" width="28" height="52" rx="12" fill="#22e6c9"/>
         <circle cx="82" cy="156" r="10" fill="#1b1630" opacity=".55"/>
         <rect x="216" y="122" width="42" height="68" rx="17" fill="#1b1630"/>
         <rect x="224" y="130" width="28" height="52" rx="12" fill="#22e6c9"/>
         <circle cx="238" cy="156" r="10" fill="#1b1630" opacity=".55"/>`}
  </svg>`;
}

/* ============================== ДЯДЯ ТОЛЯ ============================== */
export function svgTolya() {
  const skin = '#e7b68e';
  const skinDark = '#c58e66';
  const suit = '#24476b';
  const suitDark = '#17324d';
  const orange = '#ff9f1c';
  const beard = '#5b3a26';
  return `<svg viewBox="0 0 320 440" class="char-svg" aria-hidden="true">
    <ellipse cx="160" cy="430" rx="114" ry="11" fill="rgba(0,0,0,.28)"/>
    <rect x="104" y="360" width="46" height="56" rx="14" fill="#1a2a40"/>
    <rect x="170" y="360" width="46" height="56" rx="14" fill="#1a2a40"/>
    <path d="M84 408 Q120 396 154 408 L156 432 L82 432 Q78 418 84 408 Z" fill="#26212c"/>
    <path d="M236 408 Q200 396 166 408 L164 432 L238 432 Q242 418 236 408 Z" fill="#26212c"/>
    <path d="M86 424 L154 424 M166 424 L234 424" ${stroke('#4a4050', 4)}/>
    <!-- левая рука -->
    <path d="M86 274 Q46 308 58 346" ${stroke(suit, 40)}/>
    <path d="M 45 322 Q 57 338 72 332" ${stroke(orange, 13)}/>
    <circle cx="61" cy="354" r="20" fill="${orange}"/>
    <path d="M 49 350 Q 61 360 73 349" ${stroke('#c56d00', 4)}/>
    <!-- торс -->
    <path d="M 82 248 Q 160 208 238 248 L 256 388 Q 160 420 64 388 Z" fill="${suit}"/>
    <path d="M 86 268 Q 160 238 234 268 L 230 288 Q 160 260 90 288 Z" fill="#cfd8e3"/>
    <path d="M 88 273 Q 160 244 232 273" ${stroke(orange, 7)}/>
    <path d="M 90 283 Q 160 254 230 283" ${stroke(orange, 7)}/>
    <path d="M 118 240 L 128 402 M 202 240 L 192 402" ${stroke(suitDark, 12)}/>
    <rect x="130" y="306" width="60" height="46" rx="9" fill="${suitDark}" stroke="#3c6690" stroke-width="4"/>
    <path d="M 143 338 L 173 316 M 143 316 L 173 338" ${stroke('#9fb7cf', 5)}/>
    <circle cx="156" cy="327" r="7" fill="#9fb7cf"/>
    <path d="M 160 250 L 160 394" ${stroke('#0e2238', 5)} opacity=".5"/>
    <!-- ремень -->
    <rect x="76" y="350" width="170" height="20" rx="6" fill="#3b2a22"/>
    <rect x="145" y="346" width="32" height="28" rx="6" fill="${orange}" stroke="#9c5c00" stroke-width="4"/>
    <rect x="155" y="354" width="12" height="12" rx="3" fill="#ffe9a8"/>
    <rect x="88" y="352" width="30" height="38" rx="7" fill="#59402f" stroke="#2e2018" stroke-width="4"/>
    <!-- правая рука с горелкой -->
    <path d="M 236 274 Q 288 286 282 238" ${stroke(suit, 40)}/>
    <g transform="translate(281 202) rotate(8)">
      <rect x="-9" y="-4" width="18" height="42" rx="7" fill="#3a2b2a"/>
      <rect x="-7" y="-24" width="14" height="22" rx="4" fill="#b8c4d4"/>
      <rect x="-10" y="-4" width="20" height="6" fill="${orange}"/>
      <path d="M 0 -28 L 5 -42 L 8 -34 L 18 -44 L 14 -30 L 24 -30 L 12 -22 L 0 -28 Z" fill="#ffd447" stroke="#ff7a1a" stroke-width="3" stroke-linejoin="round"/>
    </g>
    <path d="M 269 242 Q 282 254 296 240" ${stroke(orange, 13)}/>
    <circle cx="282" cy="240" r="20" fill="${orange}"/>
    <path d="M 270 236 Q 282 246 294 235" ${stroke('#c56d00', 4)}/>
    <g class="sparks">
      <path d="M 302 172 l 3 8 l 8 3 l -8 3 l -3 8 l -3 -8 l -8 -3 l 8 -3 Z" fill="#ffe066"/>
      <path d="M 294 146 l 2 6 l 6 2 l -6 2 l -2 6 l -2 -6 l -6 -2 l 6 -2 Z" fill="#ffb347"/>
      <path d="M 270 128 l 2 5 l 5 2 l -5 2 l -2 5 l -2 -5 l -5 -2 l 5 -2 Z" fill="#ff7a1a"/>
    </g>
    <!-- голова -->
    <rect x="142" y="208" width="36" height="34" rx="12" fill="${skinDark}"/>
    <circle cx="97" cy="160" r="14" fill="${skin}"/>
    <circle cx="223" cy="160" r="14" fill="${skin}"/>
    <ellipse cx="160" cy="158" rx="63" ry="71" fill="${skin}"/>
    <path d="M 98 164 Q 94 234 134 250 Q 160 263 186 250 Q 226 234 222 164 Q 212 212 186 220 Q 160 232 134 220 Q 108 212 98 164 Z" fill="${beard}"/>
    <path d="M 118 222 Q 122 238 136 242 M 202 222 Q 198 238 184 242 M 150 230 Q 155 246 160 248 Q 166 246 170 230" ${stroke('#7a5238', 4)}/>
    <!-- поднятая маска сварщика -->
    <path d="M 96 106 Q 92 42 160 40 Q 228 42 224 106 L 216 114 Q 160 92 104 114 Z" fill="#f6b93b" stroke="#b47a12" stroke-width="5" stroke-linejoin="round"/>
    <rect x="111" y="56" width="98" height="29" rx="12" fill="#16394d" stroke="#0c2535" stroke-width="5"/>
    <path d="M 124 65 Q 148 59 172 63" ${stroke('#7ee7ff', 5)} opacity=".65"/>
    <circle cx="105" cy="93" r="4.5" fill="#8f5a0a"/>
    <circle cx="215" cy="93" r="4.5" fill="#8f5a0a"/>
    ${humanEyes(134, 186, 157, { iris: '#3c6e92', brow: beard, eyeRx: 8, eyeRy: 10, browLift: 14 })}
    <path d="M 127 185 Q 145 174 160 183 Q 175 174 193 185 Q 179 197 160 190 Q 141 197 127 185 Z" fill="#6c452b"/>
    ${humanMouth(160, 196, 28, { ink: '#3a2418', lip: '#b6504e' })}
  </svg>`;
}

/* ============================== БАБУШКА ЗИНА ============================== */
export function svgZina() {
  const skin = '#f8cda8';
  const skinDark = '#dca27e';
  const dress = '#d94f6a';
  const scarf = '#a957e6';
  return `<svg viewBox="0 0 320 440" class="char-svg" aria-hidden="true">
    <ellipse cx="160" cy="430" rx="100" ry="11" fill="rgba(0,0,0,.28)"/>
    <g class="float-notes">
      <g transform="translate(56 138) rotate(-12)"><ellipse cx="0" cy="0" rx="9" ry="7" fill="#ffe066"/><rect x="7" y="-34" width="4" height="34" fill="#ffe066"/><path d="M 11 -34 Q 26 -28 24 -14 Q 20 -22 11 -24 Z" fill="#ffe066"/></g>
      <g transform="translate(266 182) rotate(10)"><ellipse cx="0" cy="0" rx="8" ry="6" fill="#7ef9ff"/><rect x="6" y="-30" width="4" height="30" fill="#7ef9ff"/><path d="M 10 -30 Q 24 -24 22 -12 Q 18 -19 10 -21 Z" fill="#7ef9ff"/></g>
    </g>
    <ellipse cx="124" cy="422" rx="30" ry="14" fill="#5c2538"/>
    <ellipse cx="196" cy="422" rx="30" ry="14" fill="#5c2538"/>
    <path d="M 96 420 L 152 420 M 168 420 L 224 420" ${stroke('#2e1220', 4)}/>
    <path d="M 96 262 Q 160 228 224 262 L 250 390 Q 160 424 70 390 Z" fill="${dress}"/>
    <g fill="#ffd166">
      <circle cx="92" cy="302" r="6"/><circle cx="228" cy="302" r="6"/><circle cx="84" cy="342" r="5"/><circle cx="236" cy="342" r="5"/>
      <circle cx="106" cy="372" r="6"/><circle cx="214" cy="372" r="6"/><circle cx="160" cy="400" r="5"/>
    </g>
    <!-- руки -->
    <path d="M 98 284 Q 56 310 74 350" ${stroke(dress, 32)}/>
    <path d="M 222 284 Q 264 310 246 350" ${stroke(dress, 32)}/>
    <!-- баян -->
    <path d="M 118 264 Q 104 286 102 308 M 202 264 Q 216 286 218 308" ${stroke('#6b3a1e', 8)}/>
    <rect x="130" y="300" width="60" height="82" rx="4" fill="#f5c84c" stroke="#a87912" stroke-width="4"/>
    <path d="M 140 300 L 140 382 M 150 300 L 150 382 M 160 300 L 160 382 M 170 300 L 170 382 M 180 300 L 180 382" ${stroke('#a87912', 4)}/>
    <rect x="64" y="286" width="72" height="96" rx="14" fill="#c92a3f" stroke="#7d1325" stroke-width="5"/>
    <rect x="184" y="286" width="72" height="96" rx="14" fill="#c92a3f" stroke="#7d1325" stroke-width="5"/>
    <circle cx="84" cy="310" r="10" fill="#ffd166" opacity=".85"/>
    <path d="M 74 350 Q 96 338 118 350" ${stroke('#ffd166', 5)}/>
    <g fill="#fff8e1" stroke="#b48a2e" stroke-width="2.5">
      <circle cx="200" cy="304" r="5"/><circle cx="214" cy="304" r="5"/><circle cx="228" cy="304" r="5"/>
      <circle cx="207" cy="318" r="5"/><circle cx="221" cy="318" r="5"/><circle cx="235" cy="318" r="5"/>
      <circle cx="200" cy="332" r="5"/><circle cx="214" cy="332" r="5"/><circle cx="228" cy="332" r="5"/>
    </g>
    <g fill="#3a1a1a">
      <circle cx="207" cy="325" r="3.5"/><circle cx="221" cy="325" r="3.5"/><circle cx="207" cy="339" r="3.5"/><circle cx="221" cy="339" r="3.5"/>
    </g>
    <circle cx="74" cy="354" r="16" fill="${skin}"/>
    <circle cx="246" cy="354" r="16" fill="${skin}"/>
    <path d="M 68 352 Q 74 360 82 352 M 238 352 Q 246 360 252 352" ${stroke(skinDark, 3.5)}/>
    <path d="M 108 390 Q 140 402 160 396 Q 190 402 214 388" ${stroke('#ffe8c2', 6)} opacity=".8"/>
    <!-- голова и платок -->
    <path d="M 84 170 Q 74 86 160 70 Q 246 86 236 170 Q 240 200 222 214 Q 214 160 204 132 Q 180 118 160 118 Q 140 118 116 132 Q 106 160 98 214 Q 80 200 84 170 Z" fill="${scarf}"/>
    <g fill="#ffd166" opacity=".92">
      <circle cx="106" cy="124" r="5"/><circle cx="130" cy="94" r="5"/><circle cx="160" cy="84" r="5"/><circle cx="190" cy="94" r="5"/>
      <circle cx="214" cy="124" r="5"/><circle cx="96" cy="164" r="4.5"/><circle cx="224" cy="164" r="4.5"/>
    </g>
    <ellipse cx="160" cy="166" rx="54" ry="57" fill="${skin}"/>
    <path d="M 140 122 Q 152 112 170 120" ${stroke('#ded8ef', 6)}/>
    <ellipse cx="122" cy="184" rx="13" ry="8" fill="#ff7f8e" opacity=".5"/>
    <ellipse cx="198" cy="184" rx="13" ry="8" fill="#ff7f8e" opacity=".5"/>
    ${humanEyes(134, 186, 162, { iris: '#5d6f43', brow: '#5b3a26', eyeRx: 7, eyeRy: 8.5, browLift: 12 })}
    <path d="M 155 168 Q 160 176 167 168" ${stroke(skinDark, 3.5)}/>
    ${humanMouth(160, 196, 22, { ink: '#8a2d42', lip: '#d9536d' })}
    <!-- очки -->
    <circle cx="134" cy="162" r="21" fill="rgba(255,255,255,.18)" stroke="#6b3a1e" stroke-width="4"/>
    <circle cx="186" cy="162" r="21" fill="rgba(255,255,255,.18)" stroke="#6b3a1e" stroke-width="4"/>
    <path d="M 155 160 L 165 160 M 113 158 L 102 152 M 207 158 L 218 152" ${stroke('#6b3a1e', 4)}/>
    <!-- узел платка -->
    <path d="M 148 222 Q 130 244 112 238 Q 130 226 136 212 Z" fill="#8f3fd0"/>
    <path d="M 172 222 Q 190 246 208 240 Q 196 224 184 212 Z" fill="#8f3fd0"/>
    <circle cx="160" cy="222" r="12" fill="#7a2cbb"/>
    <circle cx="160" cy="222" r="4" fill="#ffd166"/>
  </svg>`;
}

/* ============================== КСЕНОН ============================== */
export function svgXenon() {
  const suit = '#5a3df0';
  const suitDark = '#3822a8';
  const skin = '#63e36c';
  const ink = '#14231f';
  const eye = (cx) => `<ellipse cx="${cx}" cy="156" rx="14" ry="21" fill="${ink}" transform="rotate(${cx < 160 ? -14 : 14} ${cx} 156)"/>
    <circle cx="${cx - 5}" cy="147" r="5" fill="#fff"/>
    <circle cx="${cx + 5}" cy="164" r="2.5" fill="#a8ffe8"/>`;
  const eyes = emoBlock(
    `${eye(132)}${eye(188)}
     <path d="M 150 126 Q 160 133 170 126" ${stroke('#2e7a3e', 4)}/>`,
    `<path d="M 117 160 Q 132 140 147 160" ${stroke(ink, 7)}/>
     <path d="M 173 160 Q 188 140 203 160" ${stroke(ink, 7)}/>
     <ellipse cx="160" cy="124" rx="12" ry="9" fill="#fff"/><circle cx="160" cy="124" r="5.5" fill="#ffd166"/><circle cx="160" cy="124" r="2.5" fill="${ink}"/>`,
    `<ellipse cx="133" cy="157" rx="13" ry="17" fill="#fff"/><circle cx="136" cy="158" r="6" fill="${ink}"/>
     <ellipse cx="187" cy="157" rx="13" ry="17" fill="#fff"/><circle cx="184" cy="158" r="6" fill="${ink}"/>
     <path d="M 118 136 L 148 146" ${stroke('#1d5c35', 7)}/><path d="M 202 136 L 172 146" ${stroke('#1d5c35', 7)}/>
     <path d="M 150 124 Q 160 134 170 124 Q 160 118 150 124 Z" fill="#fff" stroke="#1d5c35" stroke-width="4"/>
     <path d="M 222 118 Q 230 132 222 140 Q 214 132 222 118 Z" fill="#9ee8ff" stroke="#4b9bc2" stroke-width="3"/>`,
    `<path d="M 121 147 L 143 167 M 143 147 L 121 167" ${stroke(ink, 6.5)}/>
     <path d="M 177 147 L 199 167 M 199 147 L 177 167" ${stroke(ink, 6.5)}/>
     <path d="M 152 117 L 168 131 M 168 117 L 152 131" ${stroke('#2e7a3e', 5)}/>`
  );
  const mouth = emoBlock(
    `<path d="M 140 190 Q 160 204 180 190" ${stroke('#1e5a33', 5)}/>`,
    `<path d="M 136 188 Q 160 198 184 188 Q 178 221 160 221 Q 142 221 136 188 Z" fill="#173326"/>
     <path d="M 146 209 Q 160 198 174 209 Q 160 226 146 209 Z" fill="#ff7f96"/>`,
    `<path d="M 138 198 Q 149 190 160 198 T 182 198" ${stroke('#1e5a33', 5.5)}/>`,
    `<ellipse cx="160" cy="197" rx="11" ry="13" fill="#173326"/>
     <path d="M 153 200 Q 160 194 167 200 Q 166 220 160 222 Q 154 220 153 200 Z" fill="#ff7f96"/>`
  );
  return `<svg viewBox="0 0 320 440" class="char-svg" aria-hidden="true">
    <ellipse cx="160" cy="428" rx="104" ry="11" fill="rgba(0,0,0,.28)"/>
    <rect x="120" y="372" width="36" height="48" rx="14" fill="#2fa7a5"/>
    <rect x="164" y="372" width="36" height="48" rx="14" fill="#2fa7a5"/>
    <path d="M 108 414 Q 126 402 146 414 L 148 430 L 106 430 Q 102 420 108 414 Z" fill="#1d6f7e"/>
    <path d="M 212 414 Q 194 402 174 414 L 172 430 L 214 430 Q 218 420 212 414 Z" fill="#1d6f7e"/>
    <path d="M 86 260 Q 44 292 54 334 Q 60 358 90 356" ${stroke(suit, 28)}/>
    <circle cx="93" cy="356" r="17" fill="${skin}"/>
    <path d="M 84 350 Q 94 360 104 350 M 86 358 Q 94 366 102 358" ${stroke('#2e7a3e', 3.5)}/>
    <path d="M 92 256 Q 160 222 228 256 L 240 380 Q 160 408 80 380 Z" fill="${suit}"/>
    <path d="M 110 262 Q 100 320 104 380 M 210 262 Q 220 320 216 380" ${stroke(suitDark, 7)} opacity=".65"/>
    <rect x="88" y="342" width="144" height="20" rx="9" fill="#251a5c"/>
    <rect x="144" y="338" width="32" height="28" rx="8" fill="#22e6c9" stroke="#0e6b78" stroke-width="4"/>
    <circle cx="160" cy="292" r="21" fill="#ff5fa2" stroke="#ffd166" stroke-width="4"/>
    <ellipse cx="160" cy="292" rx="34" ry="10" fill="none" stroke="#ffd166" stroke-width="4" transform="rotate(-18 160 292)"/>
    <g fill="#7ef9ff"><circle cx="108" cy="300" r="4"/><circle cx="212" cy="318" r="3"/><circle cx="116" cy="280" r="2.5"/><circle cx="204" cy="276" r="3.5"/></g>
    <path d="M 90 274 Q 66 308 86 350" ${stroke(suit, 28)}/>
    <circle cx="90" cy="354" r="17" fill="${skin}"/>
    <path d="M 82 349 Q 90 358 99 349" ${stroke('#2e7a3e', 3.5)}/>
    <!-- бластер -->
    <g transform="translate(280 200) rotate(10)">
      <rect x="-12" y="-14" width="24" height="40" rx="10" fill="#ff5fa2" stroke="#9c1b5e" stroke-width="4"/>
      <rect x="-6" y="-32" width="12" height="22" rx="5" fill="#ffd166" stroke="#9c6c00" stroke-width="4"/>
      <circle cx="0" cy="-37" r="7" fill="#7ef9ff" stroke="#1b8ea3" stroke-width="3"/>
      <rect x="-10" y="8" width="20" height="7" rx="3" fill="#22e6c9"/>
    </g>
    <circle cx="275" cy="244" r="18" fill="${skin}"/>
    <path d="M 266 238 Q 275 248 286 238 M 266 247 Q 275 255 285 246" ${stroke('#2e7a3e', 3.5)}/>
    <!-- шея и голова -->
    <ellipse cx="160" cy="250" rx="76" ry="20" fill="#d8f7ff" stroke="#63d9ff" stroke-width="5"/>
    <rect x="144" y="214" width="32" height="34" rx="12" fill="#3fae55"/>
    <path d="M 128 98 Q 110 62 106 32" ${stroke('#3fae55', 9)}/>
    <circle cx="105" cy="27" r="10" fill="#ffd166" stroke="#a86a00" stroke-width="3"/>
    <path d="M 192 98 Q 210 62 214 32" ${stroke('#3fae55', 9)}/>
    <circle cx="215" cy="27" r="10" fill="#ff5fa2" stroke="#9c1b5e" stroke-width="3"/>
    <ellipse cx="160" cy="156" rx="61" ry="68" fill="${skin}"/>
    <ellipse cx="120" cy="182" rx="10" ry="7" fill="#3fb35a" opacity=".55"/>
    <ellipse cx="200" cy="182" rx="10" ry="7" fill="#3fb35a" opacity=".55"/>
    ${eyes}
    ${mouth}
    <!-- пузырь шлема -->
    <circle cx="160" cy="152" r="94" fill="rgba(190,245,255,.13)" stroke="rgba(255,255,255,.6)" stroke-width="5"/>
    <path d="M 90 124 Q 100 86 136 72" ${stroke('rgba(255,255,255,.65)', 8)}/>
    <circle cx="222" cy="100" r="6" fill="rgba(255,255,255,.55)"/>
    <path d="M 88 252 Q 160 214 232 252" ${stroke('#63d9ff', 6)}/>
    <g fill="#ffe066">
      <path d="M 36 116 l 3 8 l 8 3 l -8 3 l -3 8 l -3 -8 l -8 -3 l 8 -3 Z"/>
      <path d="M 292 92 l 2 6 l 6 2 l -6 2 l -2 6 l -2 -6 l -6 -2 l 6 -2 Z"/>
    </g>
  </svg>`;
}

/* ============================== ГОСТИ ФЕСТИВАЛЯ ============================== */
const HATS = {
  none: () => '',
  cap: ({ accent, hair }) => `<path d="M96 132 Q98 84 160 80 Q222 84 224 132 Z" fill="${accent}" stroke="rgba(0,0,0,.25)" stroke-width="4"/>
    <path d="M222 126 Q264 126 274 144 Q238 152 218 142 Z" fill="${accent}" stroke="rgba(0,0,0,.25)" stroke-width="4"/>
    <circle cx="160" cy="86" r="7" fill="#fff" opacity=".7"/>`,
  chef: ({ accent }) => `<rect x="114" y="56" width="92" height="44" rx="8" fill="#fff" stroke="#cfd8e3" stroke-width="4"/>
    <path d="M114 62 Q94 36 122 28 Q134 12 160 22 Q186 12 198 28 Q226 36 206 62 Z" fill="#fff" stroke="#cfd8e3" stroke-width="4"/>
    <rect x="140" y="70" width="40" height="10" rx="5" fill="${accent}"/>`,
  helmet: ({ accent }) => `<path d="M92 146 Q92 74 160 72 Q228 74 228 146 Z" fill="${accent}" stroke="#b8860b" stroke-width="5"/>
    <rect x="94" y="128" width="132" height="16" rx="8" fill="#8a5a00"/>
    <path d="M160 74 L160 128" stroke="#8a5a00" stroke-width="5"/><circle cx="160" cy="104" r="11" fill="#fff" opacity=".8"/>`,
  headband: ({ accent }) => `<path d="M98 120 Q160 100 222 120 L220 136 Q160 116 100 136 Z" fill="${accent}"/>
    <path d="M222 124 L252 112 L246 132 L258 142 L226 138 Z" fill="${accent}"/>`,
  scarf: ({ accent }) => `<path d="M82 172 Q74 82 160 66 Q246 82 238 172 Q240 202 222 216 Q214 160 204 130 Q180 116 160 116 Q140 116 116 130 Q106 160 98 216 Q80 202 82 172 Z" fill="${accent}"/>
    <g fill="#ffd166"><circle cx="108" cy="122" r="5"/><circle cx="130" cy="92" r="5"/><circle cx="160" cy="80" r="5"/><circle cx="190" cy="92" r="5"/><circle cx="212" cy="122" r="5"/></g>`,
  crown: () => `<path d="M112 66 L104 20 L131 44 L146 8 L162 42 L178 8 L193 44 L220 20 L212 66 Z" fill="#ffd447" stroke="#b97900" stroke-width="4" stroke-linejoin="round"/>
    <rect x="112" y="58" width="100" height="18" rx="6" fill="#ffd447" stroke="#b97900" stroke-width="4"/>
    <circle cx="132" cy="67" r="5" fill="#ff4d6d"/><circle cx="160" cy="67" r="5" fill="#22e6c9"/><circle cx="188" cy="67" r="5" fill="#ff4d6d"/>`,
  tiara: () => `<path d="M112 90 L126 52 L160 74 L194 52 L208 90 Z" fill="#ffd447" stroke="#b97900" stroke-width="4" stroke-linejoin="round"/>
    <circle cx="160" cy="70" r="7" fill="#ff5fa2"/><circle cx="132" cy="74" r="5" fill="#22e6c9"/><circle cx="188" cy="74" r="5" fill="#22e6c9"/>`,
  tophat: ({ accent }) => `<path d="M118 84 L112 18 Q160 8 208 18 L202 84 Z" fill="#1b1630"/>
    <rect x="92" y="78" width="136" height="14" rx="7" fill="#1b1630"/>
    <rect x="118" y="58" width="84" height="10" fill="${accent}"/>`,
  ushanka: ({ accent }) => `<path d="M98 118 Q94 64 160 60 Q226 64 222 118 Z" fill="#6b4a2e"/>
    <rect x="94" y="110" width="132" height="24" rx="12" fill="#8a623c"/>
    <path d="M96 118 Q82 138 96 156 L114 150 L112 112 Z" fill="#8a623c"/>
    <path d="M224 118 Q238 138 224 156 L206 150 L208 112 Z" fill="#8a623c"/>
    <circle cx="160" cy="96" r="12" fill="${accent}" stroke="#b97900" stroke-width="3"/>`,
  beanie: ({ accent, top }) => `<path d="M98 130 Q96 58 160 54 Q224 58 222 130 Z" fill="${accent}"/>
    <rect x="94" y="116" width="132" height="22" rx="10" fill="${top}"/>
    <circle cx="160" cy="50" r="12" fill="${top}"/>`,
  hood: ({ accent }) => `<path d="M76 172 Q70 44 160 40 Q250 44 244 172 L220 162 Q218 100 160 96 Q102 100 100 162 Z" fill="${accent}"/>
    <path d="M100 160 Q160 140 220 160" fill="none" stroke="rgba(0,0,0,.25)" stroke-width="5"/>`,
  visor: ({ accent }) => `<rect x="134" y="58" width="52" height="30" rx="9" fill="${accent}" stroke="#5a6678" stroke-width="4"/>
    <rect x="153" y="32" width="14" height="28" rx="6" fill="#9aa7b8"/><circle cx="160" cy="30" r="9" fill="#ff5fa2"/>
    <rect x="86" y="132" width="148" height="36" rx="17" fill="#22e6c9" stroke="#0c5d6e" stroke-width="5"/>
    <rect x="102" y="142" width="44" height="9" rx="4" fill="#fff" opacity=".65"/>`,
  crest: ({ accent }) => `<path d="M136 88 Q128 40 158 26 Q150 50 160 60 Q176 32 198 28 Q184 54 186 84 Z" fill="${accent}"/>`,
  conductor: ({ accent }) => `<path d="M96 132 Q100 78 160 76 Q220 78 224 132 Z" fill="${accent}" stroke="rgba(0,0,0,.25)" stroke-width="4"/>
    <path d="M96 124 Q160 142 224 124 L224 142 Q160 160 96 142 Z" fill="#1b1630"/>
    <path d="M218 128 Q262 132 270 150 Q234 154 214 144 Z" fill="#1b1630"/>
    <circle cx="160" cy="86" r="8" fill="#ffd447" stroke="#b97900" stroke-width="3"/>`,
  banya: ({ accent }) => `<path d="M96 132 Q96 72 160 68 Q224 72 224 132 Z" fill="#f4f7ff" stroke="#b9c4d6" stroke-width="4"/>
    <rect x="94" y="116" width="132" height="22" rx="10" fill="#e6edf7" stroke="#b9c4d6" stroke-width="3"/>`,
  strawhat: ({ accent }) => `<path d="M66 120 L160 40 L254 120 Q160 146 66 120 Z" fill="#e8c45f" stroke="#a87912" stroke-width="4" stroke-linejoin="round"/>
    <path d="M118 96 Q160 108 202 96" fill="none" stroke="#c99400" stroke-width="4"/>`,
};

const PROPS = {
  none: () => '',
  broom: () => `<g transform="translate(262 288) rotate(16)"><rect x="-4" y="-150" width="8" height="150" rx="4" fill="#b47a35"/><path d="M-20 0 Q0 -14 20 0 L28 48 Q0 60 -28 48 Z" fill="#e8c45f" stroke="#a87912" stroke-width="4"/><path d="M-10 8 L-12 42 M0 6 L0 46 M10 8 L12 42" stroke="#a87912" stroke-width="3"/></g>`,
  wheel: () => `<g transform="translate(258 292)"><circle cx="0" cy="0" r="36" fill="none" stroke="#2b2b3a" stroke-width="8"/><circle cx="0" cy="0" r="6" fill="#ffd447"/><path d="M0 -34 L0 34 M-34 0 L34 0 M-24 -24 L24 24 M24 -24 L-24 24" stroke="rgba(255,255,255,.55)" stroke-width="3"/><rect x="-58" y="-10" width="44" height="8" rx="4" fill="#ff5fa2"/></g>`,
  whisk: () => `<g transform="translate(264 280) rotate(14)"><rect x="-5" y="-26" width="10" height="48" rx="5" fill="#3a2b2a"/><path d="M-14 18 Q-20 54 0 62 Q20 54 14 18 M-8 20 Q-10 48 0 54 Q10 48 8 20" fill="none" stroke="#cfd8e3" stroke-width="5"/></g>`,
  mic: () => `<g transform="translate(264 280) rotate(-10)"><rect x="-8" y="-6" width="16" height="48" rx="8" fill="#241a33"/><circle cx="0" cy="-28" r="21" fill="#dfe7f2" stroke="#7a879c" stroke-width="4"/><path d="M-13 -32 L13 -32 M-15 -23 L15 -23" stroke="#8b98ad" stroke-width="2.5"/><rect x="-8" y="12" width="16" height="5" fill="#ffd447"/></g>`,
  ball: () => `<circle cx="266" cy="296" r="36" fill="rgba(160,220,255,.35)" stroke="#bfe9ff" stroke-width="5"/><circle cx="256" cy="284" r="10" fill="rgba(255,255,255,.55)"/><path d="M244 316 Q266 298 284 310 Q272 332 244 316 Z" fill="rgba(255,95,162,.45)"/>`,
  claw: () => `<g transform="translate(264 276) rotate(8)"><rect x="-10" y="-64" width="20" height="64" rx="8" fill="#9aa7b8" stroke="#5a6678" stroke-width="4"/><path d="M-22 0 Q-32 28 -8 38 L0 22 M22 0 Q32 28 8 38 L0 22" fill="none" stroke="#c9d4e2" stroke-width="7" stroke-linecap="round"/></g>`,
  sax: () => `<g transform="translate(258 268) rotate(12)"><path d="M0 -70 L0 0 Q0 46 34 46 Q52 46 52 28 L52 18" fill="none" stroke="#ffd447" stroke-width="16" stroke-linecap="round"/><path d="M-10 -74 L10 -74" stroke="#ffd447" stroke-width="11" stroke-linecap="round"/><circle cx="52" cy="16" r="12" fill="#e8b21a"/><circle cx="42" cy="-10" r="4" fill="#3a2b2a"/><circle cx="30" cy="10" r="4" fill="#3a2b2a"/></g>`,
  rod: () => `<g transform="translate(250 300) rotate(-32)"><rect x="-4" y="-190" width="8" height="190" rx="4" fill="#7a5238"/><path d="M0 0 Q40 -16 54 20" fill="none" stroke="rgba(255,255,255,.75)" stroke-width="2.5"/><circle cx="54" cy="20" r="5" fill="#ffd447"/></g>`,
  sticks: () => `<g transform="translate(264 282)"><rect x="-34" y="-70" width="10" height="100" rx="5" fill="#f2d093" stroke="#b47a35" stroke-width="3" transform="rotate(-20)"/><rect x="14" y="-70" width="10" height="100" rx="5" fill="#f2d093" stroke="#b47a35" stroke-width="3" transform="rotate(20)"/></g>`,
  bottles: () => `<g transform="translate(262 278)"><rect x="-24" y="-66" width="20" height="64" rx="7" fill="#7ee7ff" stroke="#1b8ea3" stroke-width="4"/><rect x="-20" y="-84" width="12" height="22" rx="4" fill="#7ee7ff"/><rect x="8" y="-48" width="26" height="46" rx="8" fill="#ff5fa2" stroke="#9c1b5e" stroke-width="4"/><rect x="14" y="-64" width="14" height="18" rx="4" fill="#ffd447"/></g>`,
  fan: () => `<g transform="translate(252 284) rotate(10)"><path d="M0 0 L-44 -58 Q-10 -80 22 -60 Q44 -82 64 -46 Z" fill="#ffe8f0" stroke="#d94f6a" stroke-width="4"/><path d="M0 0 L-44 -58 M0 0 L22 -60 M0 0 L64 -46" stroke="#d94f6a" stroke-width="3"/><circle cx="0" cy="0" r="8" fill="#d94f6a"/></g>`,
  whistle: () => `<g transform="translate(264 280) rotate(8)"><rect x="-10" y="-8" width="38" height="20" rx="10" fill="#ffd447" stroke="#b97900" stroke-width="4"/><circle cx="0" cy="2" r="11" fill="#f4f7ff" stroke="#b97900" stroke-width="4"/><path d="M26 -14 L44 -24" stroke="#b97900" stroke-width="5"/></g>`,
  flask: () => `<g transform="translate(262 278) rotate(8)"><path d="M-8 -34 L-8 -10 L-28 34 Q-30 48 -14 50 L14 50 Q30 48 28 34 L8 -10 L8 -34 Z" fill="rgba(180,255,130,.6)" stroke="#bfe9ff" stroke-width="4"/><rect x="-11" y="-44" width="22" height="12" rx="4" fill="#dfe7f2" stroke="#7a879c" stroke-width="3"/><circle cx="-4" cy="26" r="5" fill="#c8ff6b"/><circle cx="8" cy="12" r="3.5" fill="#c8ff6b"/></g>`,
  gold: () => `<g transform="translate(258 278) rotate(14)"><rect x="-24" y="-52" width="48" height="98" rx="20" fill="#ffe6a0" stroke="#d9a400" stroke-width="5"/><path d="M-14 -30 Q0 -20 14 -30 M-14 -10 Q0 0 14 -10 M-14 10 Q0 20 14 10" fill="none" stroke="#f0c050" stroke-width="4"/><path d="M-22 -50 Q-28 -70 -10 -66 Q-6 -82 8 -70 Q18 -80 24 -64 L22 -46 Z" fill="#9be36a" stroke="#4c9835" stroke-width="3"/><circle cx="6" cy="-62" r="7" fill="#ff5454"/><path d="M22 46 L34 66 M-22 46 L-34 66" stroke="#ffd447" stroke-width="6" stroke-linecap="round"/></g>`,
  baton: () => `<g transform="translate(262 280) rotate(-24)"><rect x="-4" y="-86" width="8" height="104" rx="4" fill="#f2f6ff" stroke="#9aa7b8" stroke-width="3"/><circle cx="0" cy="-88" r="7" fill="#ffd447" stroke="#b97900" stroke-width="2.5"/><rect x="-6" y="12" width="12" height="16" rx="4" fill="#1b1630"/></g>`,
  cheese: () => `<g transform="translate(258 286) rotate(-8)"><path d="M-34 -6 L6 -40 L42 -10 L38 24 L-30 30 Z" fill="#ffe066" stroke="#c99400" stroke-width="4" stroke-linejoin="round"/><path d="M-34 -6 L6 -40 L42 -10 Z" fill="#fff0a8" stroke="#c99400" stroke-width="3"/><ellipse cx="2" cy="2" rx="8" ry="6" fill="#e0a800" opacity=".55"/><ellipse cx="24" cy="6" rx="5" ry="4" fill="#e0a800" opacity=".55"/><ellipse cx="-14" cy="12" rx="5" ry="4" fill="#e0a800" opacity=".55"/></g>`,
  lantern: () => `<g transform="translate(260 270) rotate(8)"><path d="M0 -70 L0 -38" stroke="#b97900" stroke-width="5"/><path d="M-30 -38 L30 -38 L24 6 L-24 6 Z" fill="#ffe9a0" stroke="#b97900" stroke-width="5" stroke-linejoin="round"/><path d="M-16 -30 L-12 -2 M0 -30 L0 -2 M16 -30 L12 -2" stroke="#ffb347" stroke-width="4" opacity=".8"/><circle cx="0" cy="-24" r="46" fill="#ffcf4f" opacity=".16"/></g>`,
  venik: () => `<g transform="translate(262 286) rotate(18)"><rect x="-4" y="-24" width="8" height="42" rx="4" fill="#a87912"/><path d="M-22 14 Q0 2 22 14 L30 62 Q0 74 -30 62 Z" fill="#8fce5a" stroke="#4f8a2e" stroke-width="4"/><path d="M-10 20 L-14 56 M0 18 L0 60 M10 20 L14 56" stroke="#4f8a2e" stroke-width="3"/></g>`,
  paperLantern: () => `<g transform="translate(262 276)"><path d="M0 -78 L0 -46" stroke="#b97900" stroke-width="4"/><ellipse cx="0" cy="-10" rx="32" ry="38" fill="#ff8a5a" stroke="#b97900" stroke-width="4"/><ellipse cx="0" cy="-10" rx="18" ry="38" fill="none" stroke="#ffd28a" stroke-width="3" opacity=".8"/><rect x="-12" y="-50" width="24" height="9" rx="4" fill="#b97900"/><rect x="-12" y="24" width="24" height="9" rx="4" fill="#b97900"/><circle cx="0" cy="-10" r="58" fill="#ffb347" opacity=".16"/><path d="M0 33 L0 50 M-6 40 L6 40" stroke="#ffd447" stroke-width="3" stroke-linecap="round"/></g>`,
};

function svgGuest(c) {
  const skin = c.skin || '#f2c29a';
  const skinDark = c.skinDark || '#d49a6e';
  const hair = c.hair || '#3b251c';
  const top = c.top || '#4a6cf0';
  const topDark = c.topDark || '#2c49b8';
  const accent = c.accent || '#ffd447';
  const iris = c.iris || '#4d7d56';
  const hatSvg = (HATS[c.hat] || HATS.none)({ accent, hair, top, skin });
  const propSvg = (PROPS[c.prop] || PROPS.none)({ accent, skin });
  return `<svg viewBox="0 0 320 440" class="char-svg" aria-hidden="true">
    <ellipse cx="160" cy="428" rx="106" ry="12" fill="rgba(0,0,0,.28)"/>
    <rect x="112" y="352" width="38" height="64" rx="15" fill="${topDark}"/>
    <rect x="170" y="352" width="38" height="64" rx="15" fill="${topDark}"/>
    <path d="M107 410 Q128 398 151 410 L153 428 L105 428 Q101 418 107 410 Z" fill="${accent}"/>
    <path d="M213 410 Q192 398 169 410 L167 428 L215 428 Q219 418 213 410 Z" fill="${accent}"/>
    <path d="M108 422 L152 422 M168 422 L212 422" ${stroke('rgba(0,0,0,.25)', 4)}/>
    <path d="M96 268 Q58 300 70 340" ${stroke(topDark, 34)}/>
    <circle cx="71" cy="346" r="17" fill="${skin}"/>
    <path d="M96 246 Q160 214 224 246 L238 364 Q160 392 82 364 Z" fill="${top}"/>
    <path d="M160 238 L160 380" ${stroke(topDark, 5)} opacity=".4"/>
    <path d="M92 326 Q160 346 228 326 L232 350 Q160 376 88 350 Z" fill="${topDark}" opacity=".7"/>
    <path d="M120 248 Q160 226 200 248 L193 264 Q160 250 127 264 Z" fill="#fff" opacity=".25"/>
    ${c.torso || ''}
    <path d="M224 268 Q262 292 250 326" ${stroke(topDark, 34)}/>
    ${propSvg}
    <circle cx="250" cy="332" r="17" fill="${skin}"/>
    <rect x="144" y="208" width="32" height="32" rx="12" fill="${skinDark}"/>
    <circle cx="96" cy="158" r="13" fill="${skin}"/>
    <circle cx="224" cy="158" r="13" fill="${skin}"/>
    ${c.ears || ''}
    <ellipse cx="160" cy="155" rx="64" ry="70" fill="${skin}"/>
    ${c.headBack || `<path d="M96 150 Q88 82 160 70 Q232 82 224 150 Q214 108 190 104 Q176 92 160 102 Q144 92 130 104 Q106 108 96 150 Z" fill="${hair}"/>`}
    ${hatSvg}
    <ellipse cx="120" cy="178" rx="12" ry="7" fill="#ff8c8c" opacity=".4"/>
    <ellipse cx="200" cy="178" rx="12" ry="7" fill="#ff8c8c" opacity=".4"/>
    ${humanEyes(135, 185, 151, { iris, brow: hair })}
    ${humanMouth(160, 192, 24)}
    ${c.extra || ''}
    ${c.front || ''}
  </svg>`;
}

const GUESTS = {
  fedor: { skin: '#e8b88f', skinDark: '#c9946a', hair: '#8f979f', top: '#4a5a78', topDark: '#2c3852', accent: '#f2b632', iris: '#4d6a8a', hat: 'cap', prop: 'broom',
    extra: `<path d="M130 192 Q146 180 160 188 Q174 180 190 192 Q174 203 160 196 Q146 203 130 192 Z" fill="#c9d1da"/>` },
  rosa: { skin: '#f7c7a4', skinDark: '#d99e78', hair: '#e0457b', top: '#ff5fa2', topDark: '#b32764', accent: '#22e6c9', iris: '#2f8f9a', hat: 'helmet', prop: 'wheel',
    front: `<path d="M214 108 Q254 122 246 174 Q232 144 216 140 Z" fill="#e0457b"/><ellipse cx="114" cy="180" rx="12" ry="7" fill="#ff8c8c" opacity=".35"/>` },
  sansan: { skin: '#f0b98d', skinDark: '#cf9566', hair: '#4a3325', top: '#e8503a', topDark: '#9c2b1c', accent: '#ffd447', iris: '#6a452b', hat: 'chef', prop: 'whisk',
    torso: `<path d="M120 340 Q160 366 200 340 L206 366 Q160 390 114 366 Z" fill="#fff" opacity=".85"/>`,
    extra: `<path d="M132 190 Q146 178 160 188 Q174 178 188 190 Q174 204 160 196 Q146 204 132 190 Z" fill="#4a3325"/>` },
  kesha: { skin: '#5fd06d', skinDark: '#3aa64e', hair: '#2f8f3f', top: '#ffb000', topDark: '#c47a00', accent: '#ff5454', iris: '#1d3b2a', hat: 'crest', prop: 'mic',
    extra: `<path d="M138 182 Q160 166 182 182 Q178 206 160 210 Q142 206 138 182 Z" fill="#ff9f1c" stroke="#c56d00" stroke-width="4"/><path d="M84 280 Q58 306 76 344 M236 280 Q262 306 244 344" ${stroke('#3aa64e', 22)}/>` },
  gyuzel: { skin: '#d9a17a', skinDark: '#b57c56', hair: '#2a1b2e', top: '#8a3fd0', topDark: '#5a2396', accent: '#ff7eb6', iris: '#5a3a7a', hat: 'scarf', prop: 'ball',
    extra: `<circle cx="100" cy="176" r="7" fill="#ffd447"/><circle cx="220" cy="176" r="7" fill="#ffd447"/><path d="M160 104 l 4 9 l 9 4 l -9 4 l -4 9 l -4 -9 l -9 -4 l 9 -4 Z" fill="#ffe066"/>` },
  shaverma3000: { skin: '#c9d4e2', skinDark: '#95a3b8', hair: '#5a6678', top: '#3d5a80', topDark: '#22384f', accent: '#22e6c9', iris: '#22e6c9', hat: 'visor', prop: 'claw',
    torso: `<rect x="124" y="274" width="72" height="34" rx="8" fill="#0d2233" stroke="#22e6c9" stroke-width="4"/><circle cx="142" cy="291" r="5" fill="#ff5fa2"/><circle cx="160" cy="291" r="5" fill="#ffd447"/><circle cx="178" cy="291" r="5" fill="#7dff4f"/>` },
  gosha: { skin: '#f2b58a', skinDark: '#cf8f62', hair: '#3b251c', top: '#c92a3f', topDark: '#7d1325', accent: '#ffd447', iris: '#3c6e92', hat: 'helmet', prop: 'sax',
    torso: `<path d="M112 268 Q160 288 208 268 L212 290 Q160 312 108 290 Z" fill="#ffe066" opacity=".85"/>`,
    extra: `<path d="M132 190 Q146 178 160 188 Q174 178 188 190 Q174 204 160 196 Q146 204 132 190 Z" fill="#3b251c"/>` },
  snezhana: { skin: '#f9cfae', skinDark: '#d9a480', hair: '#f7e36b', top: '#d94f9a', topDark: '#8f2464', accent: '#7ef9ff', iris: '#3c6ea3', hat: 'tiara', prop: 'mic',
    headBack: `<path d="M96 160 Q86 78 160 68 Q238 76 224 160 Q240 220 218 252 Q206 196 206 150 Q190 112 160 108 Q130 112 114 150 Q110 198 98 252 Q78 214 96 160 Z" fill="#f7e36b"/>`,
    extra: `<circle cx="102" cy="178" r="8" fill="none" stroke="#7ef9ff" stroke-width="4"/><circle cx="218" cy="178" r="8" fill="none" stroke="#7ef9ff" stroke-width="4"/><path d="M52 104 l 4 9 l 9 4 l -9 4 l -4 9 l -4 -9 l -9 -4 l 9 -4 Z" fill="#fff"/><path d="M276 176 l 3 7 l 7 3 l -7 3 l -3 7 l -3 -7 l -7 -3 l 7 -3 Z" fill="#fff"/>` },
  miron: { skin: '#e0a67c', skinDark: '#b97f56', hair: '#a9b2bd', top: '#2f7a5a', topDark: '#1c4d38', accent: '#ff9f1c', iris: '#3c6e92', hat: 'ushanka', prop: 'rod',
    extra: `<path d="M106 176 Q110 236 160 252 Q210 236 214 176 Q196 214 160 216 Q124 214 106 176 Z" fill="#c9d1da"/>` },
  bublik: { skin: '#c98a4b', skinDark: '#8f5a2a', hair: '#8f5a2a', top: '#ffb000', topDark: '#b86d00', accent: '#22e6c9', iris: '#5a3416', hat: 'none', prop: 'sticks',
    ears: `<ellipse cx="96" cy="150" rx="24" ry="46" fill="#8f5a2a" transform="rotate(14 96 150)"/><ellipse cx="224" cy="150" rx="24" ry="46" fill="#8f5a2a" transform="rotate(-14 224 150)"/>`,
    headBack: `<ellipse cx="160" cy="100" rx="62" ry="34" fill="#8f5a2a"/>`,
    extra: `<ellipse cx="160" cy="186" rx="32" ry="24" fill="#f4dcc0"/><ellipse cx="160" cy="176" rx="13" ry="9" fill="#2a1b2e"/><path d="M160 186 L160 200 M146 198 Q160 208 174 198" ${stroke('#5a3416', 4)}/>` },
  rokko: { skin: '#e8b07e', skinDark: '#c48a56', hair: '#2a1b2e', top: '#3b2f6b', topDark: '#241b48', accent: '#c8ff3d', iris: '#5a3416', hat: 'none', prop: 'bottles',
    torso: `<path d="M120 246 L136 386 M200 246 L184 386" ${stroke('#fff', 4)} opacity=".5"/><path d="M132 248 Q160 276 188 248" ${stroke('#ffd447', 6)}/><circle cx="160" cy="278" r="10" fill="#ffd447" stroke="#b37a00" stroke-width="3"/>`,
    extra: `<path d="M130 190 Q146 178 160 188 Q174 178 190 190 Q174 204 160 196 Q146 204 130 190 Z" fill="#2a1b2e"/>` },
  larisa: { skin: '#f6c9a8', skinDark: '#d6a07c', hair: '#6b2a4a', top: '#7a2cbb', topDark: '#4c177d', accent: '#ffd447', iris: '#5a3a7a', hat: 'tiara', prop: 'fan',
    headBack: `<path d="M94 156 Q84 76 160 66 Q238 76 226 156 Q250 236 220 300 Q216 210 206 150 Q190 110 160 106 Q130 110 114 150 Q104 210 100 300 Q70 236 94 156 Z" fill="#6b2a4a"/>`,
    torso: `<path d="M116 340 Q74 392 96 424 L224 424 Q246 392 204 340 Z" fill="#9a4be0" opacity=".9"/>`,
    extra: `<circle cx="102" cy="180" r="9" fill="none" stroke="#ffd447" stroke-width="4"/><circle cx="218" cy="180" r="9" fill="none" stroke="#ffd447" stroke-width="4"/>` },
  grom: { skin: '#e8a87a', skinDark: '#c28456', hair: '#4a3325', top: '#2fa84f', topDark: '#1b6e33', accent: '#ff5454', iris: '#3c6e92', hat: 'headband', prop: 'whistle',
    torso: `<path d="M120 248 L112 380 M200 248 L208 380" ${stroke('#fff', 6)} opacity=".65"/><path d="M138 250 L138 300 L182 300 L182 250" fill="none" stroke="#fff" stroke-width="4" opacity=".65"/>`,
    extra: `<path d="M126 188 Q146 174 160 186 Q174 174 194 188 Q178 204 160 196 Q142 204 126 188 Z" fill="#4a3325"/>` },
  korianr: { skin: '#e6c2a0', skinDark: '#c49a76', hair: '#d9d9e6', top: '#eef2f7', topDark: '#aab6c8', accent: '#b6ff3d', iris: '#4d7d56', hat: 'none', prop: 'flask',
    headBack: `<path d="M96 150 Q86 80 160 70 Q234 80 224 150 L244 128 L232 164 L250 176 L224 182 L94 150 Z" fill="#e6e9f0"/>`,
    torso: `<path d="M154 238 L154 384 M166 238 L166 384" ${stroke('#aab6c8', 4)}/><rect x="174" y="288" width="44" height="40" rx="6" fill="none" stroke="#aab6c8" stroke-width="4"/>`,
    extra: `<circle cx="135" cy="151" r="21" fill="rgba(200,255,255,.22)" stroke="#3a4a5a" stroke-width="4"/><circle cx="185" cy="151" r="21" fill="rgba(200,255,255,.22)" stroke="#3a4a5a" stroke-width="4"/><path d="M156 151 L164 151" ${stroke('#3a4a5a', 4)}/>` },
  mayor: { skin: '#eab48a', skinDark: '#c89064', hair: '#c9d1da', top: '#8a1c3a', topDark: '#560f22', accent: '#ffd447', iris: '#3c6e92', hat: 'crown', prop: 'gold',
    torso: `<path d="M100 250 Q68 340 90 400 L116 392 Q100 330 122 262 Z" fill="#ffd447" opacity=".9"/><path d="M160 238 L160 384" ${stroke('#560f22', 5)}/><circle cx="160" cy="268" r="12" fill="#ffd447" stroke="#b37a00" stroke-width="3"/>`,
    extra: `<path d="M104 176 Q108 236 160 252 Q212 236 216 176 Q196 214 160 216 Q124 214 104 176 Z" fill="#c9d1da"/>` },
  baton: { skin: '#eab48a', skinDark: '#c58c5e', hair: '#3a2a22', top: '#1f4e79', topDark: '#12304c', accent: '#ffb347', iris: '#3c6e92', hat: 'conductor', prop: 'baton',
    torso: `<path d="M112 268 Q160 288 208 268 L212 290 Q160 312 108 290 Z" fill="#ffd447" opacity=".9"/><circle cx="160" cy="322" r="9" fill="#ffd447" stroke="#b97900" stroke-width="3"/><path d="M136 300 L136 372 M184 300 L184 372" ${stroke('#ffd447', 4)} opacity=".7"/>`,
    extra: `<path d="M128 190 Q146 176 160 188 Q174 176 192 190 Q176 204 160 196 Q144 204 128 190 Z" fill="#3a2a22"/>` },
  klasha: { skin: '#f3c39d', skinDark: '#d09a72', hair: '#a85a3a', top: '#8a2a7a', topDark: '#56174d', accent: '#ff7eb6', iris: '#4d6a8a', hat: 'scarf', prop: 'mic',
    headBack: `<path d="M94 156 Q84 76 160 66 Q238 76 226 156 Q250 236 220 300 Q216 210 206 150 Q190 110 160 106 Q130 110 114 150 Q104 210 100 300 Q70 236 94 156 Z" fill="#a85a3a"/>`,
    torso: `<path d="M116 340 Q74 392 96 424 L224 424 Q246 392 204 340 Z" fill="#c24a9a" opacity=".9"/><path d="M108 246 Q160 272 212 246 L216 270 Q160 296 104 270 Z" fill="#7dff6b" opacity=".8"/>`,
    extra: `<path d="M104 176 Q108 236 160 252 Q212 236 216 176 Q196 214 160 216 Q124 214 104 176 Z" fill="#ffd6e8" opacity=".5"/><circle cx="102" cy="178" r="8" fill="none" stroke="#ffd447" stroke-width="4"/><circle cx="218" cy="178" r="8" fill="none" stroke="#ffd447" stroke-width="4"/>` },
  cheddar: { skin: '#f2c98a', skinDark: '#cc9c58', hair: '#7a4a1a', top: '#7a4a1a', topDark: '#4d2c0c', accent: '#ffe066', iris: '#5a3416', hat: 'tophat', prop: 'cheese',
    torso: `<path d="M112 268 Q160 288 208 268 L212 292 Q160 316 108 292 Z" fill="#ffe066" opacity=".9"/><circle cx="160" cy="320" r="10" fill="#ffe066" stroke="#b97900" stroke-width="3"/><path d="M160 238 L160 290" ${stroke('#4d2c0c', 4)}/>`,
    extra: `<path d="M104 176 Q108 236 160 252 Q212 236 216 176 Q196 214 160 216 Q124 214 104 176 Z" fill="#7a4a1a"/><path d="M132 190 Q146 178 160 188 Q174 178 188 190 Q174 204 160 196 Q146 204 132 190 Z" fill="#ffe066"/>` },
  mayak: { skin: '#e8b88f', skinDark: '#c9946a', hair: '#c9d1da', top: '#1f4e79', topDark: '#12304c', accent: '#ffcf4f', iris: '#3c6e92', hat: 'beanie', prop: 'lantern',
    torso: `<path d="M112 268 Q160 288 208 268 L212 290 Q160 312 108 290 Z" fill="#ffcf4f" opacity=".9"/><circle cx="160" cy="300" r="8" fill="#ffcf4f" stroke="#b97900" stroke-width="3"/><circle cx="160" cy="338" r="8" fill="#ffcf4f" stroke="#b97900" stroke-width="3"/><path d="M160 280 L160 372" ${stroke('#12304c', 4)}/>`,
    extra: `<path d="M104 176 Q108 252 160 274 Q212 252 216 176 Q196 226 160 228 Q124 226 104 176 Z" fill="#c9d1da"/><path d="M136 190 Q150 180 160 190 Q170 180 184 190 Q174 202 160 198 Q146 202 136 190 Z" fill="#e6ebf2"/>` },
  banya: { skin: '#eab48a', skinDark: '#c58c5e', hair: '#6b4a2e', top: '#eef2f7', topDark: '#b9c4d6', accent: '#7dffb0', iris: '#3c6e92', hat: 'banya', prop: 'venik',
    torso: `<path d="M110 258 Q160 282 210 258 L218 392 Q160 412 102 392 Z" fill="#f7fbff" opacity=".92"/><path d="M108 300 Q160 322 212 300" ${stroke('#c92a3f', 6)}/><path d="M104 356 Q160 378 216 356" ${stroke('#c92a3f', 6)}/>`,
    extra: `<path d="M126 188 Q146 174 160 186 Q174 174 194 188 Q178 206 160 198 Q142 206 126 188 Z" fill="#6b4a2e"/><ellipse cx="116" cy="178" rx="11" ry="7" fill="#ff8c8c" opacity=".45"/><ellipse cx="204" cy="178" rx="11" ry="7" fill="#ff8c8c" opacity=".45"/>` },
  fonar: { skin: '#f0c29a', skinDark: '#cc9c70', hair: '#2a1b2e', top: '#7a1c3a', topDark: '#4d1024', accent: '#ffb347', iris: '#5a3416', hat: 'strawhat', prop: 'paperLantern',
    torso: `<path d="M112 268 Q160 290 208 268 L214 368 Q160 392 106 368 Z" fill="#9a2446" opacity=".92"/><path d="M112 268 Q160 290 208 268 L210 288 Q160 312 110 288 Z" fill="#ffb347" opacity=".9"/><path d="M138 320 L182 320 L160 360 Z" fill="#ffb347" opacity=".85"/>`,
    extra: `<path d="M132 190 Q146 178 160 188 Q174 178 188 190 Q174 204 160 196 Q146 204 132 190 Z" fill="#2a1b2e"/><circle cx="102" cy="178" r="7" fill="#ffb347"/><circle cx="218" cy="178" r="7" fill="#ffb347"/>` },
};

/* ============================== ДИСПЕТЧЕР ============================== */
export function characterSvg(id, skin = 'classic') {
  switch (id) {
    case 'timur': return svgTimur(skin);
    case 'barsik': return svgBarsik(false);
    case 'barsik_boss': return svgBarsik(true);
    case 'tolya': return svgTolya();
    case 'zina': return svgZina();
    case 'xenon': return svgXenon();
    default:
      if (GUESTS[id]) return svgGuest(GUESTS[id]);
      return svgTimur();
  }
}




