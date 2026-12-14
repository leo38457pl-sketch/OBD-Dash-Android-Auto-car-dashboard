/* ===== wspolny silnik OBD Dash (telefon + radio) =====
 * W aplikacji dane i ustawienia daje Native (Kotlin); bez niego (przegladarka) dziala symulacja jazdy. */
const N = window.Native || null;
const nat = (f, ...a) => { try { return N ? N[f](...a) : undefined; } catch (x) { console.log(f, x); } };
const FONTS = { inter: 'Inter, sans-serif', raj: 'Rajdhani, sans-serif', barlow: '"Barlow Condensed", sans-serif', orb: 'Orbitron, sans-serif', mono: '"Share Tech Mono", monospace' };
/* motywy 1:1 z plytki (kolory, czcionka, styl zegara); mu lekko rozjasnione dla czytelnosci malego tekstu */
/* 8 nowych stylow: gradienty, poswiata LED, szklo, karbon, linie skanowania. Pola dodatkowe:
 * bgFill/tileFill - tlo strony i kafelkow (moze byc gradient), shadow/blur - cien i szklo kafelkow,
 * glow - poswiata tekstu, gGlow - poswiata zegara, grad - gradient luku zegara, barFill - pasek w kafelku, nav - tlo dolnego paska */
const THEMES = [
  { name: 'Ciemny',    bg: '#000000', fg: '#ffffff', ac: '#00e676', ac2: '',        mu: '#9a9a9a', tile: '#151515', ln: '#2a2a2a', face: '', ink: '', style: 'bar',  font: 'inter',  onAc: '#000000' },
  { name: 'Jasny',     bg: '#f4f4f1', fg: '#111111', ac: '#0057ff', ac2: '',        mu: '#5e5e5e', tile: '#ffffff', ln: '#d2d2ca', face: '', ink: '', style: 'bar',  font: 'inter',  onAc: '#ffffff' },
  { name: 'Kia Night', bg: '#060203', fg: '#ffe9e9', ac: '#ff2a2a', ac2: '',        mu: '#b48686', tile: '#170808', ln: '#3a1515', face: '', ink: '', style: 'arc',  font: 'raj',    onAc: '#000000' },
  { name: 'Ice Blue',  bg: '#05101c', fg: '#e8f6ff', ac: '#7fd3ff', ac2: '',        mu: '#8eabc4', tile: '#0b1d30', ln: '#2a4560', face: '', ink: '', style: 'arc',  font: 'barlow', onAc: '#05101c' },
  { name: 'Neon Cyber',bg: '#0d0420', fg: '#f2e9ff', ac: '#00f0ff', ac2: '#ff3bd4', mu: '#a690d0', tile: '#1a0b36', ln: '#3a2266', face: '', ink: '', style: 'bar',  font: 'orb',    onAc: '#0d0420' },
  { name: 'Analog',    bg: '#101010', fg: '#f2efe6', ac: '#e3001b', ac2: '',        mu: '#a8a49b', tile: '#1c1c1c', ln: '#333333', face: '#f2efe6', ink: '#151515', style: 'dial', font: 'barlow', onAc: '#ffffff' },
  { name: 'Amber VFD', bg: '#0a0600', fg: '#ffb000', ac: '#ffb000', ac2: '',        mu: '#b88400', tile: '#170e00', ln: '#3d2a00', face: '', ink: '', style: 'seg',  font: 'mono',   onAc: '#0a0600' },
  { name: 'Fosfor',    bg: '#000000', fg: '#5dff7a', ac: '#5dff7a', ac2: '',        mu: '#46a85a', tile: '#05180b', ln: '#13401f', face: '', ink: '', style: 'bar',  font: 'mono',   onAc: '#000000',
    bgFill: 'radial-gradient(90% 75% at 50% 45%, #03200b 0%, #000000 75%)', tileFill: 'linear-gradient(180deg, rgba(93,255,122,0.07), rgba(5,24,11,0.85))',
    shadow: 'inset 0 0 22px rgba(93,255,122,0.10), 0 0 12px rgba(93,255,122,0.08)', glow: '0 0 6px rgba(93,255,122,0.6)', gGlow: 'rgba(93,255,122,0.85)', barFill: 'linear-gradient(90deg, #1f8f3a, #5dff7a)', nav: '#000000' },
  { name: 'Synthwave', bg: '#1a0633', fg: '#fff0fb', ac: '#ff3cc8', ac2: '#22e6ff', mu: '#c8a2dc', tile: '#22093f', ln: '#5e2c8e', face: '', ink: '', style: 'bar', font: 'orb', onAc: '#1a0633',
    bgFill: 'linear-gradient(180deg, #12032a 0%, #2a0a4c 52%, #6a1752 100%)', tileFill: 'linear-gradient(160deg, rgba(255,60,200,0.16), rgba(34,230,255,0.05) 60%, rgba(20,4,40,0.6))', shadow: '0 0 22px rgba(255,60,200,0.18)',
    glow: '0 0 10px rgba(255,60,200,0.55)', gGlow: 'rgba(255,60,200,0.7)', grad: ['#22e6ff', '#ff3cc8'], barFill: 'linear-gradient(90deg, #22e6ff, #ff3cc8)', nav: 'rgba(18,3,42,0.85)' },
  { name: 'Aurora', bg: '#03141a', fg: '#eafffa', ac: '#3dffc2', ac2: '', mu: '#95c1ba', tile: '#0b252b', ln: 'rgba(255,255,255,0.14)', face: '', ink: '', style: 'arc', font: 'inter', onAc: '#03141a',
    bgFill: 'radial-gradient(120% 90% at 0% 0%, #0f6a5b 0%, rgba(15,106,91,0) 55%), radial-gradient(110% 90% at 100% 100%, #253a86 0%, rgba(37,58,134,0) 60%), #03141a',
    tileFill: 'rgba(255,255,255,0.07)', blur: 'blur(16px)', shadow: '0 10px 30px rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,255,255,0.12)',
    grad: ['#3dffc2', '#4aa8ff'], barFill: 'linear-gradient(90deg, #3dffc2, #4aa8ff)', nav: 'rgba(3,20,26,0.6)' },
  { name: 'Lava', bg: '#120806', fg: '#fff1e8', ac: '#ff6a1f', ac2: '', mu: '#b88d7a', tile: '#1e0f0b', ln: '#4a2418', face: '', ink: '', style: 'bar', font: 'raj', onAc: '#120806',
    bgFill: 'radial-gradient(120% 70% at 50% 115%, #8a2106 0%, rgba(138,33,6,0) 60%), linear-gradient(180deg, #1a0b08, #0d0504)', tileFill: 'linear-gradient(170deg, rgba(255,106,31,0.12), rgba(30,15,11,0.92) 55%)', shadow: '0 0 24px rgba(255,80,20,0.15)',
    glow: '0 0 8px rgba(255,106,31,0.45)', grad: ['#ffd23f', '#ff2a00'], gGlow: 'rgba(255,90,20,0.75)', barFill: 'linear-gradient(90deg, #ffd23f, #ff2a00)', nav: 'rgba(18,8,6,0.9)' },
  { name: 'Sunset', bg: '#2a1030', fg: '#fff4ec', ac: '#ffb347', ac2: '', mu: '#ecc3d2', tile: '#3a1638', ln: 'rgba(255,255,255,0.22)', face: '', ink: '', style: 'arc', font: 'inter', onAc: '#2a1030',
    bgFill: 'linear-gradient(160deg, #ff8a4c 0%, #c2366b 45%, #3b1450 100%)', tileFill: 'rgba(30,8,36,0.38)', blur: 'blur(14px)', shadow: '0 10px 28px rgba(40,0,40,0.35), inset 0 1px 0 rgba(255,255,255,0.18)',
    grad: ['#ffe066', '#ff5e7e'], barFill: 'linear-gradient(90deg, #ffe066, #ff5e7e)', nav: 'rgba(42,16,48,0.6)' }
];
const RED = '#ff4d4d', WARN = '#ffa000';
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const fx = (x, d) => x.toFixed(d);
const mmss = x => Math.floor(x / 60) + ':' + String(Math.floor(x % 60)).padStart(2, '0');

