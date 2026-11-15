// Lecture de la trace commune, par la porte Python du container agents.
const { execFile } = require('child_process');
const path = require('path');
const { DEPOT, RACINE } = require('../http');
function lire(apres, avant) {
  const args = [path.join(DEPOT, 'scripts', 'fil_boucle.py'), '--racine', RACINE];
  if (apres !== null) args.push('--apres', String(apres));
  if (avant !== null) args.push('--avant', String(avant));
  return new Promise((resolve, reject) => {
    execFile(process.env.PYTHON || 'python', args,
      {windowsHide:true, timeout:15000, maxBuffer:32*1024*1024, encoding:'utf8',
       env:{...process.env, PYTHONIOENCODING:'utf-8', PYTHONDONTWRITEBYTECODE:'1'}},
      (err, stdout) => {
        if (err) return reject(err);
        try { resolve(JSON.parse(stdout)); } catch (e) { reject(e); }
      });
  });
}
module.exports = { lire };
