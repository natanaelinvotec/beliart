// Ateliê ao vivo: desenha a peça personalizada em tempo real (canvas), em centímetros,
// com régua, argola/borla e enfeites. A imagem final vai para o carrinho e para o painel.
// Exposto em window.BELI_ATELIE = { exportar(), resumo() } — usado pelo site.js ao adicionar ao carrinho.

const PX_CM = 96 / 2.54; // 1 cm em pixels CSS
const $ = (s, r = document) => r.querySelector(s);

// ───────── opções ─────────
// Cada estilo parte de um modelo oficial da galeria (ref = foto, padrao = como o ateliê começa)
const GRUPOS = {
  chaveiro: { nome: 'Chaveiro', formatos: ['Osso (pet)', 'Letra', 'Tubo', 'Coração', 'Círculo', 'Gota', 'Estrela', 'Quadrado', 'Hexágono'], tamanhos: { P: 4, M: 5, G: 6.5 }, ferragem: 'argola',
    ref: ['assets/img/pecas/p11.webp', 'Chaveiro pet com nome'], padrao: { formato: 'Osso (pet)', enfeites: ['patinha'], glitter: 'prateado', texto: 'Cacau', corTexto: 'preto', paleta: 3 } },
  lembranca: { nome: 'Lembrancinha', formatos: ['Plaquinha com base', 'Osso (pet)', 'Coração', 'Círculo', 'Estrela', 'Letra'], tamanhos: { P: 5, M: 6, G: 7 }, ferragem: 'argola',
    ref: ['assets/img/pecas/p08.webp', 'Lembrancinhas de chá de bebê'], padrao: { formato: 'Plaquinha com base', enfeites: ['ouro', 'flores'], glitter: '', texto: 'M', corTexto: 'dourado', paleta: 3 } },
  marcador: { nome: 'Marcador de página', formatos: ['Retangular', 'Topo arredondado'], tamanhos: { P: [4, 14], M: [5, 15], G: [6, 17] }, ferragem: 'borla',
    ref: ['assets/img/pecas/p02.webp', 'Marcadores com terço e flores'], padrao: { formato: 'Retangular', enfeites: ['flores', 'terco'], glitter: '', texto: '', corTexto: 'dourado', paleta: 16 } },
  bandeja: { nome: 'Porta-objetos', formatos: ['Redonda', 'Oval', 'Retangular', 'Coração'], tamanhos: { P: [10, 7], M: [14, 10], G: [18, 12] }, ferragem: 'borda',
    ref: ['assets/img/pecas/p05.webp', 'Porta-objetos azul com folha de ouro'], padrao: { formato: 'Redonda', enfeites: ['ouro'], glitter: '', texto: '', corTexto: 'dourado', paleta: 8 } },
  kit: { nome: 'Kit presente', formatos: ['Letra', 'Osso (pet)', 'Coração', 'Círculo', 'Gota', 'Estrela'], tamanhos: { P: 4, M: 5, G: 6 }, ferragem: 'kit',
    ref: ['assets/img/pecas/p01.webp', 'Kit marcador, caneta e chaveiro'], padrao: { formato: 'Letra', enfeites: ['ouro'], glitter: 'prateado', texto: 'B', corTexto: 'branco', paleta: 8 } }
};
const grupoDoTipo = (t) => {
  t = (t || '').toLowerCase();
  if (/marcador/.test(t)) return 'marcador';
  if (/kit/.test(t)) return 'kit';
  if (/lembran/.test(t)) return 'lembranca';
  if (/porta|bandeja|objet|trinket/.test(t)) return 'bandeja';
  return 'chaveiro';
};
const ENFEITES = [
  ['borboletas', 'Borboletas', '🦋'], ['ouro', 'Folha de ouro', '✨'], ['flores', 'Flores secas', '🌸'],
  ['estrelas', 'Estrelinhas', '⭐'], ['perolas', 'Pérolas', '⚪'], ['conchas', 'Conchinhas', '🐚'],
  ['coracoes', 'Coraçõezinhos', '💗'], ['patinha', 'Patinha pet', '🐾'], ['terco', 'Terço', '📿'], ['perolado', 'Efeito perolado', '🫧']
];
const GLITTER = { '': 'Sem glitter', dourado: 'Dourado', prateado: 'Prateado', holografico: 'Holográfico', rose: 'Rosé' };
const METAIS = { dourado: ['#FFF4B8', '#D9A93A', '#8A6A1F'], prateado: ['#FFFFFF', '#C3C8CF', '#6B7280'], rose: ['#FFE6E3', '#E3A19A', '#9C5B5B'] };
const CORES_TEXTO = { dourado: 'Dourado', branco: 'Branco', preto: 'Preto' };

const st = { tipo: 'Chaveiro', formato: 'Osso (pet)', tam: 'M', enfeites: new Set(['patinha']), glitter: 'prateado', texto: 'Cacau', corTexto: 'preto', metal: 'prateado', semente: 7 };

