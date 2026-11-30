# Migración a Arquitectura Desacoplada (.NET Web API + Angular 21) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Desacoplar la aplicación monolítica actual en dos proyectos independientes dentro de un monorepo: un backend ASP.NET Core Web API pura (.NET 10) con autenticación JWT y un frontend completo en Angular 21 (Single Page Application con Standalone Components) para el sitio público de clientas y el portal administrativo privado.

**Architecture:** El backend .NET expone controladores RESTful bajo `/api/` manteniendo Entity Framework Core con SQL Server (`TalitaKumiDb`), mientras que las vistas Razor existentes conviven en paralelo durante la transición (patrón estrangulador). El frontend Angular 21 consume la API vía `HttpClient` con interceptores JWT para rutas privadas protegidas por `AuthGuard`, conservando la identidad gráfica Koi de la marca.

**Tech Stack:** ASP.NET Core 10 Web API, Entity Framework Core, SQL Server, JWT Bearer (Microsoft.AspNetCore.Authentication.JwtBearer), Angular 21 (Standalone Components, TypeScript, SCSS), Bootstrap 5, Bootstrap Icons.

**Spec:** `docs/superpowers/specs/2026-11-06-migracion-angular-arquitectura-desacoplada-design.md`

## Global Constraints
- Backend: .NET 10.0, ASP.NET Core Web API, Entity Framework Core con SQL Server relacional.
- Frontend: Angular 21 con Standalone Components, Reactive Forms y SCSS modular.
- Zero Hardcoded User Data: Sin nombres de usuario ni credenciales en duro en controladores, servicios ni plantillas; lectura exclusiva desde `.env`.
- Base de datos intacta: No recrear ni alterar destructivamente `TalitaKumiDb`; preservar datos y tablas existentes.
- Convivencia paralela: Las vistas Razor y sus 51 pruebas automatizadas existentes deben permanecer verdes y operativas durante la construcción de la API.
- Paleta de marca Koi: `#E85D3F` (Naranja Koi), `#CF4B2F` (Koi Hover), `#FAF7F2` (Fondo Crema), `#2A313C` (Texto oscuro) y tipografía Cormorant Garamond / Inter.

## Review Focus
1. **CORS con credenciales:** Si Angular corre en `http://localhost:4200` y el backend en `http://localhost:5000`, una configuración CORS incorrecta bloqueará las peticiones preflight (`OPTIONS`). Debe permitir `WithOrigins` configurables y `AllowCredentials()`.
2. **Expiración de Token JWT:** Cuando el token JWT expira o es inválido, el frontend debe limpiar el almacenamiento local y redirigir limpiamente a `/admin/login` sin bucles infinitos de redirección.
3. **Persistencia y formateo en reservas públicas:** La reserva generada desde el cotizador/bot debe persistirse en base de datos con estado `Pendiente` antes de abrir WhatsApp, garantizando que Naomi la vea de inmediato en su agenda.
4. **Actualización de Perfil del Administrador:** El cambio de usuario de acceso, nombre o contraseña vía API debe regenerar las credenciales en base de datos y devolver un nuevo token JWT válido con los nuevos claims.
5. **Cálculo exacto del Cotizador:** La respuesta del cálculo de cotización en Angular debe coincidir al centavo con las reglas de negocio de `NailPricingEngine`.

---

### Task 1: Backend API - CORS y Autenticación JWT

**Files:**
- Create: `TalitaKumiWebApp/DTOs/AuthDtos.cs`
- Create: `TalitaKumiWebApp/Controllers/Api/AuthApiController.cs`
- Modify: `TalitaKumiWebApp/Program.cs`
- Modify: `TalitaKumiWebApp/.env.example`
- Modify: `TalitaKumiWebApp/.env`
- Test: `tests/TalitaKumiWebApp.Tests/AuthApiControllerTests.cs`

**Requirements:**
- Configurar servicio de autenticación JWT Bearer en `Program.cs` usando `JWT_SECRET_KEY` desde `.env`.
- Configurar política CORS llamada `"AngularClient"` permitiendo los orígenes de `CORS_ALLOWED_ORIGINS` (por defecto `http://localhost:4200`) con `AllowAnyHeader()`, `AllowAnyMethod()`, `AllowCredentials()`.
- Endpoints en `AuthApiController`:
  - `POST /api/auth/login`: Valida credenciales con `IAdminAuthService`, genera token JWT con claims `Name`, `GivenName`, `Role` ("Admin") y expiración a 14 días.
  - `GET /api/auth/perfil` [Authorize]: Devuelve `username`, `nombreCompleto`, `ultimoAcceso`.
  - `POST /api/auth/actualizar-perfil` [Authorize]: Llama a `ActualizarPerfilAsync`, actualiza datos y devuelve nuevo JWT.
  - `POST /api/auth/logout`: Devuelve `{ success = true, message = "Sesión cerrada" }`.

