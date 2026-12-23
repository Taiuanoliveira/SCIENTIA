const tema = document.getElementById("tema");
const escuroDoAparelho = matchMedia("(prefers-color-scheme: dark)");

function lerTema() {
  try { return localStorage.getItem("tema") || "auto"; } catch { return "auto"; }
}
function aplicarTema() {
  const escuro = tema.value === "escuro" || (tema.value === "auto" && escuroDoAparelho.matches);
  document.documentElement.dataset.tema = escuro ? "escuro" : "claro";
}
tema.value = lerTema();
aplicarTema();
tema.addEventListener("change", () => {
  try { localStorage.setItem("tema", tema.value); } catch {}
  aplicarTema();
});
escuroDoAparelho.addEventListener("change", aplicarTema);

const lateral = document.getElementById("lateral");
const menu = document.getElementById("menu");
function abrirMenu(aberto) {
  lateral.classList.toggle("aberta", aberto);
  menu.setAttribute("aria-expanded", aberto);
}
menu.addEventListener("click", () => abrirMenu(!lateral.classList.contains("aberta")));
document.addEventListener("click", (e) => {
  if (e.target !== menu && !lateral.contains(e.target)) abrirMenu(false);
});

const telas = [...document.querySelectorAll("main section")];
function mostrarTela() {
  const atual = telas.find((t) => "#" + t.id === location.hash) || telas[0];
  telas.forEach((t) => (t.hidden = t !== atual));
  document.querySelectorAll("nav a").forEach((a) => {
    if (a.hash === "#" + atual.id) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
  abrirMenu(false);
}
addEventListener("hashchange", mostrarTela);
mostrarTela();