// ───────── utilidades ─────────
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const coresPaleta = () => {
  const p = window.BELI_PALETA;
  const c = (p?.gradiente || '').match(/#[0-9a-f]{6}/gi);
  return c && c.length ? c : ['#4D8DF0', '#9B5CF0', '#F08BCB'];
};
const nomePaleta = () => window.BELI_PALETA?.nome || 'Aurora iridescente';
const grupo = () => GRUPOS[grupoDoTipo(st.tipo)];
const fmtCm = (n) => String(Math.round(n * 10) / 10).replace('.', ',');

// Medidas (cm) da peça conforme formato/tamanho
function medidas(g, formato, tam) {
  const t = g.tamanhos[tam];
  if (Array.isArray(t)) return formato === 'Redonda' ? [t[1], t[1]] : [t[0], t[1]];
  if (formato === 'Gota') return [t * 0.78, t];
  if (formato === 'Osso (pet)') return [t, t * 0.62];
  if (formato === 'Tubo') return [1.6, t * 1.6];
  if (formato === 'Plaquinha com base') return [t * 0.82, t];
  if (formato === 'Coração') return [t, t * 0.92];
  return [t, t];
}

// ───────── formas ─────────
function forma(ctx, f, cx, cy, w, h) {
  ctx.beginPath();
  const r = Math.min(w, h) / 2;
  switch (f) {
    case 'Coração': {
      const top = cy - h * 0.5, bot = cy + h * 0.5;
      ctx.moveTo(cx, bot);
      ctx.bezierCurveTo(cx - w * 0.12, bot - h * 0.12, cx - w * 0.5, cy + h * 0.08, cx - w * 0.5, cy - h * 0.18);
      ctx.bezierCurveTo(cx - w * 0.5, top - h * 0.02, cx - w * 0.06, top - h * 0.04, cx, top + h * 0.2);
      ctx.bezierCurveTo(cx + w * 0.06, top - h * 0.04, cx + w * 0.5, top - h * 0.02, cx + w * 0.5, cy - h * 0.18);
      ctx.bezierCurveTo(cx + w * 0.5, cy + h * 0.08, cx + w * 0.12, bot - h * 0.12, cx, bot);
      break;
    }
    case 'Gota': {
      const rr = w / 2, cyc = cy + h / 2 - rr;
      ctx.moveTo(cx, cy - h / 2);
      ctx.bezierCurveTo(cx + rr * 0.25, cy - h / 2 + rr * 0.6, cx + rr, cyc - rr * 0.6, cx + rr, cyc);
      ctx.arc(cx, cyc, rr, 0, Math.PI);
      ctx.bezierCurveTo(cx - rr, cyc - rr * 0.6, cx - rr * 0.25, cy - h / 2 + rr * 0.6, cx, cy - h / 2);
      break;
    }
    case 'Estrela': {
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5, rad = i % 2 ? r * 0.5 : r;
        ctx[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * rad, cy + Math.sin(a) * rad * 1.02 + r * 0.06);
      }
      break;
    }
    case 'Hexágono': {
      for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 3; ctx[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * r, cy + Math.sin(a) * r); }
      break;
    }
    case 'Osso (pet)': {
      const rr = h * 0.27, L = cx - w / 2 + rr, R = cx + w / 2 - rr;
      ctx.roundRect(L, cy - h * 0.24, R - L, h * 0.48, h * 0.06);
      [[L, cy - h / 2 + rr], [L, cy + h / 2 - rr], [R, cy - h / 2 + rr], [R, cy + h / 2 - rr]].forEach(([a, b]) => { ctx.moveTo(a + rr, b); ctx.arc(a, b, rr, 0, Math.PI * 2); });
      break;
    }
    case 'Tubo': ctx.moveTo(cx - w / 2, cy - h / 2); ctx.lineTo(cx - w / 2, cy + h / 2 - w / 2); ctx.arc(cx, cy + h / 2 - w / 2, w / 2, Math.PI, 0, true); ctx.lineTo(cx + w / 2, cy - h / 2); break;
    case 'Plaquinha com base': ctx.moveTo(cx - w / 2, cy + h / 2); ctx.lineTo(cx - w / 2, cy - h / 2 + w / 2); ctx.arc(cx, cy - h / 2 + w / 2, w / 2, Math.PI, 0); ctx.lineTo(cx + w / 2, cy + h / 2); break;
    case 'Quadrado': case 'Retangular': ctx.roundRect(cx - w / 2, cy - h / 2, w, h, Math.min(w, h) * (f === 'Quadrado' ? 0.16 : 0.1)); break;
    case 'Topo arredondado': ctx.moveTo(cx - w / 2, cy + h / 2 - w * 0.12); ctx.lineTo(cx - w / 2, cy - h / 2 + w / 2); ctx.arc(cx, cy - h / 2 + w / 2, w / 2, Math.PI, 0); ctx.lineTo(cx + w / 2, cy + h / 2 - w * 0.12); ctx.quadraticCurveTo(cx + w / 2, cy + h / 2, cx + w / 2 - w * 0.12, cy + h / 2); ctx.lineTo(cx - w / 2 + w * 0.12, cy + h / 2); ctx.quadraticCurveTo(cx - w / 2, cy + h / 2, cx - w / 2, cy + h / 2 - w * 0.12); break;
    default: ctx.ellipse(cx, cy, w / 2, h / 2, 0, 0, Math.PI * 2);
  }
  ctx.closePath();
}
// Ponto de fixação da argola (topo da peça)
function topo(f, cy, h) {
  if (f === 'Coração') return cy - h * 0.3;
  if (f === 'Estrela') return cy - h / 2 + h * 0.06;
  if (f === 'Osso (pet)') return cy - h * 0.24;
  return cy - h / 2;
}
const letra = () => (st.texto.trim()[0] || 'B').toUpperCase();
const fonte = (px, peso = 700) => `${peso} ${px}px 'Cormorant Garamond', Georgia, serif`;

// Máscara da peça (forma geométrica ou letra) desenhada em preto
function mascara(ctx, f, cx, cy, w, h) {
  if (f === 'Letra') {
    ctx.font = fonte(h * 1.18); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(letra(), cx, cy + h * 0.06);
    ctx.lineWidth = h * 0.08; ctx.lineJoin = 'round'; ctx.strokeText(letra(), cx, cy + h * 0.06);
  } else { forma(ctx, f, cx, cy, w, h); ctx.fill(); }
}

