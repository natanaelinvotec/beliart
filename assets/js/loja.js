// Beli Art — carrinho, envio de pedido, "meus pedidos" e instalação do app (PWA)
import { firebaseConfig } from './firebase-config.js';

const K_CARRINHO = 'beli_carrinho', K_PEDIDOS = 'beli_meus_pedidos';
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ler = (k) => { try { return JSON.parse(localStorage.getItem(k) || '[]'); } catch { return []; } };
const gravar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* modo privado */ } };
const WHATS_LOJA = () => (window.BELI_WHATSAPP || '67991755005');
let itens = ler(K_CARRINHO);

// ───────── interface: botão do carrinho no topo + gaveta ─────────
const nav = document.querySelector('.nav-site');
const btnCarrinho = document.createElement('button');
btnCarrinho.type = 'button'; btnCarrinho.className = 'cx-botao'; btnCarrinho.setAttribute('aria-label', 'Abrir carrinho');
btnCarrinho.innerHTML = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 7h12l-1 13H7zM9 7a3 3 0 0 1 6 0"/></svg><span class="cx-contador" hidden>0</span>';
nav.insertBefore(btnCarrinho, document.getElementById('btn-menu'));

const fundo = document.createElement('div'); fundo.className = 'cx-fundo';
const gaveta = document.createElement('aside'); gaveta.className = 'cx'; gaveta.setAttribute('role', 'dialog'); gaveta.setAttribute('aria-modal', 'true'); gaveta.setAttribute('aria-label', 'Seu pedido');
gaveta.innerHTML = '<header class="cx-topo"><h2 id="cx-titulo">Seu pedido</h2><button type="button" class="cx-fechar" aria-label="Fechar">✕</button></header><div class="cx-corpo" id="cx-corpo"></div>';
document.body.append(fundo, gaveta);
const corpo = gaveta.querySelector('#cx-corpo');

function contar() {
  const n = itens.reduce((s, i) => s + i.qtd, 0);
  const c = btnCarrinho.querySelector('.cx-contador');
  c.textContent = n; c.hidden = !n;
  btnCarrinho.classList.remove('pula'); void btnCarrinho.offsetWidth; if (n) btnCarrinho.classList.add('pula');
}
function salvar() { gravar(K_CARRINHO, itens); contar(); }
function abrir(vista = 'carrinho') { gaveta.classList.add('aberta'); fundo.classList.add('aberto'); document.body.classList.add('menu-travado'); VISTAS[vista](); }
function fechar() { gaveta.classList.remove('aberta'); fundo.classList.remove('aberto'); document.body.classList.remove('menu-travado'); }
btnCarrinho.onclick = () => abrir('carrinho');
fundo.onclick = fechar;
gaveta.querySelector('.cx-fechar').onclick = fechar;
addEventListener('keydown', (e) => { if (e.key === 'Escape') fechar(); });

