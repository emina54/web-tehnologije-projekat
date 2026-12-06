const express = require("express");
const cors = require("cors");
const { Op } = require("sequelize");

const sequelize = require("./baza");

const Scenario = require("./models/Scenario");
const Line = require("./models/Line");
const Delta = require("./models/Delta");
const Checkpoint = require("./models/Checkpoint");

const app = express();
app.use(express.json());
app.use(cors());

/* 
   GLOBAL LOCKOVI (SPIRALA 3)
*/
const lineLocks = {};        // userId -> { scenarioId, lineId }
const characterLocks = {};  // scenarioId -> { name: userId }

/* 
   RELACIJE
 */
Scenario.hasMany(Line, { foreignKey: "scenarioId", onDelete: "CASCADE" });
Line.belongsTo(Scenario, { foreignKey: "scenarioId" });

Scenario.hasMany(Delta, { foreignKey: "scenarioId", onDelete: "CASCADE" });
Delta.belongsTo(Scenario, { foreignKey: "scenarioId" });

Scenario.hasMany(Checkpoint, { foreignKey: "scenarioId", onDelete: "CASCADE" });
Checkpoint.belongsTo(Scenario, { foreignKey: "scenarioId" });

/* 
   DB INIT
*/
(async () => {
  await sequelize.authenticate();
  await sequelize.sync();
  console.log(" DB spremna");
})();

function now() {
  return Math.floor(Date.now() / 1000);
}

function splitWords(text, max = 20) {
  const words = text.split(/\s+/);
  const chunks = [];
  for (let i = 0; i < words.length; i += max)
    chunks.push(words.slice(i, i + max).join(" "));
  return chunks;
}

/* 
   SCENARIO
 */
app.post("/api/scenarios", async (req, res) => {
  const scenario = await Scenario.create({
    title: req.body.title || "Neimenovani scenarij"
  });

  await Line.create({
    scenarioId: scenario.id,
    lineId: 1,
    text: "ALICE stoji u sobi",
    nextLineId: null
  });

  res.json({
    id: scenario.id,
    title: scenario.title,
    content: [{ lineId: 1, text: "ALICE stoji u sobi", nextLineId: null }]
  });
});

app.get("/api/scenarios/:id", async (req, res) => {
  const scenario = await Scenario.findByPk(req.params.id, {
    include: Line,
    order: [[Line, "lineId", "ASC"]]
  });

  if (!scenario) return res.sendStatus(404);

  res.json({
    id: scenario.id,
    title: scenario.title,
    content: scenario.Lines.map(l => ({
      lineId: l.lineId,
      text: l.text,
      nextLineId: l.nextLineId
    }))
  });
});

/* 
   LOCK LINE (GLOBAL)
 */
app.post("/api/scenarios/:sid/lines/:lid/lock", async (req, res) => {
  const { userId } = req.body;
  const scenarioId = +req.params.sid;
  const lineId = +req.params.lid;

  // automatski kreiraj liniju ako ne postoji
  let line = await Line.findOne({ where: { scenarioId, lineId } });
  if (!line) {
    await Line.create({ scenarioId, lineId, text: "", nextLineId: null });
  }

  // oslobodi prethodni lock tog usera
  if (lineLocks[userId]) delete lineLocks[userId];

  // provjeri da li je neko drugi drži
  for (const uid in lineLocks) {
    const l = lineLocks[uid];
    if (l.scenarioId === scenarioId && l.lineId === lineId)
      return res.status(409).json({ message: "Linija je vec zakljucana" });
  }

  lineLocks[userId] = { scenarioId, lineId };
  res.json({ message: "Linija uspjesno zakljucana" });
});

/* 
   UPDATE LINE + PRELAMANJE
 */
