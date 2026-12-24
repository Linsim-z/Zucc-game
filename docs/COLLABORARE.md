# Lavorarci in due, ognuno con il proprio Claude

Il punto d'incontro è questo repository, non la chat. Una chat condivisa si può leggere, ma non continuare: le modifiche passano da GitHub.

## Una volta sola

**Chi possiede il repository**

1. Su GitHub apre *Settings → Collaborators → Add people* e invita il collega con il suo nome utente GitHub.
2. Unisce il lavoro fatto finora nel ramo `main`, così chi arriva parte da lì.

**Chi si aggiunge**

1. Accetta l'invito che arriva da GitHub.
2. Entra in [claude.ai/code](https://claude.ai/code) con il proprio account e collega GitHub quando viene chiesto.
3. Apre una nuova sessione scegliendo il repository `Zucc-game`.

Non serve spiegare il progetto da capo: il Claude del collega legge `CLAUDE.md`, dove ci sono stile, regole e cose da fare. In alternativa si può lavorare dal proprio computer con Claude Code, dopo aver clonato il repository.

## Ogni volta

1. Si apre una sessione nuova e si chiede la modifica. Claude lavora su un ramo separato.
2. Quando va bene, si chiede a Claude di aprire una **pull request**.
3. L'altra persona la guarda e la unisce a `main`.

Per non toccare gli stessi file nello stesso momento conviene dividersi per zone: testi (`hub.text.ts`, `floor1.text.ts`, `registry.text.ts`), abilità (un file per personaggio in `src/characters/skills/`), nemici (un file per creatura in `src/foes/`), disegni (`tools/art/kit/`), un piano nuovo.

I file generati (`public/assets/`, `*.generated.json`) non si uniscono a mano: se due rami li hanno cambiati entrambi, si tiene uno dei due e si rilancia il comando `npm run art:…` di quella scena.

## Mostrare la chat

In alto nella sessione c'è **Share**: si sceglie *Team* o *Public*, a seconda del piano, poi *Copy link*. Chi apre il link vede tutta la conversazione, anche i messaggi scritti dopo. Per smettere si rimette *Private*.

## Far giocare gli altri

Si gioca su <https://linsim-z.github.io/Zucc-game/>. La pagina è pubblica e si aggiorna da sola qualche minuto dopo ogni modifica unita a `main`: basta mandare il link. Se una pubblicazione non riesce, l'errore è nella scheda *Actions* del repository.
