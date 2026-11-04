export const MIN_GEBRUIKERSNAAM = 3;
export const MAX_GEBRUIKERSNAAM = 50;
export const MIN_WACHTWOORD = 8;
export const MAX_WACHTWOORD = 200;
export const ROLLEN = ["admin", "speler"];

const GEBRUIKERSNAAM_PATROON = /^[a-zA-Z0-9._-]+$/;

export function valideerGebruikersnaam(gebruikersnaam) {
  const naam = String(gebruikersnaam ?? "").trim();
  if (!naam) return "Vul een gebruikersnaam in.";
  if (naam.length < MIN_GEBRUIKERSNAAM || naam.length > MAX_GEBRUIKERSNAAM)
    return `Een gebruikersnaam moet tussen ${MIN_GEBRUIKERSNAAM} en ${MAX_GEBRUIKERSNAAM} tekens zijn.`;
  if (!GEBRUIKERSNAAM_PATROON.test(naam))
    return "Gebruik alleen letters, cijfers, punt, streepje of underscore.";
  return null;
}

export function valideerWachtwoord(wachtwoord) {
  const waarde = String(wachtwoord ?? "");
  if (!waarde) return "Vul een wachtwoord in.";
  if (waarde.length < MIN_WACHTWOORD)
    return `Een wachtwoord moet minimaal ${MIN_WACHTWOORD} tekens zijn.`;
  if (waarde.length > MAX_WACHTWOORD) return "Dit wachtwoord is te lang.";
  return null;
}

export function valideerRegistratie({ gebruikersnaam, wachtwoord, rol }) {
  const naamFout = valideerGebruikersnaam(gebruikersnaam);
  if (naamFout) return naamFout;

  const wachtwoordFout = valideerWachtwoord(wachtwoord);
  if (wachtwoordFout) return wachtwoordFout;

  if (rol !== undefined && !ROLLEN.includes(rol)) return "Onbekende rol.";
  return null;
}

const STAAT_LIJSTEN = ["klimmers", "klimmen", "pogingen", "uitdagingen", "competities"];

export function valideerStaat(staat) {
  if (!staat || typeof staat !== "object" || Array.isArray(staat))
    return "Ongeldige gegevens.";

  for (const veld of STAAT_LIJSTEN) {
    if (staat[veld] !== undefined && !Array.isArray(staat[veld]))
      return `Het veld ${veld} moet een lijst zijn.`;
  }

  if (!Array.isArray(staat.klimmers)) return "De klimmerslijst ontbreekt.";
  return null;
}

export function valideerWachtwoordWijziging({ huidigWachtwoord, nieuwWachtwoord }) {
  const huidigFout = valideerWachtwoord(huidigWachtwoord);
  if (huidigFout) return huidigFout;

  const nieuwFout = valideerWachtwoord(nieuwWachtwoord);
  if (nieuwFout) return nieuwFout;

  if (huidigWachtwoord === nieuwWachtwoord) {
    return "Het nieuwe wachtwoord moet verschillen van het huidige.";
  }
  return null;
}
