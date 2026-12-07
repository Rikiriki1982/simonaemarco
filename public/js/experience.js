// Invito animato in tre scene (versione alternativa, si apre con /?esperienza)
// 1) busta antica con sigillo dorato -> il mulino con nomi e data
// 2) "Conferma la tua presenza" -> si entra nel mulino e compare il modulo
// 3) invio -> la lettera si chiude, due colombe la portano via, parco serale con lucine, tavoli e arco
(function () {
  const root = document.documentElement;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait = ms => new Promise(r => setTimeout(r, reduce ? 0 : ms));

  const css = `
    html.exp-mode header, html.exp-mode footer, html.exp-mode #millToggle { display: none !important; }
    html.exp-mode body > section { display: none !important; }
    html.exp-mode body { min-height: 100vh; }
    html.exp-s2 #hero { display: flex !important; min-height: 100vh; align-items: center; justify-content: center; padding-top: 2rem; padding-bottom: 2rem; animation: expFadeUp 1.2s ease both; }
    html.exp-s2 #hero.exp-leaving { animation: expFadeOut .7s ease forwards; }
    html.exp-s3 #rsvp { display: block !important; padding-top: 2.5rem; animation: expFadeUp 1s ease both; }
    @keyframes expFadeUp { from { opacity: 0; transform: translateY(24px); } to { opacity: 1; transform: none; } }
    @keyframes expFadeOut { to { opacity: 0; transform: scale(.96); } }

    /* ---------- Scena 1: la busta ---------- */
    #expEnvelope { position: fixed; inset: 0; z-index: 100; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 28px;
      background: radial-gradient(ellipse at 50% 45%, #f7ecda 0%, #e8d3b4 55%, #b99a74 100%); perspective: 1400px; transition: opacity .9s ease, transform 1.1s cubic-bezier(.6,0,.9,.4); }
    #expEnvelope.exp-zoom { opacity: 0; transform: scale(3.2); }
    #expEnvelope::before { content: ''; position: absolute; inset: 0; pointer-events: none; opacity: .35;
      background-image: radial-gradient(rgba(120,90,50,.18) 1px, transparent 1px); background-size: 6px 6px; }
    .exp-env { position: relative; width: min(520px, 86vw); aspect-ratio: 1.55; filter: drop-shadow(0 26px 40px rgba(80,55,25,.35)); }
    .exp-env .back { position: absolute; inset: 0; border-radius: 6px; background: linear-gradient(160deg, #efe0c4, #e2cca6); }
    .exp-env .letter { position: absolute; left: 6%; right: 6%; top: 8%; bottom: 6%; border-radius: 4px; z-index: 2;
      background: linear-gradient(180deg, #fffdf7, #f8f0df); box-shadow: 0 2px 6px rgba(0,0,0,.08);
      display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; color: #3d4f3d;
      transition: transform 1.1s cubic-bezier(.3,.7,.3,1); }
    .exp-env .letter .names { font-family: 'Great Vibes', 'Sacramento', cursive; font-size: clamp(30px, 7vw, 52px); color: #8a6a3a; line-height: 1.1; }
    .exp-env .letter .sub { font: 600 clamp(9px, 2vw, 12px)/1.4 Montserrat, sans-serif; letter-spacing: .3em; text-transform: uppercase; color: #6b7d6b; }
    .exp-env .front { position: absolute; inset: 0; z-index: 3; border-radius: 6px;
      background: linear-gradient(200deg, #ead9bb, #dcc39b);
      clip-path: polygon(0 0, 50% 54%, 100% 0, 100% 100%, 0 100%); }
    .exp-env .front::after { content: ''; position: absolute; inset: 0; background:
      linear-gradient(to top right, transparent 49.6%, rgba(120,90,50,.18) 50%, transparent 50.4%) left bottom / 50% 100% no-repeat,
      linear-gradient(to top left, transparent 49.6%, rgba(120,90,50,.18) 50%, transparent 50.4%) right bottom / 50% 100% no-repeat; }
    .exp-env .flap { position: absolute; left: 0; right: 0; top: 0; height: 58%; z-index: 4; transform-origin: 50% 0; transform-style: preserve-3d;
      background: linear-gradient(180deg, #e6d2ae, #d8bd92); clip-path: polygon(0 0, 100% 0, 50% 100%);
      transition: transform .9s cubic-bezier(.4,.1,.3,1); }
    .exp-env.open .flap { transform: rotateX(180deg); }
    .exp-env.flap-back .flap { z-index: 1; }
    .exp-env.rise .letter { transform: translateY(-62%); }
    .exp-env.forward .letter { z-index: 6; transform: translateY(-8%) scale(1.12); box-shadow: 0 18px 40px rgba(80,55,25,.35); }
    .exp-seal { position: absolute; left: 50%; top: 58%; z-index: 5; width: clamp(64px, 16vw, 92px); aspect-ratio: 1; transform: translate(-50%, -50%);
      border-radius: 50%; cursor: pointer; border: 0; padding: 0;
      background: radial-gradient(circle at 35% 30%, #fff2b8 0%, #e9c45c 22%, #c9952e 55%, #8f6418 100%);
      box-shadow: 0 6px 14px rgba(90,60,10,.45), inset 0 -4px 8px rgba(90,60,10,.35), inset 0 3px 6px rgba(255,240,190,.6);
      display: flex; align-items: center; justify-content: center; transition: transform .5s ease, opacity .5s ease; animation: expPulse 2.4s ease-in-out infinite; }
    .exp-seal::before { content: ''; position: absolute; inset: 9%; border-radius: 50%; border: 2px dashed rgba(110,75,15,.45); }
    .exp-seal span { font-family: 'Great Vibes', 'Sacramento', cursive; font-size: clamp(22px, 5vw, 32px); color: #6e4c0f; text-shadow: 0 1px 0 rgba(255,236,170,.7); }
    .exp-seal.broken { transform: translate(-50%, -50%) scale(1.35) rotate(12deg); opacity: 0; animation: none; }
    @keyframes expPulse { 0%,100% { transform: translate(-50%, -50%) scale(1); } 50% { transform: translate(-50%, -50%) scale(1.06); } }
    .exp-hint { position: relative; font: 500 13px/1.4 Montserrat, sans-serif; color: #6b5636; letter-spacing: .08em; animation: expBlink 2.4s ease-in-out infinite; }
    @keyframes expBlink { 0%,100% { opacity: .55; } 50% { opacity: 1; } }

    /* ---------- Scena 3: lettera chiusa e colombe ---------- */
    #rsvp .card-watercolor.exp-folding { transition: transform .8s cubic-bezier(.5,0,.8,.4), opacity .8s ease; transform: scale(.2) translateY(40px); opacity: 0; }
    #expFlight { position: fixed; inset: 0; z-index: 100; pointer-events: none; }
    .exp-mini { position: absolute; left: 50%; top: 50%; width: 120px; height: 78px; margin: -39px 0 0 -60px; perspective: 600px;
      transition: transform 1.9s cubic-bezier(.45,0,.7,.6); }
    .exp-mini .back { position: absolute; inset: 0; border-radius: 4px; background: linear-gradient(160deg, #efe0c4, #e2cca6); box-shadow: 0 10px 22px rgba(60,40,20,.35); }
    .exp-mini .front { position: absolute; inset: 0; border-radius: 4px; background: linear-gradient(200deg, #ead9bb, #dcc39b); clip-path: polygon(0 0, 50% 54%, 100% 0, 100% 100%, 0 100%); }
    .exp-mini .flap { position: absolute; left: 0; right: 0; top: 0; height: 58%; transform-origin: 50% 0; background: linear-gradient(180deg, #e6d2ae, #d8bd92);
      clip-path: polygon(0 0, 100% 0, 50% 100%); transform: rotateX(180deg); transition: transform .7s ease; }
    .exp-mini.closed .flap { transform: rotateX(0); }
    .exp-mini .seal { position: absolute; left: 50%; top: 58%; width: 22px; height: 22px; margin: -11px; border-radius: 50%; opacity: 0; transition: opacity .3s ease .5s;
      background: radial-gradient(circle at 35% 30%, #fff2b8, #e9c45c 30%, #a8761f); }
    .exp-mini.closed .seal { opacity: 1; }
    .exp-mini.away { transform: translate(75vw, -85vh) rotate(-14deg) scale(.6); }
    .exp-dove { position: absolute; left: 50%; top: 50%; width: 110px; height: 74px; transition: transform 1s cubic-bezier(.2,.7,.3,1); }
    .exp-dove svg { width: 100%; height: 100%; overflow: visible; filter: drop-shadow(0 6px 8px rgba(0,0,0,.18)); }
    .exp-dove .wing { transform-box: fill-box; transform-origin: 30% 100%; animation: expFlap .32s ease-in-out infinite alternate; }
    @keyframes expFlap { from { transform: scaleY(1); } to { transform: scaleY(-.7); } }
    .exp-dove.d1 { transform: translate(-60vw, -10vh); }
    .exp-dove.d2 { transform: translate(60vw, -30vh) scaleX(-1); }
    .exp-dove.d1.in { transform: translate(-125px, -70px); }
    .exp-dove.d2.in { transform: translate(15px, -78px); }
    .exp-dove.out { transition: transform 1.9s cubic-bezier(.45,0,.7,.6); }
    .exp-dove.d1.out { transform: translate(calc(75vw - 125px), calc(-85vh - 70px)) rotate(-14deg) scale(.6); }
    .exp-dove.d2.out { transform: translate(calc(75vw + 15px), calc(-85vh - 78px)) rotate(-14deg) scale(.6); }
    #expGlow { position: fixed; inset: 0; z-index: 99; pointer-events: none; opacity: 0; transition: opacity .9s ease;
      background: radial-gradient(circle at 70% 20%, #fff6e2, #f5dcc0 60%, #e9c8b0); }
    #expGlow.on { opacity: 1; }

    /* ---------- Video "trailer" (busta che si apre / si chiude) ---------- */
    #expFilm { position: fixed; inset: 0; z-index: 101; background: #1b140d; overflow: hidden; transition: opacity .8s ease; }
    #expFilm.exp-hide { opacity: 0; pointer-events: none; }
    #expFilm .bg { position: absolute; inset: -8%; background-size: cover; background-position: center; filter: blur(22px) brightness(.75); }
    #expFilm video { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
    @media (max-aspect-ratio: 1/1) { #expFilm video { object-fit: contain; transform: scale(1.7); } }
    #expFilm .tap { position: absolute; inset: 0; border: 0; background: transparent; cursor: pointer; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; padding-bottom: 9vh; }
    #expFilm .ring { position: absolute; left: 50%; top: 51%; width: clamp(70px, 12vw, 120px); aspect-ratio: 1; margin: calc(clamp(70px, 12vw, 120px) / -2) 0 0 calc(clamp(70px, 12vw, 120px) / -2);
      border-radius: 50%; border: 2px solid rgba(255,220,140,.9); box-shadow: 0 0 24px 6px rgba(255,210,120,.55); animation: expRing 1.8s ease-out infinite; pointer-events: none; }
    @keyframes expRing { 0% { transform: scale(.7); opacity: 1; } 100% { transform: scale(1.5); opacity: 0; } }
    #expFilm .hint { font: 600 13px/1.4 Montserrat, sans-serif; letter-spacing: .12em; text-transform: uppercase; color: #fff7e6; text-shadow: 0 2px 10px rgba(0,0,0,.6);
      background: rgba(40,28,15,.35); padding: 10px 18px; border-radius: 999px; backdrop-filter: blur(4px); animation: expBlink 2.4s ease-in-out infinite; }
    #expFilm.playing .tap { display: none; }

    /* ---------- Scena finale: il parco di sera ---------- */
    #expPark { position: fixed; inset: 0; z-index: -1; display: none; overflow: hidden; }
    html.exp-s4 #expPark { display: block; animation: expParkIn 2.4s ease both; }
    html.exp-s4 #millScene, html.exp-s4 #millInside { display: none !important; }
    @keyframes expParkIn { from { transform: scale(1.12); filter: blur(4px); } to { transform: none; filter: none; } }
    #expPark svg { width: 100%; height: 100%; display: block; }
    #expPark .photo { position: absolute; inset: -3%; background-size: cover; background-position: center; opacity: 0; transition: opacity .6s; animation: msKenBurns 45s ease-in-out infinite alternate; }
    #expPark.has-photo .photo { opacity: 1; }
    #expPark.has-photo svg { display: none; }
    #expPark .bulb { animation: expTwinkle var(--t, 2.6s) ease-in-out infinite; animation-delay: var(--d, 0s); }
    #expPark .star { animation: expTwinkle 3.4s ease-in-out infinite; animation-delay: var(--d, 0s); }
    @keyframes expTwinkle { 0%,100% { opacity: .55; } 50% { opacity: 1; } }
    #expFinal { position: fixed; left: 0; right: 0; margin: 0 auto; bottom: 7vh; z-index: 20; width: min(520px, 90vw); display: none; text-align: center;
      background: rgba(255,251,245,.86); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); border: 1px solid rgba(201,169,110,.4);
      border-radius: 24px; padding: 22px 20px; box-shadow: 0 18px 50px -12px rgba(20,15,40,.55); }
    html.exp-s4 #expFinal { display: block; animation: expFadeUp 1s ease 1.4s both; }
    #expFinal h3 { font-family: 'Great Vibes', 'Sacramento', cursive; font-size: 40px; color: #8a6a3a; line-height: 1.1; }
    #expFinal p { font: 400 13px/1.5 Montserrat, sans-serif; color: #3d4f3d; margin: 6px 0 14px; }
    #expFinal button { font: 600 13px/1 Montserrat, sans-serif; border-radius: 999px; padding: 12px 18px; margin: 4px; }
    #expFinal .main { background: #c9a26b; color: #fff; box-shadow: 0 8px 18px -6px rgba(140,100,40,.6); }
    #expFinal .alt { background: transparent; color: #395039; border: 1px solid #c7d6c7; }
  `;

  const DOVE = `<svg viewBox="0 0 120 80" aria-hidden="true">
    <path d="M24 52 L3 44 L9 55 L2 63 L26 57 Z" fill="#eef0f2"/>
    <path d="M20 50 Q38 32 66 38 Q84 28 98 32 Q94 40 86 43 Q80 60 52 61 Q34 61 20 50 Z" fill="#ffffff" stroke="#dfe3e8" stroke-width="1"/>
    <circle cx="93" cy="33" r="7.5" fill="#ffffff" stroke="#dfe3e8" stroke-width="1"/>
    <path d="M99.5 31.5 L108 34 L99.5 36.5 Z" fill="#e3a85a"/>
    <circle cx="95" cy="31.5" r="1.3" fill="#2b2b2b"/>
    <path class="wing" d="M44 43 Q52 6 86 0 Q72 20 68 43 Z" fill="#fbfbfc" stroke="#dfe3e8" stroke-width="1"/>
  </svg>`;

  function parkSvg() {
    // Parco di sera disegnato (si usa se non c'è la foto /media/parco-sera.jpg)
    const bulbs = [];
    const strings = [[0, 120, 1440, 150, 70], [0, 210, 1440, 190, 90], [180, 60, 1260, 70, 60]];
    strings.forEach(([x1, y1, x2, y2, sag], si) => {
      for (let i = 0; i <= 24; i++) {
        const t = i / 24, x = x1 + (x2 - x1) * t, y = y1 + (y2 - y1) * t + sag * 4 * t * (1 - t);
        bulbs.push(`<circle class="bulb" cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="5" fill="#ffe6a3" filter="url(#glow)" style="--t:${(2 + (i % 4) * .5).toFixed(1)}s;--d:${(-(i * .37 + si) % 3).toFixed(2)}s"/>`);
      }
    });
    const curve = ([x1, y1, x2, y2, sag]) => `M${x1} ${y1} Q${(x1 + x2) / 2} ${(y1 + y2) / 2 + sag * 2} ${x2} ${y2}`;
    const stars = Array.from({ length: 40 }, (_, i) => `<circle class="star" cx="${(i * 137) % 1440}" cy="${(i * 53) % 260}" r="${i % 3 ? 1.2 : 1.8}" fill="#fff" style="--d:${-(i % 7) * .5}s"/>`).join('');
    const table = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">
        <ellipse cx="0" cy="0" rx="70" ry="16" fill="#f3e6ea"/><rect x="-70" y="0" width="140" height="44" fill="#e9d7dd"/>
        <ellipse cx="0" cy="44" rx="70" ry="10" fill="#cdb5bf"/>
        <circle cx="-30" cy="-12" r="9" fill="#f2b8c6"/><circle cx="-18" cy="-16" r="8" fill="#e6d5f2"/><circle cx="-8" cy="-11" r="9" fill="#f8dfb8"/>
        <rect x="18" y="-26" width="6" height="16" fill="#fff8e7"/><circle cx="21" cy="-30" r="4" fill="#ffd27a" filter="url(#glow)" class="bulb"/>
        <rect x="34" y="-22" width="5" height="12" fill="#fff8e7"/><circle cx="36.5" cy="-25" r="3.5" fill="#ffd27a" filter="url(#glow)" class="bulb" style="--d:-1s"/>
      </g>`;
    const flowers = Array.from({ length: 26 }, (_, i) => {
      const a = Math.PI * (i / 25), x = 720 - Math.cos(a) * 150, y = 640 - Math.sin(a) * 210;
      const c = ['#f2b8c6', '#e6d5f2', '#f8dfb8', '#ffffff'][i % 4];
      return `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${11 + (i % 3) * 3}" fill="${c}"/><circle cx="${(x + 9).toFixed(0)}" cy="${(y + 6).toFixed(0)}" r="7" fill="#8fae88"/>`;
    }).join('');
    return `<svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b2a55"/><stop offset=".45" stop-color="#5b4572"/><stop offset=".72" stop-color="#b97c86"/><stop offset="1" stop-color="#e9b48f"/></linearGradient>
        <linearGradient id="lawn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4c5e4d"/><stop offset="1" stop-color="#26332a"/></linearGradient>
        <radialGradient id="aisle" cx=".5" cy="0" r="1"><stop offset="0" stop-color="#f5e3c4" stop-opacity=".9"/><stop offset="1" stop-color="#f5e3c4" stop-opacity="0"/></radialGradient>
        <filter id="glow" x="-200%" y="-200%" width="500%" height="500%"><feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      </defs>
      <rect width="1440" height="900" fill="url(#sky)"/>
      ${stars}
      <circle cx="1180" cy="120" r="38" fill="#fff6dc" opacity=".9" filter="url(#glow)"/>
      <path d="M0 520 Q200 470 420 505 T860 490 T1440 500 V900 H0 Z" fill="#3b4a46"/>
      <!-- il mulino sullo sfondo -->
      <g transform="translate(90 330)" opacity=".92">
        <rect x="0" y="60" width="230" height="140" fill="#5a4b4f"/><path d="M-12 64 L115 0 L242 64 Z" fill="#4a3c40"/>
        <rect x="40" y="100" width="26" height="34" fill="#ffd98a" filter="url(#glow)"/><rect x="150" y="100" width="26" height="34" fill="#ffd98a" filter="url(#glow)"/>
        <circle cx="250" cy="170" r="62" fill="none" stroke="#3a2e31" stroke-width="10"/>
        <g stroke="#3a2e31" stroke-width="6"><line x1="250" y1="108" x2="250" y2="232"/><line x1="188" y1="170" x2="312" y2="170"/><line x1="206" y1="126" x2="294" y2="214"/><line x1="294" y1="126" x2="206" y2="214"/></g>
      </g>
      <path d="M0 560 Q360 530 720 545 T1440 550 V900 H0 Z" fill="url(#lawn)"/>
      <path d="M660 900 L700 560 L740 560 L780 900 Z" fill="url(#aisle)" opacity=".7"/>
      <g stroke="#2a2a2a" stroke-width="1.5" fill="none" opacity=".55">${strings.map(s => `<path d="${curve(s)}"/>`).join('')}</g>
      ${bulbs.join('')}
      <!-- l'arco fiorito verso la cerimonia -->
      <path d="M570 640 Q570 420 720 420 Q870 420 870 640" fill="none" stroke="#e8dcc8" stroke-width="12"/>
      ${flowers}
      ${table(250, 640, 1)}${table(1190, 650, 1)}${table(420, 760, 1.25)}${table(1030, 770, 1.25)}
    </svg>`;
  }

  function buildDom() {
    document.head.appendChild(Object.assign(document.createElement('style'), { textContent: css }));
    const env = document.createElement('div');
    env.id = 'expEnvelope';
    env.innerHTML = `
      <div class="exp-env">
        <div class="back"></div>
        <div class="letter"><div class="sub">Ci sposiamo</div><div class="names">Simona &amp; Marco</div><div class="sub" id="expEnvDate"></div></div>
        <div class="front"></div>
        <div class="flap"></div>
        <button type="button" class="exp-seal" aria-label="Apri l'invito"><span>S&amp;M</span></button>
      </div>
      <div class="exp-hint">Tocca il sigillo per aprire l'invito</div>`;
    document.body.appendChild(env);
    const park = document.createElement('div');
    park.id = 'expPark';
    park.innerHTML = `<div class="photo"></div>${parkSvg()}`;
    document.body.appendChild(park);
    const fin = document.createElement('div');
    fin.id = 'expFinal';
    fin.innerHTML = `
      <h3>Grazie di cuore!</h3>
      <p id="expFinalText">La tua risposta è volata dagli sposi. Ti aspettiamo al parco del mulino, sotto le lucine, per festeggiare insieme.</p>
      <button type="button" class="main" data-go="dettagli">Segui l'arco verso la cerimonia</button>
      <button type="button" class="alt" data-go="hero">Vedi tutto l'invito</button>`;
    document.body.appendChild(fin);
    fin.addEventListener('click', e => { const b = e.target.closest('button'); if (b) exitExperience(b.dataset.go); });
    const glow = document.createElement('div'); glow.id = 'expGlow'; document.body.appendChild(glow);

    const img = new Image();
    img.onload = () => { park.querySelector('.photo').style.backgroundImage = `url('${img.src}')`; park.classList.add('has-photo'); };
    img.src = window.innerWidth <= 900 ? '/media/parco-sera-mobile.jpg?v=2' : '/media/parco-sera.jpg?v=2';
  }

  function setScene(n) {
    root.classList.remove('exp-s1', 'exp-s2', 'exp-s3', 'exp-s4');
    root.classList.add('exp-s' + n);
  }

  // ---------- Video "trailer" ----------
  const small = window.innerWidth <= 900;
  const FILM = {
    open: { src: small ? '/media/invito-apertura-mobile.mp4?v=2' : '/media/invito-apertura.mp4?v=2', poster: '/media/invito-busta.jpg?v=2' },
    close: { src: small ? '/media/invito-chiusura-mobile.mp4?v=2' : '/media/invito-chiusura.mp4?v=2', poster: '/media/invito-chiusura.jpg?v=2' },
  };

  function makeFilm(which, withTap) {
    const film = document.createElement('div');
    film.id = 'expFilm';
    film.innerHTML = `<div class="bg" style="background-image:url('${FILM[which].poster}')"></div>
      <video muted playsinline preload="auto" poster="${FILM[which].poster}" src="${FILM[which].src}"></video>
      ${withTap ? '<button type="button" class="tap" aria-label="Apri l\'invito"><span class="ring"></span><span class="hint">Tocca il sigillo per aprire</span></button>' : ''}`;
    document.body.appendChild(film);
    return film;
  }

  // Fa partire il video; finisce quando il video termina (o subito se non si può riprodurre)
  function playFilm(film) {
    const v = film.querySelector('video');
    film.classList.add('playing');
    return new Promise(resolve => {
      let done = false;
      const finish = ok => { if (!done) { done = true; resolve(ok); } };
      v.addEventListener('ended', () => finish(true), { once: true });
      v.addEventListener('error', () => finish(false), { once: true });
      setTimeout(() => finish(!v.paused), 9000);
      const p = v.play();
      if (p && p.catch) p.catch(() => finish(false));
    });
  }

  async function openWithFilm() {
    const film = document.getElementById('expFilm');
    const ok = await playFilm(film);
    await wait(ok ? 1400 : 0);   // il tempo di leggere "Simona & Marco · Oggi Sposi"
    const glow = document.getElementById('expGlow');
    glow.classList.add('on');
    await wait(ok ? 500 : 0);
    document.getElementById('expEnvelope').remove();
    setScene(2);
    const v = document.getElementById('millVideo');
    if (v && v.src) { const p = v.play(); if (p && p.catch) p.catch(() => {}); }
    film.classList.add('exp-hide');
    glow.classList.remove('on');
    await wait(900);
    film.remove();
  }

  // ---------- Scena 1 ----------
  async function openEnvelope() {
    const env = document.querySelector('#expEnvelope .exp-env');
    const seal = env.querySelector('.exp-seal');
    seal.disabled = true;
    seal.classList.add('broken');
    document.querySelector('.exp-hint').style.visibility = 'hidden';
    await wait(450);
    env.classList.add('open');
    await wait(450);
    env.classList.add('flap-back');
    await wait(450);
    env.classList.add('rise');
    await wait(1150);
    env.classList.add('forward');
    await wait(1500);
    setScene(2);
    const scene = document.getElementById('expEnvelope');
    scene.classList.add('exp-zoom');
    const v = document.getElementById('millVideo');
    if (v && v.src) { const p = v.play(); if (p && p.catch) p.catch(() => {}); }
    await wait(1100);
    scene.remove();
  }

  // ---------- Scena 2 ----------
  async function goInside(e) {
    e.preventDefault();
    e.stopPropagation();
    const hero = document.getElementById('hero');
    hero.classList.add('exp-leaving');
    enterMill(true);
    await wait(1900);
    hero.classList.remove('exp-leaving');
    setScene(3);
    window.scrollTo(0, 0);
  }

  // ---------- Scena 3 ----------
  async function sendAway(e) {
    const attending = !e.detail || e.detail.attendance === 'attending';
    document.getElementById('expFinalText').innerText = attending
      ? 'La tua risposta è volata dagli sposi. Ti aspettiamo al parco del mulino, sotto le lucine, per festeggiare insieme.'
      : 'La tua risposta è volata dagli sposi. Ci mancherai: grazie per avercelo fatto sapere!';
    const card = document.querySelector('#rsvp .card-watercolor');
    const flight = document.createElement('div');
    flight.id = 'expFlight';
    flight.innerHTML = `
      <div class="exp-mini"><div class="back"></div><div class="flap"></div><div class="front"></div><div class="seal"></div></div>
      <div class="exp-dove d1">${DOVE}</div><div class="exp-dove d2">${DOVE}</div>`;
    await wait(700);  // lascia partire i coriandoli
    card.classList.add('exp-folding');
    if (!reduce) {
      const film = makeFilm('close', false);
      film.style.opacity = '0';
      await wait(700);
      film.style.opacity = '1';
      const ok = await playFilm(film);
      if (ok) {
        card.classList.remove('exp-folding');
        setScene(4);                       // il parco è l'ultimo fotogramma del video
        window.scrollTo(0, 0);
        film.classList.add('exp-hide');
        await wait(900);
        film.remove();
        return;
      }
      film.remove();
    }
    document.body.appendChild(flight);
    const mini = flight.querySelector('.exp-mini');
    const doves = flight.querySelectorAll('.exp-dove');
    mini.animate([{ transform: 'scale(.2)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { duration: reduce ? 1 : 700, easing: 'ease-out', fill: 'forwards' });
    await wait(650);
    mini.classList.add('closed');
    doves.forEach(d => d.classList.add('in'));
    await wait(1200);
    mini.getAnimations().forEach(a => a.cancel());
    mini.classList.add('away');
    doves.forEach(d => d.classList.add('out'));
    await wait(1300);
    const glow = document.getElementById('expGlow');
    glow.classList.add('on');
    await wait(900);
    flight.remove();
    card.classList.remove('exp-folding');
    setScene(4);
    window.scrollTo(0, 0);
    glow.classList.remove('on');
  }

  function exitExperience(target) {
    root.classList.remove('exp-mode', 'exp-s1', 'exp-s2', 'exp-s3', 'exp-s4');
    document.body.classList.remove('inside-mill');
    const park = document.getElementById('expPark'); if (park) park.remove();
    const fin = document.getElementById('expFinal'); if (fin) fin.remove();
    const v = document.getElementById('millVideo');
    if (v && v.src) { const p = v.play(); if (p && p.catch) p.catch(() => {}); }
    history.replaceState(null, '', '/');
    const el = document.getElementById(target);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function start() {
    buildDom();
    // si riparte sempre da fuori, anche chi aveva già confermato
    document.body.classList.remove('inside-mill');
    const date = document.getElementById('heroDate');
    document.getElementById('expEnvDate').innerText = date ? date.innerText.replace(/ • .*$/, '') : '';
    setScene(1);
    root.classList.remove('exp-loading');
    document.querySelector('#expEnvelope .exp-seal').addEventListener('click', openEnvelope);
    if (!reduce) {
      const film = makeFilm('open', true);
      film.querySelector('video').addEventListener('error', () => film.remove(), { once: true });  // resta la busta disegnata
      film.querySelector('.tap').addEventListener('click', openWithFilm, { once: true });
    }
    document.getElementById('heroRsvpBtn').addEventListener('click', goInside, true);
    document.addEventListener('rsvp-sent', sendAway);
  }

  start();
})();