// ───────── enfeites ─────────
function borboleta(ctx, x, y, s, ang, cor) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  const asa = (dx, dy, rx, ry, rot, c1, c2) => {
    const g = ctx.createRadialGradient(dx * 0.4, dy * 0.4, 0, dx, dy, Math.max(rx, ry));
    g.addColorStop(0, c1); g.addColorStop(1, c2);
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(dx, dy, rx, ry, rot, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(30,20,40,.55)'; ctx.lineWidth = s * 0.04; ctx.stroke();
  };
  [-1, 1].forEach((l) => {
    asa(l * s * 0.33, -s * 0.18, s * 0.34, s * 0.25, l * 0.5, cor[0], cor[1]);
    asa(l * s * 0.24, s * 0.2, s * 0.21, s * 0.17, -l * 0.4, cor[0], cor[1]);
    ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.beginPath(); ctx.arc(l * s * 0.45, -s * 0.24, s * 0.04, 0, 7); ctx.fill();
  });
  ctx.strokeStyle = '#2A1F2E'; ctx.lineCap = 'round'; ctx.lineWidth = s * 0.07;
  ctx.beginPath(); ctx.moveTo(0, -s * 0.28); ctx.lineTo(0, s * 0.32); ctx.stroke();
  ctx.lineWidth = s * 0.025; ctx.beginPath(); ctx.moveTo(0, -s * 0.28); ctx.quadraticCurveTo(-s * 0.08, -s * 0.48, -s * 0.16, -s * 0.52); ctx.moveTo(0, -s * 0.28); ctx.quadraticCurveTo(s * 0.08, -s * 0.48, s * 0.16, -s * 0.52); ctx.stroke();
  ctx.restore();
}
function flor(ctx, x, y, s, cor, r) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(r() * 6);
  ctx.fillStyle = 'rgba(90,140,80,.75)'; ctx.beginPath(); ctx.ellipse(s * 0.55, s * 0.35, s * 0.35, s * 0.12, 0.6, 0, 7); ctx.fill();
  for (let i = 0; i < 5; i++) { ctx.rotate((Math.PI * 2) / 5); ctx.fillStyle = cor; ctx.globalAlpha = 0.9; ctx.beginPath(); ctx.ellipse(s * 0.3, 0, s * 0.3, s * 0.17, 0, 0, 7); ctx.fill(); }
  ctx.globalAlpha = 1; ctx.fillStyle = '#F2C94C'; ctx.beginPath(); ctx.arc(0, 0, s * 0.12, 0, 7); ctx.fill();
  ctx.restore();
}
function estrelinha(ctx, x, y, rad, cor) {
  ctx.fillStyle = cor; ctx.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? rad * 0.45 : rad; ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); }
  ctx.closePath(); ctx.fill();
}
function coracaozinho(ctx, x, y, s, cor) { ctx.fillStyle = cor; forma(ctx, 'Coração', x, y, s, s * 0.92); ctx.fill(); }
function concha(ctx, x, y, s, ang) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  const g = ctx.createLinearGradient(0, -s, 0, s * 0.3); g.addColorStop(0, '#FFF6EC'); g.addColorStop(1, '#F2C7B5');
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, s * 0.35); ctx.arc(0, s * 0.35, s * 0.7, Math.PI * 1.15, Math.PI * 1.85); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(170,110,90,.6)'; ctx.lineWidth = s * 0.05;
  for (let i = 0; i < 5; i++) { const a = Math.PI * (1.2 + i * 0.15); ctx.beginPath(); ctx.moveTo(0, s * 0.35); ctx.lineTo(Math.cos(a) * s * 0.68, s * 0.35 + Math.sin(a) * s * 0.68); ctx.stroke(); }
  ctx.restore();
}
function patinha(ctx, x, y, s, cor) {
  ctx.fillStyle = cor;
  ctx.beginPath(); ctx.ellipse(x, y + s * 0.18, s * 0.28, s * 0.22, 0, 0, 7); ctx.fill();
  [[-0.32, -0.12], [-0.12, -0.32], [0.12, -0.32], [0.32, -0.12]].forEach(([a, b]) => { ctx.beginPath(); ctx.ellipse(x + a * s, y + b * s, s * 0.1, s * 0.13, a, 0, 7); ctx.fill(); });
}
function terco(ctx, x, y, w, h, s) {
  // fio de contas descendo em onda, com crucifixo dourado no fim
  const n = Math.max(14, Math.round(h / (s * 0.32))), amp = w * 0.18;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), px = x + w / 2 + Math.sin(t * Math.PI * 2.2) * amp, py = y + h * 0.08 + t * h * 0.72;
    perola(ctx, px, py, s * (i % 11 === 10 ? 0.15 : 0.1));
  }
  const cx = x + w / 2 + Math.sin(Math.PI * 2.2) * amp, cy = y + h * 0.86, k = s * 0.5;
  const g = ctx.createLinearGradient(cx - k, cy, cx + k, cy + k); g.addColorStop(0, '#FFF2B0'); g.addColorStop(1, '#B8862B');
  ctx.fillStyle = g; ctx.fillRect(cx - k * 0.1, cy - k * 0.2, k * 0.2, k * 1.1); ctx.fillRect(cx - k * 0.35, cy + k * 0.1, k * 0.7, k * 0.18);
}
function folhaOuro(ctx, x, y, s, r) {
  const g = ctx.createLinearGradient(x - s, y - s, x + s, y + s); g.addColorStop(0, '#FFF3B0'); g.addColorStop(0.5, '#E2B33E'); g.addColorStop(1, '#A87B1F');
  ctx.fillStyle = g; ctx.globalAlpha = 0.92; ctx.beginPath();
  const n = 6 + Math.floor(r() * 4);
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, q = s * (0.45 + r() * 0.6); ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); }
  ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
}
function perola(ctx, x, y, rad) {
  const g = ctx.createRadialGradient(x - rad * 0.35, y - rad * 0.35, rad * 0.1, x, y, rad);
  g.addColorStop(0, '#FFFFFF'); g.addColorStop(0.7, '#EDE6F2'); g.addColorStop(1, '#BFB3CC');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, rad, 0, 7); ctx.fill();
}
const COR_GLITTER = {
  dourado: () => ['#FFE98A', '#F5C542', '#FFF8D6', '#C9962B'],
  prateado: () => ['#FFFFFF', '#D9DEE5', '#AEB6C2', '#F3F6FA'],
  rose: () => ['#FFD1DC', '#F4A6B8', '#FFE9EF', '#E58AA0'],
  holografico: (r) => [0, 0, 0, 0].map(() => `hsl(${Math.floor(r() * 360)} 95% ${70 + r() * 20}%)`)
};

