/* ==========================================================================
   cadastro.js — Tela genérica de cadastro (lista + formulário em modal)
   Usada por clientes.js e fornecedores.js para não duplicar código.

   Cadastro.iniciar({
     singular, plural, generoFeminino?, icone,
     listar(busca), salvar(dados), excluir(id),
     camposExtras: [{ nome, rotulo, placeholder, tipo }],
     colunas: [{ titulo, classe, render(item, extra) }],
     carregarExtra: async () => objeto usado pelas colunas
     // Opcionais (usados em Clientes):
     indicadores(todos, extra) → HTML dos cartões do topo (#indicadores)
     segmentos: [{ id, rotulo, filtro(item, extra) }] → chips com contagem (#segmentos)
     ordenacoes: [{ id, rotulo, comparar(a, b, extra) }] → select (#ordem)
     subtitulo(item, extra) → linha abaixo do nome
     acoesExtras(item, extra) → botões antes de "Editar"
     aoAbrir(item, extra, { editar }) → ficha ao clicar na linha
   })
   ========================================================================== */
// Provedores de e-mail mais usados (botões e sugestões do campo de e-mail)
const DOMINIOS_EMAIL = ['gmail.com', 'hotmail.com', 'outlook.com', 'icloud.com', 'yahoo.com.br'];
window.Cadastro = {
  iniciar(cfg) {
    App.aoIniciar(async () => {
      const POR_PAGINA = 8;
      let pagina = 1;
      let registros = [];   // resultado da busca
      let visiveis = [];    // depois do segmento e da ordenação
      let extra = {};
      let segmento = '';
      const elSegmentos = document.getElementById('segmentos');
      const elOrdem = document.getElementById('ordem');
      if (elOrdem && cfg.ordenacoes) {
        elOrdem.innerHTML = cfg.ordenacoes.map((o) => `<option value="${o.id}">${o.rotulo}</option>`).join('');
        elOrdem.addEventListener('change', () => { pagina = 1; desenhar(); });
      }

      const inputBusca = document.getElementById('busca');
      const cabecalho = document.getElementById('cabecalho');
      const corpo = document.getElementById('lista');
      const novo = cfg.generoFeminino ? 'Nova' : 'Novo';
      // Permissão de excluir (ex.: vendedor não exclui clientes)
      const podeExcluir = cfg.acaoExcluir ? App.pode(cfg.acaoExcluir) : true;

      // Cabeçalho da tabela a partir da configuração
      cabecalho.innerHTML = `<tr>
        <th>${cfg.singular}</th>
        ${cfg.colunas.map((c) => `<th class="${c.classe || ''}">${c.titulo}</th>`).join('')}
        <th class="col-acoes"><span class="sr-only">Ações</span></th>
      </tr>`;

      async function carregar() {
        [registros, extra] = await Promise.all([cfg.listar(inputBusca.value), cfg.carregarExtra ? cfg.carregarExtra() : {}]);
        if (cfg.indicadores && document.getElementById('indicadores')) {
          const todos = inputBusca.value ? await cfg.listar('') : registros;
          document.getElementById('indicadores').innerHTML = cfg.indicadores(todos, extra);
        }
        desenhar();
      }

      function desenharSegmentos() {
        if (!elSegmentos || !cfg.segmentos) return;
        const opcoes = [{ id: '', rotulo: 'Todos', filtro: () => true }, ...cfg.segmentos];
        elSegmentos.innerHTML = opcoes.map((o) => `
          <button type="button" class="chip" role="radio" data-segmento="${o.id}" aria-checked="${o.id === segmento}">
            ${o.ponto ? `<span class="ponto-status st-${o.ponto}"></span>` : ''}${o.rotulo}
            <span class="chip-contagem">${registros.filter((r) => o.filtro(r, extra)).length}</span>
          </button>`).join('');
        elSegmentos.querySelectorAll('[data-segmento]').forEach((b) => b.addEventListener('click', () => {
          segmento = b.dataset.segmento;
          pagina = 1;
          desenhar();
        }));
      }

      function desenhar() {
        const seg = (cfg.segmentos || []).find((o) => o.id === segmento);
        visiveis = seg ? registros.filter((r) => seg.filtro(r, extra)) : registros.slice();
        const ord = elOrdem && cfg.ordenacoes ? cfg.ordenacoes.find((o) => o.id === elOrdem.value) : null;
        if (ord) visiveis.sort((a, b) => ord.comparar(a, b, extra));
        desenharSegmentos();
        document.getElementById('contador').textContent = `${visiveis.length} ${visiveis.length === 1 ? cfg.singular.toLowerCase() : cfg.plural.toLowerCase()}`;
        const colspan = cfg.colunas.length + 2;

        if (!visiveis.length) {
          corpo.innerHTML = `<tr><td colspan="${colspan}">${inputBusca.value || segmento
            ? App.estadoVazio({ icone: 'search-x', titulo: `Nenhum ${cfg.singular.toLowerCase()} encontrado`, texto: 'Tente buscar por outro nome, documento ou telefone.' })
            : App.estadoVazio({ icone: cfg.icone, titulo: `Nenhum ${cfg.singular.toLowerCase()} cadastrado`, texto: `Cadastre o primeiro ${cfg.singular.toLowerCase()} para começar.`, acao: `<button type="button" class="btn btn-primario" data-novo>${novo} ${cfg.singular.toLowerCase()}</button>` })
          }</td></tr>`;
          corpo.querySelector('[data-novo]')?.addEventListener('click', () => abrirFormulario());
          document.getElementById('paginacao').innerHTML = '';
          App.icones();
          return;
        }

        const pag = App.paginar(visiveis, pagina, POR_PAGINA);
        pagina = pag.pagina;
        corpo.innerHTML = pag.itens.map((r) => `
          <tr class="${cfg.aoAbrir ? 'clicavel' : ''}" data-id="${r.id}">
            <td class="cel-principal">
              <div class="produto-cel">
                <div class="avatar" style="${corAvatar(r.nome)}">${App.escapeHtml(App.iniciais(r.nome))}</div>
                <div style="min-width:0">
                  <div class="titulo">${App.escapeHtml(r.nome)}</div>
                  <div class="sub">${cfg.subtitulo ? cfg.subtitulo(r, extra) : App.escapeHtml(r.email || 'Sem e-mail')}</div>
                </div>
              </div>
            </td>
            ${cfg.colunas.map((c) => `<td data-label="${c.titulo}" class="${c.classe || ''}">${c.render(r, extra)}</td>`).join('')}
            <td class="col-acoes">
              ${cfg.acoesExtras ? cfg.acoesExtras(r, extra) : ''}
              <button type="button" class="btn-icone" data-editar="${r.id}" aria-label="Editar ${App.escapeHtml(r.nome)}" title="Editar"><i data-lucide="pencil"></i></button>
              ${podeExcluir ? `<button type="button" class="btn-icone perigo" data-excluir="${r.id}" aria-label="Excluir ${App.escapeHtml(r.nome)}" title="Excluir"><i data-lucide="trash-2"></i></button>` : ''}
            </td>
          </tr>`).join('');

        corpo.querySelectorAll('[data-editar]').forEach((b) => b.addEventListener('click', () => abrirFormulario(registros.find((r) => r.id === b.dataset.editar))));
        corpo.querySelectorAll('[data-excluir]').forEach((b) => b.addEventListener('click', async () => {
          const r = registros.find((x) => x.id === b.dataset.excluir);
          const ok = await App.confirmar({ titulo: `Excluir ${cfg.singular.toLowerCase()}?`, mensagem: `"${r.nome}" será removido(a) do cadastro.`, textoConfirmar: 'Excluir', perigo: true });
          if (!ok) return;
          await cfg.excluir(r.id);
          App.toast(`${cfg.singular} excluído(a).`);
          carregar();
        }));

        // Ficha ao clicar na linha (fora dos botões e links)
        if (cfg.aoAbrir) corpo.querySelectorAll('tr[data-id]').forEach((tr) => tr.addEventListener('click', (e) => {
          if (e.target.closest('button, a')) return;
          const r = registros.find((x) => x.id === tr.dataset.id);
          cfg.aoAbrir(r, extra, { editar: () => abrirFormulario(r) });
        }));

        App.renderPaginacao(document.getElementById('paginacao'), {
          total: visiveis.length, pagina, porPagina: POR_PAGINA,
          aoMudar: (n) => { pagina = n; desenhar(); }
        });
        App.icones();
      }

      /** Cor suave e estável para o avatar (a partir do nome) */
      function corAvatar(nome) {
        const tons = [[238, 240, 255, 55, 48, 163], [236, 253, 243, 6, 118, 71], [255, 250, 235, 181, 71, 8], [255, 241, 243, 192, 16, 72], [239, 248, 255, 23, 92, 211], [245, 243, 255, 109, 40, 217]];
        const h = [...String(nome)].reduce((s, c) => (s * 31 + c.charCodeAt(0)) >>> 0, 7) % tons.length;
        const t = tons[h];
        return document.documentElement.dataset.tema === 'escuro' ? '' : `background:rgb(${t[0]},${t[1]},${t[2]});color:rgb(${t[3]},${t[4]},${t[5]})`;
      }

      /* ---------- Formulário em modal ---------- */
      function abrirFormulario(registro = null) {
        const r = registro || {};
        const v = (campo) => App.escapeHtml(r[campo] || '');
        const partes = r.enderecoPartes || (r.endereco ? { rua: r.endereco } : {});
        const pe = (campo) => App.escapeHtml(partes[campo] || '');
        const extras = (cfg.camposExtras || []).map((c) => `
          <div class="campo ${c.largo ? 'col-span-2' : ''}">
            <label for="cad-${c.nome}">${c.rotulo}</label>
            <input class="input" id="cad-${c.nome}" name="${c.nome}" type="${c.tipo || 'text'}" ${c.tipo === 'number' ? 'min="0" step="0.01"' : ''} placeholder="${c.placeholder || ''}" value="${v(c.nome)}" ${c.soDono && !(App.usuario && App.usuario.perfil === 'dono') ? 'readonly title="Só o dono altera"' : ''}>
            ${c.soDono && !(App.usuario && App.usuario.perfil === 'dono') ? '<span class="ajuda">Só o dono da loja altera este campo.</span>' : ''}
          </div>`).join('');

        const { el, fechar } = App.abrirModal({
          titulo: registro ? `Editar ${cfg.singular.toLowerCase()}` : `${novo} ${cfg.singular.toLowerCase()}`,
          tamanho: 'lg',
          corpo: `
            <form id="form-cadastro" class="form-grid" novalidate>
              <input type="hidden" name="registroId" value="${v('id')}">
              <div class="campo col-span-2">
                <label for="cad-nome">Nome ${cfg.rotuloNome ? `/ ${cfg.rotuloNome}` : ''} <span class="obrigatorio" aria-hidden="true">*</span></label>
                <input class="input" id="cad-nome" name="nome" required autocomplete="off" value="${v('nome')}">
              </div>
              <div class="campo">
                <label for="cad-documento">CPF / CNPJ</label>
                <input class="input" id="cad-documento" name="documento" inputmode="numeric" data-mascara="documento" placeholder="000.000.000-00" value="${v('documento')}">
              </div>
              <div class="campo">
                <label for="cad-telefone">Telefone</label>
                <input class="input" id="cad-telefone" name="telefone" type="tel" inputmode="tel" data-mascara="telefone" placeholder="(00) 00000-0000" value="${v('telefone')}">
              </div>
              <div class="campo">
                <label for="cad-email">E-mail <small class="texto-3">(opcional)</small></label>
                <input class="input" id="cad-email" name="email" type="email" inputmode="email" autocomplete="off" list="cad-email-sugestoes" placeholder="nome@gmail.com" value="${v('email')}">
                <datalist id="cad-email-sugestoes"></datalist>
                <div class="email-dominios" aria-label="Completar o e-mail">${DOMINIOS_EMAIL.map((d) => `<button type="button" data-dominio="${d}">@${d}</button>`).join('')}</div>
              </div>
              ${extras}
              <fieldset class="cad-endereco col-span-2">
                <legend>Endereço <small class="texto-3">(opcional)</small></legend>
                <div class="cad-end-grade">
                  <div class="campo cad-end-cep">
                    <label for="end-cep">CEP</label>
                    <input class="input" id="end-cep" inputmode="numeric" maxlength="9" placeholder="00000-000" autocomplete="off" value="${pe('cep')}">
                    <span class="ajuda" id="end-cep-status" aria-live="polite">Digite o CEP e o resto aparece sozinho.</span>
                  </div>
                  <div class="campo cad-end-rua">
                    <label for="end-rua">Rua</label>
                    <input class="input" id="end-rua" maxlength="80" placeholder="Nome da rua" value="${pe('rua')}">
                  </div>
                  <div class="campo cad-end-num">
                    <label for="end-numero">Número</label>
                    <input class="input" id="end-numero" maxlength="10" placeholder="Ex.: 87" value="${pe('numero')}">
                  </div>
                  <div class="campo cad-end-compl">
                    <label for="end-compl">Complemento</label>
                    <input class="input" id="end-compl" maxlength="40" placeholder="Apto, bloco, casa…" value="${pe('complemento')}">
                  </div>
                  <div class="campo cad-end-bairro">
                    <label for="end-bairro">Bairro</label>
                    <input class="input" id="end-bairro" maxlength="50" value="${pe('bairro')}">
                  </div>
                  <div class="campo cad-end-cidade">
                    <label for="end-cidade">Cidade</label>
                    <input class="input" id="end-cidade" maxlength="50" value="${pe('cidade')}">
                  </div>
                  <div class="campo cad-end-uf">
                    <label for="end-uf">UF</label>
                    <input class="input" id="end-uf" maxlength="2" value="${pe('uf')}">
                  </div>
                </div>
              </fieldset>
            </form>`,
          acoes: [
            { texto: 'Cancelar' },
            { texto: 'Salvar', classe: 'btn-primario', icone: 'check', aoClicar: salvar }
          ]
        });

        const f = el.querySelector('#form-cadastro');

        // Endereço: CEP preenche rua, bairro, cidade e UF (ViaCEP)
        const $e = (id) => el.querySelector('#' + id);
        let ultimoCep = String(partes.cep || '').replace(/\D/g, '');
        $e('end-cep').addEventListener('input', async () => {
          const d = $e('end-cep').value.replace(/\D/g, '').slice(0, 8);
          $e('end-cep').value = d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
          const st = $e('end-cep-status');
          if (d.length !== 8 || d === ultimoCep) { if (d.length !== 8) st.textContent = 'Digite o CEP e o resto aparece sozinho.'; return; }
          ultimoCep = d;
          st.textContent = 'Buscando endereço…';
          try {
            const resp = await fetch(`https://viacep.com.br/ws/${d}/json/`);
            const info = await resp.json();
            if ($e('end-cep').value.replace(/\D/g, '') !== d) return;
            if (!resp.ok || info.erro) { st.textContent = 'CEP não encontrado — preencha o endereço abaixo.'; return; }
            if (info.logradouro) $e('end-rua').value = info.logradouro;
            if (info.bairro) $e('end-bairro').value = info.bairro;
            $e('end-cidade').value = info.localidade || '';
            $e('end-uf').value = info.uf || '';
            st.textContent = `✓ ${[info.localidade, info.uf].filter(Boolean).join('/')}`;
            (info.logradouro ? $e('end-numero') : $e('end-rua')).focus();
          } catch (er) { st.textContent = 'Não deu para buscar o CEP agora — preencha abaixo.'; ultimoCep = ''; }
        });
        $e('end-uf').addEventListener('input', () => { $e('end-uf').value = $e('end-uf').value.replace(/[^a-z]/gi, '').toUpperCase(); });

        // E-mail: botões @gmail.com… e sugestões enquanto digita
        const campoEmail = f.email;
        const sugestoes = el.querySelector('#cad-email-sugestoes');
        function sugerirEmail() {
          const valor = campoEmail.value.trim();
          const [nome, dominio = ''] = valor.split('@');
          if (!nome || valor.split('@').length > 2) { sugestoes.innerHTML = ''; return; }
          sugestoes.innerHTML = DOMINIOS_EMAIL.filter((d) => d.startsWith(dominio.toLowerCase()) && d !== dominio.toLowerCase())
            .map((d) => `<option value="${App.escapeHtml(nome)}@${d}">`).join('');
        }
        campoEmail.addEventListener('input', sugerirEmail);
        el.querySelectorAll('[data-dominio]').forEach((b) => b.addEventListener('click', () => {
          const nome = campoEmail.value.split('@')[0].trim();
          campoEmail.value = `${nome}@${b.dataset.dominio}`;
          campoEmail.classList.remove('invalido');
          campoEmail.focus();
          // Sem nome ainda: cursor no começo para digitar antes do @
          if (!nome) campoEmail.setSelectionRange(0, 0);
          sugerirEmail();
        }));
        f.addEventListener('submit', (e) => { e.preventDefault(); salvar(null, el.querySelector('.modal-rodape .btn-primario')); });

        async function salvar(_, botao) {
          if (!App.validarFormulario(f)) return;
          const dados = App.lerFormulario(f);
          if (dados.email && !/^\S+@\S+\.\S+$/.test(dados.email)) {
            f.email.classList.add('invalido');
            f.email.focus();
            return App.toast('E-mail inválido.', 'erro');
          }
          const doc = dados.documento.replace(/\D/g, '');
          if (doc && doc.length !== 11 && doc.length !== 14) {
            f.documento.classList.add('invalido');
            f.documento.focus();
            return App.toast('CPF deve ter 11 dígitos e CNPJ 14.', 'erro');
          }
          const parte = (id) => $e(id).value.trim();
          const enderecoPartes = { cep: parte('end-cep'), rua: parte('end-rua'), numero: parte('end-numero'), complemento: parte('end-compl'), bairro: parte('end-bairro'), cidade: parte('end-cidade'), uf: parte('end-uf').toUpperCase() };
          const linha1 = [enderecoPartes.rua, enderecoPartes.numero].filter(Boolean).join(', ') + (enderecoPartes.complemento ? ` - ${enderecoPartes.complemento}` : '');
          const cidadeUf = [enderecoPartes.cidade, enderecoPartes.uf].filter(Boolean).join('/');
          dados.endereco = [linha1, enderecoPartes.bairro, cidadeUf, enderecoPartes.cep ? `CEP ${enderecoPartes.cep}` : ''].filter(Boolean).join(' — ').slice(0, 200);
          dados.enderecoPartes = enderecoPartes;
          dados.id = dados.registroId || undefined;
          delete dados.registroId;
          botao.disabled = true;
          try {
            await cfg.salvar(dados);
            fechar();
            App.toast(registro ? `${cfg.singular} atualizado(a)!` : `${cfg.singular} cadastrado(a)!`);
            carregar();
          } catch (erro) {
            App.toast(erro.message, 'erro');
            botao.disabled = false;
          }
        }
      }

      /* ---------- Eventos ---------- */
      document.getElementById('btn-novo').addEventListener('click', () => abrirFormulario());
      inputBusca.addEventListener('input', App.debounce(() => { pagina = 1; carregar(); }, 250));
      window.addEventListener('dados-alterados', () => carregar());
      await carregar();
    });
  }
};
