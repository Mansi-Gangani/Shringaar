// Generates the built-in mannequin base and transparent garment PNGs.
// Every asset shares one 600x1200 frame, so position, size and scale are fixed by the artwork:
// the editor simply stacks full frames in slot order.
import { chromium } from 'playwright'
import { mkdir } from 'node:fs/promises'

const OUT = new URL('../public/mannequin/', import.meta.url).pathname
const S = 'fill="#fff" stroke="#3a3a3a" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"'
const L = 'fill="none" stroke="#6b6b6b" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"'
const p = (d, a = S) => `<path d="${d}" ${a}/>`
const mirror = (s) => `${s}<g transform="translate(600 0) scale(-1 1)">${s}</g>`

const B = 'fill="#cdbfae" stroke="#9c8d7b" stroke-width="3"'
const base =
  `<ellipse cx="300" cy="112" rx="50" ry="64" ${B}/>` +
  p('M278 170 L278 208 Q245 218 210 228 Q182 238 176 275 L152 440 L130 590 Q124 628 142 634 Q160 638 166 604 L196 462 L222 350 L238 470 Q242 500 228 560 Q214 610 222 660 L238 850 L246 1060 L232 1118 Q224 1140 252 1142 L278 1140 Q288 1130 282 1100 L288 900 L296 690 L304 690 L312 900 L318 1100 Q312 1130 322 1140 L348 1142 Q376 1140 368 1118 L354 1060 L362 850 L378 660 Q386 610 372 560 Q358 500 362 470 L378 350 L404 462 L434 604 Q440 638 458 634 Q476 628 470 590 L448 440 L424 275 Q418 238 390 228 Q355 218 322 208 L322 170 Z', B)

// Shared torso outlines
const neck = 'M262 212 Q300 252 338 212'
const long = `M262 212 L208 226 Q176 238 170 280 L140 450 L120 585 L160 596 L192 470 L222 350 L228 470 L220 585 Q300 602 380 585 L372 470 L378 350 L408 470 L440 596 L480 585 L460 450 L430 280 Q424 238 392 226 L338 212 Q300 252 262 212 Z`
const short = `M262 212 L208 226 Q182 236 174 270 L156 360 L204 374 L222 335 L228 470 L222 575 Q300 592 378 575 L372 470 L378 335 L396 374 L444 360 L426 270 Q418 236 392 226 L338 212 Q300 252 262 212 Z`
const pants = (hem, flare = 0) => `M232 505 Q300 490 368 505 L380 640 L${368 + flare} ${hem} L${312 + flare / 3} ${hem} L302 690 L298 690 L${288 - flare / 3} ${hem} L${232 - flare} ${hem} L220 640 Z`
const waist = p('M232 532 Q300 520 368 532', L) + p('M300 530 L300 640', L)

