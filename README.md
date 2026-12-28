# Escape the Hack 2.0 — The Breach

Digitale escape room voor tablets, bedoeld voor bedrijfsuitjes en teambuilding van Flitz-events. Alle hacks zijn fictie binnen het spel. Er wordt geen extern systeem benaderd.

## Starten op de evenementlaptop

```bash
npm install
npm run dev
```

Open het beheer op `http://<ip-van-deze-laptop>:3000/admin`.

Zolang `ADMIN_PASSWORD` niet is gezet, is het wachtwoord `flitz-admin`. Zet een eigen wachtwoord in `.env` (zie `.env.example`) voor je de laptop buiten het evenement-wifi bereikbaar maakt.

Tablets op hetzelfde wifi openen de QR-link. Staat het beheer op `localhost`, dan gebruikt de QR het gevonden netwerkadres.

## Sessie

1. Log in als instructeur.
2. Vul teamnamen, duur en spelvariant in. Hints kosten bij nieuwe sessies standaard geen tijd; kies Awareness eenvoudig voor een begeleide training.
3. Laat elk team de eigen QR of code openen. Ze wachten in de lobby.
4. Start iedereen tegelijk. Elk team begint op kantoor bij Nexora. De klok van 60 minuten start pas als dat team na NORA op Onderzoek starten drukt.

Voortgang, scores en oplossingen worden op de server gecontroleerd. Een tablet bewaart de laatste stand lokaal en stuurt invoer opnieuw na een korte netwerkonderbreking.

## Gegevens

Zonder `DATABASE_URL` gebruikt de app een SQLite-bestand in `data/game.sqlite`. Dat past bij één laptop op locatie.

Voor meerdere servers:

```bash
DATABASE_URL=postgres://user:pass@host:5432/escape
```

## Spel

Eén doorlopend incident: werkdag, phishingmail, aanval, en daarna 23 opdrachten in één spoor. Een herkende phishingmail levert 200 punten op; de aanval start dan alsnog. Hints hebben drie niveaus en een extra vangnet. NORA geeft gratis uitleg bij de huidige opdracht en verwijst naar hulp na een afwijzing of twee minuten zonder voortgang. De uitgebreide stapsgewijze hulp is onderdeel van Awareness eenvoudig. In het begin- en eindrapport van de trainingsvarianten wordt dezelfde korte meting op teamniveau naast elkaar gezet; geen onderdeel van de spelscore. De score telt opgeloste opdrachten, afgeronde missies, resterende crisistijd en een afrondingsbonus.

## Scripts

- `npm run dev` — ontwikkelserver op het netwerk
- `npm test` — oplossingen, timer en score
- `npm run build` — productiebouw
- `npm start` — productieserver op het netwerk

## Privé-documentencentrum

Startscherm → **Documentencentrum**, of Game Control → Documentencentrum.
De bestaande beheerlogin én een expliciet ingesteld eigen ADMIN_PASSWORD zijn vereist, ook in ontwikkelmodus. De pagina bevat geen documenten in de publieke frontend; iedere catalogus- en bestandsaanvraag gebruikt dezelfde server-side beheercontrole.

Installeer het aparte, niet-openbare documentenpakket op de evenementlaptop:
1. Pak de ontvangen ZIP uit. Kopieer de map `documenten` met `catalog.json` en inhoud naar `data/documenten` in deze projectmap, of stel `ESCAPE_DOCS_DIR` in op een eigen afgeschermde servermap.
2. Start/herstart de server. Open de documentbibliotheek en controleer de teller; alle bestanden horen beschikbaar te zijn.
3. De bestanden worden via de server gelezen. Ze hoeven niet opnieuw mee te bouwen. Plaats ze nooit in `public/` of in een openbare Git-repository; `data/documenten/` is uitgesloten in .gitignore.
4. Voor cloudhosting is een private, persistente servermap vereist. Op een serverless platform zonder private mount is dit lokale pakket niet automatisch beschikbaar. Publiceer nooit een ZIP met antwoorden via een statische site.

Het register mag alleen veilige bestandsnamen met .md, .txt, .docx, .pdf, .pptx bevatten; maximaal 64 MiB per bestand.
Beperk OS-toegang tot deze map. Een beheerder kan documenten openen/downloaden; een reeds gedownload document wordt niet teruggetrokken bij afmelden. De openbare repository bevat al spelvalidatiecode; een beheerlogin maakt die bestaande openbare broncode niet geheim.
