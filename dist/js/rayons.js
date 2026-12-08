// D-G-069 : l'ordre des rayons suit le parcours de chaque personne dans son épicerie. Il est gardé dans son classeur
// (onglet Épicerie, une ligne Genre « pref », Rayon = « Fruits et légumes > Charcuterie et fromages > … ») : le même
// au PC et au téléphone. Un rayon que l'ordre enregistré ne connaît pas (ajouté dans une version plus récente) se
// glisse à sa place par défaut. Sans DOM : testé à part.
import { S, DEPTS } from './etat.js?v=1.29.0';
import { ANCIENS_RAYONS } from './epicerie.js?v=1.29.0';

export const ID_ORDRE = 'e-p-ordre-rayons';
const SEP = ' > ';

// Ordre complet et sans doublon : les rayons connus dans l'ordre donné, puis chaque rayon manquant juste après son
// voisin d'avant dans l'ordre par défaut (en tête s'il n'en a aucun).
export function ordonner(ordre) {
  const out = [];
  for (const r of Array.isArray(ordre) ? ordre : []) {
    const d = DEPTS.includes(r) ? r : ANCIENS_RAYONS[r];
    if (d && !out.includes(d)) out.push(d);
  }
  DEPTS.forEach((d, i) => {
    if (out.includes(d)) return;
    const avant = DEPTS.slice(0, i).reverse().find((x) => out.includes(x));
    out.splice(avant ? out.indexOf(avant) + 1 : 0, 0, d);
  });
  return out;
}
export const lireOrdre = (texte) => { const l = String(texte || '').split('>').map((x) => x.trim()).filter(Boolean); return l.length ? ordonner(l) : null; };
export const texteOrdre = (ordre) => ordonner(ordre).join(SEP);
export const estDefaut = (ordre) => ordonner(ordre).every((d, i) => d === DEPTS[i]);

// L'ordre de la personne connectée (ou l'ordre par défaut).
export const rayons = () => ordonner(S.prov.ordre || DEPTS);

// Déplace le rayon de la position « de » à la position « vers » (les autres glissent d'une place).
export function deplacerRayon(ordre, de, vers) {
  const l = [...ordre];
  if (de === vers || de < 0 || vers < 0 || de >= l.length || vers >= l.length) return l;
  const [r] = l.splice(de, 1);
  l.splice(vers, 0, r);
  return l;
}
