# Documento de Diseño: Migración a Arquitectura Desacoplada (Backend .NET Web API + Frontend Angular SPA)

**Fecha:** 2026-11-06  
**Proyecto:** Talita Kumi  
**Autor:** Naomi Yumbato / Antigravity Superpowers  
**Estado:** Propuesta para Aprobación  

---

## 1. Contexto e Intención

Actualmente, el sistema de Talita Kumi está implementado como una aplicación monolítica en ASP.NET Core con vistas Razor (`.cshtml`), Bootstrap 5 y JavaScript vanilla.

La usuaria ha solicitado desacoplar la aplicación en **dos proyectos independientes** en un **Monorepo ligero**, donde **el 100% del frontend esté construido en Angular**:
1. **`backend/`** (proyecto actual `TalitaKumiWebApp`): Transformado en una **Web API RESTful** robusta que expone endpoints en formato JSON, conservando la base de datos SQL Server (`TalitaKumiDb`), Entity Framework Core y la lógica de negocio existente.
2. **`frontend/`**: Proyecto SPA en **Angular 21** (Standalone Components, TypeScript, SCSS) que consume la Web API y renderiza tanto el sitio público para clientas (landing page, catálogo y cotizador/chatbot de reservas) como el portal privado de administración (agenda semanal, gestión operativa de citas y edición de perfil).

---

## 2. Objetivos, No-Objetivos y Anti-Objetivos

### Objetivos (Goals)
1. **Desacoplamiento Total:**
   - Separar responsabilidades: el backend solo se comunica vía HTTP/JSON; el frontend es responsable exclusivo de la interfaz y la experiencia de usuario.
   - El backend corre en su puerto (`http://localhost:5000` / `https://localhost:7001`) y Angular en su puerto estándar (`http://localhost:4200`).
2. **Estrategia de Convivencia Paralela (Patrón Estrangulador - Decisión de Ingeniería):**
   - Para garantizar **cero tiempo de inactividad** y mantener la operatividad mientras se construye Angular, el backend mantendrá las vistas y controladores Razor actuales funcionando en paralelo, mientras se añaden los controladores API REST bajo `/api/` con autenticación JWT.
   - La suite de 51 pruebas automatizadas existentes se conservará íntegra y se sumarán pruebas unitarias específicas para los nuevos endpoints de la API.
3. **Backend API Robusto (.NET 10):**
   - Configuración de **CORS** flexible con soporte para credenciales, leyendo los orígenes permitidos desde la variable de entorno `CORS_ALLOWED_ORIGINS` (por defecto `http://localhost:4200` en desarrollo).
   - Implementación de autenticación basada en **JWT (JSON Web Tokens)**:
     - `POST /api/auth/login`: Retorna el token JWT con los claims del usuario y expiración.
     - `GET /api/auth/perfil`: Retorna los datos del administrador autenticado.
     - `POST /api/auth/actualizar-perfil`: Permite cambiar nombre de usuario, nombre completo y contraseña sin datos en duro.
     - `POST /api/auth/logout`: Invalida la sesión del cliente.
   - Endpoints REST para reservas, catálogo y disponibilidad:
     - `GET /api/reservas`: Listado general con filtros (búsqueda, estado).
     - `GET /api/reservas/semana`: Citas agrupadas para el calendario semanal.
     - `GET /api/reservas/disponibilidad`: Consulta de turnos disponibles para una fecha específica.
     - `POST /api/reservas`: Creación y persistencia de reservas en la base de datos (con estado `Pendiente`).
     - `PATCH /api/reservas/{id}/estado`: Cambio directo de estado (Pendiente, Confirmada, Finalizada, Cancelada).
     - `PATCH /api/reservas/{id}/notas`: Actualización in situ de observaciones técnicas.
     - `GET /api/servicios`: Catálogo de servicios y precios base.
     - `POST /api/cotizador/calcular`: Cálculo del motor de precios de uñas (`NailPricingEngine`).
