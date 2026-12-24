const URL_BANCO = "https://psaznranbxvfqikhsjyv.supabase.co";
const CHAVE_PUBLICA = "sb_publishable_Xyq8pen4VJTvH9zuHCpCog_7WM3JDqe";
const TIPOS = ["conteudo", "interpretacao", "calculo", "conceitos", "desatencao", "estrategia", "aplicacao"];

const tela = document.createElement("div");
tela.id = "entrada";
tela.innerHTML = `<form class="cartao"><h1>SCIENTIA</h1>
  <input name="email" type="email" placeholder="E-mail" autocomplete="email" required>
  <input name="senha" type="password" placeholder="Senha (mínimo 6 caracteres)" minlength="6" required>
  <button value="entrar">Entrar</button> <button value="criar">Criar conta</button>
  <p role="status"></p></form>`;
document.body.append(tela);
const aviso2 = tela.querySelector("p");
const banco = window.supabase?.createClient(URL_BANCO, CHAVE_PUBLICA);

function conferir({ data, error }) {
  if (error) { alert(`Erro no banco: ${error.message}`); throw error; }
  return data;
}

async function carregar() {
  const [qs, gs, ts, ss, cs] = (await Promise.all([
    banco.from("questoes").select("id,enunciado,opcoes,dificuldade,disciplinas!disciplina_id(nome),questao_assuntos(principal,assuntos(nome))"),
    banco.from("gabaritos").select("*"),
    banco.from("tentativas").select("*").order("data"),
    banco.from("simulados").select("*").not("finalizado_em", "is", null).order("finalizado_em"),
    banco.from("caderno").select("*"),
  ])).map(conferir);

  const certas = new Map(gs.map((g) => [g.questao_id, g.certa]));
  questoes.splice(0, questoes.length, ...qs.map((q) => ({
    id: q.id, texto: q.enunciado, opcoes: q.opcoes, dificuldade: q.dificuldade, certa: certas.get(q.id),
    disciplina: q.disciplinas.nome,
    assunto: (q.questao_assuntos.find((a) => a.principal) || q.questao_assuntos[0])?.assuntos.nome || "",
  })));
  tentativas = ts.map((t) => {
    const q = questoes.find((x) => x.id === t.questao_id);
    return { ...t, questao: t.questao_id, disciplina: q?.disciplina, assunto: q?.assunto,
      tipo_erro: MOTIVOS[TIPOS.indexOf(t.tipo_erro)] || "" };
  });
  historico = ss.map((s) => {
    const g = tentativas.filter((t) => t.simulado_id === s.id);
    return { data: s.finalizado_em, total: g.length, acertos: g.filter((t) => t.acertou).length,
      disciplina: [...new Set(g.map((t) => t.disciplina))].join(", ") };
  });
  cs.forEach((c) => (notas[c.questao_id] = { texto: c.anotacao, revisada: !!c.revisado_em }));
}

function atualizarTelas() {
  if (!tentativas.length) document.getElementById("resumo").replaceChildren(criar("p", "Você ainda não respondeu nenhuma questão."));
  mostrarResumo(); mostrarAnalise(); mostrarPeriodo(); mostrarCaderno(); mostrarEvolucao();
}

async function abrir() {
  await carregar();
  posicao = 0;
  if (questoes.length) mostrarQuestao();
  else quiz.replaceChildren(criar("p", "Nenhuma questão publicada."));
  montarInicio();
  atualizarTelas();
  tela.hidden = true;
  tela.style.display = "none";
}

tela.querySelector("form").onsubmit = async (e) => {
  e.preventDefault();
  if (!banco) return (aviso2.textContent = "Sem conexão. Verifique a internet e recarregue.");
  const dados = { email: e.target.email.value, password: e.target.senha.value };
  const novo = e.submitter?.value === "criar";
  aviso2.textContent = "Aguarde...";
  const { data, error } = novo ? await banco.auth.signUp(dados) : await banco.auth.signInWithPassword(dados);
  if (error) aviso2.textContent = error.message;
  else if (!data.session) aviso2.textContent = "Confirme pelo link enviado ao seu e-mail e depois toque em Entrar.";
  else abrir();
};

document.getElementById("sair").onclick = async () => {
  await banco.auth.signOut();
  ["tentativas", "simulados", "caderno"].forEach((k) => localStorage.removeItem(k));
  location.reload();
};

// Correção no servidor (substitui a versão local)
responder = async function (q, escolha, botoes, cartao) {
  botoes.forEach((b) => (b.disabled = true));
  const { data, error } = await banco.rpc("responder", { p_questao: q.id, p_escolha: escolha,
    p_segundos: Math.round((Date.now() - inicio) / 1000) });
  if (error) { botoes.forEach((b) => (b.disabled = false)); return alert(error.message); }
  q.certa = data[0].certa;
  await carregar();
  botoes[q.certa].classList.add("certa");
  if (!data[0].acertou) botoes[escolha].classList.add("errada");
  cartao.append(criar("p", data[0].acertou ? "Você acertou." : `Você errou. A resposta é: ${q.opcoes[q.certa]}.`),
    botao("Próxima questão", () => { posicao = (posicao + 1) % questoes.length; mostrarQuestao(); }));
  atualizarTelas();
};

finalizar = async function () {
  const { itens, respostas, inicio: comeco } = prova;
  prova = null;
  area.replaceChildren(criar("p", "Corrigindo..."));
  const id = conferir(await banco.rpc("criar_simulado", { p_nome: "Simulado", p_questoes: itens.map((q) => q.id) }));
  for (let i = 0; i < itens.length; i++) {
    conferir(await banco.rpc("responder", { p_questao: itens[i].id, p_escolha: respostas[i].escolha,
      p_segundos: respostas[i].segundos, p_simulado: id }));
  }
  conferir(await banco.rpc("finalizar_simulado", { p_simulado: id }));
  await carregar();
  const feitas = tentativas.filter((t) => t.simulado_id === id);
  const tempo = Math.round((Date.now() - comeco) / 1000);
  area.replaceChildren(
    cartaoCom(criar("h2", `${feitas.filter((t) => t.acertou).length} de ${itens.length} certas`),
      criar("p", `Tempo: ${Math.floor(tempo / 60)} min ${tempo % 60} s.`)),
    ...itens.map((antiga, i) => {
      const q = questoes.find((x) => x.id === antiga.id);
      return cartaoCom(criar("strong", q.texto), criar("p", `Sua resposta: ${q.opcoes[respostas[i].escolha]}`),
        criar("p", respostas[i].escolha === q.certa ? "Certa." : `Errada. Correta: ${q.opcoes[q.certa]}`));
    }),
    botao("Novo simulado", montarInicio));
  atualizarTelas();
};

window.salvarMotivo = async (erro) => conferir(await banco.rpc("classificar_erro",
  { p_tentativa: erro.id, p_tipo: TIPOS[MOTIVOS.indexOf(erro.tipo_erro)] || null }));

const esperas = {};
window.salvarNota = (id, nota) => {
  clearTimeout(esperas[id]);
  esperas[id] = setTimeout(async () => conferir(await banco.from("caderno").upsert(
    { questao_id: id, anotacao: nota.texto, revisado_em: nota.revisada ? new Date().toISOString() : null },
    { onConflict: "usuario,questao_id" })), 800);
};

banco?.auth.getSession().then(({ data }) => { if (data.session) abrir(); });
