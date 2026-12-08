// D-G-069 : « Ordre des rayons » — ton parcours dans ton épicerie. Tenir un rayon 2 secondes, puis le glisser à sa place
// (les autres se décalent) ; ou ▲ ▼ ; ou toucher un rayon, puis l'endroit voulu (clavier). Tenir 2 secondes le nom d'un
// rayon dans Provigo ou au garde-manger ouvre cette vue avec le rayon déjà sous le doigt. « Enregistrer » écrit l'ordre
// dans le classeur de la personne : le même au PC et au téléphone, à chacun le sien.
import { S, $, DEPTS, render, toast } from '../etat.js?v=1.29.0';
import { el, ico, patcher } from '../el.js?v=1.29.0';
import { rayons, deplacerRayon, estDefaut } from '../rayons.js?v=1.29.0';
import { TENIR_MS } from './deplacer.js?v=1.29.0';
import { enregistrerOrdre } from './provigo.js?v=1.29.0';
import { majCompteParcours } from './compte.js?v=1.29.0';

let R = null;   // { ordre, choisi, annonce }
let G = null;   // glisser : { pid, de, sur, x, y, fantome }
let T = null;   // tenir : { pid, rayon, x0, y0, x, y, cible, minuterie }
let sansClic = null;

export const parcoursOuvert = () => !!R;
const vibrer = (ms) => { try { navigator.vibrate?.(ms); } catch (_) { /* pas de vibreur */ } };
const pareil = (a, b) => a.join('|') === b.join('|');

export function ouvrirParcours() {
  if (!R) R = { ordre: rayons(), choisi: null, annonce: '' };
  dessiner(true);
}
export function fermerParcours() {
  G?.fantome?.remove(); G = null; R = null; $('#parcours')?.remove();
  document.body.style.overflow = ($('#comptesheet') || $('#sheet')) ? 'hidden' : '';
}
function enregistrer() {
  const change = !pareil(R.ordre, rayons()), ordre = R.ordre;
  fermerParcours();
  if (!change) { toast('Rien n\'a changé.'); return; }
  enregistrerOrdre(ordre);
  majCompteParcours(); render();
  toast(estDefaut(ordre) ? 'Ordre par défaut remis : enregistré dans ton classeur Google.' : 'Ton parcours est enregistré dans ton classeur Google : le même au PC et au téléphone.');
}
function bouger(de, vers, focus) {
  if (vers < 0 || vers >= R.ordre.length || de === vers) return;
  const nom = R.ordre[de];
  R.ordre = deplacerRayon(R.ordre, de, vers);
  R.annonce = `${nom} : ${vers + 1}e sur ${R.ordre.length}${vers > 0 ? `, après ${R.ordre[vers - 1]}` : ', en premier'}.`;
  vibrer(15); dessiner();
  if (focus) ($(`#parcours [data-${focus}="${vers}"]:not([disabled])`) || $(`#parcours [data-pcrayon="${vers}"]`))?.focus({ preventScroll: false });
}

