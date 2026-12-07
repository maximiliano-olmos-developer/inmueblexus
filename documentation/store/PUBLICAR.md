# Publicar INMUEBLEXUS en Chrome Web Store (desde la terminal)

Todo desde la raíz del repositorio. Las partes **[web]** no se pueden hacer por terminal. NO está publicada.

## 1. Probar el Catastro con una referencia REAL (lo crítico que falta)
```bash
bash scripts/check-catastro.sh <referencia de 14 o 20 caracteres>   # sale en el recibo del IBI
```
Pega la salida. El parser solo se probó con respuestas sintéticas: si el XML real no coincide, hay que corregirlo antes de publicar.

## 2. Compilar, probar y cargar
```bash
cd extension && npm install && npm run build && npm test && cd ..
```
`chrome://extensions` → Modo de desarrollador → **Cargar extensión sin empaquetar** → `extension/dist`. Pulsa el icono, **Permitir acceso al Catastro**, consulta una referencia real, guarda y abre el informe.

## 3. Política de privacidad
`docs/privacy.html` ya tiene tus datos (revísalos) y es un borrador: debe revisarla un abogado. Publícala con GitHub Pages (repositorio público):
```bash
git add -A && git commit -m "Política de privacidad" && git push
gh api -X POST repos/maximiliano-olmos-developer/inmueblexus/pages -f 'source[branch]=main' -f 'source[path]=/docs'
```
URL: `https://maximiliano-olmos-developer.github.io/inmueblexus/privacy.html`

## 4. Capturas reales (1280×800)
Con la extensión funcionando: `screencapture -T 5 ~/Desktop/captura1.png` (captura tras 5 s) o `Cmd+Shift+4`. Comprueba medidas con `sips -g pixelWidth -g pixelHeight archivo.png`. **No uses la maqueta** de `assets/concept/`: muestra datos que la extensión no calcula.

## 5. ZIP
```bash
bash scripts/release.sh
```

## 6. Cuenta y envío **[web]**
https://chrome.google.com/webstore/devconsole → cuota única de registro → **Nuevo elemento** → sube el ZIP → textos de `documentation/store/listing.md` → icono, capturas y URL de la política → "Privacy practices" → **Enviar para revisión**. No está publicada hasta que Google la apruebe.