// Conteúdo de resina dentro de um retângulo (depois recortado pela forma)
function resina(ctx, x, y, w, h, s, semente) {
  const r = rng(semente), cores = coresPaleta();
  const g = ctx.createLinearGradient(x, y, x + w, y + h);
  cores.forEach((c, i) => g.addColorStop(cores.length > 1 ? i / (cores.length - 1) : 0, c));
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
  // veios de resina
  ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    ctx.strokeStyle = i % 2 ? 'rgba(255,255,255,.28)' : cores[Math.floor(r() * cores.length)] + 'AA';
    ctx.lineWidth = s * (0.12 + r() * 0.35);
    ctx.beginPath(); ctx.moveTo(x + r() * w, y);
    ctx.bezierCurveTo(x + r() * w, y + h * 0.3, x + r() * w, y + h * 0.7, x + r() * w, y + h); ctx.stroke();
  }
  const area = (w / s) * (h / s), dentro = () => [x + w * (0.18 + r() * 0.64), y + h * (0.2 + r() * 0.62)];
  const e = st.enfeites, base = Math.min(w, h);
  if (e.has('perolado')) {
    ctx.globalCompositeOperation = 'screen';
    const p = ctx.createLinearGradient(x, y + h, x + w, y); p.addColorStop(0, 'rgba(255,255,255,0)'); p.addColorStop(0.5, 'rgba(255,240,255,.55)'); p.addColorStop(1, 'rgba(200,255,250,.2)');
    ctx.fillStyle = p; ctx.fillRect(x, y, w, h); ctx.globalCompositeOperation = 'source-over';
  }
  if (e.has('ouro')) for (let i = 0; i < Math.round(4 + area / 3); i++) { const [a, b] = dentro(); folhaOuro(ctx, a, b, s * (0.12 + r() * 0.28), r); }
  if (e.has('flores')) { const fl = ['#F9A8D4', '#C4B5FD', '#FFFFFF', '#FDE68A', '#FCA5A5']; for (let i = 0; i < Math.max(2, Math.round(area / 9)); i++) { const [a, b] = dentro(); flor(ctx, a, b, Math.min(s * (0.5 + r() * 0.3), base * 0.22), fl[Math.floor(r() * fl.length)], r); } }
  if (e.has('conchas')) for (let i = 0; i < Math.max(2, Math.round(area / 12)); i++) { const [a, b] = dentro(); concha(ctx, a, b, Math.min(s * 0.45, base * 0.16), r() * 6); }
  if (e.has('coracoes')) for (let i = 0; i < Math.max(3, Math.round(area / 5)); i++) { const [a, b] = dentro(); coracaozinho(ctx, a, b, s * (0.22 + r() * 0.2), ['#F472B6', '#FB7185', '#FFFFFF', '#F5C542'][i % 4]); }
  if (e.has('estrelas')) for (let i = 0; i < Math.max(5, Math.round(area / 2)); i++) { const [a, b] = dentro(); estrelinha(ctx, a, b, s * (0.1 + r() * 0.14), i % 3 ? '#F5C542' : '#FFFFFF'); }
  if (e.has('perolas')) for (let i = 0; i < Math.max(3, Math.round(area / 4)); i++) { const [a, b] = dentro(); perola(ctx, a, b, s * (0.09 + r() * 0.1)); }
  if (e.has('terco')) terco(ctx, x, y, w, h, s);
  if (e.has('patinha')) { const n = w > h ? 1 : 2; for (let i = 0; i < n; i++) patinha(ctx, x + w * (n === 1 ? 0.78 : 0.3 + i * 0.4), y + h * (n === 1 ? 0.42 : 0.82), Math.min(s * 0.9, base * 0.34), st.corTexto === 'branco' ? '#FFFFFF' : '#2A2233'); }
  if (e.has('borboletas')) {
    const cs = [['#7DD3FC', '#1D4ED8'], ['#FDBA74', '#C2410C'], ['#FFFFFF', '#C4B5FD'], ['#FDE68A', '#B7791F'], ['#F9A8D4', '#9D174D']];
    const n = Math.max(1, Math.min(4, Math.round(area / 10)));
    for (let i = 0; i < n; i++) { const [a, b] = n === 1 ? [x + w / 2, y + h * 0.45] : dentro(); borboleta(ctx, a, b, Math.min(s * 1.25, base * (n === 1 ? 0.5 : 0.36)), -0.4 + r() * 0.8, cs[Math.floor(r() * cs.length)]); }
  }
  if (st.glitter) {
    const pal = COR_GLITTER[st.glitter](r);
    for (let i = 0; i < Math.round(area * 28); i++) {
      ctx.fillStyle = pal[i % pal.length]; ctx.globalAlpha = 0.6 + r() * 0.4;
      const rad = Math.max(0.7, s * (0.012 + r() * 0.03));
      ctx.beginPath(); ctx.arc(x + r() * w, y + r() * h, rad, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1; ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = Math.max(0.8, s * 0.02);
    for (let i = 0; i < Math.round(area * 1.5); i++) { const a = x + r() * w, b = y + r() * h, q = s * (0.06 + r() * 0.08); ctx.beginPath(); ctx.moveTo(a - q, b); ctx.lineTo(a + q, b); ctx.moveTo(a, b - q); ctx.lineTo(a, b + q); ctx.stroke(); }
  }
}

function textoNaPeca(ctx, f, cx, cy, w, h) {
  const t = st.texto.trim();
  if (!t || f === 'Letra') return;
  const px = f === 'Plaquinha com base' && t.length <= 2 ? h * 0.45 : Math.min(h * 0.3, (w * (f === 'Osso (pet)' ? 0.62 : 0.82)) / Math.max(1, t.length * 0.5));
  ctx.font = fonte(px); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  let xx = cx, yy = f === 'Gota' ? cy + h * 0.2 : f === 'Coração' ? cy + h * 0.02 : cy + (grupoDoTipo(st.tipo) === 'marcador' ? h * 0.28 : 0);
  if (f === 'Osso (pet)' && st.enfeites.has('patinha')) xx = cx - w * 0.08;
  if (f === 'Plaquinha com base') yy = cy + h * 0.05;
  if (f === 'Tubo') return;
  if (st.corTexto === 'dourado') {
    const g = ctx.createLinearGradient(cx, yy - px / 2, cx, yy + px / 2); g.addColorStop(0, '#FFF2B0'); g.addColorStop(0.5, '#D9A93A'); g.addColorStop(1, '#8A6A1F');
    ctx.fillStyle = g;
  } else ctx.fillStyle = st.corTexto === 'branco' ? '#FFFFFF' : '#1B1530';
  ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = px * 0.08; ctx.shadowOffsetY = px * 0.03;
  ctx.fillText(t, xx, yy); ctx.shadowColor = 'transparent';
}

// Uma peça completa (resina recortada + brilho + borda)
function peca(ctx, f, cx, cy, w, h, s, semente, bandeja) {
  const dpr = ctx.getTransform().a;
  const W = ctx.canvas.width, H = ctx.canvas.height;
  const cam = document.createElement('canvas'); cam.width = W; cam.height = H;
  const c2 = cam.getContext('2d'); c2.setTransform(ctx.getTransform());
  resina(c2, cx - w / 2, cy - h / 2, w, h, s, semente);
  textoNaPeca(c2, f, cx, cy, w, h);
  c2.globalCompositeOperation = 'destination-in'; c2.fillStyle = '#000'; c2.strokeStyle = '#000';
  mascara(c2, f, cx, cy, w, h);
  c2.globalCompositeOperation = 'source-over';
  // sombra colorida (resina é translúcida)
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.shadowColor = 'rgba(60,30,90,.28)'; ctx.shadowBlur = 14 * dpr; ctx.shadowOffsetY = 6 * dpr;
  ctx.drawImage(cam, 0, 0); ctx.restore();
  // brilho e borda
  ctx.save();
  if (f === 'Letra') { ctx.restore(); return; }
  forma(ctx, f, cx, cy, w, h); ctx.clip();
  const hl = ctx.createRadialGradient(cx - w * 0.25, cy - h * 0.3, 0, cx - w * 0.25, cy - h * 0.3, Math.max(w, h) * 0.6);
  hl.addColorStop(0, 'rgba(255,255,255,.55)'); hl.addColorStop(0.35, 'rgba(255,255,255,.12)'); hl.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = hl; ctx.fillRect(cx - w, cy - h, w * 2, h * 2);
  if (bandeja) { forma(ctx, f, cx, cy, w - s * 1.1, h - s * 1.1); ctx.strokeStyle = 'rgba(30,10,50,.18)'; ctx.lineWidth = s * 0.35; ctx.stroke(); ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = s * 0.08; ctx.stroke(); }
  ctx.restore();
  if (f === 'Osso (pet)') return;
  forma(ctx, f, cx, cy, w, h); ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = Math.max(1, s * 0.06); ctx.stroke();
  ctx.strokeStyle = 'rgba(40,20,60,.15)'; ctx.lineWidth = Math.max(0.6, s * 0.025); ctx.stroke();
}

function metal(ctx, x0, y0, x1, y1) {
  const m = METAIS[st.metal], g = ctx.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, m[0]); g.addColorStop(0.5, m[1]); g.addColorStop(1, m[2]); return g;
}
function argola(ctx, cx, yTopo, s) {
  const olho = s * 0.18, jy = yTopo - olho * 0.6, aro = s * 1.25, ay = jy - s * 0.4 - aro;
  ctx.lineWidth = s * 0.09; ctx.strokeStyle = metal(ctx, cx - olho, jy - olho, cx + olho, jy + olho);
  ctx.beginPath(); ctx.arc(cx, jy, olho, 0, 7); ctx.stroke();                       // pino com olhal
  ctx.beginPath(); ctx.ellipse(cx, jy - s * 0.28, s * 0.16, s * 0.3, 0, 0, 7); ctx.stroke(); // elo
  ctx.lineWidth = s * 0.2; ctx.strokeStyle = metal(ctx, cx - aro, ay - aro, cx + aro, ay + aro);
  ctx.beginPath(); ctx.arc(cx, ay, aro, 0, 7); ctx.stroke();                          // argola
  ctx.lineWidth = s * 0.03; ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.arc(cx, ay, aro - s * 0.05, 0.3, 2.4); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.beginPath(); ctx.arc(cx, ay, aro + s * 0.04, 3.6, 4.6); ctx.stroke();
}
function borla(ctx, cx, yTopo, s) {
  const lum = (h) => { const n = parseInt(h.slice(1), 16); return ((n >> 16) * 0.299 + ((n >> 8) & 255) * 0.587 + (n & 255) * 0.114) / 255; };
  const escura = coresPaleta().slice().sort((a, b) => lum(a) - lum(b))[0];
  const cor = lum(escura) > 0.72 ? '#D9468F' : escura, furo = yTopo + s * 0.55;
  ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(cx, furo, s * 0.18, 0, 7); ctx.fill();
  ctx.strokeStyle = metal(ctx, cx - s * 0.2, furo, cx + s * 0.2, furo); ctx.lineWidth = s * 0.07; ctx.stroke();
  ctx.strokeStyle = cor; ctx.lineWidth = s * 0.07; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(cx, furo); ctx.bezierCurveTo(cx - s * 0.6, furo - s * 1.6, cx + s * 0.6, furo - s * 1.6, cx, furo); ctx.stroke();
  const nx = cx, ny = furo - s * 1.25;
  ctx.fillStyle = metal(ctx, nx - s * 0.2, ny, nx + s * 0.2, ny); ctx.fillRect(nx - s * 0.16, ny - s * 0.25, s * 0.32, s * 0.3);
  for (let i = -6; i <= 6; i++) { ctx.lineWidth = s * 0.07; ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.moveTo(nx + i * s * 0.02, ny - s * 0.2); ctx.quadraticCurveTo(nx - s * 0.9 + i * s * 0.05, ny - s * 0.7, nx - s * 1.5 + i * s * 0.06, ny + s * 2.6); ctx.stroke(); }
  ctx.globalAlpha = 1;
}

