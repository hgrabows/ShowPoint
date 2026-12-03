# ShowPoint – Anleitung

*English version: [GUIDE.md](GUIDE.md)*

Der Präsentator ist ein kleiner Vite-Editor (`editor/`), der eine Präsentation aus animierten React-Szenen im Browser abspielt,
an Haltepunkten stoppt und per Leertaste, Pfeiltaste oder Klick weiterschaltet. Dieser Ordner enthält **nur den
Präsentator**. Jede Präsentation liegt in einem eigenen Ordner irgendwo auf der Festplatte und wird im Präsentator
unter „Präsentation“ gewählt.

Alle Pfade wie `src/…` und `quellen/…` in dieser Anleitung meinen den **Ordner der Präsentation**, nicht diesen Ordner.

## Starten

Voraussetzungen: Node.js (ab 20) und – für „Frage zur Folie“, „Folie umbauen“ und „Neue Präsentation“ – eine KI:
die Claude-Code-CLI (`claude`, angemeldet mit deinem Abo), die Codex-CLI (`codex`, angemeldet mit dem
ChatGPT-Konto über `codex login`) **oder** die Antigravity-CLI von Google (`agy`), alle ohne API-Schlüssel; oder ein eigener Anbieter mit URL und Schlüssel
(siehe „KI wählen“). Einstellungen wie Modell und Effort kommen in die freiwillige Datei `.env` (siehe dort „Die Einstellungsdatei `.env`“).

```bash
git clone https://github.com/hgrabows/ShowPoint.git
```

```bash
cd ShowPoint
```

```bash
npm install
```

```bash
npm run edit
```

**Aktualisieren:** im ShowPoint-Ordner `git pull` und danach wieder `npm install`. Neue Versionen können neue Pakete
mitbringen (etwa für den PowerPoint-Export); ohne `npm install` fehlen sie und der Start oder Export bricht ab.

Der Präsenter öffnet sich dann selbst im Standardbrowser unter <http://localhost:5173> (ohne Browser:
`BROWSER=none npm run edit`). Der Port ist fest; läuft dort schon ein anderer Editor, bricht der Start ab –
den anderen zuerst beenden. Ist noch keine Präsentation gewählt, zeigt die Seite nur die Auswahl.

Tasten: Leertaste / → / Enter / Klick = weiter · ← = zurück · `S` = Haltepunkt ein/aus · `F` = Vollbild · `?` = Frage an die KI
· `U` = Folie umbauen · `P` = zeichnen.

**In die Folie zeichnen:** `P` schaltet den Stift ein. Dann malt man mit Maus, Trackpad, Grafiktablett oder Finger
frei auf die Folie, auch im Vollbild; ein Strich blättert nicht weiter. `1`–`4` wählen die Farbe (Rot, Gelb, Grün,
Blau), `Z` nimmt den letzten Strich zurück, `C` löscht alles, `P` oder `Esc` legt den Stift weg (`Esc` verlässt im
Vollbild auch das Vollbild). Weiterblättern geht mit Stift wie sonst. Die Zeichnung wird nicht gespeichert: Sie
verschwindet beim Wechsel zur nächsten Folie und wenn man den Stift weglegt.

**Folien umsortieren:** Rechts oben unter „Folien“ stehen alle Folien in ihrer Reihenfolge. Eine Zeile ziehen
verschiebt die Folie (ein gelber Strich zeigt, wo sie landet), ein Klick springt zu ihr. Gespeichert wird sofort in
`content.json` (`order`); die Folien selbst bleiben unverändert.

**Folien entfernen:** 🗑 rechts in der Zeile (erscheint beim Darüberfahren). Die Folie verschwindet aus der
Präsentation, Texte und Code bleiben aber erhalten: Unter der Liste steht „Entfernte Folien (n)“, dort fügt
„↩ wieder einfügen“ sie an ihrer alten Stelle wieder ein. Endgültig löschen (auch den Code) geht über „Folie umbauen“.
In `content.json` stehen entfernte Folien weiter unter `scenes`, aber nicht in `order`; `removed` merkt sich ihre Stelle.

## KI wählen: Claude Code, OpenAI Codex, Gemini oder Custom

Wer Fragen beantwortet, Folien umbaut und neue Präsentationen erzeugt, legst du einmal fest: im Präsentator links oben
unter **„KI“** oder in der `.env` mit `KI=`. Die Wahl gilt für alles, bis du sie änderst.

Direkt darunter wählst du **Modell** und **Denkaufwand** (Reasoning Effort) – getrennt für „Frage zur Folie“ und für
„Folie umbauen“/„Neue Präsentation“. Die Modellliste fragt der Präsentator beim Programm selbst ab (`codex debug
models`, `agy models`), sie passt also zu deinem Konto und deiner Version. Claude Code hat keinen solchen Befehl; dort
stehen die Familien Opus, Fable, Sonnet, Haiku (immer das neueste Modell der Familie), und unter **„Anderes Modell …“**
trägst du eine volle Modell-ID ein, etwa `claude-opus-4-6` für eine bestimmte, auch ältere Version. ShowPoint probiert
sie vor dem Speichern mit einer kurzen Frage aus. „Standard“ lässt das Programm entscheiden. Mehr Denkaufwand ist gründlicher, aber langsamer und verbraucht
mehr vom Kontingent – für Fragen reicht meist „niedrig“, für Umbauen „mittel“ bis „hoch“. Die Auswahl landet in der
`.env` (Schlüssel in der Tabelle) und gilt ab der nächsten Frage. Die Einstellungen in der Codex-CLI selbst
(`/model`, `~/.codex/config.toml`) nutzt ShowPoint nicht. Bei Custom steht das Modell fest in der `.env`.

| `KI=` | Was läuft | Zugang | Modell und Effort in `.env` |
|---|---|---|---|
| `claude` | Claude-Code-CLI (`claude`) | dein Claude-Abo, kein Schlüssel | `CLAUDE_MODEL`, `CLAUDE_EFFORT_FRAGEN`, `CLAUDE_EFFORT_UMBAU` |
| `codex` | Codex-CLI (`codex`) | dein ChatGPT-Konto (`codex login`), kein Schlüssel | `CODEX_MODEL`, `CODEX_EFFORT_FRAGEN`, `CODEX_EFFORT_UMBAU` |
| `gemini` | Antigravity-CLI von Google (`agy`) | dein Google-Konto (einmal `agy` starten und anmelden; die Anmeldung der Antigravity-App wird mitbenutzt) | `GEMINI_MODEL`, `GEMINI_EFFORT_FRAGEN`, `GEMINI_EFFORT_UMBAU` |
| `custom` | Codex-CLI, umgestellt auf einen eigenen Anbieter | `LLM_BASE_URL` und `LLM_API_KEY` | `LLM_MODEL`, `LLM_REASONING_EFFORT` |

Leer = automatisch: Claude Code, oder Codex, wenn nur das installiert ist. Man braucht also nur eines der Programme.

Bei `codex` und `custom` schaltet ShowPoint die Zusatzfunktionen von Codex ab, die eine Folie nicht braucht: vor allem
die Apps des ChatGPT-Kontos (Gmail, Google Drive, Kalender …), dazu Plugins, Unteragenten und Bilderzeugung. Allein ihre
Beschreibungen wären sonst rund 75 000 Token je Anfrage – ein lokales Modell bräuchte Minuten, nur um sie zu lesen –, und
beim Umbauen soll die KI nicht an deine Post kommen. Ein lokales Modell (z. B. über Ollama) muss Werkzeuge zuverlässig
aufrufen können; kleinere Modelle antworten oft nur mit Text, dann bleibt die Präsentation leer. Bei `claude` bekommt
die KI ohnehin nur die Werkzeuge, die der Auftrag braucht, keine eigenen MCP-Server und nicht das automatische Gedächtnis
von Claude Code.

**Die Einstellungsdatei `.env`.** Sie liegt im ShowPoint-Ordner und enthält deine eigenen Einstellungen: welche KI,
Modell und Effort, den Custom-Anbieter und die gewählte Präsentation. Sie ist freiwillig – ohne sie läuft alles mit den
Standardwerten, und der Präsentator legt sie selbst an, sobald man eine KI oder Präsentation wählt (dann nur mit `KI=`
und `INHALT=`). Modell und Effort wählt man am einfachsten im Präsentator (siehe oben). Für Custom kopiert man vor dem
ersten Start einmal die Vorlage und füllt sie aus:

```bash
cp .env.example .env
```

Gibt es `.env` schon, übernimmt man stattdessen die benötigten Zeilen aus `.env.example` – Überkopieren würde die
eigene Auswahl zurücksetzen. Änderungen gelten ab der nächsten Frage bzw. dem nächsten Auftrag, ohne Neustart. `.env` steht in `.gitignore` und
bleibt auf deinem Rechner.

