# Talita Kumi - Nail Studio & Academy

Sistema web para el salón y academia de uñas **Talita Kumi**, diseñado bajo una arquitectura desacoplada de alto rendimiento y diseño de marca editorial Koi.

---

## 🏛️ Arquitectura del Proyecto

El repositorio está estructurado como un **monorepo ligero** compuesto por dos proyectos independientes:

```
TalitaKumi/
├── TalitaKumiWebApp/     # Backend RESTful Web API (.NET 10 + EF Core + SQL Server)
│   ├── Controllers/Api/  # Endpoints REST (Auth, Reservas, Servicios, Cotizador)
│   ├── Services/         # Lógica de negocio (JWT, Cotizaciones, Agenda)
│   └── tests/            # Suite de 63 pruebas unitarias automatizadas
│
└── frontend/             # Frontend SPA en Angular 21 (Standalone Components, TypeScript, SCSS)
    ├── src/app/core/     # Servicios HTTP, Models, AuthGuard y Bearer Interceptor
    ├── src/app/features/ # Portal Administrativo y Sitio Público con Cotizador Bot
    └── src/styles.scss   # Paleta Koi (#E85D3F, #CF4B2F, #FAF7F2) y Bootstrap 5
```

---

## 🚀 Guía de Ejecución Local

### 1. Requisitos Previos
- **.NET 10 SDK**
- **Node.js 20+** y **npm**
- **SQL Server** (LocalDB o instancia local)

---

### 2. Levantar el Backend (ASP.NET Core Web API)

1. Ingresar a la carpeta del backend:
   ```bash
   cd TalitaKumiWebApp
   ```
2. Asegurar que el archivo `.env` contenga las configuraciones de seguridad:
   ```env
   ASPNETCORE_ENVIRONMENT=Development
   JWT_SECRET_KEY=TalitaKumiSuperSecretKey2026SecureNailStudioKey!
   CORS_ALLOWED_ORIGINS=http://localhost:4200,http://127.0.0.1:4200
   ```
3. Ejecutar el servidor:
   ```bash
   dotnet run --launch-profile http
   ```
   *El backend estará expuesto en: `http://localhost:5000`*

---

### 3. Levantar el Frontend (Angular 21 SPA)

1. En una nueva terminal, ingresar al directorio del frontend:
   ```bash
   cd frontend
   ```
2. Instalar dependencias (solo la primera vez):
   ```bash
   npm install
   ```
3. Iniciar el servidor de desarrollo de Angular:
   ```bash
   npm start
   ```
   *El frontend abrirá en: `http://localhost:4200`*

---

## 🧪 Ejecución de Pruebas Automatizadas

El sistema cuenta con una cobertura integral de pruebas unitarias tanto en backend como en frontend:

### Backend (.NET 10)
```bash
dotnet test tests/TalitaKumiWebApp.Tests/TalitaKumiWebApp.Tests.csproj
```
> **Resultado:** 63 pruebas ejecutadas con éxito (0 fallos). Incluye validación de token JWT, roles, cambio de usuario de acceso, filtros de agenda semanal y motor de cotizaciones.

### Frontend (Angular 21 / Vitest)
```bash
cd frontend && npm test
```
> **Resultado:** 15 pruebas unitarias ejecutadas con éxito (0 fallos). Valida `AuthService`, `authInterceptor`, `AdminLoginComponent`, `CotizadorBotComponent` y `App`.

### Compilación de Producción del Frontend
```bash
cd frontend && npm run build
```
> Genera los bundles optimizados con carga diferida (lazy loading) en `frontend/dist/frontend`.

---

## 🔑 Credenciales de Acceso al Panel Administrativo
- **Ruta de Acceso:** `http://localhost:4200/admin/login`
- **Usuario:** Configurado en la base de datos (por defecto `admin` o el que establezcas en tu perfil).
- **Funcionalidad clave:** Desde el botón *"Mi Perfil"* es posible modificar el usuario de acceso, el nombre completo y la contraseña de manera inmediata.