function tampaTubo(ctx, cx, yTopo, w, s) {
  const cor = coresPaleta().slice(-1)[0], hc = s * 0.9;
  const g = ctx.createLinearGradient(cx - w / 2, 0, cx + w / 2, 0); g.addColorStop(0, cor); g.addColorStop(0.45, '#FFFFFF'); g.addColorStop(1, cor);
  ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(cx - w * 0.6, yTopo - hc, w * 1.2, hc, s * 0.12); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,.12)'; for (let i = 1; i < 5; i++) ctx.fillRect(cx - w * 0.6, yTopo - hc + (i * hc) / 5, w * 1.2, 1);
  return yTopo - hc;
}
function basePlaquinha(ctx, cx, yBase, w, s) {
  const cores = coresPaleta(), bw = w * 1.25, bh = s * 0.7;
  const g = ctx.createLinearGradient(cx - bw / 2, yBase, cx + bw / 2, yBase + bh); cores.forEach((c, i) => g.addColorStop(cores.length > 1 ? i / (cores.length - 1) : 0, c));
  ctx.save(); ctx.shadowColor = 'rgba(60,30,90,.25)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 4;
  ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(cx - bw / 2, yBase, bw, bh, s * 0.15); ctx.fill(); ctx.restore();
  ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.fillRect(cx - bw / 2 + s * 0.1, yBase + s * 0.08, bw - s * 0.2, s * 0.08);
  ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(cx - w * 0.5, yBase, w, s * 0.12);
}
function caneta(ctx, cx, yBase, s, semente) {
  const w = s * 1.05, h = s * 11, top = yBase - s * 14;
  ctx.fillStyle = metal(ctx, cx - w, 0, cx + w, 0);
  ctx.beginPath(); ctx.moveTo(cx - w / 2, yBase - s * 2.2); ctx.lineTo(cx + w / 2, yBase - s * 2.2); ctx.lineTo(cx + w * 0.12, yBase - s * 0.3); ctx.lineTo(cx, yBase); ctx.lineTo(cx - w * 0.12, yBase - s * 0.3); ctx.closePath(); ctx.fill();
  peca(ctx, 'Retangular', cx, top + s * 0.8 + h / 2, w, h, s, semente, false);
  ctx.fillStyle = metal(ctx, cx - w, 0, cx + w, 0); ctx.beginPath(); ctx.roundRect(cx - w * 0.55, top, w * 1.1, s * 0.9, s * 0.2); ctx.fill();
  ctx.fillRect(cx + w * 0.45, top + s * 0.3, s * 0.16, s * 3.2);
}

