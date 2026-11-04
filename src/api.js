const BASIS = "/api";

async function verzoek(pad, { method = "GET", body, ...rest } = {}) {
  const antwoord = await fetch(`${BASIS}${pad}`, {
    method,
    credentials: "same-origin",
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    ...rest,
  });

  let gegevens = null;
  try {
    gegevens = await antwoord.json();
  } catch {
    gegevens = null;
  }

  if (!antwoord.ok) {
    const fout = new Error(gegevens?.fout ?? "Er ging iets mis op de server.");
    fout.status = antwoord.status;
    throw fout;
  }

  return gegevens;
}

export function login(gebruikersnaam, wachtwoord) {
  return verzoek("/auth/login", { method: "POST", body: { gebruikersnaam, wachtwoord } });
}

export function registreer(gebruikersnaam, wachtwoord) {
  return verzoek("/auth/registreer", { method: "POST", body: { gebruikersnaam, wachtwoord } });
}

export function uitloggen() {
  return verzoek("/auth/uitloggen", { method: "POST" });
}

export function huidigeGebruiker() {
  return verzoek("/auth/mij");
}

export function haalStaat() {
  return verzoek("/staat");
}

export function bewaarStaat(staat) {
  return verzoek("/staat", { method: "PUT", body: { staat } });
}

export function adminLogin(gebruikersnaam, wachtwoord) {
  return verzoek("/auth/admin-login", {
    method: "POST",
    body: { gebruikersnaam, wachtwoord },
  });
}

export function wijzigWachtwoord(huidigWachtwoord, nieuwWachtwoord) {
  return verzoek("/auth/wachtwoord", {
    method: "PUT",
    body: { huidigWachtwoord, nieuwWachtwoord },
  });
}

export function haalBeheerOverzicht() {
  return verzoek("/admin/overzicht");
}

export function beeindigSessies(gebruikerId) {
  return verzoek(`/admin/gebruikers/${gebruikerId}/uitloggen`, { method: "POST" });
}
