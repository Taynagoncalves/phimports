/* ==========================================================================
   catalogo.js — Loja online da PH Imports (sem login).
   Lê UM documento (catalogos/{lojaId}) com a cópia pública das peças.
   A cliente monta a sacola e finaliza o pedido pelo WhatsApp da loja.
   ========================================================================== */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  // Prévia dentro de Aparência: sem barras de rolagem
  if (new URLSearchParams(location.search).get('previa')) document.documentElement.classList.add('previa');
  const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const moeda = (v) => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const normalizar = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  // Fotos do Cloudinary no tamanho certo (mais leve no celular)
  // Imagens decorativas (blocos de categoria): só no tamanho certo
  const fotoSimples = (url, largura) => (url && url.includes('/image/upload/') ? url.replace(/\/image\/upload\/(f_auto,q_auto\/)?/, `/image/upload/f_auto,q_auto,c_limit,w_${largura}/`) : url);
  // Fotos das peças: o Cloudinary corta a sobra de fundo em volta da roupa (e_trim) e encaixa
  // no formato do card com a mesma margem — assim todas as roupas aparecem do mesmo tamanho
  let proporcaoFoto = 4 / 5;
  const foto = (url, largura) => {
    if (!url || !url.includes('/image/upload/')) return url;
    const w = Math.round(largura), h = Math.round(largura / proporcaoFoto);
    const iw = Math.round(w * 0.86), ih = Math.round(h * 0.86);
    return url.replace(/\/image\/upload\/(f_auto,q_auto\/)?/, `/image/upload/e_trim:12/c_pad,w_${iw},h_${ih},b_auto:border/c_pad,w_${w},h_${h},b_auto:border/f_auto,q_auto/`);
  };
  const ICONE_CABIDE = '<svg viewBox="0 0 24 24" class="sem-foto"><path d="M12 7a2 2 0 1 1 2-2c0 1.1-2 1.5-2 3v1M12 9 3 15.5a1.4 1.4 0 0 0 .8 2.5h16.4a1.4 1.4 0 0 0 .8-2.5L12 9Z"/></svg>';
  /** Peça sem foto: "pôster" da marca (categoria, nome e "foto em breve") */
  const posterHtml = (p, grande) => `<div class="poster${grande ? ' grande' : ''}" aria-hidden="true">
      <span class="poster-cat">${esc(p.categoria || 'Coleção')}</span>
      <strong class="poster-nome">${esc(p.nome)}</strong>
      <span class="poster-pe">Foto em breve</span>
    </div>`;
  const ICONE_CORACAO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.3s-7.6-4.6-7.6-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.6 2.5c0 5.6-7.6 10.2-7.6 10.2Z"/></svg>';
  const ICONE_MAIS = '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>';
  const ICONE_WHATS = '<svg viewBox="0 0 24 24" class="cheio" aria-hidden="true"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></svg>';
  const ICONE_INSTA = '<svg viewBox="0 0 24 24" class="cheio" aria-hidden="true"><path d="M12 0C8.74 0 8.333.015 7.053.072 5.775.132 4.905.333 4.14.63c-.789.306-1.459.717-2.126 1.384S.935 3.35.63 4.14C.333 4.905.131 5.775.072 7.053.012 8.333 0 8.74 0 12s.015 3.667.072 4.947c.06 1.277.261 2.148.558 2.913.306.788.717 1.459 1.384 2.126.667.666 1.336 1.079 2.126 1.384.766.296 1.636.499 2.913.558C8.333 23.988 8.74 24 12 24s3.667-.015 4.947-.072c1.277-.06 2.148-.262 2.913-.558.788-.306 1.459-.718 2.126-1.384.666-.667 1.079-1.335 1.384-2.126.296-.765.499-1.636.558-2.913.06-1.28.072-1.687.072-4.947s-.015-3.667-.072-4.947c-.06-1.277-.262-2.149-.558-2.913-.306-.789-.718-1.459-1.384-2.126C21.319 1.347 20.651.935 19.86.63c-.765-.297-1.636-.499-2.913-.558C15.667.012 15.26 0 12 0zm0 2.16c3.203 0 3.585.016 4.85.071 1.17.055 1.805.249 2.227.415.562.217.96.477 1.382.896.419.42.679.819.896 1.381.164.422.36 1.057.413 2.227.057 1.266.07 1.646.07 4.85s-.015 3.585-.074 4.85c-.061 1.17-.256 1.805-.421 2.227-.224.562-.479.96-.899 1.382-.419.419-.824.679-1.38.896-.42.164-1.065.36-2.235.413-1.274.057-1.649.07-4.859.07-3.211 0-3.586-.015-4.859-.074-1.171-.061-1.816-.256-2.236-.421-.569-.224-.96-.479-1.379-.899-.421-.419-.69-.824-.9-1.38-.165-.42-.359-1.065-.42-2.235-.045-1.26-.061-1.649-.061-4.844 0-3.196.016-3.586.061-4.861.061-1.17.255-1.814.42-2.234.21-.57.479-.96.9-1.381.419-.419.81-.689 1.379-.898.42-.166 1.051-.361 2.221-.421 1.275-.045 1.65-.06 4.859-.06l.045.03zm0 3.678c-3.405 0-6.162 2.76-6.162 6.162 0 3.405 2.76 6.162 6.162 6.162 3.405 0 6.162-2.76 6.162-6.162 0-3.405-2.76-6.162-6.162-6.162zM12 16c-2.21 0-4-1.79-4-4s1.79-4 4-4 4 1.79 4 4-1.79 4-4 4zm7.846-10.405c0 .795-.646 1.44-1.44 1.44-.795 0-1.44-.646-1.44-1.44 0-.794.646-1.439 1.44-1.439.793-.001 1.44.645 1.44 1.439z"/></svg>';

  const params = new URLSearchParams(location.search);
  const lojaId = params.get('l') || window.CATALOGO_PRINCIPAL || '';
  const CHAVE_SACOLA = `catalogo:sacola:${lojaId || 'local'}`;
  const CHAVE_CLIENTE = 'catalogo:cliente';

  let cat = null;           // catálogo publicado
  let categoria = '';
  let aberta = null;        // peça aberta
  let escolha = { c: '', t: '', qtd: 1 };
  let sacola = [];          // [{ id, c, t, qtd }]
  const CHAVE_FAV = `catalogo:favoritos:${lojaId || 'local'}`;
  const CHAVE_CUPOM = `catalogo:cupom:${lojaId || 'local'}`;
  let favoritos = new Set();
  try { favoritos = new Set(JSON.parse(localStorage.getItem(CHAVE_FAV) || '[]')); } catch (e) { /* ignora */ }
  let soFavoritos = false;
  let cupom = null;         // { codigo, tipo: 'percentual'|'valor', valor, minimo }

  /* ---------- Dados ---------- */
  async function carregar() {
    const cfg = window.FIREBASE_CONFIG;
    if (cfg && cfg.apiKey && lojaId && window.firebase) {
      if (!firebase.apps.length) firebase.initializeApp(cfg);
      const doc = await firebase.firestore().collection('catalogos').doc(lojaId).get();
      return doc.exists ? doc.data() : null;
    }
    // Sem Firebase (teste no computador): usa a cópia local
    try { return JSON.parse(localStorage.getItem('gestaoloja:catalogo') || 'null'); } catch (e) { return null; }
  }
  const acharPeca = (id) => cat.produtos.find((p) => p.id === id);
  const precoDe = (p) => (p.preco === null || p.preco === undefined ? null : (p.promo && p.promo < p.preco ? p.promo : p.preco));
  const temPromo = (p) => p.preco && p.promo && p.promo < p.preco;
  const coresDe = (p) => { const m = new Map(); p.variacoes.forEach((v) => { if (v.c && !m.has(v.c)) m.set(v.c, v.h || ''); }); return [...m.entries()]; };
  const tamanhosDe = (p) => [...new Set(p.variacoes.map((v) => v.t).filter(Boolean))];
  const variacao = (p, c, t) => p.variacoes.find((v) => (v.c || '') === (c || '') && (v.t || '') === (t || ''));
  const qtdDe = (v) => (v && v.q !== undefined && v.q !== null ? Number(v.q) : 10);   // catálogo antigo sem quantidade = disponível
  const estoqueDe = (p) => (p.estoque !== undefined ? Number(p.estoque) : p.variacoes.reduce((s, v) => s + qtdDe(v), 0));
  const esgotada = (p) => estoqueDe(p) <= 0;
  const tamanhosDisponiveis = (p) => [...new Set(p.variacoes.filter((v) => qtdDe(v) > 0).map((v) => v.t).filter(Boolean))];
  // Estoque só aparece quando está acabando (até 5 peças) ou esgotou
  const ESTOQUE_BAIXO = 5;
  function textoEstoque(n) {
    if (n <= 0) return 'Esgotado';
    if (n === 1) return 'Resta apenas 1';
    if (n <= ESTOQUE_BAIXO) return `Restam apenas ${n}`;
    return '';
  }
  const linkWhats = (texto) => `https://wa.me/${cat.whatsapp}?text=${encodeURIComponent(texto)}`;

  function aviso(texto) {
    const el = $('toast');
    el.textContent = texto; el.hidden = false;
    clearTimeout(aviso.t); aviso.t = setTimeout(() => { el.hidden = true; }, 2200);
  }

  /* ---------- Aparência (escolhida em Catálogo → Aparência) ---------- */
  const FUNDOS = {
    concreto: { fundo: '#F1F1EE', fundo2: '#E6E6E2', papel: '#FFFFFF', linha: '#DCDCD7' },
    creme: { fundo: '#FAF8F5', fundo2: '#F1EDE7', papel: '#FFFFFF', linha: '#E6E1DA' },
    branco: { fundo: '#FFFFFF', fundo2: '#F4F4F3', papel: '#FFFFFF', linha: '#ECECEA' },
    areia: { fundo: '#F3EDE4', fundo2: '#E8DFD2', papel: '#FBF8F3', linha: '#DCD1C1' },
    cinza: { fundo: '#F4F4F5', fundo2: '#E9E9EB', papel: '#FFFFFF', linha: '#E0E0E3' },
    preto: { fundo: '#121212', fundo2: '#1D1D1D', papel: '#191919', linha: '#2E2D2B', escuro: true }
  };
  const FONTES = {
    urbana: "'Anton', Impact, 'Arial Narrow', sans-serif",
    classica: "'Cormorant Garamond', Georgia, serif",
    editorial: "'Playfair Display', Georgia, serif",
    moderna: "Inter, system-ui, sans-serif"
  };
  const PROPORCOES = { retrato: '4 / 5', alta: '3 / 4', quadrada: '1 / 1' };
  function aplicarTema(t = {}) {
    const raizEl = document.documentElement.style;
    const f = FUNDOS[t.fundo] || FUNDOS.concreto;
    raizEl.setProperty('--fundo', f.fundo);
    raizEl.setProperty('--fundo-2', f.fundo2);
    raizEl.setProperty('--papel', f.papel);
    raizEl.setProperty('--linha', f.linha);
    document.body.classList.toggle('tema-escuro', !!f.escuro);
    const acao = /^#[0-9a-f]{6}$/i.test(t.destaque || '') ? t.destaque : (f.escuro ? '#F2F2EE' : '#0E0E0E');
    raizEl.setProperty('--acao', acao);
    raizEl.setProperty('--acao-texto', corDeTexto(acao));
    const fonte = FONTES[t.fonte] ? t.fonte : 'urbana';
    raizEl.setProperty('--serifa', FONTES[fonte]);
    document.body.classList.toggle('titulos-modernos', fonte === 'moderna');
    document.body.classList.toggle('fonte-urbana', fonte === 'urbana');
    raizEl.setProperty('--proporcao', PROPORCOES[t.foto] || PROPORCOES.retrato);
    proporcaoFoto = { retrato: 4 / 5, alta: 3 / 4, quadrada: 1 }[t.foto] || 4 / 5;
    raizEl.setProperty('--raio-loja', t.cantos === 'arredondados' ? '14px' : '0px');
    document.body.classList.toggle('uma-coluna', String(t.colunas) === '1');
    $('anuncio').hidden = t.faixa === false;
    const l1 = (t.frase1 || '').trim() || 'Sua presença fala,';
    const l2 = (t.frase2 || '').trim() || 'seu estilo confirma';
    $('hero-titulo').innerHTML = `<span class="linha"><span>${esc(l1)}</span></span><span class="linha"><span><em>${esc(l2)}</em></span></span>`;
    const frase = document.querySelector('.rodape-frase');
    if (frase) frase.innerHTML = `${esc(l1)} <em>${esc(l2)}</em>`;
  }
  /** Texto branco ou preto, o que ler melhor sobre a cor */
  function corDeTexto(hex) {
    const n = parseInt(hex.slice(1), 16);
    const l = (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
    return l > 0.6 ? '#141414' : '#FFFFFF';
  }
  // Prévia ao vivo (tela Aparência do sistema manda o tema antes de salvar)
  let temaPrevia = null;
  window.addEventListener('message', (e) => {
    if (e.origin !== location.origin || !e.data || e.data.tipo !== 'tema-catalogo') return;
    temaPrevia = e.data.tema || {};
    if (cat) aplicarTema(temaPrevia);
  });


  const ICONES_SELO = {
    caminhao: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h11v9H3zM14 10h4l3 3v3h-7"/><circle cx="7" cy="17.5" r="1.6"/><circle cx="17.5" cy="17.5" r="1.6"/></svg>',
    loja: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10v10h16V10M3 10l2-6h14l2 6M9 20v-5h6v5"/></svg>',
    conversa: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a8 8 0 0 1-11.8 7L4 20l1-4.2A8 8 0 1 1 20 12Z"/></svg>',
    estrela: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 4 2.4 5 5.4.7-4 3.7 1 5.3L12 16.2 7.2 18.7l1-5.3-4-3.7 5.4-.7z"/></svg>'
  };
  /* ---------- Vantagens, categorias e bloco da marca ---------- */
  const ICONES_EXTRA = {
    caminhao: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h11v9H3zM14 10h4l3 3v3h-7"/><circle cx="7" cy="17.5" r="1.6"/><circle cx="17.5" cy="17.5" r="1.6"/></svg>',
    cartao: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="M3 10h18M7 15h3"/></svg>',
    conversa: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a8 8 0 0 1-11.8 7L4 20l1-4.2A8 8 0 1 1 20 12Z"/></svg>',
    estrela: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 4 2.4 5 5.4.7-4 3.7 1 5.3L12 16.2 7.2 18.7l1-5.3-4-3.7 5.4-.7z"/></svg>',
    loja: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10v10h16V10M3 10l2-6h14l2 6M9 20v-5h6v5"/></svg>',
    seta: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'
  };
  function desenharExtras() {

    // Categorias (com foto da 1ª peça que tiver, senão o "pôster")
    const porCat = new Map();
    cat.produtos.forEach((p) => {
      if (!p.categoria) return;
      const g = porCat.get(p.categoria) || { n: 0, foto: '' };
      g.n += 1; if (!g.foto && p.foto && !esgotada(p)) g.foto = p.foto;
      porCat.set(p.categoria, g);
    });
    const lista = [...porCat.entries()].sort((a, b) => b[1].n - a[1].n).slice(0, 8);
    $('secao-cats').hidden = lista.length < 2;
    $('cats-grade').innerHTML = lista.map(([nome, g]) => `
      <button type="button" class="cat-bloco${g.foto ? ' com-foto' : ''}" data-ir-cat="${esc(nome)}">
        ${g.foto ? `<img src="${esc(fotoSimples(g.foto, 700))}" alt="" loading="lazy">` : ''}
        <span class="cat-qtd">${g.n} peça${g.n === 1 ? '' : 's'}</span>
        <strong>${esc(nome)}</strong>
        <span class="cat-ver">Ver ${ICONES_EXTRA.seta}</span>
      </button>`).join('');
    $('cats-grade').querySelectorAll('[data-ir-cat]').forEach((b) => b.addEventListener('click', () => {
      categoria = b.dataset.irCat; desenharCategorias(); desenharGrade();
      $('colecao').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }));

    // Bloco da marca
    const insta = cat.instagram ? `https://instagram.com/${encodeURIComponent(cat.instagram)}` : '';
    $('manifesto').innerHTML = `
      <div class="manifesto-dentro">
        <span class="cine-rotulo">${esc(cat.nome)}</span>
        <h2>Estilo não se explica.<br><em>Se veste.</em></h2>
        <p>Peças streetwear selecionadas para quem veste atitude. Ficou com dúvida de tamanho ou quer ver mais fotos? Chama a gente.</p>
        <div class="manifesto-botoes">
          ${cat.whatsapp ? `<a class="manifesto-btn cheio" href="${linkWhats(`Olá! Vim pelo catálogo da ${cat.nome}.`)}" target="_blank" rel="noopener">${ICONE_WHATS}Falar no WhatsApp</a>` : ''}
          ${insta ? `<a class="manifesto-btn" href="${insta}" target="_blank" rel="noopener">${ICONE_INSTA}Seguir no Instagram</a>` : ''}
        </div>
      </div>`;
  }

  /* ---------- Topo, abertura e rodapé ---------- */
  function desenharMarca() {
    document.title = `${cat.nome} — Catálogo`;
    if (cat.logo) $('logo-topo').src = cat.logo;
    $('logo-topo').alt = cat.nome;
    $('hero-sobre').textContent = `${cat.nome} · Coleção ${new Date().getFullYear()}`;
    $('hero-selos').innerHTML = [
      cat.entrega === false ? [ICONES_SELO.loja, 'Retire na loja'] : [ICONES_SELO.caminhao, 'Enviamos para todo o Brasil'],
      [ICONES_SELO.conversa, 'Atendimento pelo WhatsApp'],
      [ICONES_SELO.estrela, 'Peças selecionadas']
    ].map(([i, t]) => `<li>${i}${esc(t)}</li>`).join('');
    // Faixa do topo: o recado da loja (separe por "·") + avisos fixos
    const avisos = [
      ...String(cat.mensagem || '').split(/\s*[·|]\s*/).filter(Boolean),
      cat.entrega === false ? 'Retire na loja' : 'Enviamos para todo o Brasil',
      'Pedido rápido pelo WhatsApp',
      'Atendimento personalizado'
    ].filter((a, i, l) => l.findIndex((b) => normalizar(b) === normalizar(a)) === i);
    const volta = avisos.map((a) => `<span>${esc(a)}</span><i aria-hidden="true">✦</i>`).join('');
    $('anuncio-trilho').innerHTML = `<div>${volta}</div><div aria-hidden="true">${volta}</div>`;
    if (cat.whatsapp) { $('topo-whats').href = linkWhats(`Olá! Vim pelo catálogo da ${cat.nome} e tenho uma dúvida.`); $('topo-whats').hidden = false; }
    if (cat.instagram) { $('topo-insta').href = `https://instagram.com/${encodeURIComponent(cat.instagram)}`; $('topo-insta').hidden = false; }
    const links = [];
    if (cat.whatsapp) links.push(`<a href="${linkWhats(`Olá! Vim pelo catálogo da ${cat.nome}.`)}" target="_blank" rel="noopener">${ICONE_WHATS}WhatsApp</a>`);
    if (cat.instagram) links.push(`<a href="https://instagram.com/${encodeURIComponent(cat.instagram)}" target="_blank" rel="noopener">${ICONE_INSTA}@${esc(cat.instagram)}</a>`);
    const linkConversa = cat.whatsapp ? linkWhats(`Olá! Vim pelo catálogo da ${cat.nome}.`) : '';
    $('rodape').innerHTML = `
      <div class="rodape-dentro">
        <div class="rodape-marca">
          <img class="rodape-logo" src="${esc(cat.logo || '../img/logo-phimports.png')}" alt="${esc(cat.nome)}">
          <p class="rodape-frase">Sua presença fala, <em>seu estilo confirma</em>.</p>
          <div class="rodape-icones">
            ${cat.instagram ? `<a href="https://instagram.com/${encodeURIComponent(cat.instagram)}" target="_blank" rel="noopener" aria-label="Instagram">${ICONE_INSTA}</a>` : ''}
            ${cat.whatsapp ? `<a href="${linkConversa}" target="_blank" rel="noopener" aria-label="WhatsApp">${ICONE_WHATS}</a>` : ''}
          </div>
        </div>
        <div class="rodape-cols">
          <div class="rodape-col">
            <h3>Atendimento</h3>
            ${cat.whatsapp ? `<a href="${linkConversa}" target="_blank" rel="noopener">WhatsApp</a>` : ''}
            ${cat.instagram ? `<a href="https://instagram.com/${encodeURIComponent(cat.instagram)}" target="_blank" rel="noopener">@${esc(cat.instagram)}</a>` : ''}
          </div>
          <div class="rodape-col">
            <h3>Como comprar</h3>
            <span>01 · Escolha as peças</span>
            <span>02 · Envie o pedido</span>
            <span>03 · ${cat.entrega === false ? 'Retire na loja' : 'Receba em todo o Brasil'}</span>
          </div>
          ${cat.endereco ? `<div class="rodape-col"><h3>Loja</h3><span>${esc(cat.endereco)}</span></div>` : ''}
        </div>
      </div>
      <div class="rodape-base"><span>© ${new Date().getFullYear()} ${esc(cat.nome)}</span><span>${cat.entrega === false ? 'Retirada na loja' : 'Enviamos para todo o Brasil'}</span></div>`;
  }

  /* ---------- Abertura de cinema: fotos das peças passando ao fundo ---------- */
  function desenharFundoCinema() {
    const fotos = cat.produtos.filter((p) => p.foto && !esgotada(p)).map((p) => foto(p.foto, 420));
    const el = $('cine-fundo');
    // Capa própria da loja principal (img/capa-computador.jpg e img/capa-celular.jpg)
    if (lojaId === window.CATALOGO_PRINCIPAL || !lojaId) {
      $('cine-capa').hidden = false;
      $('hero').classList.add('com-capa');
      el.innerHTML = '';
      return;
    }
    // Sem fotos: fundo tipográfico (faixas gigantes com o nome da loja e as categorias)
    if (!fotos.length) {
      const palavras = [cat.nome, 'Streetwear', ...new Set(cat.produtos.map((p) => p.categoria).filter(Boolean)), 'Coleção ' + new Date().getFullYear()];
      const linha = (k) => {
        const l = palavras.map((_, i) => palavras[(i + k) % palavras.length]);
        const t = l.map((w) => `<span>${esc(w)}</span>`).join('<i>✦</i>');
        return `<div class="cine-texto">${t}<i>✦</i>${t}<i>✦</i></div>`;
      };
      el.className = 'cine-fundo tipografico';
      el.innerHTML = [0, 2, 1, 3, 2].map(linha).join('');
      return;
    }
    el.className = 'cine-fundo';
    // 3 faixas, cada uma com as fotos em ordem diferente (repetidas para nunca acabar)
    const faixa = (desloc) => {
      let lista = fotos.map((_, i) => fotos[(i + desloc) % fotos.length]);
      while (lista.length < 8) lista = lista.concat(lista);
      const imgs = lista.map((f) => `<img src="${esc(f)}" alt="" loading="lazy">`).join('');
      return `<div class="cine-faixa">${imgs}${imgs}</div>`;
    };
    el.innerHTML = faixa(0) + faixa(Math.ceil(fotos.length / 3)) + faixa(Math.ceil((2 * fotos.length) / 3));
  }

  /* ---------- Cards ---------- */
  function precoHtml(p) {
    if (precoDe(p) === null) return '<span class="consulte">Consulte o preço</span>';
    return temPromo(p) ? `<s>${moeda(p.preco)}</s><strong class="em-promo">${moeda(p.promo)}</strong>` : `<strong>${moeda(p.preco)}</strong>`;
  }
  // Fotos do card: com mais de uma, passa ao mover o mouse (computador) ou deslizando (celular)
  function fotosCardHtml(p) {
    // Produto em carrossel (opção no cadastro): todas as fotos passam sozinhas no card
    const fotos = [p.foto, ...(p.fotosExtras || [])].filter(Boolean).slice(0, p.carrossel ? 101 : 6);
    if (fotos.length < 2) return `<img src="${esc(foto(p.foto, 600))}" alt="" loading="lazy">`;
    const muitas = fotos.length > 8;
    return `<div class="card-fotos" data-fotos="${fotos.length}"${p.carrossel ? ' data-auto="1"' : ''}>${fotos.map((f, i) => `<img src="${esc(foto(f, 600))}" alt=""${i ? ' class="extra"' : ' class="ativa"'} loading="lazy">`).join('')}</div>
      ${muitas
        ? `<span class="card-contador" aria-hidden="true"><b>1</b> / ${fotos.length}</span>`
        : `<span class="card-pontos" aria-hidden="true">${fotos.map((f, i) => `<i${i ? '' : ' class="on"'}></i>`).join('')}</span>`}`;
  }
  function marcarFotoCard(caixa, i) {
    caixa.querySelectorAll('.card-pontos i').forEach((d, k) => d.classList.toggle('on', k === i));
    const cont = caixa.querySelector('.card-contador b');
    if (cont) cont.textContent = i + 1;
  }
  function mostrarFotoCard(caixa, i) {
    const imgs = caixa.querySelectorAll('.card-fotos img');
    imgs.forEach((im, k) => im.classList.toggle('ativa', k === i));
    marcarFotoCard(caixa, i);
  }
  // Carrossel: passa a foto sozinho a cada 2,2 s, só quando o card está na tela;
  // para enquanto a cliente mexe (mouse em cima ou dedo na foto)
  const visiveisCarrossel = new WeakSet();
  const olhoCarrossel = 'IntersectionObserver' in window
    ? new IntersectionObserver((itens) => itens.forEach((it) => (it.isIntersecting ? visiveisCarrossel.add(it.target) : visiveisCarrossel.delete(it.target))), { threshold: 0.4 })
    : null;
  function iniciarCarrossel(galeria, caixa, n) {
    let i = 0;
    let pausadoAte = 0;
    if (olhoCarrossel) olhoCarrossel.observe(galeria); else visiveisCarrossel.add(galeria);
    const pausar = (ms) => { pausadoAte = Date.now() + ms; };
    caixa.addEventListener('mouseenter', () => pausar(1e9));
    caixa.addEventListener('mouseleave', () => { pausar(800); i = 0; });
    galeria.addEventListener('touchstart', () => pausar(1e9), { passive: true });
    galeria.addEventListener('touchend', () => pausar(4000), { passive: true });
    galeria.addEventListener('scroll', () => { i = Math.round(galeria.scrollLeft / Math.max(1, galeria.clientWidth)); }, { passive: true });
    const timer = setInterval(() => {
      if (!galeria.isConnected) { clearInterval(timer); return; }
      if (Date.now() < pausadoAte || !visiveisCarrossel.has(galeria) || document.hidden) return;
      i = (i + 1) % n;
      if (comMouse) mostrarFotoCard(caixa, i);
      else galeria.scrollTo({ left: i * galeria.clientWidth, behavior: i === 0 ? 'auto' : 'smooth' });
    }, 2200);
  }
  const comMouse = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  function ligarFotosCard(raiz) {
    raiz.querySelectorAll('.card-fotos').forEach((galeria) => {
      const caixa = galeria.parentElement;
      const n = Number(galeria.dataset.fotos);
      if (comMouse) {
        // A posição do mouse (esquerda → direita) escolhe a foto
        caixa.addEventListener('mousemove', (ev) => {
          const r = caixa.getBoundingClientRect();
          mostrarFotoCard(caixa, Math.min(n - 1, Math.max(0, Math.floor(((ev.clientX - r.left) / r.width) * n))));
        });
        caixa.addEventListener('mouseleave', () => mostrarFotoCard(caixa, 0));
      } else {
        // Celular: desliza para o lado; os pontinhos acompanham
        galeria.addEventListener('scroll', () => {
          marcarFotoCard(caixa, Math.round(galeria.scrollLeft / Math.max(1, galeria.clientWidth)));
        }, { passive: true });
      }
      if (galeria.dataset.auto) iniciarCarrossel(galeria, caixa, n);
    });
  }

  function cardHtml(p) {
    const cores = coresDe(p).filter(([, h]) => h).slice(0, 5);
    const n = estoqueDe(p);
    const tams = tamanhosDisponiveis(p);
    const selo = n <= 0 ? '<span class="selo esgotado">Esgotado</span>'
      : temPromo(p) ? `<span class="selo promo">−${Math.round((1 - p.promo / p.preco) * 100)}%</span>`
      : p.novo ? '<span class="selo">Novo</span>' : '';
    return `
      <button type="button" class="card${n <= 0 ? ' esgotado' : ''}" data-peca="${esc(p.id)}" aria-label="${esc(p.nome)}${textoEstoque(n) ? ' — ' + esc(textoEstoque(n)) : ''}">
        <div class="card-foto">
          ${p.foto ? fotosCardHtml(p) : posterHtml(p)}
          ${selo}
          <span class="card-fav" role="button" data-fav="${esc(p.id)}" aria-pressed="${favoritos.has(p.id)}" aria-label="Favoritar ${esc(p.nome)}" title="Favoritar">${ICONE_CORACAO}</span>
          <span class="card-ver" aria-hidden="true">${n <= 0 ? 'Avise-me quando chegar' : tams.length ? tams.map(esc).join('  ·  ') : 'Ver peça'}</span>
        </div>
        <div class="card-nome">${esc(p.nome)}</div>
        <div class="preco">${precoHtml(p)}</div>
        <div class="card-pe">
          ${cores.length > 1 ? `<div class="card-cores">${cores.map(([, h]) => `<span style="background:${esc(h)}"></span>`).join('')}</div>` : '<span></span>'}
          ${textoEstoque(n) ? `<span class="card-estoque${n > 0 ? ' poucas' : ''}">${esc(textoEstoque(n))}</span>` : ''}
        </div>
      </button>`;
  }
  // Peças aparecem suavemente ao rolar a página
  const revelar = 'IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ? new IntersectionObserver((itens) => itens.forEach((it) => { if (it.isIntersecting) { it.target.classList.add('visivel'); revelar.unobserve(it.target); } }), { rootMargin: '0px 0px -40px 0px' })
    : null;
  const ligarCards = (raiz) => { ligarFotosCard(raiz); raiz.querySelectorAll('[data-peca]').forEach((b, i) => {
    b.addEventListener('click', (e) => { const f = e.target.closest('[data-fav]'); if (f) { alternarFavorito(f.dataset.fav); return; } abrirPeca(b.dataset.peca); });
    if (revelar) { b.classList.add('revelar'); b.style.transitionDelay = `${(i % 4) * 60}ms`; revelar.observe(b); }
  }); };

  function desenharVitrines() {
    const promo = cat.produtos.filter((p) => temPromo(p) && !esgotada(p)).slice(0, 12);
    $('vitrine-promo').hidden = promo.length < 1;
    $('trilho-promo').innerHTML = promo.map(cardHtml).join('');
    ligarCards($('trilho-promo'));
  }

  function desenharCategorias() {
    const cats = [...new Set(cat.produtos.map((p) => p.categoria).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
    const favs = [...favoritos].filter((id) => acharPeca(id)).length;
    $('categorias').innerHTML = (cats.length > 1
      ? ['', ...cats].map((c) => `<button type="button" data-cat="${esc(c)}" aria-pressed="${!soFavoritos && c === categoria}">${c ? esc(c) : 'Tudo'}</button>`).join('') : '')
      + (favs ? `<button type="button" class="chip-fav" data-favs aria-pressed="${soFavoritos}">${ICONE_CORACAO}Favoritos · ${favs}</button>` : '');
    $('categorias').querySelectorAll('[data-cat]').forEach((b) => b.addEventListener('click', () => { categoria = b.dataset.cat; soFavoritos = false; desenharCategorias(); desenharGrade(); }));
    $('categorias').querySelector('[data-favs]')?.addEventListener('click', () => { soFavoritos = !soFavoritos; categoria = ''; desenharCategorias(); desenharGrade(); });
    $('topo-nav').innerHTML = cats.length > 1 ? ['', ...cats].map((c) => `<button type="button" data-nav="${esc(c)}" aria-current="${c === categoria}">${c ? esc(c) : 'Tudo'}</button>`).join('') : '';
    $('topo-nav').querySelectorAll('[data-nav]').forEach((b) => b.addEventListener('click', () => {
      categoria = b.dataset.nav; soFavoritos = false; desenharCategorias(); desenharGrade();
      $('colecao').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }));
  }

  function desenharGrade() {
    const q = normalizar($('q').value);
    let lista = cat.produtos.filter((p) => (!soFavoritos || favoritos.has(p.id)) && (soFavoritos || !categoria || p.categoria === categoria)
      && (!q || normalizar(`${p.nome} ${p.categoria} ${p.marca} ${p.variacoes.map((v) => v.c).join(' ')}`).includes(q)));
    const ordem = $('ordem').value;
    if (ordem !== 'novos') lista = [...lista].sort((a, b) => esgotada(a) - esgotada(b) || ((precoDe(a) ?? 0) - (precoDe(b) ?? 0)) * (ordem === 'menor' ? 1 : -1));
    $('contagem').textContent = `${q ? `Busca: “${$('q').value.trim()}”` : soFavoritos ? 'Seus favoritos' : categoria || 'Todas as peças'} · ${lista.length} peça${lista.length === 1 ? '' : 's'}`;
    // Se a cliente já está no meio das peças e a lista encolhe (outra categoria, busca,
    // favoritos), a página fica mais curta e o navegador para no rodapé. Então, depois
    // de trocar, volta para o começo da lista, com as categorias à vista logo abaixo do topo.
    const grade = $('grade');
    const filtros = document.querySelector('.filtros');
    const topo = document.querySelector('.topo');
    const acimaDaLista = () => (topo ? topo.offsetHeight : 0) + filtros.offsetHeight + (parseFloat(getComputedStyle(filtros).marginBottom) || 0);
    const dentroDaLista = filtros && grade.getBoundingClientRect().top < acimaDaLista() - 1;
    grade.innerHTML = lista.map(cardHtml).join('');
    ligarCards(grade);
    if (dentroDaLista) {
      window.scrollTo({ top: Math.max(0, grade.getBoundingClientRect().top + window.scrollY - acimaDaLista()), behavior: 'instant' });
    }
    $('estado').hidden = !!lista.length;
    $('estado').textContent = soFavoritos ? 'Toque no ♡ das peças que você gostar.' : cat.produtos.length ? 'Nenhuma peça encontrada.' : 'Novidades chegando em breve.';
  }

  /* ---------- Trocar a cor da roupa na foto (sem foto de cada cor) ----------
     Acha a peça a partir do centro da foto (cor parecida e encostada), troca o tom
     mantendo dobras e sombras, e suaviza a borda. Tudo no navegador da cliente. */
  const Recolor = (() => {
    const preparadas = new Map();   // url → Promise<{ w, h, dados, lab, alfa, origem }>
    const prontas = new Map();      // url|hex → dataURL
    const lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
    const gam = (c) => { const v = c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; return Math.max(0, Math.min(255, Math.round(v * 255))); };
    const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
    const fi = (t) => (t ** 3 > 0.008856 ? t ** 3 : (t - 16 / 116) / 7.787);
    function rgbParaLab(r, g, b) {
      const R = lin(r), G = lin(g), B = lin(b);
      const x = f((R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047);
      const y = f(R * 0.2126 + G * 0.7152 + B * 0.0722);
      const z = f((R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883);
      return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
    }
    function labParaRgb(L, a, b) {
      const y = (L + 16) / 116, x = a / 500 + y, z = y - b / 200;
      const X = fi(x) * 0.95047, Y = fi(y), Z = fi(z) * 1.08883;
      return [gam(X * 3.2406 - Y * 1.5372 - Z * 0.4986), gam(-X * 0.9689 + Y * 1.8758 + Z * 0.0415), gam(X * 0.0557 - Y * 0.2040 + Z * 1.0570)];
    }
    const hexParaLab = (hex) => { const h = String(hex).replace('#', ''); const n = parseInt(h.length === 3 ? h.replace(/./g, '$&$&') : h, 16); return rgbParaLab((n >> 16) & 255, (n >> 8) & 255, n & 255); };
    const distancia = (p, q) => Math.sqrt(((p[0] - q[0]) * 0.55) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2);

    function carregar(url) {
      return new Promise((ok, erro) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => ok(img);
        img.onerror = erro;
        img.src = url;
      });
    }

    async function preparar(url) {
      if (preparadas.has(url)) return preparadas.get(url);
      const tarefa = (async () => {
        const img = await carregar(url);
        const escala = Math.min(1, 900 / Math.max(img.naturalWidth, img.naturalHeight));
        const w = Math.round(img.naturalWidth * escala), h = Math.round(img.naturalHeight * escala);
        const tela = document.createElement('canvas'); tela.width = w; tela.height = h;
        const ctx = tela.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(img, 0, 0, w, h);
        const dados = ctx.getImageData(0, 0, w, h);   // falha se a foto não permitir (CORS): aí não troca a cor
        const px = dados.data;
        const lab = new Float32Array(w * h * 3);
        for (let i = 0, j = 0; i < px.length; i += 4, j += 3) { const c = rgbParaLab(px[i], px[i + 1], px[i + 2]); lab[j] = c[0]; lab[j + 1] = c[1]; lab[j + 2] = c[2]; }
        // Cor da peça = mediana do miolo da foto
        const amostra = [];
        for (let y = Math.floor(h * 0.32); y < h * 0.62; y += 3) for (let x = Math.floor(w * 0.38); x < w * 0.62; x += 3) { const j = (y * w + x) * 3; amostra.push([lab[j], lab[j + 1], lab[j + 2]]); }
        const mediana = (k) => amostra.map((c) => c[k]).sort((a, b) => a - b)[Math.floor(amostra.length / 2)];
        const origem = [mediana(0), mediana(1), mediana(2)];
        // Peça = área encostada no miolo com cor parecida (não pinta pele nem fundo).
        // Cor escura ou neutra (preto, cinza, branco) quase não tem "tom": aí o claro/escuro
        // pesa mais e o limite é mais rígido, para não confundir a peça com sombra.
        const croma = Math.hypot(origem[1], origem[2]);
        const neutra = croma < 12;
        const pesoL = neutra ? 1 : 0.55;
        const limite = neutra ? 15 : 22;
        const dist = (k) => Math.sqrt(((lab[k * 3] - origem[0]) * pesoL) ** 2 + (lab[k * 3 + 1] - origem[1]) ** 2 + (lab[k * 3 + 2] - origem[2]) ** 2);
        // Passo entre vizinhos: uma mudança brusca de cor é borda (fim da peça)
        const passo = (k, n) => Math.sqrt((lab[k * 3] - lab[n * 3]) ** 2 + (lab[k * 3 + 1] - lab[n * 3 + 1]) ** 2 + (lab[k * 3 + 2] - lab[n * 3 + 2]) ** 2);
        const limitePasso = neutra ? 7 : 10;
        const marca = new Uint8Array(w * h);
        const fila = new Int32Array(w * h);
        let ini = 0, fim = 0;
        for (let y = Math.floor(h * 0.38); y < h * 0.58; y += 4) for (let x = Math.floor(w * 0.42); x < w * 0.58; x += 4) {
          const k = y * w + x;
          if (dist(k) < limite && !marca[k]) { marca[k] = 1; fila[fim++] = k; }
        }
        while (ini < fim) {
          const k = fila[ini++]; const x = k % w, y = (k / w) | 0;
          const viz = [x > 0 ? k - 1 : -1, x < w - 1 ? k + 1 : -1, y > 0 ? k - w : -1, y < h - 1 ? k + w : -1];
          for (const n of viz) {
            if (n < 0 || marca[n]) continue;
            if (dist(n) < limite && passo(k, n) < limitePasso) { marca[n] = 1; fila[fim++] = n; }
          }
        }
        if (fim < w * h * 0.03) throw new Error('peça não encontrada');
        // Vazou para o fundo? (pegou quase a foto toda ou encosta em muito da borda) → não pinta
        let naBorda = 0;
        for (let x = 0; x < w; x++) { naBorda += marca[x] + marca[(h - 1) * w + x]; }
        for (let y = 0; y < h; y++) { naBorda += marca[y * w] + marca[y * w + w - 1]; }
        if (fim > w * h * 0.85 || naBorda > (2 * w + 2 * h) * 0.5) throw new Error('foto com fundo parecido com a peça');
        // Borda suave (duas passadas de desfoque)
        let alfa = Float32Array.from(marca);
        for (let passo = 0; passo < 2; passo++) {
          const novo = new Float32Array(w * h);
          for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
            let s = 0, n = 0;
            for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const xx = x + dx, yy = y + dy; if (xx >= 0 && yy >= 0 && xx < w && yy < h) { s += alfa[yy * w + xx]; n++; } }
            novo[y * w + x] = s / n;
          }
          alfa = novo;
        }
        return { w, h, dados, lab, alfa, origem };
      })();
      preparadas.set(url, tarefa);
      tarefa.catch(() => preparadas.delete(url));
      return tarefa;
    }

    /** Foto com a peça na cor pedida (dataURL) */
    async function pintar(url, hex) {
      const chave = url + '|' + hex;
      if (prontas.has(chave)) return prontas.get(chave);
      const { w, h, dados, lab, alfa, origem } = await preparar(url);
      const alvo = hexParaLab(hex);
      const saida = new ImageData(new Uint8ClampedArray(dados.data), w, h);
      const px = saida.data;
      // Peça escura → cor clara: realça um pouco as dobras para não "chapar"
      const contraste = alvo[0] > 60 && origem[0] < 45 ? 1.25 : 1;
      for (let k = 0; k < w * h; k++) {
        const m = alfa[k];
        if (m <= 0.01) continue;
        const L = Math.max(0, Math.min(100, alvo[0] + (lab[k * 3] - origem[0]) * contraste));
        const a = alvo[1] + (lab[k * 3 + 1] - origem[1]) * 0.35;
        const b = alvo[2] + (lab[k * 3 + 2] - origem[2]) * 0.35;
        const [r, g, bl] = labParaRgb(L, a, b);
        const i = k * 4;
        px[i] = px[i] * (1 - m) + r * m;
        px[i + 1] = px[i + 1] * (1 - m) + g * m;
        px[i + 2] = px[i + 2] * (1 - m) + bl * m;
      }
      const tela = document.createElement('canvas'); tela.width = w; tela.height = h;
      tela.getContext('2d').putImageData(saida, 0, 0);
      const resultado = tela.toDataURL('image/jpeg', 0.9);
      prontas.set(chave, resultado);
      return resultado;
    }

    /** Qual das cores da peça é a da foto original */
    async function corDaFoto(url, cores) {
      const { origem } = await preparar(url);
      let melhor = null, menor = Infinity;
      cores.forEach(([nome, hex]) => { if (!hex) return; const d = distancia(hexParaLab(hex), origem); if (d < menor) { menor = d; melhor = nome; } });
      return melhor;
    }
    return { pintar, corDaFoto, preparar };
  })();

  /** Mostra a foto da peça na cor escolhida (ou a original) */
  let pedidoFoto = 0;
  async function mostrarCorNaFoto() {
    const p = aberta;
    if (!p || !p.foto) return;
    const img = $('p-foto').querySelector('img');
    const selo = $('p-cor-ilustrativa');
    if (!img) return;
    // A cor tem foto própria: mostra a foto real (não precisa pintar)
    const trilhoG = $('galeria-trilho');
    if (trilhoG && trilhoG.scrollLeft > 0) trilhoG.scrollTo({ left: 0, behavior: 'smooth' });
    const fotoDaCor = p.fotosCores && escolha.c && p.fotosCores[escolha.c];
    if (fotoDaCor) { pedidoFoto++; img.src = foto(fotoDaCor, 1100); selo.hidden = true; $('p-foto').classList.remove('pintando'); return; }
    if (p.recolor === false) { img.src = foto(p.foto, 1100); selo.hidden = true; return; }
    const url = foto(p.foto, 900);
    const cores = coresDe(p).filter(([, h]) => h);
    const meu = ++pedidoFoto;
    try {
      const original = await Recolor.corDaFoto(url, cores);
      if (meu !== pedidoFoto) return;
      const hex = (cores.find(([c]) => c === escolha.c) || [])[1];
      if (!escolha.c || !hex || escolha.c === original) {
        img.src = foto(p.foto, 1100); selo.hidden = true; return;
      }
      $('p-foto').classList.add('pintando');
      const nova = await Recolor.pintar(url, hex);
      if (meu !== pedidoFoto) return;
      img.src = nova;
      selo.hidden = false;
    } catch (e) {
      selo.hidden = true;   // foto sem permissão ou sem peça clara no centro: fica a original
    } finally {
      if (meu === pedidoFoto) $('p-foto').classList.remove('pintando');
    }
  }

  /* ---------- Galeria de fotos da peça (deslizar) + zoom ---------- */
  function galeriaHtml(p) {
    const fotos = [p.foto, ...(p.fotosExtras || [])].filter(Boolean);
    return `<div class="galeria-trilho" id="galeria-trilho">${fotos.map((f, i) => `<figure class="galeria-slide"><img src="${esc(foto(f, 1100))}" alt="${esc(p.nome)} — foto ${i + 1}" ${i ? 'loading="lazy"' : ''}></figure>`).join('')}</div>
      <span class="cor-ilustrativa" id="p-cor-ilustrativa" hidden>Cor ilustrativa</span>
      ${fotos.length > 1 ? `
        <button type="button" class="galeria-seta ant" data-galeria="-1" aria-label="Foto anterior">‹</button>
        <button type="button" class="galeria-seta prox" data-galeria="1" aria-label="Próxima foto">›</button>
        ${fotos.length > 8
          ? `<div class="galeria-contador" id="galeria-contador"><b>1</b> / ${fotos.length}</div>`
          : `<div class="galeria-pontos" id="galeria-pontos">${fotos.map((_, i) => `<span class="${i ? '' : 'ativo'}"></span>`).join('')}</div>`}` : ''}
      <span class="galeria-lupa" aria-hidden="true">⤢</span>
      <button type="button" class="foto-baixar" id="galeria-baixar" aria-label="Baixar foto" title="Baixar foto"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg></button>`;
  }
  function ligarGaleria() {
    const trilho = $('galeria-trilho');
    const pontos = $('galeria-pontos');
    const atual = () => Math.round(trilho.scrollLeft / trilho.clientWidth);
    const contador = $('galeria-contador');
    trilho.addEventListener('scroll', () => {
      const i = atual();
      if (contador) contador.querySelector('b').textContent = i + 1;
      if (!pontos) return;
      pontos.querySelectorAll('span').forEach((s, k) => s.classList.toggle('ativo', k === i));
    }, { passive: true });
    $('p-foto').querySelectorAll('[data-galeria]').forEach((b) => b.addEventListener('click', (e) => {
      e.stopPropagation();
      trilho.scrollTo({ left: (atual() + Number(b.dataset.galeria)) * trilho.clientWidth, behavior: 'smooth' });
    }));
    trilho.addEventListener('click', (e) => { const img = e.target.closest('img'); if (img) abrirZoom(img.src); });
    $('galeria-baixar').addEventListener('click', (e) => {
      e.stopPropagation();
      const i = atual();
      const img = trilho.querySelectorAll('img')[i];
      if (img) baixarFoto(img.src, i + 1);
    });
  }
  /* ---------- Baixar foto (qualquer visitante) ---------- */
  // Cloudinary: tira os recortes do catálogo e pede o arquivo original em JPG, como download.
  // Foto pintada na cor escolhida (data:) baixa como está; outra origem: tenta baixar, senão abre.
  async function baixarFoto(src, n) {
    if (!src) return;
    const base = String((aberta && aberta.nome) || 'foto').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50) || 'foto';
    const nome = n ? `${base}-${n}` : base;
    const clicar = (href, download) => {
      const a = document.createElement('a');
      a.href = href;
      if (download) a.download = download;
      a.rel = 'noopener';
      document.body.appendChild(a); a.click(); a.remove();
    };
    if (src.startsWith('data:')) return clicar(src, nome + (src.startsWith('data:image/png') ? '.png' : '.jpg'));
    if (src.includes('/image/upload/')) {
      const anexo = `/image/upload/fl_attachment:${nome}/f_jpg,q_auto:best/`;
      const comVersao = /\/image\/upload\/(?:[^/]+\/)*?(v\d+\/)/;
      const url = comVersao.test(src)
        ? src.replace(comVersao, anexo + '$1')
        : src.replace(/\/image\/upload\/(f_auto,q_auto\/)?/, anexo);
      return clicar(url);
    }
    try {
      const blob = await (await fetch(src)).blob();
      const link = URL.createObjectURL(blob);
      clicar(link, nome + '.' + ((blob.type.split('/')[1] || 'jpg').replace('jpeg', 'jpg')));
      setTimeout(() => URL.revokeObjectURL(link), 5000);
    } catch (e) {
      window.open(src, '_blank', 'noopener');
    }
  }

  function abrirZoom(src) {
    const area = $('zoom-area');
    area.classList.remove('ampliada');
    $('zoom-img').src = src.startsWith('data:') ? src : src.replace(/,w_\d+\//, ',w_1800/');
    $('zoom').hidden = false;
    history.pushState({ camada: 'zoom' }, '');
  }
  let ignorarVoltar = false;   // o "voltar" disparado pelo próprio zoom não fecha a peça
  function fecharZoom(voltar = true) {
    if ($('zoom').hidden) return false;
    $('zoom').hidden = true;
    if (voltar && history.state && history.state.camada === 'zoom') { ignorarVoltar = true; history.back(); }
    return true;
  }
  // Toque duplo (ou clique) aproxima no ponto tocado; arrastar/rolar para passear
  (() => {
    const area = $('zoom-area');
    let ultimoToque = 0;
    const alternar = (x, y) => {
      const r = area.getBoundingClientRect();
      const fx = (x - r.left + area.scrollLeft) / area.scrollWidth, fy = (y - r.top + area.scrollTop) / area.scrollHeight;
      area.classList.toggle('ampliada');
      if (area.classList.contains('ampliada')) {
        area.scrollLeft = fx * area.scrollWidth - r.width / 2;
        area.scrollTop = fy * area.scrollHeight - r.height / 2;
      }
    };
    area.addEventListener('click', (e) => { if (window.matchMedia('(hover: hover)').matches) alternar(e.clientX, e.clientY); });
    area.addEventListener('touchend', (e) => {
      const agora = Date.now();
      if (agora - ultimoToque < 300 && e.changedTouches[0]) { e.preventDefault(); alternar(e.changedTouches[0].clientX, e.changedTouches[0].clientY); }
      ultimoToque = agora;
    });
    $('zoom-fechar').addEventListener('click', () => fecharZoom());
    $('zoom-baixar').addEventListener('click', () => {
      const trilho = $('galeria-trilho');
      const i = trilho ? Math.round(trilho.scrollLeft / trilho.clientWidth) + 1 : 0;
      baixarFoto($('zoom-img').src, i);
    });
  })();

  /* ---------- Peça (escolher cor, tamanho e quantidade) ---------- */
  function abrirPeca(id, trocar = false) {
    aberta = acharPeca(id);
    if (!aberta) return;
    const p = aberta;
    const cores = coresDe(p);
    const tams = tamanhosDe(p);
    escolha = { c: cores.length === 1 ? cores[0][0] : '', t: tams.length === 1 ? tams[0] : '', qtd: 1 };
    // Esgotada: mostra o aviso e o "avise-me" no lugar do botão da sacola
    const fora = esgotada(p);
    $('p-adicionar').hidden = fora;
    $('p-avise').hidden = !fora || !cat.whatsapp;
    if (fora && cat.whatsapp) $('p-avise').href = linkWhats(`Olá! Vi no catálogo a peça *${p.nome}*, que está esgotada. Vai chegar de novo? Pode me avisar? 😊`);
    $('p-foto').classList.toggle('vazia', !p.foto);
    $('p-foto').innerHTML = p.foto ? galeriaHtml(p) : posterHtml(p, true);
    if (p.foto) ligarGaleria();
    pedidoFoto++;
    if (p.foto && p.recolor !== false && coresDe(p).filter(([, h]) => h).length > 1) Recolor.preparar(foto(p.foto, 900)).catch(() => {});
    $('p-cat').textContent = [p.categoria, p.marca].filter(Boolean).join(' · ');
    $('p-nome').textContent = p.nome;
    $('p-preco').innerHTML = precoHtml(p);
    $('p-desc').hidden = !p.descricao;
    $('p-desc').textContent = p.descricao || '';
    $('p-cores-bloco').hidden = !cores.length;
    $('p-aviso').textContent = '';
    desenharEscolha();
    mostrarCorNaFoto();
    marcarFavoritoPeca();
    $('p-share-menu').hidden = true; $('p-compartilhar').setAttribute('aria-expanded', 'false');
    desenharLook(p);
    abrirCamada('camada-peca');
    document.querySelector('.folha.peca').scrollTop = 0;
    const info = document.querySelector('.peca-info'); if (info) info.scrollTop = 0;
    if (trocar) history.replaceState({ camada: 'peca' }, ''); else history.pushState({ camada: 'peca' }, '');
  }

  /* ---------- Favoritos (ficam guardados no celular da cliente) ---------- */
  function salvarFavoritos() {
    try { localStorage.setItem(CHAVE_FAV, JSON.stringify([...favoritos])); } catch (e) { /* ignora */ }
    const n = [...favoritos].filter((id) => acharPeca(id)).length;
    $('contador-fav').hidden = !n; $('contador-fav').textContent = n;
  }
  function alternarFavorito(id) {
    const tinha = favoritos.has(id);
    tinha ? favoritos.delete(id) : favoritos.add(id);
    salvarFavoritos();
    document.querySelectorAll(`[data-fav="${CSS.escape(id)}"]`).forEach((el) => el.setAttribute('aria-pressed', String(!tinha)));
    if (aberta && aberta.id === id) marcarFavoritoPeca();
    desenharCategorias();
    if (soFavoritos) desenharGrade();
    aviso(tinha ? 'Removida dos favoritos' : 'Salva nos favoritos ♥');
  }
  function marcarFavoritoPeca() {
    const sim = favoritos.has(aberta.id);
    $('p-fav').setAttribute('aria-pressed', String(sim));
    $('p-fav').querySelector('span').textContent = sim ? 'Nos favoritos' : 'Favoritar';
  }
  $('p-fav').addEventListener('click', () => aberta && alternarFavorito(aberta.id));
  $('btn-favs').addEventListener('click', () => {
    if (!favoritos.size) return aviso('Toque no ♡ das peças que você gostar para salvar aqui.');
    soFavoritos = true; categoria = ''; desenharCategorias(); desenharGrade();
    $('colecao').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  /* ---------- Compartilhar a peça (link que abre direto nela) ---------- */
  function linkDaPeca(p) {
    const u = new URL(location.href);
    u.searchParams.delete('previa');
    u.searchParams.set('peca', p.id);
    u.hash = '';
    return u.toString();
  }
  function textoDaPeca(p) {
    const preco = precoDe(p);
    return `${p.nome}${preco !== null ? ' — ' + moeda(preco) : ''} · ${cat.nome}`;
  }
  $('p-compartilhar').addEventListener('click', async () => {
    const p = aberta; if (!p) return;
    const url = linkDaPeca(p);
    // Celular: abre o compartilhar do sistema (WhatsApp, Instagram, Direct…)
    if (navigator.share && window.matchMedia('(pointer: coarse)').matches) {
      try { await navigator.share({ title: p.nome, text: textoDaPeca(p), url }); } catch (e) { /* cancelou */ }
      return;
    }
    const menu = $('p-share-menu');
    menu.hidden = !menu.hidden;
    $('p-compartilhar').setAttribute('aria-expanded', String(!menu.hidden));
    $('p-share-whats').href = `https://wa.me/?text=${encodeURIComponent(textoDaPeca(p) + '\n' + url)}`;
  });
  $('p-share-copiar').addEventListener('click', async () => {
    const url = linkDaPeca(aberta);
    try { await navigator.clipboard.writeText(url); aviso('Link copiado! É só colar onde quiser.'); } catch (e) { aviso(url); }
    $('p-share-menu').hidden = true; $('p-compartilhar').setAttribute('aria-expanded', 'false');
  });
  $('p-share-whats').addEventListener('click', () => { $('p-share-menu').hidden = true; $('p-compartilhar').setAttribute('aria-expanded', 'false'); });

  /* ---------- Complete o look: peças de outras categorias que combinam ---------- */
  function desenharLook(p) {
    const minhasCores = new Set(coresDe(p).map(([c]) => normalizar(c)));
    const neutras = ['preto', 'branco', 'off-white', 'cinza', 'cinza mescla', 'bege', 'areia', 'jeans'];
    const pontos = (o) => {
      let s = 0;
      if (o.categoria && o.categoria !== p.categoria) s += 4;
      if (o.marca && o.marca === p.marca) s += 1;
      if (coresDe(o).some(([c]) => minhasCores.has(normalizar(c)) || neutras.includes(normalizar(c)))) s += 2;
      if (o.foto) s += 1;
      if (o.novo) s += 0.5;
      return s;
    };
    // Varia um pouco a cada peça, mas sempre igual para a mesma peça
    const semente = [...p.id].reduce((a, ch) => a + ch.charCodeAt(0), 0);
    const lista = cat.produtos
      .filter((o) => o.id !== p.id && !esgotada(o))
      .map((o, i) => ({ o, s: pontos(o) + (((semente * 31 + i * 17) % 10) / 20) }))
      .sort((a, b) => b.s - a.s);
    const escolhidas = [];
    const usadas = new Set();
    for (const { o } of lista) {   // no máximo 1 peça por categoria
      if (escolhidas.length >= 4) break;
      if (o.categoria === p.categoria || usadas.has(o.categoria)) continue;
      escolhidas.push(o); usadas.add(o.categoria);
    }
    for (const { o } of lista) { if (escolhidas.length >= 4) break; if (!escolhidas.includes(o)) escolhidas.push(o); }
    $('p-look').hidden = escolhidas.length < 2;
    $('p-look-grade').innerHTML = escolhidas.map((o) => `
      <button type="button" class="look-item" data-look="${esc(o.id)}">
        <span class="look-foto">${o.foto ? `<img src="${esc(foto(o.foto, 300))}" alt="" loading="lazy">` : posterHtml(o)}</span>
        <span class="look-nome">${esc(o.nome)}</span>
        <span class="look-preco">${precoDe(o) === null ? 'Consulte' : moeda(precoDe(o))}</span>
      </button>`).join('');
    $('p-look-grade').querySelectorAll('[data-look]').forEach((b) => b.addEventListener('click', () => abrirPeca(b.dataset.look, true)));
  }
  function maxDisponivel() {
    const p = aberta;
    const v = variacao(p, escolha.c, escolha.t);
    if (!v) return 10;
    const naSacola = sacola.filter((i) => i.id === p.id && i.c === v.c && i.t === v.t).reduce((s, i) => s + i.qtd, 0);
    return Math.max(0, qtdDe(v) - naSacola);
  }
  function desenharEscolha() {
    const p = aberta;
    const cores = coresDe(p);
    const existe = (c, t) => p.variacoes.some((v) => qtdDe(v) > 0 && (!c || v.c === c) && (!t || v.t === t));
    $('p-cor-escolhida').textContent = escolha.c || '';
    $('p-cores').innerHTML = cores.map(([c, h]) => h
      ? `<button type="button" data-cor="${esc(c)}" aria-pressed="${escolha.c === c}" title="${esc(c)}" aria-label="${esc(c)}" ${existe(c, escolha.t) ? '' : 'disabled'}><span style="background:${esc(h)}"></span></button>`
      : `<button type="button" class="texto" data-cor="${esc(c)}" aria-pressed="${escolha.c === c}" ${existe(c, escolha.t) ? '' : 'disabled'}>${esc(c)}</button>`).join('');
    $('p-tamanhos').innerHTML = tamanhosDe(p).map((t) => `<button type="button" data-tam="${esc(t)}" aria-pressed="${escolha.t === t}" ${existe(escolha.c, t) ? '' : 'disabled'}>${esc(t)}</button>`).join('');
    $('p-cores').querySelectorAll('[data-cor]').forEach((b) => b.addEventListener('click', () => {
      escolha.c = b.dataset.cor; if (!existe(escolha.c, escolha.t)) escolha.t = ''; escolha.qtd = 1; $('p-aviso').textContent = ''; desenharEscolha(); mostrarCorNaFoto();
    }));
    $('p-tamanhos').querySelectorAll('[data-tam]').forEach((b) => b.addEventListener('click', () => {
      escolha.t = b.dataset.tam; if (!existe(escolha.c, escolha.t)) escolha.c = ''; escolha.qtd = 1; $('p-aviso').textContent = ''; desenharEscolha();
    }));
    escolha.qtd = Math.max(1, Math.min(escolha.qtd, maxDisponivel() || 1));
    $('p-qtd').textContent = escolha.qtd;
    // Quantas peças tem (da cor/tamanho escolhidos, ou da peça toda)
    const v = variacao(p, escolha.c, escolha.t);
    const precisaEscolher = (coresDe(p).length && !escolha.c) || (tamanhosDe(p).length && !escolha.t);
    const n = v && !precisaEscolher ? qtdDe(v) : estoqueDe(p);
    const el = $('p-estoque');
    el.className = 'estoque-info' + (n <= 0 ? ' fora' : n <= ESTOQUE_BAIXO ? ' poucas' : '');
    el.textContent = n <= 0 ? (v && !precisaEscolher ? 'Esgotado nesta cor/tamanho' : 'Peça esgotada no momento')
      : n > ESTOQUE_BAIXO ? ''
      : v && !precisaEscolher ? (n === 1 ? 'Resta apenas 1 neste tamanho' : `Restam apenas ${n} neste tamanho`)
      : (n === 1 ? 'Resta apenas 1' : `Restam apenas ${n}`);
    el.hidden = !el.textContent;
  }
  $('p-menos').addEventListener('click', () => { escolha.qtd = Math.max(1, escolha.qtd - 1); $('p-qtd').textContent = escolha.qtd; });
  $('p-mais').addEventListener('click', () => {
    if (escolha.qtd + 1 > maxDisponivel()) { $('p-aviso').textContent = 'Essa é a quantidade disponível.'; return; }
    escolha.qtd++; $('p-qtd').textContent = escolha.qtd;
  });
  $('p-adicionar').addEventListener('click', () => {
    const p = aberta;
    const cores = coresDe(p);
    if (cores.length && !escolha.c) { $('p-aviso').textContent = 'Escolha a cor.'; return; }
    if (tamanhosDe(p).length && !escolha.t) { $('p-aviso').textContent = 'Escolha o tamanho.'; return; }
    if (!variacao(p, escolha.c, escolha.t) || qtdDe(variacao(p, escolha.c, escolha.t)) <= 0) { $('p-aviso').textContent = 'Essa combinação está esgotada.'; return; }
    if (maxDisponivel() < escolha.qtd) { $('p-aviso').textContent = 'Você já colocou na sacola tudo o que temos dessa peça.'; return; }
    const ja = sacola.find((i) => i.id === p.id && i.c === escolha.c && i.t === escolha.t);
    if (ja) ja.qtd += escolha.qtd; else sacola.push({ id: p.id, c: escolha.c, t: escolha.t, qtd: escolha.qtd });
    salvarSacola();
    fecharCamadas(true);
    const cont = $('contador'); cont.classList.remove('pulo'); void cont.offsetWidth; cont.classList.add('pulo');
    aviso('Adicionado à sacola ✓');
  });

  /* ---------- Sacola ---------- */
  function lerSacola() {
    try { sacola = JSON.parse(localStorage.getItem(CHAVE_SACOLA) || '[]'); } catch (e) { sacola = []; }
    // Tira o que saiu do catálogo (esgotou) e ajusta ao disponível
    sacola = sacola.filter((i) => { const p = acharPeca(i.id); const v = p && variacao(p, i.c, i.t); if (v) i.qtd = Math.min(i.qtd, qtdDe(v)); return !!v && i.qtd > 0; });
  }
  function salvarSacola() {
    try { localStorage.setItem(CHAVE_SACOLA, JSON.stringify(sacola)); } catch (e) { /* ignora */ }
    atualizarContadores();
    if (!$('camada-sacola').hidden) desenharSacola();
  }
  const totalSacola = () => sacola.reduce((s, i) => s + (precoDe(acharPeca(i.id)) || 0) * i.qtd, 0);
  const pecasSacola = () => sacola.reduce((s, i) => s + i.qtd, 0);
  const dinheiro = (v) => Math.round(v * 100) / 100;
  function descontoCupom(sub = totalSacola()) {
    if (!cupom || sub <= 0) return 0;
    if (cupom.minimo && sub < cupom.minimo) return 0;
    const d = cupom.tipo === 'percentual' ? sub * Math.min(100, cupom.valor) / 100 : cupom.valor;
    return dinheiro(Math.min(sub, Math.max(0, d)));
  }
  const totalFinal = () => dinheiro(totalSacola() - descontoCupom());
  function atualizarContadores() {
    const n = pecasSacola();
    $('contador').hidden = !n; $('contador').textContent = n;
    $('barra-sacola').hidden = !n || !$('camada-sacola').hidden || !$('camada-peca').hidden;
    $('barra-qtd').textContent = `${n} peça${n === 1 ? '' : 's'}`;
    $('barra-total').textContent = moeda(totalFinal());
  }
  function desenharSacola() {
    const el = $('s-itens');
    $('s-fim').hidden = !sacola.length;
    if (!sacola.length) {
      el.innerHTML = '<div class="sacola-vazia"><p>Sua sacola está vazia</p>Escolha uma peça e toque em “Adicionar à sacola”.</div>';
      return;
    }
    el.innerHTML = sacola.map((i, idx) => {
      const p = acharPeca(i.id);
      const preco = precoDe(p);
      return `<div class="item">
        <div class="item-foto">${p.foto ? `<img src="${esc(foto((p.fotosCores && p.fotosCores[i.c]) || p.foto, 200))}" alt="">` : ICONE_CABIDE}</div>
        <div>
          <div class="item-nome">${esc(p.nome)}</div>
          <div class="item-var">${[i.c, i.t && `Tam. ${i.t}`].filter(Boolean).map(esc).join(' · ')}</div>
          <div class="qtd"><button type="button" data-menos="${idx}" aria-label="Menos">−</button><span>${i.qtd}</span><button type="button" data-mais="${idx}" aria-label="Mais">+</button></div>
        </div>
        <div class="item-dir"><strong>${preco === null ? '—' : moeda(preco * i.qtd)}</strong><button type="button" class="remover" data-remover="${idx}">Remover</button></div>
      </div>`;
    }).join('');
    desenharCupom();
    $('s-total').textContent = sacola.some((i) => precoDe(acharPeca(i.id)) === null) ? `${moeda(totalFinal())} + a consultar` : moeda(totalFinal());
    el.querySelectorAll('[data-menos]').forEach((b) => b.addEventListener('click', () => { const i = sacola[b.dataset.menos]; i.qtd--; if (i.qtd <= 0) sacola.splice(b.dataset.menos, 1); salvarSacola(); }));
    el.querySelectorAll('[data-mais]').forEach((b) => b.addEventListener('click', () => {
      const i = sacola[b.dataset.mais]; const v = variacao(acharPeca(i.id), i.c, i.t);
      if (i.qtd + 1 > qtdDe(v)) return aviso('Essa é a quantidade disponível.');
      i.qtd++; salvarSacola();
    }));
    el.querySelectorAll('[data-remover]').forEach((b) => b.addEventListener('click', () => { sacola.splice(b.dataset.remover, 1); salvarSacola(); }));
  }
  function abrirSacola() {
    desenharSacola();
    etapaSacola('itens');
    abrirCamada('camada-sacola');
    history.pushState({ camada: 'sacola' }, '');
  }

  /* ---------- Cupom de desconto ---------- */
  const normalizarCupom = (t) => String(t || '').trim().toUpperCase().replace(/\s+/g, '');
  async function hashCupom(codigo) {
    const dados = new TextEncoder().encode(`cupom:${normalizarCupom(codigo)}`);
    const h = await crypto.subtle.digest('SHA-256', dados);
    return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  const hojeLocal = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  async function acharCupom(codigo) {
    if (!codigo || !(cat.cupons || []).length || !window.crypto || !crypto.subtle) return null;
    const h = await hashCupom(codigo);
    const c = cat.cupons.find((x) => x.h === h);
    if (!c || (c.ate && c.ate < hojeLocal())) return null;
    return { codigo: normalizarCupom(codigo), tipo: c.tipo === 'valor' ? 'valor' : 'percentual', valor: Number(c.valor) || 0, minimo: Number(c.minimo) || 0 };
  }
  function desenharCupom() {
    const tem = (cat.cupons || []).length && cat.mostrarPrecos !== false;
    $('s-cupom').hidden = !tem;
    const sub = totalSacola();
    const d = descontoCupom(sub);
    $('cupom-ok').hidden = !cupom;
    $('cupom-abrir').hidden = !!cupom || !$('cupom-campo').hidden;
    if (cupom) {
      $('cupom-nome').textContent = cupom.codigo;
      $('cupom-msg').textContent = cupom.minimo && sub < cupom.minimo ? `Vale para compras a partir de ${moeda(cupom.minimo)}. Faltam ${moeda(cupom.minimo - sub)}.` : '';
    }
    $('s-sub-bloco').hidden = !d; $('s-desc-bloco').hidden = !d;
    $('s-subtotal').textContent = moeda(sub);
    $('s-desconto').textContent = '−' + moeda(d);
    $('s-desc-rotulo').textContent = cupom ? `Cupom ${cupom.codigo}${cupom.tipo === 'percentual' ? ` (${String(cupom.valor).replace('.', ',')}%)` : ''}` : 'Desconto';
  }
  $('cupom-abrir').addEventListener('click', () => { $('cupom-campo').hidden = false; $('cupom-abrir').hidden = true; $('cupom-codigo').focus(); });
  async function aplicarCupom() {
    const codigo = $('cupom-codigo').value;
    if (!normalizarCupom(codigo)) { $('cupom-msg').textContent = 'Digite o código do cupom.'; return; }
    $('cupom-aplicar').disabled = true;
    try {
      const c = await acharCupom(codigo);
      if (!c) { $('cupom-msg').textContent = 'Cupom inválido ou vencido.'; return; }
      cupom = c;
      try { localStorage.setItem(CHAVE_CUPOM, c.codigo); } catch (e) { /* ignora */ }
      $('cupom-campo').hidden = true; $('cupom-codigo').value = '';
      salvarSacola();
      desenharSacola();
      aviso(`Cupom ${c.codigo} aplicado ✓`);
    } finally { $('cupom-aplicar').disabled = false; }
  }
  $('cupom-aplicar').addEventListener('click', aplicarCupom);
  $('cupom-codigo').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); aplicarCupom(); } });
  $('cupom-codigo').addEventListener('input', () => { $('cupom-msg').textContent = ''; });
  $('cupom-tirar').addEventListener('click', () => {
    cupom = null;
    try { localStorage.removeItem(CHAVE_CUPOM); } catch (e) { /* ignora */ }
    $('cupom-msg').textContent = '';
    salvarSacola(); desenharSacola();
  });

  /* ---------- Pedido online (cai na aba "Pedidos online" do sistema) ---------- */
  function codigoPedido() {
    const letras = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let c = 'P';
    for (let i = 0; i < 5; i++) c += letras[Math.floor(Math.random() * letras.length)];
    return c;
  }
  function gravarPedido(pedido) {
    const cfg = window.FIREBASE_CONFIG;
    if (cfg && cfg.apiKey && lojaId && window.firebase) {
      const ref = firebase.firestore().collection('lojas').doc(lojaId).collection('pedidos').doc(pedido.id);
      return ref.set(pedido).catch((e) => {
        if (!pedido.cupom) throw e;
        const simples = { ...pedido };
        delete simples.cupom; delete simples.subtotal;
        simples.obs = `Cupom ${pedido.cupom.codigo} (−${moeda(pedido.cupom.desconto)})${pedido.obs ? ' · ' + pedido.obs : ''}`.slice(0, 200);
        return ref.set(simples);
      });
    }
    // Teste no computador (sem nuvem): grava no banco local do sistema
    try {
      const chave = 'gestaoloja:db:v1';
      const banco = JSON.parse(localStorage.getItem(chave) || 'null');
      if (banco) { banco.pedidos = [...(banco.pedidos || []), pedido]; localStorage.setItem(chave, JSON.stringify(banco)); }
    } catch (e) { /* ignora */ }
    return Promise.resolve();
  }

  /* ---------- Finalizar: etapa 2 (dados) e as duas formas de enviar ---------- */
  function etapaSacola(etapa) {
    const dados = etapa === 'dados';
    $('s-itens').hidden = dados;
    $('s-fim').hidden = dados || !sacola.length;
    $('form-pedido').hidden = !dados;
    $('s-voltar').hidden = !dados;
    $('s-titulo').textContent = dados ? 'Finalizar pedido' : 'Sua sacola';
    if (dados) {
      const n = pecasSacola();
      $('s-resumo').textContent = `${n} peça${n === 1 ? '' : 's'}`;
      $('s-resumo-total').textContent = $('s-total').textContent;
      $('btn-enviar-whats').hidden = !cat.whatsapp;
      document.querySelector('#form-pedido .ou').hidden = !cat.whatsapp;
      $('btn-enviar-whats').nextElementSibling.hidden = !cat.whatsapp;
    }
    document.querySelector('.folha.sacola').scrollTop = 0;
  }
  $('btn-continuar').addEventListener('click', () => { if (sacola.length) etapaSacola('dados'); });
  $('s-voltar').addEventListener('click', () => etapaSacola('itens'));
  document.querySelectorAll('input[name=entrega]').forEach((r) => r.addEventListener('change', () => {
    $('f-endereco-bloco').hidden = document.querySelector('input[name=entrega]:checked').value !== 'entregar';
  }));
  ['f-nome', 'f-fone', 'f-cep', 'f-rua', 'f-numero', 'f-bairro', 'f-cidade', 'f-uf'].forEach((id) => $(id).addEventListener('input', () => $(id).classList.remove('erro')));

  /* ---------- Endereço: digita o CEP e o resto aparece sozinho ---------- */
  const CAMPOS_END = ['f-cep', 'f-rua', 'f-numero', 'f-compl', 'f-bairro', 'f-cidade', 'f-uf'];
  function montarEndereco() {
    const v = (id) => $(id).value.trim();
    const cep = digitos(v('f-cep'));
    const linha1 = [v('f-rua'), v('f-numero')].filter(Boolean).join(', ') + (v('f-compl') ? ` - ${v('f-compl')}` : '');
    const cidade = [v('f-cidade'), v('f-uf').toUpperCase()].filter(Boolean).join('/');
    $('f-endereco').value = [linha1, v('f-bairro'), cidade, cep.length === 8 ? `CEP ${cep.slice(0, 5)}-${cep.slice(5)}` : ''].filter(Boolean).join(' — ').slice(0, 160);
  }
  CAMPOS_END.forEach((id) => $(id).addEventListener('input', montarEndereco));
  let ultimoCep = '';
  async function buscarCep() {
    const cep = digitos($('f-cep').value);
    const st = $('f-cep-status');
    if (cep.length !== 8) { st.textContent = ''; st.className = 'cep-status'; ultimoCep = ''; return; }
    if (cep === ultimoCep) return;
    ultimoCep = cep;
    st.textContent = 'Buscando endereço…'; st.className = 'cep-status';
    try {
      const resp = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
      const d = await resp.json();
      if (digitos($('f-cep').value) !== cep) return;          // digitou outro CEP enquanto buscava
      if (!resp.ok || d.erro) { st.textContent = 'CEP não encontrado. Confira o número ou preencha o endereço abaixo.'; st.className = 'cep-status erro'; return; }
      if (d.logradouro) $('f-rua').value = d.logradouro;
      if (d.bairro) $('f-bairro').value = d.bairro;
      $('f-cidade').value = d.localidade || '';
      $('f-uf').value = d.uf || '';
      st.textContent = `✓ ${[d.localidade, d.uf].filter(Boolean).join('/')}`; st.className = 'cep-status ok';
      ['f-rua', 'f-bairro', 'f-cidade', 'f-uf'].forEach((id) => $(id).classList.remove('erro'));
      montarEndereco();
      // CEP de rua: falta só o número. CEP da cidade toda: falta a rua.
      (d.logradouro ? $('f-numero') : $('f-rua')).focus();
    } catch (e) {
      st.textContent = 'Não deu para buscar o CEP agora. Preencha o endereço abaixo.'; st.className = 'cep-status erro';
      ultimoCep = '';
    }
  }
  $('f-cep').addEventListener('input', () => {
    const d = digitos($('f-cep').value).slice(0, 8);
    $('f-cep').value = d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
    buscarCep();
  });
  $('f-uf').addEventListener('input', () => { $('f-uf').value = $('f-uf').value.replace(/[^a-z]/gi, '').toUpperCase(); montarEndereco(); });
  $('form-pedido').addEventListener('submit', (ev) => ev.preventDefault());

  const digitos = (t) => String(t || '').replace(/\D/g, '');
  function marcarErro(id, texto) { $(id).classList.add('erro'); $(id).focus(); aviso(texto); return false; }

  /** Monta o pedido a partir da sacola e do formulário (ou devolve false se faltar algo) */
  function montarPedido(modo) {
    if (!sacola.length) return false;
    const nome = $('f-nome').value.trim();
    const fone = $('f-fone').value.trim();
    const entrega = cat.entrega === false ? 'retirar' : document.querySelector('input[name=entrega]:checked').value;
    const endereco = $('f-endereco').value.trim();
    const obs = $('f-obs').value.trim();
    if (!nome) return marcarErro('f-nome', 'Informe seu nome.');
    if (modo === 'loja' && digitos(fone).length < 10) return marcarErro('f-fone', 'Informe seu WhatsApp com DDD para a loja te chamar.');
    if (entrega === 'entregar') {
      if (digitos($('f-cep').value).length !== 8) return marcarErro('f-cep', 'Informe o CEP.');
      if (!$('f-rua').value.trim()) return marcarErro('f-rua', 'Informe a rua.');
      if (!$('f-numero').value.trim()) return marcarErro('f-numero', 'Informe o número (ou "s/n").');
      if (!$('f-bairro').value.trim()) return marcarErro('f-bairro', 'Informe o bairro.');
      if (!$('f-cidade').value.trim() || $('f-uf').value.trim().length !== 2) return marcarErro($('f-cidade').value.trim() ? 'f-uf' : 'f-cidade', 'Informe a cidade e o estado (UF).');
    }
    try { localStorage.setItem(CHAVE_CLIENTE, JSON.stringify({ nome, endereco, fone, end: Object.fromEntries(CAMPOS_END.map((id) => [id, $(id).value.trim()])) })); } catch (e) { /* ignora */ }
    const codigo = codigoPedido();
    return {
      id: 'ped' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      codigo, status: 'novo', origem: 'catalogo', criadoEm: new Date().toISOString(),
      cliente: { nome: nome.slice(0, 60), telefone: fone.slice(0, 20) },
      entrega, endereco: entrega === 'entregar' ? endereco.slice(0, 160) : '', obs: obs.slice(0, 140),
      itens: sacola.map((i) => {
        const p = acharPeca(i.id); const v = variacao(p, i.c, i.t) || {};
        return { produtoId: p.id, sku: v.s || '', nome: p.nome, cor: i.c || '', tamanho: i.t || '', qtd: i.qtd, preco: precoDe(p) || 0 };
      }),
      total: totalFinal(),
      ...(descontoCupom() > 0 ? { subtotal: dinheiro(totalSacola()), cupom: { codigo: cupom.codigo, desconto: descontoCupom() } } : {})
    };
  }

  function textoWhats(pedido) {
    const linhas = pedido.itens.map((i, n) => {
      const det = [i.cor, i.tamanho && `Tam. ${i.tamanho}`].filter(Boolean).join(' · ');
      return `${n + 1}. *${i.nome}*${det ? ` (${det})` : ''}\n    ${i.qtd} × ${i.preco ? moeda(i.preco) : 'a consultar'}${i.preco ? ` = ${moeda(i.preco * i.qtd)}` : ''}`;
    });
    return [
      'Olá! Quero fazer um pedido pelo catálogo 🛍️',
      `*Pedido #${pedido.codigo}*`,
      '',
      ...linhas,
      '',
      ...(pedido.cupom ? [`Subtotal: ${moeda(pedido.subtotal)}`, `Cupom ${pedido.cupom.codigo}: −${moeda(pedido.cupom.desconto)}`] : []),
      `*Total: ${moeda(pedido.total)}*${pedido.itens.some((i) => !i.preco) ? ' + itens a consultar' : ''}`,
      `Nome: ${pedido.cliente.nome}`,
      pedido.entrega === 'entregar' ? `Enviar para: ${pedido.endereco}` : 'Vou retirar na loja',
      pedido.obs ? `Obs.: ${pedido.obs}` : '',
      '',
      'Pode confirmar a disponibilidade? 😊'
    ].filter((l, i, arr) => l !== '' || arr[i - 1] !== '').join('\n');
  }

  function pedidoConcluido(pedido, modo) {
    cupom = null;
    try { localStorage.removeItem(CHAVE_CUPOM); } catch (e) { /* ignora */ }
    sacola = [];
    salvarSacola();
    $('f-obs').value = '';
    etapaSacola('itens');
    $('s-fim').hidden = true;
    const primeiroNome = esc(pedido.cliente.nome.split(' ')[0]);
    $('s-itens').innerHTML = modo === 'loja'
      ? `<div class="sacola-vazia pedido-ok"><p>Pedido #${esc(pedido.codigo)} enviado!</p>Obrigada, ${primeiroNome}! A loja já recebeu seu pedido e vai te chamar no WhatsApp <strong>${esc(pedido.cliente.telefone)}</strong> para confirmar e combinar o pagamento.</div>`
      : `<div class="sacola-vazia pedido-ok"><p>Pedido #${esc(pedido.codigo)} pronto!</p>Obrigada, ${primeiroNome}! Agora é só enviar a mensagem que abriu no WhatsApp. A loja confirma a disponibilidade e o pagamento com você.</div>`;
  }

  // 1) Enviar para a loja: grava no sistema e a loja chama a cliente
  $('btn-enviar-loja').addEventListener('click', async () => {
    const pedido = montarPedido('loja');
    if (!pedido) return;
    const botao = $('btn-enviar-loja');
    botao.disabled = true; botao.textContent = 'Enviando…';
    try {
      await gravarPedido(pedido);
      pedidoConcluido(pedido, 'loja');
    } catch (e) {
      console.warn('Pedido não foi gravado:', e);
      aviso(cat.whatsapp ? 'Não foi possível enviar agora. Tente pelo WhatsApp.' : 'Não foi possível enviar agora. Tente de novo.');
    } finally {
      botao.disabled = false; botao.textContent = 'Enviar pedido para a loja';
    }
  });

  // 2) Enviar pelo WhatsApp: grava no sistema e abre a conversa com o pedido escrito
  $('btn-enviar-whats').addEventListener('click', () => {
    if (!cat.whatsapp) return aviso('A loja ainda não informou o WhatsApp.');
    const pedido = montarPedido('whats');
    if (!pedido) return;
    gravarPedido(pedido).catch((e) => console.warn('Pedido não foi gravado no sistema:', e));
    window.open(linkWhats(textoWhats(pedido)), '_blank', 'noopener');
    pedidoConcluido(pedido, 'whats');
  });

  /* ---------- Camadas (abrir/fechar, botão voltar do celular) ---------- */
  function abrirCamada(id) {
    $(id).hidden = false;
    document.body.classList.add('travado');
    atualizarContadores();
  }
  function fecharCamadas(voltar = true) {
    const abertas = ['camada-peca', 'camada-sacola'].filter((id) => !$(id).hidden);
    if (!abertas.length) return;
    abertas.forEach((id) => { $(id).hidden = true; });
    document.body.classList.remove('travado');
    atualizarContadores();
    if (voltar && history.state && history.state.camada) history.back();
  }
  document.querySelectorAll('[data-fechar]').forEach((b) => b.addEventListener('click', () => fecharCamadas()));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !fecharZoom()) fecharCamadas(); });
  window.addEventListener('popstate', () => {
    if (ignorarVoltar) { ignorarVoltar = false; return; }
    if (!fecharZoom(false)) fecharCamadas(false);
  });
  $('btn-sacola').addEventListener('click', abrirSacola);
  $('barra-sacola').addEventListener('click', abrirSacola);
  $('btn-busca').addEventListener('click', () => { const b = $('topo-busca'); b.hidden = !b.hidden; if (!b.hidden) $('q').focus(); });
  $('q').addEventListener('input', () => { $('q-colecao').value = $('q').value; desenharGrade(); if ($('q').value) $('colecao').scrollIntoView({ behavior: 'smooth', block: 'start' }); });
  $('q-colecao').addEventListener('input', () => { $('q').value = $('q-colecao').value; $('q-limpar').hidden = !$('q-colecao').value; desenharGrade(); });
  $('q-limpar').addEventListener('click', () => { $('q-colecao').value = ''; $('q').value = ''; $('q-limpar').hidden = true; desenharGrade(); $('q-colecao').focus(); });
  $('ordem').addEventListener('change', desenharGrade);
  $('link-inicio').addEventListener('click', (e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
  // Topo: escuro e integrado enquanto está sobre a abertura; claro ao chegar nas peças
  function ajustarTopo() {
    const topo = $('topo'), hero = $('hero');
    topo.classList.toggle('rolou', window.scrollY > 10);
    const fimHero = hero.offsetTop + hero.offsetHeight - topo.offsetHeight;
    topo.classList.toggle('escuro', window.scrollY < fimHero);
  }
  window.addEventListener('scroll', ajustarTopo, { passive: true });
  window.addEventListener('resize', ajustarTopo);
  ajustarTopo();

  /* ---------- Início ---------- */
  /* ---------- Abertura de carregamento ---------- */
  const inicioAbertura = Date.now();
  function tirarAbertura() {
    const el = $('abertura');
    if (!el || el.classList.contains('saindo')) return;
    const espera = Math.max(0, 900 - (Date.now() - inicioAbertura));   // tempo mínimo para a logo aparecer
    setTimeout(() => {
      el.classList.add('saindo');
      document.body.classList.remove('carregando');                       // libera as animações do título
      setTimeout(() => el.remove(), 900);
    }, espera);
  }
  /** Espera a capa carregar (no máximo 2,5 s) para não aparecer a tela vazia */
  function quandoCapaPronta() {
    const capa = $('cine-capa');
    const img = capa && !capa.hidden ? capa.querySelector('img') : null;
    if (!img || (img.complete && img.naturalWidth)) return Promise.resolve();
    return Promise.race([new Promise((ok) => { img.addEventListener('load', ok, { once: true }); img.addEventListener('error', ok, { once: true }); }), new Promise((ok) => setTimeout(ok, 2500))]);
  }
  setTimeout(tirarAbertura, 8000);   // segurança: nunca fica presa na abertura

  carregar().then((dados) => {
    if (!dados || !dados.publicado) { $('estado').textContent = 'Este catálogo não está disponível no momento.'; tirarAbertura(); return; }
    cat = { ...dados, produtos: dados.produtos || [] };
    if (cat.entrega === false) $('f-entrega-bloco').hidden = true;
    try { const c = JSON.parse(localStorage.getItem(CHAVE_CLIENTE) || '{}'); $('f-nome').value = c.nome || ''; $('f-fone').value = c.fone || ''; if (c.end) { CAMPOS_END.forEach((id) => { $(id).value = c.end[id] || ''; }); ultimoCep = digitos(c.end['f-cep']); montarEndereco(); } else if (c.endereco) { $('f-rua').value = c.endereco.slice(0, 80); montarEndereco(); } } catch (e) { /* ignora */ }
    desenharMarca();
    aplicarTema(temaPrevia || cat.tema || {});
    desenharFundoCinema();
    desenharVitrines();
    desenharCategorias();
    desenharExtras();
    desenharGrade();
    lerSacola();
    favoritos = new Set([...favoritos].filter((id) => acharPeca(id)));
    salvarFavoritos();
    atualizarContadores();
    // Cupom que a cliente já tinha aplicado (confere de novo: pode ter vencido)
    try { const guardado = localStorage.getItem(CHAVE_CUPOM); if (guardado) acharCupom(guardado).then((c) => { cupom = c; if (!c) localStorage.removeItem(CHAVE_CUPOM); atualizarContadores(); }).catch(() => {}); } catch (e) { /* ignora */ }
    quandoCapaPronta().then(() => {
      tirarAbertura();
      // Link compartilhado de uma peça: abre direto nela
      const pecaLink = params.get('peca');
      if (pecaLink && acharPeca(pecaLink)) setTimeout(() => abrirPeca(pecaLink), 950);
    });
  }).catch((e) => {
    console.error(e);
    tirarAbertura();
    $('estado').textContent = 'Não foi possível abrir o catálogo. Confira a internet e tente de novo.';
  });
})();
