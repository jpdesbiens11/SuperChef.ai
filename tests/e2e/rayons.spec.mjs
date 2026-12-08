// D-G-069 : une seule liste par rayon (recettes et articles à soi), dans l'ordre du parcours de chacun, gardé dans son
// classeur ; tenir 2 s un rayon pour le glisser ; Épicerie sèche scindée, garde-manger reclassé et groupé par rayon.
import { test, expect } from '@playwright/test';
import { brancher } from './outils.mjs';
import { LIVRE } from './fixture.mjs';

const DEFAUT = ['Fruits et légumes', 'Charcuterie et fromages', 'Viandes', 'Poissonnerie', 'Boulangerie', 'Produits ménagers', 'Hygiène et santé',
  'Conserves', 'Pâtes et sauces', 'Barres et céréales', 'Base de cuisine', 'Épices', 'Biscuits, chips et chocolat', 'Boissons, eau et bière',
  'Produits laitiers et œufs', 'Produits congelés'];

async function demarrer(page) {
  const erreurs = [];
  page.on('pageerror', (e) => erreurs.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') erreurs.push(m.text()); });
  await page.addInitScript(() => localStorage.setItem('superchef-provigo-masquer', 'non'));
  const b = await brancher(page);
  await page.goto('./');
  await page.getByRole('button', { name: 'Se connecter avec Google' }).click();
  await page.locator('#fichier-import').setInputFiles({ name: 'livre.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(LIVRE)) });
  await page.locator('#lancer-import').click();
  await expect(page.getByRole('heading', { name: 'Import terminé.' })).toBeVisible();
  await page.locator('[data-compteclose]').click();
  return { ...b, erreurs };
}
const onglet = (sim, nom) => { const t = [...sim.classeurs.values()][0].onglets[nom]; const h = t[0]; return t.slice(1).map((l) => Object.fromEntries(h.map((c, j) => [c, l[j] ?? '']))); };
const ordreClasseur = (sim) => onglet(sim, 'Épicerie').find((r) => r.id === 'e-p-ordre-rayons')?.Rayon || null;
const rayonsProvigo = (page) => page.locator('#main > .dept').evaluateAll((ds) => ds.map((d) => d.dataset.rayon));
async function ajouter(page, ...noms) {
  for (const n of noms) {
    await page.locator('#epi-nom').fill(n);
    await page.locator('#epi-nom').press('Enter');
    await expect(page.locator('#epi-nom')).toHaveValue('');
  }
}
const centre = async (loc) => { await loc.scrollIntoViewIfNeeded(); const b = await loc.boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };
/** Doigt (Galaxy S25, vrais événements tactiles) ou souris (PC), comme pour déplacer les soupers. */
function geste(page, tactile) {
  let cdp = null;
  const t = async (type, p) => { cdp ||= await page.context().newCDPSession(page); await cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [{ x: p.x, y: p.y, id: 1 }] : [] }); };
  return {
    async bas(p) { if (tactile) await t('touchStart', p); else { await page.mouse.move(p.x, p.y); await page.mouse.down(); } },
    async vers(p, de) {
      if (!tactile) return page.mouse.move(p.x, p.y, { steps: 8 });
      for (let k = 1; k <= 8; k++) await t('touchMove', { x: de.x + ((p.x - de.x) * k) / 8, y: de.y + ((p.y - de.y) * k) / 8 });
    },
    async haut() { if (tactile) await t('touchEnd'); else await page.mouse.up(); }
  };
}

test('D-G-069 : une seule liste par rayon dans l\'ordre du parcours ; le garde-manger et le classeur passent aux nouveaux rayons', async ({ page }) => {
  const { sim, erreurs } = await demarrer(page);
  // L'huile d'olive était dans l'Épicerie sèche : réécrite dans le classeur, en Base de cuisine.
  await expect.poll(() => onglet(sim, 'Inventaire').find((r) => r.Nom === 'Huile d\'olive')?.['Département']).toBe('Base de cuisine');
  await page.locator('[data-go="provigo"]').click();
  await expect(page.locator('.glrow').first()).toBeVisible();
  await ajouter(page, 'Bananes', 'Jambon tranché', 'Farine', 'Essuie-tout', 'Croustilles', 'Bière');
  // Les ingrédients des recettes et tes articles sont dans les mêmes rayons, dans l'ordre du parcours.
  const fl = page.locator('#main > .dept[data-rayon="Fruits et légumes"]');
  await expect(fl.locator('.glrow.libre')).toHaveText(/Bananes/);
  await expect(fl.locator('.glrow:not(.libre)').first()).toBeVisible();
  await expect(page.locator('#main > .dept[data-rayon="Charcuterie et fromages"] .glrow.libre')).toHaveText(/Jambon tranché/);
  await expect(page.locator('#main > .dept[data-rayon="Base de cuisine"] .glrow.libre')).toHaveText(/Farine/);
  await expect(page.locator('#main > .dept[data-rayon="Produits ménagers"] .glrow.libre')).toHaveText(/Essuie-tout/);
  await expect(page.locator('#main > .dept[data-rayon="Biscuits, chips et chocolat"] .glrow.libre')).toHaveText(/Croustilles/);
  await expect(page.locator('#main > .dept[data-rayon="Boissons, eau et bière"] .glrow.libre')).toHaveText(/Bière/);
  const vus = await rayonsProvigo(page);
  expect(vus).toEqual(DEFAUT.filter((d) => vus.includes(d)));
  expect(vus.indexOf('Charcuterie et fromages')).toBeLessThan(vus.indexOf('Produits ménagers'));
  await expect(page.locator('.epi-libre .glrow')).toHaveCount(0);            // plus de liste à part sous les recettes
  await expect(page.locator('.epi-libre')).toContainText('rangés dans la liste ci-dessus');
  // Le rayon choisi à la main suit aussi l'ordre.
  await expect(page.locator('#epi-rayon option')).toHaveText(['Rayon auto', ...DEFAUT]);

  // Garde-manger : groupé par rayon dans chaque zone, dans le même ordre.
  await page.locator('[data-go="livre"]').click();
  const gm = page.locator('.zone').filter({ has: page.locator('h3', { hasText: /^Garde-manger/ }) });
  await expect(gm.locator('.inv-groupe', { has: page.locator('h4', { hasText: 'Base de cuisine' }) })).toContainText('Huile d\'olive');
  const groupes = await gm.locator('h4.inv-rayon').evaluateAll((hs) => hs.map((h) => h.dataset.rayon));
  expect(groupes).toEqual(DEFAUT.filter((d) => groupes.includes(d)));
  expect(erreurs).toEqual([]);
});

test('D-G-069 : Compte → Ordre des rayons, ▲ ▼, enregistré dans le classeur, le même après rechargement', async ({ page }) => {
  const { sim, erreurs } = await demarrer(page);
  await page.locator('#comptebtn').click();
  await expect(page.locator('#compte-parcours-ligne')).toContainText('ordre par défaut');
  await page.locator('#compte-parcours').click();
  await expect(page.locator('#parcours [data-pcrayon]')).toHaveText(DEFAUT);
  // La boulangerie monte en 2e : ▲ trois fois (le focus suit le rayon).
  for (const i of [4, 3, 2]) await page.locator(`#parcours [data-pchaut="${i}"]`).click();
  await expect(page.locator('#parcours .dp-annonce')).toHaveText('Boulangerie : 2e sur 16, après Fruits et légumes.');
  await expect(page.locator('#parcours [data-pchaut="1"]')).toBeFocused();
  // Toucher un rayon, puis l'endroit voulu (au clavier aussi) : les congelés juste après les viandes.
  await page.locator('#parcours [data-pcrayon="15"]').click();
  await page.locator('#parcours [data-pcrayon="4"]').click();
  const attendu = ['Fruits et légumes', 'Boulangerie', 'Charcuterie et fromages', 'Viandes', 'Produits congelés', 'Poissonnerie', ...DEFAUT.slice(5, 15)];
  await expect(page.locator('#parcours [data-pcrayon]')).toHaveText(attendu);
  await page.locator('[data-pcenregistrer]').click();
  await expect(page.locator('#parcours')).toHaveCount(0);
  await expect(page.locator('#toast')).toContainText('enregistré dans ton classeur Google');
  await expect.poll(() => ordreClasseur(sim)).toBe(attendu.join(' > '));
  await expect(page.locator('#compte-parcours-ligne')).toContainText('ton parcours');
  await page.locator('[data-compteclose]').click();

  await page.locator('[data-go="provigo"]').click();
  await ajouter(page, 'Bagels', 'Jambon tranché', 'Frites surgelées');
  const vus = await rayonsProvigo(page);
  expect(vus).toEqual(attendu.filter((d) => vus.includes(d)));
  await expect(page.locator('#epi-rayon option').nth(2)).toHaveText('Boulangerie');

  // Rechargement (ou l'autre appareil) : l'ordre revient du classeur.
  await page.reload();
  await page.getByRole('button', { name: /Continuer|Se connecter/ }).click();
  await page.locator('[data-go="provigo"]').click();
  await expect(page.locator('#main > .dept').first()).toBeVisible();
  expect(await rayonsProvigo(page)).toEqual(vus);
  // « Ordre des rayons » dans Provigo, puis l'ordre par défaut : la ligne quitte le classeur.
  await page.locator('#parcours-btn').click();
  await expect(page.locator('#parcours [data-pcrayon]')).toHaveText(attendu);
  await page.locator('[data-pcdefaut]').click();
  await expect(page.locator('#parcours [data-pcrayon]')).toHaveText(DEFAUT);
  await expect(page.locator('[data-pcdefaut]')).toBeDisabled();
  await page.locator('[data-pcenregistrer]').click();
  await expect.poll(() => ordreClasseur(sim)).toBe(null);
  expect(await rayonsProvigo(page)).toEqual(DEFAUT.filter((d) => vus.includes(d)));
  expect(erreurs).toEqual([]);
});

test('D-G-069 : tenir 2 s le nom d\'un rayon, puis le glisser (au doigt ou à la souris)', async ({ page }, info) => {
  const tactile = info.project.name === 's25';
  const { sim, erreurs } = await demarrer(page);
  const g = geste(page, tactile);
  await page.locator('[data-go="provigo"]').click();
  await ajouter(page, 'Jambon tranché', 'Essuie-tout');
  const tete = page.locator('#main > .dept[data-rayon="Produits ménagers"] > h3');

  // Un toucher court reste un toucher : rien ne s'ouvre.
  let p = await centre(tete);
  await g.bas(p); await page.waitForTimeout(250); await g.haut();
  await page.waitForTimeout(300);
  await expect(page.locator('#parcours')).toHaveCount(0);

  // Tenir 2 s : « Ordre des rayons » s'ouvre avec le rayon sous le doigt ; le glisser en tête, sans lever le doigt.
  p = await centre(tete);
  await g.bas(p); await page.waitForTimeout(2200);
  await expect(page.locator('#parcours')).toBeVisible();
  await expect(page.locator('.dp-fantome')).toHaveText(/Produits ménagers/);
  const cible = await (async () => { const b = await page.locator('#parcours [data-pcrayon="0"]').boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; })();
  await g.vers(cible, p);
  await expect(page.locator('#parcours [data-pcrayon="0"]')).toHaveText('Produits ménagers');   // l'aperçu, avant de relâcher
  await g.haut();
  await expect(page.locator('.dp-fantome')).toHaveCount(0);
  await expect(page.locator('#parcours .dp-annonce')).toHaveText('Produits ménagers : 1e sur 16, en premier.');

  // Au doigt, glisser sans tenir fait défiler la liste (16 rayons dépassent l'écran) et ne déplace rien.
  if (tactile) {
    const ici = await centre(page.locator('#parcours [data-pcrayon="8"]'));
    await g.bas(ici); await g.vers({ x: ici.x, y: ici.y - 220 }, ici); await g.haut();
    await expect.poll(() => page.locator('#parcours').evaluate((n) => n.scrollTop)).toBeGreaterThan(50);
    await expect(page.locator('#parcours [data-pcrayon="8"]')).toHaveText(DEFAUT[8]);
    await expect(page.locator('#parcours [aria-pressed="true"]')).toHaveCount(0);
    await page.waitForTimeout(800);                                         // la liste finit de filer
    await page.locator('#parcours').evaluate((n) => { n.scrollTop = 0; });
    await page.waitForTimeout(200);
  }
  // Dans la vue aussi : tenir 2 s un rayon, puis le descendre de trois places (le relâchement ne « touche » rien).
  const de = await centre(page.locator('#parcours [data-pcrayon="2"]'));
  const vers = await centre(page.locator('#parcours [data-pcrayon="5"]'));
  await g.bas(de); await page.waitForTimeout(2200);
  await expect(page.locator('.dp-fantome')).toHaveText(/Charcuterie et fromages/);
  await g.vers(vers, de); await g.haut();
  const attendu = ['Produits ménagers', 'Fruits et légumes', 'Viandes', 'Poissonnerie', 'Boulangerie', 'Charcuterie et fromages', ...DEFAUT.slice(6)];
  await expect(page.locator('#parcours [data-pcrayon]')).toHaveText(attendu);
  await expect(page.locator('#parcours [aria-pressed="true"]')).toHaveCount(0);
  await page.locator('[data-pcenregistrer]').click();
  await expect.poll(() => ordreClasseur(sim)).toBe(attendu.join(' > '));
  await expect(page.locator('#main > .dept').first()).toHaveAttribute('data-rayon', 'Produits ménagers');
  const vus = await rayonsProvigo(page);
  expect(vus).toEqual(attendu.filter((d) => vus.includes(d)));
  expect(erreurs).toEqual([]);
});