// ───────── composição ─────────
function layout() {
  const gid = grupoDoTipo(st.tipo), g = GRUPOS[gid];
  const formato = g.formatos.includes(st.formato) ? st.formato : g.formatos[0];
  const ferr = (f, base) => (f === 'Tubo' ? 'tubo' : f === 'Plaquinha com base' ? 'base' : base);
  const cimaDe = (fer) => ({ argola: 3.3, tubo: 4.2, borla: 2.2 }[fer] || 0);
  if (gid === 'kit') {
    const [w, h] = medidas(GRUPOS.chaveiro, formato, 'M'), [mw, mh] = medidas(GRUPOS.marcador, 'Retangular', 'M');
    const fc = ferr(formato, 'argola');
    return [{ f: formato, w, h, cima: cimaDe(fc), baixo: 0, fer: fc }, { f: 'Retangular', w: mw, h: mh, cima: 2.2, baixo: 0, fer: 'borla' }, { f: 'Caneta', w: 1.05, h: 14, cima: 0, baixo: 0, fer: 'caneta' }];
  }
  const [w, h] = medidas(g, formato, st.tam), fer = ferr(formato, g.ferragem);
  return [{ f: formato, w, h, cima: cimaDe(fer), baixo: fer === 'base' ? 0.7 : 0, fer }];
}

function desenhar(cv, cssW, cssH, dpr, { exportar = false } = {}) {
  cv.width = Math.round(cssW * dpr); cv.height = Math.round(cssH * dpr);
  const ctx = cv.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  // fundo do ateliê
  const fundo = ctx.createLinearGradient(0, 0, cssW, cssH); fundo.addColorStop(0, '#FBF7FF'); fundo.addColorStop(1, '#F1F8F8');
  ctx.fillStyle = fundo; ctx.fillRect(0, 0, cssW, cssH);
  ctx.fillStyle = 'rgba(155,92,240,.06)';
  for (let i = 0; i < cssW; i += 18) for (let j = 0; j < cssH; j += 18) ctx.fillRect(i, j, 1.2, 1.2);

  const pecas = layout(), gap = 1.4;
  const larg = (p) => Math.max(p.w * (p.fer === 'base' ? 1.25 : 1), ['argola', 'tubo'].includes(p.fer) ? 2.9 : p.fer === 'borla' ? 2.6 : p.fer === 'caneta' ? 1.3 : 0);
  const totW = pecas.reduce((a, p) => a + larg(p), 0) + gap * (pecas.length - 1);
  const totH = Math.max(...pecas.map((p) => p.h + p.cima + p.baixo));
  const rodape = 78, margem = 22;
  const s = Math.min(PX_CM, (cssW - margem * 2) / totW, (cssH - rodape - margem * 1.4) / totH);
  const realCm = Math.abs(s - PX_CM) < 0.5;

  let x = (cssW - totW * s) / 2;
  const baseY = margem * 0.8 + totH * s;
  pecas.forEach((p, i) => {
    const lw = larg(p) * s, cx = x + lw / 2, w = p.w * s, h = p.h * s, cy = baseY - p.baixo * s - h / 2;
    if (p.fer === 'caneta') { caneta(ctx, cx, baseY, s, st.semente + 77); x += lw + gap * s; return; }
    if (p.fer === 'base') basePlaquinha(ctx, cx, baseY - p.baixo * s, w, s);
    peca(ctx, p.f, cx, cy, w, h, s, st.semente + i * 31, p.fer === 'borda');
    let yt = p.f === 'Letra' ? cy - h * 0.42 : topo(p.f, cy, h);
    if (p.fer === 'tubo') { yt = tampaTubo(ctx, cx, yt, w, s); argola(ctx, cx, yt, s); }
    if (p.fer === 'argola') argola(ctx, cx, yt, s);
    if (p.fer === 'borla') borla(ctx, cx, yt, s);
    x += lw + gap * s;
  });

  // régua em centímetros
  const ry = cssH - rodape + 14, cm = Math.max(1, Math.ceil(totW)), rx = (cssW - cm * s) / 2;
  ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.strokeStyle = '#CBB8E8'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.roundRect(rx - 6, ry - 4, cm * s + 12, 26, 6); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#6B5A86'; ctx.fillStyle = '#6B5A86'; ctx.font = "600 9px 'Outfit', system-ui, sans-serif"; ctx.textAlign = 'center';
  for (let i = 0; i <= cm * 2; i++) {
    const xx = rx + (i * s) / 2, inteiro = i % 2 === 0;
    ctx.beginPath(); ctx.moveTo(xx, ry - 4); ctx.lineTo(xx, ry - 4 + (inteiro ? 10 : 6)); ctx.stroke();
    if (inteiro && (s > 14 || (i / 2) % 2 === 0)) ctx.fillText(String(i / 2), xx, ry + 17);
  }
  // legenda
  const p0 = pecas[0], med = pecas.length > 1 ? 'chaveiro + marcador + caneta' : `${fmtCm(p0.w)} × ${fmtCm(p0.h)} cm`;
  ctx.textAlign = 'center'; ctx.fillStyle = '#2A2233'; ctx.font = "600 13px 'Outfit', system-ui, sans-serif";
  ctx.fillText(`${grupo().nome} · ${med}`, cssW / 2, cssH - 26);
  ctx.fillStyle = realCm ? '#1E9C9A' : '#9A7420'; ctx.font = "500 11px 'Outfit', system-ui, sans-serif";
  ctx.fillText(realCm ? '✓ tamanho real aproximado' : 'escala reduzida para caber · confira na régua', cssW / 2, cssH - 10);
  if (exportar) { ctx.textAlign = 'left'; ctx.fillStyle = '#7C3AED'; ctx.font = "700 13px 'Outfit', system-ui, sans-serif"; ctx.fillText('Beli Art ✦ prévia do cliente', 12, 20); }
  return realCm;
}

