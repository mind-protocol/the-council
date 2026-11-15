import { spawn } from "node:child_process";
import assert from "node:assert/strict";

const child = spawn(process.execPath, ["server.mjs"], { stdio: ["ignore", "pipe", "inherit"] });
try {
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("serveur non prêt")), 3000);
    child.stdout.once("data", () => { clearTimeout(timer); resolve(); });
    child.once("exit", (code) => reject(new Error(`serveur arrêté: ${code}`)));
  });
  const page = await fetch("http://127.0.0.1:4173/");
  const module = await fetch("http://127.0.0.1:4173/lib/equation.mjs");
  assert.equal(page.status, 200);
  assert.match(await page.text(), /L’Équation n°1/);
  assert.equal(module.status, 200);
  assert.match(await module.text(), /calculerConfiance/);
  console.log(JSON.stringify({ page: 200, module: 200, contenu: "vérifié" }));
} finally {
  child.kill();
}
