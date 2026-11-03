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
