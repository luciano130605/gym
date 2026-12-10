# Fierro Gym · app de socios

La app que usan los socios en el celu: pase de entrada con QR, clases con cupo, cuota y pagos, perfil.
Está en **gym.lucianodelapena.com** (AWS Amplify) y se instala como app (PWA).

Es una de tres partes:

| | Repo | Dónde |
|---|---|---|
| App de socios (celu) | `gym` (este) | gym.lucianodelapena.com |
| Panel del gimnasio (PC) | [`gym-admin`](https://github.com/luciano130605/gym-admin) | admin.gym.lucianodelapena.com |
| API + Postgres | [`gym-back`](https://github.com/luciano130605/gym-back) | api.gym.lucianodelapena.com |

Desde esta app **no se puede entrar al panel**: el admin es otro proyecto, con otro login, y el back rechaza a los socios en esas rutas.

React 19 · TypeScript · Tailwind v4 · Motion · GSAP · Anime.js · Vitest.

## Correrlo

```bash
npm install
cp .env.example .env.local   # VITE_API_URL=http://localhost:8080 para usar el back local
npm run dev
npm test
npm run build
```

Cuenta de prueba: **sofi@fierro.gym / fierro123**.

## Cómo habla con el back

- `src/lib/api.ts`: login, registro y acciones del socio.
- `src/store/AppStore.tsx`: muestra la última cuenta guardada al toque, aplica cada acción enseguida y la confirma con el back; si el back dice que no, la deshace.
- `src/lib/pass.ts`: el QR va firmado con la clave del socio y cambia cada 30 s. Lo valida el back en la puerta.

## Amplify

- Build: `amplify.yml` (sale a `dist/`). Headers: `customHttp.yml`.
- Reglas de reescritura (en la consola de Amplify):
  - `/r/<*>` → `/invite.html` (200) para los links de "Traé un amigo"
  - `</^[^.]+$|\.(?!(css|gif|ico|jpg|js|png|txt|svg|woff|woff2|ttf|map|json|webmanifest|webp)$)([^.]+$)/>` → `/index.html` (200)
- Variables: `VITE_API_URL`, `VITE_SITE_URL`.