// ───────── vistas ─────────
const titulo = (t) => { gaveta.querySelector('#cx-titulo').textContent = t; };
const VISTAS = {
  carrinho() {
    titulo('Seu pedido');
    if (!itens.length) {
      corpo.innerHTML = `<div class="cx-vazio"><p>Seu carrinho está vazio.</p><a href="#galeria" class="cx-btn cx-btn-2" data-fecha>Ver a galeria</a>${ler(K_PEDIDOS).length ? '<button type="button" class="cx-link" data-vista="meus">Ver meus pedidos</button>' : ''}</div>`;
      return;
    }
    corpo.innerHTML = `<ul class="cx-lista">${itens.map((i, n) => `<li class="cx-item">
      ${i.imagem ? `<img src="${esc(i.imagem)}" alt="">` : '<span class="cx-img-vazia" aria-hidden="true">✦</span>'}
      <div class="cx-info"><b>${esc(i.nome)}</b>${i.detalhe ? `<small>${esc(i.detalhe)}</small>` : ''}<small>${esc(i.preco || 'Valor a combinar')}</small>
        <div class="cx-qtd"><button type="button" data-menos="${n}" aria-label="Diminuir">−</button><span>${i.qtd}</span><button type="button" data-mais="${n}" aria-label="Aumentar">+</button>
        <button type="button" class="cx-remover" data-remover="${n}">Remover</button></div></div></li>`).join('')}</ul>
      <p class="cx-nota">O valor final e o prazo são confirmados pela Beli Art depois que você enviar o pedido. Nada é cobrado agora.</p>
      <button type="button" class="cx-btn" data-vista="dados">Continuar</button>
      <a href="#galeria" class="cx-link" data-fecha>Adicionar mais peças</a>`;
  },
  dados() {
    titulo('Seus dados');
    const pre = JSON.parse(sessionStorage.getItem('beli_pre') || '{}');
    corpo.innerHTML = `<form id="cx-form" class="cx-form">
      <p class="cx-nota">Você será avisado sobre o pedido, valores e orientações pelo <b>WhatsApp</b> (e por e-mail, se quiser).</p>
      <label>Seu nome<input name="nome" required minlength="2" maxlength="80" autocomplete="name" value="${esc(pre.nome || '')}"></label>
      <label>WhatsApp com DDD<input name="whatsapp" type="tel" required inputmode="tel" placeholder="(67) 90000-0000" autocomplete="tel" value="${esc(pre.whatsapp || '')}"></label>
      <label>E-mail <small>(opcional)</small><input name="email" type="email" maxlength="120" autocomplete="email"></label>
      <label class="cx-check"><input type="checkbox" name="avisos" checked> Quero receber as atualizações do pedido pelo WhatsApp</label>
      <label class="cx-check"><input type="checkbox" name="lgpd" required> Autorizo a Beli Art a usar estes dados só para atender este pedido.</label>
      <p class="cx-erro" role="alert"></p>
      <button type="submit" class="cx-btn">Enviar pedido</button>
      <button type="button" class="cx-link" data-vista="carrinho">Voltar ao carrinho</button></form>`;
    corpo.querySelector('#cx-form').onsubmit = enviar;
  },
  sucesso(cod) {
    titulo('Pedido enviado!');
    const link = `${location.origin}/pedido/?c=${cod}`;
    corpo.innerHTML = `<div class="cx-sucesso">
      <div class="cx-selo">✦</div>
      <p>Recebemos o seu pedido</p><b class="cx-codigo">${esc(cod)}</b>
      <p class="cx-nota">A Beli Art vai confirmar valores e prazo pelo WhatsApp informado. Guarde o código para acompanhar.</p>
      <a class="cx-btn" href="${esc(link)}">Acompanhar meu pedido</a>
      <a class="cx-btn cx-btn-zap" target="_blank" rel="noopener" href="https://wa.me/55${WHATS_LOJA()}?text=${encodeURIComponent(`Olá! Acabei de fazer o pedido ${cod} pelo site da Beli Art ✦`)}">Falar com a loja no WhatsApp</a>
      <button type="button" class="cx-btn cx-btn-2" data-instalar>Instalar o app da Beli Art</button></div>`;
  },
  meus() {
    titulo('Meus pedidos');
    const ps = ler(K_PEDIDOS);
    corpo.innerHTML = ps.length ? `<ul class="cx-lista">${ps.map((p) => `<li class="cx-item"><span class="cx-img-vazia">✦</span><div class="cx-info"><b>${esc(p.codigo)}</b><small>${new Date(p.em).toLocaleDateString('pt-BR')} · ${p.qtd} ${p.qtd > 1 ? 'itens' : 'item'}</small><a class="cx-link" style="text-align:left;padding:0" href="/pedido/?c=${esc(p.codigo)}">Acompanhar →</a></div></li>`).join('')}</ul>` : '<p class="cx-vazio">Nenhum pedido feito neste aparelho.</p>';
  },
  instalar() {
    titulo('Instalar o app');
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
    corpo.innerHTML = `<div class="cx-sucesso"><img src="/assets/img/icon-192.png" alt="" width="84" height="84" style="border-radius:22px">
      ${ios ? '<p>No iPhone:</p><ol class="cx-passos"><li>Toque em <b>Compartilhar</b> (quadrado com seta) no Safari.</li><li>Escolha <b>Adicionar à Tela de Início</b>.</li><li>Toque em <b>Adicionar</b>.</li></ol>'
        : '<p>No Android ou computador:</p><ol class="cx-passos"><li>Abra o menu do navegador (⋮).</li><li>Toque em <b>Instalar app</b> ou <b>Adicionar à tela inicial</b>.</li></ol>'}
      <p class="cx-nota">O app abre direto na Beli Art e mostra seus pedidos.</p></div>`;
  }
};

corpo.addEventListener('click', (e) => {
  const v = e.target.closest('[data-vista]'); if (v) { VISTAS[v.dataset.vista](); return; }
  if (e.target.closest('[data-fecha]')) { fechar(); return; }
  if (e.target.closest('[data-instalar]')) { instalarApp(); return; }
  const mais = e.target.closest('[data-mais]'), menos = e.target.closest('[data-menos]'), rem = e.target.closest('[data-remover]');
  if (mais) itens[+mais.dataset.mais].qtd = Math.min(99, itens[+mais.dataset.mais].qtd + 1);
  if (menos) itens[+menos.dataset.menos].qtd = Math.max(1, itens[+menos.dataset.menos].qtd - 1);
  if (rem) itens.splice(+rem.dataset.remover, 1);
  if (mais || menos || rem) { salvar(); VISTAS.carrinho(); }
});

