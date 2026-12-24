const periodo = document.createElement("select");
[["7", "Últimos 7 dias"], ["30", "Últimos 30 dias"], ["90", "Últimos 3 meses"], ["0", "Todo o histórico"], ["datas", "Escolher datas"]]
  .forEach(([valor, nome]) => periodo.append(new Option(nome, valor)));
periodo.value = "30";

const inicioData = document.createElement("input");
const fimData = document.createElement("input");
inicioData.type = fimData.type = "date";

function porDificuldade(lista) {
  return [["facil", "Fácil"], ["media", "Média"], ["dificil", "Difícil"], ["", "Sem classificação"]].flatMap(([valor, nome]) => {
    const grupo = lista.filter((t) => {
      const d = questoes.find((q) => q.id === t.questao)?.dificuldade;
      return (["facil", "media", "dificil"].includes(d) ? d : "") === valor;
    });
    const tempo = Math.round(grupo.reduce((s, t) => s + (t.segundos || 0), 0) / grupo.length);
    return grupo.length ? [`${nome}: ${taxa(grupo)}, ${tempo} s por questão`] : [];
  });
}

function doPeriodo() {
  if (periodo.value === "datas") {
    const de = inicioData.value ? new Date(inicioData.value + "T00:00") : 0;
    const ate = fimData.value ? new Date(fimData.value + "T23:59:59.999") : Infinity;
    return tentativas.filter((t) => new Date(t.data) >= de && new Date(t.data) <= ate);
  }
  const dias = Number(periodo.value);
  return tentativas.filter((t) => !dias || Date.now() - new Date(t.data) <= dias * 86400000);
}

function baixar(nome, conteudo) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob(["\uFEFF" + conteudo], { type: "text/plain;charset=utf-8" }));
  link.download = nome;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

const taxa = (lista) => `${lista.filter((t) => t.acertou).length} de ${lista.length} certas (${Math.round((lista.filter((t) => t.acertou).length / lista.length) * 100)}%)`;

function agrupar(lista, nome) {
  const grupos = {};
  lista.forEach((t) => (grupos[nome(t)] ||= []).push(t));
  return Object.entries(grupos);
}

function relatorioTexto() {
  const lista = doPeriodo();
  const assunto = (t) => `${t.disciplina}: ${t.assunto || "sem assunto"}`;
  const erros = agrupar(lista, assunto).filter(([, g]) => g.filter((t) => !t.acertou).length >= 2);
  const segundos = Math.round(lista.reduce((soma, t) => soma + (t.segundos || 0), 0) / lista.length);
  return [
    "# Relatório de aprendizagem SCIENTIA",
    `Período: ${periodo.selectedOptions[0].text}. Gerado em ${new Date().toLocaleDateString("pt-BR")}.`,
    `\n## Geral\n${taxa(lista)}. Tempo médio por questão: ${segundos} s.`,
    "\n## Por dificuldade", ...porDificuldade(lista).map((l) => `- ${l}`),
    "\n## Por disciplina", ...agrupar(lista, (t) => t.disciplina).map(([n, g]) => `- ${n}: ${taxa(g)}`),
    "\n## Por assunto", ...agrupar(lista, assunto).map(([n, g]) => `- ${n}: ${taxa(g)}`),
    "\n## Assuntos com 2 ou mais erros",
    ...(erros.length ? erros.map(([n, g]) => `- ${n}: ${g.filter((t) => !t.acertou).length} erros em ${g.length} respostas`) : ["Nenhum no período."]),
    "\n## Pedido para a IA",
    "Analise os dados acima como um orientador de estudos para o ENEM. Aponte dificuldades, prioridades e um plano de uma semana.",
    "Cite os números que sustentam cada conclusão. Com menos de 10 respostas em um assunto, diga que ainda há poucas evidências.",
    "Os números incluem respostas repetidas e não equivalem à nota TRI.",
  ].join("\n");
}

function planilha() {
  const celula = (v) => `"${String(v ?? "").replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`;
  const colunas = ["data", "disciplina", "assunto", "questao", "escolha", "acertou", "segundos"];
  return [colunas.join(";"), ...doPeriodo().map((t) => colunas.map((c) => celula(t[c])).join(";"))].join("\n");
}

const aviso = criar("p", "");
const resultado = criar("div", "");
const datas = criar("div", "");
const rotuloDe = criar("label", "De "), rotuloAte = criar("label", "Até ");
rotuloDe.append(inicioData);
rotuloAte.append(fimData);
datas.append(rotuloDe, rotuloAte);

function mostrarPeriodo() {
  datas.hidden = periodo.value !== "datas";
  mostrarAnalise();
  const lista = doPeriodo();
  const grafico = document.createElement("progress");
  grafico.max = lista.length || 1;
  grafico.value = lista.filter((t) => t.acertou).length;
  grafico.setAttribute("aria-label", "Proporção de acertos");
  resultado.replaceChildren(...(lista.length
    ? [criar("p", `No período: ${taxa(lista)}.`), grafico, criar("strong", "Por dificuldade"), ...porDificuldade(lista).map((l) => criar("p", l))]
    : [criar("p", "Não há respostas nesse período.")]));
}
periodo.onchange = inicioData.onchange = fimData.onchange = mostrarPeriodo;
addEventListener("hashchange", mostrarPeriodo);
function exportar(nome, gerar) {
  aviso.textContent = doPeriodo().length ? "" : "Não há respostas nesse período.";
  if (doPeriodo().length) baixar(nome, gerar());
}

document.getElementById("filtro").append(cartaoCom(criar("h2", "Período"), periodo, datas, resultado));

document.getElementById("relatorio").append(cartaoCom(
  criar("h2", "Relatório"),
  botao("Baixar relatório para IA", () => exportar("relatorio-scientia.md", relatorioTexto)),
  botao("Baixar relatório em TXT", () => exportar("relatorio-scientia.txt", () => relatorioTexto().replace(/^#+ /gm, ""))),
  botao("Baixar meus dados (planilha)", () => exportar("meus-dados.csv", planilha)),
  aviso));
mostrarPeriodo();
