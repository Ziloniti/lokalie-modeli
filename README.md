# Lokālie mākslīgā intelekta (MI) modeļi — mācību vietne

Statiska vienas lapas mācību vietne RTU kursam „Mākslīgā intelekta pamati“. Tīrs HTML, CSS un JavaScript: bez ietvariem, bez būvēšanas soļa, bez ārējām bibliotēkām, sīkdatnēm un izsekošanas.

Adrese: https://blackprint.uk/lokalie-modeli/

```
README.md
wrangler.jsonc        Cloudflare Workers konfigurācija
public/
  lokalie-modeli/       mapes nosaukums = adreses ceļš (/lokalie-modeli/)
    index.html          lapas struktūra
    style.css           izskats (gaišais un tumšais režīms pēc sistēmas iestatījuma)
    app.js              loģika: līmeņi, ierīču filtrs, kalkulators, viktorīna, kopēšana
    saturs.json         VISS lapas teksts
```

## Satura labošana

Viss teksts ir failā `public/lokalie-modeli/saturs.json`. Kodu mainīt nevajag.

JSON noteikumi: teksts pēdiņās `"..."`; elementus atdala ar komatu; aiz pēdējā elementa komatu neliek; komentāri nav atļauti. Teksta iekšienē parastās pēdiņas raksti kā `\"` vai izmanto latviešu pēdiņas „…“.

Pirms publicēšanas pārbaudi, vai fails ir derīgs:

```
python3 -m json.tool public/lokalie-modeli/saturs.json > /dev/null && echo "JSON ir derīgs"
```

Atzīmes `[JĀPAPILDINA]` un `[pārbaudīt]` lapā tiek izceltas dzeltenā krāsā. Meklē tās failā ar Ctrl+F (Mac: Cmd+F) un aizstāj ar pārbaudītiem faktiem.

Galvenās daļas failā:

- `meta`, `ui`, `navigacija` — lapas nosaukums, pogu teksti, izvēlne;
- `ievads`, `plusi_minusi` — 1. un 2. sadaļa;
- `limeni_sadala` — līmeņu sadaļas virsraksti, filtru nosaukumi, etiķetes;
- `limeni` — atmiņas līmeņi ar modeļu piemēriem (`modeli`);
- `kalkulators` — kalkulatora teksti un līmeņu robežas (`robezas`);
- `ierices` — ražotāju apraksti (`razotaji`), visas ierīces (`saraksts`) un piezīmes;
- `ekosistemas`, `riki`, `sakums`, `viktorina`, `avoti`, `kajene`.

Pamatjēdzieniem (`ievads.jedzieni`) saturs ir blokos (`bloki`): `{ "p": "rindkopa" }`, `{ "tabula": { "galvene": [...], "rindas": [[...]] } }`, `{ "formula": {...} }` un `{ "piemers": "teksts" }` (piemērā var būt arī bloku saraksts).

### Kā pievienot jaunu ierīci

Ierīces ir vienā sarakstā — `ierices.saraksts`. Atmiņas līmeņa cilnē, nospiežot ražotāja pogu (NVIDIA, AMD, Intel, Apple), redzamas šī ražotāja ierīces, kuru atmiņa atbilst līmenim, kā arī ražotāja apraksts, ekosistēma un avoti (`ierices.razotaji`).

Sarakstam `ierices.saraksts` pievieno jaunu objektu (neaizmirsti komatu aiz iepriekšējā):

```json
{
  "nosaukums": "RTX 9999",
  "razotajs": "NVIDIA",
  "atmina": "24 GB",
  "atmina_gb": [24, 24],
  "joslas_platums": "500 GB/s",
  "raksturojums": "Viena teikuma apraksts."
}
```

- `atmina` — teksts, ko rāda lapā (piem., `"16–32 GB*"`);
- `atmina_gb` — mazākā un lielākā atmiņas konfigurācija skaitļos. Ierīce parādās katrā līmenī, kura diapazonu tā aptver (piem., `[16, 32]` → 16 GB un 32 GB līmenī);
- `razotajs` — tieši viens no `NVIDIA`, `AMD`, `Intel`, `Apple`; pēc tā darbojas ražotāju pogas;
- neobligāti: `ekosistema_isi` (citādi ņem ražotāja), `piezime` (papildu teksts kartītē).

Kartītes līmenī sakārtotas pēc mazākās atmiņas konfigurācijas. Cenas nepievieno.

### Citas biežākās izmaiņas

- **Modeļa piemērs:** pievieno līmeņa sarakstam `modeli` objektu ar `nosaukums`, `prieksrocibas`, `trukumi` un, ja vēlies, `izmers`.
- **Viktorīnas jautājums:** katram jautājumam ir `jautajums`, četri `varianti`, `pareizais` (pareizā varianta numurs, skaitot no 0) un `skaidrojums`.
- **Kalkulatora līmeņi:** `kalkulators.robezas` nosaka, kuram līmenim atbilst rezultāts (salīdzina ar vērtību, kurā iekļauta ~20 % rezerve). `lidz_gb: null` nozīmē „visas lielākās vērtības“.

Vienīgais teksts ārpus `saturs.json` ir lapas sākotnējais `<title>` un kļūdas ziņojums failā `index.html`, kas redzams, ja `saturs.json` neizdodas ielādēt.

## Lokāla priekšskatīšana

Lapa ielādē `saturs.json` ar `fetch`, kas nestrādā, ja `index.html` atver tieši no diska (`file://`). Tāpēc palaid lokālu serveri:

```
cd public
python3 -m http.server 8000
```

Windows vidē var būt jāraksta `py -m http.server 8000`. Pēc tam pārlūkā atver http://localhost:8000/lokalie-modeli/ (ar slīpsvītru beigās). Pēc izmaiņām `saturs.json` pietiek pārlādēt lapu.

## Publicēšana (GitHub + Cloudflare Workers)

1. Izveido GitHub repozitoriju un augšupielādē visus failus, saglabājot struktūru: `wrangler.jsonc` un `README.md` saknē, pārējais mapē `public/`.
2. Cloudflare panelī atver **Workers & Pages → Create → Import a repository**, savieno GitHub kontu un izvēlies repozitoriju.
3. Būvēšanas komandu atstāj tukšu; izvietošanas komanda: `npx wrangler deploy`. Saglabā un izvieto.
   `wrangler.jsonc` maršruts (`routes`) piesaista Worker adresei `blackprint.uk/lokalie-modeli*`. Domēnam jābūt tajā pašā Cloudflare kontā. Pārējās blackprint.uk lapas tas neietekmē.
4. Turpmāk katra izmaiņa (commit) galvenajā zarā automātiski atjaunina vietni.

Alternatīva no sava datora (vajag Node.js):

```
npx wrangler login
npx wrangler deploy
```

Cloudflare saskarnes izvēlņu nosaukumi laika gaitā var mainīties.

## Pieejamība

Lapā ir saite „Pāriet uz saturu“, redzams fokusa ietvars, atmiņas līmeņu cilnes var pārslēgt ar bultiņām ←/→, Home un End, filtra pogām ir `aria-pressed`, bet kalkulatora rezultāti un viktorīnas skaidrojumi tiek nolasīti ekrāna lasītājiem. Krāsas atbilst labam kontrastam abos režīmos.