// ───────── interface ─────────
function resumo() {
  const pecas = layout(), p = pecas[0], enf = ENFEITES.filter(([k]) => st.enfeites.has(k)).map(([, n]) => n.toLowerCase());
  return [
    `Formato ${p.f}${p.f === 'Letra' ? ' "' + letra() + '"' : ''}`,
    pecas.length > 1 ? 'chaveiro + marcador + caneta' : `${fmtCm(p.w)}×${fmtCm(p.h)} cm (${st.tam})`,
    `Modelo de referência: ${grupo().ref[1]}`,
    `Paleta ${nomePaleta()}`,
    enf.length ? 'Enfeites: ' + enf.join(', ') : '',
    st.glitter ? `Glitter ${GLITTER[st.glitter].toLowerCase()}` : '',
    st.texto.trim() ? `Texto "${st.texto.trim()}" (${CORES_TEXTO[st.corTexto].toLowerCase()})` : '',
    ['argola', 'borla', 'tubo'].includes(p.fer) || pecas.length > 1 ? `Metal ${st.metal === 'rose' ? 'rosé' : st.metal}` : ''
  ].filter(Boolean).join(' · ');
}
function exportar() {
  const cv = document.createElement('canvas');
  desenhar(cv, 420, 420, 1.5, { exportar: true });
  let url = cv.toDataURL('image/webp', 0.82);
  if (!url.startsWith('data:image/webp')) url = cv.toDataURL('image/jpeg', 0.82);
  if (url.length > 170000) url = cv.toDataURL(url.startsWith('data:image/webp') ? 'image/webp' : 'image/jpeg', 0.6);
  return url;
}
window.BELI_ATELIE = { exportar, resumo };

function chip(nome, ativo, attrs, conteudo) {
  return `<button type="button" class="at-chip ${ativo ? 'on' : ''}" aria-pressed="${ativo}" ${attrs}>${conteudo || nome}</button>`;
}
function controles() {
  const g = grupo(), gid = grupoDoTipo(st.tipo);
  if (!g.formatos.includes(st.formato)) st.formato = g.formatos[0];
  const temMetal = ['argola', 'borla', 'kit'].includes(g.ferragem);
  $('#at-formatos').innerHTML = g.formatos.map((f) => chip(f, f === st.formato, `data-formato="${f}"`)).join('');
  $('#at-ref').innerHTML = `<button type="button" class="at-ref-foto" data-ref="${g.ref[0]}" aria-label="Ampliar foto do modelo oficial"><img src="${g.ref[0]}" alt="${g.ref[1]}" loading="lazy"></button>
    <div><small>Modelo oficial de referência</small><b>${g.ref[1]}</b><span>A prévia começa parecida com ele. Mude o que quiser.</span></div>`;
  $('#at-tamanhos').innerHTML = gid === 'kit' ? '<small class="at-obs">Kit: chaveiro 5 cm + marcador 5×15 cm + caneta</small>' :
    Object.entries(g.tamanhos).map(([k, v]) => { const [w, h] = medidas(g, st.formato, k); return chip(k, k === st.tam, `data-tam="${k}"`, `<b>${k}</b> ${fmtCm(w)}×${fmtCm(h)} cm`); }).join('');
  $('#at-enfeites').innerHTML = ENFEITES.map(([k, n, ic]) => chip(n, st.enfeites.has(k), `data-enfeite="${k}"`, `<span aria-hidden="true">${ic}</span> ${n}`)).join('');
  $('#at-glitter').innerHTML = Object.entries(GLITTER).map(([k, n]) => chip(n, k === st.glitter, `data-glitter="${k}"`, `<i class="at-bolinha at-g-${k || 'sem'}"></i>${n}`)).join('');
  $('#at-cortexto').innerHTML = Object.entries(CORES_TEXTO).map(([k, n]) => chip(n, k === st.corTexto, `data-cortexto="${k}"`)).join('');
  $('#at-metal-bloco').hidden = !temMetal;
  $('#at-metal').innerHTML = Object.keys(METAIS).map((k) => chip(k, k === st.metal, `data-metal="${k}"`, `<i class="at-bolinha" style="background:linear-gradient(135deg,${METAIS[k].join(',')})"></i>${k === 'rose' ? 'Rosé' : k[0].toUpperCase() + k.slice(1)}`)).join('');
  $('#at-texto-rotulo').textContent = st.formato === 'Letra' ? 'Letra da peça' : 'Nome ou frase (opcional)';
}
let quadro = 0;
function render() {
  cancelAnimationFrame(quadro);
  quadro = requestAnimationFrame(() => {
    const cv = $('#at-canvas'); if (!cv) return;
    const w = cv.parentElement.clientWidth, h = Math.min(540, Math.max(430, w * 1.18));
    cv.style.width = w + 'px'; cv.style.height = h + 'px';
    desenhar(cv, w, h, Math.min(2, window.devicePixelRatio || 1));
    $('#at-resumo').textContent = resumo();
  });
}

function abrirFoto(src) {
  const o = document.createElement('div'); o.className = 'at-zoom'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-label', 'Foto do modelo oficial');
  o.innerHTML = `<img src="${src}" alt=""><button type="button" aria-label="Fechar">✕</button>`;
  const fechar = () => { o.remove(); document.removeEventListener('keydown', esc); };
  const esc = (e) => { if (e.key === 'Escape') fechar(); };
  o.addEventListener('click', fechar); document.addEventListener('keydown', esc);
  document.body.appendChild(o);
}

