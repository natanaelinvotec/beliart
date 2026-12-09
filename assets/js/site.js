// Site público Beli Art: galeria, paleta, formulário → WhatsApp e conteúdo vindo do painel (Firestore).
import { firebaseConfig } from './firebase-config.js';

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const slot = (n) => document.querySelector(`template[data-slot="${n}"]`).parentElement;

let conteudo = { whatsapp: '67991755005', instagram: 'beliart.oficial', whatsappMsg: 'Olá! Vim pelo site da Beli Art e quero um orçamento ✦' };
let pecas = [
  ['p02', 'Marcadores com terço e flores', 'Marcadores'], ['p05', 'Porta-objetos azul com folha de ouro', 'Bandejas'],
  ['p01', 'Kit marcador, caneta e chaveiro', 'Kits presente'], ['p08', 'Lembrancinhas de chá de bebê', 'Lembrancinhas'],
  ['p03', 'Marcador rosa com terço', 'Marcadores'], ['p07', 'Chaveiro tubo com borboletas', 'Chaveiros'],
  ['p11', 'Chaveiro pet com nome', 'Chaveiros'], ['p16', 'Kit marcador com caixa ilustrada', 'Kits presente'],
  ['p00', 'Marcador lilás com caixa', 'Marcadores'], ['p18', 'Lembrancinhas pet em organza', 'Lembrancinhas'],
  ['p04', 'Kit marcadores com borla vermelha', 'Kits presente'], ['p13', 'Marcador ilustrado com borla', 'Marcadores'],
  ['p17', 'Kit caneta, chaveiro e marcador com nome', 'Kits presente'], ['p06', 'Porta-objetos, vista lateral', 'Bandejas'],
  ['p14', 'Marcador de fantasia', 'Marcadores'], ['p15', 'Marcador azul-noite', 'Marcadores']
].map(([f, nome, categoria]) => ({ nome, categoria, imagem: `assets/img/pecas/${f}.webp`, preco: '' }));

const CATS = ['Todas', 'Marcadores', 'Kits presente', 'Chaveiros', 'Lembrancinhas', 'Bandejas'];
const PALETAS = [
  ['Oceano dourado', 'linear-gradient(135deg,#3CC6C4,#E0B44C)'], ['Aurora iridescente', 'linear-gradient(135deg,#4D8DF0,#9B5CF0,#F08BCB)'],
  ['Noite com ouro', 'linear-gradient(135deg,#1B1530,#E0B44C)'], ['Rosé perolado', 'linear-gradient(135deg,#F7E3EE,#F08BCB)'],
  ['Turquesa e branco', 'linear-gradient(135deg,#FFFFFF,#3CC6C4)'], ['Lilás e prata', 'linear-gradient(135deg,#C9B8F5,#9B5CF0,#D9D9E3)'],
  ['Esmeralda e ouro', 'linear-gradient(135deg,#0F7B5F,#3CC6A0,#E0B44C)'], ['Pôr do sol', 'linear-gradient(135deg,#FF9A3C,#F0638C,#9B5CF0)'],
  ['Oceano profundo', 'linear-gradient(135deg,#0B2A5B,#1E6FD9,#3CC6C4)'], ['Rubi com ouro', 'linear-gradient(135deg,#8E1B3A,#D6335F,#E0B44C)'],
  ['Menta e branco', 'linear-gradient(135deg,#FFFFFF,#9EF0D2,#3CC6A0)'], ['Candy pastel', 'linear-gradient(135deg,#FDE68A,#F9A8D4,#C4B5FD)'],
  ['Arco-íris', 'linear-gradient(135deg,#F87171,#FBBF24,#34D399,#60A5FA,#A78BFA)'], ['Pérola e prata', 'linear-gradient(135deg,#FFFFFF,#E5E7EB,#C0C4CC)'],
  ['Café com ouro', 'linear-gradient(135deg,#3B2416,#8B5A3C,#E0B44C)'], ['Galáxia', 'linear-gradient(135deg,#0B0B2B,#4B1D8F,#E06DB8)'],
  ['Cristal transparente', 'linear-gradient(135deg,#FFFFFF,#EEF6F8,#F6F0FA)']
];
let cat = 'Todas', paleta = 1;

