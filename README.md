# VESTE — AI Outfit Designer 👗✨

Una aplicación web elegante que usa **Claude AI** para analizar tus prendas de ropa y crear conjuntos personalizados.

## 🚀 Demo en vivo
> Despliega en Vercel siguiendo las instrucciones de abajo.

## ✨ Características

- **Sube tus prendas** — Arrastra o selecciona fotos de tu ropa
- **Preferencias de estilo** — Casual, Elegante, Deportivo, Bohemio, Minimalista, Urbano
- **Selección de ocasión** — Día a día, Trabajo, Noche, Eventos especiales
- **IA generativa** — Claude analiza visualmente cada prenda y crea 3 conjuntos únicos
- **Diseño editorial** — Interfaz inspirada en moda de lujo

## 🛠 Tecnologías

- HTML5, CSS3, JavaScript puro (Vanilla JS)
- Anthropic Claude API (claude-sonnet-4-20250514)
- Google Fonts (Cormorant Garamond + DM Mono)

## ⚙️ Configuración

### Opción A: Vercel (recomendado)

Para que la API key no quede expuesta, usa **Vercel Serverless Functions**:

1. Crea `/api/outfit.js` (ver sección abajo)
2. En Vercel, añade la variable de entorno: `ANTHROPIC_API_KEY`
3. Cambia en `app.js` la URL de `API_URL` a `/api/outfit`

### Opción B: Solo frontend (para pruebas locales)

1. Abre `app.js`
2. La app llama directamente a `https://api.anthropic.com/v1/messages`
3. **Nota:** Para uso en producción, usa siempre un proxy serverless

### Vercel Serverless Function (`/api/outfit.js`)

```javascript
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': process.env.ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify(req.body),
  });

  const data = await response.json();
  res.status(response.status).json(data);
}
```

## 📁 Estructura del proyecto

```
outfit-ai/
├── index.html      # Estructura de la app
├── style.css       # Estilos (diseño editorial de lujo)
├── app.js          # Lógica + llamadas a Claude API
├── api/
│   └── outfit.js   # (Opcional) Serverless proxy para Vercel
└── README.md
```

## 🚀 Despliegue en Vercel

1. **Sube a GitHub:**
   ```bash
   git init
   git add .
   git commit -m "Initial commit — VESTE AI Outfit Designer"
   git branch -M main
   git remote add origin https://github.com/TU_USUARIO/veste-outfit-ai.git
   git push -u origin main
   ```

2. **Conecta con Vercel:**
   - Ve a [vercel.com](https://vercel.com) y crea una cuenta
   - Haz clic en "New Project" → importa tu repo de GitHub
   - En **Environment Variables** añade: `ANTHROPIC_API_KEY = sk-ant-...`
   - Haz clic en **Deploy** ✨

3. **Listo!** Vercel te dará una URL pública como `https://veste-outfit-ai.vercel.app`

## 📝 Notas de seguridad

> ⚠️ **Importante:** No expongas tu API key directamente en el frontend en producción. Usa la Serverless Function de Vercel para mantener tu key segura.

## 📄 Licencia
MIT — Libre para usar y modificar.
