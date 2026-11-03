export const SERVER_CONFIG = {
  poort: Number(process.env.PORT ?? 8080),
  sessieduurMs: 1000 * 60 * 60 * 12,
  cookieNaam: "kotc-sessie",
  mysql: {
    host: process.env.MYSQL_HOST ?? "127.0.0.1",
    poort: Number(process.env.MYSQL_PORT ?? 3306),
    gebruiker: process.env.MYSQL_USER ?? "kotc",
    wachtwoord: process.env.MYSQL_PASSWORD ?? "kotcwachtwoord",
    database: process.env.MYSQL_DATABASE ?? "kotc_auth",
  },
  mongo: {
    url: process.env.MONGO_URL ?? "mongodb://127.0.0.1:27017",
    database: process.env.MONGO_DATABASE ?? "kotc",
  },
  seedAdmin: {
    naam: process.env.SEED_ADMIN_NAAM ?? "admin",
    wachtwoord: process.env.SEED_ADMIN_WACHTWOORD ?? "admin12345",
  },
};
