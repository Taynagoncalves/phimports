/* ==========================================================================
   treino.js — Modo treino: entrar, sair e recomeçar os dados de teste.
   No treino, data.js usa uma gaveta separada só deste navegador (nada vai
   para o Firebase). Ver Data.entrarTreino / sairTreino / recomecarTreino.
   ========================================================================== */
App.aoIniciar(async () => {
  const $ = (id) => document.getElementById(id);
  const limparCasca = () => { try { localStorage.removeItem('gestaoloja:casca'); } catch (e) { /* ignora */ } };
  const acoes = $('tr-acoes');

  if (Data.modoTreino) {
    $('tr-hero').classList.add('ligado');
    $('tr-situacao').innerHTML = '<strong>Você está no modo treino.</strong> Pode testar tudo: nada do que fizer aqui entra nos dados reais da loja.';
    $('tr-obs-fora').hidden = true;
    acoes.innerHTML = `
      <button type="button" class="btn btn-secundario" id="tr-recomecar"><i data-lucide="rotate-ccw"></i>Recomeçar do zero</button>
      <button type="button" class="btn btn-primario" id="tr-sair"><i data-lucide="log-out"></i>Sair do treino</button>`;
    $('tr-sair').addEventListener('click', () => {
      Data.sairTreino();
      limparCasca();
      App.toast('Você voltou para os dados reais.');
      setTimeout(() => { location.href = 'dashboard.html'; }, 400);
    });
    $('tr-recomecar').addEventListener('click', async () => {
      const ok = await App.confirmar({ titulo: 'Recomeçar o treino?', mensagem: 'Apaga só os dados de teste (vendas, caixa, produtos que você criou no treino) e volta com o produto de teste. Os dados reais não são tocados.', textoConfirmar: 'Recomeçar' });
      if (!ok) return;
      Data.recomecarTreino();
      limparCasca();
      location.reload();
    });
  } else {
    $('tr-obs-fora').hidden = false;
    document.querySelectorAll('.tr-passos a').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); App.toast('Entre no modo treino primeiro.', 'aviso'); }));
    acoes.innerHTML = '<button type="button" class="btn btn-primario" id="tr-entrar"><i data-lucide="flask-conical"></i>Entrar no modo treino</button>';
    $('tr-entrar').addEventListener('click', async (e) => {
      e.currentTarget.disabled = true;
      try {
        const [loja, cores] = await Promise.all([Data.obterLoja(), Data.listarCores().catch(() => null)]);
        Data.entrarTreino(App.usuario, loja, cores);
        limparCasca();
        location.href = 'treino.html';
      } catch (er) {
        App.toast(er.message || 'Não foi possível entrar no treino.', 'erro');
        e.currentTarget.disabled = false;
      }
    });
  }
  App.icones();
});