function dessiner(neuf = false) {
  let n = $('#parcours');
  if (!n) { n = el('div', { id: 'parcours', class: 'sheet deplacer parcours', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'pc-h' }); document.body.append(n); }
  // Mise à jour en place (D-G-061) : le rayon tenu sous le doigt reste le même nœud ; remplacé, le navigateur perdrait
  // le geste (le toucher suit son nœud de départ) et reprendrait le défilement.
  document.body.style.overflow = 'hidden';
  const vue = G && G.sur !== null && G.sur !== G.de ? deplacerRayon(R.ordre, G.de, G.sur) : R.ordre;   // aperçu en direct
  const haut = n.scrollTop, dernier = vue.length - 1;
  patcher(n, [
    el('div', { class: 'sheet-bar' }, el('div', { class: 'wrap' }, el('span', { class: 'label' }, 'Ordre des rayons'),
      el('button', { class: 'btn icon', type: 'button', 'data-pcannuler': '', 'aria-label': 'Annuler et fermer' }, '×'))),
    el('div', { class: 'wrap dp-corps' },
      el('h2', { id: 'pc-h' }, 'Ton parcours à l\'épicerie'),
      el('p', { class: 'hint' }, 'Tiens un rayon 2 secondes, puis glisse-le à sa place : les autres se décalent. Ou touche un rayon, puis l\'endroit voulu, ou utilise ▲ ▼. La liste du Provigo et le garde-manger suivent cet ordre.'),
      el('ol', { class: 'dp-liste pc-liste' }, vue.map((r, i) => {
        const cls = ['dp-case', 'pleine', G && G.sur === i ? 'cible' : '', R.choisi === i ? 'choisie' : ''].filter(Boolean).join(' ');
        return el('li', { class: 'pc-ligne' }, el('span', { class: 'pc-num', 'aria-hidden': 'true' }, String(i + 1)),
          el('button', { class: cls, type: 'button', 'data-pcrayon': String(i), 'aria-pressed': R.choisi === i ? 'true' : null,
            'aria-label': `${r}, ${i + 1}e sur ${vue.length}${R.choisi === i ? ' (choisi : touche l\'endroit voulu)' : ''}` },
          el('span', { class: 'dp-poignee', 'aria-hidden': 'true' }, ico('move')), el('span', { class: 'dp-titre' }, r)),
          el('button', { class: 'btn icon', type: 'button', 'data-pchaut': String(i), disabled: i === 0, 'aria-label': `Monter ${r}` }, '▲'),
          el('button', { class: 'btn icon', type: 'button', 'data-pcbas': String(i), disabled: i === dernier, 'aria-label': `Descendre ${r}` }, '▼'));
      })),
      el('p', { class: 'dp-annonce', 'aria-live': 'polite' }, R.annonce || ''),
      el('div', { class: 'dp-pied' },
        el('button', { class: 'btn primary', type: 'button', 'data-pcenregistrer': '' }, ico('check'), 'Enregistrer'),
        el('button', { class: 'btn', type: 'button', 'data-pcannuler': '' }, 'Annuler')),
      el('div', { class: 'add-acts' }, el('button', { class: 'btn', type: 'button', 'data-pcdefaut': '', disabled: pareil(R.ordre, DEPTS) }, ico('reset'), 'Remettre l\'ordre par défaut')),
      el('p', { class: 'hint' }, 'Gardé dans ton classeur Google (onglet Épicerie) : le même au PC et au téléphone. Chaque personne a son propre ordre, dans son propre classeur.'))]);
  n.scrollTop = haut;
  if (neuf && !G) n.querySelector('[data-pcrayon]')?.focus({ preventScroll: true });
}

/** Clics de la vue ; vrai si le bouton lui appartient. */
export function clicParcours(b) {
  const d = b.dataset;
  if (b.id === 'parcours-btn' || b.id === 'compte-parcours') { ouvrirParcours(); return true; }
  if (!R) return false;
  if (d.pcannuler !== undefined) fermerParcours();
  else if (d.pcenregistrer !== undefined) enregistrer();
  else if (d.pcdefaut !== undefined) { R.ordre = [...DEPTS]; R.choisi = null; R.annonce = 'Ordre par défaut : touche Enregistrer pour le garder.'; dessiner(); }
  else if (d.pchaut !== undefined) bouger(+d.pchaut, +d.pchaut - 1, 'pchaut');
  else if (d.pcbas !== undefined) bouger(+d.pcbas, +d.pcbas + 1, 'pcbas');
  else if (d.pcrayon !== undefined) {                       // toucher un rayon, puis l'endroit voulu
    const i = +d.pcrayon;
    if (R.choisi === null) { R.choisi = i; R.annonce = `${R.ordre[i]} : touche l'endroit où le mettre.`; dessiner(); }
    else if (R.choisi === i) { R.choisi = null; R.annonce = ''; dessiner(); }
    else { const de = R.choisi; R.choisi = null; bouger(de, i); }
    $(`#parcours [data-pcrayon="${i}"]`)?.focus({ preventScroll: true });
  } else return false;
  return true;
}

