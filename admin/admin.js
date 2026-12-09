// Painel Beli Art — Firebase Auth + Firestore, sem etapa de build.
import { initializeApp, deleteApp } from 'https://www.gstatic.com/firebasejs/10.12.4/firebase-app.js';
import {
  getAuth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword,
  signOut, sendPasswordResetEmail, updateProfile
} from 'https://www.gstatic.com/firebasejs/10.12.4/firebase-auth.js';
import {
  getFirestore, doc, getDoc, setDoc, addDoc, updateDoc, deleteDoc, collection, getDocs,
  writeBatch, serverTimestamp, increment, onSnapshot, query, orderBy, limit, arrayUnion
} from 'https://www.gstatic.com/firebasejs/10.12.4/firebase-firestore.js';
import { getMessaging, getToken, isSupported } from 'https://www.gstatic.com/firebasejs/10.12.4/firebase-messaging.js';
import { firebaseConfig } from '../assets/js/firebase-config.js';

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// ───────────────────────── utilidades ─────────────────────────
const $ = (s, el = document) => el.querySelector(s);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const brl = (n) => (Number(n) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const dataBR = (s) => (s ? new Date(s + 'T12:00:00').toLocaleDateString('pt-BR') : '—');
const hoje = () => new Date().toISOString().slice(0, 10);
function aviso(msg) { const a = $('#aviso'); a.textContent = msg; a.classList.add('mostra'); clearTimeout(aviso.t); aviso.t = setTimeout(() => a.classList.remove('mostra'), 3200); }
function mostrar(id) { ['tela-carregando', 'tela-setup', 'tela-login', 'tela-sem-acesso', 'app'].forEach((t) => { $('#' + t).hidden = t !== id; }); }
const ERROS = {
  'auth/invalid-credential': 'E-mail ou senha incorretos.', 'auth/wrong-password': 'E-mail ou senha incorretos.',
  'auth/user-not-found': 'E-mail ou senha incorretos.', 'auth/email-already-in-use': 'Este e-mail já tem conta.',
  'auth/weak-password': 'A senha precisa ter pelo menos 8 caracteres.', 'auth/too-many-requests': 'Muitas tentativas. Espere alguns minutos.',
  'auth/invalid-email': 'E-mail inválido.', 'permission-denied': 'Sem permissão para esta ação.',
  'auth/network-request-failed': 'Sem conexão com a internet.'
};
const msgErro = (e) => ERROS[e?.code] || 'Não deu certo: ' + (e?.message || e);
const icone = (d) => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const COR = { ouro: '#94660A', turq: '#0B7F7C', azul: '#2F6FDB', violeta: '#7C3AED', rosa: '#C2338A', verde: '#15803D' };
const chip = (t, c = COR.violeta) => `<span class="chip" style="color:${c};background:${c}1A">${esc(t)}</span>`;

// ───────────────────────── módulos e perfis ─────────────────────────
const MODULOS = [
  { id: 'visao', nome: 'Visão geral', d: 'M3 12l9-8 9 8M5 10v10h14V10' },
  { id: 'loja', nome: 'Pedidos do site', d: 'M6 7h12l-1 13H7zM9 7a3 3 0 0 1 6 0' },
  { id: 'pedidos', nome: 'Pedidos', d: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6' },
  { id: 'clientes', nome: 'Clientes', d: 'M16 19v-1a4 4 0 0 0-8 0v1M12 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6M20 19v-1a3 3 0 0 0-2-2.8M4 19v-1a3 3 0 0 1 2-2.8' },
  { id: 'financeiro', nome: 'Financeiro', d: 'M4 7h16v10H4zM12 9v6' },
  { id: 'estoque', nome: 'Estoque', d: 'M4 8l8-4 8 4-8 4zM4 8v8l8 4 8-4V8M12 12v8' },
  { id: 'pecas', nome: 'Galeria do site', d: 'M4 5h16v14H4zM4 15l4-4 4 4 3-3 5 5M15 9h.01' },
  { id: 'editor', nome: 'Editor do site', d: 'M4 5h16v14H4zM4 9h16M9 9v10' },
  { id: 'estudio', nome: 'Estúdio de fotos', d: 'M4 7h3l2-3h6l2 3h3v12H4zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8' },
  { id: 'redes', nome: 'Redes sociais', d: 'M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8' },
  { id: 'usuarios', nome: 'Usuários', d: 'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4 21v-1a6 6 0 0 1 12 0v1M19 8v6M16 11h6' }
];
const SEM_USUARIOS = MODULOS.filter((m) => m.id !== 'usuarios');
const tudo = (nivel) => Object.fromEntries(SEM_USUARIOS.map((m) => [m.id, nivel]));

// Perfis prontos: preenchem a matriz de permissões, que pode ser ajustada à mão.
const PERFIS = {
  administrador: { nome: 'Administrador', permissoes: tudo('editar') },
  financeiro: { nome: 'Financeiro', permissoes: { visao: 'ver', financeiro: 'editar', pedidos: 'ver', loja: 'ver', clientes: 'ver' } },
  producao: { nome: 'Produção', permissoes: { visao: 'ver', loja: 'editar', pedidos: 'editar', estoque: 'editar', clientes: 'ver' } },
  marketing: { nome: 'Marketing', permissoes: { visao: 'ver', pecas: 'editar', editor: 'editar', estudio: 'editar', redes: 'editar', clientes: 'ver' } },
  visualizador: { nome: 'Somente leitura', permissoes: tudo('ver') },
  personalizado: { nome: 'Personalizado', permissoes: {} }
};
const NOME_PAPEL = { dono: 'Dono (acesso total)', ...Object.fromEntries(Object.entries(PERFIS).map(([k, v]) => [k, v.nome])) };

let eu = null; // perfil do usuário logado (doc usuarios/{uid})
// 'loja' (pedidos do site) herda a permissão de 'pedidos' para quem foi cadastrado antes deste módulo existir
const nivel = (mod) => (eu?.papel === 'dono' ? 'editar' : (mod === 'usuarios' ? '' : eu?.permissoes?.[mod] || (mod === 'loja' ? eu?.permissoes?.pedidos : '') || ''));
const podeVer = (mod) => ['ver', 'editar'].includes(nivel(mod));
const podeEditar = (mod) => nivel(mod) === 'editar';

// ───────────────────────── inicialização e acesso ─────────────────────────
if (firebaseConfig.apiKey === 'PREENCHER') {
  document.body.innerHTML = '<p style="padding:40px;font-family:sans-serif">Configure <code>assets/js/firebase-config.js</code> com os dados do projeto Firebase.</p>';
  throw new Error('firebase-config não preenchido');
}

onAuthStateChanged(auth, async (user) => {
  mostrar('tela-carregando');
  try {
    if (!user) {
      const setup = await getDoc(doc(db, 'config', 'setup'));
      mostrar(setup.exists() ? 'tela-login' : 'tela-setup');
      return;
    }
    const snap = await getDoc(doc(db, 'usuarios', user.uid));
    if (!snap.exists() || snap.data().ativo !== true) { mostrar('tela-sem-acesso'); return; }
    eu = { uid: user.uid, ...snap.data() };
    updateDoc(doc(db, 'usuarios', user.uid), { ultimoAcesso: serverTimestamp() }).catch(() => {});
    montarPainel();
  } catch (e) {
    console.error(e);
    mostrar('tela-login');
    $('#form-login .erro').textContent = msgErro(e);
  }
});

// Primeiro acesso: cria a conta e, no mesmo lote, o perfil "dono" + config/setup.
$('#form-setup').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const f = ev.target, erro = $('.erro', f), btn = $('button[type=submit]', f);
  const { nome, email, senha, senha2 } = Object.fromEntries(new FormData(f));
  if (senha !== senha2) { erro.textContent = 'As senhas não são iguais.'; return; }
  btn.disabled = true; erro.textContent = '';
  try {
    const setup = await getDoc(doc(db, 'config', 'setup'));
    if (setup.exists()) { erro.textContent = 'O painel já foi configurado. Use a tela de entrada.'; mostrar('tela-login'); return; }
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), senha);
    await updateProfile(cred.user, { displayName: nome.trim() });
    const lote = writeBatch(db);
    lote.set(doc(db, 'usuarios', cred.user.uid), {
      nome: nome.trim(), email: email.trim().toLowerCase(), papel: 'dono', permissoes: {}, ativo: true,
      criadoEm: serverTimestamp()
    });
    lote.set(doc(db, 'config', 'setup'), { ownerUid: cred.user.uid, concluidoEm: serverTimestamp() });
    await lote.commit();
    location.reload();
  } catch (e) {
    erro.textContent = msgErro(e);
    if (auth.currentUser) await signOut(auth).catch(() => {});
  } finally { btn.disabled = false; }
});

$('#form-login').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const f = ev.target, erro = $('.erro', f), btn = $('button[type=submit]', f);
  const { email, senha } = Object.fromEntries(new FormData(f));
  btn.disabled = true; erro.textContent = '';
  try { await signInWithEmailAndPassword(auth, email.trim(), senha); }
  catch (e) { erro.textContent = msgErro(e); }
  finally { btn.disabled = false; }
});

$('#btn-esqueci').addEventListener('click', async () => {
  const email = $('#form-login [name=email]').value.trim();
  const erro = $('#form-login .erro');
  if (!email) { erro.textContent = 'Digite seu e-mail acima e toque de novo em "Esqueci a senha".'; return; }
  try { await sendPasswordResetEmail(auth, email); erro.textContent = ''; aviso('Se o e-mail tiver conta, o link para criar nova senha foi enviado.'); }
  catch (e) { erro.textContent = msgErro(e); }
});

document.addEventListener('click', (ev) => { if (ev.target.closest('[data-acao=sair]')) signOut(auth); });
// Fechar a janela sem validar o formulário: X, Cancelar ou clique fora dela
document.addEventListener('click', (ev) => {
  const dlg = $('#janela');
  if (ev.target.closest('[data-fechar]') || ev.target === dlg) dlg.close();
});

// ───────────────────────── painel ─────────────────────────
function montarPainel() {
  const visiveis = MODULOS.filter((m) => podeVer(m.id) || (m.id === 'usuarios' && eu.papel === 'dono'));
  $('#menu').innerHTML = visiveis.map((m) => `<a href="#${m.id}" data-mod="${m.id}">${icone(m.d)}<span>${m.nome}</span></a>`).join('');
  $('#usuario-nome').textContent = eu.nome || eu.email;
  $('#usuario-papel').textContent = NOME_PAPEL[eu.papel] || eu.papel;
  $('#avatar').textContent = (eu.nome || eu.email || '?').trim()[0].toUpperCase();
  mostrar('app');
  ouvirPedidosSite();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').then(() => registrarPush()).catch(() => {});
  window.onhashchange = () => abrir(location.hash.slice(1));
  abrir(location.hash.slice(1) || visiveis[0]?.id);
}

const RENDER = {};
async function abrir(id) {
  const mod = MODULOS.find((m) => m.id === id);
  const permitido = mod && (id === 'usuarios' ? eu.papel === 'dono' : podeVer(id));
  if (!permitido) { const prim = $('#menu a'); if (prim && prim.dataset.mod !== id) location.hash = prim.dataset.mod; return; }
  document.querySelectorAll('#menu a').forEach((a) => a.classList.toggle('ativo', a.dataset.mod === id));
  $('#topo-titulo').textContent = mod.nome;
  $('#topo-sub').textContent = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  $('#topo-acoes').innerHTML = '';
  $('#modulo').innerHTML = '<div class="card vazio">Carregando…</div>';
  try { await (RENDER[id] || crud(id))(); }
  catch (e) { console.error(e); $('#modulo').innerHTML = `<div class="card vazio">${esc(msgErro(e))}</div>`; }
}

