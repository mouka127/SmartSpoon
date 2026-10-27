# Cooksphere

Cooksphere är en matlagningsapp. Du beskriver vad du vill laga, pratar recept med Grok och samlar ingredienserna på en inköpslista som hör till ditt konto.

Gränssnittet är en Vite- och React-app. Express tar emot anropen. Inloggning sker med Clerk. Inköpslistan och samtalen sparas i PostgreSQL via Prisma, knutna till Clerk-användaren. Grok-nyckeln används bara av API-servern.

| Sida | Adress | Vad den gör |
| --- | --- | --- |
| Start | `/` | Introduktion. Öppen utan inloggning. |
| Kök | `/kok` | Receptchatt. Grok kan lägga till och ta bort varor på inköpslistan. |
| Inköp | `/inkop` | Listan för det inloggade kontot. Varor kan bockas av, ändras och tas bort. |

Kök och Inköp kräver inloggning. Inköpslistan går att använda utan Grok-nyckel. Chatten svarar först när `XAI_API_KEY` finns i `.env`.

## Köra lokalt

Kräver Node.js 22.12 eller nyare, och PostgreSQL lokalt. På den här maskinen är det Homebrew `postgresql@15`, med en databas som heter `cooksphere`.

```bash
brew services start postgresql@15
createdb cooksphere
cp .env.example .env
npm install
npm run db:migrate
npm run dev
```

`createdb` behövs bara första gången. `npm install` genererar Prisma-klienten. `npm run db:migrate` skapar tabellerna.

Gränssnittet körs på http://localhost:5173 och API:t på http://localhost:3001. Vite skickar `/api` vidare till API:t.

I `.env`:

- Clerk-nycklarna för utveckling ligger redan där. Logga in via knapparna i sidhuvudet. När appen ska kopplas till ditt Clerk-konto, kör `npx clerk auth login` i den här mappen.
- `DATABASE_URL` pekar på den lokala databasen, till exempel `postgresql://DITT_ANVÄNDARNAMN@localhost:5432/cooksphere`. Inget lösenord behövs när databasen ägs av ditt OS-konto.
- Lägg in en nyckel från [console.x.ai](https://console.x.ai) som `XAI_API_KEY` och starta om `npm run dev` när chatten ska svara.