const assets = {
  'tops/tee': p(short) + p(neck, L),
  'tops/shirt': p(long) + p('M262 212 L282 262 L300 236 L318 262 L338 212', L) + p('M300 240 L300 590', L) + [290, 350, 410, 470, 530].map((y) => `<circle cx="309" cy="${y}" r="4" fill="#555"/>`).join(''),
  'tops/sweater': p(long) + p('M258 212 Q300 268 342 212', L) + p('M222 562 Q300 578 378 562', L) + mirror(p('M126 562 L166 573', L)),
  'tops/hoodie': p('M250 218 Q236 160 300 156 Q364 160 350 218 Q300 266 250 218 Z') + p(long) + p(neck, L) + p('M254 480 L346 480 L362 545 L238 545 Z', L) + p('M284 244 L280 320 M316 244 L320 320', L),
  'tops/tank': p('M248 217 L232 222 Q234 300 218 340 L228 470 L222 575 Q300 592 378 575 L372 470 L382 340 Q366 300 368 222 L352 217 Q346 285 300 287 Q254 285 248 217 Z'),
  'tops/crop': p('M262 212 L208 226 Q182 236 174 270 L156 360 L204 374 L222 335 L233 425 Q300 440 367 425 L378 335 L396 374 L444 360 L426 270 Q418 236 392 226 L338 212 Q300 252 262 212 Z') + p(neck, L),
  'bottoms/jeans': p(pants(1095)) + waist + p('M236 560 Q262 580 270 540 M364 560 Q338 580 330 540', L),
  'bottoms/trousers': p(pants(1095, 14)) + waist + p('M258 580 L245 1080 M342 580 L355 1080', L),
  'bottoms/shorts': p(pants(770, 6)) + waist,
  'bottoms/skirt': p('M232 505 Q300 490 368 505 L430 840 Q300 875 170 840 Z') + p('M232 532 Q300 520 368 532', L) + p('M262 560 L230 835 M300 560 L300 852 M338 560 L370 835', L),
  'bottoms/joggers': p(pants(1060, -8)) + p('M232 532 Q300 520 368 532', L) + p('M290 530 L282 590 M310 530 L318 590', L) + mirror(p('M240 1030 L288 1030', L)),
  'one_piece/dress': p('M248 217 L232 222 Q234 300 218 340 L238 480 L160 880 Q300 925 440 880 L362 480 L382 340 Q366 300 368 222 L352 217 Q346 275 300 277 Q254 275 248 217 Z') + p('M238 480 Q300 495 362 480', L),
  'one_piece/jumpsuit': p('M262 212 L208 226 Q182 236 174 270 L156 360 L204 374 L222 335 L236 490 L220 640 L232 1095 L288 1095 L298 690 L302 690 L312 1095 L368 1095 L380 640 L364 490 L378 335 L396 374 L444 360 L426 270 Q418 236 392 226 L338 212 Q300 252 262 212 Z') + p('M236 490 Q300 505 364 490 M300 240 L300 640', L),
  'one_piece/romper': p('M248 217 L232 222 Q234 300 218 340 L236 490 L214 760 L286 770 L298 690 L302 690 L314 770 L386 760 L364 490 L382 340 Q366 300 368 222 L352 217 Q346 285 300 287 Q254 285 248 217 Z') + p('M236 490 Q300 505 364 490', L),
  'outerwear/jacket': mirror(p('M262 210 L204 224 Q168 238 162 282 L130 452 L108 590 L158 604 L190 478 L214 372 L220 480 L214 590 L282 596 L284 330 L262 256 Z') + p('M262 210 L242 270 L284 330', L) + p('M232 480 L262 470', L)),
  'outerwear/coat': mirror(p('M262 210 L204 224 Q168 238 162 282 L130 452 L108 590 L158 604 L190 478 L214 372 L220 480 L190 880 L284 890 L286 380 L262 256 Z') + p('M262 210 L238 290 L286 380', L) + p('M212 640 L246 640', L)),
  'outerwear/blazer': mirror(p('M262 210 L204 224 Q168 238 162 282 L130 452 L108 590 L158 604 L190 478 L214 372 L224 480 L214 630 L274 628 L296 540 L290 400 L262 256 Z') + p('M262 210 L236 285 L256 295 L244 312 L292 420', L) + p('M226 540 L258 540', L)),
  'footwear/sneakers': mirror(p('M240 1085 L284 1085 L290 1132 Q292 1160 264 1162 L222 1162 Q196 1158 204 1138 Q222 1122 238 1112 Z') + p('M204 1146 L290 1146 M240 1105 L266 1118', L)),
  'footwear/boots': mirror(p('M236 980 L288 980 L286 1090 L292 1136 Q292 1162 264 1162 L220 1162 Q198 1156 206 1138 L238 1110 Z') + p('M206 1144 L290 1144', L)),
  'footwear/sandals': mirror(p('M214 1146 Q250 1136 290 1146 Q292 1162 270 1164 L224 1164 Q206 1160 214 1146 Z') + p('M236 1146 Q256 1100 280 1144 M242 1095 Q262 1108 282 1095', 'fill="none" stroke="#3a3a3a" stroke-width="9" stroke-linecap="round"')),
  'footwear/formal': mirror(p('M242 1095 L282 1095 L290 1138 Q292 1158 268 1158 L218 1158 Q190 1154 206 1138 Q226 1128 240 1114 Z') + p('M232 1128 Q252 1122 262 1136', L)),
  'footwear/flats': mirror(p('M240 1118 Q262 1142 284 1118 L292 1144 Q290 1160 268 1160 L226 1160 Q202 1156 214 1140 Z')),
  'accessories/bag': p('M132 622 Q150 560 172 622', 'fill="none" stroke="#3a3a3a" stroke-width="8"') + p('M96 618 L204 618 L218 730 Q150 746 82 730 Z') + p('M94 652 L206 652', L),
  'accessories/watch': `<rect x="429" y="548" width="38" height="18" rx="4" transform="rotate(14 448 557)" ${S}/><circle cx="450" cy="557" r="13" ${S}/>` + p('M450 550 L450 557 L456 560', L),
  'accessories/belt': p('M229 512 Q300 498 371 512 L373 538 Q300 524 227 538 Z') + `<rect x="283" y="501" width="34" height="30" rx="4" ${S}/>`,
  'accessories/cap': p('M246 90 Q246 30 300 30 Q354 30 354 90 Q300 72 246 90 Z') + p('M250 88 Q300 70 350 88 Q340 112 300 108 Q260 112 250 88 Z') + p('M300 32 L300 74', L),
  'accessories/sunglasses': `<rect x="256" y="98" width="38" height="24" rx="10" ${S}/><rect x="306" y="98" width="38" height="24" rx="10" ${S}/>` + p('M294 106 Q300 101 306 106 M256 106 L248 102 M344 106 L352 102', 'fill="none" stroke="#3a3a3a" stroke-width="4"'),
  'accessories/jewelry': p('M272 208 Q300 290 328 208', 'fill="none" stroke="#3a3a3a" stroke-width="9"') + p('M272 208 Q300 290 328 208', 'fill="none" stroke="#fff" stroke-width="4"') + `<circle cx="300" cy="256" r="11" ${S}/>`,
}

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 600, height: 1200 } })
for (const [name, body] of Object.entries({ 'base/mannequin': base, ...assets })) {
  await page.setContent(`<body style="margin:0"><svg xmlns="http://www.w3.org/2000/svg" width="600" height="1200">${body}</svg></body>`)
  await mkdir(OUT + name.split('/')[0], { recursive: true })
  await page.screenshot({ path: `${OUT}${name}.png`, omitBackground: true })
}
await browser.close()
console.log(`Generated ${Object.keys(assets).length + 1} assets`)