// ───────────────────────── janela de formulário ─────────────────────────
// campos: [{k, rotulo, tipo: text|number|date|select|textarea|checkbox|imagem, opcoes, larga, obrig}]
function campoHTML(c, v) {
  const val = v ?? (c.tipo === 'date' && c.hoje ? hoje() : '');
  const req = c.obrig ? 'required' : '';
  const cls = c.larga || ['textarea', 'imagem'].includes(c.tipo) ? 'larga' : '';
  if (c.tipo === 'checkbox') return `<label class="check ${cls}"><input type="checkbox" name="${c.k}" ${v ? 'checked' : ''}>${esc(c.rotulo)}</label>`;
  if (c.tipo === 'select') return `<label class="${cls}">${esc(c.rotulo)}<select name="${c.k}" ${req}>${c.opcoes.map((o) => `<option ${o === val ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select></label>`;
  if (c.tipo === 'textarea') return `<label class="${cls}">${esc(c.rotulo)}<textarea name="${c.k}" rows="3" ${req}>${esc(val)}</textarea></label>`;
  if (c.tipo === 'imagem') return `<label class="larga">${esc(c.rotulo)}<input type="file" accept="image/*" data-imagem="${c.k}"><input type="hidden" name="${c.k}" value="${esc(val)}"><img class="preview-img" alt="" ${val ? `src="${esc(urlImg(val))}"` : 'hidden'}></label>`;
  const step = c.tipo === 'number' ? 'step="0.01"' : '';
  const dl = c.lista ? ` list="${c.lista}" autocomplete="off"` : '';
  const opts = c.lista === 'lista-materiais' ? `<datalist id="lista-materiais">${MATERIAIS_RESINA.map(([, n]) => `<option value="${esc(n)}">`).join('')}</datalist>` : '';
  return `<label class="${cls}">${esc(c.rotulo)}<input type="${c.tipo || 'text'}" name="${c.k}" value="${esc(val)}"${dl} ${step} ${req}>${opts}</label>`;
}

// Reduz a foto para WebP de até 1200 px (~100–200 KB) e devolve data URL para salvar no Firestore.
function comprimir(file, max = 1200, q = 0.82) {
  return new Promise((ok, falha) => {
    const img = new Image();
    img.onload = () => {
      const r = Math.min(1, max / Math.max(img.width, img.height));
      const cv = document.createElement('canvas');
      cv.width = Math.round(img.width * r); cv.height = Math.round(img.height * r);
      cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
      URL.revokeObjectURL(img.src);
      ok(cv.toDataURL('image/webp', q));
    };
    img.onerror = falha;
    img.src = URL.createObjectURL(file);
  });
}

function janela(titulo, html, aoSalvar, { textoSalvar = 'Salvar' } = {}) {
  const dlg = $('#janela'), form = $('#janela-form');
  $('#janela-titulo').textContent = titulo;
  $('#janela-corpo').innerHTML = html;
  $('#janela-salvar').textContent = textoSalvar;
  $('.erro', form).textContent = '';
  form.querySelectorAll('[data-imagem]').forEach((inp) => inp.addEventListener('change', async () => {
    const f = inp.files[0]; if (!f) return;
    const url = await comprimir(f);
    if (url.length > 900000) { $('.erro', form).textContent = 'Imagem grande demais mesmo comprimida. Tente outra.'; return; }
    inp.nextElementSibling.value = url;
    const prev = inp.nextElementSibling.nextElementSibling; prev.src = url; prev.hidden = false;
  }));
  form.onsubmit = async (ev) => {
    if (ev.submitter?.value !== 'salvar') return;
    ev.preventDefault();
    if (!form.reportValidity()) return;
    const btn = $('#janela-salvar'); btn.disabled = true;
    try { await aoSalvar(form); dlg.close(); }
    catch (e) { console.error(e); $('.erro', form).textContent = msgErro(e); }
    finally { btn.disabled = false; }
  };
  dlg.showModal();
}

function lerCampos(form, campos) {
  const d = {};
  for (const c of campos) {
    const el = form.elements[c.k];
    if (c.tipo === 'checkbox') d[c.k] = el.checked;
    else if (c.tipo === 'number') d[c.k] = el.value === '' ? null : Number(el.value);
    else d[c.k] = el.value.trim();
  }
  return d;
}

// ───────────────────────── cadastros (CRUD genérico) ─────────────────────────
const ETAPAS = ['Briefing', 'Orçamento enviado', 'Derramamento', 'Cura 72h', 'Acabamento', 'Pronto', 'Enviado', 'Entregue', 'Cancelado'];
const COR_ETAPA = { Briefing: COR.ouro, 'Orçamento enviado': COR.ouro, Derramamento: COR.turq, 'Cura 72h': COR.azul, Acabamento: COR.violeta, Pronto: COR.verde, Enviado: COR.rosa, Entregue: COR.verde, Cancelado: '#6B6075' };
const TIPOS = ['Marcador de página', 'Kit presente', 'Chaveiro', 'Lembrancinhas', 'Porta-objetos', 'Outro'];

// Lista completa de materiais para arte em resina: [categoria, material, unidade]
const CATS_MATERIAL = ['Resina e químicos', 'Pigmentos e brilhos', 'Inclusões', 'Moldes', 'Acabamento e ferragens', 'Ferramentas e consumo', 'Segurança (EPI)', 'Embalagem', 'Outros'];
const MATERIAIS_RESINA = [
  ['Resina e químicos', 'Resina epóxi cristal', 'kg'], ['Resina e químicos', 'Endurecedor / catalisador', 'kg'],
  ['Resina e químicos', 'Resina epóxi para derramamento profundo', 'kg'], ['Resina e químicos', 'Resina UV', 'g'],
  ['Resina e químicos', 'Desmoldante', 'ml'], ['Resina e químicos', 'Álcool isopropílico', 'ml'],
  ['Resina e químicos', 'Verniz / selante em spray', 'ml'], ['Resina e químicos', 'Selador para papel e madeira', 'ml'],
  ['Resina e químicos', 'Silicone para fazer moldes', 'kg'],
  ['Pigmentos e brilhos', 'Pigmento perolado (mica em pó)', 'g'], ['Pigmentos e brilhos', 'Pigmento líquido translúcido', 'ml'],
  ['Pigmentos e brilhos', 'Pigmento opaco / branco', 'ml'], ['Pigmentos e brilhos', 'Tinta alcoólica', 'ml'],
  ['Pigmentos e brilhos', 'Pigmento fluorescente / neon', 'g'], ['Pigmentos e brilhos', 'Pigmento fotoluminescente (brilha no escuro)', 'g'],
  ['Pigmentos e brilhos', 'Glitter fino', 'g'], ['Pigmentos e brilhos', 'Glitter flocado', 'g'], ['Pigmentos e brilhos', 'Glitter holográfico', 'g'],
  ['Pigmentos e brilhos', 'Folha de ouro (livreto)', 'un'], ['Pigmentos e brilhos', 'Folha de prata (livreto)', 'un'],
  ['Pigmentos e brilhos', 'Folha de cobre (livreto)', 'un'], ['Pigmentos e brilhos', 'Pó metálico dourado', 'g'],
  ['Inclusões', 'Flores secas', 'pct'], ['Inclusões', 'Flores prensadas', 'pct'], ['Inclusões', 'Folhas secas', 'pct'],
  ['Inclusões', 'Conchas', 'pct'], ['Inclusões', 'Pedrinhas / cristais', 'pct'], ['Inclusões', 'Strass', 'pct'],
  ['Inclusões', 'Miçangas e pérolas', 'pct'], ['Inclusões', 'Terço / mini crucifixo', 'un'], ['Inclusões', 'Papel decorado / ilustração impressa', 'un'],
  ['Inclusões', 'Fotos impressas', 'un'], ['Inclusões', 'Letras e números adesivos', 'pct'],
  ['Moldes', 'Molde de marcador de página', 'un'], ['Moldes', 'Molde de chaveiro', 'un'], ['Moldes', 'Molde de letras / iniciais', 'un'],
  ['Moldes', 'Molde de tag pet (osso)', 'un'], ['Moldes', 'Molde de porta-objetos / bandeja', 'un'], ['Moldes', 'Molde de porta-copos', 'un'],
  ['Moldes', 'Molde de plaquinha / topo de bolo', 'un'], ['Moldes', 'Molde de coração', 'un'], ['Moldes', 'Molde de caneta', 'un'],
  ['Acabamento e ferragens', 'Argola de chaveiro', 'un'], ['Acabamento e ferragens', 'Corrente / mosquetão', 'un'],
  ['Acabamento e ferragens', 'Borla (tassel)', 'un'], ['Acabamento e ferragens', 'Fita de cetim', 'm'], ['Acabamento e ferragens', 'Pino com rosca (parafuso olhal)', 'un'],
  ['Acabamento e ferragens', 'Ilhós', 'un'], ['Acabamento e ferragens', 'Caneta para personalizar (corpo)', 'un'],
  ['Acabamento e ferragens', 'Lixa d\'água (grãos variados)', 'un'], ['Acabamento e ferragens', 'Pasta de polimento', 'g'],
  ['Acabamento e ferragens', 'Brocas finas para furar', 'un'],
  ['Ferramentas e consumo', 'Copos medidores graduados', 'un'], ['Ferramentas e consumo', 'Palitos / espátulas de mistura', 'un'],
  ['Ferramentas e consumo', 'Pipetas / conta-gotas', 'un'], ['Ferramentas e consumo', 'Fita crepe', 'un'], ['Ferramentas e consumo', 'Filme plástico', 'm'],
  ['Ferramentas e consumo', 'Papel toalha', 'un'], ['Ferramentas e consumo', 'Lenços / panos de limpeza', 'un'],
  ['Segurança (EPI)', 'Luvas nitrílicas', 'pct'], ['Segurança (EPI)', 'Filtro de máscara para vapores orgânicos', 'un'],
  ['Embalagem', 'Caixas de presente', 'un'], ['Embalagem', 'Saquinhos de organza', 'un'], ['Embalagem', 'Papel de seda', 'un'],
  ['Embalagem', 'Tags / etiquetas da marca', 'un'], ['Embalagem', 'Cartão de cuidados com a peça', 'un'], ['Embalagem', 'Adesivos da marca', 'un'],
  ['Embalagem', 'Plástico bolha', 'm'], ['Embalagem', 'Envelopes / caixas de envio', 'un']
];

async function importarMateriais(ev) {
  const existentes = new Set((cache.materiais || []).map((m) => (m.nome || '').toLowerCase()));
  const novos = MATERIAIS_RESINA.filter(([, n]) => !existentes.has(n.toLowerCase()));
  if (!novos.length) { aviso('A lista completa já está no estoque.'); return; }
  if (!confirm(`Adicionar ${novos.length} materiais de resina ao estoque (com quantidade zero, para você preencher)?`)) return;
  ev.target.disabled = true;
  try {
    const lote = writeBatch(db);
    novos.forEach(([categoria, nome, unidade]) => lote.set(doc(collection(db, 'materiais')), {
      categoria, nome, unidade, quantidade: 0, minimo: null, custoUnit: null, fornecedor: '', criadoEm: serverTimestamp(), atualizadoPor: eu.uid
    }));
    await lote.commit();
    aviso(`${novos.length} materiais adicionados.`); abrir('estoque');
  } catch (e) { aviso(msgErro(e)); ev.target.disabled = false; }
}

const CADASTROS = {
  pedidos: {
    colecao: 'pedidos', singular: 'pedido', ordem: 'prazo',
    campos: [
      { k: 'cliente', rotulo: 'Cliente', obrig: true }, { k: 'whatsapp', rotulo: 'WhatsApp' },
      { k: 'tipo', rotulo: 'Peça', tipo: 'select', opcoes: TIPOS }, { k: 'quantidade', rotulo: 'Quantidade', tipo: 'number' },
      { k: 'etapa', rotulo: 'Etapa', tipo: 'select', opcoes: ETAPAS }, { k: 'prazo', rotulo: 'Prazo de entrega', tipo: 'date' },
      { k: 'valor', rotulo: 'Valor total (R$)', tipo: 'number' }, { k: 'sinal', rotulo: 'Sinal recebido (R$)', tipo: 'number' },
      { k: 'paleta', rotulo: 'Cores / paleta', larga: true }, { k: 'obs', rotulo: 'Detalhes (nome, flores, iniciais…)', tipo: 'textarea' }
    ],
    colunas: [
      ['Cliente', (r) => `<b>${esc(r.cliente)}</b><br><small>${esc(r.tipo)}${r.quantidade ? ' · ' + esc(r.quantidade) + ' un' : ''}</small>`],
      ['Etapa', (r) => chip(r.etapa || '—', COR_ETAPA[r.etapa])], ['Prazo', (r) => dataBR(r.prazo)],
      ['Valor', (r) => brl(r.valor)], ['Falta receber', (r) => brl((r.valor || 0) - (r.sinal || 0))]
    ]
  },
  clientes: {
    colecao: 'clientes', singular: 'cliente', ordem: 'nome',
    campos: [
      { k: 'nome', rotulo: 'Nome', obrig: true }, { k: 'whatsapp', rotulo: 'WhatsApp' },
      { k: 'instagram', rotulo: 'Instagram' }, { k: 'cidade', rotulo: 'Cidade' },
      { k: 'origem', rotulo: 'Como conheceu', tipo: 'select', opcoes: ['Instagram', 'WhatsApp', 'Indicação', 'Feira', 'Site', 'Outro'] },
      { k: 'aniversario', rotulo: 'Aniversário', tipo: 'date' },
      { k: 'etiquetas', rotulo: 'Etiquetas (VIP, revenda…)', larga: true }, { k: 'obs', rotulo: 'Observações', tipo: 'textarea' },
      { k: 'consentimento', rotulo: 'Cliente autorizou guardar os dados para contato (LGPD)', tipo: 'checkbox', larga: true }
    ],
    colunas: [
      ['Nome', (r) => `<b>${esc(r.nome)}</b><br><small>${esc(r.cidade)}</small>`],
      ['WhatsApp', (r) => r.whatsapp ? `<a href="https://wa.me/55${esc(String(r.whatsapp).replace(/\D/g, ''))}" target="_blank" rel="noopener">${esc(r.whatsapp)}</a>` : '—'],
      ['Origem', (r) => chip(r.origem || '—', COR.azul)], ['Aniversário', (r) => dataBR(r.aniversario)],
      ['Etiquetas', (r) => esc(r.etiquetas)]
    ]
  },
  financeiro: {
    colecao: 'lancamentos', singular: 'lançamento', ordem: 'vencimento',
    campos: [
      { k: 'tipo', rotulo: 'Tipo', tipo: 'select', opcoes: ['Receita', 'Despesa'] },
      { k: 'categoria', rotulo: 'Categoria', tipo: 'select', opcoes: ['Venda', 'Sinal de pedido', 'Material', 'Embalagem', 'Frete', 'Mídia (anúncios)', 'Fotografia', 'Taxas', 'Outros'] },
      { k: 'descricao', rotulo: 'Descrição', larga: true, obrig: true }, { k: 'valor', rotulo: 'Valor (R$)', tipo: 'number', obrig: true },
      { k: 'vencimento', rotulo: 'Data / vencimento', tipo: 'date', hoje: true }, { k: 'pago', rotulo: 'Já foi pago / recebido', tipo: 'checkbox' }
    ],
    colunas: [
      ['Data', (r) => dataBR(r.vencimento)], ['Descrição', (r) => `<b>${esc(r.descricao)}</b><br><small>${esc(r.categoria)}</small>`],
      ['Tipo', (r) => chip(r.tipo, r.tipo === 'Receita' ? COR.verde : COR.rosa)],
      ['Valor', (r) => `<b style="color:${r.tipo === 'Receita' ? COR.verde : COR.rosa}">${r.tipo === 'Receita' ? '+' : '−'} ${brl(r.valor)}</b>`],
      ['Situação', (r) => r.pago ? chip('Pago', COR.verde) : chip('Pendente', COR.ouro)]
    ]
  },
  estoque: {
    colecao: 'materiais', singular: 'material', ordem: 'categoria',
    campos: [
      { k: 'nome', rotulo: 'Material (digite ou escolha da lista)', obrig: true, lista: 'lista-materiais' },
      { k: 'categoria', rotulo: 'Categoria', tipo: 'select', opcoes: CATS_MATERIAL }, { k: 'unidade', rotulo: 'Unidade', tipo: 'select', opcoes: ['kg', 'g', 'ml', 'litro', 'un', 'pct', 'm'] },
      { k: 'quantidade', rotulo: 'Em estoque', tipo: 'number' }, { k: 'minimo', rotulo: 'Estoque mínimo', tipo: 'number' },
      { k: 'custoUnit', rotulo: 'Custo por unidade (R$)', tipo: 'number' }, { k: 'fornecedor', rotulo: 'Fornecedor' }
    ],
    colunas: [
      ['Material', (r) => `<b>${esc(r.nome)}</b><br><small>${esc(r.categoria || '')}</small>`], ['Em estoque', (r) => `${esc(r.quantidade ?? 0)} ${esc(r.unidade)}`],
      ['Mínimo', (r) => `${esc(r.minimo ?? 0)} ${esc(r.unidade)}`],
      ['Nível', (r) => (Number(r.quantidade) < Number(r.minimo) ? chip('Repor', COR.rosa) : chip('OK', COR.verde))],
      ['Custo', (r) => brl(r.custoUnit)], ['Fornecedor', (r) => esc(r.fornecedor)]
    ]
  },
  pecas: {
    colecao: 'pecas', singular: 'peça', fem: true, ordem: 'ordem',
    campos: [
      { k: 'nome', rotulo: 'Nome da peça', obrig: true },
      { k: 'categoria', rotulo: 'Categoria', tipo: 'select', opcoes: ['Marcadores', 'Kits presente', 'Chaveiros', 'Lembrancinhas', 'Bandejas', 'Outros'] },
      { k: 'preco', rotulo: 'Preço exibido (ex.: a partir de R$ 35)' }, { k: 'ordem', rotulo: 'Ordem na galeria', tipo: 'number' },
      { k: 'imagem', rotulo: 'Foto', tipo: 'imagem' }, { k: 'descricao', rotulo: 'Descrição', tipo: 'textarea' },
      { k: 'publicada', rotulo: 'Mostrar no site', tipo: 'checkbox' }, { k: 'destaque', rotulo: 'Peça em destaque', tipo: 'checkbox' }
    ],
    colunas: [
      ['', (r) => r.imagem ? `<img class="mini" src="${esc(urlImg(r.imagem))}" alt="">` : ''],
      ['Nº', (r) => esc(r.ordem ?? '')], ['Peça', (r) => `<b>${esc(r.nome)}</b><br><small>${esc(r.categoria)}</small>`], ['Preço', (r) => esc(r.preco || '—')],
      ['No site', (r) => r.publicada ? chip('Publicada', COR.verde) : chip('Oculta', '#6B6075')]
    ]
  }
};

// Caminho de imagem: data URL ou http ficam iguais; caminho do site ganha ../ (o painel está em /admin/)
const urlImg = (v) => (/^(data:|https?:|\/)/.test(v || '') ? v : '../' + v);

// As peças que o site mostra enquanto a galeria do Firestore está vazia
const PECAS_SITE = [
  ['p02', 'Marcadores com terço e flores', 'Marcadores'], ['p05', 'Porta-objetos azul com folha de ouro', 'Bandejas'],
  ['p01', 'Kit marcador, caneta e chaveiro', 'Kits presente'], ['p08', 'Lembrancinhas de chá de bebê', 'Lembrancinhas'],
  ['p03', 'Marcador rosa com terço', 'Marcadores'], ['p07', 'Chaveiro tubo com borboletas', 'Chaveiros'],
  ['p11', 'Chaveiro pet com nome', 'Chaveiros'], ['p16', 'Kit marcador com caixa ilustrada', 'Kits presente'],
  ['p00', 'Marcador lilás com caixa', 'Marcadores'], ['p18', 'Lembrancinhas pet em organza', 'Lembrancinhas'],
  ['p04', 'Kit marcadores com borla vermelha', 'Kits presente'], ['p13', 'Marcador ilustrado com borla', 'Marcadores'],
  ['p17', 'Kit caneta, chaveiro e marcador com nome', 'Kits presente'], ['p06', 'Porta-objetos, vista lateral', 'Bandejas'],
  ['p14', 'Marcador de fantasia', 'Marcadores'], ['p15', 'Marcador azul-noite', 'Marcadores']
];
async function importarPecas(ev) {
  if (ev?.target) ev.target.disabled = true;
  try {
    const lote = writeBatch(db);
    PECAS_SITE.forEach(([f, nome, categoria], i) => lote.set(doc(collection(db, 'pecas')), {
      nome, categoria, imagem: `assets/img/pecas/${f}.webp`, preco: '', descricao: '', ordem: i + 1,
      publicada: true, destaque: i === 0, criadoEm: serverTimestamp(), atualizadoPor: eu.uid
    }));
    await lote.commit();
    aviso('16 peças trazidas do site. Agora é só ajustar preços e textos.');
    abrir('pecas');
  } catch (e) { aviso(msgErro(e)); if (ev?.target) ev.target.disabled = false; }
}

const cache = {};
async function lista(colecao) {
  const s = await getDocs(collection(db, colecao));
  cache[colecao] = s.docs.map((d) => ({ id: d.id, ...d.data() }));
  return cache[colecao];
}

function crud(id) {
  return async function render() {
    const cfg = CADASTROS[id];
    const edita = podeEditar(id);
    if (edita) {
      $('#topo-acoes').innerHTML = `<input class="busca" type="search" placeholder="Buscar…" id="busca">${id === 'estoque' ? '<button class="btn btn-secundario" id="btn-lista-materiais">Lista completa de materiais</button>' : ''}<button class="btn btn-primario" id="btn-novo">+ ${cfg.fem ? 'Nova' : 'Novo'} ${esc(cfg.singular)}</button>`;
      $('#btn-lista-materiais')?.addEventListener('click', importarMateriais);
      $('#btn-novo').onclick = () => formRegistro(id);
    } else {
      $('#topo-acoes').innerHTML = '<input class="busca" type="search" placeholder="Buscar…" id="busca">';
    }
    let dados = await lista(cfg.colecao);
    const topoHTML = cfg.topo ? await cfg.topo(dados) : '';
    dados.sort((a, b) => (typeof a[cfg.ordem] === 'number' || typeof b[cfg.ordem] === 'number') ? (a[cfg.ordem] ?? 999) - (b[cfg.ordem] ?? 999) : String(a[cfg.ordem] ?? '').localeCompare(String(b[cfg.ordem] ?? ''), 'pt-BR'));
    const desenhar = (filtro = '') => {
      const f = filtro.toLowerCase();
      const linhas = dados.filter((r) => !f || JSON.stringify(r).toLowerCase().includes(f));
      $('#modulo').innerHTML = topoHTML + `<div class="card">${linhas.length ? `<div class="tabela-caixa"><table>
        <thead><tr>${cfg.colunas.map(([t]) => `<th scope="col">${esc(t)}</th>`).join('')}${edita ? '<th></th>' : ''}</tr></thead>
        <tbody>${linhas.map((r) => `<tr>${cfg.colunas.map(([, fn]) => `<td>${fn(r)}</td>`).join('')}${edita ? `<td><div class="acoes-linha">${cfg.acoesExtra ? cfg.acoesExtra(r) : ''}
          <button class="btn-icone" data-editar="${esc(r.id)}" aria-label="Editar">${icone('M4 20h4L19 9l-4-4L4 16zM14 6l4 4')}</button>
          <button class="btn-icone" data-apagar="${esc(r.id)}" aria-label="Apagar">${icone('M5 7h14M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3')}</button></div></td>` : ''}</tr>`).join('')}</tbody></table></div>`
        : `<p class="vazio">${cfg.fem ? 'Nenhuma' : 'Nenhum'} ${esc(cfg.singular)} ${f ? (cfg.fem ? 'encontrada' : 'encontrado') : (cfg.fem ? 'cadastrada ainda' : 'cadastrado ainda')}.</p>${id === 'pecas' && edita && !dados.length ? '<p style="text-align:center"><button class="btn btn-primario" id="btn-importar">Trazer as 16 peças que já estão no site</button></p>' : ''}`}</div>`;
      $('#btn-importar')?.addEventListener('click', importarPecas);
    };
    desenhar();
    $('#busca').oninput = (e) => desenhar(e.target.value);
    $('#modulo').onclick = async (e) => {
      if (cfg.aoClicar && cfg.aoClicar(e, dados)) return;
      const ed = e.target.closest('[data-editar]'), ap = e.target.closest('[data-apagar]');
      if (ed) formRegistro(id, dados.find((r) => r.id === ed.dataset.editar));
      if (ap && confirm(`Apagar ${cfg.fem ? 'esta' : 'este'} ${cfg.singular}? Não dá para desfazer.`)) {
        try { await deleteDoc(doc(db, cfg.colecao, ap.dataset.apagar)); aviso('Apagado.'); abrir(id); }
        catch (err) { aviso(msgErro(err)); }
      }
    };
  };
}

function formRegistro(id, reg) {
  const cfg = CADASTROS[id];
  janela(`${reg ? 'Editar' : (cfg.fem ? 'Nova' : 'Novo')} ${cfg.singular}`, cfg.campos.map((c) => campoHTML(c, reg?.[c.k])).join(''), async (form) => {
    const dados = { ...lerCampos(form, cfg.campos), atualizadoEm: serverTimestamp(), atualizadoPor: eu.uid };
    if (reg) await updateDoc(doc(db, cfg.colecao, reg.id), dados);
    else await addDoc(collection(db, cfg.colecao), { ...dados, criadoEm: serverTimestamp() });
    aviso('Salvo.'); abrir(id);
  });
  if (id === 'estoque') {
    const f = $('#janela-form');
    f.elements.nome.addEventListener('input', () => {
      const m = MATERIAIS_RESINA.find(([, n]) => n.toLowerCase() === f.elements.nome.value.trim().toLowerCase());
      if (m) { f.elements.categoria.value = m[0]; f.elements.unidade.value = m[2]; }
    });
  }
}

// ───────────────────────── gráficos simples (HTML/CSS) ─────────────────────────
const MESES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
const ultimosMeses = (n) => Array.from({ length: n }, (_, i) => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - (n - 1 - i)); return d.toISOString().slice(0, 7); });
const rotuloMes = (ym) => MESES[+ym.slice(5, 7) - 1] + '/' + ym.slice(2, 4);
const dataDe = (r) => (r.data || r.vencimento || (r.criadoEm?.toDate ? r.criadoEm.toDate().toISOString().slice(0, 10) : '') || r.prazo || '');
const kpiCard = (t, v, c, sub = '') => `<div class="card kpi" style="background:linear-gradient(160deg,${c}24,#fff 60%)"><span><i style="background:${c};box-shadow:0 0 10px ${c}"></i>${esc(t)}</span><b>${esc(v)}</b>${sub ? `<small style="color:var(--texto3)">${sub}</small>` : ''}</div>`;

// Barras agrupadas: series = [{nome, cor, valores[]}]
function barras(rotulos, series, fmt = (v) => v) {
  const max = Math.max(1, ...series.flatMap((s) => s.valores));
  return `<div class="grafico">${rotulos.map((r, i) => `<div class="g-col"><div class="g-barras">${series.map((s) => `<div class="g-barra grow" title="${esc(s.nome)}: ${esc(fmt(s.valores[i]))}" style="height:${Math.round(s.valores[i] / max * 100)}%;background:${s.cor};animation-delay:${i * 50}ms"><span>${s.valores[i] ? esc(fmt(s.valores[i])) : ''}</span></div>`).join('')}</div><small>${esc(r)}</small></div>`).join('')}</div>
    <div class="g-legenda">${series.map((s) => `<span><i style="background:${s.cor}"></i>${esc(s.nome)}</span>`).join('')}</div>`;
}
// Barras horizontais: itens = [[rótulo, valor, cor]]
function barrasH(itens, fmt = (v) => v) {
  const max = Math.max(1, ...itens.map((i) => i[1]));
  return itens.length ? itens.map(([r, v, c]) => `<div class="gh-linha"><span>${esc(r)}</span><div class="gh-trilho"><div style="width:${Math.max(2, v / max * 100)}%;background:${c}"></div></div><b>${esc(fmt(v))}</b></div>`).join('') : '<p class="vazio">Sem dados ainda.</p>';
}
const CORES = ['#A374FF', '#3FD5D0', '#5B9BFF', '#F3C55A', '#FF8AD0', '#4ADE80', '#F59E0B', '#94A3B8', '#E879F9'];

// ───────────────────────── estoque: valor, consumo, alertas, entradas e baixas ─────────────────────────
const valorItem = (m) => (Number(m.quantidade) || 0) * (Number(m.custoUnit) || 0);
function consumoDiario(m, movs) {
  const desde = new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10);
  const usado = movs.filter((x) => x.materialId === m.id && x.tipo === 'saida' && dataDe(x) >= desde).reduce((s, x) => s + (Number(x.quantidade) || 0), 0);
  return usado / 30;
}
function diasRestantes(m, movs) {
  const c = consumoDiario(m, movs);
  return c > 0 ? Math.floor((Number(m.quantidade) || 0) / c) : null;
}
function situacao(m, movs) {
  const q = Number(m.quantidade) || 0, d = diasRestantes(m, movs);
  if (q <= 0 && !movs.some((x) => x.materialId === m.id && x.tipo === 'entrada')) return ['Sem estoque', '#6B6075'];
  if (q <= 0) return ['Acabou', COR.rosa];
  if (m.minimo != null && q < Number(m.minimo)) return ['Repor', COR.rosa];
  if (d != null && d <= 15) return [`Acaba em ~${d} dias`, COR.ouro];
  return ['OK', COR.verde];
}

let movsCache = [];
async function topoEstoque(mats) {
  movsCache = await lista('movimentos').catch(() => []);
  movsCache.sort((a, b) => dataDe(b).localeCompare(dataDe(a)));
  const total = mats.reduce((s, m) => s + valorItem(m), 0);
  const alertas = mats.map((m) => [m, situacao(m, movsCache)]).filter(([, s]) => !['OK', 'Sem estoque'].includes(s[0]));
  const mes = hoje().slice(0, 7);
  const saidasMes = movsCache.filter((x) => x.tipo === 'saida' && dataDe(x).startsWith(mes)).reduce((s, x) => s + (Number(x.valor) || 0), 0);
  const entradasMes = movsCache.filter((x) => x.tipo === 'entrada' && dataDe(x).startsWith(mes)).reduce((s, x) => s + (Number(x.valor) || 0), 0);
  const porCat = Object.entries(mats.reduce((a, m) => { const c = m.categoria || 'Outros'; a[c] = (a[c] || 0) + valorItem(m); return a; }, {}))
    .filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).map(([c, v], i) => [c, v, CORES[i % CORES.length]]);
  const meses = ultimosMeses(6);
  const serie = (tipo) => meses.map((ym) => movsCache.filter((x) => x.tipo === tipo && dataDe(x).startsWith(ym)).reduce((s, x) => s + (Number(x.valor) || 0), 0));
  return `
    <div class="grade">
      ${kpiCard('Valor em estoque', brl(total), '#A374FF', `${mats.length} materiais cadastrados`)}
      ${kpiCard('Entradas no mês', brl(entradasMes), '#3FD5D0', 'compras registradas')}
      ${kpiCard('Consumido no mês', brl(saidasMes), '#FF8AD0', 'baixas registradas')}
      ${kpiCard('Alertas', String(alertas.length), alertas.length ? '#F3C55A' : '#4ADE80', alertas.length ? 'materiais para repor ou acabando' : 'tudo em dia')}
    </div>
    <div class="linha">
      <div class="card" style="flex:1 1 320px"><h2>Produtos acabando</h2>${alertas.length ? alertas.slice(0, 8).map(([m, [t, c]]) => `<div class="row" style="display:flex;justify-content:space-between;gap:10px;padding:8px 4px;border-radius:10px"><span><b>${esc(m.nome)}</b><br><small style="color:var(--texto3)">${esc(m.quantidade ?? 0)} ${esc(m.unidade)}${m.minimo != null ? ` · mínimo ${esc(m.minimo)}` : ''}</small></span>${chip(t, c)}</div>`).join('') : '<p class="vazio">Nenhum material acabando.</p>'}</div>
      <div class="card" style="flex:1 1 320px"><h2>Valor por categoria</h2>${barrasH(porCat, brl)}</div>
      <div class="card" style="flex:1 1 360px"><h2>Entradas × consumo (R$)</h2>${barras(meses.map(rotuloMes), [{ nome: 'Entradas', cor: 'linear-gradient(180deg,#3FD5D0,#5B9BFF)', valores: serie('entrada') }, { nome: 'Consumo', cor: 'linear-gradient(180deg,#FF8AD0,#A374FF)', valores: serie('saida') }], (v) => 'R$ ' + Math.round(v))}</div>
    </div>
    <div class="card"><h2>Últimas entradas e saídas</h2>${movsCache.length ? `<div class="tabela-caixa"><table><thead><tr><th>Data</th><th>Material</th><th>Movimento</th><th>Quantidade</th><th>Valor</th><th>Motivo</th></tr></thead><tbody>${movsCache.slice(0, 12).map((x) => `<tr><td>${dataBR(dataDe(x))}</td><td><b>${esc(x.nome)}</b></td><td>${x.tipo === 'entrada' ? chip('Entrada', COR.turq) : chip('Saída', COR.rosa)}</td><td>${x.tipo === 'entrada' ? '+' : '−'}${esc(x.quantidade)} ${esc(x.unidade)}</td><td>${brl(x.valor)}</td><td><small>${esc(x.motivo || '')}${x.pedido ? ' · ' + esc(x.pedido) : ''}</small></td></tr>`).join('')}</tbody></table></div>` : '<p class="vazio">Use os botões <b>+</b> (entrada) e <b>−</b> (baixa) de cada material. O histórico aparece aqui.</p>'}</div>`;
}

function janelaMovimento(m, tipo) {
  const entrada = tipo === 'entrada';
  const lancaFin = entrada && podeEditar('financeiro');
  const pedidosAbertos = (cache.pedidos || []).filter((p) => !['Entregue', 'Cancelado'].includes(p.etapa)).map((p) => `${p.cliente} — ${p.tipo}`);
  janela(`${entrada ? 'Entrada' : 'Baixa'}: ${m.nome}`, `
    <p class="larga" style="margin:0;color:var(--texto2)">Em estoque agora: <b>${esc(m.quantidade ?? 0)} ${esc(m.unidade)}</b>${m.custoUnit ? ` · custo ${brl(m.custoUnit)}/${esc(m.unidade)}` : ''}</p>
    <label>Quantidade (${esc(m.unidade)})<input name="quantidade" type="number" step="0.01" min="0.01" required></label>
    <label>Data<input name="data" type="date" value="${hoje()}" required></label>
    ${entrada ? `<label>Custo por ${esc(m.unidade)} (R$)<input name="custoUnit" type="number" step="0.01" min="0" value="${esc(m.custoUnit ?? '')}"></label>
      <label>Fornecedor<input name="fornecedor" value="${esc(m.fornecedor || '')}"></label>
      ${lancaFin ? '<label class="check larga"><input type="checkbox" name="lancar" checked>Lançar a compra como despesa no Financeiro (pago)</label>' : ''}`
    : `<label>Motivo<select name="motivo"><option>Usado em pedido</option><option>Amostra / teste</option><option>Perda / estragou</option><option>Uso interno</option><option>Outro</option></select></label>
      <label>Pedido (opcional)<input name="pedido" list="lista-pedidos" autocomplete="off"><datalist id="lista-pedidos">${pedidosAbertos.map((p) => `<option value="${esc(p)}">`).join('')}</datalist></label>`}`,
  async (form) => {
    const q = Number(form.elements.quantidade.value);
    const atual = Number(m.quantidade) || 0;
    if (!entrada && q > atual) throw new Error(`A baixa (${q}) é maior que o estoque (${atual} ${m.unidade}). Registre uma entrada antes.`);
    const custo = entrada && form.elements.custoUnit.value !== '' ? Number(form.elements.custoUnit.value) : (Number(m.custoUnit) || 0);
    const data = form.elements.data.value;
    const lote = writeBatch(db);
    const upd = { quantidade: increment(entrada ? q : -q), atualizadoEm: serverTimestamp(), atualizadoPor: eu.uid };
    if (entrada && form.elements.custoUnit.value !== '') upd.custoUnit = custo;
    if (entrada && form.elements.fornecedor.value.trim()) upd.fornecedor = form.elements.fornecedor.value.trim();
    lote.update(doc(db, 'materiais', m.id), upd);
    lote.set(doc(collection(db, 'movimentos')), {
      materialId: m.id, nome: m.nome, unidade: m.unidade, categoria: m.categoria || '', tipo, quantidade: q, custoUnit: custo, valor: +(q * custo).toFixed(2), data,
      motivo: entrada ? 'Compra / reposição' : form.elements.motivo.value, pedido: entrada ? '' : form.elements.pedido.value.trim(),
      fornecedor: entrada ? form.elements.fornecedor.value.trim() : '', criadoEm: serverTimestamp(), por: eu.uid, porNome: eu.nome || eu.email
    });
    if (lancaFin && form.elements.lancar.checked && q * custo > 0) {
      lote.set(doc(collection(db, 'lancamentos')), {
        tipo: 'Despesa', categoria: 'Material', descricao: `Compra: ${m.nome} (${q} ${m.unidade})`, valor: +(q * custo).toFixed(2), vencimento: data, pago: true,
        criadoEm: serverTimestamp(), atualizadoPor: eu.uid
      });
    }
    await lote.commit();
    aviso(entrada ? 'Entrada registrada.' : 'Baixa registrada.'); abrir('estoque');
  }, { textoSalvar: entrada ? 'Registrar entrada' : 'Registrar baixa' });
}

// ───────────────────────── financeiro: resumo, gráficos, pedidos e estoque ─────────────────────────
async function topoFinanceiro(lan) {
  const [peds, mats] = await Promise.all([podeVer('pedidos') ? lista('pedidos') : [], podeVer('estoque') ? lista('materiais') : []]);
  const movs = podeVer('estoque') ? await lista('movimentos').catch(() => []) : [];
  const meses = ultimosMeses(6), mes = meses[5], ant = meses[4];
  const soma = (tipo, ym) => lan.filter((l) => l.tipo === tipo && l.pago && (l.vencimento || '').startsWith(ym)).reduce((s, l) => s + (Number(l.valor) || 0), 0);
  const rec = soma('Receita', mes), des = soma('Despesa', mes);
  const aReceber = lan.filter((l) => l.tipo === 'Receita' && !l.pago).reduce((s, l) => s + (Number(l.valor) || 0), 0)
    + peds.filter((p) => !['Entregue', 'Cancelado'].includes(p.etapa)).reduce((s, p) => s + Math.max(0, (Number(p.valor) || 0) - (Number(p.sinal) || 0)), 0);
  const estoque = mats.reduce((s, m) => s + valorItem(m), 0);
  const pedMes = (ym) => peds.filter((p) => dataDe(p).startsWith(ym)).length;
  const serieP = meses.map(pedMes);
  const cres = serieP[4] ? Math.round((serieP[5] - serieP[4]) / serieP[4] * 100) : null;
  const media3 = (serieP[3] + serieP[4] + serieP[5]) / 3;
  const consumoMes = movs.filter((x) => x.tipo === 'saida' && dataDe(x).startsWith(mes)).reduce((s, x) => s + (Number(x.valor) || 0), 0);
  const consumoPorPedido = serieP[5] ? consumoMes / serieP[5] : 0;
  const previsaoMaterial = consumoPorPedido * Math.round(media3);
  const ticket = peds.length ? peds.reduce((s, p) => s + (Number(p.valor) || 0), 0) / peds.length : 0;
  const porCat = Object.entries(lan.filter((l) => l.tipo === 'Despesa' && (l.vencimento || '').startsWith(mes))
    .reduce((a, l) => { a[l.categoria || 'Outros'] = (a[l.categoria || 'Outros'] || 0) + (Number(l.valor) || 0); return a; }, {}))
    .sort((a, b) => b[1] - a[1]).map(([c, v], i) => [c, v, CORES[i % CORES.length]]);
  return `
    <div class="grade">
      ${kpiCard('Recebido no mês', brl(rec), '#3FD5D0', `${rotuloMes(ant)}: ${brl(soma('Receita', ant))}`)}
      ${kpiCard('Gasto no mês', brl(des), '#FF8AD0', `${rotuloMes(ant)}: ${brl(soma('Despesa', ant))}`)}
      ${kpiCard('Saldo do mês', brl(rec - des), rec - des >= 0 ? '#4ADE80' : '#FF8AD0')}
      ${kpiCard('A receber', brl(aReceber), '#5B9BFF', 'lançamentos pendentes + saldo dos pedidos')}
      ${podeVer('estoque') ? kpiCard('Material em estoque', brl(estoque), '#A374FF', 'dinheiro parado em material') : ''}
      ${podeVer('pedidos') ? kpiCard('Pedidos no mês', String(serieP[5]), '#F3C55A', cres == null ? 'sem base no mês anterior' : `${cres >= 0 ? '▲' : '▼'} ${Math.abs(cres)}% vs ${rotuloMes(ant)}`) : ''}
    </div>
    <div class="linha">
      <div class="card" style="flex:2 1 460px"><h2>Receitas × despesas (6 meses)</h2>${barras(meses.map(rotuloMes), [
        { nome: 'Receitas', cor: 'linear-gradient(180deg,#3FD5D0,#5B9BFF)', valores: meses.map((m) => soma('Receita', m)) },
        { nome: 'Despesas', cor: 'linear-gradient(180deg,#FF8AD0,#F3C55A)', valores: meses.map((m) => soma('Despesa', m)) }], (v) => 'R$ ' + Math.round(v))}</div>
      <div class="card" style="flex:1 1 300px"><h2>Despesas do mês por categoria</h2>${barrasH(porCat, brl)}</div>
    </div>
    ${podeVer('pedidos') ? `<div class="linha">
      <div class="card" style="flex:2 1 460px"><h2>Pedidos novos por mês</h2>${barras(meses.map(rotuloMes), [{ nome: 'Pedidos', cor: 'linear-gradient(180deg,#A374FF,#FF8AD0)', valores: serieP }])}</div>
      <div class="card" style="flex:1 1 300px"><h2>Estimativa do próximo mês</h2>
        <p style="margin:0 0 10px;color:var(--texto2);line-height:1.6">Pela média dos últimos 3 meses:</p>
        <div class="kpi"><span>Pedidos esperados</span><b>${Math.round(media3)}</b></div>
        <div class="kpi" style="margin-top:10px"><span>Faturamento esperado</span><b>${brl(media3 * ticket)}</b></div>
        ${podeVer('estoque') ? `<div class="kpi" style="margin-top:10px"><span>Material que deve ser usado</span><b>${brl(previsaoMaterial)}</b></div>` : ''}
        <small style="color:var(--texto3)">Ticket médio ${brl(ticket)}${consumoPorPedido ? ` · material por pedido ${brl(consumoPorPedido)}` : ''}. Estimativa simples, melhora com mais meses de dados.</small>
      </div></div>` : ''}`;
}

CADASTROS.estoque.topo = topoEstoque;
CADASTROS.estoque.acoesExtra = (r) => `<button class="btn-icone mov-entrada" data-entrada="${esc(r.id)}" aria-label="Entrada de ${esc(r.nome)}" title="Entrada (compra)">${icone('M12 5v14M5 12h14')}</button><button class="btn-icone mov-saida" data-saida="${esc(r.id)}" aria-label="Baixa de ${esc(r.nome)}" title="Baixa (uso)">${icone('M5 12h14')}</button>`;
CADASTROS.estoque.aoClicar = (e, dados) => {
  const en = e.target.closest('[data-entrada]'), sa = e.target.closest('[data-saida]');
  if (en) { janelaMovimento(dados.find((r) => r.id === en.dataset.entrada), 'entrada'); return true; }
  if (sa) {
    if (podeVer('pedidos') && !cache.pedidos) lista('pedidos').catch(() => {});
    janelaMovimento(dados.find((r) => r.id === sa.dataset.saida), 'saida'); return true;
  }
  return false;
};
CADASTROS.estoque.colunas = [
  ['Material', (r) => `<b>${esc(r.nome)}</b><br><small>${esc(r.categoria || '')}</small>`],
  ['Em estoque', (r) => `<b>${esc(r.quantidade ?? 0)}</b> ${esc(r.unidade)}`],
  ['Mínimo', (r) => (r.minimo != null ? `${esc(r.minimo)} ${esc(r.unidade)}` : '—')],
  ['Custo', (r) => (r.custoUnit ? `${brl(r.custoUnit)}/${esc(r.unidade)}` : '—')],
  ['Valor', (r) => brl(valorItem(r))],
  ['Dura', (r) => { const d = diasRestantes(r, movsCache); return d == null ? '<small>sem uso registrado</small>' : `~${d} dias`; }],
  ['Situação', (r) => { const [t, c] = situacao(r, movsCache); return chip(t, c); }]
];
CADASTROS.financeiro.topo = topoFinanceiro;

// ───────────────────────── pedidos do site: sininho, som, notificação ─────────────────────────
const STATUS_LOJA = ['Novo', 'Confirmado', 'Em produção', 'Pronto', 'Enviado', 'Entregue', 'Cancelado'];
const COR_STATUS = { Novo: COR.rosa, Confirmado: COR.azul, 'Em produção': COR.violeta, Pronto: COR.turq, Enviado: COR.ouro, Entregue: COR.verde, Cancelado: '#6B6075' };
const SITE_URL = 'https://beliart.com.br';
let lojaPedidos = [], lojaPrimeira = true, lojaFiltro = 'abertos';

function tocarSino() {
  try {
    const ac = new (window.AudioContext || window.webkitAudioContext)();
    [[880, 0], [1320, 0.16], [1760, 0.32]].forEach(([f, t]) => {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = 'sine'; o.frequency.value = f; o.connect(g); g.connect(ac.destination);
      g.gain.setValueAtTime(0.0001, ac.currentTime + t); g.gain.exponentialRampToValueAtTime(0.35, ac.currentTime + t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + t + 0.5);
      o.start(ac.currentTime + t); o.stop(ac.currentTime + t + 0.55);
    });
    navigator.vibrate?.([200, 100, 200]);
  } catch { /* sem áudio */ }
}
async function notificarSistema(p) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  const n = (p.itens || []).reduce((s, i) => s + (i.qtd || 1), 0);
  const opcoes = { body: `${p.cliente?.nome || 'Cliente'} · ${n} ${n > 1 ? 'itens' : 'item'} · ${p.codigo}`, icon: '/assets/img/icon-192.png', badge: '/assets/img/icon-192.png', tag: p.codigo, renotify: true, data: { url: '/admin/#loja' }, vibrate: [200, 100, 200] };
  try { const reg = await navigator.serviceWorker?.ready; if (reg) { reg.showNotification('Novo pedido no site ✦', opcoes); return; } } catch { /* segue */ }
  try { new Notification('Novo pedido no site ✦', opcoes); } catch { /* ignora */ }
}
// Push com o app fechado: guarda o token deste aparelho; a função novoPedidoSite manda o aviso.
const VAPID = 'BDeKPgRqa-G0SPeE35R2xDOuyI8GSg50ss6Cc35FNa9HIGK3w_bGoX39Jb81tIE107G4cjYIv26TKt6dDvEfD6E';
async function registrarPush() {
  try {
    if (!podeVer('loja') || !('Notification' in window) || Notification.permission !== 'granted' || !(await isSupported())) return false;
    const reg = await navigator.serviceWorker.ready;
    const token = await getToken(getMessaging(app), { vapidKey: VAPID, serviceWorkerRegistration: reg });
    if (!token) return false;
    await setDoc(doc(db, 'tokensLoja', token), { token, uid: auth.currentUser.uid, nome: eu?.nome || '', aparelho: navigator.userAgent.slice(0, 160), atualizadoEm: serverTimestamp() }, { merge: true });
    return true;
  } catch (e) { console.warn('push', e); return false; }
}

function configurarAvisos() {
  getDoc(doc(db, 'privado', 'avisos')).then((d) => {
    const c = d.data() || {};
    const v = (k) => esc(c[k] || '');
    janela('Avisos automáticos', `<div class="campos-site">
      <p class="dica">O celular da loja recebe o sininho mesmo com o app fechado (basta tocar em "Ativar notificações" nele). Aqui você liga os avisos extras.</p>
      <h4>WhatsApp da loja (CallMeBot)</h4>
      <p class="dica">1) Salve o contato <b>+34 684 72 30 81</b> no celular da loja. 2) Mande para ele: <b>I allow callmebot to send me messages</b>. 3) Ele responde com a sua apikey. Cole abaixo.</p>
      <label><input type="checkbox" name="whatsappAtivo" ${c.whatsappAtivo ? 'checked' : ''}> Avisar no WhatsApp a cada pedido novo</label>
      <label>WhatsApp da loja (com DDI)<input name="callmebotFone" value="${v('callmebotFone') || '+5567991755005'}"></label>
      <label>Apikey do CallMeBot<input name="callmebotApikey" value="${v('callmebotApikey')}"></label>
      <h4>E-mail para o cliente</h4>
      <p class="dica">Com Gmail: servidor smtp.gmail.com, porta 465, seu e-mail e uma <b>senha de app</b> (Conta Google → Segurança → Senhas de app).</p>
      <label><input type="checkbox" name="emailAtivo" ${c.emailAtivo ? 'checked' : ''}> Enviar e-mail ao cliente no pedido e a cada mudança de status</label>
      <label>Servidor SMTP<input name="smtpHost" value="${v('smtpHost') || 'smtp.gmail.com'}"></label>
      <label>Porta<input name="smtpPorta" inputmode="numeric" value="${v('smtpPorta') || '465'}"></label>
      <label>Usuário (e-mail)<input name="smtpUsuario" type="email" value="${v('smtpUsuario')}"></label>
      <label>Senha de app<input name="smtpSenha" type="password" autocomplete="new-password" value="${v('smtpSenha')}"></label>
      <label>Remetente<input name="emailRemetente" value="${v('emailRemetente')}" placeholder="Beli Art <seuemail@gmail.com>"></label></div>`,
    async (form) => {
      const f = new FormData(form), g = (k) => String(f.get(k) || '').trim();
      await setDoc(doc(db, 'privado', 'avisos'), {
        whatsappAtivo: f.has('whatsappAtivo'), callmebotFone: g('callmebotFone').replace(/[^0-9+]/g, ''), callmebotApikey: g('callmebotApikey'),
        emailAtivo: f.has('emailAtivo'), smtpHost: g('smtpHost'), smtpPorta: Number(g('smtpPorta')) || 465, smtpUsuario: g('smtpUsuario'), smtpSenha: g('smtpSenha'), emailRemetente: g('emailRemetente'),
        atualizadoEm: serverTimestamp()
      });
      aviso('Avisos automáticos salvos.');
    });
  }).catch((e) => aviso(msgErro(e)));
}

function atualizarSino() {
  const novos = lojaPedidos.filter((p) => p.status === 'Novo' && !p.lido).length;
  const s = $('#sino'), b = $('#sino-qtd');
  if (!s) return;
  s.hidden = false; b.textContent = novos; b.hidden = !novos; s.classList.toggle('tocando', novos > 0);
  document.title = (novos ? `(${novos}) ` : '') + 'Painel Beli Art';
  if (navigator.setAppBadge) (novos ? navigator.setAppBadge(novos) : navigator.clearAppBadge()).catch(() => {});
}
function ouvirPedidosSite() {
  if (!podeVer('loja')) return;
  $('#sino').onclick = () => { location.hash = 'loja'; };
  onSnapshot(query(collection(db, 'pedidosSite'), orderBy('criadoEm', 'desc'), limit(150)), (snap) => {
    lojaPedidos = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    if (!lojaPrimeira) {
      snap.docChanges().filter((c) => c.type === 'added').forEach((c) => {
        const p = { id: c.doc.id, ...c.doc.data() };
        tocarSino(); notificarSistema(p); aviso(`Novo pedido ${p.codigo} de ${p.cliente?.nome || 'cliente'}!`);
      });
    }
    lojaPrimeira = false;
    atualizarSino();
    if (location.hash === '#loja') desenharLoja();
  }, (e) => console.warn('pedidosSite', e));
}

const msgCliente = (p) => {
  const nome = (p.cliente?.nome || '').split(' ')[0];
  const link = `${SITE_URL}/pedido/?c=${p.codigo}`;
  const t = {
    Novo: `Olá, ${nome}! Recebemos seu pedido ${p.codigo} na Beli Art ✦ Já vamos conferir e te passar valor e prazo.`,
    Confirmado: `Olá, ${nome}! Seu pedido ${p.codigo} está confirmado ✦`,
    'Em produção': `Olá, ${nome}! Sua peça do pedido ${p.codigo} entrou em produção ✦`,
    Pronto: `Olá, ${nome}! Seu pedido ${p.codigo} está pronto ✦ Vamos combinar a entrega?`,
    Enviado: `Olá, ${nome}! Seu pedido ${p.codigo} foi enviado ✦`,
    Entregue: `Olá, ${nome}! Seu pedido ${p.codigo} foi entregue. Obrigada pela confiança ✦`,
    Cancelado: `Olá, ${nome}. O pedido ${p.codigo} foi cancelado. Qualquer dúvida, estamos aqui.`
  }[p.status] || `Olá, ${nome}! Sobre o seu pedido ${p.codigo}:`;
  return `${t}\nAcompanhe aqui: ${link}`;
};

function desenharLoja() {
  const edita = podeEditar('loja');
  const filtros = { abertos: (p) => !['Entregue', 'Cancelado'].includes(p.status), novos: (p) => p.status === 'Novo', concluidos: (p) => ['Entregue', 'Cancelado'].includes(p.status), todos: () => true };
  const lista = lojaPedidos.filter(filtros[lojaFiltro]);
  const perm = 'Notification' in window ? Notification.permission : 'unsupported';
  $('#topo-acoes').innerHTML = `<div class="opcoes" role="group" aria-label="Filtro">${[['abertos', 'Em aberto'], ['novos', 'Novos'], ['concluidos', 'Concluídos'], ['todos', 'Todos']].map(([k, t]) => `<button type="button" class="opcao ${lojaFiltro === k ? 'sel' : ''}" data-filtro="${k}">${t}</button>`).join('')}</div>
    ${perm === 'default' ? '<button class="btn btn-primario" id="btn-notif">Ativar notificações</button>' : ''}
    ${eu.papel === 'dono' ? '<button class="btn btn-secundario" id="btn-avisos">Avisos automáticos</button>' : ''}`;
  $('#modulo').innerHTML = `${perm === 'denied' ? '<div class="card" style="border-color:#FBCFE8">As notificações estão bloqueadas neste aparelho. Libere nas configurações do navegador para ouvir o sininho.</div>' : ''}
    <div class="pedidos-site">${lista.length ? lista.map((p) => {
      const qtd = (p.itens || []).reduce((s, i) => s + (i.qtd || 1), 0);
      const data = p.criadoEm?.toDate ? p.criadoEm.toDate().toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : 'agora';
      const zap = String(p.cliente?.whatsapp || '').replace(/\D/g, '');
      return `<article class="card ps-card ${p.status === 'Novo' && !p.lido ? 'ps-novo' : ''}" data-id="${esc(p.id)}">
        <header class="ps-topo"><div><b class="ps-cod">${esc(p.codigo)}</b><small>${esc(data)} · ${qtd} ${qtd > 1 ? 'itens' : 'item'}</small></div>${chip(p.status, COR_STATUS[p.status])}</header>
        <div class="ps-cliente"><b>${esc(p.cliente?.nome)}</b><span>${esc(p.cliente?.whatsapp)}${p.cliente?.email ? ' · ' + esc(p.cliente.email) : ''}</span>${p.avisosWhatsapp ? '<small>✓ quer avisos pelo WhatsApp</small>' : ''}</div>
        <ul class="ps-itens">${(p.itens || []).map((i) => `<li>${i.imagem ? `<img src="${esc(urlImg(i.imagem.startsWith('data:') ? i.imagem : i.imagem.replace(/^[/]/, '')))}" alt="Prévia: ${esc(i.nome)}" data-zoom title="Ampliar">` : '<span class="ps-sem">✦</span>'}<div><b>${esc(i.qtd)}× ${esc(i.nome)}</b>${i.detalhe ? `<small>${esc(i.detalhe)}</small>` : ''}<small>${esc(i.preco || '')}</small></div></li>`).join('')}</ul>
        ${edita ? `<div class="ps-acoes">
          <label>Status<select data-status="${esc(p.id)}">${STATUS_LOJA.map((s) => `<option ${s === p.status ? 'selected' : ''}>${s}</option>`).join('')}</select></label>
          <label class="larga">Recado para o cliente (aparece no acompanhamento)<input data-recado="${esc(p.id)}" value="${esc(p.mensagemLoja || '')}" placeholder="Ex.: valor R$ 120, entrega dia 20"></label>
          <div class="ps-botoes">
            ${zap ? `<a class="btn btn-primario" target="_blank" rel="noopener" href="https://wa.me/55${zap}?text=${encodeURIComponent(msgCliente(p))}">Avisar no WhatsApp</a>` : ''}
            ${p.cliente?.email ? `<a class="btn btn-secundario" href="mailto:${esc(p.cliente.email)}?subject=${encodeURIComponent('Seu pedido ' + p.codigo + ' — Beli Art')}&body=${encodeURIComponent(msgCliente(p))}">E-mail</a>` : ''}
            ${p.pedidoId ? chip('Já está em Pedidos', COR.verde) : `<button class="btn btn-secundario" data-producao="${esc(p.id)}">Criar pedido de produção</button>`}
            ${p.status === 'Novo' && !p.lido ? `<button class="btn btn-secundario" data-lido="${esc(p.id)}">Marcar como visto</button>` : ''}
            <a class="btn btn-secundario" target="_blank" rel="noopener" href="${SITE_URL}/pedido/?c=${esc(p.codigo)}">Ver como o cliente</a>
          </div></div>` : ''}
      </article>`;
    }).join('') : '<div class="card vazio">Nenhum pedido aqui. Quando um cliente enviar pelo site, ele aparece na hora, com som e notificação.</div>'}</div>`;
}

function ampliarPrevia(z) {
  const li = z.closest('li'), nome = li?.querySelector('b')?.textContent || 'peca';
  janela('Prévia da peça', `<div class="campos-site" style="text-align:center"><img src="${esc(z.src)}" alt="" style="width:100%;max-width:520px;border-radius:16px;box-shadow:0 8px 30px rgba(0,0,0,.12)">
    <p class="dica">${esc(li?.querySelector('small')?.textContent || '')}</p></div>`,
  async () => { const a = document.createElement('a'); a.href = z.src; a.download = nome.replace(/[^\w]+/g, '-').slice(0, 40) + (z.src.startsWith('data:image/webp') ? '.webp' : '.jpg'); a.click(); },
  { textoSalvar: 'Baixar imagem' });
}

RENDER.loja = async () => {
  desenharLoja();
  $('#topo-acoes').onclick = async (e) => {
    const f = e.target.closest('[data-filtro]'); if (f) { lojaFiltro = f.dataset.filtro; desenharLoja(); }
    if (e.target.closest('#btn-avisos')) configurarAvisos();
    if (e.target.closest('#btn-notif')) {
      await Notification.requestPermission();
      if (Notification.permission === 'granted') { tocarSino(); aviso((await registrarPush()) ? 'Pronto! Este aparelho vai avisar mesmo com o app fechado.' : 'Notificações ativadas (com o app aberto).'); }
      desenharLoja();
    }
  };
  $('#modulo').onchange = async (e) => {
    const st = e.target.closest('[data-status]'), rc = e.target.closest('[data-recado]');
    try {
      if (st) {
        await updateDoc(doc(db, 'pedidosSite', st.dataset.status), { status: st.value, lido: true, atualizadoEm: serverTimestamp(), historico: arrayUnion({ status: st.value, em: new Date().toISOString() }) });
        aviso('Status atualizado. Use "Avisar no WhatsApp" para mandar a mensagem ao cliente.');
      }
      if (rc) { await updateDoc(doc(db, 'pedidosSite', rc.dataset.recado), { mensagemLoja: rc.value.trim().slice(0, 300), atualizadoEm: serverTimestamp() }); aviso('Recado salvo.'); }
    } catch (err) { aviso(msgErro(err)); }
  };
  $('#modulo').onclick = async (e) => {
    const zoom = e.target.closest('[data-zoom]'); if (zoom) { ampliarPrevia(zoom); return; }
    const lido = e.target.closest('[data-lido]'), prod = e.target.closest('[data-producao]');
    try {
      if (lido) await updateDoc(doc(db, 'pedidosSite', lido.dataset.lido), { lido: true });
      if (prod) {
        const p = lojaPedidos.find((x) => x.id === prod.dataset.producao);
        if (!podeEditar('pedidos')) { aviso('Você não tem permissão para criar pedidos.'); return; }
        const tipo = TIPOS.find((t) => (p.itens?.[0]?.nome || '').toLowerCase().includes(t.toLowerCase().split(' ')[0])) || 'Outro';
        const ref = await addDoc(collection(db, 'pedidos'), {
          cliente: p.cliente?.nome || '', whatsapp: p.cliente?.whatsapp || '', tipo, quantidade: (p.itens || []).reduce((s, i) => s + (i.qtd || 1), 0),
          etapa: 'Briefing', prazo: '', valor: null, sinal: null, paleta: '',
          obs: `Pedido do site ${p.codigo}:\n` + (p.itens || []).map((i) => `• ${i.qtd}× ${i.nome}${i.detalhe ? ' (' + i.detalhe + ')' : ''}`).join('\n'),
          origemSite: p.codigo, criadoEm: serverTimestamp(), atualizadoPor: eu.uid
        });
        await updateDoc(doc(db, 'pedidosSite', p.id), { pedidoId: ref.id, lido: true });
        aviso('Pedido de produção criado em Pedidos.');
      }
    } catch (err) { aviso(msgErro(err)); }
  };
};

// ───────────────────────── visão geral ─────────────────────────
RENDER.visao = async () => {
  const [ped, lan, mat, cli] = await Promise.all([
    podeVer('pedidos') ? lista('pedidos') : null, podeVer('financeiro') ? lista('lancamentos') : null,
    podeVer('estoque') ? lista('materiais') : null, podeVer('clientes') ? lista('clientes') : null
  ]);
  const mes = hoje().slice(0, 7);
  const kpis = [];
  if (ped) kpis.push(['Pedidos em andamento', ped.filter((p) => !['Entregue', 'Cancelado'].includes(p.etapa)).length, '#A374FF']);
  if (lan) {
    const doMes = lan.filter((l) => (l.vencimento || '').startsWith(mes) && l.pago);
    const rec = doMes.filter((l) => l.tipo === 'Receita').reduce((s, l) => s + (l.valor || 0), 0);
    const des = doMes.filter((l) => l.tipo === 'Despesa').reduce((s, l) => s + (l.valor || 0), 0);
    kpis.push(['Recebido no mês', brl(rec), '#3FD5D0'], ['Gasto no mês', brl(des), '#FF8AD0'], ['Saldo do mês', brl(rec - des), '#F3C55A']);
  }
  if (cli) kpis.push(['Clientes cadastrados', cli.length, '#5B9BFF']);
  const baixos = (mat || []).filter((m) => Number(m.quantidade) < Number(m.minimo));
  const proximos = (ped || []).filter((p) => p.prazo && !['Entregue', 'Cancelado'].includes(p.etapa)).sort((a, b) => a.prazo.localeCompare(b.prazo)).slice(0, 6);
  $('#modulo').innerHTML = `
    <div class="grade">${kpis.map(([t, v, c]) => `<div class="card kpi" style="background:linear-gradient(160deg,${c}24,#fff 60%)"><span><i style="background:${c};box-shadow:0 0 10px ${c}"></i>${t}</span><b>${esc(v)}</b></div>`).join('') || '<div class="card vazio">Sem módulos liberados para resumo.</div>'}</div>
    <div class="linha">
      ${ped ? `<div class="card" style="flex:2 1 420px"><h2>Próximas entregas</h2>${proximos.length ? `<div class="tabela-caixa"><table><tbody>${proximos.map((p) => `<tr><td><b>${dataBR(p.prazo)}</b></td><td>${esc(p.cliente)}<br><small>${esc(p.tipo)}</small></td><td>${chip(p.etapa, COR_ETAPA[p.etapa])}</td></tr>`).join('')}</tbody></table></div>` : '<p class="vazio">Nenhum pedido com prazo.</p>'}</div>` : ''}
      ${mat ? `<div class="card" style="flex:1 1 280px"><h2>Estoque para repor</h2>${baixos.length ? baixos.map((m) => `<p>${chip('Repor', COR.rosa)} <b>${esc(m.nome)}</b> — ${esc(m.quantidade ?? 0)} de ${esc(m.minimo)} ${esc(m.unidade)}</p>`).join('') : '<p class="vazio">Tudo acima do mínimo.</p>'}</div>` : ''}
    </div>`;
};

// ───────────────────────── editor do site ─────────────────────────
// Cada aba corresponde a uma seção do site. As chaves batem com data-c / data-img do index.html.
const ABAS_SITE = [
  { id: 'capa', nome: 'Capa', campos: [
    { k: 'heroEtiqueta', rotulo: 'Linha acima do título' }, { k: 'heroTitulo', rotulo: 'Título (parte 1)' },
    { k: 'heroDestaque', rotulo: 'Título (parte colorida)' }, { k: 'heroTexto', rotulo: 'Texto de apoio', tipo: 'textarea' },
    { k: 'heroBotao1', rotulo: 'Botão 1 (galeria)' }, { k: 'heroBotao2', rotulo: 'Botão 2 (peça personalizada)' },
    { k: 'heroSelo1', rotulo: 'Selo 1' }, { k: 'heroSelo2', rotulo: 'Selo 2' }, { k: 'heroSelo3', rotulo: 'Selo 3', larga: true },
    { k: 'heroLegendaRotulo', rotulo: 'Rótulo da legenda', larga: true },
    { k: 'heroFoto', rotulo: 'Slide 1: foto', tipo: 'imagem' }, { k: 'heroLegenda', rotulo: 'Slide 1: nome da peça', larga: true },
    { k: 'heroFoto2', rotulo: 'Slide 2: foto', tipo: 'imagem' }, { k: 'heroLegenda2', rotulo: 'Slide 2: nome da peça', larga: true },
    { k: 'heroFoto3', rotulo: 'Slide 3: foto', tipo: 'imagem' }, { k: 'heroLegenda3', rotulo: 'Slide 3: nome da peça', larga: true }
  ] },
  { id: 'menu', nome: 'Menu e faixa', campos: [
    { k: 'menuGaleria', rotulo: 'Menu: Galeria' }, { k: 'menuSobre', rotulo: 'Menu: Sobre' },
    { k: 'menuProcesso', rotulo: 'Menu: Como encomendar' }, { k: 'menuEncomenda', rotulo: 'Menu: Peça personalizada' },
    { k: 'botaoTopo', rotulo: 'Botão do topo', larga: true },
    { k: 'mostrarFaixa', rotulo: 'Mostrar faixa colorida de categorias', tipo: 'checkbox', larga: true },
    { k: 'faixa', rotulo: 'Texto da faixa (separe com ✦)', tipo: 'textarea' }
  ] },
  { id: 'galeria', nome: 'Galeria', campos: [
    { k: 'mostrarGaleria', rotulo: 'Mostrar galeria', tipo: 'checkbox', larga: true },
    { k: 'galeriaRotulo', rotulo: 'Linha acima do título' }, { k: 'galeriaTitulo', rotulo: 'Título' }
  ], nota: 'As fotos, nomes e preços das peças ficam em <a href="#pecas">Galeria do site</a>.' },
  { id: 'sobre', nome: 'Sobre o ateliê', campos: [
    { k: 'mostrarSobre', rotulo: 'Mostrar "Sobre o ateliê"', tipo: 'checkbox', larga: true },
    { k: 'sobreRotulo', rotulo: 'Linha acima do título' }, { k: 'sobreTitulo1', rotulo: 'Título (começo)' },
    { k: 'sobreDestaque', rotulo: 'Título (palavra em dourado)' }, { k: 'sobreTitulo2', rotulo: 'Título (final)' },
    { k: 'sobreTexto', rotulo: 'Texto da artista', tipo: 'textarea' }, { k: 'sobreFoto', rotulo: 'Foto', tipo: 'imagem' },
    { k: 'num1Valor', rotulo: 'Número 1' }, { k: 'num1Rotulo', rotulo: 'Legenda do número 1' },
    { k: 'num2Valor', rotulo: 'Número 2' }, { k: 'num2Rotulo', rotulo: 'Legenda do número 2' },
    { k: 'num3Valor', rotulo: 'Número 3' }, { k: 'num3Rotulo', rotulo: 'Legenda do número 3' }
  ] },
  { id: 'processo', nome: 'Como encomendar', campos: [
    { k: 'mostrarProcesso', rotulo: 'Mostrar "Como encomendar"', tipo: 'checkbox', larga: true },
    { k: 'processoRotulo', rotulo: 'Linha acima do título' }, { k: 'processoTitulo', rotulo: 'Título' },
    ...[1, 2, 3, 4].flatMap((n) => [{ k: `passo${n}Titulo`, rotulo: `Passo ${n}: título` }, { k: `passo${n}Texto`, rotulo: `Passo ${n}: texto` }])
  ] },
  { id: 'encomenda', nome: 'Peça personalizada', campos: [
    { k: 'mostrarEncomenda', rotulo: 'Mostrar formulário de peça personalizada', tipo: 'checkbox', larga: true },
    { k: 'encomendaRotulo', rotulo: 'Linha acima do título' }, { k: 'encomendaTitulo', rotulo: 'Título' },
    { k: 'encomendaTexto', rotulo: 'Texto', tipo: 'textarea' },
    { k: 'tiposPeca', rotulo: 'Tipos de peça no formulário (um por linha)', tipo: 'textarea' }
  ] },
  { id: 'depoimentos', nome: 'Depoimentos', campos: [
    { k: 'mostrarDepoimentos', rotulo: 'Mostrar depoimentos', tipo: 'checkbox', larga: true },
    ...[1, 2, 3].flatMap((n) => [{ k: `dep${n}Texto`, rotulo: `Depoimento ${n}`, tipo: 'textarea' }, { k: `dep${n}Nome`, rotulo: `Nome e cidade ${n}`, larga: true }])
  ], nota: 'Use só depoimentos reais, com autorização do cliente.' },
  { id: 'contato', nome: 'Contato e rodapé', campos: [
    { k: 'whatsapp', rotulo: 'WhatsApp (só números, com DDD)' }, { k: 'instagram', rotulo: 'Instagram (sem @)' },
    { k: 'whatsappMsg', rotulo: 'Mensagem automática do WhatsApp', larga: true },
    { k: 'rodapeCidade', rotulo: 'Cidade · UF (rodapé)' }, { k: 'rodapeCopy', rotulo: 'Texto de direitos (rodapé)' }
  ] },
  { id: 'seo', nome: 'Google (SEO)', campos: [
    { k: 'seoTitulo', rotulo: 'Título da página no Google', larga: true },
    { k: 'seoDescricao', rotulo: 'Descrição no Google (até 160 caracteres)', tipo: 'textarea' }
  ] }
];
const CAMPOS_SITE = ABAS_SITE.flatMap((a) => a.campos);
const SITE_PADRAO = {
  heroEtiqueta: 'Arte em resina · peças únicas', heroTitulo: 'Cor que flui,', heroDestaque: 'brilho que fica.',
  heroTexto: 'Marcadores de página, kits presente, chaveiros, lembrancinhas e porta-objetos feitos à mão em resina, com flores, folha de ouro e o seu nome dentro de cada peça.',
  heroBotao1: 'Ver a galeria', heroBotao2: 'Criar a minha peça', heroSelo1: '✦ Feito à mão', heroSelo2: '✦ Entrega para todo o Brasil',
  heroSelo3: '✦ Personalização com iniciais, flores e fotos', heroFoto: '', heroLegendaRotulo: 'Peça em destaque', heroLegenda: 'Marcadores com flores e terço', heroFoto2: '', heroLegenda2: 'Kit marcador, caneta e chaveiro', heroFoto3: '', heroLegenda3: 'Lembrancinhas de chá de bebê',
  menuGaleria: 'Galeria', menuSobre: 'Sobre', menuProcesso: 'Como encomendar', menuEncomenda: 'Peça personalizada', botaoTopo: 'Fazer orçamento',
  mostrarFaixa: true, faixa: 'Marcadores de página ✦ Kits presente ✦ Chaveiros ✦ Lembrancinhas de festa ✦ Porta-objetos ✦ Personalizados com nome ✦ Flores secas',
  mostrarGaleria: true, galeriaRotulo: 'Portfólio', galeriaTitulo: 'Galeria de peças',
  mostrarSobre: true, sobreRotulo: 'Sobre o ateliê', sobreTitulo1: 'Cada peça nasce de um ', sobreDestaque: 'derramamento', sobreTitulo2: ' que nunca se repete.',
  sobreTexto: '', sobreFoto: '', num1Valor: '', num1Rotulo: 'peças entregues', num2Valor: '', num2Rotulo: 'anos de ateliê', num3Valor: '', num3Rotulo: 'cidades atendidas',
  mostrarProcesso: true, processoRotulo: 'Como encomendar', processoTitulo: 'Da ideia ao brilho em 4 passos',
  passo1Titulo: 'Conte a sua ideia', passo1Texto: 'Peça, tamanho, cores e o que vai dentro: flores, iniciais, fotos.',
  passo2Titulo: 'Receba o orçamento', passo2Texto: 'Valor, prazo e uma prévia da paleta pelo WhatsApp.',
  passo3Titulo: 'Acompanhe a produção', passo3Texto: 'Fotos e vídeos do derramamento e da cura da resina.',
  passo4Titulo: 'Receba em casa', passo4Texto: 'Embalagem de presente e cartão de cuidados com a peça.',
  mostrarEncomenda: true, encomendaRotulo: 'Peça personalizada', encomendaTitulo: 'Monte a sua e receba o orçamento no WhatsApp',
  encomendaTexto: 'O formulário abre uma conversa já preenchida. Nada é cobrado antes da sua aprovação.',
  tiposPeca: 'Marcador de página\nKit presente\nChaveiro\nLembrancinhas de festa\nPorta-objetos',
  mostrarDepoimentos: false, dep1Texto: '', dep1Nome: '', dep2Texto: '', dep2Nome: '', dep3Texto: '', dep3Nome: '',
  whatsapp: '67991755005', instagram: 'beliart.oficial', whatsappMsg: 'Olá! Vim pelo site da Beli Art e quero um orçamento ✦',
  rodapeCidade: '', rodapeCopy: '© 2026 Beli Art · Arte em resina',
  seoTitulo: 'Beli Art — Arte em resina feita à mão',
  seoDescricao: 'Marcadores de página, kits presente, chaveiros, lembrancinhas e porta-objetos em resina, feitos à mão e personalizados. Encomende pelo WhatsApp.'
};

function ligarImagens(raiz, erroEl) {
  raiz.querySelectorAll('[data-imagem]').forEach((inp) => inp.addEventListener('change', async () => {
    const f = inp.files[0]; if (!f) return;
    const url = await comprimir(f, 1000, 0.78);
    if (url.length > 220000) { erroEl.textContent = 'Foto grande demais mesmo comprimida. Tente outra.'; return; }
    inp.nextElementSibling.value = url;
    const prev = inp.nextElementSibling.nextElementSibling; prev.src = url; prev.hidden = false;
  }));
}

let abaSite = 'capa';
RENDER.editor = async () => {
  const s = await getDoc(doc(db, 'site', 'conteudo'));
  const atual = { ...SITE_PADRAO, ...(s.exists() ? s.data() : {}) };
  const edita = podeEditar('editor');
  $('#topo-acoes').innerHTML = `<a class="btn btn-secundario" href="../" target="_blank" rel="noopener">Abrir site</a>${edita ? '<button class="btn btn-primario" id="btn-publicar">Publicar alterações</button>' : ''}`;
  $('#modulo').innerHTML = `
    <nav class="abas" role="tablist" aria-label="Seções do site">${ABAS_SITE.map((a) => `<button type="button" role="tab" data-aba="${a.id}">${a.nome}</button>`).join('')}</nav>
    <div class="linha">
      <form class="card" id="form-site" style="flex:1 1 460px">
        ${ABAS_SITE.map((a) => `<section data-painel="${a.id}" class="campos-site" style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px">
          ${a.campos.map((c) => campoHTML(c, atual[c.k])).join('')}${a.nota ? `<p class="larga" style="margin:0;color:var(--texto3);font-size:13px">${a.nota}</p>` : ''}</section>`).join('')}
        <p class="erro"></p>
        <small style="color:var(--texto3)" id="site-status">${s.exists() ? 'Publicado. Campos vazios usam o texto padrão do site.' : 'Ainda não publicado: o site está usando os textos padrão.'}</small>
      </form>
      <div class="card previa" style="flex:1 1 420px">
        <h2>Prévia do site</h2>
        <iframe id="previa" src="../" title="Prévia do site Beli Art" loading="lazy"></iframe>
      </div>
    </div>`;
  const form = $('#form-site');
  const mostrarAba = (id) => {
    abaSite = id;
    document.querySelectorAll('[data-aba]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.aba === id)));
    document.querySelectorAll('[data-painel]').forEach((p) => { p.hidden = p.dataset.painel !== id; });
  };
  $('.abas').onclick = (e) => { const b = e.target.closest('[data-aba]'); if (b) mostrarAba(b.dataset.aba); };
  mostrarAba(abaSite);
  ligarImagens(form, $('.erro', form));
  if (!edita) form.querySelectorAll('input,textarea,select').forEach((e) => { e.disabled = true; });
  $('#btn-publicar')?.addEventListener('click', async (ev) => {
    ev.target.disabled = true; $('.erro', form).textContent = '';
    try {
      const d = lerCampos(form, CAMPOS_SITE);
      d.whatsapp = d.whatsapp.replace(/\D/g, ''); d.instagram = d.instagram.replace(/^@/, '');
      if (d.whatsapp.length < 10) throw new Error('WhatsApp precisa ter DDD + número.');
      await setDoc(doc(db, 'site', 'conteudo'), { ...d, atualizadoEm: serverTimestamp(), atualizadoPor: eu.uid });
      $('#site-status').textContent = 'Publicado agora. Campos vazios usam o texto padrão do site.';
      $('#previa').src = '../?v=' + Date.now();
      aviso('Site atualizado.');
    } catch (e) { $('.erro', form).textContent = msgErro(e); }
    finally { ev.target.disabled = false; }
  });
};

// ───────────────────────── estúdio de fotos ─────────────────────────
const FOTOS_LOCAIS = ['p02', 'p05', 'p01', 'p08', 'p03', 'p07', 'p11', 'p16', 'p00', 'p18', 'p04', 'p13'].map((n) => `../assets/img/pecas/${n}.webp`);
const MOLDURAS = ['Resina', 'Dourada', 'Onda', 'Polaroid'];
const FORMATOS = [['Feed 1:1', 1080, 1080], ['Feed 4:5', 1080, 1350], ['Stories 9:16', 1080, 1920]];
const carregarImg = (src) => new Promise((ok, falha) => { const i = new Image(); i.onload = () => ok(i); i.onerror = falha; i.src = src; });
const logoImg = carregarImg('../assets/img/logo.webp');

function rRect(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
function capa(c, img, x, y, w, h) {
  const r = Math.max(w / img.width, h / img.height), iw = img.width * r, ih = img.height * r;
  c.drawImage(img, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih);
}
function gradResina(c, w, h) {
  const g = c.createLinearGradient(0, 0, w, h);
  [['#E0B44C', 0], ['#3CC6C4', .3], ['#4D8DF0', .55], ['#9B5CF0', .8], ['#F08BCB', 1]].forEach(([cor, p]) => g.addColorStop(p, cor));
  return g;
}
function estrela(c, x, y, s, cor) {
  c.save(); c.fillStyle = cor; c.shadowColor = 'rgba(255,255,255,.9)'; c.shadowBlur = s / 2; c.beginPath();
  c.moveTo(x, y - s); c.quadraticCurveTo(x, y, x + s, y); c.quadraticCurveTo(x, y, x, y + s); c.quadraticCurveTo(x, y, x - s, y); c.quadraticCurveTo(x, y, x, y - s);
  c.fill(); c.restore();
}
async function desenharMoldura(cv, foto, moldura, [, W, H]) {
  cv.width = W; cv.height = H;
  const c = cv.getContext('2d'), logo = await logoImg;
  c.clearRect(0, 0, W, H);
  let fx = 0, fy = 0, fw = W, fh = H, raio = 0;
  if (moldura === 'Resina') { c.fillStyle = gradResina(c, W, H); c.fillRect(0, 0, W, H); fx = fy = 36; fw = W - 72; fh = H - 72; raio = 60; }
  if (moldura === 'Dourada') {
    const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#F3D58A'); g.addColorStop(.45, '#C9962E'); g.addColorStop(.7, '#F7E3A8'); g.addColorStop(1, '#B07D12');
    c.fillStyle = g; c.fillRect(0, 0, W, H); c.fillStyle = '#FBF6F1'; c.fillRect(28, 28, W - 56, H - 56); fx = fy = 44; fw = W - 88; fh = H - 88; raio = 6;
  }
  if (moldura === 'Polaroid') { c.fillStyle = '#FBF6F1'; c.fillRect(0, 0, W, H); fx = fy = 50; fw = W - 100; fh = H - 260; raio = 8; }
  c.save(); rRect(c, fx, fy, fw, fh, raio); c.clip(); capa(c, foto, fx, fy, fw, fh);
  if (moldura === 'Onda') {
    const base = H - 150;
    c.fillStyle = gradResina(c, W, 0); c.globalAlpha = .9; c.beginPath(); c.moveTo(0, base);
    for (let x = 0; x <= W; x += 10) c.lineTo(x, base + Math.sin(x / W * Math.PI * 4) * 26);
    c.lineTo(W, H); c.lineTo(0, H); c.fill(); c.globalAlpha = 1;
    c.fillStyle = '#FBF6F1'; c.beginPath(); c.moveTo(0, base + 50);
    for (let x = 0; x <= W; x += 10) c.lineTo(x, base + 50 + Math.sin(x / W * Math.PI * 4 + 1) * 22);
    c.lineTo(W, H); c.lineTo(0, H); c.fill();
  }
  c.restore();
  // logo
  const lw = W * .42, lh = lw * logo.height / logo.width;
  if (moldura === 'Polaroid') c.drawImage(logo, (W - lw) / 2, H - 205 + (180 - lh) / 2, lw, lh);
  else if (moldura === 'Onda') c.drawImage(logo, (W - lw) / 2, H - lh - 18, lw, lh);
  else {
    const pw = lw + 70, ph = lh + 34, px = (W - pw) / 2, py = fy + fh - ph - 34;
    c.save(); c.shadowColor = 'rgba(42,34,51,.25)'; c.shadowBlur = 30; rRect(c, px, py, pw, ph, ph / 2); c.fillStyle = 'rgba(251,246,241,.95)'; c.fill(); c.restore();
    c.lineWidth = 3; c.strokeStyle = '#E0B44C'; rRect(c, px, py, pw, ph, ph / 2); c.stroke();
    c.drawImage(logo, px + 35, py + 17, lw, lh);
  }
  estrela(c, fx + fw - 70, fy + 80, 34, '#F3D58A'); estrela(c, fx + fw - 130, fy + 130, 16, '#F3D58A');
}

RENDER.estudio = async () => {
  const pecas = podeVer('pecas') ? (await lista('pecas')).filter((p) => p.imagem).map((p) => urlImg(p.imagem)) : [];
  const fotos = [...pecas, ...FOTOS_LOCAIS];
  const st = { foto: fotos[0], moldura: 'Resina', formato: 1 };
  $('#modulo').innerHTML = `<div class="estudio">
    <div class="card" style="flex:1 1 260px;max-width:330px;display:flex;flex-direction:column;gap:12px">
      <h2>Foto</h2>
      <label class="btn btn-secundario" style="text-align:center">Enviar foto do aparelho<input type="file" accept="image/*" id="est-arquivo" hidden></label>
      <div class="miniaturas" id="est-miniaturas">${fotos.map((f, i) => `<button type="button" data-i="${i}" aria-label="Usar foto ${i + 1}"><img src="${esc(f)}" alt=""></button>`).join('')}</div>
    </div>
    <div class="card" style="flex:3 1 420px;display:flex;flex-direction:column;gap:14px">
      <div class="fundo-xadrez"><canvas id="est-canvas" aria-label="Foto com moldura Beli Art"></canvas></div>
      <div class="opcoes"><button class="btn btn-primario" id="est-baixar">Baixar foto</button><button class="btn btn-secundario" id="est-compartilhar">Postar no Instagram / Facebook</button></div>
      <small style="color:var(--texto3)">No celular, "Postar" abre o compartilhamento do aparelho: escolha Instagram ou Facebook. No computador, baixe a foto e envie pelo Instagram ou Meta Business Suite.</small>
    </div>
    <div class="card" style="flex:1 1 240px;max-width:300px;display:flex;flex-direction:column;gap:12px">
      <h2>Moldura</h2><div class="opcoes" id="est-molduras">${MOLDURAS.map((m) => `<button type="button" class="opcao" data-m="${m}">${m}</button>`).join('')}</div>
      <h2>Formato</h2><div class="opcoes" id="est-formatos">${FORMATOS.map((f, i) => `<button type="button" class="opcao" data-f="${i}">${f[0]}</button>`).join('')}</div>
    </div></div>`;
  const cv = $('#est-canvas');
  const redesenhar = async () => {
    document.querySelectorAll('#est-molduras .opcao').forEach((b) => b.classList.toggle('sel', b.dataset.m === st.moldura));
    document.querySelectorAll('#est-formatos .opcao').forEach((b) => b.classList.toggle('sel', +b.dataset.f === st.formato));
    document.querySelectorAll('#est-miniaturas button').forEach((b) => b.classList.toggle('sel', fotos[b.dataset.i] === st.foto));
    await desenharMoldura(cv, await carregarImg(st.foto), st.moldura, FORMATOS[st.formato]);
  };
  $('#est-miniaturas').onclick = (e) => { const b = e.target.closest('button'); if (b) { st.foto = fotos[b.dataset.i]; redesenhar(); } };
  $('#est-molduras').onclick = (e) => { const b = e.target.closest('button'); if (b) { st.moldura = b.dataset.m; redesenhar(); } };
  $('#est-formatos').onclick = (e) => { const b = e.target.closest('button'); if (b) { st.formato = +b.dataset.f; redesenhar(); } };
  $('#est-arquivo').onchange = (e) => { const f = e.target.files[0]; if (f) { st.foto = URL.createObjectURL(f); redesenhar(); } };
  const arquivo = () => new Promise((ok) => cv.toBlob((b) => ok(new File([b], `beliart-${Date.now()}.png`, { type: 'image/png' })), 'image/png'));
  $('#est-baixar').onclick = async () => { const f = await arquivo(); const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); };
  $('#est-compartilhar').onclick = async () => {
    const f = await arquivo();
    if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f], title: 'Beli Art' }); } catch { /* cancelado */ } }
    else { $('#est-baixar').click(); aviso('Foto baixada. Abra o Instagram ou o Facebook para postar.'); }
  };
  redesenhar();
};

// ───────────────────────── redes sociais ─────────────────────────
RENDER.redes = async () => {
  const s = await getDoc(doc(db, 'site', 'conteudo'));
  const d = { ...SITE_PADRAO, ...(s.exists() ? s.data() : {}) };
  const links = [
    ['Instagram', `@${d.instagram}`, `https://www.instagram.com/${encodeURIComponent(d.instagram)}/`, 'linear-gradient(135deg,#F3C55A,#FF8AD0,#A374FF)'],
    ['Facebook', 'Página da Beli Art', 'https://www.facebook.com/', '#2F6FDB'],
    ['WhatsApp', `(${d.whatsapp.slice(0, 2)}) ${d.whatsapp.slice(2, 7)}-${d.whatsapp.slice(7)}`, `https://wa.me/55${d.whatsapp}`, '#25D366'],
    ['Meta Business Suite', 'Agendar e ver métricas', 'https://business.facebook.com/', '#1B1530']
  ];
  $('#modulo').innerHTML = `<div class="grade">${links.map(([t, s2, u, bg]) => `<a class="card" href="${esc(u)}" target="_blank" rel="noopener" style="text-decoration:none;color:inherit;display:flex;gap:14px;align-items:center">
    <span style="width:48px;height:48px;border-radius:14px;background:${bg};flex:none"></span><div><b>${esc(t)}</b><br><small style="color:var(--texto3)">${esc(s2)}</small></div></a>`).join('')}</div>
    <div class="card"><h2>Métricas automáticas</h2><p style="color:var(--texto2);line-height:1.6;margin:0">Para mostrar seguidores, alcance e melhores posts aqui, o próximo passo é ligar a API oficial da Meta (Instagram Graph API) ou o Metricool. Isso exige uma conta profissional do Instagram ligada à página do Facebook.</p></div>`;
};

