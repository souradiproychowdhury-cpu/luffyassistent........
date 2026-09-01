<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Mochi</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
<link rel="stylesheet" href="style.css">
</head>
<body>

<div id="wrap">
  <div id="floorShadowGradient"></div>

  <!-- Topic background: swaps in a relevant photo + caption for ~5s whenever
       Mochi answers a factual "who/what is" question, then fades back. -->
  <div id="topicBg" aria-hidden="true">
    <img id="topicBgImg" alt="">
    <div id="topicBgOverlay"></div>
    <div id="topicBgCaption">
      <div id="topicBgTitle"></div>
      <div id="topicBgQuote"></div>
    </div>
  </div>

  <div id="hud">
    <div>
      <div id="eyebrow">Companion Rig &middot; 03</div>
      <div id="title">Mochi</div>
    </div>
    <div id="hint">drag Mochi anywhere &middot; tap mic and talk<br>try: "translate I am happy to bengali", "play believer", "play on spotify", "volume up", "brightness down", "help", "open camera", "open calendar"</div>
  </div>

  <!-- Live headlines strip — refreshes on a timer. Shows ONE headline at a
       time, standing still (no scrolling marquee), and advances to the next
       headline automatically every 15 seconds with a colour change so it's
       easy to read. -->
  <div id="newsTicker" title="Latest headlines">
    <span id="newsTickerLabel">NEWS</span>
    <div id="newsTickerStage">
      <span id="newsTickerText">Loading latest headlines&hellip;</span>
    </div>
    <div id="newsTickerDots"></div>
  </div>

  <!-- Screen-dimmer used to simulate "brightness up/down" voice commands.
       (Browsers cannot control real device backlight brightness — this
       dims/brightens the app itself, which is the closest safe equivalent.) -->
  <div id="brightnessOverlay"></div>

  <div id="infoPanel">
    <div id="clockRow">
      <span id="clockTime">--:--:--</span>
      <span id="clockAmPm"></span>
    </div>
    <div id="clockDate">&mdash;</div>
    <div id="weatherRow">
      <span id="weatherIcon">&#127780;</span>
      <span id="weatherTemp">--&deg;</span>
      <span id="weatherPlace">locating&hellip;</span>
    </div>
  </div>

  <div id="catShadow"></div>

  <!-- Full year-navigable calendar. Opens via voice ("open calendar") or the Calendar button. -->
  <div id="calendarPanel" class="hiddenPanel">
    <div id="calendarHeader">
      <button id="calPrevYear" class="iconBtn" title="Previous year">&laquo;</button>
      <button id="calPrevMonth" class="iconBtn" title="Previous month">&lsaquo;</button>
      <div id="calMonthYear"></div>
      <button id="calNextMonth" class="iconBtn" title="Next month">&rsaquo;</button>
      <button id="calNextYear" class="iconBtn" title="Next year">&raquo;</button>
      <button id="calToday" class="pillBtn" title="Jump to today">Today</button>
      <button id="calClose" class="iconBtn" title="Close">&times;</button>
    </div>
    <div id="calWeekdays"></div>
    <div id="calGrid"></div>
  </div>

  <!-- AI camera: live preview + capture, or analyze a picked photo/document. -->
  <div id="cameraPanel" class="hiddenPanel">
    <div id="cameraHeader">
      <span>AI Camera</span>
      <button id="camClose" class="iconBtn" title="Close">&times;</button>
    </div>
    <video id="cameraVideo" autoplay playsinline muted></video>
    <canvas id="cameraCanvas" style="display:none;"></canvas>
    <img id="cameraShot" alt="captured photo" style="display:none;">
    <div id="cameraResult"></div>
    <div id="cameraNote">After analyzing, Mochi opens a Google search for what she found.</div>
    <div id="cameraControls">
      <button id="camCaptureBtn" class="pillBtn">Capture &amp; Analyze</button>
      <button id="camUploadBtn" class="pillBtn">Analyze a Photo/File</button>
      <button id="camSearchBtn" class="pillBtn" title="Search the last result on Google" disabled>Search on Google</button>
    </div>
  </div>

  <!-- Hidden picker used for "analyze this photo" / "open my files" — the user
       explicitly chooses a file each time; nothing is read automatically. -->
  <input type="file" id="filePicker" accept="image/*,.pdf" style="display:none;">

  <!-- Spotify: played IN-PAGE via an embedded widget, never a new browser tab.
       (Spotify has no free/no-login API for actually starting playback from
       a page, so the embed itself may need one tap inside it to start —
       that's Spotify's own autoplay rule, not something this page controls.) -->
  <div id="embedPanel" class="hiddenPanel">
    <div id="embedPanelHeader">
      <span id="embedPanelTitle">Spotify</span>
      <button id="embedClose" class="iconBtn" title="Close">&times;</button>
    </div>
    <div id="embedPanelBody"></div>
  </div>

  <!-- Emergency / "help" panel: says "help" and Mochi opens Google Maps,
       right on this page, to nearby hospitals, police stations, and
       ambulance services. Also shown here as tappable links because
       browsers commonly block more than one auto-opened tab at once. -->
  <div id="emergencyPanel" class="hiddenPanel">
    <div id="emergencyHeader">
      <span>&#128680; Nearby Emergency Help</span>
      <button id="emergencyClose" class="iconBtn" title="Close">&times;</button>
    </div>
    <div id="emergencyBody">
      <p id="emergencyStatus">Opening Google Maps for nearby help&hellip;</p>
      <div id="emergencyLinks"></div>
      <p id="emergencyNote">If a tab didn't open (pop-up blocked), tap a button above.</p>
    </div>
  </div>

  <div id="catPos">
    <div id="catBob">
      <svg viewBox="0 0 210 230" width="100%" height="100%">
        <!-- tail -->
        <path id="tail" d="M40 190 C 10 190, -4 150, 18 120 C 30 104, 46 112, 42 130 C 34 152, 44 176, 60 182 Z"
              fill="#e8935b" stroke="#c96f3a" stroke-width="2"/>

        <!-- body -->
        <ellipse cx="105" cy="182" rx="58" ry="42" fill="#e8935b" stroke="#c96f3a" stroke-width="2"/>
        <ellipse cx="105" cy="196" rx="34" ry="24" fill="#fbe0c0"/>

        <!-- front paws -->
        <ellipse id="pawL" cx="78" cy="220" rx="14" ry="10" fill="#fbe0c0" stroke="#c96f3a" stroke-width="1.5"/>
        <ellipse id="pawR" cx="132" cy="220" rx="14" ry="10" fill="#fbe0c0" stroke="#c96f3a" stroke-width="1.5"/>

        <!-- ears -->
        <path d="M55 88 L40 30 L92 70 Z" fill="#e8935b" stroke="#c96f3a" stroke-width="2"/>
        <path d="M62 82 L54 46 L86 68 Z" fill="#f5a7b0"/>
        <path d="M155 88 L170 30 L118 70 Z" fill="#e8935b" stroke="#c96f3a" stroke-width="2"/>
        <path d="M148 82 L156 46 L124 68 Z" fill="#f5a7b0"/>

        <!-- head -->
        <circle cx="105" cy="120" r="68" fill="#e8935b" stroke="#c96f3a" stroke-width="2"/>
        <ellipse cx="105" cy="140" rx="40" ry="30" fill="#fbe0c0"/>

        <!-- stripes -->
        <path d="M60 70 q8 -14 18 -16" stroke="#c96f3a" stroke-width="4" fill="none" stroke-linecap="round"/>
        <path d="M150 70 q-8 -14 -18 -16" stroke="#c96f3a" stroke-width="4" fill="none" stroke-linecap="round"/>
        <path d="M105 58 q0 -14 0 -20" stroke="#c96f3a" stroke-width="4" fill="none" stroke-linecap="round"/>

        <!-- cheeks -->
        <ellipse cx="72" cy="150" rx="14" ry="9" fill="#ff9eb0" opacity="0.55"/>
        <ellipse cx="138" cy="150" rx="14" ry="9" fill="#ff9eb0" opacity="0.55"/>

        <!-- whiskers -->
        <g stroke="#fffdf7" stroke-width="1.6" opacity="0.85" stroke-linecap="round">
          <path d="M40 142 L4 136" /><path d="M40 150 L2 152" /><path d="M40 158 L6 168" />
          <path d="M170 142 L206 136" /><path d="M170 150 L208 152" /><path d="M170 158 L204 168" />
        </g>

        <!-- eyes -->
        <g>
          <ellipse cx="82" cy="118" rx="15" ry="17" fill="#fffdf7"/>
          <ellipse cx="128" cy="118" rx="15" ry="17" fill="#fffdf7"/>
          <circle id="eyeLPupil" cx="82" cy="120" r="7" fill="#241a1a"/>
          <circle id="eyeRPupil" cx="128" cy="120" r="7" fill="#241a1a"/>
          <circle cx="79" cy="116" r="2" fill="#fff"/>
          <circle cx="125" cy="116" r="2" fill="#fff"/>
          <g id="eyelids" fill="#e8935b">
            <ellipse cx="82" cy="118" rx="16" ry="0" />
            <ellipse cx="128" cy="118" rx="16" ry="0" />
          </g>
        </g>

        <!-- nose -->
        <path d="M100 142 L110 142 L105 149 Z" fill="#ff6f91"/>

        <!-- mouth (viseme-driven) -->
        <g id="mouthAnchor" transform="translate(105,152)">
          <path d="M-14 8 Q0 4 14 8" stroke="#7a4a2a" stroke-width="2" fill="none" stroke-linecap="round" opacity="0.6"/>
          <g id="mouthGroup" transform="scale(1,0.08)">
            <ellipse cx="0" cy="10" rx="14" ry="14" fill="#3a1220"/>
            <ellipse id="tongue" cx="0" cy="16" rx="7" ry="6" fill="#ff6f91"/>
          </g>
        </g>
      </svg>
    </div>
  </div>

  <!-- hidden real YouTube audio player: plays the ACTUAL licensed track, we never reproduce it ourselves -->
  <div id="ytPlayerHost" style="position:absolute; width:1px; height:1px; overflow:hidden; opacity:0;"></div>

  <div id="dock">
    <div id="transcriptBox"><span class="label">Last heard</span><span id="transcriptText">&mdash;</span></div>
    <div id="controls">
      <button id="micBtn" title="Tap to talk">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"></path>
          <path d="M19 10v2a7 7 0 0 1-14 0v-2"></path>
          <line x1="12" y1="19" x2="12" y2="23"></line>
          <line x1="8" y1="23" x2="16" y2="23"></line>
        </svg>
      </button>
      <button id="singBtn" class="pillBtn" title="Sing">Sing</button>
      <button id="danceBtn" class="pillBtn" title="Dance">Dance</button>
      <button id="calBtn" class="pillBtn" title="Calendar">Calendar</button>
      <button id="camBtn" class="pillBtn" title="AI Camera">Camera</button>
      <div id="status">click mic, then speak</div>
    </div>
  </div>
</div>

<script src="https://www.youtube.com/iframe_api"></script>
<script src="script.js"></script>
</body>
</html>