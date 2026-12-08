# Beli Art — site + painel

Site portfólio da **Beli Art · Arte em resina** e painel administrativo (pedidos, clientes, financeiro, estoque, galeria do site, editor do site, estúdio de fotos, redes sociais e usuários com permissões).

Sem etapa de build: HTML, CSS e JavaScript puros, com Firebase (Authentication + Firestore) pelo CDN.

## Estrutura
| Caminho | O que é |
|---|---|
| `index.html` | Site público (lê textos e galeria publicados pelo painel) |
| `admin/` | Painel administrativo |
| `assets/js/firebase-config.js` | Configuração pública do app Web do Firebase |
| `firestore.rules` | Regras de segurança (quem vê e edita cada módulo) |
| `firebase.json` | Hospedagem e regras |

## Primeiro acesso
1. Abra `/admin/`.
2. Como ainda não existe administrador, aparece **Primeiro acesso**: informe nome, e-mail e senha.
3. Essa conta vira **Dono** (acesso total) e o painel fica travado para novos "primeiros acessos".

## Usuários e permissões
Em **Usuários → Adicionar usuário**, o dono escolhe um perfil (Administrador, Financeiro, Produção, Marketing, Somente leitura) ou marca, módulo a módulo, **Nenhum / Ver / Editar**. A pessoa recebe um e-mail para criar a própria senha. Desativar bloqueia o acesso na hora. As regras do Firestore conferem a permissão em cada leitura e escrita, então esconder o menu não é a única proteção.

## Publicar
```bash
npm i -g firebase-tools
firebase login
firebase deploy --only firestore:rules,hosting
```
Também funciona no GitHub Pages (Settings → Pages → branch `main`, pasta `/`). Nesse caso publique as regras com `firebase deploy --only firestore:rules`.

## Fotos
As fotos da galeria são comprimidas no navegador (WebP, até 1200 px) e salvas no Firestore, para funcionar no plano gratuito (Spark). Com muitas peças, o ideal é migrar para o Firebase Storage (exige plano Blaze).