4. **Frontend Angular Completo (SPA):**
   - Estructura moderna con **Standalone Components** de Angular 21 (sin `NgModule` legados).
   - **Sitio Público de Clientas:**
     - Landing page editorial con la estética visual de Talita Kumi (paleta Koi `#E85D3F`, tipografía Garamond, secciones: Hero, Sobre Naomi, Servicios, Galería y Footer).
     - **Flujo de Reserva y Cotizador:** Asistente interactivo que permite cotizar uñas y seleccionar servicios, elegir fecha y turno disponible, registrar datos de la clienta, **guardar la reserva en la base de datos vía `POST /api/reservas`** y finalmente abrir WhatsApp con el mensaje formateado para coordinar el abono de S/. 20.
   - **Portal Administrativo Privado:**
     - Pantalla de inicio de sesión (`/admin/login`).
     - `AuthGuard` para proteger rutas administrativas verificando el token JWT.
     - `AuthInterceptor` que inyecta automáticamente la cabecera `Authorization: Bearer <token>` en cada petición HTTP.
     - Dashboard con selector de semana, tarjetas de resumen, calendario por franjas horarias (Mañana, Tarde 1, Tarde 2) y tabla operativa con cambio de estado y notas.
     - Modal "Mi Perfil" para que la administradora edite su usuario de acceso, nombre completo y contraseña.
5. **Conservación de Identidad de Marca:**
   - Mantener al 100% el Manual de Marca de Talita Kumi: estética clara, colores koi, tipografías elegantes y microinteracciones fluidas.

### No-Objetivos (Non-Goals)
- No se migrará a una base de datos NoSQL; SQL Server con Entity Framework Core permanece como el motor de persistencia relacional.
- No se implementará soporte multi-sucursal ni multi-empleado (se mantiene el modelo de negocio de 1 sola estilista y dueña).
- No se integrará pasarela de pagos con tarjeta de crédito en esta fase (se mantiene abono manual por Yape/Plin).

### Anti-Objetivos (Anti-Goals)
- **Cero tiempo de inactividad o pérdida de datos:** La base de datos existente `TalitaKumiDb` no debe ser recreada ni perder citas/clientes existentes.
- **Evitar duplicación de lógica de negocio:** Las reglas de precios, validación de contraseñas y transiciones de estado de citas deben ser validadas en el backend, no únicamente en el cliente.

---

## 3. Arquitectura y Estructura del Repositorio

El repositorio se organizará como un **Monorepo ligero** bajo la raíz Git `/Volumes/Mac_Env/TalitaKumi`:

```
TalitaKumi/
├── TalitaKumiWebApp/         # Backend: Proyecto ASP.NET Core Web API (.NET 10)
│   ├── Controllers/Api/      # AuthApiController, ReservasApiController, ServiciosApiController, etc.
│   ├── Data/                 # AppDbContext, DatabaseSchemaSynchronizer
│   ├── Models/               # Cliente, Servicio, Reserva, UsuarioAdmin, etc.
│   ├── Services/             # IAdminAuthService, INailPricingEngine, IReservaService
│   ├── DTOs/                 # Modelos de entrada y salida JSON (LoginDto, ReservaDto, PerfilDto)
│   ├── tests/                # Pruebas unitarias de .NET
│   ├── Program.cs            # Configuración de Web API, CORS, JWT y EF Core
│   └── .env                  # Variables secretas locales (DB_*, ADMIN_*, JWT_KEY, CORS_*)
│
├── frontend/                 # Frontend: Proyecto Angular 21 SPA (TypeScript, SCSS)
│   ├── src/
│   │   ├── app/
│   │   │   ├── core/         # Guards (auth.guard), Interceptors (auth.interceptor), Servicios base
│   │   │   ├── models/       # Interfaces TypeScript (Reserva, Servicio, Usuario, Perfil)
│   │   │   ├── services/     # AuthService, ReservaService, CatalogoService, CotizadorService
│   │   │   ├── public/       # Componentes públicos (Landing, Catálogo, Cotizador, ReservaModal)
│   │   │   ├── admin/        # Componentes privados (Login, Dashboard, Calendario, ModalPerfil)
│   │   │   ├── shared/       # Componentes reutilizables (Navbar, Footer, Toast, Botones)
│   │   │   ├── app.routes.ts # Enrutamiento SPA
│   │   │   └── app.config.ts # Proveedores globales (provideHttpClient, provideRouter)
│   │   ├── assets/           # Imágenes de marca, logos koi, favicon
│   │   └── styles.scss       # Variables de color koi, tipografías y estilos globales
│   ├── angular.json
│   └── package.json
│
├── docs/                     # Documentación y especificaciones
└── README.md                 # Guía de ejecución local (dotnet run + ng serve)
```