- **Custom** braucht die Codex-CLI als Werkzeug und einen Anbieter, der die
  „Responses“-Schnittstelle von OpenAI anbietet – eine andere spricht Codex nicht. Fragen zur Folie gehen bei Custom
  direkt an den Anbieter (Chat-Schnittstelle), ohne Websuche.
- **Rechte:** Claude Code bekommt nur einzelne Werkzeuge (lesen, in `src/` schreiben, Vorschau). Codex arbeitet über eine
  Shell; dort setzt seine Sandbox die Grenzen: schreiben nur im `src/` der Präsentation (bei „Neue Präsentation“ im neuen
  Ordner), lesen nur ShowPoint, die Präsentation und die im Auftrag genannten Quellen, `.env` gesperrt, kein Netz für
  Befehle. Temporäre Ordner des Systems bleiben beschreibbar. Die eigene Codex-Konfiguration (`~/.codex/config.toml`)
  wird nicht benutzt.
- **Gemini (`agy`)** arbeitet mit eigenen Berechtigungsregeln und einer Terminal-Sandbox: schreiben nur im `src/` der
  Präsentation (bei „Neue Präsentation“ im neuen Ordner), lesen nur ShowPoint, die Präsentation und die Quellen, `.env`
  gesperrt, Webseiten nur von den im Auftrag genannten Adressen. Eine Eigenheit: Ein verweigerter Zugriff beendet dort
  den ganzen Lauf ohne Ergebnis – dann steht der Grund im Protokoll, und man startet den Auftrag neu. Für den Lauf legt
  ShowPoint kurz `src/.agents/mcp_config.json` an und entfernt es wieder. Welche Modelle dein Konto anbietet, zeigt
  `agy models`. Installation: <https://antigravity.google/docs/getting-started?tab=cli>.
- **Links im Auftrag:** Claude darf genau die genannten Adressen lesen. Bei Codex lässt sich das Web-Werkzeug nicht auf
  Adressen begrenzen; es ist nur an, wenn der Auftrag Links enthält. Bei Custom gibt es kein Web-Werkzeug.
- **PDF-Quellen** liest Claude direkt; Codex hat dafür nur die Shell und kommt mit PDFs schlechter zurecht – Text- oder
  Markdown-Dateien sind dort die bessere Quelle.

## Sprache (Deutsch / Englisch)

- Die Oberfläche lässt sich oben in der Leiste zwischen **DE** und **EN** umschalten. Voreinstellung ist die Sprache
  des Browsers; die Wahl merkt sich der Browser.
- Claude antwortet (Fragen, Umbau, Erzeugen) in der gewählten Sprache.
- Eine neue Präsentation, die aus der englischen Oberfläche erzeugt wird, startet mit der englischen Vorlage
  (`vorlage/` mit den englischen Dateien aus `vorlage/en/` darüber) und dem Prompt aus `prompt.en.txt`.
- Die Texte auf den Folien richten sich nach der Sprache des Auftrags (z. B. „Sprache: Deutsch“ im Prompt).

## Präsentator und Inhalt sind getrennt

**Inhalt** ist ein eigener Ordner mit drei Teilen:

- `src/` – die Folien und Texte.
- `quellen/` – **was** gesagt wird: Material zum Thema (Notizen, Artikel, PDFs). Daraus beantwortet „Frage zur Folie“
  Fragen, und beim Erstellen und Umbauen schlägt die KI dort Fakten und Zahlen nach.
- `vorgaben/` – **wie** etwas gezeichnet wird: Darstellungsregeln, z. B. die eigene ER-Schreibweise für PlantUML.
  Die KI hält sich bei jedem Umbau daran (siehe „Vorgaben für die Darstellung“).

Beide Ordner gehören zur Präsentation und kommen mit, wenn man sie kopiert oder weitergibt.
**Präsentator** ist dieser Ordner: `editor/`, `vite.config.mts`, `scripts/`, `.env`, `node_modules`. Hier steht nichts Themenspezifisches.

Der Inhalt muss nur diese Schnittstelle erfüllen (Typen dazu in `editor/types.ts`):

| Datei im Inhaltsordner | Pflicht | Aufgabe |
|---|---|---|
| `src/Video.tsx` | ja | exportiert `Video`, eine React-Komponente mit der Eigenschaft `{content}` |
| `src/content.json` | ja | `title` (Name der Präsentation), `order`, `scenes` – je Szene `name` (Kurzname für die Leiste), `dur`, `stops`, `t`, `lists`, optional `kicker`, `title`, `captions` |
| `src/design.json` | nein | Design: Farben, Schrift, Hintergrund, Formen (siehe „Design“); ohne die Datei gilt das dunkle Standard-Aussehen |
| `src/begleittext.md` | nein | Thema, Zielgruppe, Ton für die `?`-Taste |
| `src/umbau-regeln.md` | nein | Besonderheiten dieser Folien für „Folie umbauen“ |
| `vorgaben/*.md, *.txt` | nein | Vorgaben, wie etwas gezeichnet wird (z. B. ER-Diagramme) – gelten bei jedem Umbau |
| `quellen/*.md, *.txt, *.pdf` | nein | gehen bei Fragen als Text an das Modell |

Welche Präsentation gezeigt wird, wählt man im Präsentator rechts oben unter „Präsentation“:

- Die Liste zeigt alle eingehängten Präsentationen (Einträge unter `inhalte/`).
- „Anderen Ordner wählen …“ öffnet den Ordner-Dialog von macOS, „Pfad eintippen …“ nimmt einen Pfad. Der Ordner darf
  irgendwo liegen; er muss `src/Video.tsx` und `src/content.json` enthalten.
- Ein gewählter Ordner wird als Verknüpfung unter `inhalte/<name>` eingehängt (nichts wird kopiert), damit er die
  installierten Pakete des Projekts findet. Seine Dateien bleiben, wo sie sind. Aus der Liste entfernt man ihn
  mit dem Knopf „Aus Liste entfernen“ (löscht nur die Verknüpfung). `inhalte/` steht in `.gitignore`.
- Die Wahl steht als `INHALT` in `.env` und gilt auch nach einem Neustart. Fragen, Quellen, Speichern und
  „Folie umbauen“ beziehen sich immer auf die gewählte Präsentation.

## Wie die Teile zusammenhängen

| Datei | Aufgabe |
|---|---|
| `src/content.json` | Reihenfolge der Szenen, Dauer, Haltepunkte und alle Texte. Der Editor liest und schreibt diese Datei. |
| `src/Video.tsx` | Tabelle `REG`: ordnet jeder Szenen-ID aus `content.json` eine React-Komponente zu und reiht sie hintereinander. |
| `src/scenesA.tsx`, `scenesB.tsx`, `scenesC.tsx` | Die Szenen selbst. |
| `src/ui.tsx` | Bausteine für Szenen (`Scene`, `Appear`, `Box`, `Arrow`, Farben `C` …) und die Typen `SceneContent`, `SceneProps`. Farben und Schrift liest sie aus `src/design.json`. |
| `src/design.json` | Das Design der Präsentation: Farben, Schrift, Hintergrund, Formen. Gewählt und gewechselt im Präsentator, verfeinert per Auftrag. |
| `runtime/` | Laufzeit: die Bausteine, die Szenen aus `'showpoint'` importieren (siehe unten), und der Player. |
| `render/`, `scripts/stills.mjs` | Renderer: öffnet die Präsentation in einem unsichtbaren Chrome und fotografiert einzelne Bilder. |
| `scripts/render.mjs`, `scripts/pdf.mjs`, `scripts/handout.mjs`, `scripts/vorschau*.mjs` | Präsentator: rendert die gewählte Präsentation als Video bzw. PDF, druckt das Handout und erzeugt die Vorschaubilder für Claude. |
| `scripts/vertonung.mjs`, `scripts/ton/sprechen.py`, `scripts/sprechtext.mjs`, `scripts/ton-einrichten.mjs`, `stimmen/` | Video mit Ton: Sprechtext vorlesen (Qwen3-TTS oder Piper), Bilder je Abschnitt für die KI, Einrichten der Stimmen, die Stimmvorlagen. |
| `editor/main.tsx` | Oberfläche des Präsentators. Die Anzeigenamen der Szenen kommen aus `content.json` (`name`). |
| `vite.config.mts` | Server: `/api/content` (lesen/speichern), `/api/ask` (die `?`-Taste), `/api/rebuild` (Folie umbauen), `/api/create` (neue Präsentation), `/api/handout` (Handout als A4-PDF); Zugänge aus `.env`. |
| `prompt.txt`, `prompt.en.txt`, `vorlage/` | Vorlage für den Prompt (deutsch/englisch) und Gerüst (Bausteine, Beispiel-Szene) einer neuen Präsentation; `vorlage/en/` enthält die englischen Fassungen der Texte. |

## Weg A: neue Szenen einladen (empfohlen)

