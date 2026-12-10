// Ce que le dragonnier voit d'en haut après une passe d'intimidation (sans flamme) : une phrase pour le compte rendu
// de SON camp. Sans elle, un rempart qui se tait pour une autre raison (des arbalètes qu'on recharge) passait pour
// l'effet du dragon, et le souverain recommençait une passe qui ne lui rapportait que de la colère.
// Aucun nombre de troupes : il dit ce qu'il a vu faire, pas ce qu'il a compté.
export function vuDenHaut({ baissees = 0, tiennent = 0, ebranlees = 0, rompues = 0, moralDu = 0, fermes = 0, dedans = false } = {}) {
  const L = [];
  if (rompues) L.push('des troupes ont lâché pied sous la passe');
  if (ebranlees) L.push('des troupes ont flotté sans rompre');
  if (moralDu) L.push("des troupes peu sûres sont sous la passe : on saura à leur test de moral si elles tiennent");
  if (baissees && !tiennent) L.push("le rempart s'est terré derrière son parapet : il ne tire plus sur le pied du mur cette heure");
  else if (baissees) L.push("une partie du rempart s'est terrée derrière le parapet, le reste est resté aux créneaux et tire toujours");
  else if (tiennent) L.push('le rempart est resté à ses créneaux et tire toujours');
  if (!rompues && !ebranlees && !moralDu && !baissees) L.push(fermes ? "personne n'a rompu ni quitté son poste : ce sont des troupes aguerries, un dragon qui ne brûle pas ne les ébranle pas" : "il n'y avait personne à effrayer sous la passe");
  if (dedans) L.push('la ville a vu le dragon raser ses toits : la colère du quartier monte contre son camp');
  return L.join(' ; ') + (baissees ? '.' : ". Un rempart qui se tait sans s'être terré ne le doit pas au dragon.");
}
