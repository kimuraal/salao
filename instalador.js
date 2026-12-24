/*
 * Instalador de app (PWA) reutilizável, sem dependências.
 *
 * Como usar em outro projeto:
 * 1. Copie este arquivo para a pasta do index.html.
 * 2. Coloque no <head>, trocando os valores:
 *    <script src="instalador.js" data-nome="Meu App"
 *      data-texto="Acesse mais rápido, direto pela tela inicial do seu celular."
 *      data-destaque="#F16700" data-texto-botao="#fff"></script>
 * 3. O projeto precisa de HTTPS, manifest (com ícones de 192 e 512) e apple-touch-icon.
 *
 * Android e computador (Chrome, Edge): botão que abre a janela de instalação do navegador.
 * iPhone e iPad: explica como instalar, porque a Apple não permite instalação por botão.
 * Quem fecha o cartão só o vê de novo após 7 dias. Abrir com ?instalar ignora esse prazo.
 */
(function () {
  'use strict';
  var script = document.currentScript;
  var opcoes = script.dataset;
  var NOME = opcoes.nome || document.title;
  var TEXTO = opcoes.texto || 'Acesse mais rápido, direto pela tela inicial do seu celular.';
  var SETE_DIAS = 7 * 864e5;
  var ESPERA_IOS = 1200;
  // A pasta entra na chave porque vários apps podem dividir o mesmo domínio (ex.: github.io).
  var CHAVE = 'instalador_fechado_em:' + new URL('.', script.src).pathname;

  var convite = null; // evento do navegador que permite abrir a janela de instalação
  var cartao = null;

  function instalado() {
    return navigator.standalone === true ||
      ['standalone', 'fullscreen', 'minimal-ui'].some(function (modo) {
        return matchMedia('(display-mode: ' + modo + ')').matches;
      });
  }
  function ehIOS() {
    return /iphone|ipad|ipod/i.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  }
  function fechadoHaPouco() {
    try {
      var quando = Number(localStorage.getItem(CHAVE));
      return quando > 0 && Date.now() - quando < SETE_DIAS;
    } catch (e) { return false; }
  }

  function esconder() {
    if (cartao) cartao.remove();
    cartao = null;
  }
  function fechar() {
    try { localStorage.setItem(CHAVE, String(Date.now())); } catch (e) { /* sem armazenamento */ }
    esconder();
  }
  function instalar() {
    if (!convite) return;
    var atual = convite;
    convite = null; // o navegador só deixa usar cada convite uma vez
    atual.prompt();
    atual.userChoice.then(function (escolha) {
      if (escolha.outcome === 'accepted') esconder(); else fechar();
    });
  }

  function icone(tamanho, desenho) {
    return '<svg width="' + tamanho + '" height="' + tamanho + '" viewBox="0 0 24 24" aria-hidden="true">' + desenho + '</svg>';
  }
  var BAIXAR = '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>';
  var COMPARTILHAR = '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.59 13.51l6.83 3.98M15.41 6.51l-6.82 3.98"/>';
  var FECHAR = '<path d="M18 6 6 18M6 6l12 12"/>';

  var CSS =
    ':host{all:initial;position:fixed;z-index:2147483000;left:16px;right:16px;' +
    'bottom:calc(80px + env(safe-area-inset-bottom,0px));pointer-events:none}' +
    '*{box-sizing:border-box;margin:0}' +
    '.cartao{pointer-events:auto;position:relative;max-width:448px;margin:0 auto;padding:16px;border-radius:16px;' +
    'background:#111;border:1px solid rgba(255,255,255,.1);box-shadow:0 25px 50px -12px rgba(0,0,0,.25);' +
    'font:400 14px/20px Barlow,system-ui,-apple-system,sans-serif;color:#ccc}' +
    'svg{display:block;flex:none;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}' +
    'button{font:inherit;border:0;cursor:pointer;-webkit-tap-highlight-color:transparent}' +
    'button:focus-visible{outline:2px solid #fff;outline-offset:2px}' +
    '.fechar{position:absolute;right:12px;top:12px;width:32px;height:32px;padding:0;display:flex;align-items:center;' +
    'justify-content:center;border-radius:50%;background:none;color:#aaa;transition:.15s}' +
    '.fechar:hover{background:rgba(255,255,255,.1);color:#fff}' +
    '.fechar::after{content:"";position:absolute;inset:-6px}' +
    '.conteudo{padding-right:36px}' +
    '.titulo{display:flex;align-items:center;gap:8px;color:var(--destaque)}' +
    '.titulo strong{color:#fff;font-weight:700;text-transform:uppercase;letter-spacing:.025em}' +
    'p{margin-top:8px}' +
    '.instalar{display:block;width:100%;margin-top:12px;padding:12px 16px;border-radius:12px;background:var(--destaque);' +
    'color:var(--texto-botao);font-weight:800;text-transform:uppercase;letter-spacing:.025em;transition:.15s}' +
    '.instalar:hover{filter:brightness(1.1)}.instalar:active{transform:scale(.99)}' +
    '.passos{margin-top:12px;padding:8px 12px;border-radius:12px;background:rgba(255,255,255,.05);color:#ddd}' +
    '.passos b{font-weight:700}';

  function mostrar() {
    if (!document.body) { document.addEventListener('DOMContentLoaded', mostrar); return; }
    esconder();
    if (instalado()) return;

    cartao = document.createElement('div');
    cartao.id = 'instalador-app';
    cartao.style.setProperty('--destaque', opcoes.destaque || '#F16700');
    cartao.style.setProperty('--texto-botao', opcoes.textoBotao || '#fff');

    var raiz = cartao.attachShadow({ mode: 'open' });
    raiz.innerHTML = '<style>' + CSS + '</style><div class="cartao" role="dialog">' +
      '<button class="fechar" type="button" aria-label="Fechar">' + icone(18, FECHAR) + '</button>' +
      '<div class="conteudo"><div class="titulo">' + icone(19, convite ? BAIXAR : COMPARTILHAR) + '<strong></strong></div><p></p>' +
      (convite
        ? '<button class="instalar" type="button">Instalar app</button>'
        : '<div class="passos">No Safari, toque em <b>Compartilhar</b> e depois em <b>Adicionar à Tela de Início</b>.</div>') +
      '</div></div>';
    raiz.querySelector('.cartao').setAttribute('aria-label', 'Instalar ' + NOME);
    raiz.querySelector('strong').textContent = 'Instale o ' + NOME;
    raiz.querySelector('p').textContent = convite ? TEXTO : 'Tenha o ' + NOME + ' direto na tela inicial do seu iPhone.';
    raiz.querySelector('.fechar').onclick = fechar;
    if (convite) raiz.querySelector('.instalar').onclick = instalar;
    document.body.appendChild(cartao);
  }

  if (instalado()) return;
  var podeMostrar = new URLSearchParams(location.search).has('instalar') || !fechadoHaPouco();

  addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    convite = e;
    if (podeMostrar) { podeMostrar = false; mostrar(); }
  });
  addEventListener('appinstalled', function () {
    convite = null;
    esconder();
  });
  if (ehIOS() && podeMostrar) setTimeout(mostrar, ESPERA_IOS);
})();