/* dane do kafelkow: id, nazwa, jednostka, min, max, funkcja(stan) -> [wartosc tekst, ulamek paska] */
const ITEMS = [
  ['clt', 'Temp. płynu chłodzącego', '°C', -40, 130, s => fx(s.clt, 0)],
  ['vb', 'Napięcie akumulatora', 'V', 10, 16, s => fx(s.vb, 1)],
  ['l100', 'Spalanie chwilowe', '', 0, 20, s => fx(s.l100, 1)],
  ['avg', 'Średnie spalanie', 'l/100', 0, 20, s => s.km > 0.3 ? fx(s.avg, 1) : '–'],
  ['km', 'Dystans trasy', 'km', 0, 100, s => fx(s.km, 1)],
  ['cost', 'Koszt trasy', 'zł', 0, 100, s => fx(s.l * s.price, 2)],
  ['load', 'Obciążenie silnika', '%', 0, 100, s => fx(s.load, 0)],
  ['iat', 'Temp. powietrza dolotowego', '°C', -40, 80, s => fx(s.iat, 0)],
  ['used', 'Zużyte paliwo', 'l', 0, 10, s => fx(s.l, 2)],
  ['c100', 'Koszt 100 km', 'zł', 0, 100, s => s.km > 0.3 ? fx(s.avg * s.price, 2) : '–'],
  ['thr', 'Położenie przepustnicy', '%', 0, 100, s => fx(s.thr, 0)],
  ['map', 'Ciśnienie w kolektorze', 'kPa', 0, 105, s => fx(s.map, 0)],
  ['stft', 'Korekta paliwa krótka', '%', -25, 25, s => fx(s.stft, 1)],
  ['ltft', 'Korekta paliwa długa', '%', -25, 25, s => fx(s.ltft, 1)],
  ['adv', 'Wyprzedzenie zapłonu', '°', -10, 50, s => fx(s.adv, 1)],
  ['run', 'Czas pracy silnika', '', 0, 3600, s => mmss(s.run)],
  ['rpm', 'Obroty', 'obr/min', 0, 8000, s => String(Math.round(s.rpm / 10) * 10)],
  ['spd', 'Prędkość', 'km/h', 0, 200, s => fx(s.spd, 0)]
];
const RAW = { clt: s => s.clt, vb: s => s.vb, l100: s => s.l100, avg: s => s.avg, km: s => s.km, cost: s => s.l * s.price, load: s => s.load, iat: s => s.iat, used: s => s.l, c100: s => s.avg * s.price, thr: s => s.thr, map: s => s.map, stft: s => s.stft, ltft: s => s.ltft, adv: s => s.adv, run: s => s.run, rpm: s => s.rpm, spd: s => s.spd };

