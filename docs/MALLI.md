# VAKIO-mallin laskentatapa

## Ottelutodennäköisyydet

Toistettavan ajon ottelumalli on `reproduce/jan1/vmodel/reproduce/dec30-model.cjs`. Historiassa `G` sisältää ottelurivit, `J` sarjojen metatiedot ja `su` lähdetiedot. Mallia sovitetaan vain ennustettavaa päivää aikaisempiin otteluihin.

1. Sarjan koti- ja vierasmaalikeskiarvoihin lisätään 30 ottelun prioripaino (1,50 ja 1,20 maalia).
2. Joukkueiden hyökkäys- ja puolustusvoimat sovitetaan vastustajakorjatusti neljällä päivityskierroksella. Alkupriori on seitsemän maalin painoinen ja ajallinen puoliintumisaika 90 päivää.
3. Kun molempien joukkueiden xG-havainto on saatavilla ja ottelu vähintään kahdeksan päivää vanha, käytetään 35 % maaleja ja 65 % xG:tä. Muulloin käytetään maaleja. League One/Two -aineistossa ei ole ottelukohtaista xG:tä.
4. Kotijoukkueen ja vierasjoukkueen maaliodotukset muodostetaan sarjatasosta sekä joukkueiden hyökkäys- ja puolustusvoimista. Maaliodotukset rajataan välille 0,22–4,20.
5. Valittu oma osamalli käyttää riippumattomia Poisson-jakaumia. Maalimäärät 0–23 summataan merkeille 1/X/2 ja tulos normalisoidaan. Funktion mahdollinen tasapelikorrelaatioparametri on tässä ajossa nolla.
6. Bookkerin todennäköisyys lasketaan `p_i = (1 / kerroin_i) / Σ(1 / kerroin_j)`.
7. Loppuarvio on `0,80 × bookkeri + 0,20 × oma osamalli`.

Koodi laskee myös Elo-, kuntovire- ja lepoaikavaihtoehtoja. Tämä 2.1.2027 ajo käyttää `alt[1]`-vaihtoehtoa, joten näitä lisäkorjauksia ei ole siinä aktivoitu. Malli ei sisällä tässä ajossa varmistettuja avauskokoonpano-, sää- tai kaikkien loukkaantumisten korjauksia.

## Rivien haku

Yksittäisen rivin osumatodennäköisyys on sen merkkitodennäköisyyksien tulo. Oletus on otteluiden riippumattomuus. Arvoindeksi on rivin mallinnetun todennäköisyyden suhde peliosuuksien tuloon. Se ei sellaisenaan ole Vakion rahallinen EV.

Uusin `engine.js` tukee 12, 13 ja 14 kohdetta, manuaalisia merkkirajauksia, minimieroa rivien välillä, merkki- ja suosikkimääriä, arvoindeksin rajoja, voittoarvon rajaa sekä eri järjestystapoja. Yleinen pottiarvio käyttää peliosuuksien tulosta johdettua riippumattomuusmallia. Rivikohtainen annettu voittohavainto on vähimmäisvoittosuodattimessa ensisijainen.

2.1.2027 erillisajo käy läpi kaikki `3^13 = 1 594 323` yhdistelmää. Virallisesta rivitiedostosta lasketaan jokaiselle yhdistelmälle maksettujen peruspanosyksiköiden määrä. Nolla kertaa ja kerran pelatut rivit järjestetään omissa ryhmissään suurimman osumatodennäköisyyden mukaan. Kummastakin ryhmästä valitaan viisi riviä. Nykyisen potin perusteella tarkistetaan, että täysosuman normaali voittoarvio on vähintään 5 000 €.

## Voittoarvio ja EV

`reproduce/jan2/ev.py` laskee nykyisestä rivitiedostosta voittavien yksiköiden määrät 13/12/11/10 oikein -luokissa. Laskenta huomioi myös oman rivin tai kymmenen rivin kokonaisuuden voittavat yksiköt jakajassa.

Luvut ovat jäädytetyn pelitilanteen ehdollisia skenaarioita. Tulevaa vaihtoa, uusia samanlaisia rivejä ja lopullisia jakajamääriä ei ennusteta. 200 000 €:n takuu käsitellään vain yhden täysosumayksikön tapauksessa. Alempien luokkien laskennassa käytetään konservatiivisia pottiosuuksia ja jätetään alle kahden euron voitot pois. Lopulliset voitot ratkaistaan kierroksen virallisilla säännöillä ja päätöstilanteella.

Excel-vertailun kiinteäkertoimisen yksittäisvedon EV on eri suure: `p × kerroin − 1`. Sitä ei pidä tulkita koko Vakio-rivin EV:ksi.

## Päivitä seuraavalle kierrokselle

- Hanki oikean kierroksen ottelujärjestys, kohdemäärä, panosyksikkö, pelitiedosto ja aikaleima.
- Päivitä historiatiedot ja bookkerien 1X2-hinnat lähteineen.
- Muuta kierroskohtaisen toistoskriptin tunnus, päivämäärä, kohdemäärä, panos ja takuusäännöt. Nykyinen skripti on tarkoituksella sidottu kierrokseen 100587.
- Laske otteluarviot uudelleen ja tarkista prosenttien summat sekä lähteen kokonaisvaihto ja yhdistelmämäärä.
- Käytä 0–1 kertaa pelattujen rivien tarkkaan hakuun koko rivitiedostoa. Pelkät ottelukohtaiset peliprosentit eivät riitä.
- Varmista 5 000 €:n raja uudelleen tuoreella potti- ja jakajatiedolla. Tuntematonta voittoarviota ei tulkita rajan täyttäväksi.
