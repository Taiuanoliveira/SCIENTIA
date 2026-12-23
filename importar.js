const chave = (texto) => texto.toLowerCase().replace(/\s+/g, " ").trim();

function lerCSV(texto) {
  const sep = texto.split("\n")[0].includes(";") ? ";" : ",";
  const linhas = [[""]];
  let aspas = false;
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    const linha = linhas[linhas.length - 1];
    if (c === '"') {
      if (aspas && texto[i + 1] === '"') { linha[linha.length - 1] += '"'; i++; }
      else aspas = !aspas;
    } else if (c === sep && !aspas) linha.push("");
    else if (c === "\n" && !aspas) linhas.push([""]);
    else if (c !== "\r") linha[linha.length - 1] += c;
  }
  return linhas.filter((l) => l.some((v) => v.trim()));
}

function lerImportadas() {
  try { return JSON.parse(localStorage.getItem("importadas")) || []; } catch { return []; }
}

function validar(texto) {
  const [cabecalho, ...linhas] = lerCSV(texto.replace(/^\uFEFF/, ""));
  const nomes = (cabecalho || []).map(chave);
  const existentes = new Set(questoes.map((q) => chave(q.texto)));
  const novas = [], erros = [];
  linhas.forEach((linha, n) => {
    const dado = (nome) => (linha[nomes.indexOf(nome)] || "").trim();
    const letras = ["a", "b", "c", "d", "e"].filter((l) => dado(l));
    const certa = letras.indexOf(dado("correta").toLowerCase());
    const enunciado = dado("enunciado");
    let erro = "";
    if (!enunciado || !dado("disciplina")) erro = "falta enunciado ou disciplina";
    else if (letras.length < 2) erro = "menos de duas alternativas";
    else if (certa < 0) erro = "coluna correta inválida";
    else if (!dado("fonte")) erro = "falta a fonte";
    else if (existentes.has(chave(enunciado))) erro = "questão repetida";
    if (erro) return erros.push(`Linha ${n + 2}: ${erro}.`);
    existentes.add(chave(enunciado));
    novas.push({ id: chave(enunciado), disciplina: dado("disciplina"), assunto: dado("assunto"),
      texto: enunciado, opcoes: letras.map(dado), certa, fonte: dado("fonte") });
  });
  return { novas, erros };
}

const previa = document.getElementById("previa");

document.getElementById("arquivo").addEventListener("change", async (e) => {
  const arquivo = e.target.files[0];
  if (!arquivo) return;
  const bytes = await arquivo.arrayBuffer();
  let texto;
  try { texto = new TextDecoder("utf-8", { fatal: true }).decode(bytes); }
  catch { texto = new TextDecoder("windows-1252").decode(bytes); }
  const { novas, erros } = validar(texto);
  e.target.value = "";

  previa.replaceChildren(criar("p", `${novas.length} prontas para revisar, ${erros.length} com problema.`),
    ...erros.map((t) => criar("p", t)),
    ...novas.map((q) => {
      const c = document.createElement("div");
      c.className = "cartao";
      c.append(criar("strong", q.texto),
        ...q.opcoes.map((o, i) => criar("p", `${"ABCDE"[i]}) ${o}${i === q.certa ? "  (correta)" : ""}`)),
        criar("small", `${q.disciplina}. ${q.assunto}. Fonte: ${q.fonte}`));
      return c;
    }));
  if (!novas.length) return;
  const publicar = criar("button", "Aprovar e publicar");
  publicar.type = "button";
  publicar.onclick = () => {
    try { localStorage.setItem("importadas", JSON.stringify([...lerImportadas(), ...novas])); }
    catch { previa.prepend(criar("p", "Não foi possível salvar: o navegador recusou ou está sem espaço.")); return; }
    questoes.push(...novas);
    mostrarQuestao();
    previa.replaceChildren(criar("p", `${novas.length} questões publicadas.`));
  };
  previa.append(publicar);
});

questoes.push(...lerImportadas());
mostrarQuestao();