/* kody bledow: opis, przyczyny, rozdzialy instrukcji serwisowej Rio YB (jak w poprzedniej aplikacji) */
const MAN = 'https://www.kiamanual.com/kia-rio-yb/';
const PARTS = { ecs: ['Układ sterowania silnika', 'engine_control_system-456'], ecm: ['Sterownik ECM', 'engine_control_module_ecm_-457'], etc: ['Przepustnica ETC', 'etc_electronic_throttle_control_system-458'], maps: ['Czujnik MAP', 'manifold_absolute_pressure_sensor_maps_-459'], iats: ['Czujnik temp. powietrza', 'intake_air_temperature_sensor_iats_-460'], ects: ['Czujnik temp. płynu', 'engine_coolant_temperature_sensor_ects_-461'], ckps: ['Czujnik wału (CKPS)', 'crankshaft_position_sensor_ckps_-462'], cmps: ['Czujnik wałka (CMPS)', 'camshaft_position_sensor_cmps_-463'], ks: ['Czujnik spalania stukowego', 'knock_sensor_ks_-464'], ho2s: ['Sonda lambda', 'heated_oxygen_sensor_ho2s_-465'], aps: ['Pedał gazu (APS)', 'accelerator_position_sensor_aps_-466'], inj: ['Wtryskiwacze', 'injector-467'], pcsv: ['Zawór oczyszczania EVAP', 'purge_control_solenoid_valve_pcsv_-468'], ocv: ['Zawór CVVT (OCV)', 'cvvt_oil_control_valve_ocv_-469'], vis: ['Zawór VIS', 'variable_intake_solenoid_vis_valve-470'] };
const DTC = {
  P0011: ['Wałek rozrządu dolotowy – wyprzedzenie poza zakresem', ['Niski poziom lub zły olej', 'Zatkany zawór OCV / sitko', 'Rozciągnięty łańcuch rozrządu'], ['ocv', 'cmps']],
  P0016: ['Niezgodność położenia wału i wałka rozrządu', ['Przeskoczony łańcuch rozrządu', 'Uszkodzony czujnik CMPS lub CKPS', 'Zawór OCV'], ['cmps', 'ckps', 'ocv']],
  P0030: ['Sonda lambda B1S1 – obwód grzałki', ['Przepalona grzałka (ok. 9 Ω)', 'Uszkodzona wtyczka / przewód', 'Bezpiecznik'], ['ho2s']],
  P0036: ['Sonda lambda B1S2 – obwód grzałki', ['Przepalona grzałka', 'Przewody za katalizatorem'], ['ho2s']],
  P0107: ['Czujnik MAP – niskie napięcie', ['Odłączona wtyczka', 'Zwarcie do masy', 'Uszkodzony czujnik'], ['maps']],
  P0108: ['Czujnik MAP – wysokie napięcie', ['Przerwa w masie czujnika', 'Uszkodzony czujnik'], ['maps']],
  P0112: ['Czujnik temp. powietrza – niskie napięcie', ['Zwarcie w przewodach', 'Uszkodzony czujnik'], ['iats']],
  P0113: ['Czujnik temp. powietrza – wysokie napięcie', ['Odłączona wtyczka', 'Przerwa w obwodzie'], ['iats']],
  P0117: ['Czujnik temp. płynu – niskie napięcie', ['Zwarcie do masy', 'Uszkodzony czujnik'], ['ects']],
  P0118: ['Czujnik temp. płynu – wysokie napięcie', ['Odłączona wtyczka', 'Przerwa w obwodzie'], ['ects']],
  P0122: ['Czujnik położenia przepustnicy – niskie napięcie', ['Uszkodzony korpus przepustnicy', 'Przewody / wtyczka'], ['etc']],
  P0130: ['Sonda lambda B1S1 – nieprawidłowa praca', ['Zużyta sonda', 'Nieszczelny wydech przed sondą', 'Przewody'], ['ho2s']],
  P0133: ['Sonda lambda B1S1 – wolna reakcja', ['Zużyta lub zanieczyszczona sonda', 'Nieszczelność wydechu'], ['ho2s']],
  P0136: ['Sonda lambda B1S2 – nieprawidłowa praca', ['Uszkodzona sonda za katalizatorem', 'Przewody'], ['ho2s']],
  P0171: ['Mieszanka za uboga', ['Nieszczelność dolotu / podciśnienia', 'Zabrudzone wtryskiwacze', 'Niskie ciśnienie paliwa', 'Czujnik MAP'], ['maps', 'inj', 'ho2s']],
  P0172: ['Mieszanka za bogata', ['Cieknący wtryskiwacz', 'Czujnik MAP lub temp. płynu', 'Zawór EVAP otwarty na stałe'], ['inj', 'maps', 'pcsv']],
  P0201: ['Wtryskiwacz cyl. 1 – obwód', ['Wtyczka / przewody', 'Uszkodzony wtryskiwacz'], ['inj']],
  P0300: ['Wypadanie zapłonów – losowe', ['Świece zapłonowe', 'Cewki zapłonowe', 'Nieszczelność dolotu', 'Wtryskiwacze'], ['inj', 'ckps', 'ecs']],
  P0301: ['Wypadanie zapłonu – cylinder 1', ['Świeca / cewka cyl. 1 (zamień z innym cyl.)', 'Wtryskiwacz cyl. 1', 'Kompresja'], ['inj', 'ecs']],
  P0302: ['Wypadanie zapłonu – cylinder 2', ['Świeca / cewka cyl. 2', 'Wtryskiwacz cyl. 2', 'Kompresja'], ['inj', 'ecs']],
  P0303: ['Wypadanie zapłonu – cylinder 3', ['Świeca / cewka cyl. 3', 'Wtryskiwacz cyl. 3', 'Kompresja'], ['inj', 'ecs']],
  P0304: ['Wypadanie zapłonu – cylinder 4', ['Świeca / cewka cyl. 4', 'Wtryskiwacz cyl. 4', 'Kompresja'], ['inj', 'ecs']],
  P0325: ['Czujnik spalania stukowego – obwód', ['Luźny czujnik (moment dokręcenia)', 'Przewody', 'Uszkodzony czujnik'], ['ks']],
  P0335: ['Czujnik położenia wału – obwód', ['Uszkodzony czujnik CKPS', 'Zabrudzone koło impulsowe', 'Przewody'], ['ckps']],
  P0340: ['Czujnik położenia wałka rozrządu – obwód', ['Uszkodzony czujnik CMPS', 'Przewody / wtyczka', 'Łańcuch rozrządu'], ['cmps']],
  P0420: ['Sprawność katalizatora poniżej progu', ['Zużyty katalizator', 'Sonda lambda B1S2', 'Nieszczelny wydech'], ['ho2s', 'ecs']],
  P0443: ['Zawór oczyszczania EVAP – obwód', ['Uszkodzony zawór PCSV', 'Wtyczka / przewody'], ['pcsv']],
  P0444: ['Zawór oczyszczania EVAP – przerwa w obwodzie', ['Odłączona wtyczka', 'Uszkodzona cewka zaworu'], ['pcsv']],
  P0506: ['Obroty biegu jałowego za niskie', ['Zabrudzona przepustnica', 'Nieszczelność dolotu'], ['etc', 'maps']],
  P0507: ['Obroty biegu jałowego za wysokie', ['Nieszczelność dolotu', 'Przepustnica – adaptacja'], ['etc', 'maps']],
  P0562: ['Niskie napięcie zasilania', ['Słaby akumulator', 'Alternator / pasek', 'Korozja klem i mas'], ['ecm']],
  P0605: ['Błąd pamięci sterownika', ['Uszkodzony ECM', 'Zakłócenia zasilania'], ['ecm']],
  P0660: ['Zawór kolektora dolotowego (VIS) – obwód', ['Uszkodzony zawór', 'Przewody'], ['vis']],
  P2135: ['Przepustnica – niezgodność czujników', ['Korpus przepustnicy', 'Przewody / wtyczka'], ['etc', 'aps']]
};