// ───────────────────────── usuários e permissões ─────────────────────────
function matrizHTML(perm = {}) {
  return `<div class="larga"><div class="matriz"><span class="cab" style="text-align:left">Módulo</span><span class="cab">Nenhum</span><span class="cab">Ver</span><span class="cab">Editar</span>
    ${SEM_USUARIOS.map((m) => `<span>${m.nome}</span>${['', 'ver', 'editar'].map((n) => `<input type="radio" name="p_${m.id}" value="${n}" aria-label="${m.nome}: ${n || 'nenhum'}" ${(perm[m.id] || '') === n ? 'checked' : ''}>`).join('')}`).join('')}
  </div></div>`;
}
const lerMatriz = (form) => Object.fromEntries(SEM_USUARIOS.map((m) => [m.id, form.elements['p_' + m.id].value]).filter(([, v]) => v));

function ligarPerfil(form) {
  form.elements.papel.onchange = () => {
    const p = PERFIS[form.elements.papel.value]; if (!p || form.elements.papel.value === 'personalizado') return;
    SEM_USUARIOS.forEach((m) => { form.querySelector(`[name=p_${m.id}][value="${p.permissoes[m.id] || ''}"]`).checked = true; });
  };
  form.addEventListener('change', (e) => { if (e.target.name?.startsWith('p_')) form.elements.papel.value = 'personalizado'; });
}

