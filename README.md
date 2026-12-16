# lux-hello

Portale Lux (ServiceNow AI Experience / AIUX) per l'istanza `deloittedemosam` (https://deloittedemosam.service-now.com).
App scoped `x_475313_lux_hello`, generata con `now-sdk init --template javascript.aiux`.

- Codice dell'app: `src/lux/` (`application.js`, `theme.js`, `pages/`, `widgets/`)
- Configurazione: `aiux.json` (URL `/aiux/lux-hello`, landing `/home`), `now.config.json`
- Guida per gli agenti AI: `AGENTS.md` e le skill in `.claude/skills/`

## Aprire il portale in locale

Il portale, una volta installato, è all'indirizzo
`https://deloittedemosam.service-now.com/aiux/lux-hello/home`, ma si apre solo
se sull'istanza è attivo il runtime Lux (Karuna, servito da `/sncapps/aix`).
In alternativa, il server di sviluppo dell'SDK fa girare il runtime sul tuo
computer e prende i dati dall'istanza.

Requisiti: Node.js 24.14.1 o successivo (vedi `.nvmrc`) e git.

1. Clona il branch e installa le dipendenze:

   ```bash
   git clone -b claude/wonderful-gauss-bm98o3 https://github.com/andreaskappa/lux-hello.git
   cd lux-hello
   corepack pnpm install
   ```

2. Salva le credenziali dell'istanza (chiede utente e password, una volta sola):

   ```bash
   npx now-sdk auth --add https://deloittedemosam.service-now.com --type basic --alias deloittedemosam
   npx now-sdk auth --use deloittedemosam
   ```

3. Avvia il server di sviluppo:

   ```bash
   corepack pnpm dev
   ```

   Apri <http://localhost/aiux/lux-hello/home> e accedi con il tuo utente
   dell'istanza. Le modifiche ai file in `src/lux/` si ricaricano da sole.

   La porta predefinita è la 80. Se è occupata o il sistema non la consente
   (su Linux serve root), usa un'altra porta e apri <http://localhost:8080/aiux/lux-hello/home>:

   ```bash
   PORT=8080 corepack pnpm dev              # macOS / Linux
   $env:PORT=8080; corepack pnpm dev        # Windows PowerShell
   ```

## Build e installazione sull'istanza

```bash
corepack pnpm build
corepack pnpm run deploy
```

L'app è stata installata per la prima volta su `dev394734`; su
`deloittedemosam` va installata con i comandi qui sopra.

Lo scope `x_475313_lux_hello` usa il prefisso vendor di `dev394734`. Prima di
installare, controlla il prefisso di `deloittedemosam` (proprietà
`glide.appcreator.company.code`): se è diverso, valuta se rinominare lo scope.

## Note per le sessioni cloud di Claude Code

Nel container cloud le credenziali dell'istanza le inserisce il proxy di rete,
quindi `now-sdk auth` non serve. Prima dei comandi `now-sdk` esegui:

```bash
source scripts/sn-session.sh
```
