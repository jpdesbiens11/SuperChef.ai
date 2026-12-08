// D-G-069 : rayons du parcours de JP, Épicerie sèche scindée en allées, ordre propre à chaque personne (dans son classeur).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEPTS } from '../../dist/js/etat.js';
import { deptOf, zoneOf } from '../../dist/js/cuisine.js';
import { rayonAJour, rayonDe } from '../../dist/js/epicerie.js';
import { ordonner, lireOrdre, texteOrdre, estDefaut, deplacerRayon } from '../../dist/js/rayons.js';
import { creerDrive } from '../../dist/js/drive.js';
import { ouvrirOuCreer, ajouterObjets, lireOnglet, ecrirePlusieurs } from '../../dist/js/store.js';
import { creerDriveSimule } from './drive-simule.mjs';

test('D-G-069 : l\'ordre par défaut suit le parcours de JP (le frais, puis les allées, laitiers et congelés à la fin)', () => {
  assert.deepEqual(DEPTS, ['Fruits et légumes', 'Charcuterie et fromages', 'Viandes', 'Poissonnerie', 'Boulangerie',
    'Produits ménagers', 'Hygiène et santé', 'Conserves', 'Pâtes et sauces', 'Barres et céréales', 'Base de cuisine', 'Épices',
    'Biscuits, chips et chocolat', 'Boissons, eau et bière', 'Produits laitiers et œufs', 'Produits congelés']);
  assert.ok(!DEPTS.includes('Épicerie sèche'));
});

test('D-G-069 : un ordre enregistré est complété, sans doublon ni rayon inconnu', () => {
  assert.deepEqual(ordonner(null), DEPTS);
  const mien = ['Fruits et légumes', 'Boulangerie', 'Charcuterie et fromages', 'Viandes', 'Poissonnerie'];
  const o = ordonner(mien);
  assert.equal(o.length, DEPTS.length);
  assert.deepEqual(o.filter((d) => mien.includes(d)), mien);          // ton ordre est gardé
  assert.equal(o[o.indexOf('Boulangerie') + 1], 'Produits ménagers');   // le reste suit son voisin par défaut
  // un rayon manquant se glisse après son voisin d'avant
  const sansBase = DEPTS.filter((d) => d !== 'Base de cuisine').reverse();
  const r = ordonner(sansBase);
  assert.equal(r[r.indexOf('Barres et céréales') + 1], 'Base de cuisine');
  // ancien nom : renommé ; inconnu et doublon : ignorés
  assert.equal(ordonner(['Entretien', 'Fruits et légumes', 'Fruits et légumes', 'Rayon fantôme'])[0], 'Produits ménagers');
  assert.equal(new Set(ordonner(['Viandes', 'Viandes'])).size, DEPTS.length);
});

test('D-G-069 : l\'ordre s\'écrit lisiblement dans le classeur et se relit', () => {
  const o = deplacerRayon(DEPTS, 1, 4);   // charcuterie et fromages après la boulangerie
  const t = texteOrdre(o);
  assert.match(t, /^Fruits et légumes > Viandes > Poissonnerie > Boulangerie > Charcuterie et fromages > /);
  assert.deepEqual(lireOrdre(t), o);
  assert.equal(lireOrdre(''), null);
  assert.ok(estDefaut(DEPTS)); assert.ok(!estDefaut(o));
  assert.deepEqual(deplacerRayon(DEPTS, 4, 1).slice(0, 3), ['Fruits et légumes', 'Boulangerie', 'Charcuterie et fromages']);
  assert.deepEqual(deplacerRayon(DEPTS, 0, 99), DEPTS);
});

test('D-G-069 : les anciens rayons passent aux nouveaux (renommés ou reclassés d\'après le nom)', () => {
  assert.equal(rayonAJour('Entretien', 'Essuie-tout'), 'Produits ménagers');
  assert.equal(rayonAJour('Surgelés', 'Frites'), 'Produits congelés');
  assert.equal(rayonAJour('Épicerie sèche', 'Farine tout usage'), 'Base de cuisine');
  assert.equal(rayonAJour('Épicerie sèche', 'Spaghetti'), 'Pâtes et sauces');
  assert.equal(rayonAJour('Épicerie sèche', 'Sirop d\'érable'), 'Barres et céréales');
  assert.equal(rayonAJour('Épicerie sèche', 'Ketchup Heinz'), 'Pâtes et sauces');
  assert.equal(rayonAJour('Collations et boissons', 'Bière'), 'Boissons, eau et bière');
  assert.equal(rayonAJour('Collations et boissons', 'Barres tendres'), 'Barres et céréales');
  assert.equal(rayonAJour('Collations et boissons', 'Croustilles'), 'Biscuits, chips et chocolat');
  assert.equal(rayonAJour('', 'Huile d\'olive'), 'Base de cuisine');
  assert.equal(rayonAJour('Viandes', 'Tofu'), 'Viandes');               // un rayon d'aujourd'hui reste tel quel
  assert.equal(rayonDe('Gochujang', { gochujang: 'Épicerie sèche' }), 'Base de cuisine');   // rayon appris périmé : ignoré
});

