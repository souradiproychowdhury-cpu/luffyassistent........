# 🐱 Mochi — AI Virtual Companion

Mochi is an interactive AI virtual companion that combines voice interaction, AI assistance, camera analysis, weather, news, navigation, music, and useful device features in a cute animated cat interface.

## ✨ Features

* 🎙️ Voice-based AI conversations
* 🤖 Claude AI integration for open-ended Q&A
* 📷 AI Camera for image/photo analysis
* 🌤️ Live weather using location
* 📰 Live news headlines
* 🗺️ Google Maps directions
* 🎵 YouTube & Spotify music support
* 📅 Interactive calendar
* 🆘 Nearby emergency help
* 🔋 Device information and settings
* 🐱 Animated, draggable Mochi with blinking, talking and dancing animations
* 📱 Responsive design for desktop and mobile

## 🛠️ Tech Stack

* HTML5
* CSS3
* JavaScript
* Node.js + Express
* Claude API
* Open-Meteo API
* Google Maps
* YouTube/Spotify embeds
* Browser Web APIs

## 🚀 Setup

### Frontend

Open the project in a browser or serve it using a local web server.

### AI Backend

```bash
npm install express cors node-fetch dotenv
node server-example.js
```

Create a `.env` file:

```env
ANTHROPIC_API_KEY=your_api_key_here
```

Then set your backend URL in `script.js`:

```javascript
AI_BACKEND_URL: "https://your-backend-url.com"
```

## 🔐 Security

The Claude API key must stay on the backend and should **never be placed in frontend JavaScript**.

## 📁 Main Files

```text
├── index.html
├── style.css
├── script.js
├── server-example.js
├── package.json
└── .env
```

## 📌 Note

Some features depend on browser permissions and external APIs. Basic functionality can work without the AI backend, while Claude-powered conversations and advanced image analysis require the backend configuration.