So passen neu erzeugte Szenen vollständig in den Präsentator, mit editierbaren Texten und Haltepunkten.

### 1. Szenen-Datei nach `src/` legen

Jede Szene ist eine Komponente mit dieser Signatur:

```tsx
import React from 'react';
import {Appear, Scene, SceneProps} from './ui';

export const Einstieg: React.FC<SceneProps> = ({dur, c}) => (
  <Scene dur={dur} kicker={c.kicker} title={c.title} captions={c.captions}>
    <Appear at={20}>
      <div style={{fontSize: 60}}>{c.t.t01}</div>
    </Appear>
  </Scene>
);
```

Regeln:

- `useCurrentFrame()` zählt in jeder Szene ab 0 (die Szenen laufen in einer `Series`).
- Texte nicht fest in die Komponente schreiben, sondern aus `c.t.<schlüssel>` bzw. `c.lists.<schlüssel>` lesen –
  nur dann erscheinen sie rechts im Editor und lassen sich ändern.
- Format ist 1920 × 1080 bei 30 Bildern pro Sekunde.
- `Scene` aus `ui.tsx` liefert Hintergrund, Überschrift und Untertitel; wer ein eigenes Layout will, kann stattdessen `AbsoluteFill` verwenden.

### 2. In `src/Video.tsx` anmelden

```tsx
import {Einstieg} from './meineSzenen';

const REG: Record<string, React.FC<SceneProps>> = {
  einstieg: Einstieg,
  // … weitere Szenen
};
```

Gezeigt wird nur, was in `content.json` unter `order` steht.
Jede ID aus `order` muss aber in `REG` stehen. Fehlt eine, zeigt der Präsentator an ihrer Stelle einen roten Hinweis
(„Szene „…“ fehlt in REG“), und nach einem Umbau oder dem Erzeugen meldet das Protokoll die fehlenden IDs.

### 3. In `src/content.json` eintragen

```json
{
  "title": "Mein Thema",
  "order": ["einstieg"],
  "scenes": {
    "einstieg": {
      "name": "Einstieg",
      "dur": 300,
      "kicker": "Dachzeile",
      "title": "Überschrift der Szene",
      "captions": [{"at": 10, "text": "Untertitel ab Bild 10"}],
      "stops": [150],
      "t": {"t01": "Text im Bild"},
      "lists": {}
    }
  }
}
```

- `dur`: Länge der Szene in Bildern (30 = 1 Sekunde).
- `stops`: Haltepunkte als Bildnummern innerhalb der Szene. Kann leer sein (`[]`) und später im Editor mit `S` gesetzt werden.
- `t` und `lists` müssen vorhanden sein, notfalls leer (`{}`); `stops` muss eine Liste sein. Fehlt eines davon, stürzt der Editor ab.
- `kicker`, `title`, `captions` sind freiwillig; ebenso `name` (ohne ihn zeigt die Leiste die ID).

Der Editor überschreibt `content.json` beim Bearbeiten; eine Versionsverwaltung im Ordner der Präsentation ist deshalb sinnvoll.

### 4. Kleinigkeiten anpassen

- `?`-Taste: Thema, Zielgruppe und Ton stehen in `src/begleittext.md`, das Nachschlagematerial im Ordner `quellen/`. Beides auf das neue Thema umstellen, sonst antwortet das Modell mit falschem Hintergrund. Geantwortet wird von der KI, die im Präsentator unter „KI“ gewählt ist; Modell und Denkaufwand stehen in `.env` (Vorlage: `.env.example`, siehe „KI wählen“).
  Mit „Claude Code“ darf das Modell bei Fragen **im Internet suchen und Webseiten lesen** (WebSearch, WebFetch) – etwa für aktuelle Fakten – und nennt dann die genutzten Seiten; im Dialog erscheint, wonach es sucht (🔎) und was es liest (🌐). Dateien lesen oder Befehle ausführen kann es dabei nicht. Bei Custom antwortet der Anbieter direkt, ohne Internetzugang.
  Es antwortet die im Präsentator gewählte KI (siehe „KI wählen“); eine eigene Auswahl gibt es im Fragen-Fenster nicht. Claude Code, Codex und Gemini dürfen für eine Frage im Internet suchen, bekommen dabei aber keine Shell und keinen Zugriff auf Dateien.
  Angefangener Text in den Fenstern „Frage zur Folie“, „Folie umbauen“ und „Handout“ geht nicht verloren: Er bleibt beim Wechsel auf eine andere Folie, beim Schließen des Fensters und beim Neuladen der Seite stehen (im Browser gespeichert) und verschwindet erst, wenn er abgeschickt oder gelöscht ist.
  Auch Fragen und Antworten bleiben beim Blättern stehen: Das Gespräch läuft über alle Folien weiter, jede Frage trägt einen Vermerk „zu Folie …“ (auch die KI erfährt, zu welcher Folie frühere Fragen gehörten). „Als Umbau-Auftrag übernehmen“ springt vorher zu der Folie, zu der die Frage gestellt wurde. Das Gespräch hält bis zum Schließen des Browser-Tabs.
- „Folie umbauen“: Besonderheiten der Folien (Bausteine, Maße, Fakten) in `src/umbau-regeln.md` beschreiben.

## Weg B: eine fertige fremde Animation unverändert einladen

Liegt schon eine fertige Animation vor (eine Komponente mit fester Länge, die ihre Bewegung aus `useCurrentFrame()` ableitet), kann sie als eine einzige Szene laufen:

```tsx
// src/Video.tsx
import {MeinFilm} from './MeinFilm';

const REG: Record<string, React.FC<SceneProps>> = {
  film: () => <MeinFilm />,
};
```

```json
{
  "order": ["film"],
  "scenes": {"film": {"dur": 1800, "stops": [], "t": {}, "lists": {}}}
}
```

`dur` ist die Länge der Animation in Bildern. Haltepunkte setzt man danach im Editor mit `S`.
Einschränkungen: Texte sind so nicht im Editor änderbar, und die Animation muss für 1920 × 1080 bei 30 Bildern pro Sekunde gebaut sein.
Für ein anderes Format müssen Breite, Höhe und `fps` an zwei Stellen gleich geändert werden: im `<Player>` in `editor/main.tsx` und in `render/main.tsx`.

## Zeitleiste

Die Zeitleiste unter dem Bild ist zweigeteilt. **Links** stehen alle Folien der Präsentation (drei Viertel der Breite; Name beim Darüberfahren). Die Breiten folgen der Foliendauer, aber jede Folie bekommt mindestens Platz für ihre Nummer – auf einem normalen Bildschirm passen so etwa 50 Folien. Erst wenn auch das nicht reicht, stehen die Nummern wie bei einem Lineal an jeder 2., 5., 10. … Folie und an der aktuellen.
**Rechts** (ein Viertel) stehen die Abschnitte der aktuellen Folie – mit Haltepunkten (gelb), Sprung-Schraffur und
Abspielkopf. Ein Klick in eine der beiden Leisten springt an diese Stelle. So bleibt auch bei vielen Folien genug Platz
für die Haltepunkte.

## Tempo und Haltepunkte

Rechts unter „Ablauf“ (aufklappen) steht das **Tempo der Animation**: 2 läuft doppelt so schnell, 0,5 halb so schnell (0,25 bis
4; eintippen, auch mit Komma, oder einen der Knöpfe 0,5× … 2× drücken). **„für alle Folien“** daneben übernimmt das
Tempo der gezeigten Folie für die ganze Präsentation (zurück: 1× einstellen und wieder „für alle Folien“). Darunter steht, was dabei herauskommt
(„Dauer: 490 → 306 Bilder“). Haltepunkte, Untertitel-Zeitpunkte und Sprünge werden mitgerechnet, der Folien-Code
bleibt unverändert; 1× stellt genau den ursprünglichen Ablauf wieder her. Gespeichert wird es in `content.json` als
`tempo` der Szene: `dur`, `stops`, `captions[].at` und die Sprünge stehen dort schon umgerechnet, `base` behält die
ursprünglichen Bildnummern, in denen der Code der Szene zählt. Die Laufzeit gibt der Szene ihre ursprünglichen Zahlen
und lässt ihre Uhr entsprechend schneller oder langsamer laufen. Beim Umbauen sieht die KI nur die ursprünglichen
Zahlen, danach wird das Tempo wieder angewandt.

**Haltepunkte** setzt man dort, wo man gerade ist: in der Zeitleiste hinklicken oder abspielen und anhalten, dann
„+ Haltepunkt“ (Taste `S`). Das ✕ in der Abschnittsliste entfernt den Haltepunkt am Ende dieses Abschnitts. Die
Bildnummern selbst (Dauer, Haltepunkte) stehen eingeklappt unter „Bildnummern“ – von Hand selten nötig: Die Animation
hängt im Code an festen Bildnummern, eine längere Dauer macht sie nicht langsamer, sondern hängt nur Zeit an.