function pill(ativo) {
  return 'cursor:pointer;font:inherit;font-size:14px;font-weight:500;padding:10px 18px;border-radius:999px;border:1.5px solid '
    + (ativo ? 'transparent;color:#fff;background:linear-gradient(110deg,#2BA7B0,#4D8DF0,#9B5CF0)' : '#E5DCEB;color:#2A2233;background:#fff');
}
function desenharGaleria() {
  const tpl = '<template data-slot="cats"></template>';
  slot('cats').innerHTML = tpl + CATS.map((c) => `<button type="button" class="shine" data-cat="${esc(c)}" aria-pressed="${c === cat}" style="${pill(c === cat)}">${esc(c)}</button>`).join('');
  const lista = pecas.filter((p) => cat === 'Todas' || p.categoria === cat);
  slot('pieces').innerHTML = '<template data-slot="pieces"></template>' + (lista.length ? lista.map((p) => `
    <article class="lift" style="background:#fff;border-radius:24px;overflow:hidden;box-shadow:0 6px 20px rgba(42,34,51,.07);display:flex;flex-direction:column">
      <div class="ph" style="aspect-ratio:4/5"><img src="${esc(p.imagem)}" alt="${esc(p.nome)}" loading="lazy" style="width:100%;height:100%;object-fit:cover;display:block"></div>
      <div style="padding:18px 20px 22px;display:flex;flex-direction:column;gap:6px">
        <span style="font-size:12px;text-transform:uppercase;letter-spacing:.16em;color:#9A7420">${esc(p.categoria)}</span>
        <span style="font-family:'Cormorant Garamond',serif;font-size:24px;font-weight:600">${esc(p.nome)}</span>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding-top:6px">
          <span style="font-size:15px;color:#5B5163">${esc(p.preco || 'Sob encomenda')}</span>
          <button type="button" class="add-carrinho" data-add="${pecas.indexOf(p)}">Adicionar ao carrinho</button>
        </div>
      </div>
    </article>`).join('') : '<p style="grid-column:1/-1;text-align:center;color:#5B5163">Nenhuma peça nesta categoria ainda.</p>');
}
function desenharPaleta() {
  slot('palette').innerHTML = '<template data-slot="palette"></template>' + PALETAS.map(([n, g], i) =>
    `<button type="button" aria-label="${esc(n)}" aria-pressed="${i === paleta}" data-pal="${i}" style="cursor:pointer;width:44px;height:44px;border-radius:50%;background:${g};border:3px solid #fff;box-shadow:0 0 0 ${i === paleta ? '3px #2A2233' : '1px #E5DCEB'}"></button>`).join('');
  document.getElementById('paleta-nome').textContent = PALETAS[paleta][0];
  window.BELI_PALETA = { nome: PALETAS[paleta][0], gradiente: PALETAS[paleta][1] };
  document.dispatchEvent(new CustomEvent('beli:paleta'));
}
const linkWA = (msg) => `https://wa.me/55${conteudo.whatsapp}?text=${encodeURIComponent(msg || conteudo.whatsappMsg)}`;

document.addEventListener('click', (e) => {
  const c = e.target.closest('[data-cat]'); if (c) { cat = c.dataset.cat; desenharGaleria(); }
  const p = e.target.closest('[data-pal]'); if (p) { paleta = +p.dataset.pal; desenharPaleta(); }
  const add = e.target.closest('[data-add]');
  if (add) {
    const p = pecas[+add.dataset.add];
    document.dispatchEvent(new CustomEvent('beli:add', { detail: { nome: p.nome, categoria: p.categoria, preco: p.preco, imagem: p.imagem } }));
  }
  const env = e.target.closest('#btn-enviar-wa');
  if (env) {
    e.preventDefault();
    const f = document.getElementById('form-encomenda');
    const v = (sel) => (f.querySelector(sel)?.value || '').trim();
    const nome = v('input[type=text]'), tel = v('input[type=tel]'), data = v('input[type=date]'), ideia = v('textarea');
    const tipo = (document.getElementById('sel-tipo')?.value || 'Peça').trim();
    const at = window.BELI_ATELIE;
    const detalhe = [at ? at.resumo() : `Paleta ${PALETAS[paleta][0]}`, data ? 'Para ' + new Date(data + 'T12:00').toLocaleDateString('pt-BR') : '', ideia].filter(Boolean).join(' · ');
    let imagem = '';
    try { imagem = at ? at.exportar() : ''; } catch (err) { console.warn('prévia', err); }
    document.dispatchEvent(new CustomEvent('beli:add', { detail: { nome: 'Peça personalizada: ' + tipo, categoria: 'Personalizada', detalhe, preco: 'Orçamento sob medida', imagem, pre: { nome, whatsapp: tel } } }));
  }
});