---

## 4. Estrategia de Autenticación: JWT para Angular

1. **Generación de Token:**
   - Al iniciar sesión con éxito en `POST /api/auth/login`, el backend genera un token JWT firmado con una clave secreta (`JWT_SECRET_KEY` configurada en `.env`).
   - El payload incluye: `sub` (Id del usuario), `unique_name` (Username), `given_name` (Nombre completo), `role` ("Admin").
   - El token se devuelve en la respuesta JSON:
     ```json
     {
       "token": "eyJhbGciOi...",
       "expiresAt": "2026-11-20T14:00:00Z",
       "user": {
         "username": "admin",
         "nombreCompleto": "Naomi Yumbato"
       }
     }
     ```
2. **Almacenamiento y Envío en Angular:**
   - Angular almacena el token en `localStorage` (o memoria con refresco).
   - `AuthInterceptor` intercepta automáticamente todas las peticiones salientes a `/api/` y agrega el encabezado:
     `Authorization: Bearer <token>`.
3. **Protección de Rutas en Angular:**
   - `AuthGuard` verifica si existe un token vigente antes de permitir la navegación a cualquier ruta bajo `/admin/` (excepto `/admin/login`). Si no hay token o está expirado, redirige de inmediato al login.
4. **Cierre de Sesión:**
   - Limpia el token del almacenamiento local y redirige al inicio de sesión.

---

## 5. Decisiones de Ingeniería Adoptadas (Builder Calls)

1. **Persistencia Dual en el Flujo de Clientas:**
   - La clienta completa su cotización/reserva en el frontend Angular.
   - Angular realiza un `POST /api/reservas` para que la cita quede registrada en la base de datos de inmediato en estado `Pendiente de Abono`.
   - Luego, se le abre WhatsApp con el mensaje preparado para que envíe el comprobante de los S/. 20 de seña a Naomi.
2. **Convivencia Paralela (Strangler Pattern):**
   - El backend seguirá manteniendo sus controladores MVC y vistas Razor operativas mientras se desarrolla Angular.
   - Los nuevos endpoints residirán bajo el prefijo `/api/`.
   - Esto previene cualquier corte del servicio durante el desarrollo y mantiene las 51 pruebas de regresión verdes.
3. **CORS Flexible Multi-Host:**
   - Se habilita CORS en .NET permitiendo `http://localhost:4200` en desarrollo y orígenes configurables vía variable de entorno `CORS_ALLOWED_ORIGINS` para producción.
4. **Estructura de Directorios:**
   - El backend permanece en su directorio `TalitaKumiWebApp/` (sin necesidad de romper rutas de la solución actual).
   - El frontend de Angular se creará en el subdirectorio `frontend/` dentro del repositorio `/Volumes/Mac_Env/TalitaKumi`.

---

## 6. Fases de Implementación

1. **Fase 1: Preparación del Backend (.NET Web API)**
   - Configuración de CORS y autenticación JWT en `Program.cs`.
   - Creación de DTOs y controladores `/api/auth`, `/api/reservas`, `/api/servicios`, `/api/cotizador`.
   - Suite de pruebas de integración para la API REST.
2. **Fase 2: Creación del Proyecto Angular e Infraestructura**
   - Inicialización del proyecto Angular 21 en `frontend/` con Standalone Components.
   - Configuración de estilos SCSS globales, paleta Koi y tipografías.
   - Implementación de modelos TypeScript, `AuthService`, `AuthGuard` y `AuthInterceptor`.
3. **Fase 3: Portal Administrativo en Angular**
   - Login, Dashboard con agenda semanal por franjas, tabla de citas con selector de estados, notas in situ y modal de edición de perfil.
4. **Fase 4: Sitio Público de Clientas en Angular**
   - Landing page editorial, catálogo interactivo y cotizador/asistente de reservas conectado a la API y WhatsApp.
5. **Fase 5: Pruebas Integrales E2E y Documentación**
   - Verificación de flujo completo en desarrollo simultáneo (`dotnet run` en puerto 5000 + `ng serve` en 4200).
   - Documentación en `README.md` de cómo iniciar y desplegar ambos proyectos.