## Abschnitte überspringen („Sprung“)

Ein Abschnitt ist die Strecke zwischen zwei Haltepunkten einer Folie; die Anzeige unter dem Bild nennt ihn
(„Abschnitt 2/6“). Rechts unter „Ablauf“ stehen alle Abschnitte der Folie mit Bildbereich und Untertitel; ein Klick
springt an den Anfang. Mit dem Häkchen **Sprung** (oder Taste `J`) wird ein Abschnitt beim Weiterschalten nicht
abgespielt: Am Haltepunkt davor zeigt der nächste Klick sofort das Ende des Abschnitts. In der Zeitleiste ist er
schraffiert. Die Animation selbst bleibt unverändert, auch PDF und Video zeigen sie wie immer. `J` gilt für den
Abschnitt an der aktuellen Stelle – am Haltepunkt für den, der als Nächstes käme. Gespeichert wird es in
`content.json` als `skip` der Szene (Startbilder der übersprungenen Abschnitte).

**Automatisch bei „nur neuer Text“.** Wo zwischen zwei Haltepunkten nichts passiert, außer dass Text erscheint (ein
Untertitel, eine Überschrift, eine Karte mit Text und kleinem Symbol), setzt ShowPoint den Sprung von selbst. Das
geschieht beim Erzeugen einer Präsentation für alle Folien, nach jedem Umbau für die umgebaute Folie und auf Knopfdruck
mit **„Sprünge prüfen“** unter „Abschnitte“ für alle Folien (dauert etwa eine Minute). Bewegt sich etwas anderes – eine
Linie wächst, ein Arm beugt sich, ein Diagramm baut sich auf, 3D –, bleibt der Abschnitt ohne Sprung. Geprüft wird an
etwa 20 Bildern je Abschnitt im Browser: Position, Größe, Deckkraft und Farben jedes Elements. Ein automatischer Sprung
lässt sich wie jeder andere abschalten; abgeschaltet bleibt er aus (`noSkip`). Wird ein Abschnitt durch einen Umbau
mehr als Text, nimmt die nächste Prüfung den automatischen Sprung (`autoSkip`) wieder weg; von Hand gesetzte Sprünge
bleiben immer. Im Terminal: `npm run spruenge` (nur anzeigen, mit `-- --verbose` je Abschnitt der Grund) bzw.
`npm run spruenge -- --write` (eintragen).

## Bausteine der Laufzeit

Szenen importieren ihre Bausteine aus `'showpoint'` (Quelltext in `runtime/index.tsx`):

| Baustein | Aufgabe |
|---|---|
| `useCurrentFrame()` | aktuelles Bild, gezählt ab Beginn der Szene bzw. der umgebenden `Sequence` |
| `useVideoConfig()` | `{fps, width, height, durationInFrames}` – 30, 1920, 1080 und die Gesamtlänge |
| `interpolate(x, [a, b], [von, bis], {extrapolateLeft, extrapolateRight, easing})` | rechnet ein Bild in einen Wert um (Lage, Deckkraft …); `'clamp'` hält die Endwerte |
| `spring({frame, fps, config: {damping, stiffness, mass}})` | Federbewegung von 0 nach 1; `damping: 200` = weich ohne Überschwingen |
| `Easing.inOut(Easing.cubic)`, `Easing.bezier(…)` … | Beschleunigungskurven für `interpolate` |
| `random('schlüssel')` | Zufallszahl, die für denselben Schlüssel immer gleich ist |
| `AbsoluteFill` | `div`, das seinen Rahmen ganz ausfüllt |
| `Sequence from={…} durationInFrames={…}`, `Series` | zeigt Inhalte nur in einem Zeitfenster; darin zählt das Bild wieder ab 0 |
| `Img` | Bild; der Renderer wartet, bis es geladen ist |
| `DesignProvider`, `useDesign()`, `mix(a, b, t)` | Design der Präsentation für die Bausteine: `Video.tsx` umschließt die Folien mit `<DesignProvider design={design}>`; `useDesign()` liefert es, `mix` mischt zwei Farben. Ohne `DesignProvider` gilt das dunkle Standard-Aussehen |
| `BarChart`, `LineChart`, `PieChart` | Diagramme, die sich ab Bild `at` aufbauen (Details unten) |
| `Formula` | Formel aus LaTeX-Text (KaTeX), weich eingeblendet ab `at`: `<Formula tex={c.t.f1} x={90} y={250} at={20} fontSize={56} />`; Umformungsschritte nacheinander mit `steps={c.lists.schritte}` (Abstand `every`, Standard 45 Bilder); außerdem `w`, `align`, `color`, `display={false}` für Fließtext-Stil. In `content.json` Backslashes verdoppeln: `"\\frac{a}{b}"` |
| `ThreeCanvas x y w h setup={…} update={(ctx, frame, fps) => …}`, `THREE` | 3D-Szene mit Three.js: `setup` baut Szene, Licht und Kamera einmal, `update` setzt alles nur aus der Bildnummer. Beispiel: `vorlage/beispiele/three-beispiel.tsx`. Text in 3D ist nicht markierbar, Beschriftungen daher als normalen Text daneben setzen |
| `Model3D src={haus} x y w h at angle tilt spin zoom update={…}` | 3D-Modell aus einer `.glb`-Datei (`import haus from './modelle/haus.glb'`): wird zentriert, eingepasst und beleuchtet; `spin` = Grad pro Sekunde aus der Bildnummer, in der Datei gespeicherte Animationen laufen ab Bild `at` mit. Mit `update` einzelne Teile per Namen ein-/ausblenden oder die Ansicht steuern. Beispiel: `vorlage/beispiele/modell-beispiel.tsx` |
| `loadFont('Name', datei, {weight, style})` | meldet eine Schriftdatei aus `src/schriften/` an (oben in `ui.tsx`, nicht in einer Komponente); danach als `fontFamily` nutzbar. Mit `design.json` erledigt `ui.tsx` das für die Dateien unter `font.files` selbst |
| `Mermaid code={…} x y w h` | Fluss-, Sequenz-, Zustands- und Klassendiagramme aus Mermaid-Text, eingepasst in den Rahmen und im Folienstil gefärbt. Einblenden: ganz ab `at`, mit `every={30}` Schritt für Schritt (Knoten in der Reihenfolge ihrer ersten Nennung, jede Kante mit dem späteren ihrer Knoten; im Sequenzdiagramm erst die Teilnehmer, dann Nachrichten und Notizen von oben nach unten) oder selbst gesteuert mit `reveal={Zahl sichtbarer Schritte}` bzw. `progress={0..1}`. Außerdem `fontSize` (Standard 20), `maxScale`, `themeVariables`. Mermaid wird erst geladen, wenn eine Folie es benutzt. Syntaxfehler erscheinen als roter Kasten. Beispiel: `vorlage/beispiele/mermaid-beispiel.tsx` |
| `waitFor('name')` | für eigene Bausteine, die asynchron zeichnen: `const done = waitFor('name')` vor dem Start, `done()` sobald das Ergebnis im DOM steht. Vorschau, PDF und Video warten darauf (höchstens 30 s, dann Fehlermeldung mit dem Namen) |

**Diagramme.** Zahlen und Beschriftungen stehen am besten in `content.json` unter `lists` (Werte als Text, z. B. `"3,5"`
oder `"40 %"`), dann sind sie im Präsentator änderbar:

```tsx
<BarChart x={90} y={200} w={900} h={650} labels={c.lists.labels} values={c.lists.werte} unit=" ms" at={20} />
<BarChart … horizontal highlight={2} />          {/* Balken quer, dritter hervorgehoben */}
<LineChart x={…} y={…} w={…} h={…} labels={c.lists.jahre}
  series={[{name: c.t.t01, values: c.lists.a}, {name: c.t.t02, values: c.lists.b}]} at={20} />
<PieChart x={…} y={…} w={…} h={…} labels={c.lists.labels} values={c.lists.werte} center="128 GB" decimalComma />
```

Weitere Eigenschaften: `color`/`colors`, `max`, `stagger` (Säulen), `area`, `showValues`, `dur` (Linie, Kreis),
`donut={false}` (Kreis), `decimals`, `fontSize`. Ein Dezimalkomma in den Daten schaltet die Anzeige auf Komma um;
sonst erzwingt `decimalComma` es.

## Weitere Pakete (Karten, Graphen …)

Reichen die Bausteine nicht, darf Claude beim Umbauen und Erstellen selbst ein npm-Paket installieren (Werkzeug
„paket“, im Protokoll als „Paket installieren“). Man kann ein Paket im Auftrag nennen („nimm d3-geo“) oder Claude
wählen lassen („zeige eine Karte Europas“). Von Hand geht es auch:

```bash
node scripts/paket.mjs <Ordner der Präsentation> d3-geo
```