**Review Focus Check:**
- Review Focus 4: Prueba unitaria verificando que `actualizar-perfil` actualice los datos en base de datos y emita un JWT válido con el nuevo usuario.

**Steps:**
- [ ] Escribir prueba unitaria fallida `AuthApiControllerTests.cs` para login válido, login inválido, consulta de perfil y actualización de perfil con JWT.
- [ ] Ejecutar `dotnet test tests/TalitaKumiWebApp.Tests/TalitaKumiWebApp.Tests.csproj` para confirmar el fallo inicial.
- [ ] Agregar variables `JWT_SECRET_KEY` y `CORS_ALLOWED_ORIGINS` en `.env` y `.env.example`.
- [ ] Crear `TalitaKumiWebApp/DTOs/AuthDtos.cs` con `LoginRequestDto`, `LoginResponseDto`, `PerfilResponseDto`.
- [ ] Configurar JWT y CORS en `TalitaKumiWebApp/Program.cs`.
- [ ] Implementar `TalitaKumiWebApp/Controllers/Api/AuthApiController.cs`.
- [ ] Ejecutar las pruebas para asegurar que pasan (`dotnet test`).
- [ ] Realizar commit: `feat(api): implementar endpoints de autenticacion jwt y cors`.

---

### Task 2: Backend API - Endpoints REST de Reservas, Servicios y Cotizador

**Files:**
- Create: `TalitaKumiWebApp/DTOs/ReservaDtos.cs`
- Create: `TalitaKumiWebApp/DTOs/CotizadorDtos.cs`
- Create: `TalitaKumiWebApp/Controllers/Api/ReservasApiController.cs`
- Create: `TalitaKumiWebApp/Controllers/Api/ServiciosApiController.cs`
- Create: `TalitaKumiWebApp/Controllers/Api/CotizadorApiController.cs`
- Test: `tests/TalitaKumiWebApp.Tests/ReservasApiControllerTests.cs`

**Requirements:**
- `ReservasApiController`:
  - `GET /api/reservas` [Authorize]: Filtros por `fecha`, `busqueda`, `estado`.
  - `GET /api/reservas/semana` [Authorize]: Agrupa citas de lunes a sábado por las 3 franjas horarias (Mañana, Tarde 1, Tarde 2) con totalizadores.
  - `GET /api/reservas/disponibilidad`: Retorna turnos disponibles y ocupados para una fecha.
  - `POST /api/reservas`: Crea reserva pública o manual, guarda en base de datos en estado `Pendiente`.
  - `PATCH /api/reservas/{id}/estado` [Authorize]: Cambia estado (`Pendiente`, `Confirmada`, `Finalizada`, `Cancelada`).
  - `PATCH /api/reservas/{id}/notas` [Authorize]: Actualiza notas técnicas.
- `ServiciosApiController`:
  - `GET /api/servicios`: Lista servicios activos agrupados por categoría.
- `CotizadorApiController`:
  - `POST /api/cotizador/calcular`: Ejecuta `INailPricingEngine` y devuelve desglose y precio total.

**Review Focus Check:**
- Review Focus 3 & 5: Pruebas unitarias que verifiquen persistencia de cita y cálculo exacto del cotizador.

**Steps:**
- [ ] Escribir pruebas unitarias en `ReservasApiControllerTests.cs` (listado semanal, cambio de estado, disponibilidad, cálculo de cotizador).
- [ ] Ejecutar `dotnet test` y comprobar que fallan.
- [ ] Crear DTOs en `TalitaKumiWebApp/DTOs/ReservaDtos.cs` y `CotizadorDtos.cs`.
- [ ] Implementar `ReservasApiController.cs`, `ServiciosApiController.cs` y `CotizadorApiController.cs`.
- [ ] Ejecutar `dotnet test` para asegurar que las pruebas pasen.
- [ ] Realizar commit: `feat(api): implementar endpoints rest de reservas, servicios y cotizador`.

---

### Task 3: Frontend Angular - Scaffolding, Modelos, Servicios e Infraestructura Core

