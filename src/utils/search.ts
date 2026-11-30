// Recherche « intelligente » : mots dans n'importe quel ordre, sans accents ni ponctuation,
// petits mots ignorés, préfixes acceptés (« contr » → contrat) et synonymes courants.

const STOP = new Set(
  'de du des la le les l d un une et en a au aux mon ma mes ton ta tes son sa ses pour par sur avec chez dans ou the of'.split(' '),
)

/** Groupes de synonymes (chaque mot du groupe trouve les autres) */
const SYNONYMS: string[][] = [
  ['contrat', 'cdi', 'cdd', 'embauche'],
  ['travail', 'emploi', 'job', 'boulot', 'cdi', 'employeur'],
  ['paie', 'paye', 'salaire', 'bulletin', 'fiche'],
  ['rib', 'iban', 'bic', 'bancaire', 'banque'],
  ['impot', 'impots', 'fiscal', 'avis', 'declaration', 'taxe', 'cfe'],
  ['mutuelle', 'complementaire', 'tiers', 'generation'],
  ['secu', 'securite', 'vitale', 'ameli', 'cpam', 'assurance'],
  ['identite', 'cni', 'cin', 'passeport', 'piece'],
  ['carte', 'grise', 'immatriculation'],
  ['voiture', 'auto', 'vehicule', 'peugeot', '208'],
  ['logement', 'appartement', 'appart', 'studio', 'bail', 'location', 'loyer'],
  ['domicile', 'justificatif', 'edf', 'electricite'],
  ['diplome', 'master', 'licence', 'dut', 'bac', 'brevet', 'releve', 'notes'],
  ['medecin', 'docteur', 'dr', 'sante', 'medical'],
  ['dentiste', 'dent', 'dentaire', 'couronne', 'prothese'],
  ['facture', 'devis', 'client'],
  ['entreprise', 'siret', 'siren', 'urssaf', 'emve', 'auto-entreprise', 'micro'],
  ['voyage', 'vol', 'avion', 'hotel', 'reservation', 'billet'],
  ['stage', 'convention', 'alternance', 'apprentissage'],
  ['telephone', 'tel', 'portable', 'mobile', 'forfait'],
]

export const normalize = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[_\-./'’()#,;:]+/g, ' ')

/** Singulier approximatif : « impots » → « impot », « notes » → « note » */
const stem = (t: string) => (t.length > 3 && /[sx]$/.test(t) ? t.slice(0, -1) : t)

export const tokens = (s: string) =>
  normalize(s)
    .split(/\s+/)
    .filter((t) => t && !STOP.has(t))
    .map(stem)

function variants(t: string) {
  const out = new Set([t])
  for (const g of SYNONYMS) if (g.some((w) => stem(w) === t || (t.length >= 4 && stem(w).startsWith(t)))) g.forEach((w) => out.add(stem(w)))
  return [...out]
}

/** Prépare une requête : liste de groupes de variantes, un par mot significatif */
export const parseQuery = (q: string) => tokens(q).map(variants)

/** Vrai si chaque mot de la requête (ou un synonyme) apparaît comme début d'un mot du texte */
export function matches(query: string[][], text: string) {
  if (!query.length) return false
  const words = tokens(text)
  return query.every((vs) => vs.some((v) => words.some((w) => w.startsWith(v))))
}

/**
 * Score pour trier : les mots trouvés dans le nom comptent plus que dans le reste,
 * et les mots de la requête qui se suivent dans le nom donnent un bonus.
 */
export function score(query: string[][], name: string, rest = '') {
  const nameWords = tokens(name)
  const restWords = new Set(tokens(rest))
  const has = (words: Iterable<string>, v: string) => [...words].some((w) => w.startsWith(v))
  let n = 0
  for (const vs of query) {
    if (has(nameWords, vs[0])) n += 4
    else if (vs.some((v) => has(nameWords, v))) n += 2
    else if (vs.some((v) => has(restWords, v))) n += 1
  }
  const phrase = query.map((vs) => vs[0]).join(' ')
  if (query.length > 1 && nameWords.join(' ').includes(phrase)) n += 6
  return n
}