/* symulacja jazdy po miescie (46 s, 5 biegow) - jak tryb demo poprzedniej aplikacji */
const LOOP = [[0, 0], [4, 0], [16, 70], [26, 70], [33, 30], [39, 30], [44, 0], [46, 0]], KR = [0, 118, 66, 45, 35, 29];
const target = t => { t %= 46; for (let i = 1; i < LOOP.length; i++) if (t <= LOOP[i][0]) { const a = LOOP[i - 1], b = LOOP[i]; return a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0]); } return 0; };
function simStep(s, dt) {
  const n = Object.assign({}, s);
  n.t += dt; n.run += dt;
  const prev = n.spd; n.spd += (target(n.t) - n.spd) * Math.min(1, dt * 1.6);
  const acc = (n.spd - prev) / dt;
  n.gear = n.spd < 4 ? 0 : n.spd < 18 ? 1 : n.spd < 34 ? 2 : n.spd < 52 ? 3 : n.spd < 66 ? 4 : 5;
  const want = n.gear ? Math.max(900, n.spd * KR[n.gear]) : 780 + Math.sin(n.t * 3) * 12;
  n.rpm += (want - n.rpm) * Math.min(1, dt * 6);
  n.thr = clamp(acc > 0.3 ? 12 + acc * 9 : n.gear && acc > -0.3 ? 9 : 2, 0, 100);
  n.load = Math.min(100, 18 + n.thr * 0.9); n.map = Math.round(28 + n.load * 0.7);
  n.clt = Math.min(90, n.clt + dt * 0.9); n.iat = 24 + n.load * 0.08;
  n.stft = Math.sin(n.t * 1.7) * 3.5 + (acc < -0.5 ? -8 : 0); n.ltft = 2.3;
  n.vb = 14.1 + Math.sin(n.t / 5) * 0.1; n.adv = n.gear ? 14 + n.rpm / 400 - n.load / 12 : 8;
  /* spalanie z cisnienia w kolektorze (jak na plytce) */
  const rho = n.map * 1000 / (287.05 * (n.iat + 273.15));
  const air = rho * 1.248e-3 * n.rpm / 120 * 0.85 * 1000;
  const lph = air / 14.7 * (1 + (n.stft + n.ltft) / 100) * 3600 / 745 * n.cal / 100;
  n.lph = lph; n.l100 = n.spd > 3 ? lph / n.spd * 100 : lph;
  n.km += n.spd * dt / 3600 * n.dcal / 100; n.l += lph * dt / 3600;
  n.avg = n.km > 0.3 ? n.l / n.km * 100 : 0;
  return n;
}
const SIM0 = { t: 0, run: 0, spd: 0, rpm: 780, gear: 0, thr: 2, load: 20, map: 30, clt: 62, iat: 24, stft: 0, ltft: 2.3, vb: 14.1, adv: 8, lph: 0.8, l100: 0.8, km: 12.4, l: 0.86, avg: 6.9, price: 6.49, cal: 100, dcal: 100 };
const LIVE0 = { t: 0, run: 0, spd: 0, rpm: 0, gear: 0, thr: 0, load: 0, map: 0, clt: 0, iat: 0, stft: 0, ltft: 0, vb: 0, adv: 0, lph: 0, l100: 0, km: 0, l: 0, avg: 0, price: 6.49, cal: 100, dcal: 100 };
const UI_KEYS = ['theme', 'slots', 'tripSlots', 'keep'];

/* zegar: geometria SVG (viewBox 200) */
const pt = (a, r) => [100 + r * Math.sin(a * Math.PI / 180), 100 - r * Math.cos(a * Math.PI / 180)];
const arcD = (a0, a1, r) => { const p = pt(a0, r), q = pt(a1, r); return `M${fx(p[0], 1)} ${fx(p[1], 1)}A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${fx(q[0], 1)} ${fx(q[1], 1)}`; };
const seg = (a, r0, r1) => { const p = pt(a, r0), q = pt(a, r1); return `M${fx(p[0], 1)} ${fx(p[1], 1)}L${fx(q[0], 1)} ${fx(q[1], 1)}`; };
const DEMO_SWEEP = false;
/* kolory stref dla najwazniejszych danych - liczone tylko z biezacej wartosci */
const ZC = { blue: '#3ea6ff', green: '#22d36b', orange: '#ff9f1a', red: '#ff3b30' };
const ZONE = {
  clt: v => v < 70 ? ZC.blue : v < 95 ? ZC.green : v < 100 ? ZC.orange : ZC.red,
  vb: v => v < 11 ? ZC.blue : v < 14.8 ? ZC.green : v < 15 ? ZC.orange : ZC.red,
  rpm: v => v < 5800 ? ZC.green : v < 6500 ? ZC.orange : ZC.red
};
const ZRED = { clt: 100, vb: 15, rpm: 6500 };   /* poczatek czerwonego pola (rpm: redline G4LA) */
const BLINK = (id, v) => id === 'clt' && v >= 105;
const BLINK_CSS = 'obdblink 0.9s linear infinite';
/* skale duzych zegarow: od, do, podzialka glowna, mala, czerwone pole */
const GS = { rpm: [0, 8000, 1000, 500, 6500], spd: [0, 220, 20, 10, 0, 20], clt: [40, 130, 20, 10, 100], vb: [10, 16, 1, 0.5, 15], l100: [0, 20, 5, 1, 0], avg: [0, 20, 5, 1, 0],
  km: [0, 100, 20, 10, 0], cost: [0, 100, 20, 10, 0], load: [0, 100, 20, 10, 0], iat: [-20, 80, 20, 10, 0], used: [0, 10, 2, 1, 0], c100: [0, 100, 20, 10, 0], thr: [0, 100, 20, 10, 0],
  map: [0, 100, 20, 10, 0], stft: [-25, 25, 10, 5, 0], ltft: [-25, 25, 10, 5, 0], adv: [-10, 50, 10, 5, 0], run: [0, 60, 10, 5, 0] };
