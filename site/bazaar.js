// The old bazaar: open shopfronts on raised floors, balconies, awnings, hanging goods, drains and wires. plots.js decides where the shops stand.
// Every shop name, poster and price here is invented. Shops are drawn in their own metres: x along the front, y up, z out towards the road.
import * as THREE from 'three';
import { tinted } from './street.js';
import { stay } from './folk.js';
import { mirrored } from './look.js';
import { FRONT, DEPTH, STEP } from './plots.js';

let seed = 77;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pick = l => l[Math.floor(rnd() * l.length)], between = (a, b) => a + rnd() * (b - a);
const HINDI = 'Mukta, "Kohinoor Devanagari", "Noto Sans Devanagari", sans-serif';
const NAMES = {
  kirana: [['गुप्ता किराना स्टोर', 'आटा · दाल · चावल · मसाले'], ['अग्रवाल जनरल स्टोर', 'AGGARWAL GENERAL STORE'], ['बंसल ट्रेडिंग कंपनी', 'थोक व परचून']], cloth: [['थानेसर क्लॉथ हाउस', 'सूटिंग · शर्टिंग'], ['लक्ष्मी साड़ी सेंटर', 'साड़ी · लहंगा · चुन्नी'], ['न्यू फैशन गारमेंट्स', 'NEW FASHION GARMENTS'], ['पंजाबी सूट पैलेस', 'लेडीज़ सूट व दुपट्टे']],
  sweets: [['मथुरा स्वीट्स', 'शुद्ध देसी घी की मिठाई'], ['गोपाल कचौरी भंडार', 'कचौरी · समोसा · जलेबी'], ['चौधरी लस्सी भंडार', 'दूध · दही · लस्सी']], steel: [['श्याम बर्तन भंडार', 'स्टील · पीतल · ताँबा'], ['महावीर स्टील हाउस', 'MAHAVIR STEEL HOUSE']], medical: [['सेहत मेडिकल हॉल', 'अंग्रेज़ी व आयुर्वेदिक दवाइयाँ'], ['जनता मेडिकोज़', 'JANTA MEDICOS']],
  pooja: [['राधे पूजा सामग्री', 'माला · अगरबत्ती · मूर्तियाँ'], ['गीता पूजन केंद्र', 'हवन सामग्री']], books: [['विद्या बुक डिपो', 'स्कूल व कॉलेज की पुस्तकें'], ['ज्योति स्टेशनर्स', 'कॉपी · पेन · फ़ाइल']], shoes: [['राजा शू हाउस', 'RAJA SHOE HOUSE'], ['पंजाब जूती सेंटर', 'जूती · चप्पल']],
  tea: [['पप्पू टी स्टाल', 'स्पेशल चाय · मट्ठी · बिस्कुट']], bangles: [['सुहाग चूड़ी भंडार', 'चूड़ी · बिंदी · मेहंदी']], mobile: [['मोबाइल वर्ल्ड', 'सेल · सर्विस · रिचार्ज']], tools: [['विश्वकर्मा हार्डवेयर', 'पेंट · पाइप · ताले']],
};
const INKS = [['#b3201f', '#ffe9a8', '#7a1210'], ['#0f6b46', '#ffffff', '#08432b'], ['#1c4fa0', '#ffe14d', '#0e2d63'], ['#f2c21a', '#9b1414', '#d99b10'], ['#f1ecdf', '#b3201f', '#d8cdb4'], ['#d9551a', '#ffffff', '#9c3207'], ['#5a2170', '#ffe9a8', '#33103f'], ['#127a86', '#ffffff', '#094850']];
const HUES = ['#c8324a', '#d9822b', '#2f7f78', '#7a3f8f', '#e0b52f', '#d4567f', '#3f6fb0', '#4f8a4a', '#e9e0cc', '#8c2f3a', '#254a78', '#f0a3b0'];