// Só aceita imagens do próprio site ou a prévia gerada pelo ateliê (webp/png/jpeg em base64, até ~180 KB)
const imagemValida = (u) => {
  u = String(u || '');
  if (/^\/?assets\/[\w\-./]+$/.test(u)) return u;
  if (/^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(u) && u.length <= 180000) return u;
  return '';
};
// Outros scripts pedem para adicionar: document.dispatchEvent(new CustomEvent('beli:add', { detail: item }))
document.addEventListener('beli:add', (e) => {
  const d = e.detail || {};
  const chave = d.nome + '|' + (d.detalhe || '');
  const ja = itens.find((i) => i.nome + '|' + (i.detalhe || '') === chave);
  if (ja) ja.qtd += 1;
  else itens.push({ nome: String(d.nome || 'Peça').slice(0, 120), detalhe: String(d.detalhe || '').slice(0, 400), preco: String(d.preco || '').slice(0, 60),
    categoria: String(d.categoria || '').slice(0, 40), imagem: imagemValida(d.imagem), qtd: 1 });
  if (d.pre) sessionStorage.setItem('beli_pre', JSON.stringify(d.pre));
  salvar(); abrir('carrinho');
});

// ───────── envio ─────────
function gerarCodigo() {
  const a = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', r = crypto.getRandomValues(new Uint8Array(8));
  return 'BA' + Array.from(r, (x) => a[x % a.length]).join('');
}
async function enviar(ev) {
  ev.preventDefault();
  const f = ev.target, erro = f.querySelector('.cx-erro'), btn = f.querySelector('button[type=submit]');
  const nome = f.nome.value.trim(), whatsapp = f.whatsapp.value.replace(/\D/g, ''), email = f.email.value.trim();
  if (whatsapp.length < 10 || whatsapp.length > 13) { erro.textContent = 'Confira o WhatsApp com DDD.'; return; }
  btn.disabled = true; btn.textContent = 'Enviando…'; erro.textContent = '';
  try {
    const { initializeApp, getApps } = await import('https://www.gstatic.com/firebasejs/10.12.4/firebase-app.js');
    const { getFirestore, doc, setDoc, serverTimestamp } = await import('https://www.gstatic.com/firebasejs/10.12.4/firebase-firestore.js');
    const app = getApps().find((a) => a.name === 'loja') || initializeApp(firebaseConfig, 'loja');
    const db = getFirestore(app);
    const tamanho = JSON.stringify(itens).length;
    if (tamanho > 900000) { erro.textContent = 'Seu pedido tem muitas peças personalizadas com prévia. Envie em dois pedidos, por favor.'; btn.disabled = false; btn.textContent = 'Enviar pedido'; return; }
    const codigo = gerarCodigo();
    await setDoc(doc(db, 'pedidosSite', codigo), {
      codigo, status: 'Novo', lido: false, origem: 'site', consentimento: true, avisosWhatsapp: f.avisos.checked,
      cliente: { nome, whatsapp, email },
      itens: itens.map((i) => ({ nome: i.nome, detalhe: i.detalhe, preco: i.preco, categoria: i.categoria, imagem: i.imagem, qtd: i.qtd })),
      criadoEm: serverTimestamp()
    });
    gravar(K_PEDIDOS, [{ codigo, em: Date.now(), qtd: itens.reduce((s, i) => s + i.qtd, 0) }, ...ler(K_PEDIDOS)].slice(0, 20));
    itens = []; salvar(); sessionStorage.removeItem('beli_pre');
    VISTAS.sucesso(codigo);
  } catch (e) {
    console.error(e);
    erro.textContent = 'Não foi possível enviar agora. Verifique a internet e tente de novo.';
    btn.disabled = false; btn.textContent = 'Enviar pedido';
  }
}

// ───────── app instalável ─────────
let promptInstalar = null;
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); promptInstalar = e; });
async function instalarApp() {
  if (promptInstalar) { promptInstalar.prompt(); await promptInstalar.userChoice.catch(() => {}); promptInstalar = null; return; }
  abrir('instalar');
}
window.BeliLoja = { abrir, instalarApp };
document.addEventListener('click', (e) => { if (e.target.closest('[data-instalar]') && !gaveta.contains(e.target)) instalarApp(); });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});

// ───────── seção "Acompanhe seu pedido" ─────────
const secao = document.createElement('section');
secao.className = 'acompanhe';
secao.innerHTML = `<div class="acompanhe-caixa">
  <div><span class="acompanhe-rotulo">Já fez seu pedido?</span><h2>Acompanhe pelo nosso app ou pelo WhatsApp</h2>
  <p>Digite o código que você recebeu (começa com BA) e veja cada etapa da sua peça: confirmação, produção, cura da resina e envio.</p></div>
  <form class="acompanhe-form"><input name="c" placeholder="Ex.: BA7KQ2M9XT" aria-label="Código do pedido" required><button class="cx-btn" type="submit">Acompanhar</button></form>
  <div class="acompanhe-acoes"><button type="button" class="cx-btn cx-btn-2" data-instalar>Instalar o app</button><button type="button" class="cx-btn cx-btn-2" data-meus>Meus pedidos</button></div></div>`;
const antes = document.querySelector('footer');
antes.parentElement.insertBefore(secao, antes);
secao.querySelector('form').onsubmit = (e) => { e.preventDefault(); location.href = '/pedido/?c=' + encodeURIComponent(e.target.c.value.trim().toUpperCase()); };
secao.querySelector('[data-meus]').onclick = () => abrir('meus');

contar();