function gauge(th, gi, v, lo, hi, maj, mn, red, lbl, val, unit, labStep) {
  const max = hi - lo, f = clamp((v - lo) / max, 0, 1);
  let majD = '', minD = '', nums = [], on = '', off = '', redS = '', offRed = '';
  const nT = Math.round(max / mn);
  for (let k = 0; k <= nT; k++) {
    const x = +(lo + k * mn).toFixed(3), a = -135 + 270 * k / nT, big = Math.abs(x / maj - Math.round(x / maj)) < 1e-6;
    if (big) { majD += seg(a, 69, 80); const p = pt(a, 56); if (!labStep || Math.abs(x / labStep - Math.round(x / labStep)) < 1e-6) nums.push({ x: fx(p[0], 1), y: fx(p[1] + 5, 1), t: hi > 1000 ? String(x / 1000) : String(x), col: red && x >= red ? RED : (th.style === 'dial' ? th.ink : th.fg) }); }
    else minD += seg(a, 74, 80);
  }
  const led = th.segCap === 'round', N = led ? 30 : 34;
  for (let i = 0; i < N; i++) {
    const u = (i + 0.5) / N, a = -135 + 270 * u, d = led ? seg(a, 84, 84.2) : seg(a, 72, 90);
    if (u <= f) { if (red && lo + u * max >= red) redS += d; else on += d; } else if (red && lo + u * max >= red) offRed += d; else off += d;
  }
  const hot = red && v >= red;
  return {
    lbl, val, unit, track: arcD(-135, 135, 84), dash: fx(f * 100, 2) + ' 1000',
    col: f < 0.003 ? 'transparent' : hot ? RED : th.hasGrad ? 'url(#gg' + gi + ')' : (th.ac2 && f > 0.5 ? th.ac2 : th.ac),
    gid: 'gg' + gi, fid: 'gf' + gi, faceUrl: 'url(#gf' + gi + ')',
    majD, minD, nums, redD: red ? arcD(-135 + 270 * (red - lo) / max, 135, 92) : '',
    segOn: on, segOff: off, segRed: redS, segOffRed: offRed, onCol: th.ac, anim: 'none', zoneD: red ? arcD(-135 + 270 * (red - lo) / max, 135, 84) : '', zoneEnd: red ? arcD(134.4, 135, 84) : '',
    needle: `rotate(${fx(-135 + 270 * f, 1)} 100 100)`
  };
}
/* ikony */
const IC = {
  dash: 'M4 15a8 8 0 1 1 16 0M12 15l4-5M3 19h18', trip: 'M6 20l4-16M18 20l-4-16M12 6v2M12 11v2M12 16v2',
  dtc: 'M12 3l9 16H3zM12 10v4M12 17v.5', set: 'M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6M19 12h2M3 12h2M12 3v2M12 19v2M17 7l1.4-1.4M5.6 18.4L7 17M17 17l1.4 1.4M5.6 5.6L7 7',
  move: 'M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01',
  ext: 'M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5'
};
const ADAPTERS = [['Vgate iCar2', '00:00:00:00:00:01', 'OBD'], ['OBDII', '00:00:00:00:00:02', 'OBD'], ['Car Audio', '00:00:00:00:00:03', 'Audio'], ['Headphones', '00:00:00:00:00:04', 'Słuchawki']];
const TRIP = {
  km: ['Dystans trasy', s => fx(s.km, 1), () => 'km'], inst: ['Spalanie chwilowe', s => fx(s.l100, 1), s => s.spd > 3 ? 'l/100 km' : 'l/h'],
  avg: ['Średnie spalanie', s => s.km > 0.3 ? fx(s.avg, 1) : '–', () => 'l/100 km'], used: ['Zużyte paliwo', s => fx(s.l, 2), () => 'l'],
  cost: ['Koszt trasy', s => fx(s.l * s.price, 2), () => 'zł'], c100: ['Koszt 100 km', s => s.km > 0.3 ? fx(s.avg * s.price, 2) : '–', () => 'zł'],
  price: ['Cena paliwa', s => fx(s.price, 2), () => 'zł/l']
};
const MIL = 'M5 5h3V3h7v2h3l2 3h3v7h-3l-2 3H8l-3-3H3v-3H1V8h2V5z';
const BAT = 'M2 4h20v13H2zM5 1h4v3H5zm10 0h4v3h-4zM6 10h5v1H6zm8-2h1v2h2v1h-2v2h-1v-2h-2v-1h2z';