**Files:**
- Create: `frontend/` (scaffold con `@angular/cli`)
- Create: `frontend/src/styles.scss`
- Create: `frontend/src/environments/environment.ts`
- Create: `frontend/src/app/core/models/auth.models.ts`
- Create: `frontend/src/app/core/models/reserva.models.ts`
- Create: `frontend/src/app/core/models/servicio.models.ts`
- Create: `frontend/src/app/core/services/auth.service.ts`
- Create: `frontend/src/app/core/services/reserva.service.ts`
- Create: `frontend/src/app/core/services/catalogo.service.ts`
- Create: `frontend/src/app/core/interceptors/auth.interceptor.ts`
- Create: `frontend/src/app/core/guards/auth.guard.ts`
- Test: `frontend/src/app/core/services/auth.service.spec.ts`

**Requirements:**
- Inicializar Angular 21 con Standalone Components, routing y SCSS en `/Volumes/Mac_Env/TalitaKumi/frontend`.
- Definir variables de marca en `styles.scss` (`--koi-primary: #E85D3F`, `--koi-hover: #CF4B2F`, fuentes, Bootstrap 5).
- `AuthService`: Gestión reactiva del estado del usuario mediante Signals, métodos `login()`, `logout()`, `actualizarPerfil()`, `getToken()`, `isAuthenticated()`.
- `AuthInterceptor`: Inyecta `Authorization: Bearer <token>` a URLs que contengan `/api/`.
- `AuthGuard`: Bloquea acceso a rutas privadas si no está autenticado, redirigiendo a `/admin/login`.

**Review Focus Check:**
- Review Focus 1 & 2: Prueba unitaria para `AuthService` y `AuthInterceptor` validando inyección de token y redirección ante expiración.

**Steps:**
- [ ] Crear el proyecto Angular en `frontend/` con `ng new frontend --standalone --routing --style=scss --skip-git`.
- [ ] Instalar Bootstrap 5 y Bootstrap Icons en el frontend (`npm install bootstrap bootstrap-icons`).
- [ ] Configurar `styles.scss` con tipografías y paleta Koi.
- [ ] Crear modelos TypeScript en `core/models/`.
- [ ] Escribir prueba unitaria fallida `auth.service.spec.ts`.
- [ ] Implementar `AuthService`, `AuthInterceptor` y `AuthGuard`.
- [ ] Ejecutar `npm test` en `frontend/` y verificar que pase.
- [ ] Realizar commit: `feat(frontend): inicializar proyecto angular con servicios core y autenticacion`.

---

### Task 4: Frontend Angular - Portal Administrativo Completo

**Files:**
- Create: `frontend/src/app/features/admin/login/admin-login.component.ts|html|scss`
- Create: `frontend/src/app/features/admin/layout/admin-layout.component.ts|html|scss`
- Create: `frontend/src/app/features/admin/dashboard/admin-dashboard.component.ts|html|scss`
- Create: `frontend/src/app/features/admin/components/semana-calendario/semana-calendario.component.ts|html|scss`
- Create: `frontend/src/app/features/admin/components/reservas-tabla/reservas-tabla.component.ts|html|scss`
- Create: `frontend/src/app/features/admin/components/modal-perfil/modal-perfil.component.ts|html|scss`
- Create: `frontend/src/app/features/admin/components/modal-crear-reserva/modal-crear-reserva.component.ts|html|scss`
- Modify: `frontend/src/app/app.routes.ts`
- Test: `frontend/src/app/features/admin/login/admin-login.component.spec.ts`

**Requirements:**
- `admin-login`: Formulario reactivo centrado con validaciones, spinner de carga y mensajes de error.
- `admin-layout`: Barra superior clara con saludo *"Hola, [Nombre]"*, botón *"Mi Perfil"* y botón *"Salir"*.
- `admin-dashboard`:
  - Selector de semana (Anterior, Hoy, Siguiente) con totalizadores de citas por estado.
  - Rejilla semanal interactiva (Lunes a Sábado x 3 turnos: Mañana, Tarde 1, Tarde 2) con tarjetas coloreadas y modal de detalle.
  - Tabla operativa: Filtro por fecha, buscador en tiempo real, selector desplegable para cambio inmediato de estado (`Pendiente`, `Confirmada`, `Finalizada`, `Cancelada`), campo de notas editable in situ y botón con link directo a WhatsApp (`https://wa.me/51...`).
- `modal-perfil`: Edición de Usuario de Acceso, Nombre Completo y cambio de contraseña con botones de ojo para alternar visibilidad.
- `modal-crear-reserva`: Registro manual de clientas presenciales/telefónicas.

