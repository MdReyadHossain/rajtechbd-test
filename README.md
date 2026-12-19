# Rajtech Task

Monorepo containing both the **Frontend** (React + TypeScript + Vite) and **Backend** (NestJS + TypeScript + PostgreSQL/TypeORM) applications in a single repository.

---

## Repository Structure

```text
root/
├── frontend/                     # React + TypeScript + Vite client application
│   ├── .husky/                   # Git pre-commit hooks (lint-staged)
│   ├── public/                   # Static public assets (.htaccess, vite.svg)
│   ├── src/                      # Frontend source code
│   │   ├── assets/               # Global assets, images, and styles (global/, images/, styles/)
│   │   ├── components/           # UI components (auth/, common/, layouts/, sidebar/, user/)
│   │   ├── helpers/              # Constants, utilities, and validation (constant/, utils/, validation/)
│   │   ├── hooks/                # Custom React hooks (useAuthCheck, useBoolean, useCopyToClipboard)
│   │   ├── interface/            # TypeScript interfaces (folder, font, response)
│   │   ├── locales/              # i18n translation files (en, es, fr, pt)
│   │   ├── routes/               # Public and authenticated route definitions
│   │   ├── services/             # API clients (api/) and storage/domain services
│   │   ├── state/                # Redux Toolkit store, Redux-Saga, and feature slices
│   │   │   └── features/         # State slices (fonts, localState, snackbar, userAuth, users)
│   │   ├── App.tsx               # Root application component
│   │   ├── i18n.ts               # i18next localization setup
│   │   ├── main.tsx              # Application entry point
│   │   └── MainAppProvider.tsx   # Global context/store providers
│   ├── .env.example              # Frontend environment variable template
│   ├── .eslintrc.cjs             # ESLint configuration
│   ├── .gitignore                # Frontend-specific ignore rules
│   ├── .prettierignore           # Prettier ignore rules
│   ├── .prettierrc               # Prettier formatting configuration
│   ├── index.html                # HTML entry template
│   ├── package.json              # Frontend dependencies and npm scripts
│   ├── tsconfig.json             # TypeScript configuration
│   ├── tsconfig.node.json        # Node/Vite TypeScript configuration
│   └── vite.config.ts            # Vite bundler configuration
│
├── backend/                      # NestJS + TypeScript REST API server
│   ├── src/                      # Backend source code
│   │   ├── common/               # Global JWT guard, exception filter, and auth decorators
│   │   ├── constants/            # Core and Cloudinary constants
│   │   ├── interfaces/           # Shared TypeScript interfaces
│   │   ├── modules/              # Feature modules
│   │   │   ├── auth/             # Authentication & JWT authorization
│   │   │   ├── cloudinary/       # Media/file upload integration with Cloudinary
│   │   │   ├── tasks/            # Task management endpoints & logic
│   │   │   └── users/            # User management endpoints & entities
│   │   ├── services/             # Shared services (mail.service.ts)
│   │   ├── utils/                # Core, email, response, random string, and sanitization helpers
│   │   ├── app.module.ts         # Root NestJS module (Config, TypeORM, Mailer, Schedule, Modules)
│   │   └── main.ts               # Server bootstrap, CORS, ValidationPipe, and Swagger (/api)
│   ├── .env.example              # Backend environment variable template
│   ├── .gitignore                # Backend-specific ignore rules
│   ├── .prettierrc               # Prettier formatting configuration
│   ├── eslint.config.mjs         # ESLint configuration
│   ├── nest-cli.json             # NestJS CLI configuration
│   ├── package.json              # Backend dependencies, scripts, and Jest config
│   ├── tsconfig.build.json       # Production build TypeScript config
│   └── tsconfig.json             # TypeScript configuration
│
├── .gitignore                    # Root monorepo ignore rules for frontend & backend
└── README.md                     # Project structure and overview
```

---

## Short Descriptions

### Frontend (`frontend/`)
- **Stack**: React 18, TypeScript, Vite, Material UI (`@mui/material`), Redux Toolkit, Redux-Saga, React Router, Axios, React Hook Form, and `i18next`.
- **Architecture**:
  - **`components/` & `routes/`**: Separates public and authenticated routes alongside reusable layout, sidebar, auth, and user UI components.
  - **`state/` & `services/`**: Manages global state with Redux Toolkit + Redux-Saga (`fonts`, `localState`, `snackbar`, `userAuth`, `users`) and handles HTTP requests, cookies, and browser storage (`LocalStorage`, `SessionStorage`).
  - **`locales/` & `helpers/`**: Provides multi-language support (`en`, `es`, `fr`, `pt`) and shared constants/validation utilities.
  - **Tooling**: Configured with ESLint, Prettier, and Husky (`pre-commit` via `lint-staged`).

### Backend (`backend/`)
- **Stack**: NestJS 11, TypeScript, TypeORM with PostgreSQL (`pg`), JWT (`@nestjs/jwt`), Swagger (`@nestjs/swagger`), Nodemailer (`@nestjs-modules/mailer`), `@nestjs/schedule`, Multer, and Cloudinary.
- **Architecture**:
  - **`modules/`**: Modular domain structure covering `auth` (JWT authentication), `users` (user management), `tasks` (task management), and `cloudinary` (image/file uploads).
  - **`common/`**: Enforces global authentication (`JwtAuthGuard`), public route opt-out (`@Public()`), Swagger auth decorators, and uniform error handling (`HttpExceptionFilter`).
  - **`services/` & `utils/`**: Provides email sending (`mail.service.ts`) and shared utilities for API responses, email formatting, random strings, and secret key removal.
  - **Entry (`main.ts` / `app.module.ts`)**: Enables CORS, global `ValidationPipe`, PostgreSQL/TypeORM connection, scheduled jobs, and Swagger API docs at `/api`.