class Component extends DCLogic {
  constructor(p) {
    super(p);
    this.state = {
      tab: 'dash', theme: -1, s: N ? LIVE0 : SIM0, conn: N ? 'off' : 'on', adapter: 0, adList: [], adName: 'Vgate iCar2', adMac: '',
      tripSlots: ['km', 'inst', 'avg', 'used', 'cost', 'c100', 'price'],
      slots: ['rpm', 'spd', 'clt', 'vb', 'l100', 'avg', 'km', 'cost', 'load', 'iat'], moving: '', dragFrom: '',
      dtc: 'idle', found: null, open: {}, armClear: 0, armReset: 0, sheet: '', query: '', qcode: '', keep: true, toast: ''
    };
  }
  componentDidMount() {
    if (N) {
      window.onSettings = j => { const o = JSON.parse(j), p = {}; UI_KEYS.forEach(k => { if (o[k] !== undefined && o[k] !== null) p[k] = o[k]; });
        if (Array.isArray(p.slots) && p.slots.length !== 10) { const rest = p.slots.filter(x => x && x !== 'rpm' && x !== 'spd'); p.slots = ['rpm', 'spd'].concat(rest).concat(Array(10).fill(null)).slice(0, 10); } this.__remote = true; this.setState(p); this.__remote = false; };
      window.onObd = j => {
        const o = JSON.parse(j), p = { conn: o.conn, s: Object.assign({}, this.state.s, o.s), adName: o.adName || 'brak', adMac: o.adMac || '' };
        if (o.toast) this.toast(o.toast);
        if (o.dtc) { p.dtc = o.dtc.state; p.found = o.dtc.state === 'idle' ? null : { s: o.dtc.s, p: o.dtc.p }; }
        this.setState(p);
      };
      const s0 = nat('settings'); if (s0) window.onSettings(s0);
      const o0 = nat('snapshot'); if (o0) window.onObd(o0);
      nat('ready');
    } else this.iv = setInterval(() => { if (this.state.conn === 'on') this.setState({ s: simStep(this.state.s, 0.2) }); }, 200);
    installTouchDrag();
  }
  setState(p) {
    super.setState(p);
    if (N && !this.__remote && p && UI_KEYS.some(k => k in p)) { const o = {}; UI_KEYS.forEach(k => o[k] = this.state[k]); nat('saveUi', JSON.stringify(o)); if ('keep' in p) nat('keepScreen', !!this.state.keep); }
  }
  componentWillUnmount() { clearInterval(this.iv); clearTimeout(this.tt); clearTimeout(this.ct); }
  connect() {
    if (N) { this.setState({ sheet: '' }); nat('connect'); return; }
    clearTimeout(this.ct); this.setState({ conn: 'bt', sheet: '' });
    this.ct = setTimeout(() => { this.setState({ conn: 'elm' }); this.ct = setTimeout(() => this.setState({ conn: 'on' }), 900); }, 1100);
  }
  disconnect() { if (N) { nat('disconnect'); return; } clearTimeout(this.ct); this.setState({ conn: 'off' }); }
  /* przestawianie kafelkow: key = 'slots' (zegary) albo 'tripSlots' (trasa) */
  mover(key, i, onEmpty) {
    const st = this.state, tag = key + ':' + i, mv = st.moving;
    const swap = (from, to) => { const a = this.state[key].slice(); [a[from], a[to]] = [a[to], a[from]]; this.setState({ [key]: a, moving: '', dragFrom: '' }); };
    const th = this._th || {};
    return {
      moving: mv === tag, hcol: mv === tag ? th.ac : th.fg, hop: mv === tag ? 1 : 0.35,
      grab: e => { e.stopPropagation(); this.setState({ moving: mv === tag ? '' : tag }); },
      tap: () => {
        if (mv && mv.startsWith(key + ':') && mv !== tag) swap(+mv.split(':')[1], i);
        else if (onEmpty) onEmpty();
      },
      dragStart: e => { try { e.dataTransfer.setData('text/plain', tag); e.dataTransfer.effectAllowed = 'move'; } catch (x) {} this.setState({ dragFrom: tag }); },
      over: e => e.preventDefault(),
      drop: e => { e.preventDefault(); const df = this.state.dragFrom; if (df && df.startsWith(key + ':') && df !== tag) swap(+df.split(':')[1], i); }
    };
  }
  toast(msg) { clearTimeout(this.tt); this.setState({ toast: msg }); this.tt = setTimeout(() => this.setState({ toast: '' }), 2600); }
  setS(k, v) { this.setState({ s: Object.assign({}, this.state.s, { [k]: v }) }); nat('setNum', k, v); }
  renderVals() {
    const st = this.state, s = st.s, R = IS_RADIO;
    const ti = st.theme >= 0 ? clamp(st.theme, 0, THEMES.length - 1) : clamp(THEMES.findIndex(t => t.name === this.props.theme), 0, THEMES.length - 1);
    const T = THEMES[ti];
    const th = Object.assign({}, T, {
      ff: FONTS[T.font], stroke: T.font === 'mono' ? (R ? '1.1px' : '0.5px') : '0px',
      isBar: T.style === 'bar', isArc: T.style === 'arc', isDial: T.style === 'dial', isSeg: T.style === 'seg' || T.style === 'led',
      segCap: T.style === 'led' ? 'round' : 'butt', segW: T.style === 'led' ? 9 : 6, hasGrad: !!T.grad,
      bgFill: T.bgFill || T.bg, tileFill: T.tileFill || T.tile, shadow: T.shadow || 'none', blur: T.blur || 'none', glow: T.glow || 'none', navBg: T.nav || T.bg,
      gFilter: T.gGlow ? 'drop-shadow(0 0 5px ' + T.gGlow + ')' : 'none', g1: (T.grad || [T.ac, T.ac])[0], g2: (T.grad || [T.ac, T.ac])[1], faceEdge: T.faceEdge || T.face, barFill: T.barFill || T.ac,
      isRing: T.style === 'bar' || T.style === 'arc', ticks: T.style === 'arc' || T.style === 'dial',
      trackW: T.style === 'bar' ? 16 : 7, tickC: T.style === 'dial' ? T.ink : T.mu,
      valY: T.style === 'dial' ? 152 : 110, valCol: T.style === 'dial' ? T.ink : T.fg, unitY: T.style === 'dial' ? 170 : 132,
      unitCol: T.style === 'dial' ? '#55524b' : T.mu, valSize: T.font === 'orb' ? 28.6 : 37.4, ac2v: T.ac2 || T.ac,
      fsTripBig: T.font === 'orb' ? '160px' : '220px', fsTrip: T.font === 'orb' ? '81px' : '106px', fsTile: T.font === 'orb' ? '60px' : '76px'
    });
    this._th = th;
    const c = st.conn === 'on', dashS = '–';
    const openPick = () => this.setState(R ? { tab: 'set', moving: '' } : { sheet: 'pick', moving: '' });
    /* duze zegary: dowolne dane, zamienialne z kafelkami */
    const bigs = st.slots.slice(0, 2).map((id, i) => {
      const m = this.mover('slots', i, id ? null : openPick);
      m.border = m.moving ? th.ac : th.ln;
      if (!id) return Object.assign(m, { empty: true, full: false });
      const it = ITEMS.find(x => x[0] === id), g = GS[id], raw = RAW[id](s), v = id === 'run' ? raw / 60 : raw;
      let unit = it[2]; if (id === 'l100') unit = s.spd > 3 ? 'l/100 km' : 'l/h'; if (id === 'run') unit = 'min:s';
      const gg = gauge(th, i, c ? v : g[0], g[0], g[1], g[2], g[3], g[4], it[1], c ? it[5](s) : dashS, unit, g[5]);
      if (ZONE[id] && c) { const zc = ZONE[id](raw); gg.onCol = zc; if (gg.col !== 'transparent') gg.col = zc; gg.segOn = gg.segOn + gg.segRed; gg.segRed = ''; gg.anim = BLINK(id, raw) ? BLINK_CSS : 'none'; }
      return Object.assign(gg, m, { empty: false, full: true, name: it[1] });
    });
    const gauges = bigs;
    const foundAll = st.found ? [...st.found.s.map(x => [x, 's']), ...st.found.p.map(x => [x, 'p'])] : [];
    const milOn = !!(st.found && st.found.s.length);
    /* kafelki: 8 miejsc, puste = null */
    const tiles = st.slots.slice(2).map((id, j) => {
      const i = j + 2, base = this.mover('slots', i, id ? null : openPick);
      base.border = base.moving ? th.ac : th.ln;
      if (!id) return Object.assign(base, { empty: true, full: false });
      const it = ITEMS.find(x => x[0] === id), raw = RAW[id](s);
      let unit = it[2]; if (id === 'l100') unit = s.spd > 3 ? 'l/100' : 'l/h';
      const zc = ZONE[id] ? ZONE[id](raw) : '', hot = !!ZONE[id] && raw >= ZRED[id];
      const zp = ZRED[id] != null ? fx((ZRED[id] - it[3]) / (it[4] - it[3]) * 100, 1) : '';
      return Object.assign(base, {
        empty: false, full: true, label: it[1], val: c ? it[5](s) : dashS, unit,
        w: c ? fx(clamp((raw - it[3]) / (it[4] - it[3]), 0, 1) * 100, 1) + '%' : '0%',
        col: c && hot ? RED : (id === 'cost' || id === 'c100') ? th.ac2v : th.fg, bar: zc || th.barFill,
        track: zp ? 'linear-gradient(90deg, ' + th.ln + ' 0 ' + zp + '%, rgba(255,59,48,0.38) ' + zp + '% 100%)' : th.ln,
        anim: c && BLINK(id, raw) ? BLINK_CSS : 'none'
      });
    });
    const tripTiles = st.tripSlots.map((id, i) => {
      const m = this.mover('tripSlots', i, null), d = TRIP[id];
      return Object.assign(m, { border: m.moving ? th.ac : th.ln, label: d[0], val: d[1](s), unit: d[2](s), col: id === 'cost' ? th.ac2v : th.fg });
    });
    const nSel = st.slots.filter(Boolean).length;
    const toggleItem = id => {
      const a = st.slots.slice(), at = a.indexOf(id);
      if (at >= 0) a[at] = null; else { const e = a.indexOf(null); if (e < 0) { this.toast('Wszystkie 10 miejsc zajęte – najpierw usuń któreś'); return; } a[e] = id; }
      this.setState({ slots: a, moving: '' });
    };
    const items = ITEMS.map(it => {
      const pos = st.slots.indexOf(it[0]);
      const nm = it[1], sp = [...nm.matchAll(/ /g)].map(x => x.index);
      let l1 = nm, l2 = '';
      if (nm.length > 12 && sp.length) { const cut = sp.reduce((a, x) => Math.abs(x - nm.length / 2) < Math.abs(a - nm.length / 2) ? x : a); l1 = nm.slice(0, cut); l2 = nm.slice(cut + 1); }
      return { name: it[1], l1, l2, on: pos >= 0, off: pos < 0, pos: pos >= 0 ? String(pos + 1) : '', bg: pos >= 0 ? th.ac : 'transparent', fg: pos >= 0 ? th.onAc : th.mu, rowBg: pos >= 0 ? th.tile : 'transparent', toggle: () => toggleItem(it[0]) };
    });
    /* kody */
    const card = (code, kind, i) => {
      const d = DTC[code], col = kind === 'p' ? th.mu : kind === 'q' ? th.ac : WARN;
      const tag = kind === 'p' ? 'oczekujący' : kind === 's' ? 'zapisany · kontrolka' : 'wyszukany';
      const keys = d ? d[2] : ['ecs'];
      return {
        code, tag, col, title: d ? d[0] : (code[1] === '1' ? 'Brak opisu – kod producenta (Kia/Hyundai)' : 'Brak opisu w bazie – kod ogólny OBD2'),
        causes: (d ? d[1] : ['Zacznij od rozdziału o układzie sterowania silnika']).map(t => ({ t })),
        open: !!st.open[code], closed: !st.open[code], arrow: st.open[code] ? '▴' : '▾', ncause: String(d ? d[1].length : 1),
        toggle: () => this.setState({ open: Object.assign({}, st.open, { [code]: !st.open[code] }) }),
        links: keys.map(k => ({ name: PARTS[k][0], url: MAN + PARTS[k][1], sent: e => {
          if (N) { if (e) e.preventDefault(); nat('openUrl', MAN + PARTS[k][1], PARTS[k][0]); }
          if (R || !N) this.toast('Otwarto na telefonie: ' + PARTS[k][0]);
        } }))
      };
    };
    const codes = st.qcode ? [card(st.qcode, 'q')] : foundAll.map(x => card(x[0], x[1]));
    const now = Date.now(), armC = now - st.armClear < 5000, armR = now - st.armReset < 5000;
    const nF = foundAll.length;
    const sumT = st.dtc === 'busy' ? 'Odczytywanie…' : st.dtc === 'cleared' ? 'Kody skasowane' : st.found ? (nF ? `Znaleziono ${nF} ${nF === 1 ? 'kod' : nF < 5 ? 'kody' : 'kodów'}` : 'Brak kodów błędów') : 'Kody nieodczytane';
    const sumS = st.found && nF ? `${st.found.s.length} zapisane · ${st.found.p.length} oczekujące` : st.dtc === 'cleared' ? 'Kontrolka zgaśnie, wróci, jeśli usterka nadal jest' : 'Odczytaj, aby sprawdzić sterownik silnika';
    const stepper = (label, key, d, lo, hi, dec, unit, last) => ({
      label, line: last ? 'none' : '1px solid ' + th.ln, val: fx(s[key], dec) + unit,
      dec: () => this.setS(key, Math.max(lo, +((Math.ceil(s[key] / d - 1e-6) - 1) * d).toFixed(3))), inc: () => this.setS(key, Math.min(hi, +((Math.floor(s[key] / d + 1e-6) + 1) * d).toFixed(3)))
    });
    const tabDefs = [['dash', 'Zegary'], ['trip', 'Trasa'], ['dtc', 'Kody błędów'], ['set', 'Ustawienia']];
    return {
      th, bigs, gauges, gauges0: [gauges[0]], gauges1: [gauges[1]], tiles, items, nSelTxt: `Wybrane ${nSel} z 10`, codes, hasCodes: codes.length > 0, noCodes: codes.length === 0,
      emptyTxt: st.dtc === 'busy' ? 'Czytam pamięć sterownika…' : st.dtc === 'cleared' ? 'Kody skasowane. Kontrolka zgaśnie po kilku cyklach jazdy.' : st.found ? 'Sterownik silnika nie zgłasza usterek.' : 'Stuknij „Odczytaj kody”, aby pobrać kody z ECU.',
      isDash: st.tab === 'dash', isTrip: st.tab === 'trip', isDtc: st.tab === 'dtc', isSet: st.tab === 'set',
      tabs: tabDefs.map(([id, label]) => ({ label, short: id === 'dtc' ? 'Kody' : label, icon: IC[id], on: st.tab === id, col: st.tab === id ? th.ac : th.mu, bg: st.tab === id ? th.ac : 'transparent', fg: st.tab === id ? th.onAc : th.fg, badge: id === 'dtc' && nF ? String(nF) : '', hasBadge: id === 'dtc' && nF > 0, pick: () => { this.setState({ tab: id, moving: '' }); requestAnimationFrame(() => document.querySelectorAll('#root *').forEach(el => { if (el.scrollTop) el.scrollTop = 0; })); } })),
      moveIcon: IC.move, extIcon: IC.ext, milD: MIL, batD: BAT,
      milCol: milOn ? WARN : th.ln, batCol: c && s.vb < 12.6 ? RED : th.ln,
      gear: c ? (s.gear ? String(s.gear) : 'N') : dashS, clt: c ? fx(s.clt, 0) : dashS, cltCol: s.clt >= 105 ? RED : th.fg,
      movingHint: !!st.moving, noMoving: !st.moving, moveTxt: 'Dotknij kafelka, z którym zamienić miejsce',
      connDot: c ? th.ac : st.conn === 'off' ? RED : WARN,
      connTxt: { on: 'Odczyt z silnika', off: 'Rozłączono', bt: 'Łączenie z ' + (N ? st.adName : ADAPTERS[st.adapter][0]) + '…', elm: 'Start ELM327…', noad: 'Brak adaptera', ecu: 'Zapłon wyłączony?' }[st.conn] || st.conn,
      toggleConn: () => st.conn === 'off' ? this.connect() : this.disconnect(),
      adName: N ? st.adName : ADAPTERS[st.adapter][0], adMac: N ? st.adMac : ADAPTERS[st.adapter][1],
      connBtnTxt: st.conn === 'off' ? 'Połącz' : c ? 'Rozłącz' : 'Łączenie…',
      connBtnBg: st.conn === 'off' ? th.ac : 'transparent', connBtnFg: st.conn === 'off' ? th.onAc : th.fg,
      openAdapter: () => this.setState({ sheet: 'adapter', adList: N ? JSON.parse(nat('adapters') || '[]') : [] }), sheetAdapter: st.sheet === 'adapter',
      adapters: N ? st.adList.map(a => ({ name: a.name, mac: a.mac, kind: a.kind, on: a.mac === st.adMac, mark: a.mac === st.adMac ? '✓' : '', col: a.mac === st.adMac ? th.ac : th.fg,
        pick: () => { this.setState({ sheet: '' }); nat('pickAdapter', a.mac); } }))
        : ADAPTERS.map((a, i) => ({ name: a[0], mac: a[1], kind: a[2], on: i === st.adapter, mark: i === st.adapter ? '✓' : '', col: i === st.adapter ? th.ac : th.fg,
        pick: () => { this.setState({ adapter: i }); this.connect(); } })),
      noAdapters: !!N && st.adList.length === 0,
      tripMain: [tripTiles[0]], tripRest: tripTiles.slice(1),
      /* trasa */
      trip: { km: fx(s.km, 1), used: fx(s.l, 2), avg: s.km > 0.3 ? fx(s.avg, 1) : '–', cost: fx(s.l * s.price, 2), c100: s.km > 0.3 ? fx(s.avg * s.price, 2) : '–', inst: c ? fx(s.l100, 1) : dashS, instU: s.spd > 3 ? 'l/100 km' : 'l/h', price: fx(s.price, 2) },
      resetTxt: armR ? 'Dotknij ponownie, aby wyzerować' : 'Zeruj trasę', resetBg: armR ? RED : 'transparent', resetFg: armR ? '#000000' : RED,
      resetTrip: () => { if (armR) { this.setState({ s: Object.assign({}, s, { km: 0, l: 0, avg: 0 }), armReset: 0 }); nat('resetTrip'); } else this.setState({ armReset: Date.now() }); },
      /* kody */
      sumT, sumS, readTxt: st.dtc === 'busy' ? 'Odczytywanie…' : st.found ? 'Odczytaj ponownie' : 'Odczytaj kody',
      readDtc: () => { this.setState({ dtc: 'busy', found: null, qcode: '' }); if (N) { nat('readDtc'); return; } setTimeout(() => this.setState({ dtc: 'read', found: { s: ['P0171', 'P0302'], p: ['P0133'] } }), 1300); },
      clearTxt: armC ? 'Na pewno? Dotknij ponownie' : 'Skasuj kody', clearBg: armC ? RED : 'transparent', clearFg: armC ? '#000000' : RED,
      clearDtc: () => {
        if (R) { if (armC) { this.setState({ armClear: 0, dtc: 'busy' }); if (N) { nat('clearDtc'); return; } setTimeout(() => this.setState({ dtc: 'cleared', found: { s: [], p: [] } }), 1000); } else this.setState({ armClear: Date.now() }); }
        else this.setState({ sheet: 'clear' });
      },
      sheetClear: st.sheet === 'clear', sheetPick: st.sheet === 'pick', anySheet: st.sheet !== '',
      openPick: () => this.setState({ sheet: 'pick' }), closeSheet: () => this.setState({ sheet: '' }),
      confirmClear: () => { this.setState({ sheet: '', dtc: 'busy', qcode: '' }); if (N) { nat('clearDtc'); return; } setTimeout(() => this.setState({ dtc: 'cleared', found: { s: [], p: [] } }), 1000); },
      query: st.query, setQuery: e => this.setState({ query: e.target.value.toUpperCase().slice(0, 5) }),
      find: e => { e.preventDefault(); const q = st.query.trim().toUpperCase(); if (/^[PBCU][0-3][0-9A-F]{3}$/.test(q)) this.setState({ qcode: q, open: Object.assign({}, st.open, { [q]: true }) }); else this.toast('Wpisz kod w formacie np. P0420'); },
      clearQuery: () => this.setState({ qcode: '', query: '' }), hasQ: !!st.qcode,
      /* ustawienia */
      steppers: [stepper('Cena paliwa', 'price', 0.05, 3, 12, 2, ' zł/l'), stepper('Korekta spalania', 'cal', 0.1, 50, 150, 1, '%'), stepper('Korekta dystansu', 'dcal', 0.1, 80, 120, 1, '%', true)],
      themes: THEMES.map((t, i) => ({ name: t.name, bg: t.bgFill || t.bg, fg: t.fg, ac: t.ac, ff: FONTS[t.font], ln: i === ti ? th.ac : t.ln, bw: i === ti ? '3px' : '1px', pick: () => this.setState({ theme: i }) })),
      keepBg: st.keep ? th.ac : th.ln, keepJust: st.keep ? 'flex-end' : 'flex-start', toggleKeep: () => this.setState({ keep: !st.keep }),
      toast: st.toast, hasToast: !!st.toast
    };
  }
}