**Review Focus Check:**
- Review Focus 4: Modal de perfil permitiendo editar usuario de acceso y contraseña sin errores.

**Steps:**
- [ ] Escribir prueba unitaria para `admin-login.component.spec.ts`.
- [ ] Implementar componente `admin-login`.
- [ ] Implementar `admin-layout` y componentes del dashboard (`semana-calendario`, `reservas-tabla`, `modal-perfil`, `modal-crear-reserva`).
- [ ] Registrar rutas bajo `/admin` protegidas por `authGuard`.
- [ ] Ejecutar `npm test` en `frontend/` y verificar que pasen.
- [ ] Realizar commit: `feat(frontend): implementar portal administrativo completo en angular`.

---

### Task 5: Frontend Angular - Sitio Público de Clientas y Asistente Cotizador

**Files:**
- Create: `frontend/src/app/shared/components/navbar/navbar.component.ts|html|scss`
- Create: `frontend/src/app/shared/components/footer/footer.component.ts|html|scss`
- Create: `frontend/src/app/features/public/home/home.component.ts|html|scss`
- Create: `frontend/src/app/features/public/components/catalogo-servicios/catalogo-servicios.component.ts|html|scss`
- Create: `frontend/src/app/features/public/components/cotizador-bot/cotizador-bot.component.ts|html|scss`
- Modify: `frontend/src/app/app.routes.ts`
- Test: `frontend/src/app/features/public/components/cotizador-bot/cotizador-bot.component.spec.ts`

**Requirements:**
- `home`: Landing page editorial fiel al diseño de marca de Talita Kumi (Hero con fotografía, Historia de Naomi, Catálogo interactivo por pestañas, Galería, Testimonios y Footer).
- `cotizador-bot`:
  - Asistente interactivo paso a paso: Técnica (Semipermanente, Kapping, Soft Gel, Acrílicas) -> Largo (N° 1 al 5) -> Nivel de Arte (Básico, Intermedio, Avanzado) -> Retiro previo.
  - Llamada a `POST /api/cotizador/calcular` para mostrar desglose de precios al instante.
  - Selección de fecha y turno con consulta a `GET /api/reservas/disponibilidad`.
  - Envío de reserva mediante `POST /api/reservas` y apertura de WhatsApp con mensaje formateado para depósito de S/. 20.

**Review Focus Check:**
- Review Focus 3 & 5: Prueba que verifique el cálculo y la emisión de reserva hacia el backend.

**Steps:**
- [ ] Escribir prueba unitaria para `cotizador-bot.component.spec.ts`.
- [ ] Implementar `navbar`, `footer` y `catalogo-servicios`.
- [ ] Implementar `home.component` integrando los módulos de contenido.
- [ ] Implementar `cotizador-bot.component` con persistencia en API y enlace a WhatsApp.
- [ ] Conectar rutas públicas en `app.routes.ts`.
- [ ] Ejecutar `npm test` y verificar compilación exitosa (`ng build`).
- [ ] Realizar commit: `feat(frontend): implementar sitio publico y cotizador interactivo en angular`.

---

### Task 6: Verificación Integral Extremo a Extremo, Scripts y Documentación

**Files:**
- Create: `README.md` (o actualizar en raíz de monorepo)
- Modify: `TalitaKumiWebApp/Properties/launchSettings.json`
- Test: Ejecución simultánea backend (`dotnet test`) y frontend (`ng build`)

**Requirements:**
- Documentar en `README.md` los pasos para levantar ambos proyectos en paralelo:
  1. Backend: `cd TalitaKumiWebApp && dotnet run` (expuesto en `http://localhost:5000`).
  2. Frontend: `cd frontend && npm start` (abierto en `http://localhost:4200`).
- Validar que todas las pruebas automatizadas del backend (51+ pruebas) y las del frontend se ejecuten con éxito.
- Validar compilación de producción del frontend (`ng build --configuration production`).

**Steps:**
- [ ] Ejecutar la suite completa de pruebas de backend: `dotnet test`.
- [ ] Ejecutar la suite completa de pruebas de frontend: `npm test -- --watch=false`.
- [ ] Ejecutar `ng build` para confirmar que no existan errores de compilación TypeScript/SCSS.
- [ ] Crear/actualizar `README.md` con instrucciones claras de desarrollo y puertos.
- [ ] Realizar commit: `docs: agregar guia de ejecucion para arquitectura desacoplada backend y frontend`.
