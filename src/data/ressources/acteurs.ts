export interface ClassementActeurs {
  pays: string;
  paysNom: string;
  ressource: string;
  ressourceNom: string;
  annee: number;
  mesure: string;
  unite: string;
  source: string;
  url: string;
  note: string;
  total?: number;
  lignes: readonly (readonly [nom: string, valeur: number])[];
}

export const ACTEURS: readonly ClassementActeurs[] = [
  {
    pays: "152", paysNom: "Chili", ressource: "cuivre", ressourceNom: "Cuivre", annee: 2025,
    mesure: "Cuivre contenu dans la production minière", unite: "t", total: 5388000,
    source: "Cochilco · production par entreprises",
    url: "https://boletin.cochilco.cl/productos/boletin.asp?anio=2026&mes=09&tabla=tabla22",
    note: "Entreprises et opérations nommées par Cochilco, sans regroupement par maison mère. Les divisions de Codelco ne sont pas comptées en plus du total de Codelco.",
    lignes: [["Codelco", 1412400], ["Minera Escondida", 1345100], ["Collahuasi", 406100], ["Los Pelambres", 305900], ["Spence", 254800]],
  },
  {
    pays: "604", paysNom: "Pérou", ressource: "cuivre", ressourceNom: "Cuivre", annee: 2025,
    mesure: "Cuivre contenu dans la production minière", unite: "t", total: 2769794,
    source: "MINEM · bulletin statistique minier, annexe 2",
    url: "https://www.gob.pe/institucion/minem/informes-publicaciones/7779621-boletin-estadistico-minero-diciembre-2025",
    note: "Production au Pérou par titulaire déclarant, sans regroupement par maison mère.",
    lignes: [["Southern Peru Copper Corporation (succursale du Pérou)", 411163], ["Minera Las Bambas", 410829], ["Sociedad Minera Cerro Verde", 408052], ["Compañía Minera Antamina", 395121], ["Anglo American Quellaveco", 310216]],
  },
  {
    pays: "480", paysNom: "Maurice", ressource: "canne-a-sucre", ressourceNom: "Canne à sucre", annee: 2024,
    mesure: "Canne broyée par les usines", unite: "t",
    source: "Mauritius Chamber of Agriculture · résultats définitifs",
    url: "https://mauritius-chamber-of-agriculture.org/wp-content/uploads/2025/11/Final-Results-2024.pdf#page=1",
    note: "Les trois usines du bilan. La canne broyée inclut les livraisons de planteurs indépendants et ne mesure pas la récolte propre à chaque entreprise.",
    lignes: [["Alteo Ltd", 788780], ["Omnicane", 725377], ["Terra Milling Ltd", 680733]],
  },
  {
    pays: "840", paysNom: "États-Unis", ressource: "charbon", ressourceNom: "Charbon", annee: 2025,
    mesure: "Production minière de charbon", unite: "milliers de tonnes courtes US", total: 527610,
    source: "U.S. Energy Information Administration · Annual Coal Report, tableau 10",
    url: "https://www.eia.gov/coal/annual/xls/table10.xlsx",
    note: "Classement par entreprise qui contrôle le charbon, notamment sa vente, pas nécessairement par propriétaire de la mine. Une tonne courte US vaut environ 907 kg.",
    lignes: [["Peabody Energy Corp", 100200], ["Core Natural Resources Inc", 90259], ["Navajo Transitional Energy Co", 46038], ["Alliance Resource Partners LP", 33145], ["ACNR Holdings Inc", 29740]],
  },
];

export const codePaysActeurs = (code: string) => code.padStart(3, "0");
export const codeRessourceActeurs = (id: string, nom: string) => /sugar.?cane|canne à sucre|sugarcane/i.test(nom) || /sugar.?cane/i.test(id) ? "canne-a-sucre" : id;