test('D-G-069 : ingrédients des recettes rangés dans les nouvelles allées', () => {
  const cas = {
    '500 g de spaghettis': 'Pâtes et sauces', '30 ml de sauce soya': 'Pâtes et sauces', '15 ml de moutarde de Dijon': 'Pâtes et sauces',
    '250 ml de riz basmati': 'Pâtes et sauces', '125 ml de ketchup': 'Pâtes et sauces',
    '500 ml de farine tout usage': 'Base de cuisine', '10 ml de poudre à pâte': 'Base de cuisine', '30 ml d\'huile d\'olive': 'Base de cuisine',
    '15 ml de vinaigre de riz': 'Base de cuisine', '500 ml de bouillon de poulet': 'Base de cuisine', '60 ml de cassonade': 'Base de cuisine',
    '60 ml de sirop d\'érable': 'Barres et céréales', '30 ml de miel': 'Barres et céréales', '250 ml de flocons d\'avoine': 'Barres et céréales',
    '30 ml de beurre d\'arachide': 'Barres et céréales', '125 ml de café fort': 'Barres et céréales',
    '1 sac de croustilles de maïs': 'Biscuits, chips et chocolat', '250 ml de vin blanc': 'Boissons, eau et bière',
    '500 ml de petits pois surgelés': 'Produits congelés', '1 abaisse de pâte feuilletée': 'Produits congelés',
    '227 g de champignons tranchés': 'Fruits et légumes', '2 bananes très mûres': 'Fruits et légumes', '1 pâte à pizza du commerce': 'Boulangerie',
    '1 boîte de tomates en dés': 'Conserves', '2 c. à café de sel': 'Épices', '1 pincée de noix de muscade': 'Épices',
    '250 ml de lait d\'amande': 'Produits laitiers et œufs', '2 œufs': 'Produits laitiers et œufs', '1 ingrédient inconnu': 'Base de cuisine'
  };
  for (const [ligne, rayon] of Object.entries(cas)) assert.equal(deptOf(ligne), rayon, ligne);
  assert.equal(zoneOf('Produits ménagers'), 'Maison');
  assert.equal(zoneOf('Produits congelés'), 'Congélateur');
  assert.equal(zoneOf('Pâtes et sauces'), 'Garde-manger');
  assert.equal(zoneOf('Charcuterie et fromages'), 'Frigo');
});

test('D-G-069 : plusieurs lignes réécrites en une lecture et une écriture, retrouvées par leur id', async () => {
  const sim = creerDriveSimule();
  const drive = creerDrive({ jetonValide: async () => 'jeton-test', fetch: sim.fetch });
  const { classeur } = await ouvrirOuCreer(drive, { nomDossier: 'SuperChef.ai', nomClasseur: 'SuperChef.ai — Livre', version: '1.29.0' });
  await ajouterObjets(drive, classeur.id, 'Inventaire', [
    { id: 'i-a', Nom: 'Farine', Zone: 'Garde-manger', 'Département': 'Épicerie sèche' },
    { id: 'i-b', Nom: 'Essuie-tout', Zone: 'Maison', 'Département': 'Entretien' },
    { id: 'i-c', Nom: 'Lait', Zone: 'Frigo', 'Département': 'Produits laitiers et œufs' }]);
  const rows = await lireOnglet(drive, classeur.id, 'Inventaire');
  rows[0]._ligne = 99;                                                   // ligne déplacée ailleurs : retrouvée par l'id
  const avant = sim.appels.length;
  const n = await ecrirePlusieurs(drive, classeur.id, 'Inventaire', [
    { obj: rows[0], valeurs: { 'Département': 'Base de cuisine' } },
    { obj: rows[1], valeurs: { 'Département': 'Produits ménagers' } },
    { obj: { id: 'i-disparu' }, valeurs: { 'Département': 'Viandes' } }]);
  assert.equal(n, 2);
  assert.equal(sim.appels.length - avant, 2);                            // une lecture de la colonne A, une écriture
  assert.equal(rows[0]._ligne, 2); assert.equal(rows[0]['Département'], 'Base de cuisine');
  const apres = await lireOnglet(drive, classeur.id, 'Inventaire');
  assert.deepEqual(apres.map((r) => r['Département']), ['Base de cuisine', 'Produits ménagers', 'Produits laitiers et œufs']);
});
