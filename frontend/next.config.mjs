/** @type {import('next').NextConfig} */
export default {
  reactStrictMode: true,
  // Next 16 blokuje w trybie dev zasoby (JS, HMR) z adresów innych niż "localhost" –
  // bez tego strona otwarta przez 127.0.0.1 lub IP w sieci LAN nie "ożywa" (brak hydratacji).
  allowedDevOrigins: ["127.0.0.1", "localhost", "192.168.*.*", "10.*.*.*"],
};
