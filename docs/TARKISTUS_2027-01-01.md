# Tuonnin tarkistus 1.1.2027

## Suoritetut tarkistukset

| Tarkistus | Tulos |
| --- | --- |
| `python3 build.py` | Läpäisty; selainversiot muodostuivat |
| `verify.cjs` | Läpäisty: rivihaku, hinnoittelu, EV-laskenta, nettotulos/ROI, vanhojen tallennusten käsittely |
| `verify-quotes.cjs` | Läpäisty: kertoimien tuonti ja 12 kohteen voittoluokkien todennäköisyydet |
| `verify-minwin.cjs` | Läpäisty: 4 999,99 € hylätään, 5 000 € hyväksytään, tuntematon voittoarvo hylätään |
| `verify-14.cjs` | Läpäisty: 4 782 969 yhdistelmää, 14 kohteen kattavuus ja tallennuksen palautus |
| `verify-transfer.cjs` | Läpäisty: alkuperäiset paikalliset siirtotestit testikaksoiskappaleilla |
| Uusimman CSV:n tuonti | Läpäisty varsinaisella `parseMatchRows`-funktiolla; 13 ottelua oikeassa järjestyksessä |
| `reproduce/jan2/generate.cjs` | Läpäisty: koko riviaineiston ja ehdokasmäärien tarkistukset |
| `reproduce/jan2/ev.py` | Läpäisty: kaikkien lopputulosten todennäköisyysmassa, voittoluokkien jakajat ja vähimmäisvoittoraja |
| Toiston tulos | `result.json` vastaa rakenteellisesti täsmälleen alkuperäisen 1.1.2027 analyysin tulosta |
| Sovelluksen lähteet | Muuttamattomat suhteessa lähdecommitiin `8dc8f5f2536214d3fc18d04ef0a89c499a84bef0` |

HTML-tiedostot vastaavat lähdeprojektin julkaisuversiota. Siirtopaketin puretut tiedostot vastaavat alkuperäisiä; ZIP-pakkauksen metatieto voi vaihdella Python-ympäristöittäin.

Tarkistukset osoittavat laskennan toiminnallista oikeellisuutta ja toistettavuutta. Ne eivät todista ennusteiden kalibrointia tai tulevaa vedonlyöntituottoa. Tässä siirrossa ei tehty uutta koko käyttöliittymän selaintestausta eikä suoritettu pelitilillä toimintoja.
