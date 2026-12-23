const area = document.getElementById("area-simulado");
let prova = null; // simulado em andamento

function lerSimulados() {
  try { return JSON.parse(localStorage.getItem("simulados")) || []; } catch { return []; }
}
let historico = lerSimulados();

function botao(texto, acao) {
  const b = criar("button", texto);
  b.type = "button";
  b.onclick = acao;
  return b;
}

function cartaoCom(...itens) {
  const c = document.createElement("div");
  c.className = "cartao";
  c.style.marginBottom = "12px";
  c.append(...itens);
  return c;
}

function montarInicio() {
  const disciplina = document.createElement("select");
  ["Todas", ...new Set(questoes.map((q) => q.disciplina))].forEach((d) => disciplina.append(criar("option", d)));
  const quantidade = document.createElement("input");
  Object.assign(quantidade, { type: "number", min: 1, value: 10 });
  const r1 = criar("label", "Disciplina "), r2 = criar("label", " Questões ");
  r1.append(disciplina);
  r2.append(quantidade);

  const comecar = botao("Começar simulado", () => {
    const lista = questoes.filter((q) => disciplina.value === "Todas" || q.disciplina === disciplina.value);
    for (let i = lista.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [lista[i], lista[j]] = [lista[j], lista[i]];
    }
    const n = Math.max(1, Math.floor(Number(quantidade.value) || 1));
    prova = { itens: lista.slice(0, n), respostas: [], inicio: Date.now(), marca: Date.now() };
    mostrarPergunta();
  });

  const anteriores = historico.slice().reverse().map((s) =>
    criar("p", `${new Date(s.data).toLocaleDateString("pt-BR")}: ${s.acertos} de ${s.total} certas, ${s.disciplina}.`));
  area.replaceChildren(cartaoCom(r1, r2, comecar), ...anteriores);
  prova = null;
}

function mostrarPergunta() {
  const n = prova.respostas.length;
  const q = prova.itens[n];
  area.replaceChildren(cartaoCom(
    criar("small", `Questão ${n + 1} de ${prova.itens.length}`), criar("h2", q.texto),
    ...q.opcoes.map((opcao, i) => botao(opcao, () => {
      prova.respostas.push({ escolha: i, segundos: Math.round((Date.now() - prova.marca) / 1000) });
      prova.marca = Date.now();
      if (prova.respostas.length < prova.itens.length) mostrarPergunta();
      else finalizar();
    }))
  ));
}

function finalizar() {
  const { itens, respostas, inicio } = prova;
  const data = new Date().toISOString();
  itens.forEach((q, i) => tentativas.push({ questao: q.id, disciplina: q.disciplina, assunto: q.assunto || "",
    escolha: respostas[i].escolha, acertou: respostas[i].escolha === q.certa,
    data, segundos: respostas[i].segundos, origem: "simulado" }));
  const acertos = itens.filter((q, i) => respostas[i].escolha === q.certa).length;
  const nomes = [...new Set(itens.map((q) => q.disciplina))];
  historico.push({ data, acertos, total: itens.length, disciplina: nomes.join(", ") });
  try {
    localStorage.setItem("tentativas", JSON.stringify(tentativas));
    localStorage.setItem("simulados", JSON.stringify(historico));
  } catch {}
  mostrarResumo();

  const tempo = Math.round((Date.now() - inicio) / 1000);
  area.replaceChildren(
    cartaoCom(criar("h2", `${acertos} de ${itens.length} certas`),
      criar("p", `Tempo: ${Math.floor(tempo / 60)} min ${tempo % 60} s.`)),
    ...itens.map((q, i) => cartaoCom(criar("strong", q.texto),
      criar("p", `Sua resposta: ${q.opcoes[respostas[i].escolha]}`),
      criar("p", respostas[i].escolha === q.certa ? "Certa." : `Errada. Correta: ${q.opcoes[q.certa]}`))),
    botao("Novo simulado", montarInicio));
  prova = null;
}

addEventListener("hashchange", () => {
  if (location.hash === "#simulados" && !prova && !area.querySelector("h2")) montarInicio();
});
montarInicio();
