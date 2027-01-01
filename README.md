# VAKIO Generaattori

Hajarivigeneraattorin ja VAKIO-todennäköisyysmallin lähdekoodi. Tämä kokonaisuus on koottu 1.1.2027: mukana on verkkogeneraattorin uusin tallennettu lähdeversio 8 sekä Lauantaivakion 1 (2.1.2027) malliajo ja vertailutyökirja.

## Käynnistä generaattori

Avaa **[dist/VAKIO_13_Hajarivit.html](dist/VAKIO_13_Hajarivit.html)** selaimessa. Tiedosto toimii paikallisesti ilman asennuksia. Nimestään huolimatta generaattori tukee 12, 13 ja 14 kohdetta.

Vaihtoehtoisesti käynnistä projektikansiossa:

```bash
python3 -m http.server 8000 --directory dist
```

Avaa sitten `http://localhost:8000`.

Generaattorissa on rivimäärän tai budjetin valinta, säädettävä vähimmäisvoitto, merkkien lukitus, bookkerikertoimet, todennäköisyys- ja value-järjestykset sekä JSON-, TXT- ja CSV-tallennus. Valitsemattomat merkit ovat valkoisia ja manuaalisesti valitut vihreitä. Oletusarvoinen vähimmäisvoitto on 5 000 €; raja on arvioon perustuva suodatin, ei lupaus maksettavasta voitosta.

Selaimen valmiit esimerkit ovat historiallisia. Uusimmat 2.1.2027 ottelutiedot voi tuoda **Liitä**-toiminnolla tiedostosta [data/vakio-1-2027-01-02.csv](data/vakio-1-2027-01-02.csv), muodossa peliprosentit ja omat arviot. CSV sisältää myös Veikkauksen kertoimet, lähteen ja havaintoajan. Kertoimen muuttaminen käyttöliittymässä ei itsestään laske omaa arviota uudelleen. Voittoarvot ja 0–1 kertaa pelattujen rivien haku ovat erillisessä toistettavassa malliajossa.

## Hakemistot

| Sijainti | Sisältö |
| --- | --- |
| `engine.js` | Uusin selaimessa toimiva rivihakumoottori |
| `pricing.js`, `bookmaker.js`, `ui.js`, `shell.html` | Hinnoittelu, kertoimien tuonti ja käyttöliittymä |
| `dist/` | Valmis selainversio |
| `examples.json` | Verkkogeneraattorin alkuperäiset historialliset esimerkit |
| `extension/`, `transfer.js` | Verkkoversion mukana tallennettu siirtotoiminnon lähde; ei tarvita paikalliseen laskentaan |
| `verify*.cjs` | Alkuperäiset automaattiset tarkistukset |
| `reproduce/` | 2.1.2027 analyysin malli, lähtötiedot, laskenta ja tulokset |
| `data/` | Uusin ottelukohtainen tuontitaulukko |
| `reports/` | Peliprosenttien, bookkereiden ja oman mallin Excel-vertailu |
| `docs/` | Mallin kuvaus, lähteet ja tuontiversion alkuperä |

## Kokoa ja testaa

Käytetyt työkalut: Node.js 24 ja Python 3.12. Selainversion kokoaminen ja JavaScript-testit eivät tarvitse npm-riippuvuuksia.

```bash
python3 build.py
npm test
```

`build.py` muodostaa molemmat HTML-tiedostot ja lähdeprojektin siirtopaketin. Testit suoritetaan paikallisesti; siirtotestit käyttävät testikaksoiskappaleita eivätkä jätä pelejä.

## Toista 2.1.2027 malliajo

```bash
python3 -m venv .venv
# Linux/macOS:
. .venv/bin/activate
# Windows PowerShell: .venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python reproduce/prepare.py
node reproduce/jan2/generate.cjs
python reproduce/jan2/ev.py
```

`prepare.py` purkaa alkuperäisestä ZIP-tilannekuvasta laskennan tarvitseman tekstitiedoston. Laskenta päivittää `reproduce/jan2/search-result.json`- ja `result.json`-tiedostot tallennetuista lähdetiedoista. Se ei hae uusia kertoimia tai pelijakaumia. HTML-raportti ja Excel ovat alkuperäisen ajon tallennettuja raportteja eivätkä päivity näillä komennoilla.

Ajossa etsitään erikseen viisi pelaamatonta ja viisi kerran pelattua riviä 1.1.2027 klo 17.50.05 tilanteesta. Rivin pelimäärä perustuu koko rivin maksettuihin peruspanosyksiköihin, ei peliprosenttien tuloon. Mukana ovat täysosuman ja alempien voittoluokkien ehdolliset odotusarvot sekä 5 000 €:n rajan tarkistus. Lue [mallin laskentatapa ja rajaukset](docs/MALLI.md) ennen lukujen käyttöä.

## Versiot ja tietojen tuoreus

Verkkogeneraattorin lähde on säilytetty muuttamattomana tuontihetken versiosta. Toistoaineistossa on erillinen 30.12.2026 laskentaydin, jota alkuperäinen 2.1.2027 analyysi käytti. Se on säilytetty toistettavuuden vuoksi; nämä kaksi tiedostoa eivät ole sama versio.

Meidän otteluarviomme yhdistää 80 % marginaalittomiksi normalisoituja Veikkaus-kertoimia ja 20 % projektin omaa maali/xG-Poisson-mallia. Se ei ole markkinasta riippumaton arvio. Mallin 80/20-painotusta ei ole tässä siirrossa muutettu tai todistettu optimaaliseksi. Tarkat lähteet, aikaleimat ja siirretyn lähteen tunniste ovat [lähdekuvauksessa](docs/LAHTEET.md).