// ---------- one big picture holding every board, shelf, poster and garment ----------
function atlas(scale) {
  const c = document.createElement('canvas'), g = c.getContext('2d'), W = 4096, H = 2048, uv = {}; c.width = W * scale; c.height = H * scale; g.scale(scale, scale); g.textAlign = 'center'; g.textBaseline = 'middle';
  let X = 0, Y = 0, row = 0;
  const put = (name, W0, H0, draw, k = 1) => {              // k: drawn at full size, stored smaller
    const w = W0 * k, h = H0 * k;
    if (X + w > W) { X = 0; Y += row + 6; row = 0; } if (Y + h > H) throw Error('atlas is full at ' + name);
    g.save(); g.translate(X, Y); g.beginPath(); g.rect(0, 0, w, h); g.clip(); g.scale(k, k); draw(W0, H0); g.restore();
    uv[name] = [(X + 2) / W, 1 - (Y + h - 2) / H, (X + w - 2) / W, 1 - (Y + 2) / H]; X += w + 6; row = Math.max(row, h);
  };
  const fill = (hex, x, y, w, h) => { g.fillStyle = hex; g.fillRect(x, y, w, h); }, fit = (text, x, y, w, size, weight = 700) => { do g.font = `${weight} ${size}px ${HINDI}`; while (g.measureText(text).width > w && (size -= 2) > 8); g.fillText(text, x, y); };
  const dirt = (w, h, n, a = .1) => { for (let i = 0; i < n; i++) fill(`rgba(60,42,25,${rnd() * a})`, rnd() * w, rnd() * h, 2 + rnd() * 5, 10 + rnd() * h * .5); }, grade = (w, h, a, b) => { const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, a); l.addColorStop(1, b); g.fillStyle = l; g.fillRect(0, 0, w, h); };

  let n = 0; for (const [kind, list] of Object.entries(NAMES)) list.forEach(([a, b], i) => put(`${kind}${i}`, 676, 168, (w, h) => {
    const [bg, ink, deep] = INKS[n++ * 3 % 8]; grade(w, h, bg, deep); g.fillStyle = ink;
    if (n % 3) { g.lineWidth = 5; g.strokeStyle = ink; g.strokeRect(9, 9, w - 18, h - 18); } else { fill(ink, 0, h - 46, w, 46); }
    g.save(); g.shadowColor = '#0007'; g.shadowBlur = 5; g.shadowOffsetY = 4; g.fillStyle = ink; fit(a, w / 2, h * .42, w - 70, 88, 800); g.restore();
    g.fillStyle = n % 3 ? ink : deep === '#d8cdb4' ? '#fff' : bg; fit(b, w / 2, h * .84, w - 80, 34, 600); dirt(w, h, 40);
  }));
  put('banner', 1100, 210, (w, h) => { grade(w, h, '#f7a51c', '#d9480f'); fill('#8f1414', 0, 0, w, 14); fill('#8f1414', 0, h - 14, w, 14); g.fillStyle = '#7d0f0f'; fit('गीता महोत्सव, कुरुक्षेत्र', w / 2, h * .4, w - 120, 104, 800); g.fillStyle = '#fff7dc'; fit('आप सभी का हार्दिक स्वागत है', w / 2, h * .78, w - 160, 50, 700); });

  // shelves, seen in the depth of a shop
  const shelf = (name, rows, bg, item) => put('in-' + name, 440, 400, (w, h) => { fill(bg, 0, 0, w, h); const s = h / rows; for (let r = 0; r < rows; r++) { fill('#0006', 0, r * s, w, s * .2); for (let x = 5; x < w - 8;) x += item(x, (r + 1) * s - 6, s - 12, r); fill('#d9cbb0', 0, (r + 1) * s - 6, w, 6); } for (const x of [0, w / 2 - 3, w - 6]) fill('#5b4632', x, 0, 6, h); }, .75);
  const packet = (x, y, w, h) => { fill(pick(HUES), x, y - h, w, h); fill('#ffffffb0', x + w * .15, y - h * .72, w * .7, h * .2); fill(pick(HUES), x + w * .2, y - h * .42, w * .6, h * .22); fill('#0003', x + w - 3, y - h, 3, h); };
  shelf('kirana', 5, '#4a3827', (x, y, h, r) => { const w = 20 + rnd() * 18; if (r % 2) { const t = h * .92; fill('#dfe6e2', x, y - t, w, t); fill(pick(['#b5702c', '#e0c26a', '#8a3a22', '#efe3c0', '#6f7f3a']), x + 2, y - t * .78, w - 4, t * .78); fill(pick(['#c22f25', '#1f5fae']), x - 1, y - t, w + 2, t * .16); } else packet(x, y, w, h * (.7 + rnd() * .28)); return w + 4; });
  shelf('cloth', 4, '#e6dcc6', (x, y, h) => { const w = 62; let t = 0; while (t < h - 11) { fill(pick(HUES), x, y - t - 10, w, 10); fill('#0000002e', x, y - t - 2, w, 2); fill('#ffffff30', x, y - t - 10, w, 2); t += 11; } return w + 8; });
  shelf('sweets', 4, '#f0e4cb', (x, y, h, r) => { const w = 92; fill('#c9ccce', x, y - 14, w, 14); const hue = pick(['#e9a53a', '#f3e6cc', '#c9762c', '#f0b9a0', '#8a4a2a', '#e8d071']); for (let t = 0; t < 4; t++) for (let k = 0; k < 7 - t; k++) { g.fillStyle = hue; g.beginPath(); g.arc(x + 11 + t * 6 + k * 12, y - 20 - t * 11, 7, 0, 7); g.fill(); fill('#ffffff40', x + 8 + t * 6 + k * 12, y - 25 - t * 11, 4, 3); } return w + 10; });
  shelf('steel', 4, '#5d5348', (x, y, h) => { const r = h * (.28 + rnd() * .18); for (const [k, hex] of [[1, '#7f878b'], [.86, '#d6dcdf'], [.62, '#9aa3a7'], [.4, '#eef2f3']]) { g.fillStyle = hex; g.beginPath(); g.arc(x + r, y - r, r * k, 0, 7); g.fill(); } return r * 2 + 4; });
  shelf('medical', 7, '#eef1ee', (x, y, h) => { const w = 14 + rnd() * 22; fill(pick(['#ffffff', '#f4f7fa', '#e3eef8', '#fbe9e6']), x, y - h * .9, w, h * .9); fill(pick(['#c22f25', '#1f5fae', '#1f8a5a', '#e08a1e']), x, y - h * .55, w, h * .25); fill('#0002', x + w - 1, y - h * .9, 2, h * .9); return w + 2; });
  shelf('pooja', 4, '#7a2417', (x, y, h) => { const w = 34, hex = pick(['#e8b23c', '#c98a2a', '#f07818', '#d8452b', '#f3ead2']); fill(hex, x + 6, y - h * .5, w - 12, h * .5); g.fillStyle = hex; g.beginPath(); g.arc(x + w / 2, y - h * .62, h * .19, 0, 7); g.fill(); fill('#ffffff50', x + 10, y - h * .5, 4, h * .5); return w + 4; });
  shelf('books', 5, '#3f2f22', (x, y, h) => { const w = 7 + rnd() * 9, t = h * (.7 + rnd() * .28); fill(pick(HUES), x, y - t, w, t); fill('#fff8', x + 1, y - t * .8, w - 2, 4); return w + 1; });
  shelf('shoes', 6, '#cfc3ad', (x, y, h) => { const w = 44; fill(pick(['#b9472e', '#e9e2d2', '#31425e', '#d8a13a']), x, y - h * .5, w, h * .5); g.fillStyle = pick(['#1c1a1a', '#6b3d22', '#c9a24a', '#8c2f3a']); g.beginPath(); g.ellipse(x + w / 2, y - h * .6, w * .4, h * .18, 0, 0, 7); g.fill(); return w + 5; });
  shelf('bangles', 6, '#f2dfe2', (x, y, h) => { const w = 58, hex = pick(HUES); for (let k = 0; k < w; k += 5) { fill(k % 15 ? hex : '#f1cf62', x + k, y - h * .85, 4, h * .85); } fill('#ffffff45', x, y - h * .7, w, 5); return w + 6; });
  shelf('mobile', 5, '#dfe6ec', (x, y, h) => { const w = h * .5; fill('#15161a', x, y - h * .92, w, h * .92); fill(pick(['#3f8fd0', '#8f5fd0', '#e0603a', '#3aa87a']), x + 3, y - h * .86, w - 6, h * .76); return w + 9; });
  shelf('tools', 4, '#4c4a44', (x, y, h) => { const w = 36; fill(pick(['#e9e4d6', '#c22f25', '#1f5fae', '#e0b52f']), x, y - h * .74, w, h * .74); fill('#8b9296', x, y - h * .8, w, h * .1); fill('#ffffffa0', x + 4, y - h * .5, w - 8, h * .22); return w + 5; });
  uv['in-tea'] = uv['in-sweets'];

  for (const [i, [a, b]] of [['#8d979b', '#6b757a'], ['#4f7f9c', '#35607c'], ['#7d9a74', '#5b7753']].entries()) put('shutter' + i, 420, 400, (w, h) => { fill(a, 0, 0, w, h); for (let y = 0; y < h; y += 14) { fill(b, 0, y + 9, w, 5); fill('#ffffff30', 0, y, w, 3); } fill('#3c4144', w / 2 - 22, h - 46, 44, 9); fill('#c9a24a', w / 2 - 9, h - 40, 18, 20); if (i) { g.globalAlpha = .75; g.fillStyle = i > 1 ? '#fff3c4' : '#ffffff'; fit(i > 1 ? 'सुपर सीमेंट' : 'कोचिंग सेंटर', w / 2, h * .34, w - 60, 62, 800); fit(i > 1 ? 'मज़बूती का भरोसा' : 'कक्षा 9 से 12 तक', w / 2, h * .54, w - 90, 36); g.globalAlpha = 1; } dirt(w, h, 60, .16); }, .75);
  const pane = (x, y, w, h, hex) => { fill('#efe9dc', x, y, w, h); for (const k of [0, 1]) { fill(hex, x + 9 + k * (w / 2 - 3), y + 9, w / 2 - 15, h - 18); fill('#ffffff26', x + 14 + k * (w / 2 - 3), y + 14, w * .12, h - 40); } for (let k = 1; k < 8; k++) fill('#2c2c2c', x + k * w / 8 - 2, y + 4, 4, h - 8); for (const k of [.32, .66]) fill('#2c2c2c', x + 4, y + h * k, w - 8, 4); };
  put('window0', 220, 220, (w, h) => pane(0, 0, w, h, '#3d4d55')); put('window1', 220, 220, (w, h) => pane(0, 0, w, h, '#5b7280'));
  put('door', 170, 330, (w, h) => { fill('#3f6b63', 0, 0, w, h); for (const k of [0, 1]) for (const y of [16, 130, 236]) { fill('#2c5049', 12 + k * 78, y, 68, y === 236 ? 80 : 96); fill('#5d8f85', 12 + k * 78, y, 68, 4); } fill('#1c3531', w / 2 - 2, 0, 4, h); fill('#c9a24a', w / 2 + 8, 170, 6, 22); dirt(w, h, 20); });
  put('arch', 200, 330, (w, h) => { const bow = (m, t) => { g.beginPath(); g.moveTo(m, h); g.lineTo(m, h * .42); g.quadraticCurveTo(m, t, w / 2, t - 8); g.quadraticCurveTo(w - m, t, w - m, h * .42); g.lineTo(w - m, h); g.closePath(); g.fill(); }; g.clearRect(0, 0, w, h); g.fillStyle = '#efe3cc'; bow(0, 10); g.fillStyle = '#2f5f58'; bow(20, 34); fill('#1b3a36', w / 2 - 2, 40, 4, h); for (const y of [150, 236]) for (const k of [0, 1]) fill('#4b8076', 32 + k * 74, y, 62, 74); g.fillStyle = '#d9a23a'; g.beginPath(); g.arc(w / 2, 128, 52, Math.PI, 0); g.fill(); g.strokeStyle = '#2f5f58'; g.lineWidth = 5; for (let k = 1; k < 5; k++) { g.beginPath(); g.moveTo(w / 2, 128); g.lineTo(w / 2 - 54 * Math.cos(k * Math.PI / 5), 128 - 54 * Math.sin(k * Math.PI / 5)); g.stroke(); } });
  put('tin', 260, 200, (w, h) => { for (let x = 0; x < w; x += 13) { fill('#8c9294', x, 0, 13, h); fill('#c3c8c8', x + 2, 0, 4, h); fill('#5a6062', x + 9, 0, 4, h); } for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(${130 + rnd() * 30},${66 + rnd() * 20},30,${.1 + rnd() * .3})`; g.fillRect(Math.floor(rnd() * 20) * 13, h * rnd(), 13, h); } });
  put('tarp0', 260, 200, (w, h) => { for (let x = 0; x < w; x += 52) { fill('#c23a2c', x, 0, 26, h); fill('#efe6d2', x + 26, 0, 26, h); } dirt(w, h, 40); }); put('tarp1', 260, 200, (w, h) => { fill('#2a6fb0', 0, 0, w, h); for (let k = 0; k < 9; k++) fill('#ffffff1c', 0, k * 24, w, 6); dirt(w, h, 60, .2); }); put('tarp2', 260, 200, (w, h) => { for (let x = 0; x < w; x += 52) { fill('#3b8a57', x, 0, 26, h); fill('#f0d890', x + 26, 0, 26, h); } dirt(w, h, 40); });
  for (const i of [0, 1, 2]) put('fringe' + i, 260, 40, (w, h) => { const [a, b] = [['#c23a2c', '#efe6d2'], ['#2a6fb0', '#2a6fb0'], ['#3b8a57', '#f0d890']][i]; g.clearRect(0, 0, w, h); for (let k = 0; k < 10; k++) { g.fillStyle = k % 2 ? b : a; g.beginPath(); g.arc(13 + k * 26, 18, 13, 0, Math.PI); g.fill(); g.fillRect(k * 26, 0, 26, 19); } });
  const jali = (name, hex, draw) => put(name, 320, 150, (w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = g.fillStyle = hex; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8); draw(w, h); });
  jali('jali0', '#dcd3bf', (w, h) => { for (let x = 27; x < w; x += 53) for (const y of [40, 110]) { g.beginPath(); g.arc(x, y, 25, 0, 7); g.stroke(); } }); jali('jali1', '#54707a', (w, h) => { g.lineWidth = 5; for (let x = 16; x < w; x += 16) g.strokeRect(x, 4, .1, h); for (let x = 32; x < w; x += 64) { g.beginPath(); g.arc(x + 8, h / 2, 22, 0, 7); g.stroke(); } }); jali('jali2', '#5f9a86', (w, h) => { g.lineWidth = 6; for (let x = 0; x < w; x += 40) { g.beginPath(); g.moveTo(x, h); g.quadraticCurveTo(x, 20, x + 20, 16); g.quadraticCurveTo(x + 40, 20, x + 40, h); g.stroke(); } g.fillRect(0, h * .72, w, 9); });

  [['स्पोकन इंग्लिश', '60 दिन में सीखें', '#f4d21f', '#a01414'], ['भव्य दंगल', 'रविवार, अनाज मंडी', '#e9502a', '#fff6cf'], ['जागरण', 'माता की चौकी', '#b3201f', '#ffe14d'], ['कोचिंग', 'गणित · विज्ञान', '#1f5fae', '#ffffff'], ['मेला', 'झूले · सर्कस · खेल', '#127a86', '#ffe9a8'], ['किराये के लिए', 'खाली दुकान', '#f6f2e6', '#1b1b1b'], ['सेल! सेल!', 'सब माल आधे दाम', '#ffd21a', '#c2131b'], ['गीता पाठ', 'प्रतिदिन प्रातः 6 बजे', '#f7a51c', '#6d1010']]
    .forEach(([a, b, bg, ink], i) => put('poster' + i, 190, 260, (w, h) => { fill(bg, 0, 0, w, h); fill(ink, 0, 0, w, 10); fill(ink, 0, h - 40, w, 40); g.fillStyle = ink; fit(a, w / 2, 62, w - 20, 54, 800); g.globalAlpha = .85; g.beginPath(); g.arc(w / 2, 150, 34, 0, 7); g.fill(); g.fillStyle = bg; g.beginPath(); g.arc(w / 2, 141, 13, 0, 7); g.arc(w / 2, 178, 23, Math.PI, 0); g.fill(); g.globalAlpha = 1; g.fillStyle = bg; fit(b, w / 2, h - 19, w - 16, 25); dirt(w, h, 14, .2); }));
  // things that hang: transparent around the edges
  const wear = (name, w, h, draw) => put(name, w, h, (a, b) => { g.clearRect(0, 0, a, b); draw(a, b); });
  HUES.slice(0, 6).forEach((hex, i) => wear('kurta' + i, 130, 210, (w, h) => { g.fillStyle = hex; g.beginPath(); for (const [x, y] of [[48, 6], [82, 6], [104, 20], [128, 92], [108, 100], [94, 62], [100, 206], [30, 206], [36, 62], [22, 100], [2, 92], [26, 20]]) g.lineTo(x, y); g.fill(); fill('#0002', 62, 60, 7, 146); fill('#ffffff60', 60, 10, 10, 44); fill('#f1cf62', 30, 194, 70, 7); fill('#0002', 86, 60, 9, 146); }));
  HUES.slice(5, 11).forEach((hex, i) => wear('sari' + i, 90, 260, (w, h) => { fill(hex, 0, 0, w, h); for (let k = 0; k < 6; k++) { fill('#00000026', k * 15 + 9, 0, 6, h); fill('#ffffff22', k * 15, 0, 4, h); } fill('#f1cf62', 0, h - 26, w, 10); for (let k = 0; k < 40; k++) fill('#ffffff80', rnd() * w, rnd() * h, 4, 4); }));
  for (let i = 0; i < 5; i++) wear('strip' + i, 60, 260, (w, h) => { fill('#e9e4d6', w / 2 - 2, 0, 4, h); const a = HUES[i * 2], b = HUES[(i * 2 + 5) % 12]; for (let y = 4; y < h - 40; y += 43) { fill(a, 3, y, w - 6, 39); fill(b, 3, y + 11, w - 6, 14); fill('#ffffffc0', 12, y + 14, w - 24, 7); fill('#ffffff50', 3, y, 8, 39); } });
  for (const [i, hex] of ['#f0911a', '#f6c62a', '#d8432b'].entries()) wear('mala' + i, 50, 260, (w, h) => { for (const x of [11, 38]) for (let y = 8; y < h - 18; y += 11) { g.fillStyle = hex; g.beginPath(); g.arc(x, y, 9.5, 0, 7); g.fill(); g.fillStyle = '#ffffff35'; g.beginPath(); g.arc(x - 3, y - 3, 3.5, 0, 7); g.fill(); } g.fillStyle = '#b3201f'; g.beginPath(); g.arc(w / 2, h - 14, 13, 0, 7); g.fill(); });
  wear('pots', 150, 210, (w, h) => { for (let y = 26; y < h - 20; y += 48) for (const x of [36, 110]) { for (const [r, hex] of [[25, '#6f777b'], [22, '#dfe4e6'], [15, '#a3abaf'], [7, '#f4f7f8']]) { g.fillStyle = hex; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } } fill('#55595b', 0, 0, w, 4); });
  wear('bags', 150, 210, (w, h) => { for (let k = 0; k < 6; k++) { const x = 6 + k % 2 * 72, y = 18 + Math.floor(k / 2) * 66; fill(HUES[k * 2 % 12], x, y, 62, 46); fill('#0002', x, y + 34, 62, 12); g.strokeStyle = HUES[k * 2 % 12]; g.lineWidth = 5; g.beginPath(); g.arc(x + 31, y, 14, Math.PI, 0); g.stroke(); } });
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; return { map, uv };
}
const HANG = { kirana: ['strip0', 'strip1', 'strip2', 'strip3', 'strip4'], cloth: ['kurta0', 'sari0', 'kurta1', 'sari1', 'kurta2', 'sari2', 'kurta3', 'sari3', 'kurta4', 'sari4', 'kurta5', 'sari5'], sweets: ['strip1', 'strip4'], steel: ['pots'], pooja: ['mala0', 'mala1', 'mala2'], books: ['bags'], shoes: ['bags'], tea: ['strip0', 'strip2', 'strip3'], bangles: ['mala2', 'strip3', 'bags'], mobile: [], medical: [], tools: ['strip4'] };

function brickwork() {                                         // repeats every 1.5 m
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 512; g.fillStyle = '#a99c8c'; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 20; y++) for (let x = -1; x < 7; x++) { g.fillStyle = `hsl(${10 + rnd() * 9},${30 + rnd() * 16}%,${34 + rnd() * 15}%)`; g.fillRect(x * 76.8 + y % 2 * 38.4 + 2, y * 25.6 + 2, 73, 22); }
  for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(196,186,170,${rnd() * .22})`; g.beginPath(); g.ellipse(rnd() * 512, rnd() * 512, 20 + rnd() * 50, 12 + rnd() * 34, rnd() * 3, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function grimeMap() {                                         // left: rain streaks from the top; right: a soft blot
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 512; c.height = 256;
  for (let i = 0; i < 70; i++) { const x = 8 + rnd() * 236, l = 40 + rnd() * 210, w = 2 + rnd() * 9, a = g.createLinearGradient(0, 0, 0, l); a.addColorStop(0, `rgba(38,32,26,${.08 + rnd() * .2})`); a.addColorStop(1, 'rgba(38,32,26,0)'); g.fillStyle = a; g.fillRect(x, 0, w, l); }
  for (let i = 0; i < 46; i++) { const x = 384 + (rnd() - .5) * 120, y = 128 + (rnd() - .5) * 120, l = 14 + rnd() * 44, a = g.createRadialGradient(x, y, 0, x, y, l); a.addColorStop(0, `rgba(40,34,28,${.05 + rnd() * .11})`); a.addColorStop(1, 'rgba(40,34,28,0)'); g.fillStyle = a; g.fillRect(258, 0, 254, 256); }
  return new THREE.CanvasTexture(c);
}

export function bazaar({ Mesher, join, box, rod, ball, lathe, tube, scatter, scene, far, photo, walls, lite }, { plots, at, length, W }) {
  const { map, uv } = atlas(lite ? .5 : 1), one = [1, 1, 1], V = (x, y, z) => new THREE.Vector3(x, y, z), AX = [0, 0, Math.PI / 2];
  const plaster = photo('plaster', 2.4, { bump: 1.2 }), solid = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .75 }), glass = ['#3d4d55', '#5b7280'].map(h => `1. - smoothstep(.004, .02, distance(sampledDiffuseColor.rgb, vec3(${new THREE.Color(h).toArray().map(v => v.toFixed(5))})))`), print = mirrored(new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: .65, alphaTest: .5, side: THREE.DoubleSide }), `.4 * max(${glass})`);
  const raw = new THREE.MeshStandardMaterial({ map: brickwork(), vertexColors: true, roughness: .95 }), stains = new THREE.MeshStandardMaterial({ map: grimeMap(), transparent: true, depthWrite: false, roughness: .9, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  const hues = new Map(), rgb = h => Array.isArray(h) ? h : hues.get(h) ?? hues.set(h, new THREE.Color(h).toArray()).get(h), WHITE = [1, 1, 1], NONE = [0, 0, 0, 0, 0, 0, 0, 0];
  const cells = new Map(), cell = s => { const k = Math.floor(s / 44); if (!cells.has(k)) { const [x, y] = at(k * 44 + 22); cells.set(k, { x, y, wall: new Mesher(), board: new Mesher(), bits: new Mesher(), cloth: new Mesher(), brick: new Mesher(), grime: new Mesher() }); } return cells.get(k); };
  const props = {}, prop = (kind, spot, h, turn = 0, size = 1, hex) => (props[kind] ??= []).push([...spot, h, turn, size, hex]);

  // ---------- drawing in a shop's own metres ----------
  let O; const world = ([x, y, z]) => [O.x - O.ny * x + O.nx * z, y, -(O.y + O.nx * x + O.ny * z)];
  const quad = (m, a, b, c, d, hex, shade, from = NONE) => {     // corners anticlockwise from the bottom left; shade darkens each corner
    const e = b.map((v, i) => v - a[i]), f = d.map((v, i) => v - a[i]), n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = Math.hypot(...n) || 1;
    m.quad(world(a), world(b), world(c), world(d), [(-O.ny * n[0] + O.nx * n[2]) / l, n[1] / l, -(O.nx * n[0] + O.ny * n[2]) / l], from, rgb(hex));
    if (shade) { const k = m.c.length - 12; for (let i = 0; i < 12; i++) m.c[k + i] *= shade[Math.floor(i / 3)]; }
  };
  const pic = (m, name, a, b, c, d, shade, hex = WHITE) => { const [p, q, r, s] = uv[name]; quad(m, a, b, c, d, hex, shade, [p, q, r, q, r, s, p, s]); };
  const flat = (m, name, x0, x1, y0, y1, z, shade) => pic(m, name, [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], shade);
  const both = (m, name, x, y0, y1, z0, z1) => { pic(m, name, [x + .006, y0, z1], [x + .006, y0, z0], [x + .006, y1, z0], [x + .006, y1, z1]); pic(m, name, [x - .006, y0, z0], [x - .006, y0, z1], [x - .006, y1, z1], [x - .006, y1, z0]); };   // reads the right way round from either side
  const stain = (m, blot, a, b, c, d) => { const u = blot ? .51 : .01, flip = rnd() < .5, p = flip ? u + .48 : u, q = flip ? u : u + .48; quad(m, a, b, c, d, WHITE, 0, [p, .01, q, .01, q, .99, p, .99]); };
  const cube = (m, x0, x1, y0, y1, z0, z1, hex, shade) => {
    quad(m, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], hex, shade); quad(m, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], hex, shade); quad(m, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], hex, shade);
    quad(m, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], hex); if (y0 > .3) quad(m, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], hex, [.55, .55, .55, .55]);
  };
  const pierced = (m, x0, x1, y0, y1, holes, hex, z) => {        // a wall with real holes in it, 18 cm deep
    let x = x0; for (const [a, b, c, d] of holes) {
      quad(m, [x, y0, z], [a, y0, z], [a, y1, z], [x, y1, z], hex); if (c > y0) quad(m, [a, y0, z], [b, y0, z], [b, c, z], [a, c, z], hex); quad(m, [a, d, z], [b, d, z], [b, y1, z], [a, y1, z], hex); const k = z - .18, s = [.75, .75, .75, .75];
      quad(m, [a, c, z], [a, c, k], [a, d, k], [a, d, z], hex, s); quad(m, [b, c, k], [b, c, z], [b, d, z], [b, d, k], hex, s); quad(m, [a, c, z], [b, c, z], [b, c, k], [a, c, k], hex); quad(m, [a, d, k], [b, d, k], [b, d, z], [a, d, z], hex, s); x = b;
    }
    quad(m, [x, y0, z], [x1, y0, z], [x1, y1, z], [x, y1, z], hex);
  };
  const cable = (m, a, b, sag, r = .011, hex = '#17181a') => {   // world points [x, up, y]; three-sided, thick enough not to flicker
    const n = 7, l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, sx = -(b[2] - a[2]) / l, sy = (b[0] - a[0]) / l, p = i => { const t = i / n; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]; }, ring = q => [[0, r], [-r, -r * .6], [r, -r * .6]].map(([o, u]) => [q[0] + sx * o, q[1] + u, -(q[2] + sy * o)]);
    for (let i = 0; i < n; i++) { const P = ring(p(i)), Q = ring(p(i + 1)); for (let k = 0; k < 3; k++) { const j = (k + 1) % 3, u = [[-.8, .5], [0, -1], [.8, .5]][k]; m.quad(P[k], Q[k], Q[j], P[j], [sx * u[0], u[1], -sy * u[0]], NONE, rgb(hex)); } }
  };
  const out = (p, x, z) => p.spot(x, z), turnOf = p => Math.atan2(-p.nx, -p.ny) * -1 + Math.PI;      // a model facing -z turned to face the road

  const LIME = ['#ead9b4', '#efe9da', '#dcb48c', '#cfd9cf', '#e6c3ae', '#dfcf8a', '#c4a184', '#b8cad6', '#e9dcc4', '#c9d8b8'], STONE = ['#b7aa98', '#a89a88', '#bda592', '#a5a29b'], DADO = ['#9b4a38', '#4f7f86', '#8a7a5c', '#6f8a6a', '#a8773e'], WOOD = '#5d4631';
  const tally = {}, sides = { 1: [], '-1': [] };
  for (const p of plots) {
    O = p; const { wall, board, bits, cloth, brick, grime } = cell(p.s), h = p.w / 2, g = p.rise, T = g + 3.05, tint = p.old ? pick(['#a34a3c', '#dcc7a2', '#c98f70']) : rnd() < .13 ? '#b98a74' : pick(LIME), stone = pick(STONE), top = T + (p.floors - 1) * 3.05, trim = p.old ? '#d9c39a' : rnd() < .5 ? '#d8cfbf' : tint; sides[p.side].push(p);
    p.outline.forEach((a, i) => walls.add(...a, ...p.outline[(i + 1) % 4]));

    // the body, its raised stone floor, a step and the drain with a slab over it
    const side = (a, b, c, d) => { const bare = rnd() < .65, m = DEPTH / 1.5, n = top / 1.5; quad(bare ? brick : wall, a, b, c, d, bare ? pick(['#ffffff', '#e2d6cc', '#cfc6c0']) : tint, [.6, .6, 1, 1], bare ? [0, 0, m, 0, m, n, 0, n] : NONE); stain(grime, 0, a, b, c, d); };
    side([h, 0, 0], [h, 0, -DEPTH], [h, top, -DEPTH], [h, top, 0]); side([-h, 0, -DEPTH], [-h, 0, 0], [-h, top, 0], [-h, top, -DEPTH]); side([h, 0, -DEPTH], [-h, 0, -DEPTH], [-h, top, -DEPTH], [h, top, -DEPTH]);
    cube(wall, -h, h, 0, g, -3, STEP, stone, [.5, .5, .95, .95]); cube(wall, -.55, .55, 0, g * .5, STEP, STEP + .28, stone, [.6, .6, 1, 1]);
    for (const [a, b] of [[1.2, 1.27], [1.5, 1.57]]) cube(bits, -h, h, 0, .1, a, b, '#8f887c'); quad(bits, [-h, .045, 1.5], [h, .045, 1.5], [h, .045, 1.27], [-h, .045, 1.27], '#1f221b'); if (rnd() < .75) cube(bits, -.75, .75, .08, .15, 1.16, 1.62, '#a59c8d');

    // ground floor: pillars and lintel round an open shop, or a shutter
    const e = .2, dado = rnd() < .5 ? pick(DADO) : tint;
    for (const s of [-1, 1]) { const a = s < 0 ? -h + .015 : h - e, b = a + e - .015; cube(wall, a, b, g, g + 1, -3, .0, dado, [.6, .6, .9, .9]); cube(wall, a, b, g + 1, T, -3, 0, tint); }
    cube(wall, -h + e, h - e, g + 2.65, T, -.3, 0, tint); const L = -h + e, R = h - e, up = g + 2.65;
    if (p.shut) { flat(board, 'shutter' + Math.floor(rnd() * 3), L, R, g, up, -.16, [.75, .75, .9, .9]); if (rnd() < .7) flat(cloth, 'poster' + Math.floor(rnd() * 8), L + .25, L + .85, g + .9, g + 1.72, -.145); }
    else {
      const inside = 'in-' + p.kind, back = -2.9; flat(board, inside, L, R, g, up, back, [.42, .42, .6, .6]);
      const l = L + .012, k = R - .012; pic(board, inside, [l, g, back], [l, g, -.25], [l, up, -.25], [l, up, back], [.42, .75, .8, .5]); pic(board, inside, [k, g, -.25], [k, g, back], [k, up, back], [k, up, -.25], [.75, .42, .5, .8]);
      quad(wall, [L, up, back], [R, up, back], [R, up, -.3], [L, up, -.3], '#d9d2c4', [.4, .4, .6, .6]); cube(bits, -.6, .6, up - .1, up - .05, -1.6, -1.53, [3.2, 3.3, 3.1]);
      if (rnd() < .3) cube(board, L, R, up - .22, up, -.3, -.08, '#7c868a');
      const a = L + .1, b = R - (p.kind === 'cloth' ? .9 : .75); cube(bits, a, b, g, g + .92, -1.25, -.62, p.kind === 'sweets' ? '#cfd4d6' : WOOD); flat(cloth, inside, a + .04, b - .04, g + .1, g + .86, -.605, [.8, .8, 1, 1]); cube(bits, a - .03, b + .03, g + .92, g + .96, -1.3, -.57, '#d5d9da');
      if (rnd() < .75) prop('keeper', out(p, between(a + .3, b - .3), -1.65), g, turnOf(p), between(.95, 1.05), pick(['#f3efe4', '#d9e4ee', '#c9744a', '#4f6f9a', '#e6cf9a', '#8b9a72']));
      // goods set out on the raised floor
      const rows = { kirana: ['sack', 'sack', 'sack', 'crate'], sweets: ['tray', 'stove'], tea: ['stove', 'bench'], steel: ['pan', 'pan', 'bucket'], tools: ['bucket', 'pan', 'bucket'], shoes: ['crate'], books: ['crate'], cloth: ['roll', 'roll'], pooja: ['tray', 'sack'], bangles: ['tray', 'tray'], mobile: [], medical: ['crate'] }[p.kind];
      const room = [-1, 1].flatMap(s => { const r = []; for (let x = .85; x < h - .3; x += .62) r.push(s * x); return r; }); rows.forEach((k, i) => { if (i < room.length) prop(k, out(p, room[(i * 2 + i % 2) % room.length], k === 'bench' ? .6 : .42), g, turnOf(p) + (k === 'bench' || k === 'stove' || k === 'tray' ? 0 : between(-.4, .4)), between(.9, 1.06), k === 'bucket' ? pick(HUES) : k === 'roll' ? pick(HUES) : k === 'sack' ? pick(['#e8d9b0', '#e0b052', '#c77f3a', '#f2ead6', '#8f9a54']) : undefined); });
    }

    // what hangs over the shop: a balcony, a board, an awning
    const balcony = p.floors > 1 && (p.old || rnd() < .62), z = balcony ? 1 : 0, face = balcony ? 1.1 : .1, tall = Math.min(.95, (p.w - .3) / 4.02), low = T - (balcony ? .42 : .55), name = NAMES[p.kind], which = (tally[p.kind] = (tally[p.kind] ?? -1) + 1) % name.length;
    if (balcony) {
      cube(wall, -h + .02, h - .02, T - .07, T + .07, 0, z, trim); const rail = p.old ? 'jali2' : pick(['jali0', 'jali1', 'bars', 'wall']), y = T + .07, Y = y + .92, x = h - .04;
      if (rail === 'wall') { cube(wall, -x, x, y, Y, z - .09, z, tint); for (const s of [-x, x]) cube(wall, Math.min(s, s - Math.sign(s) * .08), Math.max(s, s - Math.sign(s) * .08), y, Y, 0, z - .09, tint); }
      else if (rail === 'bars') { const n = Math.round(p.w / .17); for (let i = 0; i <= n; i++) { const u = -x + 2 * x * i / n; cube(bits, u - .009, u + .009, y, Y, z - .05, z - .032, '#4d5f66'); } for (const s of [-x, x]) for (const o of [.25, .5, .75]) cube(bits, s - .009, s + .009, y, Y, o, o + .018, '#4d5f66'); }
      else { const m = Math.max(1, Math.round(p.w / 1.95)); for (let i = 0; i < m; i++) flat(cloth, rail, -x + 2 * x * i / m, -x + 2 * x * (i + 1) / m, y, Y, z - .04); pic(cloth, rail, [-x, y, 0], [-x, y, z - .04], [-x, Y, z - .04], [-x, Y, 0]); pic(cloth, rail, [x, y, z - .04], [x, y, 0], [x, Y, 0], [x, Y, z - .04]); }
      cube(bits, -x, x, Y, Y + .06, z - .1, z + .01, rail === 'bars' ? '#4d5f66' : trim); for (let k = -1; k <= 1; k++) cube(wall, k * (h - .3) - .06, k * (h - .3) + .06, T - .4, T - .07, 0, .55, trim);
      if (p.old) { const eave = top - .3; for (let k = 0; k <= 3; k++) { const u = -x + .05 + (2 * x - .1) * k / 3; cube(bits, u - .05, u + .05, y, eave, z - .11, z - .01, WOOD); } pic(cloth, 'tin', [-h, eave - .12, z + .35], [h, eave - .12, z + .35], [h, eave + .28, 0], [-h, eave + .28, 0]); flat(cloth, 'jali2', -h, h, eave - .3, eave - .06, z - .05); }
      if (rnd() < .4) for (let i = 0; i < 3; i++) { const u = -h + .5 + i * .72; if (u + .5 < h) flat(cloth, pick(['sari0', 'sari1', 'sari2', 'sari4', 'kurta0', 'kurta3']), u, u + .5, Y - .85, Y + .08, z + .03); }     // washing over the rail
    }
    flat(board, p.kind + which, -h + .12, h - .12, low, low + tall, face, WHITE.concat(1)); cube(bits, -h + .1, h - .1, low - .03, low + tall + .03, face - .09, face - .01, '#3a3c3e');
    if (rnd() < (p.shut ? .35 : .68)) {
      const kind = pick(['tin', 'tin', 'tarp0', 'tarp1', 'tarp2']), y1 = low - .04, y0 = y1 - (balcony ? .16 : .42), z0 = balcony ? 1.62 : 1.5, z1 = balcony ? .3 : .04, dip = kind === 'tin' ? 0 : .07;
      pic(cloth, kind, [-h, y0, z0], [0, y0 - dip, z0], [0, y1 - dip, z1], [-h, y1, z1]); pic(cloth, kind, [0, y0 - dip, z0], [h, y0, z0], [h, y1, z1], [0, y1 - dip, z1]);
      if (kind === 'tin') cube(bits, -h, h, y0 - .05, y0 - .01, z0 - .06, z0 - .02, '#6a5138'); else for (const s of [-1, 1]) pic(cloth, 'fringe' + kind[4], [s < 0 ? -h : 0, y0 - .2 - (s < 0 ? 0 : dip), z0], [s < 0 ? 0 : h, y0 - .2 - (s < 0 ? dip : 0), z0], [s < 0 ? 0 : h, y0 - (s < 0 ? dip : 0), z0], [s < 0 ? -h : 0, y0 - (s < 0 ? 0 : dip), z0]);
      for (const s of [-1, 1]) if (kind !== 'tin' || rnd() < .5) prop('stay', out(p, s * (h - .1), .82), g, 0, (y0 - g) / 2);
    }
    if (!p.shut && HANG[p.kind].length) {                       // goods on hooks along the lintel and at both ends
      const list = HANG[p.kind], start = Math.floor(rnd() * 5), H = up - .25; let i = 0;
      for (let x = L + .02; x < R - .2;) { const n = list[(start + i++) % list.length], [a, b, c, d] = uv[n], tall = n.startsWith('sari') ? 1.35 : n.startsWith('kurta') ? .95 : n === 'pots' || n === 'bags' ? .8 : .78, wide = tall * (c - a) * 2 / (d - b), y = H - tall; if (x + wide > R + .05) break; const mid = x + wide / 2, open = Math.abs(mid) < h * .42 && tall > .7; if (!open) flat(cloth, n, x, x + wide, y, H, .05 + (i % 3) * .04); x += wide * (open ? 1 : 1.06); }
      if (p.kind === 'cloth' || p.kind === 'kirana') for (const s of [-1, 1]) for (let k = 0; k < 2; k++) { const n = list[(start + k + 3) % list.length], y1 = up - .5, x = s * (h - .08), z0 = .12 + k * .36; both(cloth, n, x, y1 - 1.1, y1, z0, z0 + (n.startsWith('strip') ? .25 : .34)); }
    }

    // upper floors with set-back windows, doors, sunshades and shutters
    for (let f = 1; f < p.floors; f++) {
      const y = T + (f - 1) * 3.05, Y = y + 3.05, n = p.old ? 3 : p.w > 4.3 ? 2 : 1, holes = [], fills = [];
      for (let i = 0; i < n; i++) { const mid = -h + p.w * (i + .5) / n, door = p.old || balcony && f === 1 && i === 0, wide = p.old ? .92 : door ? .9 : between(1, 1.3), lo = door ? y + .07 : y + .95, hi = door ? y + 2.25 : y + 2.2; holes.push([mid - wide / 2, mid + wide / 2, lo, hi]); fills.push(p.old ? 'arch' : door ? 'door' : 'window' + (rnd() < .5 ? 0 : 1)); }
      pierced(wall, -h, h, y, Y, holes, tint, 0);
      holes.forEach(([a, b, c, d], i) => {
        if (fills[i] === 'arch') quad(wall, [a, c, -.17], [b, c, -.17], [b, d, -.17], [a, d, -.17], trim); flat(board, fills[i], a, b, c, d, -.15, [.95, .95, .6, .6]); cube(bits, a - .12, b + .12, d + .08, d + .15, 0, p.old ? .12 : .45, trim); if (fills[i][0] === 'w') { cube(bits, a - .06, b + .06, c - .08, c, 0, .1, trim); if (rnd() < .4) { const hex = pick(['#3f6b63', '#6b4a2c', '#4b6f94']); for (const [u, v] of [[a - .5, a - .03], [b + .03, b + .5]]) if (u > -h && v < h) cube(bits, u, v, c, d, .01, .05, hex); } }
      });
      if (f === p.floors - 1 || rnd() < .5) cube(wall, -h, h, Y - .09, Y, 0, .22, trim); if (rnd() < .28) prop('cooler', out(p, h - .55, balcony && f === 1 ? .35 : .28), y + (balcony && f === 1 ? .07 : .35), turnOf(p)); cube(bits, h - .13, h - .05, y, Y, .02, .1, '#8d8a82');
      if (rnd() < .22 && !p.old) { const n = 'poster' + Math.floor(rnd() * 8), z0 = (balcony ? 1.05 : .08), x = -h + .2; both(cloth, n, x, y + 1.1, y + 2.15, z0, z0 + .75); cube(bits, x - .015, x + .015, y + 2.15, y + 2.19, 0, z0 + .75, '#333'); }
    }
    if (p.floors > 1) for (let f = 1; f < p.floors; f++) { const y = T + (f - 1) * 3.05; stain(grime, 0, [-h, y + .3, .008], [h, y + .3, .008], [h, y + 3, .008], [-h, y + 3, .008]); }
    stain(grime, 1, [-h, g + .006, STEP], [h, g + .006, STEP], [h, g + .006, -.6], [-h, g + .006, -.6]); stain(grime, 0, [-h, 0, STEP + .006], [h, 0, STEP + .006], [h, g, STEP + .006], [-h, g, STEP + .006]); if (rnd() < .5) { const z = between(2, 6), w = between(.6, 1.6); stain(grime, 1, [-w, .05, z + w], [w, .05, z + w], [w, .05, z - w], [-w, .05, z - w]); }
    for (let i = 0; i < 5; i++) { const x = between(-h, h), z = between(1.7, 2.9), a = between(.015, .045), hex = pick(['#cfc9ba', '#b39e78', '#9a4a3e', '#b9bfc0', '#8f8a7c']); quad(bits, [x - a, .055, z + a], [x + a, .055, z + a * .6], [x + a * .8, .06, z - a], [x - a, .06, z - a * .7], hex); }     // litter
    // roof
    quad(wall, [-h, top, 0], [h, top, 0], [h, top, -DEPTH], [-h, top, -DEPTH], '#a79f92'); const lip = p.old ? .5 : between(.45, .95); cube(wall, -h, h, top, top + lip, -.12, 0, tint); for (const s of [-h, h - .12]) cube(wall, s, s + .12, top, top + lip, -DEPTH, -.12, tint); if (rnd() < .4) flat(cloth, 'jali0', -h, h, top + lip, top + lip + .4, -.06);
    if (rnd() < .5) prop('tank', out(p, between(-.6, .6), -between(3, 6)), top); if (rnd() < .35) prop('dish', out(p, h - .7, -.7), top + lip, turnOf(p) + 1); if (rnd() < .25) { cube(wall, -h, 0, top, top + 2.3, -DEPTH, -DEPTH + 2.6, tint); }
    if (rnd() < .3) for (let i = 0; i < 6; i++) { const x = -h + .1 + i % 2 * .12, u = i < 2 ? 0 : i < 4 ? h : 2 * h - .3; cube(bits, x + u, x + u + .014, top + lip, top + lip + between(.4, .7), -.08, -.066, '#7a4a30'); }     // rods left for the next floor
    if (rnd() < .45) flat(cloth, 'poster' + Math.floor(rnd() * 8), -h + .01, -h + .19, g + 1.15, g + 1.42, .012);
    for (let i = 0; i < 3; i++) { const y = T + .5 + i * .06, a = out(p, -h, .06 + z * 1.02), b = out(p, h, .06 + z * 1.02); cable(bits, [a[0], y, a[1]], [b[0], y + between(-.1, .1), b[1]], between(.05, .22), .009); }
  }

  // ---------- leaning poles, the tangle of wires, flags across the street ----------
  const poles = []; for (let s = 9, k = 0; s < length - 4; s += 25, k++) { const side = k % 2 ? 1 : -1, [x, y, dx, dy] = at(s), o = W / 2 + 1.25; poles.push({ s, x: x - dy * side * o, y: y + dx * side * o, side, dx, dy }); }
  poles.forEach((q, i) => {
    prop(i % 4 === 2 ? 'mast' : 'pole', [q.x, q.y], 0, Math.atan2(-q.dx, q.dy)); walls.add(q.x - .1, q.y, q.x + .1, q.y); const { bits } = cell(q.s), next = poles[i + 1];
    if (next) for (let k = 0; k < 7; k++) cable(bits, [q.x + (k % 3 - 1) * .3, 7.4 - k * .16, q.y], [next.x + (k % 3 - 1) * .3, 7.4 - k * .16, next.y], between(.5, 1.3), k ? .012 : .024);
    for (const p of plots.filter(p => Math.abs(p.s - q.s) < 15)) { if (rnd() < .3) continue; const x = between(-1, 1), [a, b] = out(p, x, .05); cable(bits, [q.x, between(5.6, 6.8), q.y], [a, p.rise + 3.05 + (p.floors > 1 ? between(1.2, 2.6) : between(.1, .5)), b], between(.2, .9)); }
  });
  for (let s = 14; s < length - 6; s += between(9, 17)) {       // strings of little flags, and one cloth banner
    if (![1, -1].every(k => sides[k].some(p => Math.abs(p.s - s) < p.w / 2 && p.floors > 1))) continue;     // something to tie it to
    const [x, y, dx, dy] = at(s), h = between(5.1, 6.1), a = [x - dy * 6.5, h, y + dx * 6.5], b = [x + dy * 6.5, h + between(-.4, .4), y - dx * 6.5], c = cell(s); cable(c.bits, a, b, .7, .008);
    if (rnd() < .62) for (let i = 1; i < 30; i++) { const t = i / 30, e = 1 / 90, P = u => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - 2.8 * u * (1 - u), -(a[2] + (b[2] - a[2]) * u)], p = P(t - e), q = P(t + e), tip = P(t); tip[1] -= .26; for (const n of [1, -1]) n > 0 ? c.bits.quad(tip, q, q, p, [dx, 0, -dy], NONE, rgb(['#f07818', '#f3c52a', '#d8342b', '#f5efe0', '#2f8a5a'][i % 5])) : c.bits.quad(tip, p, p, q, [-dx, 0, dy], NONE, rgb(['#f07818', '#f3c52a', '#d8342b', '#f5efe0', '#2f8a5a'][i % 5])); }
  }
  for (const s of [length * .3, length * .72]) for (const f of [1, -1]) { const [x, y, dx, dy] = at(s); O = { x, y, nx: dx * f, ny: dy * f }; const { board, bits } = cell(s); flat(board, 'banner', -3.4, 3.4, 4.6, 5.9, .02, [1, 1, 1, 1]); if (f > 0) for (const u of [-1, 1]) { const e = world([u * 3.4, 5.85, 0]), w = world([u * 6.6, 6.2, 0]); cable(bits, [e[0], e[1], -e[2]], [w[0], w[1], -w[2]], .05, .01); } }

  for (const { wall, board, bits, cloth, brick, grime, x, y } of cells.values()) for (const [m, mat, reach] of [[wall, plaster, 900], [brick, raw, 900], [grime, stains, 160], [board, print, 520], [bits, solid, lite ? 110 : 200], [cloth, print, lite ? 130 : 240]]) if (m.i.length) { const mesh = m.mesh(mat); mesh.castShadow = m !== grime; mesh.receiveShadow = true; scene.add(mesh); far.push([mesh, x, y, reach, 0]); if (m === grime || m === bits) mesh.layers.set(1); }

  // ---------- things that repeat ----------
  const steel = '#b9c0c3', dark = '#26282a', loop = (r, y, x, tilt) => [new THREE.TorusGeometry(r, .014, 4, 14), '#17181a', x, y, -.14, one, [tilt, tilt * .6, 0]];
  const models = {
    sack: [join([[lathe([[.2, 0], [.25, .08], [.25, .36], [.27, .46], [.23, .48], [.21, .43]], 12), '#c9b48c'], [ball(.21, 12, 6), '#ffffff', 0, .43, 0, [1, .38, 1]], [box(.1, .12, .006), '#f4f1e6', 0, .6, -.02], [rod(.004, .16, 4), '#777', 0, .52, -.02]]), 80],
    crate: [join([...[0, .1, .2].flatMap(y => [-1, 1].flatMap(s => [[box(.52, .07, .02), '#a8824f', 0, y + .05, s * .18], [box(.02, .07, .36), '#97713f', s * .25, y + .05, 0]])), ...[...Array(18).keys()].map(i => [ball(.055, 7, 5), ['#c8402f', '#e08a1e', '#7fa23a', '#e3c23c'][i % 4], -.19 + i % 6 * .076, .27 + (i * 7 % 3) * .012, -.11 + Math.floor(i / 6) * .11])]), 80],
    pan: [join([[lathe([[.1, 0], [.2, .05], [.24, .17], [.25, .17], [.21, .04]], 16), steel], [lathe([[.1, 0], [.17, .05], [.2, .15], [.18, .16]], 16), '#c98f4a', 0, .17], [lathe([[.08, 0], [.13, .04], [.15, .13], [.05, .17], [.05, .2], [.08, .22]], 16), steel, 0, .32]]), 80],
    bucket: [join([[lathe([[.12, 0], [.16, .26], [.17, .27], [.14, .26], [.11, .02]], 14), '#ffffff'], [lathe([[.12, 0], [.16, .26], [.17, .27], [.14, .26]], 14), '#ffffff', 0, .1], [new THREE.TorusGeometry(.16, .006, 4, 12, Math.PI), '#333', 0, .37]]), 80],
    roll: [join([...[[-.13, .05, .8], [0, .12, .92], [.13, -.06, .74]].flatMap(([x, k, l]) => [[rod(.055, l, 9), '#ffffff', x, l / 2, .1, one, [.16, 0, k]], [rod(.02, l + .05, 6), '#cbb892', x, l / 2 + .01, .1, one, [.16, 0, k]]])]), 80],
    tray: [join([[box(.56, .5, .34), '#c4c9cb', 0, .25], [box(.58, .02, .36), '#8f979a', 0, .51], ...[...Array(24).keys()].map(i => [ball(.042, 7, 5), i % 8 < 4 ? '#e9a53a' : '#f0dfc0', -.24 + i % 8 * .068, .55 + (Math.floor(i / 8) === 1 ? .035 : 0), -.1 + Math.floor(i / 8) * .09])]), 80],
    stove: [join([[box(.62, .55, .44), '#8a5a44', 0, .27], [box(.64, .04, .46), '#5f5a55', 0, .56], [box(.2, .16, .01), '#1a1512', -.12, .2, -.225], [lathe([[.06, .58], [.17, .62], [.22, .72], [.23, .72], [.16, .6]], 16), dark, .14], [lathe([[.1, .58], [.12, .62], [.11, .74], [.05, .79], [.02, .82], [0, .83]], 14), steel, -.16], tube(V(-.26, .66, -.02), V(-.34, .76, -.02), .014)(steel), [new THREE.TorusGeometry(.09, .009, 5, 12, Math.PI), dark, -.16, .78], ...[0, 1, 2, 3].map(i => [rod(.02, .06, 7, .025), '#c98f5a', -.02 + i * .055, .61, -.18])]), 80],
    bench: [join([[box(1, .04, .26), '#7d5a38', 0, .4], ...[-.42, .42].flatMap(x => [-.09, .09].map(z => [box(.04, .4, .04), '#5a3f27', x, .2, z]))]), 80],
    stay: [join([[rod(.018, 2, 6), '#8b7a5c', 0, 1]]), 110],
    cooler: [join([[box(.8, .56, .3), '#dfe0dc', 0, .28], [rod(.2, .02, 18), '#4d5356', -.1, .28, -.155, one, [Math.PI / 2, 0, 0]], [rod(.05, .03, 8), '#999', -.1, .28, -.165, one, [Math.PI / 2, 0, 0]], ...[-.12, 0, .12].map(y => [box(.4, .01, .012), '#e9e9e6', -.1, .28 + y, -.17]), [box(.9, .03, .34), '#666', 0, -.015]]), 140],
    tank: [join([[rod(.55, 1.05, 12), '#1c1c1e', 0, 1.1], [rod(.32, .16, 10), '#1c1c1e', 0, 1.7], ...[.8, 1.1, 1.4].map(y => [rod(.57, .05, 12), '#2a2a2d', 0, y]), [box(1.2, .55, 1.2), '#a5644c', 0, .27]]), 300],
    dish: [join([[lathe([[0, 0], [.2, .03], [.38, .11]], 14), '#c9cdd0', 0, .55, 0, one, [-1, 0, 0]], [rod(.02, .6), '#777', 0, .3], tube(V(0, .5, 0), V(0, .85, -.32), .01)('#777'), [box(.06, .06, .1), '#ddd', 0, .85, -.32]]), 160],
    pole: [join([[rod(.15, 8, 8, .1), '#a19d94', 0, 4, 0, one, [.03, 0, .025]], ...[7.4, 6.8].map(y => [box(1.1, .08, .08), '#5b5e60', -.15, y, .2]), ...[-.5, -.2, .15, .4].map(x => [rod(.04, .14, 7, .03), '#6b3324', x - .15, 7.52, .2]), [box(.34, .46, .2), '#6f7577', 0, 2.5, -.15], [box(.26, .3, .16), '#b9b7ae', -.05, 3.2, -.12], loop(.24, 5.9, -.1, .2), loop(.3, 5.7, .04, -.3), loop(.2, 6.2, .1, .5), loop(.27, 5.5, -.05, .1), [box(.22, .34, .01), '#e9502a', 0, 1.6, -.16], [box(.2, .3, .01), '#f4d21f', .03, 2, -.155]]), 300],
    mast: [join([...[-1, 1].map(s => [rod(.12, 8, 8, .1), '#a19d94', 0, 4, s * .75]), [box(.3, .1, 1.8), '#5b5e60', 0, 3.7], [box(.6, .95, .95), '#7f8784', 0, 4.25], ...[-.4, -.27, -.13, 0, .13, .27, .4].map(z => [box(.78, .7, .04), '#6c7471', 0, 4.2, z]), ...[-.25, 0, .25].map(z => [rod(.05, .3, 8, .03), '#6b3324', 0, 4.87, z]), [box(.09, .09, 1.9), '#5b5e60', 0, 7.4], loop(.26, 6, 0, .3), loop(.2, 5.8, .1, -.2)]), 330],
  };
  const look = tinted(.7, .05), shine = tinted(.3, .7);
  for (const [k, items] of Object.entries(props)) if (k === 'keeper') stay('man', 'idle', items); else { const [geo, reach] = models[k]; scatter(geo, items, 60, lite ? reach * .6 : reach, k === 'pan' ? shine : look); }
  // a strip of worn concrete between the road and the drains, for game.js to lay with the streets
  const strip = []; for (let s = 0; s < length; s += 6) for (const side of [1, -1]) { const e = Math.min(length, s + 6), [x, y, dx, dy] = at(s), [u, v, ex, ey] = at(e), a = side * (W / 2 - .15), b = side * (FRONT - 1.2); strip.push([[x - dy * a, y + dx * a], [u - ey * a, v + ex * a], [u - ey * b, v + ex * b], [x - dy * b, y + dx * b]]); }
  return strip;
}