app.put("/api/scenarios/:sid/lines/:lid", async (req, res) => {
  const { userId, newText } = req.body;
  const scenarioId = +req.params.sid;
  const lineId = +req.params.lid;

  if (!lineLocks[userId] || lineLocks[userId].lineId !== lineId)
    return res.status(409).json({ message: "Linija je vec zakljucana" });

  let line = await Line.findOne({ where: { scenarioId, lineId } });
  if (!line) {
    line = await Line.create({ scenarioId, lineId, text: "", nextLineId: null });
  }

  const parts = splitWords(newText.join(" "));
  line.text = parts[0];
  await line.save();

  let prev = line;
  let nextId = line.lineId + 1;

  for (let i = 1; i < parts.length; i++) {
    const nl = await Line.create({
      scenarioId,
      lineId: nextId,
      text: parts[i],
      nextLineId: null
    });
    prev.nextLineId = nl.lineId;
    await prev.save();
    prev = nl;
    nextId++;
  }

  await Delta.create({
    scenarioId,
    type: "line_update",
    lineId,
    content: newText.join(" "),
    timestamp: now()
  });

  delete lineLocks[userId];
  res.json({ message: "Linija azurirana" });
});

/* 
   CHARACTER LOCK / UPDATE
*/
app.post("/api/scenarios/:sid/characters/lock", (req, res) => {
  const { userId, characterName } = req.body;
  const sid = +req.params.sid;

  characterLocks[sid] ??= {};
  if (characterLocks[sid][characterName])
    return res.status(409).json({ message: "Vec zakljucano" });

  characterLocks[sid][characterName] = userId;
  res.json({ message: "Zakljucano" });
});

app.post("/api/scenarios/:sid/characters/update", async (req, res) => {
  const { userId, oldName, newName } = req.body;
  const sid = +req.params.sid;

  if (characterLocks[sid]?.[oldName] !== userId)
    return res.status(409).json({ message: "Nije zakljucano" });

  const lines = await Line.findAll({ where: { scenarioId: sid } });

 let replaced = false;

for (const l of lines) {
  if (l.text.includes(oldName)) {
    l.text = l.text.replace(new RegExp(`\\b${oldName}\\b`, "g"), newName);
    replaced = true;
    await l.save();
  }
}


if (!replaced && lines.length > 0) {
  lines[0].text += " " + newName;
  await lines[0].save();
}


  delete characterLocks[sid][oldName];
  await Delta.create({
    scenarioId: sid,
    type: "char_rename",
    oldName,
    newName,
    timestamp: now()
  });

  res.json({ message: "Ime promijenjeno" });
});

/* 
   DELTAS
 */
app.get("/api/scenarios/:sid/deltas", async (req, res) => {
  const since = +req.query.since || 0;
  const deltas = await Delta.findAll({
    where: { scenarioId: +req.params.sid, timestamp: { [Op.gt]: since } }
  });
  res.json({ deltas });
});

/*
   CHECKPOINTS
 */
app.post("/api/scenarios/:sid/checkpoints", async (req, res) => {
  const cp = await Checkpoint.create({
    scenarioId: +req.params.sid,
    timestamp: now()
  });
  res.json(cp);
});

app.get("/api/scenarios/:sid/checkpoints", async (req, res) => {
  const cps = await Checkpoint.findAll({
    where: { scenarioId: +req.params.sid },
    order: [["timestamp", "ASC"]]
  });
  res.json(cps);
});

app.get("/api/scenarios/:sid/restore/:cid", async (req, res) => {
  const checkpoint = await Checkpoint.findByPk(+req.params.cid);
  if (!checkpoint) return res.status(404).json({ message: "Checkpoint ne postoji" });

  const scenario = await Scenario.findByPk(+req.params.sid, { include: Line });
  if (!scenario) return res.sendStatus(404);

  const deltas = await Delta.findAll({
    where: {
      scenarioId: scenario.id,
      timestamp: { [Op.lte]: checkpoint.timestamp }
    }
  });

  const content = scenario.Lines.map(l => ({
    lineId: l.lineId,
    text: l.text,
    nextLineId: l.nextLineId
  }));

  deltas.forEach(d => {
    if (d.type === "line_update") {
      const l = content.find(x => x.lineId === d.lineId);
      if (l) l.text = d.content;
    }
  });

  res.json({ id: scenario.id, title: scenario.title, content });
});

/* */
app.listen(3000, () => console.log(" Server radi na 3000"));
