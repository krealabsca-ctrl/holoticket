# HoloTicket

**Mira tu puesto antes de comprar.** HoloTicket es una plataforma de ticketería deportiva para estadios de béisbol, canchas de básquet y campos de fútbol, con mapa interactivo, vista 3D desde el asiento y ticket digital seguro.

## Funcionalidades
- **Portada del evento** con el clima actual del estadio (Open-Meteo).
- **Plano superior del estadio**: al hacer clic en una zona se hace zoom y aparecen las filas y asientos.
- **Vista 3D desde el asiento**, con el campo vacío o una simulación del juego.
- **Ventana flotante** con asiento, precio, temporizador y botón **Comprar**.
- **Reserva con tiempo**: el asiento se bloquea 10 minutos y se libera solo al vencer.
- **Sala de espera** con un máximo de 1000 usuarios comprando a la vez.
- **Registro e inicio de sesión** con contraseñas bcrypt, bloqueo tras intentos fallidos y límite por IP.
- **Ticket digital estilo físico** con talón y un QR firmado que cambia cada 30 segundos.
- **Registro de auditoría** de registros, inicios de sesión y compras.

## Tecnología
| Capa | Herramienta |
|---|---|
| Frontend y API | Next.js 16 (App Router) + TypeScript + Tailwind CSS 4 |
| 3D | Three.js · React Three Fiber · Drei |
| Base de datos | MySQL 8 + Prisma ORM |
| Cola y bloqueos | Redis (en desarrollo usa memoria si `REDIS_URL` está vacío) |
| Seguridad | JWT (jose) en cookie httpOnly · bcrypt · Zod · cabeceras de seguridad |

## Puesta en marcha
```bash
npm install
cp .env.example .env.local   # completa DATABASE_URL y genera los secretos
npx prisma generate
npm run dev                  # http://localhost:3000
```
La base de datos se crea con la migración SQL. El paso a paso por SSH está en [MIGRACION.md](MIGRACION.md), y el despliegue en cPanel en [DEPLOY.md](DEPLOY.md).

## Estructura
```
prisma/
  schema.prisma                 Modelo de datos
  migrations/0001_init/         SQL inicial
  seed.sql                      Estadio, zonas, evento y precios
scripts/create-admin.mjs        Crea un usuario administrador
public/brand/                   Logos y paleta "Dorado campeón"
src/
  app/                          Páginas y API (evento, login, registro, ticket)
  components/                   Mapa, asientos, vista 3D, ventana de compra
  lib/                          Auth, BD, Redis/cola, tickets, validación
```

## Variables de entorno
| Variable | Descripción |
|---|---|
| `DATABASE_URL` | Conexión MySQL |
| `REDIS_URL` | Redis para la cola y los bloqueos (opcional en desarrollo) |
| `SESSION_SECRET` / `TICKET_SECRET` | Secretos para firmar sesiones y QR (`openssl rand -base64 48`) |
| `MAX_ACTIVE_USERS` | Máximo de compradores simultáneos (1000) |
| `HOLD_SECONDS` | Tiempo de reserva del asiento (600) |

## Hoja de ruta
- [ ] Guardar órdenes y tickets en MySQL
- [ ] Pasarela de pago con webhook firmado
- [ ] Verificación de correo y 2FA
- [ ] Cloudflare Turnstile / WAF
- [ ] App escáner para la puerta, Apple Wallet y Google Wallet
- [ ] Panel de administración de eventos

---

Desarrollado por **Krealab**.
