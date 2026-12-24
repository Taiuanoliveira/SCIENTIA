const DIA = 86400000;
const MOTIVOS = ["Falta de conteúdo", "Interpretação", "Cálculo", "Confusão de conceitos", "Desatenção", "Estratégia", "Aplicação"];

function lerNotas() {
  try { return JSON.parse(localStorage.getItem("caderno")) || {}; } catch { return {}; }
}
const notas = lerNotas();
const gravar = (chaveLocal, valor) => { try { localStorage.setItem(chaveLocal, JSON.stringify(valor)); } catch {} };
const media = (lista) => Math.round(lista.reduce((s, t) => s + (t.segundos || 0), 0) / lista.length);
const entre = (de, ate) => tentativas.filter((t) => {
  const idade = Date.now() - new Date(t.data);
  return idade >= de * DIA && idade < ate * DIA;
});

function mostrarCaderno() {
  const itens = questoes.filter((q) => tentativas.some((t) => t.questao === q.id && !t.acertou)).map((q) => {
    const todas = tentativas.filter((t) => t.questao === q.id);
    const erro = todas.filter((t) => !t.acertou).pop();
    const nota = (notas[q.id] ||= { texto: "", revisada: false });

    const motivo = document.createElement("select");
    motivo.append(new Option("Por que errei?", ""), ...MOTIVOS.map((m) => new Option(m, m)));
    motivo.value = erro.tipo_erro || "";
    motivo.onchange = () => { erro.tipo_erro = motivo.value; window.salvarMotivo?.(erro); };

    const texto = document.createElement("textarea");
    texto.value = nota.texto;
    texto.placeholder = "Minhas observações";
    texto.oninput = () => { nota.texto = texto.value; window.salvarNota?.(q.id, nota); };

    const revisada = document.createElement("input");
    revisada.type = "checkbox";
    revisada.checked = nota.revisada;
    revisada.onchange = () => { nota.revisada = revisada.checked; window.salvarNota?.(q.id, nota); };
    const rotulo = criar("label", " Revisada");
    rotulo.prepend(revisada);

    return cartaoCom(
      criar("small", `${q.disciplina} ${q.assunto || ""}. Último erro em ${new Date(erro.data).toLocaleDateString("pt-BR")}.`),
      criar("h2", q.texto), criar("p", `Resposta correta: ${q.opcoes[q.certa]}`),
      criar("p", todas[todas.length - 1].acertou ? "Superado na última tentativa." : "Ainda não superado."),
      motivo, texto, rotulo,
      botao("Tentar novamente", () => { posicao = questoes.indexOf(q); mostrarQuestao(); location.hash = "#questoes"; }));
  });
  document.getElementById("caderno").replaceChildren(...(itens.length ? itens : [criar("p", "Nenhum erro registrado.")]));
}

function resumoDe(lista) {
  return lista.length ? `${taxa(lista)}, ${media(lista)} s por questão` : "sem respostas";
}

function recomendar() {
  return agrupar(tentativas, (t) => `${t.disciplina}${t.assunto ? ": " + t.assunto : ""}`).map(([nome, g]) => {
    const ultimas = [...new Map(g.map((t) => [t.questao, t])).values()];
    const erros = ultimas.filter((t) => !t.acertou).length;
    const parado = Math.floor((Date.now() - new Date(g[g.length - 1].data)) / DIA);
    let acao = "";
    if (ultimas.length >= MINIMO && erros / ultimas.length > 0.4) acao = "Revise os conceitos e faça uma nova lista.";
    else if (parado >= 30) acao = `Retome: ${parado} dias sem praticar.`;
    else if (ultimas.length < MINIMO) acao = `Poucas evidências: responda mais ${MINIMO - ultimas.length} questões diferentes.`;
    return { nome, acao, erros, texto: `${ultimas.length} questões, ${erros} erradas na última tentativa.` };
  }).filter((r) => r.acao).sort((a, b) => b.erros - a.erros).slice(0, 5);
}

function mostrarEvolucao() {
  const alvo = document.getElementById("evolucao");
  if (!tentativas.length) return alvo.replaceChildren();
  const semanas = [7, 6, 5, 4, 3, 2, 1, 0].flatMap((n) => {
    const g = entre(n * 7, (n + 1) * 7);
    if (!g.length) return [];
    const barra = document.createElement("progress");
    barra.max = g.length;
    barra.value = g.filter((t) => t.acertou).length;
    return [criar("p", `${n === 0 ? "Últimos 7 dias" : `Há ${n} semana(s)`}: ${taxa(g)}`), barra];
  });
  alvo.replaceChildren(
    cartaoCom(criar("h2", "O que estudar agora"),
      ...recomendar().flatMap((r) => [criar("strong", r.nome), criar("p", `${r.texto} ${r.acao}`)])),
    cartaoCom(criar("h2", "Evolução semanal"), ...semanas),
    cartaoCom(criar("h2", "Comparação de 30 dias"),
      criar("p", `Últimos 30 dias: ${resumoDe(entre(0, 30))}.`),
      criar("p", `30 dias anteriores: ${resumoDe(entre(30, 60))}.`),
      botao("Salvar em PDF", () => print())));
}

addEventListener("hashchange", () => { mostrarCaderno(); mostrarEvolucao(); });
mostrarCaderno();
mostrarEvolucao();
