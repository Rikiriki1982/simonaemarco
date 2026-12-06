# Invito di nozze di Simona e Marco

Sito-invito ospitato su **Cloudflare Workers**:

- `public/`: la pagina (`index.html`) e la musica, servite come file statici.
- `src/worker.js`: l'API `/api/*`.
- **D1** (database `simonaemarco`): RSVP con allergie e bambini, tavoli, sfide, testi modificabili (CMS) e stile.
- **R2** (bucket `simonaemarco-foto`): foto caricate dagli invitati, visibili nella Galleria dell'invito.
- Area sposi: il PIN è verificato dal server. `ADMIN_PIN` è il PIN di emergenza, che funziona sempre. Dall'area sposi si può impostare un PIN personale di almeno 6 caratteri.

## Primo deploy dal pannello Cloudflare (senza installare nulla)

1. dash.cloudflare.com → Workers e Pages → **Crea applicazione** → **Importa un repository** → collega GitHub e scegli `simonaemarco`.
2. Ramo di produzione: `cloudflare-migrazione` (o `main` dopo il merge). Lascia i comandi di build/deploy predefiniti (`npx wrangler deploy`) e conferma.
3. Il primo deploy crea da solo il database D1 e il bucket R2. Le tabelle vengono create dal Worker alla prima visita.
4. Nel Worker `simonaemarco` → Impostazioni → Variabili e segreti → aggiungi un **Segreto** `ADMIN_PIN` con il PIN degli sposi.

## Primo deploy da riga di comando (alternativa)

Serve Node.js 20 o superiore e un account Cloudflare.

```bash
npm install
npx wrangler login                                   # apre il browser per accedere a Cloudflare
npx wrangler deploy                                  # crea Worker, database D1 e bucket R2
npx wrangler d1 migrations apply simonaemarco --remote   # crea le tabelle
npx wrangler secret put ADMIN_PIN                    # scegli il PIN di emergenza degli sposi
```

Se `wrangler deploy` non crea da solo database e bucket, crearli a mano e ripetere il deploy:

```bash
npx wrangler d1 create simonaemarco    # poi copia il database_id in wrangler.jsonc
npx wrangler r2 bucket create simonaemarco-foto
```

Il sito sarà su `https://simonaemarco.<tuo-sottodominio>.workers.dev`. Un dominio personalizzato si aggiunge dalla dashboard Cloudflare, in Workers → simonaemarco → Settings → Domains & Routes.

## Aggiornamenti

```bash
npm run deploy
```

## Sviluppo in locale

```bash
echo 'ADMIN_PIN="prova123"' > .dev.vars
npm run dev     # http://localhost:8787
```

## API

| Metodo | Percorso | Chi |
| --- | --- | --- |
| GET | `/api/config` | tutti (testi e stile) |
| POST | `/api/rsvp` | tutti |
| POST | `/api/challenges` | tutti |
| GET / POST | `/api/photos` | tutti (elenco / caricamento, max 10 MB, JPG/PNG/WebP) |
| GET | `/api/photos/:id/file` | tutti |
| POST | `/api/admin/login` | `{ pin }` → token valido 12 ore |
| GET | `/api/admin/data` | sposi: ospiti, tavoli, sfide |
| PUT / DELETE | `/api/admin/guests/:id[/table]` | sposi |
| POST / DELETE | `/api/admin/tables[/:id]` | sposi |
| DELETE | `/api/admin/challenges/:id`, `/api/admin/photos/:id` | sposi |
| PUT | `/api/admin/settings/cms`, `/api/admin/settings/style` | sposi |
| POST | `/api/admin/pin` | sposi: cambia PIN |

Dopo 5 PIN sbagliati l'accesso all'area sposi viene bloccato per 10 minuti.
