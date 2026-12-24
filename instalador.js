/*
 * Instalador de app (PWA) reutilizável, sem dependências.
 *
 * Como usar em outro projeto:
 * 1. Copie este arquivo para a pasta do index.html.
 * 2. Coloque no <head>, trocando os valores:
 *    <script src="instalador.js" data-nome="Meu App" data-icone="icons/icon-192.png"
 *      data-texto="Abra direto pela tela inicial do seu celular."
 *      data-fundo="#1d2741" data-destaque="#c9a24f" data-texto-botao="#1d2741"
 *      data-distancia="80"></script>
 * 3. O projeto precisa de HTTPS, manifest (com ícones de 192 e 512) e apple-touch-icon.
 *
 * Opcional: qualquer elemento com o atributo data-instalar-app vira um botão de instalar
 * (use com hidden: ele só aparece quando o app ainda não está instalado).
 * Abrir o endereço com ?instalar mostra o cartão mesmo para quem já o fechou.
 */
(function () {
  'use strict';
  var script = document.currentScript;
  var opcoes = script.dataset;
  var NOME = opcoes.nome || document.title;
  var TEXTO = opcoes.texto || 'Abra direto pela tela inicial do seu celular.';
  var DIAS_SEM_MOSTRAR = 7;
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
  // Navegadores embutidos (Instagram, Facebook...) não têm "Adicionar à Tela de Início".
  function navegadorEmbutido() {
    return /instagram|fban|fbav|fb_iab|line\//i.test(navigator.userAgent);
  }
  function fechadoHaPouco() {
    try {
      var quando = Number(localStorage.getItem(CHAVE));
      return quando > 0 && Date.now() - quando < DIAS_SEM_MOSTRAR * 864e5;
    } catch (e) { return false; }
  }
  function lembrarFechado() {
    try { localStorage.setItem(CHAVE, String(Date.now())); } catch (e) { /* sem armazenamento */ }
  }

  function esconder() {
    if (cartao) cartao.remove();
    cartao = null;
  }
  function fechar() {
    lembrarFechado();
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

  function passos() {
    if (navegadorEmbutido()) {
      return ehIOS()
        ? ['Abra este endereço no <b>Safari</b> para poder instalar.']
        : ['Abra este endereço no <b>Chrome</b> para poder instalar.'];
    }
    if (ehIOS()) {
      return [
        'Toque em <b>Compartilhar</b> <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3m0 0L8 7m4-4 4 4M6 11H5v10h14V11h-1"/></svg>. Se não aparecer, toque antes em <b>•••</b>.',
        'Escolha <b>Adicionar à Tela de Início</b>.',
        'Confirme em <b>Adicionar</b>.'
      ];
    }
    return [
      'Abra o <b>menu do navegador</b> (3 pontos).',
      'Toque em <b>Instalar app</b> ou <b>Adicionar à tela inicial</b>.'
    ];
  }

  var CSS =
    ':host{all:initial;position:fixed;z-index:2147483000;left:16px;right:16px;' +
    'bottom:calc(var(--distancia) + env(safe-area-inset-bottom,0px));display:flex;justify-content:center;pointer-events:none}' +
    '*{box-sizing:border-box}' +
    '.cartao{pointer-events:auto;position:relative;width:100%;max-width:420px;padding:16px;border-radius:18px;' +
    'background:var(--fundo);color:#fff;border:1px solid rgba(255,255,255,.14);box-shadow:0 12px 36px rgba(0,0,0,.32);' +
    'font:15px/1.45 system-ui,-apple-system,sans-serif;animation:entrar .28s cubic-bezier(.2,.8,.2,1)}' +
    '@keyframes entrar{from{opacity:0;transform:translateY(16px)}}' +
    '@media (prefers-reduced-motion:reduce){.cartao{animation:none}}' +
    '.topo{display:flex;gap:12px;align-items:center;padding-right:36px}' +
    '.topo img{width:48px;height:48px;border-radius:12px;flex:none}' +
    'strong{display:block;font-size:16px}p{margin:2px 0 0;opacity:.85;font-size:14px}' +
    'button{font:inherit;cursor:pointer;border:0;-webkit-tap-highlight-color:transparent}' +
    'button:focus-visible{outline:2px solid #fff;outline-offset:2px}' +
    '.fechar{position:absolute;top:6px;right:6px;width:44px;height:44px;background:none;color:#fff;font-size:24px;line-height:1;opacity:.8}' +
    '.instalar{width:100%;min-height:48px;margin-top:14px;border-radius:12px;background:var(--destaque);color:var(--texto-botao);font-weight:700}' +
    '.instalar:active{transform:scale(.98)}' +
    'ol{margin:14px 0 0;padding:12px 12px 12px 34px;border-radius:12px;background:rgba(255,255,255,.08)}' +
    'li+li{margin-top:6px}li:only-child{list-style:none;margin-left:-20px}' +
    'svg{width:18px;height:18px;vertical-align:-3px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}';

  function mostrar() {
    if (!document.body) { document.addEventListener('DOMContentLoaded', mostrar); return; }
    esconder();
    if (instalado()) return;

    cartao = document.createElement('div');
    cartao.id = 'instalador-app';
    cartao.style.setProperty('--fundo', opcoes.fundo || '#111');
    cartao.style.setProperty('--destaque', opcoes.destaque || '#fff');
    cartao.style.setProperty('--texto-botao', opcoes.textoBotao || '#111');
    cartao.style.setProperty('--distancia', (Number(opcoes.distancia) || 16) + 'px');

    var raiz = cartao.attachShadow({ mode: 'open' });
    raiz.innerHTML = '<style>' + CSS + '</style>' +
      '<div class="cartao" role="dialog"><button class="fechar" type="button" aria-label="Fechar">&times;</button>' +
      '<div class="topo"><img alt=""><div><strong></strong><p></p></div></div></div>';
    var caixa = raiz.querySelector('.cartao');
    caixa.setAttribute('aria-label', 'Instalar ' + NOME);
    raiz.querySelector('strong').textContent = 'Instale o ' + NOME;
    raiz.querySelector('p').textContent = TEXTO;
    var img = raiz.querySelector('img');
    if (opcoes.icone) img.src = opcoes.icone; else img.remove();
    raiz.querySelector('.fechar').onclick = fechar;

    if (convite) {
      var botao = document.createElement('button');
      botao.type = 'button';
      botao.className = 'instalar';
      botao.textContent = 'Instalar app';
      botao.onclick = instalar;
      caixa.appendChild(botao);
    } else {
      var lista = document.createElement('ol');
      lista.innerHTML = passos().map(function (p) { return '<li>' + p + '</li>'; }).join('');
      caixa.appendChild(lista);
    }
    document.body.appendChild(cartao);
  }

  function mostrarBotoes(visivel) {
    document.querySelectorAll('[data-instalar-app]').forEach(function (b) { b.hidden = !visivel; });
  }

  if (instalado()) return;

  var pedido = new URLSearchParams(location.search).has('instalar');

  addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    convite = e;
    if (pedido || cartao || !fechadoHaPouco()) mostrar();
  });
  addEventListener('appinstalled', function () {
    convite = null;
    esconder();
    mostrarBotoes(false);
  });
  document.addEventListener('click', function (e) {
    if (!e.target.closest || !e.target.closest('[data-instalar-app]')) return;
    if (convite) instalar(); else mostrar();
  });
  document.addEventListener('DOMContentLoaded', function () { mostrarBotoes(true); });

  if (pedido || (ehIOS() && !fechadoHaPouco())) {
    setTimeout(function () { if (!cartao) mostrar(); }, ESPERA_IOS);
  }
})();
