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