RENDER.usuarios = async () => {
  if (eu.papel !== 'dono') return;
  $('#topo-acoes').innerHTML = '<button class="btn btn-primario" id="btn-novo-usuario">+ Adicionar usuário</button>';
  const setup = (await getDoc(doc(db, 'config', 'setup'))).data();
  const us = await lista('usuarios');
  $('#modulo').innerHTML = `<div class="card"><div class="tabela-caixa"><table>
    <thead><tr><th>Nome</th><th>Perfil</th><th>Acessos</th><th>Situação</th><th></th></tr></thead>
    <tbody>${us.map((u) => `<tr><td><b>${esc(u.nome)}</b><br><small>${esc(u.email)}</small></td>
      <td>${chip(NOME_PAPEL[u.papel] || u.papel, u.papel === 'dono' ? COR.ouro : COR.violeta)}</td>
      <td><small>${u.papel === 'dono' ? 'Tudo, inclusive usuários' : esc(Object.entries(u.permissoes || {}).map(([k, v]) => `${MODULOS.find((m) => m.id === k)?.nome || k} (${v})`).join(', ') || 'Nenhum')}</small></td>
      <td>${u.ativo ? chip('Ativo', COR.verde) : chip('Desativado', '#6B6075')}</td>
      <td>${u.id === setup.ownerUid ? '<small>Dono principal</small>' : `<div class="acoes-linha"><button class="btn-icone" data-editar="${esc(u.id)}" aria-label="Editar">${icone('M4 20h4L19 9l-4-4L4 16zM14 6l4 4')}</button></div>`}</td></tr>`).join('')}</tbody></table></div>
    <p style="color:var(--texto3);font-size:13px;margin:14px 0 0">Ao adicionar alguém, a pessoa recebe um e-mail para criar a própria senha. Desativar bloqueia o acesso aos dados na hora.</p></div>`;
  $('#btn-novo-usuario').onclick = novoUsuario;
  $('#modulo').onclick = (e) => { const b = e.target.closest('[data-editar]'); if (b) editarUsuario(us.find((u) => u.id === b.dataset.editar)); };
};

