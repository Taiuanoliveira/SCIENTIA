const MINIMO = 10; // questões diferentes necessárias para avaliar o domínio

function nivelDe(total, percentual) {
  if (total === 0) return "Não iniciado";
  if (total < MINIMO) return "Poucas evidências";
  if (percentual < 60) return "Em desenvolvimento";
  if (percentual < 80) return "Em consolidação";
  return "Domínio consistente";
}

function medir(respostas) {
  const ultimas = [...new Map(respostas.map((t) => [t.questao, t])).values()];
  const acertos = ultimas.filter((t) => t.acertou).length;
  const percentual = ultimas.length ? Math.round((acertos / ultimas.length) * 100) : 0;
  return { total: ultimas.length, acertos, percentual, nivel: nivelDe(ultimas.length, percentual) };
}

function linha(nome, respostas) {
  const m = medir(respostas);
  const bloco = document.createElement("div");
  const barra = document.createElement("progress");
  barra.max = 100;
  barra.value = m.percentual;
  barra.setAttribute("aria-label", nome);
  const texto = document.createElement("p");
  texto.textContent = `${nome}: ${m.nivel}. ${m.acertos} de ${m.total} questões diferentes certas` +
    (m.total ? ` (${m.percentual}%).` : ".");
  bloco.append(texto, barra);
  return bloco;
}

function mostrarAnalise() {
  // usa o período escolhido no alto da tela, quando o filtro já existe
  const lista = typeof doPeriodo === "function" ? doPeriodo() : tentativas;
  const cartoes = [...new Set(questoes.map((q) => q.disciplina))].map((disciplina) => {
    const daDisciplina = lista.filter((t) => t.disciplina === disciplina);
    const cartao = document.createElement("div");
    cartao.className = "cartao";
    const titulo = document.createElement("h2");
    titulo.textContent = disciplina;
    const assuntos = [...new Set(questoes.filter((q) => q.disciplina === disciplina).map((q) => q.assunto || "Sem assunto"))];
    cartao.append(titulo, linha("Geral", daDisciplina),
      ...assuntos.map((a) => linha(a, daDisciplina.filter((t) => (t.assunto || "Sem assunto") === a))));
    return cartao;
  });
  document.getElementById("painel").replaceChildren(...cartoes);
}

addEventListener("hashchange", mostrarAnalise);
addEventListener("DOMContentLoaded", mostrarAnalise);