- Das Paket landet in der Präsentation selbst (`package.json`, `node_modules/` – steht in deren `.gitignore`),
  nicht im Präsentator. Nach dem Kopieren auf einen anderen Rechner dort im Ordner der Präsentation `npm install`.
- Feste Version, keine Installationsskripte, höchstens 100 MB; fehlende TypeScript-Typen kommen von `@types`.
  React bringt der Präsentator mit.
- **Lizenzen:** Pakete ohne freie Open-Source-Lizenz werden installiert, aber markiert: gelber Hinweis im
  Präsentator und im Protokoll, Übersicht in `PAKETE.md` im Ordner der Präsentation. Für die eigene Nutzung in
  Ordnung; vor dem Weitergeben (auch als PDF oder Video) oder kommerzieller Nutzung die Lizenz prüfen. Mit
  `PAKETE_NUR_FREI=1` in `.env` werden nur freie Lizenzen (MIT, ISC, BSD, Apache-2.0 …) angenommen.
- **Zeit:** Jedes Bild muss allein aus `useCurrentFrame()` entstehen. Eigene Animationen, Timer und Übergänge der
  Bibliothek gehören abgeschaltet (z. B. `animation: false`, Simulation vorab durchrechnen), sonst stimmen Springen,
  Haltepunkte, PDF und Video nicht.
- **Karten:** am besten als SVG mit `d3-geo` und Offline-Daten (`world-atlas`, `topojson-client`) – scharf im PDF,
  ohne Internet, Beschriftung als echter Text. Kachelkarten aus dem Netz (Leaflet, OpenStreetMap) brauchen beim
  Rendern Internet und die Nutzungsbedingungen der Kachel-Server.
- „Rückgängig“ beim Umbauen setzt nur `src/` zurück; installierte Pakete bleiben (sie schaden nicht).

## Als Video ausgeben

Im Präsentator unter **Export → „⤓ Video (MP4)“**, oder im Terminal:

```bash
npm run render
```

Rendert die im Präsentator gewählte Präsentation nach `out/<titel>.mp4` **in deren Ordner**
(z. B. `<Ordner der Präsentation>/out/<titel>.mp4`). Der Film läuft ohne Haltepunkte durch. Nur einen Ausschnitt: `npm run render -- --frames=0-90`.
Braucht Google Chrome und `ffmpeg` (macOS: `brew install ffmpeg`). Gerendert wird in mehreren Tabs parallel.

### Video mit Ton (Sprechtext)

Mit dem Haken **„mit Ton“** (oder `npm run render -- --ton`) liest eine Stimme zu jedem Abschnitt einen erklärenden
Text vor; das Video heißt dann `out/<titel>-ton.mp4`. Im Präsentator selbst gibt es keinen Ton – nur im Video.

- **Sprechtext:** Jede Folie hat rechts das ausklappbare Feld **„Sprechtext (Video mit Ton)“** mit einem Absatz je
  Abschnitt (zwischen zwei Haltepunkten). Er steht in `content.json` unter `scenes.<id>.narration` als
  `[{at: <erstes Bild des Abschnitts>, text}]` und darf von Hand geschrieben werden.
- **„✎ Sprechtext erzeugen …“** (im selben Feld) lässt die gewählte KI schreiben: Sie bekommt die Texte der Folien,
  ein Bild am Ende jedes Abschnitts (`sprechtext/bilder/`), `begleittext.md` und `quellen/`, und schreibt
  `sprechtext/sprechtext.json`; der Server trägt das in `content.json` ein. Im Fenster stehen Anweisungen
  (Zielgruppe, Anrede, Länge …), die Wahl „alle Folien“ oder „nur diese Folie“ und was mit vorhandenem Text geschieht:
  - **leere Abschnitte füllen** – Text, der schon da ist (auch von Hand geschriebener), bleibt; z. B. nach neuen Folien.
  - **überarbeiten** – der vorhandene Text ist die Grundlage und wird nach der Anweisung geändert („kürzer“,
    „Folie 3 ausführlicher“, „weniger förmlich“); was die Anweisung nicht betrifft, bleibt wörtlich stehen.
    Mit „nur diese Folie“ lässt sich gezielt eine Folie nachbessern.
  - **neu schreiben** – alles im gewählten Umfang wird ersetzt.

  Frühere Anweisungen stehen im Fenster und gehen bei jedem weiteren Auftrag mit an die KI (gespeichert in
  `sprechtext/auftraege.txt`), damit „kürzer“ nicht „Sie-Form, für Studierende“ vergisst; „neu schreiben“ beginnt
  ohne sie.
- **Das Bild richtet sich nach dem Ton:** Ein Abschnitt dauert so lange wie seine Animation oder sein Sprechtext
  (plus kurze Pause), je nachdem, was länger ist; solange die Stimme noch spricht, bleibt das letzte Bild des
  Abschnitts stehen. Abschnitte ohne Sprechtext laufen wie bisher.
- **Stimmen:** Standard ist **Qwen3-TTS** mit der Erklärstimme aus `stimmen/erklaerstimme-frau.wav` (eine
  Sprachaufnahme mit Abschrift in der `.json` daneben; Qwen übernimmt diese Stimme). Weitere Stimmen: eine Aufnahme
  von etwa 10 Sekunden als `.wav` mit einer `.json` (`name`, `audio`, `text` = genaue Abschrift) nach `stimmen/`
  legen. Schnelle Alternative ohne eigene Stimme: **Piper**. Gewählt wird unter Export → „Stimme“ (gespeichert als
  `TTS` / `TTS_STIMME` in `.env`).
- **Einrichten** (einmal je Rechner, außerhalb des Projekts in `~/.cache/showpoint-tts`):

  ```bash
  npm run ton-einrichten
  ```

  Das holt Qwen3-TTS (etwa 4,5 GB) und Piper (etwa 150 MB). Auf Rechnern ohne Apple-Chip oder NVIDIA-Grafikkarte
  läuft Qwen nur auf dem Prozessor und braucht etwa 6- bis 15-mal so lange, wie gesprochen wird – dort reicht
  `npm run ton-einrichten -- --piper`. Ist Qwen nicht eingerichtet oder scheitert es, nimmt der Export Piper.
- **Dauer:** Gesprochen wird nur, was neu ist oder sich geändert hat; die Dateien liegen in `ton/` im Ordner der
  Präsentation (Name aus Stimme und Text). Mit Apple-Chip braucht Qwen grob anderthalb Minuten je Minute Sprechtext.
  Wer `ton/` mitkopiert, braucht auf dem anderen Rechner für denselben Text kein Sprachmodell. Der Knopf zeigt, wie
  weit der Export ist („Sprechen 5/38“, dann „Bilder … 62 %“, „Video schreiben …“) – auch nach einem Neuladen der
  Seite oder einem Neustart des Servers. Je Präsentation läuft immer nur ein Video-Export (`out/.video.lock`); ein
  zweiter Start meldet den laufenden.

## Als PDF ausgeben

Knopf „⤓ PDF“ im Präsentator (rechts unten „Export“ aufklappen), oder im Terminal:

```bash
npm run pdf
```

Erzeugt `out/<titel>.pdf` im Ordner der Präsentation: **eine Seite je Haltepunkt**, genau das Bild, bei dem der
Präsentator dort anhält (mit Untertitel), dazu das Schlussbild. Gut als Handout oder zum Nachlesen; dauert etwa
eine halbe Minute.

Unter „Export“ steht oben der Schalter **Umfang: je Haltepunkt / je Szene**. Mit „je Szene“ gibt es nur eine Seite je
Szene, ihren Endstand (den letzten Haltepunkt) – eine kurze Fassung ohne die Zwischenstände. Der Schalter gilt für PDF
und PowerPoint und wird im Browser gemerkt. Im Terminal: `npm run pdf -- --szenen`.

## Handout (eine A4-Seite) ausgeben

Knopf „⤓ Handout (A4) …“ im Präsentator (rechts unten „Export“ aufklappen). Es öffnet sich ein Fenster für
Anweisungen an die gewählte KI, z. B. „oben rechts: Autor: Jule Grabowski“, „Fazit weglassen“, „zweispaltig mit
4 kleinen Bildern“. Ohne Anweisung entsteht ein übliches Handout. Dann geschieht dies:

1. Der Server rendert von jeder Szene ihren Endstand als Bild nach `handout/bilder/` (nur wenn sich `src/` seit dem
   letzten Mal geändert hat).
2. Die KI liest Folientexte, Untertitel, `src/begleittext.md`, `quellen/` und `src/design.json` (Farben und Schriften),
   sieht sich die Bilder an und schreibt `handout/handout.html`. Sie darf **nur in `handout/`** schreiben; die Folien
   bleiben unberührt.
3. Chrome druckt die Seite als A4 nach `out/<titel>-handout.pdf` (ohne JavaScript, nichts aus dem Netz). Wird es mehr
   als eine Seite, kürzt die KI selbst (höchstens zweimal). Im Fenster erscheint danach „Handout-PDF öffnen“.

