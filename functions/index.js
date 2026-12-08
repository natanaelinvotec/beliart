// Beli Art — funções do servidor (precisam do plano Blaze).
// 1) Pedido novo no site → push no celular da loja (mesmo com o app fechado),
//    aviso no WhatsApp da loja (CallMeBot) e e-mail de confirmação ao cliente.
// 2) Status do pedido mudou → e-mail ao cliente com o link de acompanhamento.
// As chaves ficam em privado/avisos (só o dono lê e grava; o cliente nunca vê).
const { onDocumentCreated, onDocumentUpdated } = require('firebase-functions/v2/firestore');
const { setGlobalOptions, logger } = require('firebase-functions/v2');
const admin = require('firebase-admin');
const nodemailer = require('nodemailer');

admin.initializeApp();
setGlobalOptions({ region: 'southamerica-east1', maxInstances: 3, memory: '256MiB' });
const db = admin.firestore();
const SITE = 'https://beliart.com.br';

const config = async () => (await db.doc('privado/avisos').get()).data() || {};
const qtdItens = (p) => (p.itens || []).reduce((s, i) => s + (Number(i.qtd) || 1), 0);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

async function pushLoja(p) {
  const snap = await db.collection('tokensLoja').get();
  const tokens = snap.docs.map((d) => d.data().token).filter(Boolean);
  if (!tokens.length) return 'sem aparelhos';
  const n = qtdItens(p);
  const r = await admin.messaging().sendEachForMulticast({
    tokens,
    webpush: {
      headers: { Urgency: 'high', TTL: '86400' },
      data: {
        titulo: 'Novo pedido no site ✦',
        corpo: `${p.cliente?.nome || 'Cliente'} · ${n} ${n > 1 ? 'itens' : 'item'} · ${p.codigo}`,
        url: '/admin/#loja',
        tag: p.codigo
      }
    }
  });
  // Remove aparelhos que desinstalaram ou trocaram de token
  const mortos = [];
  r.responses.forEach((res, i) => {
    const code = res.error?.code || '';
    if (code.includes('registration-token-not-registered') || code.includes('invalid-registration-token') || code.includes('invalid-argument')) mortos.push(snap.docs[i].ref);
  });
  await Promise.all(mortos.map((ref) => ref.delete()));
  return `${r.successCount}/${tokens.length} aparelhos`;
}

async function whatsappLoja(cfg, p) {
  if (!cfg.whatsappAtivo || !cfg.callmebotFone || !cfg.callmebotApikey) return 'desligado';
  const texto = `🔔 Beli Art: pedido novo chegou!\n${p.codigo} · ${p.cliente?.nome || 'cliente'} · ${qtdItens(p)} item(ns)\nVerifique seu aplicativo: ${SITE}/admin/#loja`;
  const url = `https://api.callmebot.com/whatsapp.php?phone=${encodeURIComponent(cfg.callmebotFone)}&apikey=${encodeURIComponent(cfg.callmebotApikey)}&text=${encodeURIComponent(texto)}`;
  const r = await fetch(url);
  return `callmebot ${r.status}`;
}

function carteiro(cfg) {
  if (!cfg.emailAtivo || !cfg.smtpHost || !cfg.smtpUsuario || !cfg.smtpSenha) return null;
  const porta = Number(cfg.smtpPorta) || 465;
  return nodemailer.createTransport({ host: cfg.smtpHost, port: porta, secure: porta === 465, auth: { user: cfg.smtpUsuario, pass: cfg.smtpSenha } });
}

const FRASE = {
  Novo: 'Recebemos o seu pedido! Já vamos conferir e te passar valor e prazo.',
  Confirmado: 'Seu pedido está confirmado.',
  'Em produção': 'Sua peça entrou em produção.',
  Pronto: 'Seu pedido está pronto! Vamos combinar a entrega?',
  Enviado: 'Seu pedido foi enviado.',
  Entregue: 'Seu pedido foi entregue. Obrigada pela confiança!',
  Cancelado: 'Seu pedido foi cancelado. Qualquer dúvida, fale com a gente.'
};

async function emailCliente(cfg, p) {
  const para = p.cliente?.email;
  if (!para || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(para)) return 'sem e-mail';
  const t = carteiro(cfg);
  if (!t) return 'desligado';
  const nome = (p.cliente?.nome || '').split(' ')[0];
  const link = `${SITE}/pedido/?c=${p.codigo}`;
  const itens = (p.itens || []).map((i) => `<li>${esc(i.qtd)}× ${esc(i.nome)}</li>`).join('');
  const html = `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;color:#2d2140">
    <h2 style="color:#7c3aed">Beli Art ✦ Arte em Resina</h2>
    <p>Olá, ${esc(nome)}!</p>
    <p><b>${esc(FRASE[p.status] || 'Seu pedido foi atualizado.')}</b></p>
    <p>Pedido <b>${esc(p.codigo)}</b> · status: <b>${esc(p.status)}</b></p>
    ${p.mensagemLoja ? `<p style="background:#f5f0ff;padding:10px;border-radius:8px">Recado da loja: ${esc(p.mensagemLoja)}</p>` : ''}
    <ul>${itens}</ul>
    <p><a href="${link}" style="background:#ec4899;color:#fff;padding:12px 18px;border-radius:999px;text-decoration:none">Acompanhar meu pedido</a></p>
    <p style="font-size:12px;color:#777">Você recebeu este e-mail porque fez um pedido em beliart.com.br.</p></div>`;
  await t.sendMail({
    from: cfg.emailRemetente || `Beli Art <${cfg.smtpUsuario}>`,
    to: para,
    subject: `Pedido ${p.codigo} — ${p.status} · Beli Art`,
    text: `Olá, ${nome}! ${FRASE[p.status] || ''}\nPedido ${p.codigo} · ${p.status}\nAcompanhe: ${link}`,
    html
  });
  return 'enviado';
}

// Executa cada aviso de forma independente: se um falhar, os outros saem.
async function tentar(nome, fn) {
  try { return `${nome}: ${await fn()}`; } catch (e) { logger.error(nome, e); return `${nome}: erro ${e.message}`; }
}

exports.novoPedidoSite = onDocumentCreated('pedidosSite/{cod}', async (ev) => {
  const p = ev.data?.data();
  if (!p) return;
  const cfg = await config();
  const r = await Promise.all([
    tentar('push', () => pushLoja(p)),
    tentar('whatsapp', () => whatsappLoja(cfg, p)),
    tentar('email', () => emailCliente(cfg, p))
  ]);
  logger.info(`pedido ${p.codigo}`, r);
  await ev.data.ref.update({ avisosEnviados: r }).catch(() => {});
});

exports.statusPedidoSite = onDocumentUpdated('pedidosSite/{cod}', async (ev) => {
  const antes = ev.data.before.data(), depois = ev.data.after.data();
  if (!depois || antes.status === depois.status) return;
  const cfg = await config();
  logger.info(`status ${depois.codigo}`, await tentar('email', () => emailCliente(cfg, depois)));
});
