# Ambiente de prueba y escenarios

`yarn staging` y `yarn e2e` levantan la API y el front contra una base local con datos ficticios que son siempre los mismos. Si un escenario falla, el problema está en el código y no en los datos.

## Antes de empezar

- El PostgreSQL local de desarrollo está arriba.
- `bookandsign-api` está junto a este repo, con sus dependencias instaladas. Si está en otra carpeta, por ejemplo en un worktree, indícala con `BOOKANDSIGN_API_DIR`.
- La primera vez, instala el navegador: `yarn playwright install chromium`.

## Comandos

| Comando | Qué hace |
|---|---|
| `yarn staging` | Deja el ambiente levantado para usarlo a mano en `http://localhost:4300/login`. Conserva lo que captures. |
| `yarn staging:reset` | Igual, pero borra la base y la siembra de nuevo. |
| `yarn e2e` | Recrea su propia base, corre los escenarios y detiene todo. |

Entra con `staff@demo.example.com` y `demo-staff-password`. `Ctrl+C` detiene `yarn staging`.

Los dos ambientes usan bases, puertos y carpetas distintas: pueden correr a la vez y junto a `yarn dev`. Nunca usan `bookandsign_dev` y se detienen si la terminal apunta a una API o a una base que no es local. No hay almacenamiento de archivos: subir o ver archivos falla. La API no se recarga al editarla; vuelve a ejecutar el comando.

`yarn e2e` acepta los argumentos de Playwright: `yarn e2e contracts`, `yarn e2e --headed` o `yarn e2e --trace on`.

## En GitHub

En cada PR y en cada push a `main` corren `yarn test` y `yarn e2e`, este último contra la rama `main` de la API.

- Si falla `yarn test`, no se publica.
- Si falla `yarn e2e`, la corrida queda en rojo pero la publicación sigue. Descarga `playwright-report` desde la corrida para ver qué pasó. Será obligatorio tras 20 corridas seguidas sin fallas al azar.

## Agregar un escenario

1. Crea `e2e/<flujo>.spec.ts` e importa `test`, `expect` y `DEMO` de `./fixtures`. La página ya abre con la sesión del staff. Para una pantalla pública, agrega `test.use({ storageState: { cookies: [], origins: [] } })`.
2. Busca los elementos por etiqueta, rol o texto visible.
3. Comprueba un resultado con `await expect(...)`, que espera solo. No uses `waitForTimeout` ni reintentos.
4. Si el escenario modifica datos, crea los suyos: todos comparten la misma base. Si necesita un dato sembrado nuevo, agrégalo en `src/database/seeds/demo-seed.ts` de la API y en `DEMO` de `e2e/fixtures.ts`.
5. Rompe a propósito lo que prueba y confirma que falla.

```ts
import { DEMO, expect, test } from "./fixtures";

test("staff sees the contract in the list", async ({ page }) => {
  await page.goto("/contracts");

  const row = page.getByRole("row").filter({ hasText: DEMO.contract.sku });
  await expect(row).toContainText(DEMO.contract.clientName);
});
```
