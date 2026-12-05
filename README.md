# ITManager — Sistema Integral de Gestión de Infraestructura Tecnológica

Aplicación web empresarial full-stack con arquitectura monolítica modular para la gestión de inventario tecnológico, asignaciones, incidencias técnicas, mantenimientos, alertas internas, auditoría y reportes PDF/Excel.

## Arquitectura del Sistema

- **Frontend (`itmanager-frontend`)**: HTML5, CSS3, JavaScript puro, Bootstrap 5, Bootstrap Icons y Chart.js servidos sobre `nginx:1.27-alpine` con proxy inverso `/api/` hacia el backend.
- **Backend (`itmanager-backend`)**: Node.js 20 + Express.js modular (`auth`, `users`, `departments`, `categories`, `locations`, `assets`, `assignments`, `incidents`, `maintenance`, `notifications`, `audit`, `dashboard`, `reports`).
- **Base de Datos (`itmanager-db`)**: PostgreSQL 16 (`postgres:16-alpine`) con volumen persistente `itmanager_pgdata`, 12 tablas relacionales e inicialización automática (`database/init.sql` y `database/seeds.sql`).

## Credenciales Iniciales de Demostración

| Rol | Correo | Contraseña |
| :--- | :--- | :--- |
| **Administrador** | `admin@itmanager.local` | `Admin123*` |
| **Técnico** | `tecnico@itmanager.local` | `Tecnico123*` |
| **Usuario** | `usuario@itmanager.local` | `Usuario123*` |

## Ejecución Rápida con Docker Compose (Local)

1. Verifica que **Docker Desktop** esté iniciado.
2. En la raíz del proyecto ejecuta:

```powershell
docker compose up -d --build
```

3. Abre en tu navegador:
   - **Aplicación ITManager**: `http://localhost:8080`
   - **Healthcheck API**: `http://localhost:8080/api/health`

> PostgreSQL y el puerto interno `3000` del backend permanecen aislados en la red interna `itmanager-net` sin exposición pública.

## Despliegue en AWS EC2 (Instancia pequeña) + Portainer

1. En tu instancia EC2 (ej. `t3.micro` o `t3.small` Ubuntu/Amazon Linux con Docker y Docker Compose instalados):
   - Abre únicamente los puertos necesarios en el Security Group: `80` (HTTP), `443` (HTTPS si agregas TLS/ALB) y `22` (SSH). Si usas Portainer, restringe el puerto `9443` solo a tu IP.
2. Ajusta `.env` con tus valores reales de producción:
   ```env
   FRONTEND_PORT=80
   DB_PASSWORD=<clave_segura_postgres>
   JWT_SECRET=<clave_aleatoria_larga_min_32_caracteres>
   CORS_ORIGIN=http://<TU_IP_O_DOMINIO_EC2>
   ```
3. (Opcional) Si deseas administrar contenedores visualmente con Portainer:
   ```bash
   docker compose -f docker-compose.portainer.yml up -d
   ```
   Luego accede a `https://<TU_IP_EC2>:9443` y despliega el archivo `docker-compose.yml` desde la sección **Stacks** de Portainer (o ejecuta `docker compose up -d --build` por SSH).

## Comandos Útiles

```powershell
# Ver estado de contenedores
docker compose ps

# Ver logs del backend
docker compose logs -f itmanager-backend

# Detener servicios conservando datos de PostgreSQL
docker compose down

# Reiniciar base de datos desde cero (elimina volumen pgdata)
docker compose down -v
docker compose up -d --build
```