function opcoesPerfil(sel) {
  return Object.entries(PERFIS).map(([k, v]) => `<option value="${k}" ${k === sel ? 'selected' : ''}>${v.nome}</option>`).join('')
    + `<option value="dono" ${sel === 'dono' ? 'selected' : ''}>Dono (acesso total + usuários)</option>`;
}

function novoUsuario() {
  janela('Adicionar usuário', `
    <label>Nome<input name="nome" required></label><label>E-mail<input name="email" type="email" required></label>
    <label class="larga">Perfil<select name="papel">${opcoesPerfil('producao')}</select></label>${matrizHTML(PERFIS.producao.permissoes)}`,
  async (form) => {
    const nome = form.elements.nome.value.trim(), email = form.elements.email.value.trim().toLowerCase(), papel = form.elements.papel.value;
    // Cria a conta numa instância separada do Firebase para não derrubar a sessão do dono.
    const sec = initializeApp(firebaseConfig, 'cadastro-' + Date.now());
    const secAuth = getAuth(sec);
    try {
      const senhaTemp = crypto.getRandomValues(new Uint32Array(4)).join('-') + 'Aa!';
      const cred = await createUserWithEmailAndPassword(secAuth, email, senhaTemp);
      await setDoc(doc(db, 'usuarios', cred.user.uid), {
        nome, email, papel, permissoes: papel === 'dono' ? {} : lerMatriz(form), ativo: true,
        criadoEm: serverTimestamp(), criadoPor: eu.uid
      });
      await sendPasswordResetEmail(secAuth, email);
      aviso(`${nome} adicionado. Um e-mail para criar a senha foi enviado.`);
    } finally { await signOut(secAuth).catch(() => {}); await deleteApp(sec).catch(() => {}); }
    abrir('usuarios');
  }, { textoSalvar: 'Adicionar e enviar convite' });
  ligarPerfil($('#janela-form'));
}

function editarUsuario(u) {
  janela(`Editar ${u.nome}`, `
    <label class="larga">Perfil<select name="papel">${opcoesPerfil(u.papel)}</select></label>${matrizHTML(u.permissoes)}
    <label class="check larga"><input type="checkbox" name="ativo" ${u.ativo ? 'checked' : ''}>Acesso ativo</label>
    <button type="button" class="btn btn-secundario larga" id="btn-reset">Enviar e-mail para nova senha</button>`,
  async (form) => {
    const papel = form.elements.papel.value;
    await updateDoc(doc(db, 'usuarios', u.id), { papel, permissoes: papel === 'dono' ? {} : lerMatriz(form), ativo: form.elements.ativo.checked, atualizadoEm: serverTimestamp() });
    aviso('Permissões atualizadas.'); abrir('usuarios');
  });
  const form = $('#janela-form'); ligarPerfil(form);
  $('#btn-reset').onclick = async () => { try { await sendPasswordResetEmail(auth, u.email); aviso('E-mail enviado para ' + u.email); } catch (e) { aviso(msgErro(e)); } };
}
