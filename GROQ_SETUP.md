# Configure Groq

Groq is an optional provider for question generation and interview feedback. Create an API key in the [Groq Console](https://console.groq.com/keys), then keep it in `server/.env`:

```env
GROQ_API_KEY=your-server-side-key
```

Restart the API. The app uses `openai/gpt-oss-20b` for prompt generation and evaluation. If no key is present or Groq is temporarily unavailable, the local fallback keeps the round usable.

Never add the key to `client/.env`, commit it, or expose it in a `VITE_` variable. Model IDs and availability can change; check [Groq’s current supported models](https://console.groq.com/docs/models) before changing the model configuration in `server/services/aiService.js`.
