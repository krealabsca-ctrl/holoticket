# Migración de la base de datos (por SSH)

Base: `somoqtzk_holoticket` · usuario: `somoqtzk_holoticket_user`

## Archivos
| Archivo | Qué hace |
|---|---|
| `prisma/migrations/0001_init/migration.sql` | Crea todas las tablas (User, Venue, Zone, Seat, Event, ZonePrice, Order, Ticket, AuditLog) |
| `prisma/seed.sql` | Inserta el Monumental, sus 8 zonas, el evento Leones vs Magallanes y precios |
| `scripts/create-admin.mjs` | Crea un usuario ADMIN con clave cifrada (bcrypt) |

## Opción A — Solo MySQL (no necesitas Node en el servidor)
Desde tu Mac, en la carpeta del proyecto:
```bash
scp -P 21098 prisma/migrations/0001_init/migration.sql prisma/seed.sql USUARIO@IP_SERVIDOR:~/
ssh -p 21098 USUARIO@IP_SERVIDOR
mysql -u somoqtzk_holoticket_user -p somoqtzk_holoticket < ~/migration.sql
mysql -u somoqtzk_holoticket_user -p somoqtzk_holoticket < ~/seed.sql
mysql -u somoqtzk_holoticket_user -p somoqtzk_holoticket -e "SHOW TABLES;"
```
Luego, desde tu Mac (con el túnel abierto, ver abajo), marca la migración como aplicada
para que Prisma no intente repetirla:
```bash
npx prisma migrate resolve --applied 0001_init
```

## Opción B — Con Node en el servidor (cuando subas la app)
```bash
ssh -p 21098 USUARIO@IP_SERVIDOR
cd ~/holotickets            # donde subiste el proyecto
cp .env.example .env        # pon tu clave en DATABASE_URL y genera los secretos
npm ci
npx prisma migrate deploy   # aplica 0001_init y futuras migraciones
mysql -u somoqtzk_holoticket_user -p somoqtzk_holoticket < prisma/seed.sql
node scripts/create-admin.mjs tu-correo@dominio.com "Tu Nombre"
```

## Conectar tu Mac a la BD del servidor (túnel SSH)
La BD solo escucha en `localhost` del servidor, así que en desarrollo abre un túnel
en otra terminal y déjalo abierto:
```bash
ssh -p 21098 -N -L 3307:localhost:3306 USUARIO@IP_SERVIDOR
```
`.env.local` ya apunta a `127.0.0.1:3307`. Prueba la conexión:
```bash
npx prisma db pull --print | head
npm run dev
```

## Clave con símbolos
En `DATABASE_URL` codifica: `@`→`%40`  `#`→`%23`  `:`→`%3A`  `/`→`%2F`  `?`→`%3F`  `&`→`%26`  `%`→`%25`

## Flujo de usuarios
1. `/registro`: nombre, correo, cédula (V/E/J/P/G), teléfono opcional y una clave con 10 caracteres o más que tenga mayúscula, minúscula y número. Se guarda cifrada con bcrypt (costo 12).
2. `/login`: tras 5 intentos fallidos la cuenta se bloquea 15 minutos. Además hay un límite de 20 intentos por IP cada 15 minutos y de 5 registros por IP por hora.
3. La sesión es un JWT en una cookie httpOnly y dura 2 horas.
4. Cada registro, login y login fallido queda guardado en la tabla `AuditLog`.
