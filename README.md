# App de escalada

Web instalable (PWA): calendario de entrenos, plan, ejercicios, cronómetro y pique entre amigos.
Funciona en Android y iPhone, sin tiendas de apps ni APK.

## 1. Publicarla
GitHub Pages (gratis con repositorio público): Settings → General → Change visibility → Public,
y luego Settings → Pages → *Deploy from a branch* → elige la rama con la app y la carpeta `/ (root)`.
Quedará en `https://dani-trogeno.github.io/app_escalada/`.

Para mantener el repositorio privado: Netlify o Cloudflare Pages (gratis), sin comando de build.

## Apuntar entrenos
Sin crear cuentas: dile a Claude qué habéis hecho y lo apunta en `data/registro.json`.
En la pestaña Pique cada uno elige quién es en su móvil.

## 2. Opcional: apuntar desde la app (Firebase, plan gratuito)
1. En https://console.firebase.google.com crea un proyecto y añade una app **Web**.
2. Authentication → Sign-in method → activa **Correo electrónico/contraseña**.
3. Firestore Database → Crear base de datos → pestaña **Reglas**: pega `firestore.rules` y publica.
4. Copia el objeto `firebaseConfig` en `js/config.js`.
Con Firebase activado, la app deja de leer `data/registro.json`.
5. Cada uno crea su cuenta en la pestaña Pique y escribe **el mismo código de grupo**.

## 3. Instalarla en el móvil
- **Android (Chrome):** abrir el enlace → menú ⋮ → *Instalar aplicación*.
- **iPhone (Safari):** abrir el enlace → Compartir → *Añadir a pantalla de inicio*.
  Inicia sesión dentro de la app instalada. Para oír los pitidos, quita el modo silencio.

## Cambiar entrenamientos
El plan está en `data/plan.json` y los ejercicios en `data/exercises.json`.
Al publicar un cambio, la app lo recibe la próxima vez que se abre con conexión.

## Desarrollo
`npm test`, y `python3 -m http.server` para verla en local.