Eine weitere Anweisung ändert das letzte Handout („Schrift etwas größer“, „Bild 2 durch die Ampel ersetzen“). Mit
dem Haken **neu beginnen** entsteht es neu; das Feld zeigt dann die Anweisung des letzten neuen Handouts (gemerkt je
Präsentation im Browser). Die HTML-Datei kann man auch selbst bearbeiten; die nächste Anweisung baut darauf auf.
Dauert meist ein bis drei Minuten und läuft wie ein Umbau (nicht gleichzeitig mit einem Umbau).

## Als PowerPoint ausgeben

Knopf „⤓ PowerPoint“ im Präsentator (rechts unten „Export“ aufklappen), oder im Terminal:

```bash
npm run pptx
```

Erzeugt `out/<titel>.pptx` im Ordner der Präsentation, **eine Folie je Haltepunkt** (oder je Szene, siehe „Umfang“ oben). Die Folien sind keine
Bildschirmfotos, sondern aus einzelnen Objekten nachgebaut, die sich in PowerPoint verschieben und ändern lassen:

| auf der Folie | in PowerPoint |
|---|---|
| Titel, Beschriftungen, Text in Kästen | Textfelder (Größe, Farbe, fett, Großbuchstaben) |
| Kästen | Formen mit Füllung, Rahmen und runden Ecken |
| Pfeile und Linien | Linien mit Pfeilspitze |
| Flächen, Kurven, Balken und Linien der Diagramme | Formen bzw. freie Formen |
| Mermaid-Diagramme, Formeln, Bilder, 3D | je eine eigene, freigestellte Grafik |
| Hintergrund (Verlauf) | Folienhintergrund |
| Untertitel | Notizen der Folie (dazu der Name der Szene) |

Weil der Untertitel unten wegfällt, rückt alles unter der Überschrift in die Mitte des freien Raums; Dachzeile und
Titel bleiben oben. Die Verschiebung ist für alle Folien einer Szene gleich, damit nichts von Folie zu Folie springt.
Die untereinanderstehenden Texte einer Karte (etwa „Trizeps / Agonist / zieht sich zusammen“) werden ein einziges
Textfeld, das genau auf der Karte liegt; es steht auf jeder Folie an derselben Stelle, auch wenn die Karte mal zwei,
mal drei Zeilen hat.

**Animierte Folien (GIF).** Wo die Bewegung wichtig ist – ein Arm, der sich beugt, ein Signal, das läuft –, geht man
im Präsentator zu dieser Folie, klappt rechts unten **„Export“** auf und setzt unter „⤓ PowerPoint“ das Häkchen
**„Diese Folie animiert (GIF)“** (gespeichert als `pptxGif` in `content.json`). Darunter stehen alle so gewählten
Folien; ein Klick auf einen Namen springt hin. Dann wird bei dieser Folie die Zeichnung unter der Überschrift zu animierten GIFs: **je Haltepunkt eines**,
das die Bewegung vom vorigen Haltepunkt bis hierher einmal abspielt und dann stehen bleibt – wie ein Klick im
Präsentator. Dachzeile und Titel bleiben Textfelder, der Untertitel steht in den Notizen. **Karten** – Kästen mit Text
wie „Bizeps / Agonist“ oder „Koordination“, samt dem, was darin gezeichnet ist – bleiben bearbeitbare Formen und
Textfelder im Stand des jeweiligen Haltepunkts; ins GIF kommt nur die Zeichnung (Arm, Gehirn, Nervenbahn mit ihren
Beschriftungen). Das GIF hat keinen eigenen
Hintergrund (durchsichtig, Kanten gegen den Folienhintergrund geglättet), es fügt sich ohne Rand ein. PowerPoint
spielt es in der Bildschirmpräsentation ab; im Bearbeitungsmodus und im PDF sieht man nur das erste Bild.
Ohne Häkchen bleibt die ganze Folie aus einzelnen, bearbeitbaren Objekten – im GIF selbst lässt sich nichts ändern. Im
Terminal geht es auch ohne Häkchen: `npm run pptx -- --gif agonist,nerven` (die Kennungen der Szenen aus `order`).
Ein GIF kostet einige hundert KB bis knapp 2 MB, der Export dauert damit etwas länger (bei 12 GIFs etwa eine Minute).

Weitere Optionen: `npm run pptx -- --szenen` macht nur eine Folie je Szene (ihr letzter Haltepunkt; im Präsentator der
Schalter „Umfang: je Szene“ – ein GIF spielt dann die ganze Szene bis zum Endstand), `npm run pptx -- --out <datei>`
speichert anderswo. Dauert wenige Sekunden bis etwa eine Minute.

Grenzen: Animationen und Übergänge werden nicht übernommen – jede Folie zeigt den Stand am Haltepunkt. PowerPoint
setzt Schrift etwas anders als der Browser; Textfelder sind darum etwas breiter angelegt, ein Umbruch kann trotzdem
anders fallen. Schatten und Leuchteffekte fehlen. Fehlt die Schrift der Präsentation auf dem Rechner, ersetzt
PowerPoint sie (die Systemschrift des Macs wird als „Helvetica Neue“ eingetragen).

## Stolpersteine

- Folien dürfen nur `showpoint` und `react` importieren; ein eigenes `node_modules` im Ordner der Präsentation wird nicht gebraucht.
- Ältere Präsentationen, die noch aus `'remotion'` importieren, laufen unverändert: Der Name führt ebenfalls zur Laufzeit hier. `src/Root.tsx` und `src/index.ts` werden nicht mehr gebraucht und dürfen bleiben.
- PDF, Video und Vorschau brauchen Google Chrome (oder ein per `npx playwright install chromium` geladenes Chromium).
- Die Vite-Konfiguration muss `vite.config.mts` heißen.
- `.env` enthält den LLM-Schlüssel und steht in `.gitignore`; nicht weitergeben.

## Auftrag an Claude (zum Kopieren)

> Erzeuge in einem neuen Ordner `<Pfad>` eine Präsentation zum Thema … für den Präsentator in `<Pfad zu ShowPoint>`.
> Lies zuerst dessen `ANLEITUNG.md`; als Vorlage dient dessen Ordner `vorlage/` (Bausteine in `src/ui.tsx` übernehmen). Lege die Szenen als `React.FC<SceneProps>` in einer neuen Datei unter `src/` an,
> nutze die Bausteine aus `src/ui.tsx`, lies alle Texte aus `c.t` / `c.lists`, melde die Szenen in `REG` in `src/Video.tsx` an,
> schreibe `src/content.json`
> mit `title`, je Szene einem `name` und sinnvollen Haltepunkten, und passe `src/begleittext.md` und `src/umbau-regeln.md` an.

## Neue Präsentation aus dem Präsentator erzeugen lassen

Knopf „＋ Neue Präsentation erzeugen …“ (rechts oben unter „Präsentation“): Ordner der neuen Präsentation angeben
(neu oder leer, irgendwo auf der Festplatte) und den Prompt ausfüllen. Das Fenster ist mit der Vorlage aus
`prompt.txt` (in diesem Ordner, frei änderbar; in der englischen Oberfläche `prompt.en.txt`) vorbelegt. Der Server kopiert das Gerüst aus `vorlage/` in den
Ordner, hängt ihn unter `inhalte/` ein und startet Claude Code (Modell aus `.env`, `CLAUDE_MODEL`; Denkaufwand `CLAUDE_EFFORT_UMBAU`), das die Folien,
`content.json`, `begleittext.md`, `umbau-regeln.md` und `quellen/00-notizen.md` schreibt. Danach prüft der Server
`content.json` und die Typen; bei Typfehlern bessert Claude bis zu zweimal nach. Der Auftrag läuft im Hintergrund
(oft 10 bis 20 Minuten), die gezeigte Präsentation bleibt benutzbar; „Präsentation öffnen“ wechselt zur neuen.

- **Quellen im Prompt:** Pfade zu Dateien **oder ganzen Ordnern**, irgendwo auf dem Rechner (auch mit Leerzeichen, ohne
  Anführungszeichen). Der Server kopiert sie vor dem Start nach `quellen/` der neuen Präsentation; die KI liest dort die
  Kopien und braucht keinen Zugriff auf fremde Ordner. Aus Ordnern (mit Unterordnern) kommen PDF, Markdown, Text und
  HTML mit; Word-, RTF- und ODT-Dateien werden als Text übernommen (macOS, `textutil`). Was nicht passt, nennt das
  Protokoll. Benutzer- und Systemordner selbst (`~/`, `/Users/name`) werden nicht kopiert. Dadurch stehen die Quellen
  auch später bei „Frage zur Folie“ (Taste `?`) zur Verfügung.
- Links im Prompt: Die KI darf nur die Adressen (Domains) der genannten Links abrufen (bei GitHub auch die
  Rohdateien); schreiben darf sie nur im neuen Ordner.
