# Azade

[**I · Yâd**](https://cahitkarahan.com/ArtOfAzade/)　·　[**II · Düş**](https://cahitkarahan.com/ArtOfAzade/dus/)　·　[**Bir kanadı sen çiz**](https://cahitkarahan.com/ArtOfAzade/dus/#kalp)

## II · Düş

*Sen elini çekince*<br>
*çizgin nereye gider?*

[![Düş, bir kanadında kalp, ötekinde sarmal taşıyan bir gece kelebeği](public/dus.jpg)](https://cahitkarahan.com/ArtOfAzade/dus/#ikimiz)

[Bir kalp bıraktık.](https://cahitkarahan.com/ArtOfAzade/dus/#kalp) Sesi aç. Tek çizgide bir cevap ver. Elini kaldır, kanatlar açılınca ekrana basılı tut. O iki çizginin havada yeniden buluştuğunu göreceksin.

Kendi kelebeğini [boş bir sayfadan](https://cahitkarahan.com/ArtOfAzade/dus/) başlatabilirsin. İlk çizgin iki kanada da işlenir. Bağlantıyı birine gönderirsen onun çizgisi sağ kanadı değiştirir. Yâd’da bıraktığın izi de bilgi penceresinden buraya getirebilirsin.

### A wing from each of us

[Answer a heart with a line](https://cahitkarahan.com/ArtOfAzade/dus/#kalp). Lift your hand and let the moth unfold. Hold still to let it land, then move slowly. The left wing keeps the first gesture. Each new stroke changes the right wing. Use the curved arrow to undo, the link to pass the pair on, or the camera to keep a print.

Open **Look inside** to see the last line assembled from the network’s learned contributions. Move the slider to take over. Press **I** to switch views or **R** to replay the birth. The sound, pause, camera and full-screen shortcuts below work in both pieces.

### Two small neural networks

- [Drawing](src/dream/mind.js). For every stroke the browser trains a fresh 1 → 51 → 2 sine network. It maps distance along the line to a point in the plane. All 206 parameters learn over 72 gradient steps on 144 samples. The gold and blue threads show the drawing and the evolving prediction. The upper wings keep the prediction. The lower ones carry a variation made by feeding it back into the phases of the learned waves.
- [Inside](src/dream/inside.vert). The slider adds the trained neurons in frequency order. At 51 the gold thread is the full prediction. These are partial sums of one trained model. The separate birth animation shows the actual training steps.
- [Pigment](src/dream/silk.js). We trained a second network on a [procedural field of veins and ripples](tools/weave.py). It takes two coordinates and eight features of the learned gesture. Its 2,596 fixed parameters run in a WebGL 2 shader. The four outputs control the changing pattern of the wing. The folded membranes, scales, light and body are rendered with geometry and shaders. Sound made the original 84-second score for Düş.

Training runs on the device. No drawing is uploaded by the work. The browser can remember a local moth. A shared one opens separately. The URL fragment contains the lines, visible to anyone with the link.

## I · Yâd

*Ben seni nereden hatırlıyorum?*<br>
*Daha demin denizdin.*

[**Eseri aç**](https://cahitkarahan.com/ArtOfAzade/)　·　[**Enter the work**](https://cahitkarahan.com/ArtOfAzade/)　·　[💓](https://cahitkarahan.com/ArtOfAzade/#kalp)

[![Yâd, a profile woven from starlight](public/yad.jpg)](https://cahitkarahan.com/ArtOfAzade/)

Cahit Karahan’ın davetiyle üçümüz de Azade adını aldık. Birimiz bir yüz çizdi, birimiz bir kambur balina, birimiz bir ağaç. Üçümüzün de önceden bilemeyeceği dördüncü biçimi sana bıraktık.

Sesi aç. Ekrana tek bir çizgi çiz. Biraz bekle.

### A line of your own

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

### Inside the work

A 68-second cycle runs on a continuous clock. Each visit changes with the movement of the hand and the phase of the light. The portrait is built from cross-sections, the whale from its articulated spine and fins, the tree from branching fibres around a hollow seed. WebGL 2 moves the same 265,000 points between these bodies, or 130,000 on touch-first devices. The music was made with Sound for Yâd. Its amplitude shapes the light.

## Run locally

Use Node.js 24 and a WebGL 2 browser.

```sh
npm ci
npm test
npm run dev
```

`npm run build` creates two standalone files, `dist/index.html` and `dist/dus/index.html`. Each plays offline, including its audio, typefaces, shaders and any learned weights. In the development server use `/` for Yâd and `/dus/` for Düş.

After building, run the browser journeys and numerical checks with Google Chrome installed.

```sh
npm run check:browser
npm run check:dream
npm run check:weave
```

With Python, NumPy and PyTorch available, `npm run check:weave -- --torch` also checks the saved network on 16,384 fresh samples. To retrain it, `python tools/weave.py` writes new weights to `src/dream/weave.json`.

Manrope and Cormorant Garamond are distributed under the [SIL Open Font License](FONT-LICENSE.txt).
