# Despliegue en cPanel (Namecheap) — holoticket.somoskrealab.com

> Convención: `ssh somoqtzk` es tu alias local (puerto 21098).
> La app vive **fuera** de la carpeta pública: así, si Node se cae, Apache nunca sirve el `.env`.

| Qué | Ruta |
|---|---|
| Código de la app (Application root) | `/home/somoqtzk/apps/holoticket` |
| Document Root del subdominio | `/home/somoqtzk/holoticket.somoskrealab.com` (solo tendrá el `.htaccess` que crea cPanel) |

---

## 0. DNS y SSL (verificar primero)
Desde tu Mac:
```bash
dig +short holoticket.somoskrealab.com
```
Debe responder la IP del hosting. Si el dominio usa los DNS de Namecheap/cPanel, el registro `A` se crea solo al crear el subdominio. Si usas Cloudflare u otro, crea `A holoticket → IP del hosting`.

SSL: **cPanel → SSL/TLS Status → marca `holoticket.somoskrealab.com` → Run AutoSSL**. Tarda de minutos a unas horas, y solo funciona cuando el DNS ya apunta al servidor.

## 1. Clonar el código
```bash
ssh somoqtzk
mkdir -p ~/apps && cd ~/apps
git clone https://github.com/krealabsca-ctrl/holoticket.git
cd holoticket && git checkout main && git log --oneline -1
```

## 2. Base de datos
La BD `somoqtzk_holoticket` y el usuario `somoqtzk_holoticket_user` ya existen.
Si tuvieras que crearlos: **cPanel → MySQL Databases** → crea la BD, crea el usuario y en *Add User To Database* dale **ALL PRIVILEGES**.

Si aún no corriste la migración:
```bash
cd ~/apps/holoticket
mysql -u somoqtzk_holoticket_user -p somoqtzk_holoticket < prisma/migrations/0001_init/migration.sql
mysql -u somoqtzk_holoticket_user -p somoqtzk_holoticket < prisma/seed.sql
mysql -u somoqtzk_holoticket_user -p somoqtzk_holoticket -e "SHOW TABLES;"
```
(Si ya la corriste, `seed.sql` dará "Duplicate entry": es normal, no lo repitas.)

## 3. Archivo `.env` de producción
```bash
cd ~/apps/holoticket
cp .env.example .env
echo "SESSION_SECRET=\"$(openssl rand -base64 48)\"" >> .env
echo "TICKET_SECRET=\"$(openssl rand -base64 48)\"" >> .env
nano .env
```
En `nano`:
- Pon tu clave en `DATABASE_URL` (símbolos codificados: `@`→`%40`, `#`→`%23`, `:`→`%3A`, `/`→`%2F`).
- **Borra** las líneas vacías `SESSION_SECRET=""` y `TICKET_SECRET=""` de arriba (quedan las que se agregaron al final).
- Guarda con `Ctrl+O`, `Enter`, `Ctrl+X`.

```bash
chmod 600 .env
```

### Redis
El hosting compartido **no trae Redis**. Opciones:
- **Recomendado: Upstash (gratis)** → https://upstash.com → crea una BD Redis (región US-East) → copia la URL `rediss://default:...@...upstash.io:6379` en `REDIS_URL`.
- **Sin Redis** (`REDIS_URL=""`): funciona, pero la cola de 1000 usuarios, los bloqueos de asientos y los tickets quedan en memoria; se pierden al reiniciar la app y fallan si Passenger abre más de un proceso. Úsalo solo para probar.

## 4. Setup Node.js App (cPanel)
**cPanel → Setup Node.js App → Create Application**

| Campo | Valor |
|---|---|
| Node.js version | **20.x o 22.x** (la más alta ≥ 20.9) |
| Application mode | **Production** |
| Application root | `apps/holoticket` |
| Application URL | `holoticket.somoskrealab.com` (sin ruta) |
| Application startup file | `server.js` |

Pulsa **Create**. Arriba aparece un comando como:
```
source /home/somoqtzk/nodevenv/apps/holoticket/22/bin/activate && cd /home/somoqtzk/apps/holoticket
```
Cópialo: lo usarás en el paso 5.

> No agregues las variables en la sección *Environment variables* de cPanel: la app ya lee `.env`.

## 5. Instalar, compilar y arrancar
```bash
ssh somoqtzk
source /home/somoqtzk/nodevenv/apps/holoticket/22/bin/activate && cd /home/somoqtzk/apps/holoticket
npm ci                    # también ejecuta "prisma generate"
npx prisma generate       # por si acaso: cPanel corre postinstall desde nodevenv
npm run build:server      # next build --webpack (el servidor no soporta Turbopack: GLIBC antiguo)
```
Luego en **cPanel → Setup Node.js App → holoticket → Restart**.

Si `npm ci` se queja de `node_modules`, borra la carpeta y repite: cPanel la convierte en un enlace a `nodevenv`, así que **no subas nunca `node_modules`**.

### Si el build se queda sin memoria (`Killed` / `heap out of memory`)
Compila en tu Mac y sube solo el resultado:
```bash
# en tu Mac, dentro del proyecto (con main actualizado)
npm run pack   # = next build + next-build.tgz
scp next-build.tgz somoqtzk:~/apps/holoticket/
# en el servidor
cd ~/apps/holoticket && rm -rf .next && tar xzf next-build.tgz && rm next-build.tgz
```
y luego **Restart**.

## 6. Validar
```bash
curl -I https://holoticket.somoskrealab.com
curl -s https://holoticket.somoskrealab.com/api/weather
```
- Abre el sitio, regístrate en `/registro` y verifica en MySQL:
  ```bash
  mysql -u somoqtzk_holoticket_user -p somoqtzk_holoticket -e "SELECT email, role, createdAt FROM User;"
  ```
- Crea tu admin:
  ```bash
  node scripts/create-admin.mjs tu-correo@dominio.com "Tu Nombre"
  ```

### Logs y errores comunes
| Síntoma | Causa / solución |
|---|---|
| `503 Service Unavailable` | Mira `~/apps/holoticket/stderr.log`; normalmente falta el `npm run build` o hay un error en `.env`. |
| `Can't reach database server` | `DATABASE_URL` debe usar `localhost:3306` en el servidor, y la clave debe ir codificada. |
| `Turbopack is not supported on this platform` / `GLIBC_2.29 not found` | El servidor tiene una glibc antigua. `npm run build:server` ya usa `--webpack`; si aun así falla, usa el plan B (compilar en la Mac con `npm run pack`). |
| `Could not find Prisma Schema` en `npm ci` | cPanel corre `postinstall` dentro de `nodevenv`. Usa `npm ci --ignore-scripts && npx prisma generate`. |
| `PrismaClientInitializationError ... binary` | Corre `npx prisma generate` con el entorno activado (paso 5) y reinicia. |
| Página sin estilos / 404 en `/_next` | El `.next` está incompleto: repite el build. |
| HTTPS inválido | AutoSSL aún no corre o el DNS no apunta: repite el paso 0. |

## Actualizar a una nueva versión
```bash
ssh somoqtzk
source /home/somoqtzk/nodevenv/apps/holoticket/22/bin/activate && cd /home/somoqtzk/apps/holoticket
git pull origin main
npm ci && npm run build:server
```
Luego, en cPanel, pulsa **Restart** (o corre `touch tmp/restart.txt`).