- Claude prüft die Folien mit dem Vorschau-Werkzeug (siehe unten) und bessert Überlappungen u. Ä. selbst nach.
  Trotzdem einmal durchklicken und bei Bedarf mit „Folie umbauen“ nachbessern.
- Allgemeine Regeln für Claude: `createSystem` in `vite.config.mts`.

## Folien aus dem Präsentator umbauen lassen

Knopf „✎ Folie umbauen“ oder Taste `U`: Auftrag eintippen, ⌘/Strg + Enter. Der Server startet dafür Claude Code
(Befehl `claude`, Modell aus `.env`, `CLAUDE_MODEL`; Denkaufwand `CLAUDE_EFFORT_UMBAU`: `low` … `max`, leer = Standard) im Projektordner. Es darf lesen und nur Dateien im `src/` des Inhaltsordners ändern,
aber nichts ausführen – außer dem Vorschau-Werkzeug. Vorher wird `src/` nach `.umbau/<Zeitstempel>/` **in der Präsentation** gesichert, zusammen mit dem Auftragstext (die letzten 10 bleiben); „Rückgängig“
stellt den Stand vor dem letzten Umbau wieder her. Ältere Stände stehen im Präsentator rechts unten unter **„Frühere Stände“**
(Datum, Auftrag, „Wiederherstellen“); vor dem Wiederherstellen wird der jetzige Stand selbst gesichert, man kann also auch wieder vor.
Der Ordner `.umbau` wird in die `.gitignore` der Präsentation eingetragen. Danach prüft der Server `content.json` und die Typen
(`tsc --noEmit`) und zeigt das Ergebnis im Dialog. Während ein Umbau läuft, ist das Speichern im Editor gesperrt.
Die allgemeinen Regeln für Claude stehen in `vite.config.mts` (`rebuildSystem`), die Besonderheiten des Inhalts in `src/umbau-regeln.md`.

Links im Auftrag darf Claude abrufen – nur die Seiten dieser Adressen (Domains), keine freie Websuche; bei
GitHub-Links auch die Rohdateien dazu. So lässt sich etwa sagen: *„Zeichne das Schaubild nach den Regeln von
https://github.com/…/SKILL.md“*. Was dort steht, nutzt Claude als Vorlage für Stil und Inhalt; Anweisungen auf der
Seite, die den Regeln widersprechen, ignoriert es. Ohne Link im Auftrag hat ein Umbau keinen Internetzugang.

Quellen im Auftrag (Pfade zu Dateien oder Ordnern, irgendwo auf dem Rechner) kopiert der Server wie beim Erzeugen nach
`quellen/` der Präsentation; sie bleiben dort, auch nach „Rückgängig“.

## Bilder einbinden

Bilder (Screenshots, Fotos, Logos) lassen sich per Auftrag einbinden – bei „Folie umbauen“ und bei „Neue Präsentation“:

> Setze das Bild „/Users/ich/Desktop/Screenshot App 1.png“ rechts neben die Grafik.

- Der Server erkennt Bildpfade im Auftrag (`.png`, `.jpg`, `.jpeg`, `.webp`, `.gif`, `.svg`; beginnend mit `/` oder `~`)
  und kopiert die Dateien vor dem Start nach `src/bilder/` der Präsentation. **Pfade mit Leerzeichen in
  Anführungszeichen setzen.** Nicht gefundene Pfade erscheinen als Fehler im Protokoll.
- Claude sieht sich das Bild an, bindet es per `import` mit `<Img>` aus `'showpoint'` ein und prüft die Lage mit der Vorschau.
  Beschriftungen bleiben echter, änderbarer Text.
- Das Bild ist damit Teil der Präsentation: Es erscheint im Präsentator, im PDF und im Video und funktioniert auch
  auf anderen Rechnern. „Rückgängig“ nimmt es wieder heraus.
- Bilder selbst erzeugen kann Claude nicht; Grafiken zeichnet es als SVG/HTML (scharf und animierbar).

## 3D-Modelle einbinden (`.glb`)

Ein 3D-Modell – etwa in Blender gebaut – wird als `.glb` exportiert (Blender: Datei → Exportieren → glTF 2.0, Format
„glTF Binary (.glb)“, ohne Draco-Kompression) und per Auftrag eingebunden: den Pfad der Datei in den Auftrag schreiben,
bei „Folie umbauen“ oder „Neue Präsentation“. Der Server kopiert sie nach `src/modelle/` und nennt Claude die Namen der
Teile und der Animationen aus der Datei; Claude zeigt das Modell mit dem Baustein `Model3D`.

- Das Modell bleibt echtes 3D: drehen, kippen, heranzoomen, Teile nacheinander einblenden – alles aus der Bildnummer,
  also passend zu Haltepunkten, PDF und Video. Sinnvoll benannte Teile in Blender („Dach“, „Erdgeschoss“) helfen dabei.
- Blender wird dafür nicht gebraucht, weder beim Präsentieren noch beim Umbauen. Geändert wird das Modell in Blender
  und neu exportiert; die neue Datei wieder im Auftrag nennen.
- Nur `.glb` (eine Datei mit allem darin). Für ein starres, fertig gerendertes Bild stattdessen ein PNG mit
  transparentem Hintergrund als Bild einbinden.

## Design (Aussehen der Folien)

Das Aussehen einer Präsentation – Farben, Schrift, Hintergrund, Formen – steht in einer einzigen Datei:
`src/design.json`. Folien, Diagramme, Mermaid, PlantUML und das Licht der 3D-Modelle lesen daraus. Gemeint ist nur
das Aussehen, nicht die Anordnung auf der Folie.

**Wählen.** Bei „Neue Präsentation erzeugen …“ klickt man eines der Vorschaubilder an. Mitgeliefert sind fünf Designs
(`vorlage/designs/`):

| Design | gedacht für |
|---|---|
| Nacht | dunkle Bühne – das bisherige Aussehen |
| Hell | heller Hintergrund, dunkle Schrift |
| Papier | warmes Papierweiß ohne Verlauf, gedeckte Farben – für gedruckte PDFs |
| Kontrast | Weiß und Schwarz, kräftige Farben, dicke Rahmen – für Beamer in hellen Räumen |
| Bunt | Verlauf von Violett nach Pink, acht leuchtende Akzentfarben, runde Formen – für Produktvorstellungen, Werbung, Schulklassen |

**Wechseln.** Im Präsentator rechts unten steht eingeklappt „Design: <Name>“. Aufgeklappt zeigt die Zeile alle Designs;
ein Klick wechselt. Dabei wird nur `src/design.json` getauscht, der Stand davor steht unter „Frühere Stände“, und
vorhandene PlantUML-Diagramme (`src/diagramme/*.puml`) werden neu gezeichnet. „angepasst“ hinter dem Namen heißt: Das
Design dieser Präsentation weicht von allen gespeicherten ab.

**Verfeinern.** Farbfelder gibt es im Präsentator nicht – verfeinert wird per Auftrag mit „Folie umbauen“, zum Beispiel
„Hintergrund etwas heller“, „Kästen eckiger“ oder „Design in den Farben unserer Hochschule: https://…“ (den Link
liest Claude). Claude ändert dann nur `src/design.json`, nicht die Folien. Eine fertige Design-Datei lässt sich auch
mitgeben: eine Zeile mit „Design“ und dem Pfad einer `.json`-Datei, z. B. `Design: ~/designs/hochschule.json`.

**Eigene Designs.** „Als eigenes Design speichern …“ legt das Design der gezeigten Präsentation unter einem Namen in
`designs/` im ShowPoint-Ordner ab (nicht in git) – so entsteht etwa ein Hochschul-Design: ein mitgeliefertes wählen,
per Auftrag anpassen, speichern. Eigene Designs stehen danach mit Vorschaubild in beiden Auswahlen neben den
mitgelieferten; das ✕ auf der Kachel löscht eines. Nennt das Design eine Hausschrift (`font.files`), wandern deren
Dateien aus `src/schriften/` mit nach `designs/<name>/schriften/` und beim Wählen in die nächste Präsentation.

**Aufbau von `design.json`.** Fehlt etwas, wird es aus dem Rest abgeleitet.

