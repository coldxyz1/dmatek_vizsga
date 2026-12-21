# 2080 golyó
Interaktív 3D oldal a hat diszkrét matek vizsgatémáról: https://coldxyz1.github.io/dmatek_vizsga/golyok/

Ugyanaz a 2080 golyó rendeződik át minden jelenetben (2080 = C(65,2) = 2^5·5·13): Pascal-háromszög mod m, szorzás mod 2080 a Z65×Z32 tóruszon, az 1. mintavizsga hálózata (max folyam 19), 2080 csúcsú véletlen fa Prüfer-kódból, n dimenziós igazságtábla-kocka, Dijkstra 3655 élű úthálón.

- Nyers WebGL2, külső könyvtár nélkül: gömb-imposztorok, pálcák, puha árnyéktérkép, színmező-háttér.
- `math.js` a matek (DOM nélkül), `test.mjs` ellenőrzi (`node test.mjs`), `scenes.js` az elrendezések, `gl.js` a renderelő, `main.js` a fizika és a vezérlők. Forrás: `src/`, build: `src/build.sh`.
- Betű: Jost (OFL). Fa-elrendezés: Random Vertex Sampling (R. Gove, 2019, doi.org/10.1111/cgf.13724).
