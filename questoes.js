// Questões de exemplo. O gabarito fica aqui só durante este teste.
const questoes = [
  { id: "ex1", disciplina: "Matemática", texto: "Um produto de R$ 80 tem 25% de desconto. Qual é o preço final?",
    opcoes: ["R$ 55", "R$ 60", "R$ 65", "R$ 75"], certa: 1 },
  { id: "ex2", disciplina: "Biologia", texto: "Qual organela está ligada à respiração celular aeróbica?",
    opcoes: ["Ribossomo", "Lisossomo", "Mitocôndria", "Complexo golgiense"], certa: 2 },
  { id: "ex3", disciplina: "Português", texto: "Qual frase tem erro de concordância segundo a norma-padrão?",
    opcoes: ["Há muitos alunos na sala.", "Fazem dois anos que não o vejo.", "Existem várias saídas.", "Choveu muito ontem."], certa: 1 },
];

let posicao = 0;
let inicio = Date.now();
const quiz = document.getElementById("quiz");

function lerTentativas() {
  try { return JSON.parse(localStorage.getItem("tentativas")) || []; } catch { return []; }
}
let tentativas = lerTentativas();

function criar(tag, texto) {
  const el = document.createElement(tag);
  el.textContent = texto;
  return el;
}

function mostrarResumo() {
  if (!tentativas.length) return;
  const total = tentativas.length;
  const acertos = tentativas.filter((t) => t.acertou).length;
  const pct = (c, n) => Math.round((c / n) * 100);
  const cartoes = criar("div", "");
  cartoes.className = "indicadores";
  [["Respostas", total], ["Acertos", acertos], ["Erros", total - acertos], ["Aproveitamento", `${pct(acertos, total)}%`]]
    .forEach(([nome, valor]) => {
      const c = criar("div", "");
      c.className = "cartao";
      c.append(criar("span", nome), criar("strong", valor));
      cartoes.append(c);
    });
  const grafico = criar("div", "");
  grafico.className = "cartao";
  grafico.append(criar("h2", "Por disciplina"));
  new Set(tentativas.map((t) => t.disciplina)).forEach((nome) => {
    const grupo = tentativas.filter((t) => t.disciplina === nome);
    const certas = grupo.filter((t) => t.acertou).length;
    const barra = criar("progress", "");
    barra.max = 100;
    barra.value = pct(certas, grupo.length);
    barra.setAttribute("aria-label", nome);
    grafico.append(criar("p", `${nome}: ${barra.value}% (${certas} de ${grupo.length})`), barra);
  });
  document.getElementById("resumo").replaceChildren(cartoes, grafico);
}

function mostrarQuestao() {
  const q = questoes[posicao];
  inicio = Date.now();
  const cartao = document.createElement("div");
  cartao.className = "cartao";
  cartao.append(criar("small", `${q.disciplina}, questão ${posicao + 1} de ${questoes.length}`), criar("h2", q.texto));
  const botoes = q.opcoes.map((opcao, i) => {
    const b = criar("button", opcao);
    b.type = "button";
    b.onclick = () => responder(q, i, botoes, cartao);
    return b;
  });
  cartao.append(...botoes);
  quiz.replaceChildren(cartao);
}

function responder(q, escolha, botoes, cartao) {
  const acertou = escolha === q.certa;
  tentativas.push({ questao: q.id, disciplina: q.disciplina, assunto: q.assunto || "", escolha, acertou,
    data: new Date().toISOString(), segundos: Math.round((Date.now() - inicio) / 1000) });
  try { localStorage.setItem("tentativas", JSON.stringify(tentativas)); } catch {}
  botoes.forEach((b) => (b.disabled = true));
  botoes[q.certa].classList.add("certa");
  if (!acertou) botoes[escolha].classList.add("errada");
  const proxima = criar("button", posicao + 1 < questoes.length ? "Próxima questão" : "Recomeçar");
  proxima.type = "button";
  proxima.onclick = () => { posicao = (posicao + 1) % questoes.length; mostrarQuestao(); };
  cartao.append(criar("p", acertou ? "Você acertou." : `Você errou. A resposta é: ${q.opcoes[q.certa]}.`), proxima);
  mostrarResumo();
}

mostrarResumo();
mostrarQuestao();
