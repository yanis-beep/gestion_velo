const express = require("express");
const sqlite3 = require("sqlite3").verbose();
const cors = require("cors");
const path = require("path");

const app = express();
app.use(cors());
app.use(express.json());

// Servir le frontend
app.use(express.static(path.join(__dirname, "public")));

// DB SQLite
const db = new sqlite3.Database("velos.db");

// Init DB + données de départ
db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS velos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nom TEXT NOT NULL,
      statut TEXT NOT NULL CHECK(statut IN ('disponible','loue')) DEFAULT 'disponible'
    )
  `);

  db.get("SELECT COUNT(*) AS nb FROM velos", (err, row) => {
    if (err) return console.error(err);
    if (row.nb === 0) {
      const stmt = db.prepare("INSERT INTO velos (nom, statut) VALUES (?, ?)");
      stmt.run("Vélo #1", "disponible");
      stmt.run("Vélo #2", "disponible");
      stmt.run("Vélo #3", "loue");
      stmt.finalize();
    }
  });
});

/**
 * JIRA-1 : Voir les vélos disponibles + statut
 * GET /velos
 */
app.get("/velos", (req, res) => {
  db.all("SELECT * FROM velos ORDER BY id", (err, rows) => {
    if (err) return res.status(500).json({ error: "Erreur DB" });
    res.json(rows);
  });
});

/**
 * JIRA-2 : Réserver un vélo
 * POST /reservation  { id: number }
 */
app.post("/reservation", (req, res) => {
  const { id } = req.body;
  if (!id) return res.status(400).json({ error: "id requis" });

  db.get("SELECT * FROM velos WHERE id = ?", [id], (err, velo) => {
    if (err) return res.status(500).json({ error: "Erreur DB" });
    if (!velo) return res.status(404).json({ error: "Vélo introuvable" });
    if (velo.statut !== "disponible") {
      return res.status(409).json({ error: "Vélo déjà loué" });
    }

    db.run("UPDATE velos SET statut = 'loue' WHERE id = ?", [id], function (e2) {
      if (e2) return res.status(500).json({ error: "Erreur DB" });
      res.json({ message: "Réservation OK", id });
    });
  });
});

/**
 * JIRA-3 : Retourner un vélo
 * POST /retour  { id: number }
 */
app.post("/retour", (req, res) => {
  const { id } = req.body;
  if (!id) return res.status(400).json({ error: "id requis" });

  db.get("SELECT * FROM velos WHERE id = ?", [id], (err, velo) => {
    if (err) return res.status(500).json({ error: "Erreur DB" });
    if (!velo) return res.status(404).json({ error: "Vélo introuvable" });
    if (velo.statut !== "loue") {
      return res.status(409).json({ error: "Ce vélo n'est pas loué" });
    }

    db.run("UPDATE velos SET statut = 'disponible' WHERE id = ?", [id], function (e2) {
      if (e2) return res.status(500).json({ error: "Erreur DB" });
      res.json({ message: "Retour OK", id });
    });
  });
});

const PORT = 3000;
app.listen(PORT, () => console.log(`✅ Serveur démarré: http://localhost:${PORT}`));