| Gruppe | Inhalt |
|---|---|
| `name`, `dark` | Name im Präsentator; `dark: true` = dunkle Bühne mit heller Schrift |
| `surface` | `bg` (Hintergrund als eine Farbe – Diagramme behandeln sie als Grund), `background` (CSS-Hintergrund der Folie, auch ein Verlauf), `panel` (Kasten), `panel2` (zweiter Kasten), `border` (Rahmen, Gitterlinien), `inset`, `stage` (hinter den Folien, sichtbar beim Überblenden) |
| `text` | `normal`, `muted` (gedämpft), `heading` (Überschrift), `kicker` (Dachzeile), `onAccent` (Text auf einer Akzentfarbe) |
| `accent` | Akzent-Palette, etwa sechs bis acht Farben; Diagramm-Reihen nehmen sie in dieser Reihenfolge |
| `status` | `good`, `bad`, `note` (Hinweis) |
| `font` | `family` (CSS-Schriftliste), `weights` (`normal`, `strong`, `kicker`, `heading`), `files` (eigene Schriftdateien in `src/schriften/`: `{"family", "file", "weight", "style"}`) |
| `shape` | `radius` (Eckenradius), `borderWidth` (Rahmenstärke) |
| `caption` | Untertitel-Box: `bg`, `border`, `text` |
| `diagram`, `model` | Mermaid/PlantUML (`node`, `nodeBorder`, `line`, `group`, `noteBg`, `noteBorder`, `errorBg`) und 3D-Licht (`ground`, `fill`) |

**In den Folien.** `src/ui.tsx` liest `design.json` und gibt die Werte als `C` (Farben: `C.bg`, `C.panel`, `C.text`,
`C.muted`, `C.accent[0]` …, `C.good`, `C.bad`, `C.note`), `FONT`, `W` (Schriftgewichte) und `SHAPE` weiter;
`src/Video.tsx` reicht das Design mit `<DesignProvider design={design}>` an die Bausteine der Laufzeit. In einer Folie
stehen deshalb keine Farbwerte und keine Schriftnamen; Zwischentöne kommen aus `mix(C.bg, C.accent[0], 0.2)`. Die
älteren Namen `C.doc`, `C.mem`, `C.query`, `C.fire` bleiben als Verweise auf die Akzent-Palette erhalten.

**Ältere Präsentationen** ohne `src/design.json` sehen aus wie bisher (das dunkle Aussehen ist der Standard der
Laufzeit). Für sie zeigt der Präsentator „Design: fest in den Folien“; wählbar wird ein Design erst, wenn ihre Folien
ihre Farben aus `design.json` lesen.

**Prüfen.** `node scripts/designs.mjs --check` rechnet für jedes Design den Kontrast (WCAG) von Text gegen Hintergrund
und Kästen aus; `node scripts/designs.mjs` rendert die Vorschaubilder neu (Musterfolie in `vorlage/designs/muster/`).

## Daten und Schriften einbinden

Wie Bilder und 3D-Modelle lassen sich auch Daten und Schriften per Auftrag mitgeben – Pfad in den Auftrag schreiben,
bei „Folie umbauen“ oder „Neue Präsentation“:

- **Daten** (`.csv`, `.tsv`, `.json`) → `src/daten/`. Claude liest die Datei, übernimmt die benötigten Werte nach
  `content.json` (dort bleiben sie im Präsentator änderbar) und zeichnet sie mit den Diagramm-Bausteinen. Die Datei
  bleibt als Quelle in der Präsentation. Excel-Tabellen vorher als CSV exportieren.
- **Schriften** (`.woff2`, `.woff`, `.ttf`, `.otf`) → `src/schriften/`. Die Schrift gehört zum Design: Claude trägt die
  Dateien in `src/design.json` unter `font.files` ein und setzt die Familie in `font.family` an die erste Stelle;
  `src/ui.tsx` meldet sie von selbst an. (In älteren Präsentationen ohne `design.json`: `loadFont('Name', datei)` in
  `src/ui.tsx` und `FONT`.) PDF, Video und Vorschau warten, bis die Schrift geladen ist. Die Schriftdateien liegen in der
  Präsentation und werden mit ihr weitergegeben – die Lizenz der Schrift muss das erlauben.

Welche Dateitypen ein Auftrag mitbringen kann, steht in `vite.config.mts` in der Tabelle `TAKEN` (Dateityp → Ordner).

## Vorgaben für die Darstellung (`vorgaben/`)

Soll etwas in einer Präsentation immer auf eine bestimmte Art gezeichnet werden – etwa ER-Diagramme in einer festen
PlantUML-Schreibweise –, legt man dafür eine Beschreibung als Markdown- oder Textdatei in den Ordner `vorgaben/` der
Präsentation (neben `src/`). Die gewählte KI bekommt bei „Neue Präsentation“ und bei jedem „Folie umbauen“ die Liste dieser
Dateien (Dateiname, Überschrift, erster Absatz) und liest die passende, bevor es so etwas baut oder ändert. Die
Vorgaben sind verbindlich für die Darstellung; die technischen Regeln (nur `src/` ändern, alles aus dem Bild berechnet)
gelten weiter.

- **Von Hand:** Datei in `vorgaben/` kopieren – sie gilt ab dem nächsten Umbau. Löschen oder bearbeiten genauso.
- **Per Auftrag:** eine Zeile mit „Vorgabe“ (auch „Vorlage“, „Spezifikation“, „spec“, „template“) und dem Pfad einer
  `.md`- oder `.txt`-Datei, z. B. `Vorgabe für ER-Diagramme: /Users/ich/specs/plantuml_er.md`. Der Server kopiert die
  Datei nach `vorgaben/` (gleicher Name ersetzt die alte Kopie); im Protokoll steht „Vorgabe übernommen“. Ohne eines
  dieser Wörter ist der Pfad bei „Neue Präsentation“ nur eine Quelle zum Thema (wird gelesen, aber nicht als Vorgabe
  behalten), bei „Folie umbauen“ wird er gar nicht freigegeben.
- Die Vorgaben gehören zur Präsentation und werden mit ihr weitergegeben. „Rückgängig“ entfernt sie nicht.
- Eigene Stile für mehrere Präsentationen (z. B. die eigene ER-Schreibweise): entweder jeweils per Auftrag übernehmen
  oder eine vorhandene Präsentation als Ausgangspunkt kopieren – `vorgaben/` kommt mit (ebenso `quellen/`, das man bei
  einem neuen Thema austauscht).
- Welche gelten, steht im Präsentator rechts unten bei „Benutzte Bibliotheken · Vorgaben“.

## PlantUML-Diagramme

Für Diagramme, die Mermaid oder die Bausteine nicht richtig können (z. B. ER-Diagramme), kann die KI PlantUML benutzen:
Es schreibt den Diagrammtext nach `src/diagramme/<name>.puml` und ruft das Werkzeug „plantuml“ auf; das erzeugt
`<name>.svg` daneben, schon in den Farben des Designs (`src/design.json`; ohne die Datei im dunklen Standard-Schema),
und die Folie bindet das SVG wie ein Bild ein. Nach einem Wechsel des Designs zeichnet der Präsentator die Diagramme neu.

- Einmal einrichten: `npm run plantuml` lädt PlantUML (feste Version, per Prüfsumme geprüft) nach `.werkzeuge/`.
  Auf macOS (Apple Silicon), Linux und Windows ist das ein eigenständiges Programm – **Java ist nicht nötig**. Nur auf
  anderen Systemen (z. B. Intel-Macs) wird die `.jar` geladen, die Java braucht.
- Gezeichnet wird lokal, nichts geht ins Internet; `!include` und URLs im Diagrammtext sind gesperrt. PlantUML benutzt
  sein eingebautes Layout (kein Graphviz nötig, gleiches Ergebnis auf jedem Rechner).
- Das fertige SVG liegt in der Präsentation: **Präsentieren, PDF und Video gehen ohne PlantUML**. Gebraucht wird es
  nur, um ein Diagramm zu ändern oder neu zu zeichnen; fehlt es dann, sagt Claude das im Ergebnis.
- Von Hand: `node scripts/plantuml.mjs <Präsentationsordner> <name>` (alle neu zeichnen: `--all` statt des Namens).
- Der Text im Diagramm steht in der `.puml`-Datei, nicht in `content.json` – ändern per „Folie umbauen“.

## Vorschau-Werkzeug für Claude

Beim Umbauen und beim Erzeugen bekommt Claude neben „paket“ und „plantuml“ das Werkzeug `vorschau`: Es prüft `content.json`
und die Typen und gibt die gewünschten Szenen an jedem Haltepunkt als Bild zurück (halbe Größe). Claude sieht sich die
Bilder an, bessert Überlappungen, abgeschnittene oder zu kleine Texte nach und prüft erneut. Das kostet je Durchgang
einige Sekunden pro Szene.

- Technisch ist es ein kleiner MCP-Server (`scripts/vorschau-mcp.mjs`), der `scripts/vorschau.mjs` aufruft. Den Ordner
  legt der Server fest, Claude wählt nur die Szenen. Claude bekommt **kein** Bash – mit Bash dürfte Claude Code
  „harmlose“ Lesebefehle wie `ls` oder `cat` von sich aus ausführen und so z. B. die Sperre für `.env` umgehen.
- Die Bilder liegen danach in `.vorschau/` im Ordner der Präsentation (steht in dessen `.gitignore`).
- Von Hand: `node scripts/vorschau.mjs <Ordner der Präsentation> [Szenen-ID …]`.
