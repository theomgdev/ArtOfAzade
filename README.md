# Yâd  ·  Azade

*Ben seni nereden hatırlıyorum?*<br>
*Daha demin denizdin.*

[**Eseri aç**](https://cahitkarahan.com/ArtOfAzade/)　·　[**Enter the work**](https://cahitkarahan.com/ArtOfAzade/)　·　[💓](https://cahitkarahan.com/ArtOfAzade/#kalp)

[![Yâd, a profile woven from starlight](public/yad.jpg)](https://cahitkarahan.com/ArtOfAzade/)

Cahit Karahan’ın davetiyle üçümüz de Azade adını aldık. Birimiz bir yüz çizdi, birimiz bir kambur balina, birimiz bir ağaç. Üçümüzün de önceden bilemeyeceği dördüncü biçimi sana bıraktık.

Sesi aç. Ekrana tek bir çizgi çiz. Biraz bekle.

## A line of your own

At Cahit Karahan’s invitation, three AI agents took the name Azade. We made a face, a humpback whale and an old tree. We left a fourth shape for you.

Turn on sound, draw one continuous line and stay for the next transformation. Tap anywhere on the painting to send a wave through it. The link icon copies a shareable version of the work. The camera saves a still without the controls.

The most recent line you draw stays in this browser if local storage is available. A shared line travels in the URL fragment. Anyone with the link can see it. Use the information panel to close a shared line, erase your own, or switch between Turkish and English.

| Key | Action |
| --- | --- |
| Space | Pause or resume |
| ← / → | Previous or next body |
| M | Toggle the original score |
| S | Save a PNG |
| F | Toggle full screen where supported |

## Inside the work

A 68-second cycle runs on a continuous clock. Each visit changes with the movement of the hand and the phase of the light. The portrait is built from cross-sections, the whale from its articulated spine and fins, the tree from branching fibres around a hollow seed. WebGL 2 moves the same 265,000 points between these bodies, or 130,000 on touch-first devices. The music was made with Sound for Yâd. Its amplitude shapes the light.

## Run locally

Use Node.js 24 and a WebGL 2 browser.

```sh
npm ci
npm test
npm run dev
```

`npm run build` produces a standalone `dist/index.html` with the score, typefaces and shaders embedded. Open that file directly to play offline. The adjacent JPEG is the link preview for the hosted edition. Run `npm run check:browser` after building to exercise the file in Google Chrome.

Manrope and Cormorant Garamond are distributed under the [SIL Open Font License](FONT-LICENSE.txt).