function aplicarConteudo() {
  // Textos: todo elemento com data-c="chave" recebe o texto publicado no painel (vazio = mantém o padrão)
  document.querySelectorAll('[data-c]').forEach((el) => { const v = conteudo[el.dataset.c]; if (typeof v === 'string' && v.trim()) el.textContent = v; });
  document.querySelectorAll('[data-img]').forEach((el) => { const v = conteudo[el.dataset.img]; if (v) el.src = v; });
  if (conteudo.tiposPeca) {
    const sel = document.getElementById('sel-tipo');
    sel.innerHTML = conteudo.tiposPeca.split('\n').map((t) => t.trim()).filter(Boolean).map((t) => `<option>${esc(t)}</option>`).join('');
  }
  if (conteudo.seoTitulo) document.title = conteudo.seoTitulo;
  if (conteudo.seoDescricao) document.getElementById('meta-desc').content = conteudo.seoDescricao;
  const env = document.getElementById('btn-enviar-wa');
  if (env) env.textContent = 'Adicionar ao carrinho';
  window.BELI_WHATSAPP = conteudo.whatsapp;
  document.querySelectorAll('[data-wa]').forEach((a) => { if (a.id !== 'btn-enviar-wa') a.href = linkWA(); a.target = '_blank'; a.rel = 'noopener'; });
  document.querySelectorAll('[data-ig]').forEach((a) => { a.href = `https://www.instagram.com/${encodeURIComponent(conteudo.instagram)}/`; a.textContent = 'Instagram @' + conteudo.instagram; a.target = '_blank'; a.rel = 'noopener'; });
  const vis = (id, v) => { const el = document.getElementById(id); if (el && typeof v === 'boolean') el.hidden = !v; };
  vis('galeria', conteudo.mostrarGaleria); vis('sobre', conteudo.mostrarSobre); vis('processo', conteudo.mostrarProcesso); vis('depoimentos', conteudo.mostrarDepoimentos);
  vis('faixa', conteudo.mostrarFaixa); vis('encomenda', conteudo.mostrarEncomenda);
  document.querySelectorAll('[data-wa-num]').forEach((el) => { el.textContent = 'WhatsApp (' + conteudo.whatsapp.slice(0, 2) + ') ' + conteudo.whatsapp.slice(2, 7) + '-' + conteudo.whatsapp.slice(7); });
}

desenharGaleria(); desenharPaleta(); aplicarConteudo();

// Menu hambúrguer (celular)
const topo = document.getElementById('topo-site'), btnMenu = document.getElementById('btn-menu');
const ajustarTopo = () => document.documentElement.style.setProperty('--alt-topo', topo.offsetHeight + 'px');
const menu = (abrir) => {
  topo.classList.toggle('menu-aberto', abrir);
  document.body.classList.toggle('menu-travado', abrir);
  btnMenu.setAttribute('aria-expanded', String(abrir));
  btnMenu.setAttribute('aria-label', abrir ? 'Fechar menu' : 'Abrir menu');
};
ajustarTopo(); addEventListener('resize', ajustarTopo);
btnMenu.addEventListener('click', () => { ajustarTopo(); menu(!topo.classList.contains('menu-aberto')); });
document.getElementById('nav-links').addEventListener('click', (e) => { if (e.target.closest('a')) menu(false); });
addEventListener('keydown', (e) => { if (e.key === 'Escape') menu(false); });

// Carrossel da capa: troca a foto a cada 2 segundos (pausa com a aba em segundo plano)
const LEGENDAS = ['Marcadores com flores e terço', 'Kit marcador, caneta e chaveiro', 'Lembrancinhas de chá de bebê'];
let slideAtual = 0;
setInterval(() => {
  if (document.hidden) return;
  const fotos = [...document.querySelectorAll('#hero-slides .slide')], pts = [...document.querySelectorAll('#hero-slides .pontos i')];
  if (!fotos.length) return;
  slideAtual = (slideAtual + 1) % fotos.length;
  fotos.forEach((f, i) => f.classList.toggle('on', i === slideAtual));
  pts.forEach((p, i) => p.classList.toggle('on', i === slideAtual));
  const chave = ['heroLegenda', 'heroLegenda2', 'heroLegenda3'][slideAtual];
  const leg = document.querySelector('[data-c="heroLegenda"]');
  if (leg) leg.textContent = (conteudo[chave] || '').trim() || LEGENDAS[slideAtual];
}, 2000);

// Conteúdo publicado pelo painel (se o Firebase estiver configurado)
if (firebaseConfig.apiKey !== 'PREENCHER') {
  try {
    const { initializeApp } = await import('https://www.gstatic.com/firebasejs/10.12.4/firebase-app.js');
    const { getFirestore, doc, getDoc, collection, query, where, getDocs } = await import('https://www.gstatic.com/firebasejs/10.12.4/firebase-firestore.js');
    const db = getFirestore(initializeApp(firebaseConfig));
    const [c, p] = await Promise.all([
      getDoc(doc(db, 'site', 'conteudo')),
      getDocs(query(collection(db, 'pecas'), where('publicada', '==', true)))
    ]);
    if (c.exists()) conteudo = { ...conteudo, ...c.data() };
    if (!p.empty) pecas = p.docs.map((d) => d.data()).filter((x) => x.imagem).sort((a, b) => (a.ordem ?? 999) - (b.ordem ?? 999));
    aplicarConteudo(); desenharGaleria();
  } catch (e) { console.warn('Conteúdo do painel indisponível; usando o padrão.', e); }
}