/* ---------- tenir 2 s, puis glisser (doigt ou souris) ---------- */
function annulerTenir() { if (!T) return; clearTimeout(T.minuterie); T.cible.classList.remove('tenir'); T = null; }
function placer() { if (G?.fantome) G.fantome.style.transform = `translate(${Math.round(G.x)}px, ${Math.round(G.y)}px) translate(-50%, -65%)`; }
function caseSous(x, y) { const c = document.elementFromPoint(x, y)?.closest?.('#parcours .pc-ligne'); const b = c?.querySelector('[data-pcrayon]'); return b ? +b.dataset.pcrayon : null; }
function defiler(y) { const n = $('#parcours'); if (!n) return; if (y < 90) n.scrollTop -= 12; else if (y > window.innerHeight - 90) n.scrollTop += 12; }
function activer() {
  const t = T; T = null; if (!t) return;
  t.cible.classList.remove('tenir');
  ouvrirParcours();
  const de = R.ordre.indexOf(t.rayon); if (de < 0) return;
  R.choisi = null; R.annonce = '';
  G = { pid: t.pid, de, sur: de, x: t.x, y: t.y };
  G.fantome = el('div', { class: 'dp-fantome', 'aria-hidden': 'true' }, ico('move'), t.rayon);
  document.body.append(G.fantome); placer(); dessiner();
  // le rayon pris sous le doigt reste visible (venu de Provigo ou du garde-manger, la liste peut être plus bas)
  $(`#parcours [data-pcrayon="${de}"]`)?.scrollIntoView?.({ block: 'nearest' });
  vibrer(30);
}
function finir(annule) {
  const g = G; G = null; g.fantome?.remove();
  sansClic = { jusqua: Date.now() + 400 };
  if (!annule && g.sur !== null && g.sur !== g.de) bouger(g.de, g.sur);
  else if (R) dessiner();
}
document.addEventListener('pointerdown', (e) => {
  if (e.button > 0) return;
  let cible = null, rayon = null;
  if (R) { cible = e.target.closest?.('#parcours [data-pcrayon]'); rayon = cible && R.ordre[+cible.dataset.pcrayon]; }
  else if (S.view === 'provigo' || S.view === 'livre') { const h = e.target.closest?.('#main [data-rayon] > .rayon-tete, #main .rayon-tete[data-rayon]'); cible = h; rayon = h && (h.dataset.rayon || h.parentElement.dataset.rayon); }
  if (!cible || !rayon) return;
  annulerTenir();
  T = { pid: e.pointerId, rayon, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, cible, minuterie: setTimeout(activer, TENIR_MS) };
  cible.classList.add('tenir');
});
document.addEventListener('pointermove', (e) => {
  if (T && e.pointerId === T.pid) { if (Math.hypot(e.clientX - T.x0, e.clientY - T.y0) > 12) annulerTenir(); else { T.x = e.clientX; T.y = e.clientY; } return; }
  if (!G || e.pointerId !== G.pid) return;
  G.x = e.clientX; G.y = e.clientY; placer(); defiler(G.y);
  const sur = caseSous(G.x, G.y);
  if (sur !== null && sur !== G.sur) { G.sur = sur; dessiner(); }
});
document.addEventListener('pointerup', (e) => {
  if (T && e.pointerId === T.pid) { annulerTenir(); return; }   // relâché avant 2 s : le toucher reste un toucher
  if (G && e.pointerId === G.pid) finir(false);
});
document.addEventListener('pointercancel', (e) => {
  if (T && e.pointerId === T.pid) annulerTenir();
  if (G && e.pointerId === G.pid) finir(true);
});
// Pendant qu'on glisse, le doigt ne fait pas défiler la page (sinon le navigateur annule le geste).
document.addEventListener('touchmove', (e) => { if (G) e.preventDefault(); }, { passive: false });
document.addEventListener('contextmenu', (e) => { if (T || G) e.preventDefault(); });
// Le relâchement d'un glisser ne doit pas « toucher » ce qui est dessous.
document.addEventListener('click', (e) => {
  const c = sansClic; if (!c) return;
  sansClic = null;
  if (Date.now() < c.jusqua && e.target.closest?.('#parcours [data-pcrayon], #main .rayon-tete')) { e.stopPropagation(); e.preventDefault(); }
}, true);
