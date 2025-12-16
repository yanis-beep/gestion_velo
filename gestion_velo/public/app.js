const liste = document.getElementById("liste");
const msg = document.getElementById("msg");

async function chargerVelos() {
  msg.textContent = "";
  liste.innerHTML = "Chargement...";

  const res = await fetch("/velos");
  const velos = await res.json();

  liste.innerHTML = "";
  velos.forEach(v => {
    const div = document.createElement("div");
    div.className = "card";

    const statutClass = v.statut === "disponible" ? "ok" : "warn";

   div.innerHTML = `
  <b>${v.nom}</b><br/>
  Statut : <span class="${statutClass}">${v.statut}</span><br/><br/>
  <button ${v.statut !== "disponible" ? "disabled" : ""} data-action="reserver" data-id="${v.id}">Réserver</button>
  <button ${v.statut !== "loue" ? "disabled" : ""} data-action="retourner" data-id="${v.id}">Retourner</button>
`;

    liste.appendChild(div);
  });
}

async function reserver(id) {
  const res = await fetch("/reservation", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id })
  });
  const data = await res.json();
  msg.textContent = data.message || data.error || "Réponse inconnue";
  chargerVelos();
}

async function retourner(id) {
  const res = await fetch("/retour", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id })
  });
  const data = await res.json();
  msg.textContent = data.message || data.error || "Réponse inconnue";
  chargerVelos();
}

document.addEventListener("click", (e) => {
  const btn = e.target.closest("button");
  if (!btn) return;

  const action = btn.dataset.action;
  const id = Number(btn.dataset.id);

  if (action === "reserver") reserver(id);
  if (action === "retourner") retourner(id);
});

chargerVelos();
