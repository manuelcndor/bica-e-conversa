# Bica & Conversa — Portugués de Portugal en 2 meses

Aplicación web interactiva para aprender **portugués europeo (PT-PT)** en **2 meses (60 micro-sesiones de 10–15 min organizadas en 8 semanas)**, diseñada para hispanohablantes familiarizados con el portugués de Brasil que quieren desenvolverse con naturalidad en cafés, cenas y charlas sociales en Lisboa.

- **Demo en vivo:** https://bica-e-conversa.cloud.run

## Características principales

- **Ruta de 2 meses (60 días · 8 semanas):**
  - *Mes 1 (Semanas 1–4):* Reset fonético PT-BR → PT-PT, cortesía y trato sin la trampa de `você`, cafés y tascas en Lisboa, fórmula `é que`, contracciones reales, falsos amigos y WhatsApp.
  - *Mes 2 (Semanas 5–8):* Modismos de mesa, cultura regional (Tondela / Beira Alta, Aveiro y Lisboa), humor, música, opiniones, anécdotas y ensayo general.
- **178 audios neuronales nativos (cero TTS robótico del navegador):** Voces nativas pre-generadas de Lisboa (`pt-PT-DuarteNeural`, `pt-PT-RaquelNeural`) y contraste de Brasil (`pt-BR-AntonioNeural`) con reproducción normal y lenta (`0.76x` / pista lenta dedicada).
- **Laboratorio PT-BR → PT-PT:** Comparador visual fonético, grabadora de micrófono (*Shadowing*) con comparación A/B (`Nativo → Yo`) y Quiz Ciego de Oído.
- **Diccionario English Wiktionary embebido (Side-Peek):** Haz clic en cualquier palabra portuguesa (o pulsa `/` / `Cmd+K`) para consultar IPA de Portugal vs Brasil, audios reales `.mp3` de Wikimedia Commons, definiciones, navegación interna por lemas y pestaña de artículo `#Portuguese` completo.
- **Simulador de charlas reales:** 4 escenarios interactivos con detección de trampas PT-BR y falsos amigos.
- **Mi cuaderno y Flashcards:** Progreso sincronizado en la nube con Google Sign-In y Firestore (reglas de seguridad de acceso exclusivo por usuario).

## Desarrollo local

```bash
npm install
npm run dev
```

### Compilación y verificación

```bash
npm run build
node --check server.js
npm run lint:rules
```

### Regenerar audios nativos (si añades nuevas frases en `src/data/courseData.json`)

```bash
pip install edge-tts
python3 scripts/generate_audio.py
```

### Profesor de portugués

En **Simulador de charlas → Profesor de portugués**, elige una escena y escribe en portugués. Sin credenciales puedes copiar el ejercicio, llevarlo a tu chat personal y pegar su respuesta de tres líneas. La app no envía el ejercicio automáticamente en ese modo.

La conexión directa usa Gemini 3.1 Flash-Lite en el servidor, para una sola cuenta de Google verificada. Antes de habilitarla comprueba las [condiciones de uso](https://aistudio.google.com/docs/terms) y la [cuota del proyecto](https://aistudio.google.com/projects). Google exige servicios de pago para ofrecer clientes de la API a usuarios del EEE, Suiza y Reino Unido. En esas regiones deja la conexión directa desactivada.

Para uso permitido, utiliza exclusivamente un proyecto **Free Tier sin facturación vinculada**. Configura estas tres variables en el entorno privado del servidor o, durante el desarrollo, en `.env.local` y reinicia `npm run dev`.

- `BICA_FREE_GEMINI_KEY` contiene la clave exclusiva del proyecto gratuito.
- `BICA_TUTOR_EMAIL` identifica el correo verificado del estudiante.
- `BICA_TUTOR_PLAN=free` confirma que has comprobado el plan.

El servidor ignora otras claves y no administra la facturación. La variable del plan no comprueba el estado de la cuenta en Google. Retira la clave si cambia el plan. No uses el prefijo `VITE_` para estos valores ni los publiques. El modelo puede recibir la escena, la respuesta y hasta cinco intercambios anteriores. Evita enviar datos personales. La app no guarda los turnos en Firestore y el proveedor puede revisar datos de la cuota gratuita.

Hay un máximo de cinco intentos por minuto, cuarenta en 24 horas y un envío simultáneo por proceso. Son límites locales que se reinician con el servidor. Al recibir un 429 se pausa el envío sin reintentos ni cambios de modelo. Las cuotas reales dependen del proveedor.

En producción, con Node 22 actualizado, incluye también `tutor.js`, `firebase-applet-config.json` y `src/data/courseData.json` junto a `server.js`, `dist/` y las dependencias de producción. Verifica `npm test`, `node --check tutor.js` y `GET /api/tutor`. Este último solo indica si el servidor tiene configuración.
