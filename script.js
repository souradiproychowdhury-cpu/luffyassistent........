(function(){

  // =====================================================================
  // CONFIG — fill these in yourself. Nothing here is a working secret key.
  // =====================================================================
  const CONFIG = {
    // Point this at YOUR OWN backend base URL — ONE deployment of
    // server-example.js gives you BOTH routes Mochi needs:
    //   {AI_BACKEND_URL}/api/ask     -> open-ended Q&A
    //   {AI_BACKEND_URL}/api/vision  -> AI Camera photo/document analysis
    // Leave this blank and Mochi still works: Q&A falls back to free
    // Wikipedia lookups, and the AI Camera falls back to a free, no-key,
    // fully in-browser object detector + document text reader (see the
    // AI CAMERA section below) — no backend required for basic use.
    AI_BACKEND_URL: '', // e.g. 'https://your-backend.example.com' (NO trailing slash, NO /api/... )

    // Free, no-key headline feed via Google News RSS + rss2json's public proxy.
    // Swap NEWS_RSS_URL for any RSS feed (a specific outlet, a topic, etc).
    // The public rss2json proxy is rate-limited; get a free key at rss2json.com
    // and put it in NEWS_API_KEY for reliable, higher-volume use.
    NEWS_RSS_URL: 'https://news.google.com/rss',
    NEWS_API_KEY: '',
    NEWS_REFRESH_MINUTES: 10,

    // Map a song request to a REAL YouTube video ID so Mochi plays the
    // actual licensed track through YouTube's own player.
    // To get an ID: open the song's official YouTube video, copy the part
    // of the URL after "v=" (e.g. youtube.com/watch?v=XXXXXXXXXXX).
    // "moods" is optional — add tags so "play a sad song" can find it too.
    SONG_LIBRARY: {
      // "happy birthday": { id: "YOUR_VIDEO_ID_HERE", moods: ["birthday","happy"] },
      // "someone like you by adele": { id: "YOUR_VIDEO_ID_HERE", moods: ["sad","heartbreak"] },
    },

    // Optional. Without this key, "directions from X to Y" still works —
    // it opens a real, working Google Maps route embedded right on this
    // page via the free, no-key "output=embed" trick, and Mochi speaks a
    // short summary. WITH a free-tier key (Maps JavaScript API enabled,
    // billing-linked but Google's free monthly credit easily covers casual
    // use), Mochi additionally renders live turn-by-turn steps and reads
    // them aloud one at a time — real voice-guided navigation.
    // Get one at https://console.cloud.google.com/google/maps-apis
    GOOGLE_MAPS_API_KEY: '',

    // A personal address book — OPTIONAL now. "call X" / "message X on
    // whatsapp" work WITHOUT anything listed here: Mochi opens the phone's
    // own native Contact Picker so you tap the real contact once (browsers
    // deliberately require that one human tap — no page can silently search
    // your whole address book, see the CONTACTS section below for why).
    // Only fill this in for platforms the Contact Picker can't cover
    // (Telegram/Instagram need a username, which contacts don't store), or
    // to skip the picker tap entirely for a few people you message a lot.
    CONTACTS: {
      // "mom": { phone: "+911234567890", email: "mom@example.com" },
      // "raj": { phone: "+919876543210", email: "raj@example.com", telegram: "raj_tg", instagram: "raj.insta" },
    }
  };

  const wrap = document.getElementById('wrap');
  const topicBgEl = document.getElementById('topicBg');
  const topicBgImgEl = document.getElementById('topicBgImg');
  const topicBgTitleEl = document.getElementById('topicBgTitle');
  const topicBgQuoteEl = document.getElementById('topicBgQuote');
  const catPos = document.getElementById('catPos');
  const catBob = document.getElementById('catBob');
  const catShadow = document.getElementById('catShadow');
  const tail = document.getElementById('tail');

  // ---------- DRAG TO MOVE ANYWHERE (works on phone, tablet, laptop) ----------
  // Cat size now comes from the ACTUAL rendered box (CSS uses clamp()/vw so
  // it scales itself down on small phones and up a bit on big screens),
  // never a hardcoded pixel constant — so drag bounds stay correct no
  // matter the device or window size.
  function catSize(){
    return { w: catPos.offsetWidth || 210, h: catPos.offsetHeight || 230 };
  }

  let dragging=false, offX=0, offY=0;
  let curX=0, curY=0;
  let hasDragged=false; // once the person drags her, stop auto-recentering on resize

  function clamp(v,min,max){ return Math.max(min, Math.min(max,v)); }
  function setPos(x,y){
    const bounds = wrap.getBoundingClientRect();
    const { w:catW, h:catH } = catSize();
    curX = clamp(x, -catW*0.14, bounds.width - catW + catW*0.14);
    curY = clamp(y, -catH*0.09, bounds.height - catH + catH*0.04);
    catPos.style.transform = `translate(${curX}px, ${curY}px)`;
    const shadowScale = clamp(1 - (curY / bounds.height) * 0.3, 0.6, 1.15);
    catShadow.style.left = (curX + catW*0.214) + 'px';
    catShadow.style.top = (curY + catH*0.930) + 'px';
    catShadow.style.width = (catW*0.571*shadowScale) + 'px';
  }
  // Start her roughly centred-low in whatever space is available, instead
  // of a fixed pixel spot that could sit off-screen on a small phone.
  function placeCatDefault(){
    const bounds = wrap.getBoundingClientRect();
    const { w:catW, h:catH } = catSize();
    setPos(bounds.width*0.55 - catW/2, bounds.height*0.52 - catH/2);
  }
  placeCatDefault();

  catPos.addEventListener('pointerdown', (e)=>{
    dragging = true;
    hasDragged = true;
    catPos.classList.add('dragging');
    const r = catPos.getBoundingClientRect();
    offX = e.clientX - r.left;
    offY = e.clientY - r.top;
    catPos.setPointerCapture(e.pointerId);
  });
  catPos.addEventListener('pointermove', (e)=>{
    if(!dragging) return;
    const bounds = wrap.getBoundingClientRect();
    setPos(e.clientX - bounds.left - offX, e.clientY - bounds.top - offY);
  });
  window.addEventListener('pointerup', ()=>{ dragging=false; catPos.classList.remove('dragging'); });

  // Any device, any orientation: when the window/viewport size changes
  // (rotating a phone, resizing a browser window on a laptop, a phone's
  // browser chrome sliding away), keep Mochi on-screen. If she hasn't been
  // dragged yet, re-center her proportionally; either way, re-clamp so
  // she never ends up stuck off-screen.
  let resizeTimer = null;
  function handleViewportChange(){
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(()=>{
      if(hasDragged) setPos(curX, curY);
      else placeCatDefault();
    }, 120);
  }
  window.addEventListener('resize', handleViewportChange);
  window.addEventListener('orientationchange', handleViewportChange);
  if(window.visualViewport){
    window.visualViewport.addEventListener('resize', handleViewportChange);
  }

  // ---------- EYES TRACK CURSOR ----------
  const eyeL = document.getElementById('eyeLPupil');
  const eyeR = document.getElementById('eyeRPupil');
  let mouseX = window.innerWidth/2, mouseY = window.innerHeight/2;
  wrap.addEventListener('pointermove', (e)=>{ mouseX = e.clientX; mouseY = e.clientY; });

  function updateEyes(){
    const r = catPos.getBoundingClientRect();
    const headCx = r.left + r.width*0.5, headCy = r.top + r.height*0.42;
    const dx = mouseX - headCx, dy = mouseY - headCy;
    const ang = Math.atan2(dy, dx);
    const dist = Math.min(3.2, Math.hypot(dx,dy)/40);
    const ox = Math.cos(ang)*dist, oy = Math.sin(ang)*dist;
    eyeL.setAttribute('transform', `translate(${ox},${oy})`);
    eyeR.setAttribute('transform', `translate(${ox},${oy})`);
    requestAnimationFrame(updateEyes);
  }
  updateEyes();

  // ---------- BLINK ----------
  const eyelids = document.getElementById('eyelids');
  function blink(){
    eyelids.style.transform = 'scaleY(1)';
    setTimeout(()=>{ eyelids.style.transform = 'scaleY(0)'; }, 120);
    setTimeout(blink, 2200 + Math.random()*2600);
  }
  eyelids.style.transform = 'scaleY(0)';
  setTimeout(blink, 1800);

  // ---------- LIP-SYNC MOUTH ----------
  const mouthGroup = document.getElementById('mouthGroup');
  const tongue = document.getElementById('tongue');
  const VISEMES = {
    closed: 'scale(1,0.08)',
    small:  'scale(0.7,0.32)',
    mid:    'scale(0.95,0.7)',
    wide:   'scale(1.05,1.05)',
    flat:   'scale(1.35,0.4)'
  };
  const talkCycle = ['small','mid','wide','mid','flat','small','wide'];
  let cycleTimer = null, cycleIdx = 0;

  function setViseme(name){
    mouthGroup.style.transform = VISEMES[name];
    tongue.style.opacity = (name==='wide'||name==='mid') ? '1' : '0';
  }
  setViseme('closed');

  function startTalking(intervalMs){
    cycleIdx = 0;
    clearInterval(cycleTimer);
    cycleTimer = setInterval(()=>{
      setViseme(talkCycle[cycleIdx % talkCycle.length]);
      cycleIdx++;
    }, intervalMs || (110 + Math.random()*40));
  }
  function stopTalking(){
    clearInterval(cycleTimer);
    setViseme('closed');
  }

  // ---------- DANCE ----------
  let danceTimer = null;
  function startDancing(){
    catBob.classList.add('dancing');
    tail.classList.add('dancingTail');
  }
  function stopDancing(){
    catBob.classList.remove('dancing');
    tail.classList.remove('dancingTail');
  }
  function danceFor(ms){
    startDancing();
    clearTimeout(danceTimer);
    danceTimer = setTimeout(stopDancing, ms);
  }

  // ---------- CLOCK (updates every second, always on screen) ----------
  const clockTimeEl = document.getElementById('clockTime');
  const clockAmPmEl = document.getElementById('clockAmPm');
  const clockDateEl = document.getElementById('clockDate');

  function pad(n){ return String(n).padStart(2, '0'); }

  function updateClock(){
    const now = new Date();
    let h = now.getHours();
    const ampm = h >= 12 ? 'PM' : 'AM';
    h = h % 12; if(h === 0) h = 12;
    clockTimeEl.textContent = `${h}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
    clockAmPmEl.textContent = ampm;
    clockDateEl.textContent = now.toLocaleDateString(undefined, { weekday:'short', month:'short', day:'numeric' });
  }
  updateClock();
  setInterval(updateClock, 1000);

  function spokenTime(){
    const now = new Date();
    let h = now.getHours();
    const m = now.getMinutes();
    const ampm = h >= 12 ? 'PM' : 'AM';
    h = h % 12; if(h === 0) h = 12;
    const minText = m === 0 ? "o'clock" : (m < 10 ? `oh ${m}` : `${m}`);
    return `${h} ${minText} ${ampm}`;
  }

  // ---------- WEATHER (via browser geolocation + Open-Meteo — free, no API key) ----------
  const weatherIconEl = document.getElementById('weatherIcon');
  const weatherTempEl = document.getElementById('weatherTemp');
  const weatherPlaceEl = document.getElementById('weatherPlace');
  const weatherRowEl = document.getElementById('weatherRow');

  let lastWeather = null;   // { tempC, code }
  let userCoords = null;    // { lat, lon }
  let placeName = '';

  // WMO weather codes -> emoji / plain-English description
  const WEATHER_ICONS = {
    0:'\u2600\ufe0f', 1:'\ud83c\udf24\ufe0f', 2:'\u26c5', 3:'\u2601\ufe0f',
    45:'\ud83c\udf2b\ufe0f', 48:'\ud83c\udf2b\ufe0f',
    51:'\ud83c\udf27\ufe0f', 53:'\ud83c\udf27\ufe0f', 55:'\ud83c\udf27\ufe0f',
    61:'\ud83c\udf27\ufe0f', 63:'\ud83c\udf27\ufe0f', 65:'\u26c8\ufe0f',
    71:'\ud83c\udf28\ufe0f', 73:'\ud83c\udf28\ufe0f', 75:'\ud83c\udf28\ufe0f',
    80:'\ud83c\udf26\ufe0f', 81:'\ud83c\udf26\ufe0f', 82:'\u26c8\ufe0f',
    95:'\u26c8\ufe0f', 96:'\u26c8\ufe0f', 99:'\u26c8\ufe0f'
  };
  function weatherIconFor(code){ return WEATHER_ICONS[code] || '\ud83c\udf24\ufe0f'; }
  function weatherWordFor(code){
    if(code===0) return 'clear skies';
    if(code===1||code===2) return 'partly cloudy skies';
    if(code===3) return 'cloudy skies';
    if(code===45||code===48) return 'fog';
    if(code>=51&&code<=67) return 'rain';
    if(code>=71&&code<=77) return 'snow';
    if(code>=80&&code<=82) return 'rain showers';
    if(code>=95) return 'thunderstorms';
    return 'mixed weather';
  }

  async function fetchWeather(lat, lon){
    try{
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true&temperature_unit=celsius`;
      const res = await fetch(url);
      const data = await res.json();
      const cw = data.current_weather;
      if(!cw) throw new Error('no current_weather in response');
      lastWeather = { tempC: cw.temperature, code: cw.weathercode };
      weatherIconEl.textContent = weatherIconFor(cw.weathercode);
      weatherTempEl.textContent = `${Math.round(cw.temperature)}\u00b0C`;
      weatherRowEl.classList.remove('error');
      if(!placeName) weatherPlaceEl.textContent = 'nearby';
    }catch(err){
      console.error('weather fetch failed:', err);
      weatherRowEl.classList.add('error');
      weatherPlaceEl.textContent = 'weather unavailable';
    }
  }

  async function fetchPlaceName(lat, lon){
    try{
      const res = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=en`);
      const data = await res.json();
      const place = data.city || data.locality || data.principalSubdivision || '';
      if(place){ placeName = place; weatherPlaceEl.textContent = place; }
    }catch(err){ /* keep whatever placeholder is already showing */ }
  }

  function initWeather(){
    if(!('geolocation' in navigator)){
      weatherRowEl.classList.add('error');
      weatherPlaceEl.textContent = 'location not supported';
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos)=>{
        userCoords = { lat: pos.coords.latitude, lon: pos.coords.longitude };
        fetchWeather(userCoords.lat, userCoords.lon);
        fetchPlaceName(userCoords.lat, userCoords.lon);
        // Re-fetch on the same coordinates every 15 minutes so the reading stays current.
        setInterval(()=>{ if(userCoords) fetchWeather(userCoords.lat, userCoords.lon); }, 15*60*1000);
      },
      ()=>{
        weatherRowEl.classList.add('error');
        weatherPlaceEl.textContent = 'location permission denied';
      },
      { enableHighAccuracy:false, timeout:12000, maximumAge:10*60*1000 }
    );
  }
  initWeather();

  function spokenWeather(){
    if(!lastWeather) return "I don't have the outside temperature yet.";
    const place = (placeName && !weatherRowEl.classList.contains('error')) ? ` in ${placeName}` : '';
    return `It's ${Math.round(lastWeather.tempC)} degrees Celsius${place}, with ${weatherWordFor(lastWeather.code)}.`;
  }

  // ---------- HOURLY VOICE ANNOUNCEMENT (time + outside temperature, every 60 minutes) ----------
  function announceTimeAndWeather(){
    const line = `Time check! It's ${spokenTime()}. ${spokenWeather()}`;
    speakBack(line, { statusMsg:'time & weather check \u2026' });
  }
  // Align the first announcement to the top of the next hour, then repeat every hour after that.
  (function scheduleHourlyAnnouncements(){
    const now = new Date();
    const msToNextHour = (60 - now.getMinutes()) * 60 * 1000 - now.getSeconds() * 1000 - now.getMilliseconds();
    setTimeout(()=>{
      announceTimeAndWeather();
      setInterval(announceTimeAndWeather, 60 * 60 * 1000);
    }, msToNextHour);
  })();

  // ---------- VOICE SELECTION (force a female-sounding voice) ----------
  // Name fragments commonly used by browsers/OSes for their female English voices.
  const FEMALE_VOICE_HINTS = [
    'female','zira','samantha','victoria','susan','karen','moira','tessa',
    'fiona','veena','allison','ava','serena','kate','emma','joanna','salli',
    'kimberly','ivy','aria','jenny','michelle','sonia','libby','maisie',
    'google uk english female','google us english','google english female',
    'flo','nicky','shelley'
  ];
  // Name fragments that indicate a male voice, to actively avoid.
  const MALE_VOICE_HINTS = [
    'male','david','mark','james','daniel','alex','fred','george','guy',
    'ryan','tom','oliver','arthur','eric','google uk english male'
  ];

  let selectedVoice = null;
  function pickFemaleVoice(){
    const voices = window.speechSynthesis.getVoices();
    if(!voices || !voices.length) return null;

    // 1) explicit female flag / name match
    let match = voices.find(v => FEMALE_VOICE_HINTS.some(h => v.name.toLowerCase().includes(h)));
    if(match) return match;

    // 2) any English voice that ISN'T flagged as male (best-effort guess)
    match = voices.find(v => /^en/i.test(v.lang) && !MALE_VOICE_HINTS.some(h => v.name.toLowerCase().includes(h)));
    if(match) return match;

    // 3) any voice at all that isn't obviously male
    match = voices.find(v => !MALE_VOICE_HINTS.some(h => v.name.toLowerCase().includes(h)));
    return match || voices[0];
  }
  function refreshVoice(){ selectedVoice = pickFemaleVoice() || selectedVoice; }
  if('speechSynthesis' in window){
    refreshVoice();
    window.speechSynthesis.onvoiceschanged = refreshVoice;
  }

  // ---------- VOLUME ("device volume up/down") ----------
  // Browsers have no API to change a device's actual hardware/system
  // volume — no web page anywhere can do that, for the same security
  // reasons it can't touch hardware brightness. The closest honest,
  // working equivalent is a single master level (0-100) that this page
  // applies to EVERYTHING it makes sound with: Mochi's own speech and
  // whatever is playing in her embedded YouTube player. That's what
  // "volume up"/"volume down" control below.
  let masterVolume = 100;

  // ---------- SPEECH OUTPUT (browser TTS, for talk/answers/fallback singing) ----------
  function speakBack(text, opts){
    opts = opts || {};
    if(!('speechSynthesis' in window)){ setStatus('speech synthesis not supported here','error'); return; }
    if(!selectedVoice) refreshVoice();
    const utter = new SpeechSynthesisUtterance(text);
    utter.rate = opts.rate || 1.0;
    utter.pitch = opts.pitch || 1.35;
    utter.volume = clamp(masterVolume / 100, 0, 1);
    if(selectedVoice) utter.voice = selectedVoice;
    utter.onstart = ()=>{ startTalking(); if(opts.dance) startDancing(); setStatus(opts.statusMsg || 'speaking \u2026','active'); };
    utter.onboundary = ()=>{ setViseme(talkCycle[Math.floor(Math.random()*talkCycle.length)]); };
    utter.onend = ()=>{ stopTalking(); if(opts.dance) stopDancing(); setStatus('click mic, then speak'); if(opts.onEnd) opts.onEnd(); };
    utter.onerror = ()=>{ stopTalking(); if(opts.dance) stopDancing(); setStatus('playback error','error'); };
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utter);
  }

  // ---------- ORIGINAL LITTLE TUNE (fallback when no real song is mapped) ----------
  // Original made-up melody + original made-up lyrics — not a copyrighted song.
  function singOriginalTune(){
    setStatus('humming a little tune \u2026','active');
    const lyrics = "La la la, I'm Mochi the cat, dancing on your screen, isn't that neat!";
    let audioCtx;
    try{ audioCtx = new (window.AudioContext||window.webkitAudioContext)(); }catch(e){}
    const notes = [392,440,494,523,494,440,392,349,392,440,494,523,587,523,440,392];
    startDancing();
    startTalking(140);
    let t = 0;
    if(audioCtx){
      notes.forEach((freq,i)=>{
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0, audioCtx.currentTime + t);
        gain.gain.linearRampToValueAtTime(0.18, audioCtx.currentTime + t + 0.03);
        gain.gain.linearRampToValueAtTime(0, audioCtx.currentTime + t + 0.24);
        osc.connect(gain).connect(audioCtx.destination);
        osc.start(audioCtx.currentTime + t);
        osc.stop(audioCtx.currentTime + t + 0.26);
        t += 0.26;
      });
    }
    setTimeout(()=>{
      stopTalking(); stopDancing();
      speakBack(lyrics, {rate:1.05, pitch:1.4, statusMsg:'singing \u2026', dance:true});
    }, (audioCtx ? t*1000 : 0) + 200);
  }

  // ---------- REAL SONG PLAYBACK VIA YOUTUBE'S OWN PLAYER ----------
  // We never capture or reproduce the audio ourselves — YouTube's official
  // embedded player streams the actual licensed track. Mouth/dance sync to
  // the player's start/stop timing, not to the waveform (cross-origin audio
  // can't be read by the browser for security reasons), so it's rhythmic,
  // not phoneme-exact.
  let ytPlayer = null, ytReady = false;
  window.onYouTubeIframeAPIReady = function(){
    ytPlayer = new YT.Player('ytPlayerHost', {
      height: '1', width: '1',
      playerVars: { autoplay: 0, controls: 0 },
      events: {
        onReady: ()=>{ ytReady = true; },
        onStateChange: (e)=>{
          if(e.data === YT.PlayerState.PLAYING){
            startTalking(150); startDancing();
            setStatus('singing along \u2026','active');
          } else if(e.data === YT.PlayerState.ENDED || e.data === YT.PlayerState.PAUSED){
            stopTalking(); stopDancing();
            setStatus('click mic, then speak');
          }
        }
      }
    });
  };

  function findSongId(query){
    const q = query.toLowerCase();
    const keys = Object.keys(CONFIG.SONG_LIBRARY);
    for(const key of keys){
      if(q.includes(key.toLowerCase())) return CONFIG.SONG_LIBRARY[key].id;
    }
    return null;
  }

  const MOOD_WORDS = ['sad','happy','romantic','heartbreak','breakup','angry','chill','relaxing','party','energetic','emotional','love'];

  function findSongByMood(query){
    const q = query.toLowerCase();
    const mood = MOOD_WORDS.find(m => q.includes(m));
    if(!mood) return null;
    for(const key in CONFIG.SONG_LIBRARY){
      const entry = CONFIG.SONG_LIBRARY[key];
      if(entry.moods && entry.moods.includes(mood)) return { id: entry.id, mood };
    }
    return { id: null, mood }; // mood recognized but nothing in library tagged for it
  }

  // Plays a search IN Mochi's own embedded YouTube player — never a new
  // browser tab. Uses the IFrame Player API's "search" playlist type, which
  // finds and starts the best-matching real, licensed YouTube video for the
  // query, right inside the same hidden player used for library songs, so
  // skip/pause/volume/lip-sync all keep working exactly the same way.
  function playInPageSearch(query){
    if(!ytReady || !ytPlayer || typeof ytPlayer.loadPlaylist !== 'function'){
      setStatus('song player still loading, try again in a sec','error');
      return;
    }
    try{
      ytPlayer.loadPlaylist({ listType:'search', list: query + ' song', index:0 });
      if(ytPlayer.setVolume) ytPlayer.setVolume(masterVolume);
    }catch(err){
      console.error('in-page YouTube search failed:', err);
      speakBack(`I couldn't start "${query}" right now.`);
    }
  }

  function playRealSong(query){
    const cleaned = (query || '').trim();
    // 1) exact title/artist match in the library
    let id = findSongId(cleaned);
    if(id){
      startYtSong(id);
      return;
    }
    // 2) mood match, e.g. "play a sad song"
    const moodResult = findSongByMood(cleaned);
    if(moodResult){
      if(moodResult.id){
        startYtSong(moodResult.id);
        speakBack(`Here's a ${moodResult.mood} one for you.`, {dance:false});
      } else {
        speakBack(`Here's something ${moodResult.mood}.`, {dance:false, onEnd:()=>playInPageSearch(moodResult.mood + ' songs')});
      }
      return;
    }
    // 3) a specific request with no library/mood match — search and play it
    //    right here in Mochi's own player. No new browser tab opens for
    //    "play" anymore; everything happens on this page.
    const isGenericRequest = !cleaned || /^(a |some |)(music|songs?)$/i.test(cleaned);
    if(isGenericRequest){
      setStatus('nothing specific requested \u2014 humming a tune','active');
      singOriginalTune();
      return;
    }
    speakBack(`Playing "${cleaned}" now.`, {dance:false, onEnd:()=>playInPageSearch(cleaned)});
  }

  function startYtSong(id){
    if(!ytReady || !ytPlayer){
      setStatus('song player still loading, try again in a sec','error');
      return;
    }
    ytPlayer.loadVideoById(id);
    ytPlayer.playVideo();
    if(ytPlayer.setVolume) ytPlayer.setVolume(masterVolume);
  }

  // ---------- OPEN WEBSITES ----------
  const SITE_MAP = {
    youtube: 'https://www.youtube.com',
    google: 'https://www.google.com',
    gmail: 'https://mail.google.com',
    spotify: 'https://open.spotify.com',
    netflix: 'https://www.netflix.com',
    instagram: 'https://www.instagram.com',
    twitter: 'https://twitter.com',
    x: 'https://x.com',
    facebook: 'https://www.facebook.com',
    amazon: 'https://www.amazon.com',
    wikipedia: 'https://www.wikipedia.org',
    whatsapp: 'https://web.whatsapp.com'
  };
  function tryOpenSite(command){
    for(const key in SITE_MAP){
      if(command.includes(key)){
        const url = SITE_MAP[key];
        const win = window.open(url, '_blank');
        if(!win){
          transcriptText.innerHTML = `Pop-up blocked \u2014 <a href="${url}" target="_blank" style="color:var(--mint)">tap here to open ${key}</a>`;
        }
        speakBack(`Opening ${key} for you!`, {dance:false});
        return true;
      }
    }
    return false;
  }

  // ---------- SEARCH WITHIN A SITE ----------
  // Builds each site's real search-results URL and opens it in a new tab —
  // an actual live search, not a guess at the answer.
  const SEARCH_ENGINES = {
    google:    q => 'https://www.google.com/search?q=' + encodeURIComponent(q),
    youtube:   q => 'https://www.youtube.com/results?search_query=' + encodeURIComponent(q),
    amazon:    q => 'https://www.amazon.com/s?k=' + encodeURIComponent(q),
    wikipedia: q => 'https://en.wikipedia.org/w/index.php?search=' + encodeURIComponent(q),
    spotify:   q => 'https://open.spotify.com/search/' + encodeURIComponent(q),
    twitter:   q => 'https://twitter.com/search?q=' + encodeURIComponent(q),
    x:         q => 'https://x.com/search?q=' + encodeURIComponent(q),
    instagram: q => 'https://www.instagram.com/explore/search/keyword/?q=' + encodeURIComponent(q),
    bing:      q => 'https://www.bing.com/search?q=' + encodeURIComponent(q),
    maps:      q => 'https://www.google.com/maps/search/' + encodeURIComponent(q)
  };

  function trySearchSite(command){
    let engineKey, query;

    // "search <query> on/in <engine>"  /  "look up <query> on <engine>"  /  "find <query> on <engine>"
    let m = command.match(/(?:search|look up|find|google|youtube)\s+(?:for\s+)?(.+?)\s+(?:on|in)\s+(google|youtube|amazon|wikipedia|spotify|twitter|instagram|bing|maps|x)\b/i);
    if(m){ query = m[1].trim(); engineKey = m[2].toLowerCase(); }

    // "<engine> search <query>"  /  "search <engine> for <query>"
    if(!engineKey){
      m = command.match(/^(google|youtube|amazon|wikipedia|spotify|twitter|instagram|bing|maps|x)\s+(?:search|for)\s+(?:for\s+)?(.+)/i);
      if(m){ engineKey = m[1].toLowerCase(); query = m[2].trim(); }
    }

    // direct shortcut: "google virat kohli" / "youtube funny cats" (no "search"/"open" word)
    if(!engineKey){
      m = command.match(/^(google|youtube)\s+(.+)/i);
      if(m && !/^open\b/i.test(command)){ engineKey = m[1].toLowerCase(); query = m[2].trim(); }
    }

    // generic "search <query>" / "look up <query>" / "find <query>" with no site named -> Google
    if(!engineKey){
      m = command.match(/(?:search|look up|find)\s+(?:for\s+)?(.+)/i);
      if(m){ query = m[1].trim(); engineKey = 'google'; }
    }

    if(!engineKey || !query) return false;
    // strip a trailing site name the earlier patterns may have missed, e.g. "cats on youtube"
    query = query.replace(/\s+(?:on|in)\s+(google|youtube|amazon|wikipedia|spotify|twitter|instagram|bing|maps|x)$/i, '').trim();
    if(!query) return false;

    const buildUrl = SEARCH_ENGINES[engineKey];
    if(!buildUrl) return false;

    const url = buildUrl(query);
    const win = window.open(url, '_blank');
    if(!win){
      transcriptText.innerHTML = `Pop-up blocked \u2014 <a href="${url}" target="_blank" style="color:var(--mint)">tap here to search "${query}" on ${engineKey}</a>`;
    } else {
      transcriptText.textContent = `Searching "${query}" on ${engineKey}`;
    }
    speakBack(`Searching ${query} on ${engineKey}!`, {dance:false});
    return true;
  }

  // ---------- TOPIC BACKGROUND ----------
  // Whenever Mochi answers a factual "who/what is" question, we look the topic
  // up on Wikipedia (free, no API key) purely for its lead photo, then swap the
  // screen background to that photo + a one-line caption for ~5 seconds before
  // fading back to the normal Mochi scene.
  const TOPIC_BG_MS = 5000;
  let topicBgTimer = null;

  function pickTopicImage(data){
    return (data.originalimage && data.originalimage.source) ||
           (data.thumbnail && data.thumbnail.source) || null;
  }

  function showTopicBackground(title, caption, imageUrl){
    if(!imageUrl) return;
    clearTimeout(topicBgTimer);
    topicBgImgEl.src = imageUrl;
    topicBgTitleEl.textContent = title || '';
    topicBgQuoteEl.textContent = caption || '';
    // force reflow so the zoom-in transition restarts each time
    void topicBgEl.offsetWidth;
    topicBgEl.classList.add('show');
    topicBgTimer = setTimeout(hideTopicBackground, TOPIC_BG_MS);
  }

  function hideTopicBackground(){
    clearTimeout(topicBgTimer);
    topicBgEl.classList.remove('show');
  }
  topicBgEl.style.pointerEvents = 'none';
  topicBgEl.addEventListener('click', hideTopicBackground);

  // Cleans a spoken question down to a Wikipedia-searchable topic name.
  function extractTopic(question){
    return question
      .replace(/^(who is|who's|who was|what is|what's|what was|tell me about|when is|when was|where is)\s+/i, '')
      .replace(/\?$/,'')
      .trim();
  }

  // Looks the topic up on Wikipedia purely for its photo + a short caption
  // line ("saying") to show alongside it. Safe to call even when the answer
  // itself came from elsewhere (e.g. your own AI backend).
  async function revealTopicPhoto(question){
    const topic = extractTopic(question);
    if(!topic) return;
    try{
      const res = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(topic)}`);
      if(!res.ok) return;
      const data = await res.json();
      const img = pickTopicImage(data);
      if(!img) return;
      const caption = data.description || (data.extract ? data.extract.split('. ')[0] : '');
      showTopicBackground(data.title || topic, caption, img);
    }catch(err){ /* no image available — leave the normal scene as-is */ }
  }

  // ---------- TRANSLATION ----------
  // Free, no-key MyMemory API — good for short everyday phrases. For heavier
  // use, MyMemory rate-limits by IP; when that happens (or the request just
  // fails) we automatically retry with Google's public translate endpoint as
  // a second free fallback before giving up.
  const LANGUAGE_CODES = {
    bengali:'bn', bangla:'bn', hindi:'hi', spanish:'es', french:'fr', german:'de',
    japanese:'ja', chinese:'zh', korean:'ko', arabic:'ar', russian:'ru',
    portuguese:'pt', italian:'it', tamil:'ta', telugu:'te', marathi:'mr',
    gujarati:'gu', punjabi:'pa', urdu:'ur', kannada:'kn', malayalam:'ml',
    turkish:'tr', vietnamese:'vi', thai:'th', dutch:'nl', polish:'pl',
    greek:'el', hebrew:'he', indonesian:'id', swahili:'sw', nepali:'ne'
  };

  function parseTranslateCommand(t){
    // Strip a trailing period/question mark speech recognition sometimes adds,
    // and don't require "translate"/"say" to be the very first word, so
    // "hey mochi, translate I am happy to bengali" still matches.
    const cleaned = t.replace(/[.?!]+$/, '').trim();
    const m = cleaned.match(/(?:translate|say|how do you say)\s+(.+?)\s+(?:to|in)\s+([a-z]+)$/i);
    if(!m) return null;
    const lang = LANGUAGE_CODES[m[2].toLowerCase()];
    if(!lang) return null;
    return { text: m[1].trim(), langName: m[2].toLowerCase(), langCode: lang };
  }

  async function translateViaMyMemory(text, langCode){
    const res = await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=en|${langCode}`);
    const data = await res.json();
    const translated = data.responseData && data.responseData.translatedText;
    if(!translated || /MYMEMORY WARNING/i.test(translated)) throw new Error('MyMemory unavailable or quota reached');
    return translated;
  }

  // Unofficial but widely-used free Google Translate endpoint (the one
  // Google's own mobile web client calls) — a reliable no-key backup when
  // MyMemory is rate-limited. It can occasionally change or go down since
  // it's undocumented, which is exactly why it's the fallback, not primary.
  async function translateViaGoogle(text, langCode){
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=${langCode}&dt=t&q=${encodeURIComponent(text)}`;
    const res = await fetch(url);
    const data = await res.json();
    const translated = data && data[0] ? data[0].map(seg => seg[0]).join('') : null;
    if(!translated) throw new Error('Google translate returned nothing');
    return translated;
  }

  async function translateAndSpeak(text, langName, langCode){
    setStatus(`translating to ${langName} \u2026`, 'active');
    let translated;
    try{
      translated = await translateViaMyMemory(text, langCode);
    }catch(err1){
      try{
        translated = await translateViaGoogle(text, langCode);
      }catch(err2){
        console.error('both translation providers failed:', err1, err2);
        speakBack(`I couldn't translate that to ${langName} right now \u2014 both translation services are unreachable.`);
        return;
      }
    }
    try{
      transcriptText.textContent = `${text} \u2192 ${translated} (${langName})`;
      // Try to speak it in a voice that actually matches the target language.
      const voices = window.speechSynthesis.getVoices();
      const matchVoice = voices.find(v => v.lang && v.lang.toLowerCase().startsWith(langCode));
      const utter = new SpeechSynthesisUtterance(translated);
      utter.voice = matchVoice || selectedVoice;
      utter.lang = matchVoice ? matchVoice.lang : langCode;
      utter.pitch = 1.35;
      utter.volume = clamp(masterVolume / 100, 0, 1);
      utter.onstart = ()=>{ startTalking(); setStatus('speaking \u2026','active'); };
      utter.onend = ()=>{ stopTalking(); setStatus('click mic, then speak'); };
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(utter);
      if(!matchVoice){
        console.warn(`No installed voice for "${langName}" (${langCode}) — spoken with the default voice, so pronunciation may be off. Text translation itself is still correct.`);
      }
    }catch(err){
      speakBack(`I couldn't translate that to ${langName} right now.`);
    }
  }

  // ---------- LIVE NEWS TICKER ----------
  // Uses a free RSS-to-JSON proxy to read Google News' public RSS feed —
  // no API key needed, but the free proxy is rate-limited, so this is best
  // for personal/demo use. For production, get a free key at rss2json.com
  // (or any News API) and put it in CONFIG.NEWS_API_KEY.
  //
  // Display behaviour: headlines no longer scroll right-to-left. One
  // headline STANDS STILL on screen at a time, shown bigger and in a
  // rotating accent colour for readability, and Mochi automatically
  // advances to the next headline every 15 seconds.
  const newsTickerText = document.getElementById('newsTickerText');
  const newsTickerDots = document.getElementById('newsTickerDots');
  const NEWS_ADVANCE_MS = 15000;
  const NEWS_COLORS = ['#8fe3c7', '#ff8a72', '#ff6f91', '#ffd166', '#7fb8ff', '#c792ea'];

  let newsHeadlines = [];
  let newsIndex = 0;
  let newsAdvanceTimer = null;

  function renderNewsDots(){
    newsTickerDots.innerHTML = newsHeadlines
      .map((_, i) => `<span class="${i === newsIndex ? 'activeDot' : ''}"></span>`)
      .join('');
  }

  function showHeadline(i){
    if(!newsHeadlines.length) return;
    newsIndex = ((i % newsHeadlines.length) + newsHeadlines.length) % newsHeadlines.length;
    const color = NEWS_COLORS[newsIndex % NEWS_COLORS.length];
    newsTickerText.style.setProperty('--news-color', color);
    newsTickerText.textContent = newsHeadlines[newsIndex];
    // restart the fade-in animation so every new headline fades in cleanly
    newsTickerText.style.animation = 'none';
    void newsTickerText.offsetWidth;
    newsTickerText.style.animation = '';
    renderNewsDots();
  }

  function startNewsCycle(){
    clearInterval(newsAdvanceTimer);
    if(newsHeadlines.length < 2) return; // nothing to cycle through
    newsAdvanceTimer = setInterval(() => showHeadline(newsIndex + 1), NEWS_ADVANCE_MS);
  }

  async function refreshNews(){
    try{
      const proxy = 'https://api.rss2json.com/v1/api.json?rss_url=' +
        encodeURIComponent(CONFIG.NEWS_RSS_URL) +
        (CONFIG.NEWS_API_KEY ? `&api_key=${CONFIG.NEWS_API_KEY}` : '');
      const res = await fetch(proxy);
      const data = await res.json();
      if(data.status !== 'ok' || !data.items || !data.items.length) throw new Error('no items');
      newsHeadlines = data.items.slice(0, 10).map(i => i.title);
      newsIndex = 0;
      showHeadline(0);
      startNewsCycle();
    }catch(err){
      clearInterval(newsAdvanceTimer);
      newsHeadlines = [];
      newsTickerDots.innerHTML = '';
      newsTickerText.style.removeProperty('--news-color');
      newsTickerText.textContent = 'Live headlines unavailable right now \u2014 add CONFIG.NEWS_API_KEY for a more reliable feed.';
    }
  }
  refreshNews();
  setInterval(refreshNews, CONFIG.NEWS_REFRESH_MINUTES * 60 * 1000);

  // ---------- QUESTION ANSWERING ----------
  // Primary: your own backend (CONFIG.AI_BACKEND_URL) holding a real AI key.
  // Fallback: free Wikipedia summary API for factual "who/what is" questions.
  async function askAI(question){
    setStatus('thinking \u2026','active');
    if(CONFIG.AI_BACKEND_URL){
      try{
        const res = await fetch(CONFIG.AI_BACKEND_URL + '/api/ask', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: question })
        });
        const data = await res.json();
        const reply = data.reply || data.answer || "I couldn't get an answer that time.";
        speakBack(reply, {statusMsg:'answering \u2026'});
        revealTopicPhoto(question); // fire-and-forget: swaps in a relevant photo if Wikipedia has one
        return;
      }catch(err){
        console.error('AI backend error:', err);
        setStatus('backend unreachable, trying Wikipedia \u2026','error');
      }
    }
    await askWikipedia(question);
  }

  async function askWikipedia(question){
    const topic = question
      .replace(/^(who is|what is|what's|tell me about|who was|what are)\s+/i, '')
      .replace(/\?$/,'')
      .trim();
    if(!topic){ speakBack("I'm not sure what you're asking about."); return; }
    try{
      const res = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(topic)}`);
      if(!res.ok) throw new Error('not found');
      const data = await res.json();
      const extract = data.extract ? data.extract.split('. ').slice(0,2).join('. ') : null;
      if(extract){
        speakBack(extract, {statusMsg:'answering \u2026'});
        // Reuse this same lookup's photo instead of firing a second request.
        const img = pickTopicImage(data);
        const caption = data.description || data.extract.split('. ')[0];
        showTopicBackground(data.title || topic, caption, img);
      } else {
        speakBack(`I couldn't find anything about ${topic}.`);
      }
    }catch(err){
      speakBack(`I couldn't find anything about ${topic}. Try asking me differently!`);
    }
  }

  // ---------- JOKES (fetched live from a free public joke API) ----------
  async function tellJoke(){
    setStatus('thinking of a joke \u2026','active');
    try{
      const res = await fetch('https://icanhazdadjoke.com/', { headers: { 'Accept': 'application/json' } });
      const data = await res.json();
      speakBack(data.joke, {statusMsg:'telling a joke \u2026'});
    }catch(err){
      speakBack("Why don't cats play poker in the jungle? Too many cheetahs!");
    }
  }

  // ---------- EMAIL DRAFTING ----------
  // Opens the user's own mail client with a prefilled draft — the send tap
  // stays with the person. This is a hard, deliberate wall, not a missing
  // feature: no website can silently send email as you. If it could, any
  // site could spam or phish from your real address without your consent.
  // The only legitimate way to truly auto-send is your mail provider's own
  // OAuth-authorized API (e.g. Gmail API) running through a backend YOU
  // control and sign into once — see server-example.js for where that
  // would plug in. Absent that, this is the honest, working maximum.
  const EMAIL_RE = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i;

  async function draftEmail(instruction){
    // 1) a literal address was spoken, e.g. "email raj@gmail.com that I'm late"
    const addrMatch = instruction.match(EMAIL_RE);
    let toAddress = addrMatch ? addrMatch[0] : null;
    let topic;

    if(toAddress){
      topic = instruction
        .slice(instruction.indexOf(toAddress) + toAddress.length)
        .replace(/^\s*(?:saying|about|that|to say)?\s*/i, '')
        .trim();
    } else {
      // 2) fall back to a saved-contact name, e.g. "email raj that I'm late"
      const nameMatch = instruction.match(/email\s+(?:to\s+)?(\w+)\s*(?:saying|about|that)?\s*(.*)/i);
      if(!nameMatch){ speakBack("Tell me who to email — a name I have saved, or the address itself, like: email raj@gmail.com that I'll be late."); return; }
      const name = nameMatch[1].toLowerCase();
      const contact = CONFIG.CONTACTS[name];
      if(!contact || !contact.email){ speakBack(`I don't have an email saved for ${name}. Say the email address directly, like: email raj@gmail.com that I'll be late.`); return; }
      toAddress = contact.email;
      topic = nameMatch[2];
    }

    topic = topic || 'Hello';
    let subject = topic.slice(0,50) || 'Hello';
    let body = topic;
    if(CONFIG.AI_BACKEND_URL){
      try{
        setStatus('drafting the email \u2026','active');
        const res = await fetch(CONFIG.AI_BACKEND_URL + '/api/ask', {
          method:'POST', headers:{'Content-Type':'application/json'},
          body: JSON.stringify({ message: `Write a short, friendly email body (no subject line) about: ${topic}` })
        });
        const data = await res.json();
        if(data.reply) body = data.reply;
      }catch(e){ /* fall back to the plain topic text */ }
    }
    const mailto = `mailto:${encodeURIComponent(toAddress)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    window.open(mailto, '_blank');
    speakBack(`I've drafted an email to ${toAddress} \u2014 check your mail app to review and send it.`);
  }

  // ---------- CONTACTS ----------
  // The Contact Picker API is the ONLY standard way a web page can touch a
  // user's contacts, and it's opt-in EVERY time: it opens the phone's own
  // native contact picker UI and returns only the single contact the
  // person taps. There is no browser API — on any browser, for any site,
  // including this one — for silently searching or bulk-reading an entire
  // address book. That's intentional: it's the thing stopping every
  // website on earth from quietly exporting your contacts. Currently the
  // picker itself is supported on Chrome for Android only.
  //
  // So "call X" / "message X" work like this: if X is saved in
  // CONFIG.CONTACTS, Mochi acts immediately with no tap needed. Otherwise
  // she opens the native picker pre-focused so you just tap the right
  // person once — then calling/texting them happens automatically from
  // there, no typing a number.
  async function resolveContact(name){
    const saved = CONFIG.CONTACTS[name.toLowerCase()];
    if(saved) return { name, phone: saved.phone, email: saved.email, telegram: saved.telegram, instagram: saved.instagram, fromPicker:false };

    if(!('contacts' in navigator) || !('ContactsManager' in window)){
      speakBack(`I don't have ${name} saved, and this browser doesn't support the contact picker \u2014 that only works in Chrome on Android. Add them to CONTACTS in script.js instead.`);
      return null;
    }
    speakBack(`I don't have ${name} saved \u2014 pick them from your contacts.`, {dance:false});
    try{
      const picked = await navigator.contacts.select(['name','tel','email'], { multiple:false });
      if(!picked.length){ speakBack('No contact was selected.'); return null; }
      const c = picked[0];
      return {
        name: (c.name && c.name[0]) || name,
        phone: c.tel && c.tel[0],
        email: c.email && c.email[0],
        fromPicker: true
      };
    }catch(err){
      speakBack("I couldn't open your contacts.");
      return null;
    }
  }

  async function pickContact(){
    const c = await resolveContact('that contact');
    if(!c) return;
    speakBack(`${c.name}: ${c.phone || c.email || 'no number or email saved'}`);
  }

  // ---------- WHATSAPP / TELEGRAM / INSTAGRAM MESSAGE DRAFTING ----------
  // wa.me and t.me both support pre-filling the message text; the actual
  // tap on send always stays with the person — that's each platform's own
  // rule for the sender's own account, not something a page can skip.
  // Instagram has no equivalent "open this DM pre-filled" link, so for
  // Instagram Mochi can only open the DM thread itself.
  async function draftMessage(instruction, platform){
    const match = instruction.match(/(?:message|whatsapp|telegram|instagram|text)\s+(\w+)\s*(?:saying|that|to say)?\s*(.*)/i);
    if(!match){ speakBack(`Tell me who to message on ${platform} and what to say, like: message raj saying running late on ${platform}.`); return; }
    const name = match[1];
    const text = match[2] || 'Hi!';

    if(platform === 'telegram'){
      const saved = CONFIG.CONTACTS[name.toLowerCase()];
      if(!saved || !saved.telegram){
        speakBack(`Telegram needs a saved username \u2014 I don't have one for ${name}. Add "telegram" to their entry in CONTACTS.`);
        return;
      }
      window.open(`https://t.me/${saved.telegram}?text=${encodeURIComponent(text)}`, '_blank');
      speakBack(`Message to ${name} is ready in Telegram \u2014 just hit send.`);
      return;
    }
    if(platform === 'instagram'){
      const saved = CONFIG.CONTACTS[name.toLowerCase()];
      if(!saved || !saved.instagram){
        speakBack(`Instagram needs a saved username \u2014 I don't have one for ${name}. Add "instagram" to their entry in CONTACTS. Also note: Instagram doesn't support pre-filled DM text, so you'll still need to type the message yourself once the chat opens.`);
        return;
      }
      window.open(`https://ig.me/m/${saved.instagram}`, '_blank');
      speakBack(`Opened your Instagram DM with ${name} \u2014 Instagram doesn't let any app pre-type the message, so go ahead and send it.`);
      return;
    }

    // WhatsApp (default): works via a saved number OR the live contact picker.
    const c = await resolveContact(name);
    if(!c) return;
    if(!c.phone){ speakBack(`I don't have a phone number for ${c.name}.`); return; }
    const digits = c.phone.replace(/[^\d]/g,'');
    window.open(`https://wa.me/${digits}?text=${encodeURIComponent(text)}`, '_blank');
    speakBack(`Message to ${c.name} is ready in WhatsApp \u2014 just hit send.`);
  }

  // ---------- CALL (opens the phone dialer — cannot read call logs or dial automatically) ----------
  async function initiateCall(instruction){
    const match = instruction.match(/call\s+(\w+)/i);
    if(!match){ speakBack("Tell me who to call, like: call raj."); return; }
    const c = await resolveContact(match[1]);
    if(!c) return;
    if(!c.phone){ speakBack(`I don't have a phone number for ${c.name}.`); return; }
    window.open(`tel:${c.phone}`, '_self');
    speakBack(`Opening your dialer for ${c.name} \u2014 you'll need to tap call.`);
  }

  const COMPLIMENTS = ['good girl','good cat','cute','adorable','love you','well done','amazing','so cute','pretty','beautiful'];

  // ---------- CALENDAR (pure client-side, works for any year) ----------
  const calendarPanel = document.getElementById('calendarPanel');
  const calMonthYearEl = document.getElementById('calMonthYear');
  const calWeekdaysEl = document.getElementById('calWeekdays');
  const calGridEl = document.getElementById('calGrid');
  let calViewDate = new Date();

  const WEEKDAY_LABELS = ['Su','Mo','Tu','We','Th','Fr','Sa'];
  const MONTH_LABELS = ['January','February','March','April','May','June','July','August','September','October','November','December'];

  function renderCalendar(){
    calWeekdaysEl.innerHTML = WEEKDAY_LABELS.map(d=>`<div>${d}</div>`).join('');
    const year = calViewDate.getFullYear(), month = calViewDate.getMonth();
    calMonthYearEl.textContent = `${MONTH_LABELS[month]} ${year}`;
    const firstDow = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month+1, 0).getDate();
    const daysInPrevMonth = new Date(year, month, 0).getDate();
    const today = new Date();
    let cells = '';
    for(let i=firstDow-1;i>=0;i--){
      cells += `<div class="calDay otherMonth">${daysInPrevMonth-i}</div>`;
    }
    for(let d=1; d<=daysInMonth; d++){
      const isToday = d===today.getDate() && month===today.getMonth() && year===today.getFullYear();
      cells += `<div class="calDay${isToday?' today':''}">${d}</div>`;
    }
    const remainder = (7 - (cells.match(/calDay/g)||[]).length % 7) % 7;
    for(let d=1; d<=remainder; d++){
      cells += `<div class="calDay otherMonth">${d}</div>`;
    }
    calGridEl.innerHTML = cells;
  }
  function openCalendar(){ calViewDate = new Date(); renderCalendar(); calendarPanel.classList.add('open'); }
  function closeCalendar(){ calendarPanel.classList.remove('open'); }
  document.getElementById('calPrevMonth').addEventListener('click', ()=>{ calViewDate.setMonth(calViewDate.getMonth()-1); renderCalendar(); });
  document.getElementById('calNextMonth').addEventListener('click', ()=>{ calViewDate.setMonth(calViewDate.getMonth()+1); renderCalendar(); });
  document.getElementById('calPrevYear').addEventListener('click', ()=>{ calViewDate.setFullYear(calViewDate.getFullYear()-1); renderCalendar(); });
  document.getElementById('calNextYear').addEventListener('click', ()=>{ calViewDate.setFullYear(calViewDate.getFullYear()+1); renderCalendar(); });
  document.getElementById('calToday').addEventListener('click', ()=>{ calViewDate = new Date(); renderCalendar(); });
  document.getElementById('calClose').addEventListener('click', closeCalendar);
  document.getElementById('calBtn').addEventListener('click', ()=> calendarPanel.classList.contains('open') ? closeCalendar() : openCalendar());

  // ---------- AI CAMERA ----------
  // Live preview via getUserMedia (asks the browser's real camera permission
  // prompt every time — no silent access).
  //
  // If you deploy your own backend (CONFIG.AI_BACKEND_URL, see
  // server-example.js's /api/vision route) Mochi sends the photo there for a
  // full natural-language description from a real AI model.
  //
  // WITHOUT a backend, the camera still works: it falls back to two free,
  // fully in-browser, no-key models pulled from a CDN the first time you use
  // it — coco-ssd (object detection) and Tesseract.js (text/document OCR).
  const cameraPanel = document.getElementById('cameraPanel');
  const cameraVideo = document.getElementById('cameraVideo');
  const cameraCanvas = document.getElementById('cameraCanvas');
  const cameraShot = document.getElementById('cameraShot');
  const cameraResult = document.getElementById('cameraResult');
  let cameraStream = null;

  async function openCamera(){
    cameraPanel.classList.add('open');
    cameraResult.textContent = '';
    cameraShot.style.display = 'none';
    cameraVideo.style.display = 'block';
    if(!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia){
      cameraVideo.style.display = 'none';
      cameraResult.textContent = location.protocol === 'https:' || location.hostname === 'localhost'
        ? 'This browser doesn\u2019t support camera access.'
        : 'Camera access needs HTTPS (or localhost) \u2014 this page is being served over ' + location.protocol + '. You can still use "Analyze a Photo/File" to pick an image instead.';
      return;
    }
    try{
      cameraStream = await navigator.mediaDevices.getUserMedia({ video:{ facingMode:'environment' } });
      cameraVideo.srcObject = cameraStream;
    }catch(err){
      cameraVideo.style.display = 'none';
      if(err && err.name === 'NotAllowedError'){
        cameraResult.textContent = 'Camera permission was denied \u2014 allow camera access in your browser\u2019s site settings, then try again.';
      } else if(err && err.name === 'NotFoundError'){
        cameraResult.textContent = 'No camera was found on this device. You can still tap "Analyze a Photo/File" to pick an image instead.';
      } else {
        cameraResult.textContent = 'Could not start the camera (' + (err && err.message ? err.message : 'unknown error') + '). Try "Analyze a Photo/File" instead.';
      }
    }
  }
  function closeCamera(){
    cameraPanel.classList.remove('open');
    if(cameraStream){ cameraStream.getTracks().forEach(t=>t.stop()); cameraStream = null; }
  }

  // ---- lazy-load helper so the ~model libraries only download when the camera is actually used ----
  const scriptLoadCache = {};
  function loadScriptOnce(src){
    if(!scriptLoadCache[src]){
      scriptLoadCache[src] = new Promise((resolve, reject)=>{
        const s = document.createElement('script');
        s.src = src;
        s.onload = resolve;
        s.onerror = ()=>reject(new Error('failed to load ' + src));
        document.head.appendChild(s);
      });
    }
    return scriptLoadCache[src];
  }

  let cocoModel = null;
  async function getCocoModel(){
    if(cocoModel) return cocoModel;
    await loadScriptOnce('https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.20.0/dist/tf.min.js');
    await loadScriptOnce('https://cdn.jsdelivr.net/npm/@tensorflow-models/coco-ssd@2.2.3/dist/coco-ssd.min.js');
    cocoModel = await cocoSsd.load();
    return cocoModel;
  }
  async function ocrImage(dataUrl){
    await loadScriptOnce('https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js');
    const { data } = await Tesseract.recognize(dataUrl, 'eng');
    return (data && data.text ? data.text : '').trim();
  }

  // ---------- AI CAMERA \u2192 GOOGLE SEARCH ----------
  // A web page can't upload a locally-captured photo straight into Google's
  // reverse-image search (Google Lens needs a publicly hosted URL, not a
  // data: URL living only in this browser tab) — so instead, once Mochi has
  // identified what's IN the photo (an object she detected, or text she
  // read), she runs a real, live Google search for that subject and opens
  // it on Google's own site. This still gets the person from "photo" to
  // "more information about it" with one step, honestly.
  const camSearchBtn = document.getElementById('camSearchBtn');
  let lastCameraSearchQuery = '';

  function extractSearchQuery(analysisText){
    if(!analysisText) return '';
    // Prefer the clearest signal: text Mochi actually read off the photo.
    const ocrMatch = analysisText.match(/Text I could read:\s*"([^"]+)"/i);
    if(ocrMatch) return ocrMatch[1].split(/\s+/).slice(0,8).join(' ');
    // Otherwise use the top detected object, e.g. "I can see: laptop (92% sure), ..."
    const seenMatch = analysisText.match(/I can see:\s*([a-z0-9 ,'-]+?)\s*\(/i);
    if(seenMatch) return seenMatch[1].trim();
    // Fallback: whatever Mochi (or the backend AI) said, trimmed down.
    return analysisText.split(/\s+/).slice(0,8).join(' ').replace(/[.,!?]+$/,'');
  }

  function searchGoogleForTopic(query){
    if(!query) return;
    lastCameraSearchQuery = query;
    camSearchBtn.disabled = false;
    const url = 'https://www.google.com/search?q=' + encodeURIComponent(query);
    const win = window.open(url, '_blank');
    if(!win){
      cameraResult.innerHTML += `<br><a href="${url}" target="_blank" style="color:var(--mint)">Pop-up blocked \u2014 tap here to search "${query}" on Google</a>`;
    }
  }
  camSearchBtn.addEventListener('click', ()=>{
    if(lastCameraSearchQuery) searchGoogleForTopic(lastCameraSearchQuery);
  });

  async function analyzeImageLocally(dataUrl){
    cameraResult.textContent = 'Looking closely \u2026 (first use downloads a small free model, ~10\u201315s)';
    camSearchBtn.disabled = true;
    const parts = [];
    try{
      const model = await getCocoModel();
      const img = new Image();
      await new Promise((resolve,reject)=>{ img.onload = resolve; img.onerror = reject; img.src = dataUrl; });
      const predictions = await model.detect(img);
      const seen = predictions
        .filter(p => p.score > 0.5)
        .sort((a,b) => b.score - a.score)
        .slice(0,5)
        .map(p => `${p.class} (${Math.round(p.score*100)}% sure)`);
      if(seen.length) parts.push(`I can see: ${seen.join(', ')}.`);
    }catch(err){ console.error('object detection failed:', err); }

    try{
      const text = await ocrImage(dataUrl);
      if(text && text.length > 2) parts.push(`Text I could read: "${text.slice(0,400)}"`);
    }catch(err){ console.error('OCR failed:', err); }

    const reply = parts.length
      ? parts.join(' ')
      : "I looked closely but couldn't confidently identify anything in that photo \u2014 try better lighting or getting closer.";
    cameraResult.textContent = reply;
    speakBack(reply, { statusMsg:'describing what I see \u2026' });

    if(parts.length){
      const query = extractSearchQuery(reply);
      searchGoogleForTopic(query);
    }
  }

  async function analyzeImage(dataUrl, prompt){
    cameraResult.textContent = 'Analyzing \u2026';
    camSearchBtn.disabled = true;
    if(CONFIG.AI_BACKEND_URL){
      try{
        const res = await fetch(CONFIG.AI_BACKEND_URL + '/api/vision', {
          method:'POST', headers:{'Content-Type':'application/json'},
          body: JSON.stringify({ image: dataUrl, message: prompt || 'Describe what is in this image in detail, including any readable text (do an OCR-style read-out if it looks like a document).' })
        });
        const data = await res.json();
        const reply = data.reply || data.answer;
        if(reply){
          cameraResult.textContent = reply;
          speakBack(reply, { statusMsg:'describing what I see \u2026' });
          searchGoogleForTopic(extractSearchQuery(reply));
          return;
        }
        throw new Error('empty backend reply');
      }catch(err){
        console.error('backend vision call failed, using on-device analyzer instead:', err);
      }
    }
    await analyzeImageLocally(dataUrl);
  }
  document.getElementById('camCaptureBtn').addEventListener('click', ()=>{
    if(!cameraStream){ cameraResult.textContent = 'Camera is not active.'; return; }
    cameraCanvas.width = cameraVideo.videoWidth;
    cameraCanvas.height = cameraVideo.videoHeight;
    cameraCanvas.getContext('2d').drawImage(cameraVideo, 0, 0);
    const dataUrl = cameraCanvas.toDataURL('image/jpeg', 0.85);
    cameraShot.src = dataUrl;
    cameraShot.style.display = 'block';
    cameraVideo.style.display = 'none';
    analyzeImage(dataUrl, 'Describe what is in this photo in detail.');
  });
  document.getElementById('camUploadBtn').addEventListener('click', ()=> filePicker.click());
  document.getElementById('camBtn').addEventListener('click', ()=> cameraPanel.classList.contains('open') ? closeCamera() : openCamera());
  document.getElementById('camClose').addEventListener('click', closeCamera);

  // ---------- FILES / PHOTOS ----------
  // A web page cannot silently browse someone's photo library or file system —
  // browsers deliberately block that. This opens the OS's native file picker;
  // the user chooses exactly one file each time, same as attaching a file
  // anywhere else on the web. Whatever's picked also feeds the AI Camera analyzer.
  const filePicker = document.getElementById('filePicker');
  filePicker.addEventListener('change', ()=>{
    const file = filePicker.files[0];
    if(!file) return;
    const reader = new FileReader();
    reader.onload = ()=>{
      cameraPanel.classList.add('open');
      cameraVideo.style.display = 'none';
      if(cameraStream){ cameraStream.getTracks().forEach(t=>t.stop()); cameraStream = null; }
      if(file.type.startsWith('image/')){
        cameraShot.src = reader.result;
        cameraShot.style.display = 'block';
      } else {
        cameraShot.style.display = 'none';
      }
      analyzeImage(reader.result, file.type === 'application/pdf'
        ? 'This is a document. Read out and summarize its text content.'
        : 'Describe what is in this photo in detail.');
    };
    reader.readAsDataURL(file);
    filePicker.value = '';
  });

  // ---------- MUSIC PLAYBACK CONTROL (skip / stop / volume) ----------
  // Extends the existing YouTube player. There's no queue/playlist built in
  // (see playRealSong), so "skip" stops the current track rather than
  // advancing to a "next" song \u2014 ask for a new song by name to keep going.
  // IMPORTANT: these controls only affect audio playing inside Mochi's own
  // embedded player. If a song opened in a separate YouTube/Spotify browser
  // tab (which happens for anything not in CONFIG.SONG_LIBRARY or a mood
  // match), this page has no access to that tab's audio \u2014 that's a real
  // browser security boundary, not a bug. Control the volume from that tab
  // directly, or add the track to SONG_LIBRARY so Mochi plays it herself.
  function ytHasActiveTrack(){
    return !!(ytPlayer && ytReady && typeof ytPlayer.getPlayerState === 'function' && ytPlayer.getPlayerState() !== -1);
  }
  function musicSkip(){
    if(ytHasActiveTrack()) ytPlayer.stopVideo();
    window.speechSynthesis.cancel();
    stopTalking(); stopDancing();
    speakBack('Skipped! Tell me the next song whenever you want.');
  }
  function musicStop(){
    if(ytHasActiveTrack()) ytPlayer.stopVideo();
    window.speechSynthesis.cancel();
    stopTalking(); stopDancing();
    setStatus('click mic, then speak');
  }
  function musicPause(){
    if(ytHasActiveTrack()) ytPlayer.pauseVideo();
    else speakBack("Nothing's playing in Mochi's own player right now.");
  }
  function musicResume(){
    if(ytHasActiveTrack()) ytPlayer.playVideo();
    else speakBack("There's no paused track to resume \u2014 ask me to play something first.");
  }
  // "Volume up"/"volume down" now move ONE master level that this page
  // applies everywhere it makes sound: Mochi's spoken replies (see
  // speakBack) and whatever is playing in her embedded YouTube player.
  // This is the closest thing a web page can honestly do to "device
  // volume" — real hardware/system volume isn't reachable from here.
  function musicVolume(delta){
    masterVolume = clamp(masterVolume + delta, 0, 100);
    if(ytHasActiveTrack() && ytPlayer.setVolume) ytPlayer.setVolume(masterVolume);
    speakBack(`Volume ${delta>0?'up':'down'}. Now at ${masterVolume} percent.`);
  }
  // Spotify has no free/no-login API for actually starting playback from a
  // page, so there's no way to auto-play a specific track without the
  // person signing in. What we CAN do — and what's requested — is keep it
  // ON this page instead of a new browser tab: we embed Spotify's own
  // search widget inline. Spotify's embed still requires one tap inside the
  // widget to start audio (that's Spotify's own autoplay rule, not
  // something this page can bypass), but no new tab ever opens.
  const embedPanel = document.getElementById('embedPanel');
  const embedPanelBody = document.getElementById('embedPanelBody');
  const embedPanelTitle = document.getElementById('embedPanelTitle');

  function openSpotifySearch(query){
    embedPanelTitle.textContent = `Spotify \u2014 ${query}`;
    embedPanelBody.innerHTML = `
      <iframe src="https://open.spotify.com/embed/search/${encodeURIComponent(query)}"
              height="352" allow="encrypted-media; autoplay" loading="lazy"></iframe>
      <p>Tap the track above to start it \u2014 Spotify requires that first tap itself.</p>`;
    embedPanel.classList.add('open');
    speakBack(`Here's Spotify, right on this page \u2014 tap a track to play ${query}.`, {dance:false});
  }
  document.getElementById('embedClose').addEventListener('click', ()=> embedPanel.classList.remove('open'));

  // =====================================================================
  // DEVICE SETTINGS — battery, storage, flashlight, wifi/mobile data,
  // notifications, alarms, screen time, dark mode.
  //
  // HONESTY FIRST: a web page runs inside a sandbox specifically so that
  // no site can reach into your phone's radios or system settings without
  // you touching the Settings app yourself — that protection is exactly
  // what keeps a random website from silently turning off your WiFi or
  // disabling your notifications. So below, each item is either:
  //   (a) a REAL browser API Mochi genuinely uses (battery %, storage,
  //       flashlight, her own dark theme), or
  //   (b) for things no browser API can touch (WiFi/mobile data radios,
  //       system notification toggles, real alarms while this tab is
  //       closed), the closest honest thing: opening the exact native
  //       Settings screen (Android only, via intent: links) so you flip
  //       it yourself in one tap instead of hunting through menus.
  // =====================================================================
  const settingsPanel = document.getElementById('settingsPanel');
  const settingsBody = document.getElementById('settingsBody');
  function openSettingsPanel(){ settingsPanel.classList.add('open'); renderSettingsPanel(); }
  document.getElementById('settingsClose').addEventListener('click', ()=> settingsPanel.classList.remove('open'));
  document.getElementById('settingsBtn').addEventListener('click', ()=> settingsPanel.classList.contains('open') ? settingsPanel.classList.remove('open') : openSettingsPanel());

  const isAndroidChrome = /Android/i.test(navigator.userAgent) && /Chrome/i.test(navigator.userAgent);
  function openAndroidSettings(action){
    if(!isAndroidChrome){
      speakBack("Opening a device settings screen directly only works on Chrome for Android \u2014 on other devices you'll need to open Settings yourself.");
      return;
    }
    location.href = `intent:#Intent;action=android.settings.${action};end`;
  }

  // ---- BATTERY (real API — Chrome/Android; unsupported elsewhere) ----
  async function batteryStatus(){
    if(!navigator.getBattery){
      speakBack("This browser doesn't expose battery info \u2014 that's a Chrome/Android-only API.");
      return;
    }
    try{
      const batt = await navigator.getBattery();
      const pct = Math.round(batt.level * 100);
      speakBack(`Battery is at ${pct} percent${batt.charging ? ', and charging' : ''}.`);
    }catch(err){
      speakBack("I couldn't read the battery level.");
    }
  }

  // ---- STORAGE (real API — this is THIS APP/BROWSER's storage quota &
  //      usage, the only storage figure any web page is allowed to see;
  //      total device storage isn't exposed to web pages at all) ----
  async function storageStatus(){
    if(!navigator.storage || !navigator.storage.estimate){
      speakBack("This browser doesn't support checking storage.");
      return;
    }
    try{
      const est = await navigator.storage.estimate();
      const usedMB = (est.usage / (1024*1024)).toFixed(1);
      const quotaMB = (est.quota / (1024*1024)).toFixed(0);
      speakBack(`This app is using about ${usedMB} megabytes, out of roughly ${quotaMB} megabytes this browser allows it. That's not your total device storage \u2014 no website can see that.`);
    }catch(err){
      speakBack("I couldn't check storage right now.");
    }
  }

  // ---- SCREEN TIME (real, but scoped to THIS TAB only — there's no web
  //      API for total device screen time; that lives in Digital
  //      Wellbeing/Screen Time, which apps can't query) ----
  const sessionStart = Date.now();
  function screenTimeStatus(){
    const mins = Math.round((Date.now() - sessionStart) / 60000);
    speakBack(mins < 1
      ? "You've been here less than a minute."
      : `You've had Mochi open for about ${mins} minute${mins===1?'':'s'} this session. I can only see time in this app, not your total device screen time.`);
  }

  // ---- FLASHLIGHT / TORCH (real — Android Chrome camera "torch" constraint) ----
  let torchStream = null, torchOn = false;
  async function setFlashlight(on){
    if(!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia){
      speakBack("This browser doesn't support camera/flashlight access.");
      return;
    }
    try{
      if(on && !torchStream){
        torchStream = await navigator.mediaDevices.getUserMedia({ video:{ facingMode:'environment' } });
      }
      if(!torchStream){ speakBack('Flashlight is already off.'); return; }
      const track = torchStream.getVideoTracks()[0];
      const caps = track.getCapabilities ? track.getCapabilities() : {};
      if(!caps.torch){
        speakBack("This device's camera doesn't expose flashlight control to the browser.");
        track.stop(); torchStream = null;
        return;
      }
      await track.applyConstraints({ advanced:[{ torch:on }] });
      torchOn = on;
      speakBack(`Flashlight ${on ? 'on' : 'off'}.`);
      if(!on){ track.stop(); torchStream = null; }
      renderSettingsPanel();
    }catch(err){
      speakBack("I couldn't control the flashlight \u2014 camera permission may have been denied.");
    }
  }

  // ---- WIFI / MOBILE DATA — genuinely impossible to silently toggle from
  //      any web page on any browser (no such API exists, deliberately).
  //      Best honest option: jump straight to the right native settings
  //      screen so you flip it yourself in one tap. ----
  function wifiSettings(){
    speakBack("I can't switch WiFi on or off myself \u2014 no browser allows that. Opening WiFi settings for you.");
    openAndroidSettings('WIFI_SETTINGS');
  }
  function mobileDataSettings(){
    speakBack("I can't switch mobile data on or off myself \u2014 no browser allows that. Opening network settings for you.");
    openAndroidSettings('WIRELESS_SETTINGS');
  }

  // ---- NOTIFICATIONS — a page can only control notifications FROM ITSELF
  //      (via the standard Notification permission), not your phone's
  //      global notification settings for other apps. ----
  let mochiNotificationsEnabled = false;
  async function notificationsOn(){
    if(!('Notification' in window)){ speakBack("This browser doesn't support notifications."); return; }
    const perm = await Notification.requestPermission();
    mochiNotificationsEnabled = perm === 'granted';
    speakBack(mochiNotificationsEnabled
      ? "Notifications from Mochi are on. I can only control notifications from this app itself, not your phone's overall notification settings."
      : "Notifications were blocked \u2014 you can allow them in this site's browser settings.");
    renderSettingsPanel();
  }
  function notificationsOff(){
    mochiNotificationsEnabled = false;
    speakBack("Notifications from Mochi are off.");
    renderSettingsPanel();
  }

  // ---- ALARM — real Android AlarmClock intent opens the Clock app's
  //      "set alarm" screen pre-filled with the time (still needs your
  //      final tap to confirm, which is the Clock app's own rule, not a
  //      limitation Mochi imposes). No web API can create a true system
  //      alarm that fires with the browser closed. ----
  function parseAlarmCommand(t){
    const m = t.match(/alarm\s*(?:for|at)?\s*(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/i);
    if(!m) return null;
    let hour = parseInt(m[1], 10);
    const minute = m[2] ? parseInt(m[2], 10) : 0;
    const ampm = m[3] ? m[3].toLowerCase() : null;
    if(ampm === 'pm' && hour < 12) hour += 12;
    if(ampm === 'am' && hour === 12) hour = 0;
    return { hour, minute };
  }
  function setAlarm(hour, minute){
    const label = `${String(hour).padStart(2,'0')}:${String(minute).padStart(2,'0')}`;
    if(isAndroidChrome){
      location.href = `intent:#Intent;action=android.intent.action.SET_ALARM;` +
        `i.android.intent.extra.alarm.HOUR=${hour};` +
        `i.android.intent.extra.alarm.MINUTES=${minute};` +
        `S.android.intent.extra.alarm.MESSAGE=Mochi;` +
        `B.android.intent.extra.alarm.SKIP_UI=false;end`;
      speakBack(`Opening your Clock app to confirm an alarm for ${label}.`);
    } else {
      speakBack(`I can only hand this to your phone's own alarm app on Chrome for Android. On this device, please set ${label} in your Clock app yourself.`);
    }
  }

  // ---- DARK MODE — real, app-level: Mochi's own theme, not the OS-wide
  //      system dark mode (no web page can flip that; it can only read it
  //      via prefers-color-scheme and follow along, or override itself). ----
  function setDarkMode(on){
    document.body.classList.toggle('mochiDark', on);
    speakBack(`Dark mode ${on ? 'on' : 'off'}.`);
    renderSettingsPanel();
  }

  async function renderSettingsPanel(){
    let batteryLine = 'unavailable';
    if(navigator.getBattery){
      try{ const b = await navigator.getBattery(); batteryLine = `${Math.round(b.level*100)}%${b.charging?' (charging)':''}`; }catch(e){}
    }
    settingsBody.innerHTML = `
      <div class="settingsRow"><span>Battery</span><b>${batteryLine}</b></div>
      <div class="settingsRow"><span>Flashlight</span><b>${torchOn ? 'On' : 'Off'}</b></div>
      <div class="settingsRow"><span>Mochi notifications</span><b>${mochiNotificationsEnabled ? 'On' : 'Off'}</b></div>
      <div class="settingsRow"><span>Dark mode</span><b>${document.body.classList.contains('mochiDark') ? 'On' : 'Off'}</b></div>
      <div class="settingsRow"><span>Master volume</span><b>${masterVolume}%</b></div>
      <div class="settingsHint">Try saying: "battery percent", "storage", "screen time", "flashlight on/off", "wifi settings", "mobile data settings", "notifications on/off", "dark mode on/off", "set alarm for 7:30 am".</div>
    `;
  }

  // ---------- BRIGHTNESS (simulated) ----------
  // Browsers cannot control a device's real hardware backlight — no such API
  // exists for web pages. This dims/brightens the app's own display instead,
  // which is the closest safe equivalent.
  const brightnessOverlay = document.getElementById('brightnessOverlay');
  let brightnessDim = 0; // 0 = normal, up to 0.6 = darkest
  function adjustBrightness(delta){
    brightnessDim = clamp(brightnessDim - delta, 0, 0.6);
    brightnessOverlay.style.opacity = brightnessDim;
    speakBack(delta > 0 ? 'Brightening up.' : 'Dimming down.');
  }

  // ---------- DIRECTIONS / NAVIGATION (in-app map, voice-guided) ----------
  // "directions from X to Y" opens a REAL Google Maps route, embedded right
  // on this page — never a new tab for this one, since the whole point is
  // seeing the map without leaving Mochi.
  //   WITHOUT CONFIG.GOOGLE_MAPS_API_KEY: uses Google's free, no-key
  //   "output=embed" map trick. It shows the real route, but Google
  //   doesn't hand a no-key page the individual turn-by-turn steps, so the
  //   voice guide can only speak a short summary.
  //   WITH a key (Maps JavaScript API enabled): Mochi renders the actual
  //   route with DirectionsService/DirectionsRenderer AND reads out each
  //   turn-by-turn step, one at a time, as real voice-guided navigation.
  const directionsPanel = document.getElementById('directionsPanel');
  const directionsBody = document.getElementById('directionsBody');
  const directionsTitle = document.getElementById('directionsTitle');
  document.getElementById('directionsClose').addEventListener('click', ()=> directionsPanel.classList.remove('open'));

  let mapsApiLoadPromise = null;
  function loadGoogleMapsApi(){
    if(mapsApiLoadPromise) return mapsApiLoadPromise;
    mapsApiLoadPromise = new Promise((resolve, reject)=>{
      window.__mochiMapsReady = resolve;
      const s = document.createElement('script');
      s.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(CONFIG.GOOGLE_MAPS_API_KEY)}&callback=__mochiMapsReady`;
      s.onerror = reject;
      document.head.appendChild(s);
    });
    return mapsApiLoadPromise;
  }

  function parseDirectionsCommand(t){
    const m = t.match(/(?:directions?|navigate|route|way|drive|go)\s*(?:me)?\s*from\s+(.+?)\s+to\s+(.+)/i)
           || t.match(/(?:directions?|navigate|route)\s+to\s+(.+?)\s+from\s+(.+)/i);
    if(!m) return null;
    return { from: m[1].trim(), to: m[2].trim() };
  }

  async function speakStepsOneByOne(steps, i){
    if(i >= steps.length){ speakBack("You've reached your destination."); return; }
    const plain = steps[i].instructions.replace(/<[^>]+>/g, ' ').replace(/\s+/g,' ').trim();
    speakBack(`Step ${i+1}: ${plain}`, { statusMsg:'voice guide \u2026', onEnd: ()=> speakStepsOneByOne(steps, i+1) });
  }

  async function openDirectionsEmbedded(from, to){
    directionsTitle.textContent = `${from} \u2192 ${to}`;
    directionsPanel.classList.add('open');

    if(CONFIG.GOOGLE_MAPS_API_KEY){
      directionsBody.innerHTML = `<div id="mapsJsHost"></div><div id="stepsList"></div>`;
      try{
        await loadGoogleMapsApi();
        const host = document.getElementById('mapsJsHost');
        const map = new google.maps.Map(host, { zoom: 12, center: { lat: 20, lng: 0 } });
        const renderer = new google.maps.DirectionsRenderer({ map });
        const service = new google.maps.DirectionsService();
        service.route({ origin: from, destination: to, travelMode: google.maps.TravelMode.DRIVING }, (result, status)=>{
          if(status !== 'OK'){
            directionsBody.innerHTML = `<p>Couldn't calculate that route (${status}). Check the place names and try again.</p>`;
            speakBack("I couldn't calculate that route \u2014 try more specific place names.");
            return;
          }
          renderer.setDirections(result);
          const leg = result.routes[0].legs[0];
          document.getElementById('stepsList').innerHTML =
            `<p class="dirSummary">${leg.distance.text} \u00b7 about ${leg.duration.text}</p>` +
            leg.steps.map((s,i)=>`<div class="dirStep">${i+1}. ${s.instructions.replace(/<[^>]+>/g,' ')}</div>`).join('');
          speakBack(`Best route found: ${leg.distance.text}, about ${leg.duration.text}. Starting voice guide.`, {
            statusMsg:'navigating \u2026',
            onEnd: ()=> speakStepsOneByOne(leg.steps, 0)
          });
        });
      }catch(err){
        directionsBody.innerHTML = `<p>Map failed to load. Falling back to the basic embed.</p>`;
        openDirectionsKeyless(from, to);
      }
      return;
    }
    openDirectionsKeyless(from, to);
  }

  function openDirectionsKeyless(from, to){
    const embedUrl = `https://www.google.com/maps?saddr=${encodeURIComponent(from)}&daddr=${encodeURIComponent(to)}&output=embed`;
    const fullUrl = `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(from)}&destination=${encodeURIComponent(to)}`;
    directionsBody.innerHTML = `
      <iframe src="${embedUrl}" loading="lazy" allowfullscreen></iframe>
      <p class="dirSummary">For live turn-by-turn steps and voice guidance, add a free CONFIG.GOOGLE_MAPS_API_KEY in script.js.
      <a href="${fullUrl}" target="_blank" rel="noopener" style="color:var(--mint)">Open full directions in Google Maps</a></p>`;
    speakBack(`Here's the best route from ${from} to ${to}, right on this page.`, { statusMsg:'navigating \u2026' });
  }

  // ---------- EMERGENCY / "HELP" ----------
  // Saying "help" (or "emergency"/"sos") immediately opens Google Maps,
  // right on this page, for three searches near the person: hospitals,
  // police stations, and ambulance services — one tab each. Browsers commonly
  // block more than one auto-opened tab per user action, so every link is
  // ALSO shown in an on-page panel the person can tap directly, and Mochi
  // never blocks on any of this — it fires immediately.
  const emergencyPanel = document.getElementById('emergencyPanel');
  const emergencyStatus = document.getElementById('emergencyStatus');
  const emergencyLinks = document.getElementById('emergencyLinks');

  function mapsSearchUrl(query, coords){
    const q = encodeURIComponent(query);
    // Anchoring the URL at the person's own coordinates biases Google Maps'
    // results toward what's actually nearby, instead of a generic search.
    return coords
      ? `https://www.google.com/maps/search/${q}/@${coords.lat},${coords.lon},15z`
      : `https://www.google.com/maps/search/${q}`;
  }

  function triggerEmergencyHelp(){
    const searches = [
      { label: 'Nearest Hospital',        query: 'hospital' },
      { label: 'Nearest Police Station',  query: 'police station' },
      { label: 'Nearest Ambulance',       query: 'ambulance service' }
    ];
    const links = searches.map(s => ({ ...s, url: mapsSearchUrl(s.query, userCoords) }));

    let openedCount = 0;
    links.forEach(l => { if(window.open(l.url, '_blank')) openedCount++; });

    emergencyStatus.textContent = userCoords
      ? 'Opening Google Maps for nearby hospitals, police stations, and ambulance services.'
      : "Opening Google Maps \u2014 turn on location for results nearer to you.";
    emergencyLinks.innerHTML = links
      .map(l => `<a href="${l.url}" target="_blank" rel="noopener">${l.label}</a>`)
      .join('');
    emergencyPanel.classList.add('open');

    speakBack(
      openedCount === links.length
        ? "I've opened maps to the nearest hospital, police station, and ambulance service."
        : "I've pulled up nearby hospitals, police stations, and ambulance services \u2014 tap the buttons on screen since your browser blocked some tabs from opening automatically.",
      { statusMsg:'help is on the way \u2026' }
    );
  }
  document.getElementById('emergencyClose').addEventListener('click', ()=> emergencyPanel.classList.remove('open'));

  // ---------- COMMAND ROUTER ----------
  function handleHeardText(text){
    const t = text.toLowerCase();

    // Checked FIRST and fires immediately: "help", "emergency", "sos".
    // Deliberately excludes phrases like "help me email/message/search/call"
    // so ordinary requests that happen to contain "help" aren't hijacked.
    const isEmergency = t.includes('emergency') || /\bsos\b/.test(t) ||
      (/\bhelp\b/.test(t) && !/(email|whatsapp|message|text|call|search|look up|find|contact)/.test(t));
    if(isEmergency){
      triggerEmergencyHelp();
      return;
    }

    const translateReq = parseTranslateCommand(t);
    if(translateReq){
      translateAndSpeak(translateReq.text, translateReq.langName, translateReq.langCode);
      return;
    }

    // ---- Directions / navigation ----
    const dirReq = parseDirectionsCommand(t);
    if(dirReq){
      openDirectionsEmbedded(dirReq.from, dirReq.to);
      return;
    }

    // ---- Device settings ----
    if(t.includes('battery')){ batteryStatus(); return; }
    if(t.includes('storage')){ storageStatus(); return; }
    if(t.includes('screen time')){ screenTimeStatus(); return; }
    if(t.includes('flashlight') || t.includes('torch')){
      setFlashlight(!/\boff\b/.test(t));
      return;
    }
    if(t.includes('wifi') || t.includes('wi-fi')){ wifiSettings(); return; }
    if((t.includes('mobile data') || t.includes('cellular data') || (t.includes('data') && (t.includes(' on')||t.includes(' off'))))){
      mobileDataSettings(); return;
    }
    if(t.includes('notification')){
      /\boff\b/.test(t) ? notificationsOff() : notificationsOn();
      return;
    }
    if(t.includes('dark mode') || t.includes('night mode')){
      setDarkMode(!/\boff\b/.test(t));
      return;
    }
    if(t.includes('alarm')){
      const a = parseAlarmCommand(t);
      if(a){ setAlarm(a.hour, a.minute); }
      else { speakBack("Tell me a time, like: set alarm for 7:30 am."); }
      return;
    }
    if(t.includes('device setting') || t.includes('open settings')){
      openSettingsPanel();
      return;
    }

    // ---- Incoming calls: explained honestly rather than faked. No web
    // page on any browser can see or control real phone calls — that
    // needs native OS telephony permissions (Android's CallScreeningService
    // or iOS CallKit) that only an installed native app can hold, exactly
    // so random websites can't listen in on or answer your calls. ----
    if(/\b(answer|receive|pick up|decline|reject|skip)\b.*\bcall\b/.test(t) || /\bcall\b.*\b(ringing|incoming)\b/.test(t)){
      speakBack("I can't see or control real incoming phone calls \u2014 no website can. That needs a native phone app with telephony permissions, which is a very deliberate wall so random sites can't answer or screen your calls. I can still dial out for you though, just say: call someone's name.");
      return;
    }

    if(t.includes('skip') && (t.includes('music')||t.includes('song')||t.includes('track')||t==='skip')){
      musicSkip(); return;
    }
    if(t.includes('stop') && (t.includes('music')||t.includes('song'))){
      musicStop(); return;
    }
    if(t.includes('pause') && (t.includes('music')||t.includes('song'))){
      musicPause(); return;
    }
    if((t.includes('resume')||t.includes('continue')) && (t.includes('music')||t.includes('song'))){
      musicResume(); return;
    }
    if(t.includes('volume up') || t.includes('increase volume') || t.includes('volume increase')){
      musicVolume(20); return;
    }
    if(t.includes('volume down') || t.includes('decrease volume') || t.includes('volume decrease') || t.includes('lower volume')){
      musicVolume(-20); return;
    }
    if(t.includes('brightness up') || t.includes('increase brightness') || t.includes('brighten')){
      adjustBrightness(0.15); return;
    }
    if(t.includes('brightness down') || t.includes('decrease brightness') || t.includes('dim')){
      adjustBrightness(-0.15); return;
    }
    if(t.includes('spotify')){
      const q = t.replace(/.*spotify\s*/,'').replace(/^(play|search|open)\s*/,'').trim();
      openSpotifySearch(q || 'music');
      return;
    }

    if(t.includes('camera') || t.includes('scan this') || t.includes('scan the') ||
       (t.includes('analy') && (t.includes('photo')||t.includes('picture')||t.includes('document')))){
      openCamera();
      speakBack("Camera's open \u2014 tap Capture & Analyze when you're ready.");
      return;
    }
    if(t.includes('calendar')){
      openCalendar();
      return;
    }
    if(t.includes('contact')){
      pickContact();
      return;
    }
    if((t.includes('check') || t.includes('read')) && (t.includes('email') || t.includes('inbox') || t.includes('note'))){
      speakBack("Reading your inbox or notes needs a real, secure sign-in to that account first \u2014 that's not something a web page can do quietly, on purpose. I can help you set up that connection if you'd like.");
      return;
    }
    if(t.includes('photo') || t.includes('my file') || t.includes('open a file') || t.includes('pick a file')){
      filePicker.click();
      return;
    }

    if(t.includes('sing')){
      const afterSing = t.split('sing').slice(1).join('sing').trim();
      playRealSong(afterSing || t);
      return;
    }
    if(/\bplay\b/.test(t) && !/\bdisplay\b/.test(t)){
      const afterPlay = t.replace(/^.*\bplay\b\s*/, '').trim();
      playRealSong(afterPlay);
      return;
    }
    if(t.includes('dance')){
      danceFor(4000);
      speakBack("Let's dance!", {dance:true});
      return;
    }
    if(t.includes('joke')){
      tellJoke();
      return;
    }
    if(t.includes('temperature') || t.includes('weather') || t.includes('how hot') || t.includes('how cold')){
      speakBack(spokenWeather());
      return;
    }
    if((t.includes('time') && !t.includes('sometime') && !t.includes('this time') && !t.includes('every time')) || t.includes('what time')){
      speakBack(`It's ${spokenTime()}.`);
      return;
    }
    if(t.includes('email')){
      draftEmail(t);
      return;
    }
    if((t.includes('message') || t.includes('text')) && t.includes('telegram')){
      draftMessage(t, 'telegram');
      return;
    }
    if((t.includes('message') || t.includes('text')) && t.includes('instagram')){
      draftMessage(t, 'instagram');
      return;
    }
    if((t.includes('message') || t.includes('text')) && (t.includes('whatsapp') || !/telegram|instagram/.test(t))){
      draftMessage(t, 'whatsapp');
      return;
    }
    if(t.startsWith('call ') || t.includes(' call ')){
      initiateCall(t);
      return;
    }
    if(t.includes('search') || t.includes('look up') || t.startsWith('find ') ||
       /^(google|youtube)\s+\S/.test(t)){
      if(trySearchSite(t)) return;
    }
    if(t.startsWith('open ') || (t.includes('open') && Object.keys(SITE_MAP).some(k=>t.includes(k)))){
      if(tryOpenSite(t)) return;
    }
    if(COMPLIMENTS.some(c=>t.includes(c))){
      danceFor(2500);
      speakBack("Aww, thank you! *purrs*", {dance:true});
      return;
    }
    if(/^(who|what|when|where|why|how|is|are|does|do)\b.*\?*$/.test(t) || t.includes('tell me about')){
      askAI(text);
      return;
    }
    // default: repeat exactly what was heard
    speakBack(text);
  }

  // ---------- SPEECH INPUT (mic) ----------
  const micBtn = document.getElementById('micBtn');
  const singBtn = document.getElementById('singBtn');
  const danceBtn = document.getElementById('danceBtn');
  const statusEl = document.getElementById('status');
  const transcriptText = document.getElementById('transcriptText');

  function setStatus(msg, mode){ statusEl.textContent=msg; statusEl.className=mode||''; }

  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  let recognition=null, listening=false;

  if(!SpeechRecognition){
    setStatus('mic input not supported in this browser \u2014 try Chrome','error');
    micBtn.disabled = true; micBtn.style.opacity = 0.4; micBtn.style.cursor='not-allowed';
  } else {
    recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'en-US';

    recognition.onstart = ()=>{ listening=true; micBtn.classList.add('listening'); setStatus('listening \u2026','active'); };
    recognition.onresult = (event)=>{
      const heard = event.results[0][0].transcript;
      transcriptText.textContent = heard;
      handleHeardText(heard);
    };
    recognition.onerror = (event)=>{ setStatus('mic error: '+event.error,'error'); };
    recognition.onend = ()=>{
      listening=false; micBtn.classList.remove('listening');
      if(statusEl.textContent === 'listening \u2026') setStatus('click mic, then speak');
    };

    micBtn.addEventListener('click', ()=>{
      if(listening){ recognition.stop(); return; }
      try{ window.speechSynthesis.cancel(); hideTopicBackground(); recognition.start(); }
      catch(err){ setStatus('could not start mic','error'); }
    });
  }

  // ---------- BUTTONS (reliable, no speech recognition needed) ----------
  singBtn.addEventListener('click', ()=>{ playRealSong(''); });
  danceBtn.addEventListener('click', ()=>{ danceFor(4000); speakBack("Let's dance!", {dance:true}); });

  // ---------- SELF-INTRODUCTION ON OPEN ----------
  // Mochi greets you as soon as the app opens. Most browsers only allow
  // speechSynthesis to actually make sound after a user gesture on the page,
  // so we try immediately, and if that's blocked we say it on the very
  // first tap/click/keypress anywhere in the app instead.
  const INTRO_LINE = "Hi, I'm Mochi, your AI cat! I can search the web, tell jokes, sing, dance, and more \u2014 just tap the mic and talk to me. How can I help you today?";
  let introSpoken = false;
  function playIntro(){
    if(introSpoken) return;
    introSpoken = true;
    danceFor(2500);
    speakBack(INTRO_LINE, {statusMsg:'saying hello \u2026', dance:true});
  }
  // Show the greeting as text right away.
  transcriptText.textContent = INTRO_LINE;
  window.addEventListener('load', ()=>{
    // Try to speak immediately (works in browsers that allow it).
    setTimeout(playIntro, 700);
  });
  // Most mobile/desktop browsers block autoplay speech until a user
  // gesture, so also speak on the very first tap/click/keypress if the
  // load-time attempt above was silently blocked.
  ['pointerdown','keydown'].forEach(evt=>{
    document.addEventListener(evt, function firstGesture(){
      playIntro();
    }, { once:true });
  });

})();