function montar() {
  const card = $('.encomenda-card'), sel = $('#sel-tipo');
  if (!card || !sel) return;
  const css = document.createElement('style');
  css.textContent = `
  .at{display:flex;flex-direction:column;gap:14px}
  .at-palco{position:sticky;top:76px;z-index:2;border-radius:24px;overflow:hidden;background:#fff;box-shadow:0 14px 40px rgba(90,50,140,.14),0 0 0 1px #EFE6F7}
  .at-palco canvas{display:block;width:100%;touch-action:pan-y}
  .at-misturar{position:absolute;top:10px;right:10px;border:0;border-radius:999px;padding:8px 12px;background:rgba(255,255,255,.92);box-shadow:0 2px 10px rgba(0,0,0,.08);font:600 13px 'Outfit',system-ui,sans-serif;color:#7C3AED;cursor:pointer}
  .at-misturar:active{transform:scale(.96)}
  .at-resumo{font-size:13px;color:#5B5163;line-height:1.5;margin:0}
  .at-bloco{display:flex;flex-direction:column;gap:8px}
  .at-bloco>span{font-size:14px;color:#5B5163}
  .at-linha{display:flex;flex-wrap:wrap;gap:8px}
  .at-chip{border:1.5px solid #E5DCEB;background:#fff;border-radius:999px;padding:9px 14px;font:500 14px 'Outfit',system-ui,sans-serif;color:#2A2233;cursor:pointer;display:inline-flex;align-items:center;gap:6px;transition:transform .15s,box-shadow .2s,background .2s}
  .at-chip:hover{transform:translateY(-1px);box-shadow:0 6px 16px rgba(155,92,240,.15)}
  .at-chip.on{background:linear-gradient(110deg,#F3E8FF,#E0F7F6);border-color:#9B5CF0;box-shadow:0 0 0 2px rgba(155,92,240,.18)}
  .at-chip b{font-weight:700}
  .at-bolinha{width:16px;height:16px;border-radius:50%;display:inline-block;box-shadow:inset 0 0 0 1px rgba(0,0,0,.1)}
  .at-g-sem{background:#fff}.at-g-dourado{background:radial-gradient(circle,#FFF3B0,#D9A93A)}.at-g-prateado{background:radial-gradient(circle,#fff,#AEB6C2)}
  .at-g-holografico{background:conic-gradient(#F87171,#FBBF24,#34D399,#60A5FA,#A78BFA,#F87171)}.at-g-rose{background:radial-gradient(circle,#FFE9EF,#E58AA0)}
  .at-campo{padding:12px 14px;border-radius:14px;border:1.5px solid #E5DCEB;font:inherit;width:100%;box-sizing:border-box}
  .at-obs{color:#5B5163}
  .at-ref{display:flex;gap:12px;align-items:center;background:linear-gradient(110deg,#FFF8E8,#F3E8FF);border-radius:18px;padding:10px;border:1px solid #F0E2C4}
  .at-ref-foto{border:0;padding:0;background:none;cursor:zoom-in;flex:none}
  .at-ref-foto img{width:76px;height:76px;object-fit:cover;border-radius:14px;display:block;box-shadow:0 4px 12px rgba(0,0,0,.12)}
  .at-ref div{display:flex;flex-direction:column;gap:2px;min-width:0}
  .at-ref small{font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:#9A7420;font-weight:600}
  .at-ref b{font-size:15px;color:#2A2233}.at-ref span{font-size:13px;color:#5B5163}
  .at-zoom{position:fixed;inset:0;z-index:9999;background:rgba(20,12,30,.82);display:grid;place-items:center;padding:20px;cursor:zoom-out}
  .at-zoom img{max-width:100%;max-height:86vh;border-radius:18px;box-shadow:0 20px 60px rgba(0,0,0,.4)}
  .at-zoom button{position:absolute;top:16px;right:16px;width:44px;height:44px;border-radius:50%;border:0;background:#fff;font-size:18px;cursor:pointer}
  .at-tipo select{padding:14px;border-radius:14px;border:1.5px solid #E5DCEB;font:inherit;background:#fff;width:100%}
  @media (max-width:700px){.at-palco{top:64px}.at-chip{padding:8px 12px;font-size:13px}}
  @media (prefers-reduced-motion:reduce){.at-chip{transition:none}}`;
  document.head.appendChild(css);

  // Coluna esquerda: troca a paleta solta pelo ateliê (a paleta continua, agora dentro dele)
  const esquerda = card.firstElementChild, paletaBox = $('[data-slot="palette"]', esquerda)?.closest('div')?.parentElement;
  const at = document.createElement('div'); at.className = 'at';
  at.innerHTML = `
    <div class="at-palco"><canvas id="at-canvas" role="img" aria-label="Prévia da sua peça"></canvas><button type="button" class="at-misturar" id="at-misturar">↻ Misturar enfeites</button></div>
    <p class="at-resumo" id="at-resumo" aria-live="polite"></p>
    <div class="at-bloco at-tipo" id="at-tipo"><span>Tipo de peça</span></div>
    <div class="at-ref" id="at-ref"></div>
    <div class="at-bloco"><span>Formato</span><div class="at-linha" id="at-formatos"></div></div>
    <div class="at-bloco"><span>Tamanho</span><div class="at-linha" id="at-tamanhos"></div></div>
    <div class="at-bloco" id="at-paleta"></div>
    <div class="at-bloco"><span>Enfeites (toque para colocar ou tirar)</span><div class="at-linha" id="at-enfeites"></div></div>
    <div class="at-bloco"><span>Glitter (pozinho brilhante)</span><div class="at-linha" id="at-glitter"></div></div>
    <div class="at-bloco"><span id="at-texto-rotulo">Nome ou frase (opcional)</span><input class="at-campo" id="at-texto" maxlength="14" placeholder="Ex.: Ana, Mãe, Gratidão"><div class="at-linha" id="at-cortexto"></div></div>
    <div class="at-bloco" id="at-metal-bloco"><span>Cor da argola / metal</span><div class="at-linha" id="at-metal"></div></div>`;
  if (paletaBox) { $('#at-paleta', at).appendChild(paletaBox); paletaBox.style.paddingTop = '0'; }
  esquerda.appendChild(at);
  const rotTipo = sel.closest('label'); sel.style.width = '100%';
  $('#at-tipo', at).appendChild(sel); rotTipo?.remove();

  const aplicarModelo = () => {
    st.tipo = sel.value;
    const d = grupo().padrao;
    Object.assign(st, { formato: d.formato, glitter: d.glitter, texto: d.texto, corTexto: d.corTexto, enfeites: new Set(d.enfeites) });
    $('#at-texto').value = d.texto;
    const pal = document.querySelector(`[data-pal="${d.paleta}"]`); if (pal) pal.click();
    controles(); render();
  };
  sel.addEventListener('change', aplicarModelo);
  new MutationObserver(() => { if (sel.value !== st.tipo) aplicarModelo(); }).observe(sel, { childList: true });

  at.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const d = b.dataset;
    if (d.formato) st.formato = d.formato;
    else if (d.tam) st.tam = d.tam;
    else if (d.enfeite) st.enfeites.has(d.enfeite) ? st.enfeites.delete(d.enfeite) : st.enfeites.add(d.enfeite);
    else if ('glitter' in d) st.glitter = d.glitter;
    else if (d.cortexto) st.corTexto = d.cortexto;
    else if (d.metal) st.metal = d.metal;
    else if (d.ref) { abrirFoto(d.ref); return; }
    else if (b.id === 'at-misturar') st.semente = (st.semente * 7 + 13) % 100000;
    else if (!d.pal) return;
    controles(); render();
  });
  $('#at-texto').addEventListener('input', (e) => { st.texto = e.target.value; controles(); render(); });
  document.addEventListener('beli:paleta', render);
  new ResizeObserver(render).observe($('.at-palco'));
  document.fonts?.ready.then(render);
  aplicarModelo();
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', montar); else montar();
