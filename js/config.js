export const CONFIG = {
  maxSpelers: 48,
  maxReserves: 2,
  aantalBanen: 6,
  spelersPerBaan: 4,
  groepsgrootte: 24,
  rondesPerGroep: 6,
  wedstrijdMinuten: 20,
  starttijd: "13:00",
  puntenWinst: 3,
  puntenVerlies: 1,
};

export const NIVEAUS = {
  1: "Beginner",
  2: "Gevorderd",
  3: "Gevorderd+",
  4: "Expert",
  5: "Pro",
};

export const GROEPEN = ["A", "B"];

export function niveauLabel(niveau) {
  return NIVEAUS[niveau] ?? "Onbekend";
}

export function geslachtLabel(geslacht) {
  if (geslacht === "m") return "Man";
  if (geslacht === "v") return "Vrouw";
  return "Anders";
}
