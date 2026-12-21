// Punto de entrada para cPanel "Setup Node.js App" (Phusion Passenger).
// Passenger define PORT (puede ser un puerto o un socket); Next.js atiende todo.
const { createServer } = require("node:http");
const next = require("next");

const port = process.env.PORT || 3000;
const app = next({ dev: false, dir: __dirname });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  createServer((req, res) => handle(req, res)).listen(port, () => {
    console.log(`HoloTicket listo en ${port}`);
  });
});
