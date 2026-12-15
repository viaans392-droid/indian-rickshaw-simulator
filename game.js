import * as THREE from 'three';
import { createAmbassadorTaxi } from './ambassador.js?v=rickshaw2';
import { InfiniteMumbaiCity, getDistrictName, BLOCK_SIZE, SEA_EDGE_X } from './city.js?v=2';
import { PedestrianManager } from './pedestrians.js?v=2';
import { MumbaiAudio } from './audio.js?v=2';

const BARGAIN_QUOTES = [
  'Bhaiya, {dest} chaloge? Sirf ₹{offer} dunga, meter-weeter mat lagao!',
  'Ae rickshaw! {dest} jaana hai. ₹{offer} mein chalna hai toh bol!',
  'Boss, {dest} tak ₹{offer} hi milega, zyada mat maango!',
  'Chalo {dest}! ₹{offer} fix karlo, warna main city bus pakad lungi!',
  'Bhaiya late ho raha hai! {dest} ke liye ₹{offer} le lo aur tez bhagao!',
  'Arre dada, {dest} chalna hai. Roz ka ₹{offer} hi lagta hai, chaloge?',
  'Office meeting hai yaar! {dest} chhod do, ₹{offer} pakka dunga!',
  'Aunty ke paas sabzi ka bag hai, {dest} tak ₹{offer} mein le chalo beta!',
  'College bunk maara hai bro, {dest} le chal ₹{offer} mein!',
  'Barish aane wali hai bhaiya, {dest} ka ₹{offer} final karo!',
  'Hero, {dest} tak ₹{offer} barabar hai na? Khaali haath kyun khada hai!',
  'Tourist hoon bhaiya, {dest} dikhao, ₹{offer} dunga!',
];

const COUNTER_QUOTES = [
  'Arre ₹{ask} bahut zyada hai! ₹{counter} le lo, na tera na mera!',
  'Loot macha rakhi hai kya?! ₹{counter} dunga, chalna hai toh bol!',
  'Bhaiya ₹{ask} mein toh flight mil jaaye! ₹{counter} final karo!',
  'Itna mehenga?! ₹{counter} se ek rupya upar nahi dunga!',
  'Kya yaar, itna paas hai {dest}! ₹{counter} mein done karo!',
];

const ACCEPT_QUOTES = [
  'Theek hai ₹{fare}, jaldi chalo!',
  'Chalo done! ₹{fare} dunga, tez chalao!',
  'Haan haan baith gaya, ₹{fare} pakka!',
  'Badiya bhaiya, ₹{fare} final! Chalo!',
];

const STORM_OFF_QUOTES = [
  'LOOTERE! ₹{ask}?! Chal hat!',
  'Bahut nakhre hai! Auto se jaunga!',
  'Dimag kharab hai kya? Main paidal chala jaunga!',
  'Itne mein toh 2 plate vada pav aur train ticket aa jaaye! Bye!',
];

const TRAFFIC_SHOUTS = [
  'MERA BUMPER TOD DIYA!',
  'DEKH KE CHALA BOSS!',
  'ANDHA HAI KYA?!',
  'BIMA HAI KYA TERA?!',
  'SIDE MIRROR DEKHA KAR RE!',
  'RICKSHAW CHALA RAHA HAI YA TANK?!',
  'RUK BHAI, ABHI UTARATA HOON!',
  'MUMBAI HAI YEH, VIDEO GAME NAHI!',
];

const NITRO_PASSENGER_QUOTES = [
  'ARRE BHAIYA SLOW! MARNA HAI KYA?!',
  'TEZ CHALAO! LEKIN BREAK MAAR!',
  'MERA DIL BAHAR AA RAHA HAI!',
  'YEH RICKSHAW HAI YA ROCKET?!',
];

const POTHOLE_PASSENGER_QUOTES = [
  'ARRE POTHOLE! MERI KAMAR TOOT GAYI!',
  'BMC KO PHONE KARUN KYA?!',
  'DEKH KE CHALA BHAIYA, CHAI GIR GAYI!',
  'KHADDE MEIN RICKSHAW DAAL DIYA!',
];

class MumbaiTaxiGame {
  constructor() {
    this.container = document.getElementById('game-container');
    this.audio = new MumbaiAudio();

    this.state = 'menu'; // 'menu' | 'playing' | 'bargain' | 'gameover'
    this.weather = 'sunset';
    this.cameraMode = 0; // 0: Chase, 1: Close, 2: High

    // Player & Taxi stats
    this.driverHp = 100;
    this.carCondition = 100;
    this.cash = 0;
    this.tripsCompleted = 0;
    this.missionsCompleted = 0;
    this.potholesHit = 0;
    this.rashness = 0; // 0..100
    this.hagglesWon = 0;
    this.smoothTrips = 0;
    this.nearMisses = 0;
    this.bellRings = 0;
    this.nitroSeconds = 0;
    this.distanceMeters = 0;
    this.pedsLaunched = 0;
    this.trafficHits = 0;
    this.repairsDone = 0;
    this.peakSpeed = 0;
    this.peakRage = 0;
    this.currentMission = null;
    this.lastMissionId = null;
    this.missionBaseVal = 0;
    this.nitro = 100;
    this.isNitro = false;
    this.combo = 1;
    this.comboTimer = 0;
    this.speedUpgrade = 0;
    this.armorMult = 1;
    this._pickNextMission();

    // Physics state
    this.taxiPos = new THREE.Vector3(0, 0, 12);
    this.taxiYaw = 0; // 0 = facing -Z
    this.speed = 0;   // units/s
    this.steerAngle = 0;
    this.suspBounce = 0;
    this.suspVel = 0;
    this.cameraShake = 0;
    this.damageGrace = 0;

    // Active Trip
    this.activeTrip = null; // { dest, fare, mood, passenger }
    this.pendingPassenger = null;
    this.nearRepairZone = null;

    this.keys = {};
    this.clock = new THREE.Clock();
    this.splashParticles = [];
    this.lastShoutTime = 0;
    this.muted = false;
    this.bestCash = 0;
    this.lifetimeTrips = 0;
    this.lifetimeMissions = 0;
    this.reviveUsed = false;
    this.hasAdblock = false;
    this.onboardingDone = false;
    this.tutorialSkipped = false;
    this.isMobileDevice = false;

    this._initThree();
    this._initWorld();
    this._initRain();
    this._bindUI();
    this._animate();
    this._bootCrazyGames();
  }

  async _bootCrazyGames() {
    try {
      if (window.CrazyGames?.SDK?.init) {
        await window.CrazyGames.SDK.init();
      }
    } catch (_) {}
    this._cgLoadingStart();
    await this._initCrazyGamesMeta();
    this._cgLoadingStop();
    // Land directly in gameplay & trigger First gameplayStart immediately (CrazyGames QA!)
    if (this.state === 'menu') {
      this.startGame(true);
    }
  }

  _cgSDK() {
    return window.CrazyGames && window.CrazyGames.SDK ? window.CrazyGames.SDK : null;
  }

  async _sdkGet(key, fallback = null) {
    const sdk = this._cgSDK();
    if (sdk?.data && typeof sdk.data.getItem === 'function') {
      try {
        const val = await sdk.data.getItem(key);
        if (val !== null && val !== undefined) return val;
      } catch (_) {}
    }
    try {
      const local = localStorage.getItem(key);
      return local !== null ? local : fallback;
    } catch (_) {
      return fallback;
    }
  }

  async _sdkSet(key, value) {
    const str = String(value);
    const sdk = this._cgSDK();
    if (sdk?.data && typeof sdk.data.setItem === 'function') {
      try {
        await sdk.data.setItem(key, str);
        return;
      } catch (_) {}
    }
    try {
      localStorage.setItem(key, str);
    } catch (_) {}
  }

  async _syncCloudProgress() {
    const savedBest = Number((await this._sdkGet('mumbai_rickshaw_best', 0)) || 0);
    if (savedBest > this.bestCash) this.bestCash = savedBest;
    if (this.bestCash > 0) {
      document.getElementById('start-best-val').textContent = `₹${this.bestCash}`;
      document.getElementById('start-best-pill')?.classList.remove('hidden');
    }

    const savedTrips = Number((await this._sdkGet('mumbai_rickshaw_total_trips', 0)) || 0);
    if (savedTrips > this.lifetimeTrips) this.lifetimeTrips = savedTrips;

    const savedMissions = Number((await this._sdkGet('mumbai_rickshaw_total_missions', 0)) || 0);
    if (savedMissions > this.lifetimeMissions) this.lifetimeMissions = savedMissions;

    const savedMute = await this._sdkGet('mumbai_rickshaw_muted', '0');
    if (savedMute === '1' && !this.muted) {
      this.muted = true;
      this.audio.setMuted(true);
      const btn = document.getElementById('btn-mute');
      if (btn) btn.textContent = '🔇';
    }
  }

  _setMobileMode(enabled) {
    this.isMobileDevice = Boolean(enabled);
    document.body.classList.toggle('is-mobile', this.isMobileDevice);
    const pauseHint = document.getElementById('pause-hint-text');
    if (pauseHint) {
      pauseHint.innerHTML = this.isMobileDevice
        ? 'Tap <strong>RESUME SHIFT</strong> to keep riding.'
        : 'Press <strong>P</strong> to resume riding.';
    }
  }

  async _initCrazyGamesMeta() {
    if (new URLSearchParams(window.location.search).get('mobile') === '1') {
      this._setMobileMode(true);
    }
    const sdk = this._cgSDK();
    if (!sdk) {
      if (Math.min(window.innerWidth, window.innerHeight) <= 900 && window.matchMedia('(pointer: coarse)').matches) {
        this._setMobileMode(true);
      }
      await this._syncCloudProgress();
      return;
    }
    try {
      const devType = sdk.user?.systemInfo?.device?.type;
      if (devType === 'mobile' || devType === 'tablet') {
        this._setMobileMode(true);
      }
    } catch (_) {}
    try {
      if (sdk.ad?.hasAdblock) {
        this.hasAdblock = await sdk.ad.hasAdblock();
      }
    } catch (_) {}

    await this._syncCloudProgress();

    // CrazyGames Platform Mute Audio Setting & Settings Change Listener
    try {
      if (sdk.game?.settings?.muteAudio) {
        this._applyMute(true, false);
      }
      sdk.game?.addSettingsChangeListener?.((settings) => {
        if (settings && typeof settings.muteAudio === 'boolean') {
          this._applyMute(settings.muteAudio, false);
        }
      });
    } catch (_) {}

    // CrazyGames Account Profile & Auth Listener (optional, non-blocking for Guests)
    try {
      const updateProfileUI = (user) => {
        const pill = document.getElementById('cg-profile-pill');
        const nameEl = document.getElementById('cg-username');
        const avatarEl = document.getElementById('cg-avatar');
        const loginBtn = document.getElementById('btn-cg-login');
        if (!pill) return;
        pill.classList.remove('hidden');
        if (user && user.username) {
          nameEl.textContent = user.username;
          if (user.profilePictureUrl) {
            avatarEl.src = user.profilePictureUrl;
            avatarEl.classList.remove('hidden');
          }
          loginBtn.classList.add('hidden');
        } else {
          nameEl.textContent = 'Guest';
          avatarEl.classList.add('hidden');
          if (sdk.user?.isUserAccountAvailable) loginBtn.classList.remove('hidden');
        }
      };

      const user = await sdk.user?.getUser().catch(() => null);
      updateProfileUI(user);
      sdk.user?.addAuthListener(async (newUser) => {
        updateProfileUI(newUser);
        await this._syncCloudProgress();
      });
    } catch (_) {}
  }

  _cgLoadingStart() {
    try { this._cgSDK()?.game?.loadingStart(); } catch (_) {}
  }

  _cgLoadingStop() {
    try { this._cgSDK()?.game?.loadingStop(); } catch (_) {}
  }

  _cgStart() {
    try { this._cgSDK()?.game?.gameplayStart(); } catch (_) {}
  }

  _cgStop() {
    try { this._cgSDK()?.game?.gameplayStop(); } catch (_) {}
  }

  _cgHappy() {
    try { this._cgSDK()?.game?.happytime(); } catch (_) {}
  }

  _initThree() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xeb9b64);
    this.scene.fog = new THREE.FogExp2(0xeb9b64, 0.0055);

    this.camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.2, 450);

    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.container.appendChild(this.renderer.domElement);

    // Lights
    this.hemiLight = new THREE.HemisphereLight(0xffe6c7, 0x2c3e50, 0.9);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xffcf96, 1.8);
    this.sunLight.position.set(-90, 110, 60);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 360;
    const d = 180;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.scene.add(this.sunLight);
  }

  _initWorld() {
    this.city = new InfiniteMumbaiCity(this.scene);
    this.taxi = createAmbassadorTaxi();
    this.taxi.root.position.copy(this.taxiPos);
    this.scene.add(this.taxi.root);

    this.pedManager = new PedestrianManager(
      this.scene,
      (x, z, text, isAngry) => this.spawnShout(x, z, text, isAngry ? 'angry' : ''),
      (type) => this._handlePlayerHit(type)
    );

    // Drop-off Beacon
    this.dropBeacon = new THREE.Group();
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(2.2, 2.2, 26, 16, 1, true),
      new THREE.MeshBasicMaterial({ color: 0x2ecc71, transparent: true, opacity: 0.35, side: THREE.DoubleSide })
    );
    beam.position.y = 13;
    this.dropBeacon.add(beam);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(2.8, 3.6, 28),
      new THREE.MeshBasicMaterial({ color: 0x2ecc71, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.1;
    this.dropBeacon.add(ring);
    this.dropBeacon.visible = false;
    this.scene.add(this.dropBeacon);
  }

  _initRain() {
    const count = 1200;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 90;
      positions[i * 3 + 1] = Math.random() * 35;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 90;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({ color: 0xaad4ff, size: 0.25, transparent: true, opacity: 0.65 });
    this.rainPoints = new THREE.Points(geo, mat);
    this.rainPoints.visible = false;
    this.scene.add(this.rainPoints);
  }

  applyWeather(mode) {
    this.weather = mode;
    const badge = document.getElementById('weather-badge');
    if (mode === 'sunset') {
      badge.textContent = 'GOLDEN HOUR';
      this.scene.background.setHex(0xe8965a);
      this.scene.fog.color.setHex(0xe8965a);
      this.scene.fog.density = 0.0048;
      this.hemiLight.intensity = 0.95;
      this.sunLight.intensity = 1.8;
      this.sunLight.color.setHex(0xffcf96);
      this.taxi.headSpot.intensity = 12;
      this.rainPoints.visible = false;
    } else if (mode === 'sunny') {
      badge.textContent = 'SUNNY NOON';
      this.scene.background.setHex(0x74b9ff);
      this.scene.fog.color.setHex(0x81ecec);
      this.scene.fog.density = 0.0028;
      this.hemiLight.intensity = 1.15;
      this.sunLight.intensity = 2.2;
      this.sunLight.color.setHex(0xfff5dc);
      this.taxi.headSpot.intensity = 4;
      this.rainPoints.visible = false;
    } else if (mode === 'monsoon') {
      badge.textContent = 'MONSOON RAIN';
      this.scene.background.setHex(0x3a4654);
      this.scene.fog.color.setHex(0x3a4654);
      this.scene.fog.density = 0.0085;
      this.hemiLight.intensity = 0.65;
      this.sunLight.intensity = 0.7;
      this.sunLight.color.setHex(0x9fb3c8);
      this.taxi.headSpot.intensity = 28;
      this.rainPoints.visible = true;
    } else if (mode === 'thunder') {
      badge.textContent = 'THUNDERSTORM';
      this.scene.background.setHex(0x1e2736);
      this.scene.fog.color.setHex(0x1e2736);
      this.scene.fog.density = 0.0105;
      this.hemiLight.intensity = 0.45;
      this.sunLight.intensity = 0.4;
      this.sunLight.color.setHex(0x82ccdd);
      this.taxi.headSpot.intensity = 38;
      this.rainPoints.visible = true;
    } else if (mode === 'fog') {
      badge.textContent = 'MORNING SMOG';
      this.scene.background.setHex(0xb2bec3);
      this.scene.fog.color.setHex(0xb2bec3);
      this.scene.fog.density = 0.017;
      this.hemiLight.intensity = 0.85;
      this.sunLight.intensity = 0.9;
      this.sunLight.color.setHex(0xdfe6e9);
      this.taxi.headSpot.intensity = 26;
      this.rainPoints.visible = false;
    } else {
      badge.textContent = 'NEON NIGHT';
      this.scene.background.setHex(0x0b1021);
      this.scene.fog.color.setHex(0x0b1021);
      this.scene.fog.density = 0.007;
      this.hemiLight.intensity = 0.32;
      this.sunLight.intensity = 0.35;
      this.sunLight.color.setHex(0x5c7cfa);
      this.taxi.headSpot.intensity = 42;
      this.rainPoints.visible = false;
    }
  }

  _bindUI() {
    this.container.addEventListener('contextmenu', (e) => e.preventDefault());

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.audio.suspend();
        if (this.state === 'playing') this.togglePause(true);
      } else {
        this.audio.resume();
      }
    });

    window.addEventListener('blur', () => {
      this.audio.suspend();
    });
    window.addEventListener('focus', () => {
      this.audio.resume();
    });

    // Lazy-init Web Audio on first user interaction (browser autoplay compliance)
    const unlockAudio = () => this.audio.init();
    document.addEventListener('pointerdown', unlockAudio, { once: true });
    document.addEventListener('keydown', unlockAudio, { once: true });

    // iOS / WebKit AudioContext resume on user gesture
    document.addEventListener('touchend', () => this.audio.resume(), { passive: true });
    document.addEventListener('click', () => this.audio.resume(), { passive: true });

    const handleResize = () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', () => setTimeout(handleResize, 120));

    window.addEventListener('keydown', (e) => {
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        e.preventDefault();
      }
      const k = e.key.toLowerCase();
      const code = e.code; // Physical key code (works for both QWERTY WASD & AZERTY ZQSD!)
      this.keys[k] = true;
      this.keys[code] = true;

      if (k === 'm' || code === 'KeyM') {
        this.toggleMute();
        return;
      }
      if ((k === 'p' || code === 'KeyP') && (this.state === 'playing' || this.state === 'paused')) {
        this.togglePause();
        return;
      }

      if (this.state !== 'playing') return;

      if (code === 'KeyW' || code === 'ArrowUp') this._dismissOnboarding();

      if (code === 'KeyH') {
        this.audio.playHorn();
        this.bellRings++;
        this.rashness = Math.min(100, this.rashness + 6);
        this.pedManager.triggerAreaAggro(this.taxiPos.x, this.taxiPos.z, 13, 1);
      } else if (code === 'KeyV') {
        this.cameraMode = (this.cameraMode + 1) % 4;
        const viewNames = ['CHASE VIEW', 'DRIVER POV', 'CLOSE VIEW', 'HIGH VIEW'];
        this.spawnShout(this.taxiPos.x, this.taxiPos.z, `📷 ${viewNames[this.cameraMode]}`, 'cash');
      } else if (code === 'KeyR') {
        const order = ['sunset', 'sunny', 'monsoon', 'thunder', 'fog', 'night'];
        this.applyWeather(order[(order.indexOf(this.weather) + 1) % order.length]);
      } else if (code === 'KeyE') {
        this._handleInteract();
      } else if (k === '1') {
        if (this.cash >= 150) {
          this.cash -= 150;
          this.speedUpgrade += 4;
          this.audio.playCash();
          this.spawnShout(this.taxiPos.x, this.taxiPos.z, '⚡ TURBO CHAIN UPGRADED!', 'cash');
        } else {
          this.spawnShout(this.taxiPos.x, this.taxiPos.z, 'Need ₹150 for Speed Upgrade!', 'angry');
        }
      } else if (k === '2') {
        if (this.cash >= 150) {
          this.cash -= 150;
          this.armorMult *= 0.65;
          this.audio.playCash();
          this.spawnShout(this.taxiPos.x, this.taxiPos.z, '🛡️ STEEL FRAME UPGRADED!', 'cash');
        } else {
          this.spawnShout(this.taxiPos.x, this.taxiPos.z, 'Need ₹150 for Armor Upgrade!', 'angry');
        }
      } else if (k === '3') {
        if (this.cash >= 30 && this.carCondition < 100) {
          this.cash -= 30;
          this.carCondition = Math.min(100, this.carCondition + 60);
          this.audio.playCash();
          this.spawnShout(this.taxiPos.x, this.taxiPos.z, '🔧 RICKSHAW REPAIRED!', 'cash');
        }
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys[e.key.toLowerCase()] = false;
      this.keys[e.code] = false;
    });

    document.getElementById('btn-skip-onb')?.addEventListener('click', () => {
      this._dismissOnboarding();
      this._skipTutorial();
    });
    document.getElementById('btn-skip-guide')?.addEventListener('click', () => {
      this._dismissOnboarding();
      this._skipTutorial();
    });
    document.getElementById('btn-cg-login')?.addEventListener('click', async () => {
      try { await this._cgSDK()?.user?.showAuthPrompt(); } catch (_) {}
    });

    // Weather selector on start screen
    document.querySelectorAll('.mode-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.mode-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        this.applyWeather(btn.dataset.weather);
      });
    });

    document.getElementById('btn-start').addEventListener('click', () => this.startGame());
    document.getElementById('btn-restart').addEventListener('click', () => this._restartWithAd());
    document.getElementById('action-prompt').addEventListener('click', () => {
      if (this.state === 'playing') this._handleInteract();
    });
    document.getElementById('touch-ask-btn')?.addEventListener('click', () => {
      if (this.state !== 'playing') return;
      const nearPass = !this.activeTrip && this.pedManager.getNearestPassenger(this.taxiPos.x, this.taxiPos.z, 8.5);
      if (nearPass || this.nearRepairZone) {
        this._handleInteract();
      } else if (!this.activeTrip) {
        this.spawnShout(this.taxiPos.x, this.taxiPos.z, 'Ride closer to a Yellow Beam Passenger!', 'angry');
      }
    });

    document.getElementById('touch-upgrade-fix')?.addEventListener('click', () => {
      if (this.state !== 'playing') return;
      if (this.cash >= 30 && this.carCondition < 100) {
        this.cash -= 30;
        this.carCondition = Math.min(100, this.carCondition + 60);
        this.audio.playCash();
        this.spawnShout(this.taxiPos.x, this.taxiPos.z, '🔧 RICKSHAW REPAIRED!', 'cash');
      } else if (this.cash < 30) {
        this.spawnShout(this.taxiPos.x, this.taxiPos.z, 'Need ₹30 to Repair!', 'angry');
      }
    });

    document.querySelectorAll('.touch-btn[data-key]').forEach((btn) => {
      const k = btn.dataset.key;
      const codeMap = { w: 'KeyW', a: 'KeyA', d: 'KeyD', s: 'KeyS' };
      const mapped = codeMap[k] || k;
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        this.keys[mapped] = true;
        if (k === 'w') this._dismissOnboarding();
        if (k === 'h' && this.state === 'playing') {
          this.audio.playHorn();
          this.bellRings++;
        }
      });
      const release = (e) => {
        e.preventDefault();
        this.keys[mapped] = false;
      };
      btn.addEventListener('pointerup', release);
      btn.addEventListener('pointercancel', release);
      btn.addEventListener('pointerleave', release);
    });
    document.getElementById('btn-sky')?.addEventListener('click', () => {
      if (this.state !== 'playing') return;
      const order = ['sunset', 'sunny', 'monsoon', 'thunder', 'fog', 'night'];
      this.applyWeather(order[(order.indexOf(this.weather) + 1) % order.length]);
    });
    document.getElementById('btn-cam')?.addEventListener('click', () => {
      if (this.state !== 'playing') return;
      this.cameraMode = (this.cameraMode + 1) % 4;
      const viewNames = ['CHASE VIEW', 'DRIVER POV', 'CLOSE VIEW', 'HIGH VIEW'];
      this.spawnShout(this.taxiPos.x, this.taxiPos.z, `📷 ${viewNames[this.cameraMode]}`, 'cash');
    });
    document.getElementById('btn-mute').addEventListener('click', () => this.toggleMute());
    document.getElementById('btn-pause').addEventListener('click', () => this.togglePause());
    document.getElementById('btn-resume').addEventListener('click', () => this.togglePause(false));
    document.getElementById('btn-pause-mute').addEventListener('click', () => this.toggleMute());
    document.getElementById('btn-pause-restart').addEventListener('click', () => {
      document.getElementById('pause-screen').classList.add('hidden');
      this.startGame();
    });
    document.getElementById('btn-revive').addEventListener('click', () => this._requestRevive());

    // Bargaining Buttons
    document.getElementById('btn-accept').addEventListener('click', () => this._resolveBargain('accept'));
    document.getElementById('btn-haggle').addEventListener('click', () => this._resolveBargain('haggle'));
    document.getElementById('btn-refuse').addEventListener('click', () => this._resolveBargain('refuse'));
  }

  _applyMute(muted, persist = true) {
    this.muted = Boolean(muted);
    this.audio.setMuted(this.muted);
    if (persist) this._sdkSet('mumbai_rickshaw_muted', this.muted ? '1' : '0');
    const btn = document.getElementById('btn-mute');
    if (btn) btn.textContent = this.muted ? '🔇' : '🔊';
  }

  toggleMute() {
    this._applyMute(!this.muted, true);
  }

  togglePause(forcePause) {
    if (this.state !== 'playing' && this.state !== 'paused') return;
    const shouldPause = typeof forcePause === 'boolean' ? forcePause : this.state === 'playing';
    if (shouldPause) {
      this.state = 'paused';
      this.keys = {};
      this.audio.suspend();
      this._cgStop();
      document.getElementById('pause-screen').classList.remove('hidden');
    } else {
      this.state = 'playing';
      this.audio.resume();
      this._cgStart();
      document.getElementById('pause-screen').classList.add('hidden');
    }
  }

  _dismissOnboarding() {
    if (this.onboardingDone) return;
    this.onboardingDone = true;
    document.getElementById('onboarding-hint')?.classList.add('hidden');
  }

  _skipTutorial() {
    this.tutorialSkipped = true;
    document.getElementById('first-min-guide')?.classList.add('hidden');
  }

  _restartWithAd() {
    const sdk = this._cgSDK();
    if (sdk && sdk.ad && typeof sdk.ad.requestAd === 'function' && !this.hasAdblock) {
      try {
        sdk.ad.requestAd('midgame', {
          adStarted: () => this.audio.suspend(),
          adFinished: () => {
            this.audio.resume();
            this.startGame();
          },
          adError: () => {
            this.audio.resume();
            this.startGame();
          },
        });
        return;
      } catch (_) {}
    }
    this.startGame();
  }

  _requestRevive() {
    if (this.reviveUsed || this.hasAdblock) return;
    const finishRevive = () => {
      this.reviveUsed = true;
      this.driverHp = 100;
      this.carCondition = 75;
      this.rashness = 0;
      this.damageGrace = 2.0;
      document.getElementById('gameover-screen').classList.add('hidden');
      document.getElementById('hud').classList.remove('hidden');
      this.state = 'playing';
      this._cgStart();
    };

    const sdk = this._cgSDK();
    if (sdk && sdk.ad && typeof sdk.ad.requestAd === 'function') {
      try {
        sdk.ad.requestAd('rewarded', {
          adStarted: () => this.audio.suspend(),
          adFinished: () => {
            this.audio.resume();
            finishRevive();
          },
          adError: () => {
            // Strict CrazyGames rule: NEVER reward on adError!
            this.audio.resume();
            document.getElementById('gameover-reason').textContent = 'Ad unavailable right now. Click Drive Again!';
            document.getElementById('btn-revive')?.classList.add('hidden');
          },
        });
      } catch (_) {
        document.getElementById('btn-revive')?.classList.add('hidden');
      }
    }
  }

  startGame(fromBoot = false) {
    if (!fromBoot) this.audio.init();
    this.reviveUsed = false;
    this.driverHp = 100;
    this.carCondition = 100;
    this.cash = 0;
    this.tripsCompleted = 0;
    this.missionsCompleted = 0;
    this.potholesHit = 0;
    this.rashness = 0;
    this.hagglesWon = 0;
    this.smoothTrips = 0;
    this.nearMisses = 0;
    this.bellRings = 0;
    this.nitroSeconds = 0;
    this.distanceMeters = 0;
    this.pedsLaunched = 0;
    this.trafficHits = 0;
    this.repairsDone = 0;
    this.peakSpeed = 0;
    this.peakRage = 0;
    this.currentMission = null;
    this.lastMissionId = null;
    this.missionBaseVal = 0;
    this.nitro = 100;
    this.isNitro = false;
    this.combo = 1;
    this.comboTimer = 0;
    this.speedUpgrade = 0;
    this.armorMult = 1;
    this._pickNextMission();

    this.taxiPos.set(0, 0, 12);
    this.taxiYaw = 0;
    this.speed = 0;
    this.activeTrip = null;
    this.dropBeacon.visible = false;
    this.taxi.taxiSignMat.emissiveIntensity = 0.8;

    this.applyWeather(this.weather);
    document.getElementById('start-screen').classList.add('hidden');
    document.getElementById('pause-screen').classList.add('hidden');
    document.getElementById('gameover-screen').classList.add('hidden');
    document.getElementById('hud').classList.remove('hidden');
    document.getElementById('trip-banner').classList.add('hidden');
    this.tutorialSkipped = false;
    const guideEl = document.getElementById('first-min-guide');
    if (guideEl) guideEl.classList.remove('hidden');
    this.state = 'playing';
    this._cgStart();
  }

  _handleInteract() {
    if (this.nearRepairZone) {
      if (this.cash >= 30) {
        this.cash -= 30;
        this.repairsDone++;
        this.driverHp = Math.min(100, this.driverHp + 75);
        this.carCondition = Math.min(100, this.carCondition + 80);
        this.audio.playCash();
        this.spawnShout(this.taxiPos.x, this.taxiPos.z, 'CHAI + GARAGE FIX! -₹30', 'cash');
      } else {
        this.spawnShout(this.taxiPos.x, this.taxiPos.z, 'Need ₹30 for Repair!', 'angry');
      }
      return;
    }

    if (!this.activeTrip) {
      const p = this.pedManager.getNearestPassenger(this.taxiPos.x, this.taxiPos.z, 8.5);
      if (p) {
        this._openBargain(p);
      }
    }
  }

  _openBargain(passenger) {
    this.state = 'bargain';
    this.speed = 0;
    this.keys = {};
    this._cgStop();
    this.pendingPassenger = passenger;

    const dist = Math.round(Math.hypot(passenger.dest.x - this.taxiPos.x, passenger.dest.z - this.taxiPos.z));
    const fairFare = Math.max(80, Math.round((dist * 0.5) / 10) * 10);
    // Passenger lowballs you first so you have to bargain!
    const baseOffer = Math.max(50, Math.round((fairFare * 0.7) / 10) * 10);
    const haggleAsk = Math.round((fairFare * 1.1) / 10) * 10;
    const patienceLevels = ['High', 'Medium', 'Low'];
    const patience = patienceLevels[Math.floor(Math.random() * patienceLevels.length)];

    this._bargainData = { baseOffer, haggleAsk, fairFare, patience, dist, stage: 'initial', counterOffer: baseOffer };

    const template = BARGAIN_QUOTES[Math.floor(Math.random() * BARGAIN_QUOTES.length)];
    document.getElementById('bargain-dest').textContent = `Destination: ${passenger.dest.name}`;
    document.getElementById('bargain-quote').textContent = `"${template
      .replace('{dest}', passenger.dest.name)
      .replace('{offer}', baseOffer)}"`;
    document.getElementById('bargain-dist').textContent = `${dist}m`;
    document.getElementById('bargain-offer').textContent = `₹${baseOffer}`;
    document.getElementById('bargain-patience').textContent = patience;
    document.getElementById('btn-accept-sub').textContent = `₹${baseOffer} • Lowball Offer`;
    document.getElementById('btn-haggle').classList.remove('hidden');
    document.getElementById('btn-haggle-sub').textContent = `Demand ₹${haggleAsk}`;

    document.getElementById('bargain-modal').classList.remove('hidden');
  }

  _resolveBargain(choice) {
    const p = this.pendingPassenger;
    const data = this._bargainData;
    if (!p) {
      document.getElementById('bargain-modal').classList.add('hidden');
      this.state = 'playing';
      this._cgStart();
      return;
    }

    if (choice === 'refuse') {
      document.getElementById('bargain-modal').classList.add('hidden');
      this.pendingPassenger = null;
      this.state = 'playing';
      this._cgStart();
      this.spawnShout(p.x, p.z, 'Kharab rickshaw! Auto le lunga!', 'angry');
      this.pedManager.respawnPassenger(p, this.taxiPos.x, this.taxiPos.z, true);
      return;
    }

    let finalFare = data.stage === 'counter' ? data.counterOffer : data.baseOffer;

    if (choice === 'haggle') {
      if (data.stage === 'initial') {
        const roll = Math.random();
        const acceptCut = 0.15;  // 15% agree immediately
        const counterCut = 0.90; // 75% actively bargain back! (10% walk away)

        if (roll < acceptCut) {
          finalFare = data.haggleAsk;
          this.hagglesWon++;
          const q = ACCEPT_QUOTES[Math.floor(Math.random() * ACCEPT_QUOTES.length)].replace('{fare}', finalFare);
          this.spawnShout(p.x, p.z, q, 'cash');
        } else if (roll < counterCut) {
          // Passenger actively bargains back!
          const counter = Math.round(((data.baseOffer + data.haggleAsk) * 0.48) / 10) * 10;
          data.stage = 'counter';
          data.counterOffer = Math.max(data.baseOffer + 10, counter);
          const pushAsk = data.counterOffer + 20;
          data.pushAsk = pushAsk;
          const cq = COUNTER_QUOTES[Math.floor(Math.random() * COUNTER_QUOTES.length)]
            .replace('{ask}', data.haggleAsk)
            .replace('{counter}', data.counterOffer)
            .replace('{dest}', p.dest.name);
          document.getElementById('bargain-quote').textContent = `"${cq}"`;
          document.getElementById('bargain-offer').textContent = `₹${data.counterOffer}`;
          document.getElementById('btn-accept-sub').textContent = `₹${data.counterOffer} • Settle`;
          document.getElementById('btn-haggle-sub').textContent = `Push ₹${pushAsk} (Risky!)`;
          return;
        } else {
          document.getElementById('bargain-modal').classList.add('hidden');
          this.pendingPassenger = null;
          this.state = 'playing';
          this._cgStart();
          const sq = STORM_OFF_QUOTES[Math.floor(Math.random() * STORM_OFF_QUOTES.length)].replace('{ask}', data.haggleAsk);
          this.spawnShout(p.x, p.z, sq, 'angry');
          this.rashness = Math.min(100, this.rashness + 18);
          this.pedManager.triggerAreaAggro(this.taxiPos.x, this.taxiPos.z, 15, 2);
          this.pedManager.respawnPassenger(p, this.taxiPos.x, this.taxiPos.z, true);
          return;
        }
      } else if (data.stage === 'counter') {
        // Round 2 push: 60% accept your price, 40% storm off
        const caveChance = 0.6;
        if (Math.random() < caveChance) {
          finalFare = data.pushAsk;
          this.hagglesWon++;
          this.spawnShout(p.x, p.z, `Uff! Theek hai ₹${finalFare} dunga, chalo!`, 'cash');
        } else {
          document.getElementById('bargain-modal').classList.add('hidden');
          this.pendingPassenger = null;
          this.state = 'playing';
          this._cgStart();
          const sq = STORM_OFF_QUOTES[Math.floor(Math.random() * STORM_OFF_QUOTES.length)].replace('{ask}', data.pushAsk);
          this.spawnShout(p.x, p.z, sq, 'angry');
          this.rashness = Math.min(100, this.rashness + 15);
          this.pedManager.respawnPassenger(p, this.taxiPos.x, this.taxiPos.z, true);
          return;
        }
      }
    } else {
      if (data.stage === 'counter') this.hagglesWon++;
      this.spawnShout(p.x, p.z, 'Chalo bhaiya!', 'cash');
    }

    document.getElementById('bargain-modal').classList.add('hidden');
    this.pendingPassenger = null;
    this.state = 'playing';
    this._cgStart();

    // Start Trip
    this.pedManager.respawnPassenger(p, this.taxiPos.x, this.taxiPos.z);
    this.activeTrip = {
      dest: p.dest,
      fare: finalFare,
      mood: 100,
    };
    this.dropBeacon.position.set(p.dest.x, 0, p.dest.z);
    this.dropBeacon.visible = true;
    this.taxi.taxiSignMat.emissiveIntensity = 0.15;

    document.getElementById('trip-title').textContent = `DROP TO: ${p.dest.name.toUpperCase()}`;
    document.getElementById('trip-banner').classList.remove('hidden');
  }

  _handlePlayerHit(type) {
    if (this.state !== 'playing' || this.damageGrace > 0) return;
    this.damageGrace = 0.7;
    this.audio.playHit();
    this.cameraShake = 0.45;
    this._flashVignette('flash');
    this._spawnHitSparks(this.taxiPos.x, this.taxiPos.z);

    if (type === 'stone') {
      this.driverHp = Math.max(0, this.driverHp - 1.5 * this.armorMult);
      this.carCondition = Math.max(0, this.carCondition - 3.0 * this.armorMult);
    } else if (type === 'melee') {
      this.driverHp = Math.max(0, this.driverHp - 2.5 * this.armorMult);
      this.carCondition = Math.max(0, this.carCondition - 4.0 * this.armorMult);
    } else if (type === 'bump') {
      this.pedsLaunched++;
      this._bumpCombo();
      this.rashness = Math.min(100, this.rashness + 14);
      this.carCondition = Math.max(0, this.carCondition - 2.0 * this.armorMult);
    }

    if (this.driverHp <= 0 || this.carCondition <= 0) {
      this._endGame(
        this.driverHp <= 0 ? 'DRIVER KNOCKED OUT!' : 'AMBASSADOR WRECKED!',
        this.driverHp <= 0
          ? 'The angry Mumbai crowd beat you up! Watch your rash driving next time.'
          : 'Too many potholes and stones wrecked your Kaali-Peeli!'
      );
    }
  }

  _flashVignette(cls) {
    const el = document.getElementById('damage-vignette');
    el.classList.remove('flash', 'pothole-flash');
    void el.offsetWidth;
    el.classList.add(cls);
    setTimeout(() => el.classList.remove(cls), 220);
  }

  _endGame(title, reason) {
    this.state = 'gameover';
    this.speed = 0;
    this._cgStop();
    if (this.cash > this.bestCash) {
      this.bestCash = this.cash;
      this._sdkSet('mumbai_rickshaw_best', this.bestCash);
    }
    this.lifetimeTrips += this.tripsCompleted;
    this.lifetimeMissions += this.missionsCompleted;
    this._sdkSet('mumbai_rickshaw_total_trips', this.lifetimeTrips);
    this._sdkSet('mumbai_rickshaw_total_missions', this.lifetimeMissions);
    document.getElementById('hud').classList.add('hidden');
    document.getElementById('gameover-title').textContent = title;
    document.getElementById('gameover-reason').textContent = reason;
    document.getElementById('final-cash').textContent = `₹${this.cash}`;
    document.getElementById('final-best').textContent = `₹${this.bestCash}`;
    document.getElementById('final-trips').textContent = this.tripsCompleted;
    const revBtn = document.getElementById('btn-revive');
    const canShowRevive = Boolean(this._cgSDK()?.ad && !this.hasAdblock && !this.reviveUsed);
    if (revBtn) revBtn.classList.toggle('hidden', !canShowRevive);
    document.getElementById('gameover-screen').classList.remove('hidden');
  }

  spawnShout(worldX, worldZ, text, kind = '') {
    const now = performance.now();
    // Rate-limit angry/chatter shouts so screen never gets spammed
    if (kind !== 'cash' && now - this.lastShoutTime < 1100) return;
    const container = document.getElementById('shout-container');
    while (container.children.length >= 3) {
      container.firstChild.remove();
    }
    if (kind !== 'cash') this.lastShoutTime = now;

    const v = new THREE.Vector3(worldX, 2.3, worldZ);
    v.project(this.camera);
    if (v.z > 1) return;
    const x = (v.x * 0.5 + 0.5) * window.innerWidth;
    const y = (-v.y * 0.5 + 0.5) * window.innerHeight;
    if (x < 0 || x > window.innerWidth || y < 0 || y > window.innerHeight) return;

    const div = document.createElement('div');
    div.className = `shout-bubble ${kind}`;
    div.textContent = text;
    div.style.left = `${x}px`;
    div.style.top = `${y}px`;
    container.appendChild(div);
    setTimeout(() => div.remove(), 1700);
  }

  _updatePhysics(dt, time) {
    const forward = (this.keys['KeyW'] || this.keys['ArrowUp']) ? 1 : 0;
    const backward = (this.keys['KeyS'] || this.keys['ArrowDown']) ? 1 : 0;
    const left = (this.keys['KeyA'] || this.keys['ArrowLeft']) ? 1 : 0;
    const right = (this.keys['KeyD'] || this.keys['ArrowRight']) ? 1 : 0;
    const steerInput = left - right;
    const brake = this.keys['Space'] || this.keys[' '] ? 1 : 0;
    const wantNitro = (this.keys['shift'] || this.keys['ShiftLeft'] || this.keys['ShiftRight']) && forward > 0 && !brake && this.nitro > 1;

    this.isNitro = Boolean(wantNitro);
    const nitroLines = document.getElementById('nitro-lines');
    if (this.isNitro) {
      this.nitro = Math.max(0, this.nitro - dt * 28);
      this.nitroSeconds += dt;
      nitroLines.classList.add('active');
      this._spawnNitroFlame();
      if (this.activeTrip && Math.random() < dt * 0.65) {
        const nq = NITRO_PASSENGER_QUOTES[Math.floor(Math.random() * NITRO_PASSENGER_QUOTES.length)];
        this.spawnShout(this.taxiPos.x, this.taxiPos.z, nq, 'angry');
      }
    } else {
      this.nitro = Math.min(100, this.nitro + dt * 11);
      nitroLines.classList.remove('active');
    }

    // Acceleration & Braking (with Nitro Boost & Speed Upgrades!)
    const maxSpeed = (this.isNitro ? 44 : 30) + this.speedUpgrade;
    const accel = (this.isNitro ? 42 : 22) + this.speedUpgrade * 0.6;
    if (forward > 0) {
      this.speed += accel * forward * dt;
    } else if (backward > 0) {
      this.speed -= 16 * backward * dt;
    } else {
      this.speed *= Math.pow(0.28, dt);
    }

    if (brake) {
      this.speed *= Math.pow(0.05, dt);
    }

    this.speed = Math.max(-12, Math.min(maxSpeed, this.speed));
    this.taxi.tailMat.emissiveIntensity = (brake || backward > 0) ? 2.0 : 0.6;

    // Steering (supports both digital keys and analog joystick)
    const targetSteer = steerInput * 0.52;
    this.steerAngle += (targetSteer - this.steerAngle) * Math.min(1, dt * 10);
    const turnFactor = Math.min(1, Math.abs(this.speed) / 6) * (this.speed >= 0 ? 1 : -1);
    this.taxiYaw += this.steerAngle * 3.1 * turnFactor * dt;

    // Move
    const dirX = -Math.sin(this.taxiYaw);
    const dirZ = -Math.cos(this.taxiYaw);
    const nextX = this.taxiPos.x + dirX * this.speed * dt;
    const nextZ = this.taxiPos.z + dirZ * this.speed * dt;

    // Stream infinite city chunks around taxi
    this.city.update(this.taxiPos.x, this.taxiPos.z);

    // Building & Sea Wall Collisions (No outer world limit — drive infinitely!)
    let blocked = false;
    for (const c of this.city.colliders) {
      if (nextX > c.minX - 1.1 && nextX < c.maxX + 1.1 && nextZ > c.minZ - 1.1 && nextZ < c.maxZ + 1.1) {
        blocked = true;
        break;
      }
    }

    if (blocked) {
      if (Math.abs(this.speed) > 10 && this.damageGrace <= 0) {
        this.damageGrace = 0.7;
        this.carCondition = Math.max(0, this.carCondition - 4.0 * this.armorMult);
        this.cameraShake = 0.35;
        this.audio.playHit();
        this._spawnHitSparks(nextX, nextZ);
      }
      this.speed = -this.speed * 0.35;
    } else {
      this.taxiPos.x = nextX;
      this.taxiPos.z = nextZ;
      this.distanceMeters += Math.abs(this.speed) * dt;
    }

    // Wheel spin & steering visual
    this.taxi.frontPivots.forEach((p) => { p.rotation.y = this.steerAngle; });
    this.taxi.wheels.forEach((w) => { w.rotation.x -= this.speed * dt * 2.2; });

    // Suspension bounce & body roll
    const springK = 140;
    const damping = 12;
    this.suspVel += (-springK * this.suspBounce - damping * this.suspVel) * dt;
    this.suspBounce += this.suspVel * dt;

    this.taxi.chassis.position.y = this.suspBounce;
    this.taxi.chassis.rotation.z = -this.steerAngle * (this.speed / maxSpeed) * 0.14;
    this.taxi.chassis.rotation.x = (forward - backward) * -0.025 + this.suspVel * 0.015;

    this.taxi.root.position.copy(this.taxiPos);
    this.taxi.root.rotation.y = this.taxiYaw;

    this.damageGrace = Math.max(0, this.damageGrace - dt);

    // Speed in KM/H & Rashness
    const speedKmh = Math.abs(this.speed) * 2.8;
    if (speedKmh > this.peakSpeed) this.peakSpeed = speedKmh;
    if (speedKmh > 48) {
      this.rashness = Math.min(100, this.rashness + dt * 11);
    } else {
      this.rashness = Math.max(0, this.rashness - dt * 6.5);
      if (this.rashness < 45 && this.driverHp > 0 && this.driverHp < 100) {
        this.driverHp = Math.min(100, this.driverHp + dt * 2.0);
      }
    }
    if (this.rashness > this.peakRage) this.peakRage = this.rashness;
    this.audio.updateEngine(speedKmh / 85);

    // Pothole check
    for (const ph of this.city.potholes) {
      ph.hitCooldown = Math.max(0, ph.hitCooldown - dt);
      const dist = Math.hypot(ph.x - this.taxiPos.x, ph.z - this.taxiPos.z);
      if (dist < ph.radius + 0.9 && speedKmh > 16 && ph.hitCooldown <= 0) {
        ph.hitCooldown = 1.6;
        this.potholesHit++;
        this.suspVel = -4.2;
        this.cameraShake = 0.4;
        this.audio.playPotholeThud(ph.waterFilled);
        this._flashVignette('pothole-flash');
        this.carCondition = Math.max(0, this.carCondition - (ph.waterFilled ? 4.5 : 3.5) * this.armorMult);
        this._spawnSplash(this.taxiPos.x, this.taxiPos.z, ph.waterFilled);

        if (this.activeTrip) {
          this.activeTrip.mood = Math.max(0, this.activeTrip.mood - 15);
          const pq = POTHOLE_PASSENGER_QUOTES[Math.floor(Math.random() * POTHOLE_PASSENGER_QUOTES.length)];
          this.spawnShout(this.taxiPos.x, this.taxiPos.z, pq, 'angry');
        }
        if (ph.waterFilled) {
          this.pedManager.triggerAreaAggro(this.taxiPos.x, this.taxiPos.z, 12, 2);
        }
      }
    }

    // AI Traffic update & ramming physics
    for (const t of this.city.traffic) {
      t.hitCooldown = Math.max(0, (t.hitCooldown || 0) - dt);
      if (Math.abs(t.vx) > 0.25 || Math.abs(t.vz) > 0.25) {
        t.mesh.position.x += t.vx * dt;
        t.mesh.position.z += t.vz * dt;
        t.mesh.rotation.y += t.spinVel * dt;
        t.vx *= Math.pow(0.12, dt);
        t.vz *= Math.pow(0.12, dt);
        t.spinVel *= Math.pow(0.14, dt);
      } else {
        t.vx = 0;
        t.vz = 0;
        t.spinVel = 0;
        // Smoothly realign vehicle to its proper lane direction
        if (t.baseRotY !== undefined) {
          t.mesh.rotation.y += (t.baseRotY - t.mesh.rotation.y) * Math.min(1, dt * 6);
        }
        if (t.axis === 'z') {
          t.mesh.position.z += t.dir * t.speed * dt;
        } else {
          t.mesh.position.x += t.dir * t.speed * dt;
        }
        // Stream distant traffic back onto nearby roads
        if (Math.hypot(t.mesh.position.x - this.taxiPos.x, t.mesh.position.z - this.taxiPos.z) > 180) {
          const road = Math.round((this.taxiPos[t.axis === 'z' ? 'x' : 'z'] + (Math.random() - 0.5) * 140) / BLOCK_SIZE) * BLOCK_SIZE;
          const lane = t.dir === 1 ? -4.2 : 4.2;
          const along = this.taxiPos[t.axis] + (Math.random() < 0.5 ? 1 : -1) * (105 + Math.random() * 40);
          if (t.axis === 'z') {
            t.mesh.position.set(road + lane, 0, along);
          } else {
            t.mesh.position.set(along, 0, road - lane);
          }
          if (t.baseRotY !== undefined) t.mesh.rotation.y = t.baseRotY;
        }
      }

      const dx = t.mesh.position.x - this.taxiPos.x;
      const dz = t.mesh.position.z - this.taxiPos.z;
      const td = Math.hypot(dx, dz);
      const hitRadius = t.type === 'bus' ? 3.5 : 2.5;
      t.nearMissCooldown = Math.max(0, (t.nearMissCooldown || 0) - dt);

      // Racing-past / Near-Miss bonus!
      if (td >= hitRadius && td < hitRadius + 2.6 && speedKmh > 55 && t.nearMissCooldown <= 0) {
        t.nearMissCooldown = 2.5;
        this._bumpCombo();
        const bonus = 15 * this.combo;
        this.cash += bonus;
        this.nearMisses++;
        this.nitro = Math.min(100, this.nitro + 12);
        this.spawnShout(this.taxiPos.x, this.taxiPos.z, `⚡ NEAR MISS ${this.combo}x! +₹${bonus}`, 'cash');
      }

      if (td < hitRadius && t.hitCooldown <= 0) {
        t.hitCooldown = 0.45;
        this.trafficHits++;
        const nx = dx / Math.max(0.1, td);
        const nz = dz / Math.max(0.1, td);
        const impact = Math.max(8, Math.abs(this.speed)) * (t.type === 'bus' ? 0.5 : 1.35);
        t.vx = nx * impact;
        t.vz = nz * impact;
        t.spinVel = (Math.random() - 0.5) * 8;

        this.speed = -this.speed * 0.35;
        this.taxiPos.x -= nx * 0.6;
        this.taxiPos.z -= nz * 0.6;
        if (this.damageGrace <= 0) {
          this.damageGrace = 0.7;
          this.carCondition = Math.max(0, this.carCondition - 5.0 * this.armorMult);
        }
        this.rashness = Math.min(100, this.rashness + 12);
        this.audio.playHit();
        this.audio.playHorn();
        this.cameraShake = 0.45;
        this._spawnHitSparks((this.taxiPos.x + t.mesh.position.x) * 0.5, (this.taxiPos.z + t.mesh.position.z) * 0.5);

        this.spawnShout(t.mesh.position.x, t.mesh.position.z, TRAFFIC_SHOUTS[Math.floor(Math.random() * TRAFFIC_SHOUTS.length)], 'angry');
      }
    }

    // Spin & collect 3D Coins & Nitro Orbs
    for (const pk of this.city.pickups) {
      if (pk.collected) continue;
      pk.mesh.rotation.y += 2.6 * dt;
      pk.mesh.position.y = 0.95 + Math.sin(time * 4 + pk.x) * 0.16;
      if (Math.hypot(pk.x - this.taxiPos.x, pk.z - this.taxiPos.z) < 2.2) {
        pk.collected = true;
        pk.mesh.visible = false;
        this._bumpCombo();
        this.audio.playCash();
        if (pk.type === 'coin') {
          const amt = 25 * this.combo;
          this.cash += amt;
          this.spawnShout(pk.x, pk.z, `🪙 +₹${amt}`, 'cash');
        } else {
          this.nitro = Math.min(100, this.nitro + 40);
          this.spawnShout(pk.x, pk.z, '⚡ +40% NITRO!', 'cash');
        }
      }
    }

    // Combo decay
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 1;
    }

    // Update pothole splash particles
    for (let i = this.splashParticles.length - 1; i >= 0; i--) {
      const sp = this.splashParticles[i];
      sp.life -= dt;
      sp.vy -= 18 * dt;
      sp.mesh.position.x += sp.vx * dt;
      sp.mesh.position.y += sp.vy * dt;
      sp.mesh.position.z += sp.vz * dt;
      if (sp.life <= 0 || sp.mesh.position.y < 0) {
        this.scene.remove(sp.mesh);
        this.splashParticles.splice(i, 1);
      }
    }

    // Active Trip drop-off check
    if (this.activeTrip) {
      const distToDrop = Math.hypot(
        this.activeTrip.dest.x - this.taxiPos.x,
        this.activeTrip.dest.z - this.taxiPos.z
      );
      document.getElementById('trip-dist').textContent = `${Math.round(distToDrop)}m`;
      const moodEl = document.getElementById('passenger-mood');
      moodEl.textContent =
        this.activeTrip.mood > 70 ? 'CHILL 😊' : this.activeTrip.mood > 35 ? 'ANNOYED 😠' : 'FURIOUS 🤬';

      if (distToDrop < 6.5 && speedKmh < 20) {
        const bonus = this.activeTrip.mood >= 80 ? 20 : 0;
        const earned = this.activeTrip.fare + bonus;
        this.cash += earned;
        this.tripsCompleted++;
        this._cgHappy();
        if (this.activeTrip.mood >= 75) this.smoothTrips++;
        this.audio.playCash();
        this.spawnShout(this.taxiPos.x, this.taxiPos.z, `TRIP DONE! +₹${earned}`, 'cash');
        this.activeTrip = null;
        this.dropBeacon.visible = false;
        this.taxi.taxiSignMat.emissiveIntensity = 0.8;
        document.getElementById('trip-banner').classList.add('hidden');
      }
    }

    // Repair Zone & Passenger Prompt
    this.nearRepairZone = null;
    for (const rz of this.city.repairZones) {
      if (Math.hypot(rz.x - this.taxiPos.x, rz.z - this.taxiPos.z) < 6.5) {
        this.nearRepairZone = rz;
        break;
      }
    }

    const promptEl = document.getElementById('action-prompt');
    const promptTxt = document.getElementById('action-prompt-text');
    const nearPass = !this.activeTrip && this.pedManager.getNearestPassenger(this.taxiPos.x, this.taxiPos.z, 8.5);
    if (this.nearRepairZone) {
      promptEl.classList.remove('hidden');
      promptTxt.textContent = `${this.nearRepairZone.name} (₹30 Repair & Chai)`;
    } else if (nearPass) {
      promptEl.classList.remove('hidden');
      promptTxt.textContent = 'Bargain with Passenger';
    } else {
      promptEl.classList.add('hidden');
    }

    const touchAsk = document.getElementById('touch-ask-btn');
    if (touchAsk) {
      touchAsk.classList.toggle('ready', Boolean(nearPass || this.nearRepairZone));
    }

    // First-Minute Guided Objective Pill (adapts text for Mobile vs Desktop)
    const guideEl = document.getElementById('first-min-guide');
    const guideTxt = document.getElementById('guide-step-text');
    if (guideEl && guideTxt) {
      if (this.tutorialSkipped || this.tripsCompleted >= 1) {
        guideEl.classList.add('hidden');
      } else if (this.activeTrip) {
        guideTxt.textContent = `🟢 Step 3: Follow the Green Beam to ${this.activeTrip.dest.name}!`;
      } else if (nearPass) {
        guideTxt.textContent = this.isMobileDevice
          ? '💬 Step 2: Tap "Bargain with Passenger" below!'
          : '💬 Step 2: Press E (or tap below) to Bargain & Pick Up!';
      } else {
        guideTxt.textContent = this.isMobileDevice
          ? '🚲 Step 1: Hold ▲ to pedal to the Yellow Beam Passenger!'
          : '🚲 Step 1: Pedal forward (W / ▲) to the Yellow Beam Passenger!';
      }
    }

    // Update Pedestrians & Angry Mob
    this.pedManager.update(dt, time, this.taxiPos.x, this.taxiPos.z, speedKmh, this.rashness);

    if (this.carCondition <= 0 || this.driverHp <= 0) {
      this._endGame(
        this.driverHp <= 0 ? 'DRIVER KNOCKED OUT!' : 'AMBASSADOR WRECKED!',
        'Your shift has ended on the streets of Mumbai.'
      );
    }

    // Update Wind-Slanted Rain & Thunderstorm Lightning + Thunder
    if (this.rainPoints.visible) {
      this.rainPoints.position.set(this.taxiPos.x, 0, this.taxiPos.z);
      const pos = this.rainPoints.geometry.attributes.position;
      const fallSpeed = this.weather === 'thunder' ? 46 : 34;
      const windX = this.weather === 'thunder' ? -9 : -4;
      for (let i = 0; i < pos.count; i++) {
        let x = pos.getX(i) + windX * dt;
        let y = pos.getY(i) - fallSpeed * dt;
        if (y < 0) y = 35;
        if (x < -45) x += 90;
        pos.setX(i, x);
        pos.setY(i, y);
      }
      pos.needsUpdate = true;

      if (this.weather === 'thunder') {
        if (Math.random() < dt * 0.22) {
          this.hemiLight.intensity = 3.4;
          this.scene.background.setHex(0xdff9fb);
          this.audio.playThunder();
        } else {
          this.hemiLight.intensity += (0.45 - this.hemiLight.intensity) * Math.min(1, dt * 8);
          this.scene.background.lerp(new THREE.Color(0x1e2736), Math.min(1, dt * 8));
        }
      }
    }

    this._updateHUD(speedKmh);
    this._updateMinimap();
  }

  _bumpCombo() {
    this.combo = Math.min(5, this.combo + 1);
    this.comboTimer = 5.5;
  }

  _spawnSplash(x, z, isWater) {
    const color = isWater ? 0x8ecae6 : 0x5c5042;
    const mat = new THREE.MeshBasicMaterial({ color });
    const geo = new THREE.BoxGeometry(0.18, 0.18, 0.18);
    for (let i = 0; i < 12; i++) {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x + (Math.random() - 0.5) * 1.4, 0.25, z + (Math.random() - 0.5) * 1.4);
      this.scene.add(m);
      this.splashParticles.push({
        mesh: m,
        vx: (Math.random() - 0.5) * 7,
        vy: 3.5 + Math.random() * 4.5,
        vz: (Math.random() - 0.5) * 7,
        life: 0.65,
      });
    }
  }

  _spawnHitSparks(x, z) {
    const geo = new THREE.BoxGeometry(0.16, 0.16, 0.16);
    for (let i = 0; i < 14; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xffd32a : 0xff5e57 });
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, 0.7, z);
      this.scene.add(m);
      this.splashParticles.push({
        mesh: m,
        vx: (Math.random() - 0.5) * 12,
        vy: 3 + Math.random() * 6,
        vz: (Math.random() - 0.5) * 12,
        life: 0.55,
      });
    }
  }

  _spawnNitroFlame() {
    const sinY = Math.sin(this.taxiYaw);
    const cosY = Math.cos(this.taxiYaw);
    const geo = new THREE.BoxGeometry(0.22, 0.22, 0.22);
    for (let i = 0; i < 2; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: i === 0 ? 0x00f5d4 : 0x00a8ff });
      const m = new THREE.Mesh(geo, mat);
      m.position.set(
        this.taxiPos.x + sinY * 1.4 + (Math.random() - 0.5) * 0.4,
        0.55 + Math.random() * 0.25,
        this.taxiPos.z + cosY * 1.4 + (Math.random() - 0.5) * 0.4
      );
      this.scene.add(m);
      this.splashParticles.push({
        mesh: m,
        vx: sinY * 8 + (Math.random() - 0.5) * 2,
        vy: 0.8 + Math.random() * 1.2,
        vz: cosY * 8 + (Math.random() - 0.5) * 2,
        life: 0.35,
      });
    }
  }

  _updateCamera(dt) {
    // Dynamic Nitro FOV warp + Portrait FOV compensation so both orientations show full road width
    const portraitBoost = this.camera.aspect < 1 ? 18 : 0;
    const targetFov = (this.isNitro ? 80 : this.cameraMode === 1 ? 74 : 62) + portraitBoost;
    if (Math.abs(this.camera.fov - targetFov) > 0.2) {
      this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, dt * 7);
      this.camera.updateProjectionMatrix();
    }
    const sinY = Math.sin(this.taxiYaw);
    const cosY = Math.cos(this.taxiYaw);

    // Driver's First-Person View (over-the-shoulder POV showing driver's arms/gamcha & handlebars!)
    if (this.cameraMode === 1) {
      const eyeX = this.taxiPos.x + sinY * 0.24;
      const eyeY = this.taxiPos.y + 1.9 + this.suspBounce;
      const eyeZ = this.taxiPos.z + cosY * 0.24;
      this.camera.position.set(eyeX, eyeY, eyeZ);

      if (this.cameraShake > 0) {
        this.camera.position.x += (Math.random() - 0.5) * this.cameraShake * 0.4;
        this.camera.position.y += (Math.random() - 0.5) * this.cameraShake * 0.4;
        this.cameraShake = Math.max(0, this.cameraShake - dt * 2.2);
      }

      const lookX = this.taxiPos.x - sinY * 12;
      const lookY = this.taxiPos.y + 0.85;
      const lookZ = this.taxiPos.z - cosY * 12;
      this.camera.lookAt(lookX, lookY, lookZ);
      return;
    }

    let dist = 9.0;
    let height = 4.4;
    let lookAhead = 6;
    if (this.cameraMode === 2) {
      dist = 5.5;
      height = 2.8;
      lookAhead = 10;
    } else if (this.cameraMode === 3) {
      dist = 17;
      height = 11.5;
      lookAhead = 4;
    }

    const desiredPos = new THREE.Vector3(
      this.taxiPos.x + sinY * dist,
      this.taxiPos.y + height,
      this.taxiPos.z + cosY * dist
    );
    this.camera.position.lerp(desiredPos, Math.min(1, dt * 8));

    if (this.cameraShake > 0) {
      this.camera.position.x += (Math.random() - 0.5) * this.cameraShake;
      this.camera.position.y += (Math.random() - 0.5) * this.cameraShake;
      this.cameraShake = Math.max(0, this.cameraShake - dt * 2.2);
    }

    const target = new THREE.Vector3(
      this.taxiPos.x - sinY * lookAhead,
      this.taxiPos.y + 1.4,
      this.taxiPos.z - cosY * lookAhead
    );
    this.camera.lookAt(target);
  }

  _getMissionPool() {
    return [
      { id: 'speed70', title: 'Mumbai Express', desc: (v) => `Hit 70 KM/H on the avenues (${Math.min(70, Math.round(v))}/70)`, reward: 100, target: 70, getRaw: () => this.peakSpeed, relative: false },
      { id: 'speed100', title: 'Turbo Rickshaw', desc: (v) => `Hit 100 KM/H with Nitro! (${Math.min(100, Math.round(v))}/100)`, reward: 180, target: 100, getRaw: () => this.peakSpeed, relative: false },
      { id: 'speed115', title: 'Rocket Wallah', desc: (v) => `Blast to 115 KM/H! (${Math.min(115, Math.round(v))}/115)`, reward: 220, target: 115, getRaw: () => this.peakSpeed, relative: false },
      { id: 'trips1', title: 'First Fare', desc: (v) => `Drop off 1 passenger (${Math.min(1, v)}/1)`, reward: 90, target: 1, getRaw: () => this.tripsCompleted, relative: true },
      { id: 'trips2', title: 'Morning Rush', desc: (v) => `Complete 2 passenger trips (${Math.min(2, v)}/2)`, reward: 150, target: 2, getRaw: () => this.tripsCompleted, relative: true },
      { id: 'trips4', title: 'Dadar Shift Boss', desc: (v) => `Complete 4 passenger trips (${Math.min(4, v)}/4)`, reward: 320, target: 4, getRaw: () => this.tripsCompleted, relative: true },
      { id: 'haggle1', title: 'Tough Negotiator', desc: (v) => `Win 1 haggle with a passenger (${Math.min(1, v)}/1)`, reward: 120, target: 1, getRaw: () => this.hagglesWon, relative: true },
      { id: 'haggle3', title: 'Bazaar Shark', desc: (v) => `Win 3 passenger haggles (${Math.min(3, v)}/3)`, reward: 260, target: 3, getRaw: () => this.hagglesWon, relative: true },
      { id: 'smooth1', title: 'Smooth Operator', desc: (v) => `Finish 1 chill trip (mood ≥ 75%) (${Math.min(1, v)}/1)`, reward: 140, target: 1, getRaw: () => this.smoothTrips, relative: true },
      { id: 'nearmiss3', title: 'Bazaar Daredevil', desc: (v) => `Pull off 3 Near-Misses (${Math.min(3, v)}/3)`, reward: 160, target: 3, getRaw: () => this.nearMisses, relative: true },
      { id: 'nearmiss6', title: 'Traffic Weaver', desc: (v) => `Pull off 6 Near-Misses (${Math.min(6, v)}/6)`, reward: 280, target: 6, getRaw: () => this.nearMisses, relative: true },
      { id: 'bell5', title: 'Tring-Tring Raja', desc: (v) => `Ring your rickshaw bell 5 times (${Math.min(5, v)}/5)`, reward: 80, target: 5, getRaw: () => this.bellRings, relative: true },
      { id: 'bell12', title: 'Noise Pollution', desc: (v) => `Ring your bell 12 times (${Math.min(12, v)}/12)`, reward: 130, target: 12, getRaw: () => this.bellRings, relative: true },
      { id: 'nitro3', title: 'Nitro Blaster', desc: (v) => `Use Nitro for 3 seconds (${Math.min(3, v.toFixed(1))}/3s)`, reward: 130, target: 3, getRaw: () => this.nitroSeconds, relative: true },
      { id: 'nitro6', title: 'Turbo Pedaler', desc: (v) => `Use Nitro for 6 seconds (${Math.min(6, v.toFixed(1))}/6s)`, reward: 210, target: 6, getRaw: () => this.nitroSeconds, relative: true },
      { id: 'rage60', title: 'Street Menace', desc: (v) => `Reach 60 Public Rage (${Math.min(60, Math.round(v))}/60)`, reward: 150, target: 60, getRaw: () => this.rashness, relative: false },
      { id: 'rage85', title: 'Rash & Furious', desc: (v) => `Reach 85 Public Rage (${Math.min(85, Math.round(v))}/85)`, reward: 240, target: 85, getRaw: () => this.rashness, relative: false },
      { id: 'dist400', title: 'Marine Drive Cruise', desc: (v) => `Pedal 400m through Mumbai (${Math.min(400, Math.round(v))}/400m)`, reward: 110, target: 400, getRaw: () => this.distanceMeters, relative: true },
      { id: 'dist900', title: 'Mumbai Marathon', desc: (v) => `Pedal 900m across the city (${Math.min(900, Math.round(v))}/900m)`, reward: 230, target: 900, getRaw: () => this.distanceMeters, relative: true },
      { id: 'launch2', title: 'Fly Away!', desc: (v) => `Launch 2 pedestrians flying (${Math.min(2, v)}/2)`, reward: 140, target: 2, getRaw: () => this.pedsLaunched, relative: true },
      { id: 'launch5', title: 'Bazaar Bowling', desc: (v) => `Launch 5 pedestrians flying (${Math.min(5, v)}/5)`, reward: 260, target: 5, getRaw: () => this.pedsLaunched, relative: true },
      { id: 'crash2', title: 'Bumper Rickshaw', desc: (v) => `Ram 2 traffic vehicles (${Math.min(2, v)}/2)`, reward: 120, target: 2, getRaw: () => this.trafficHits, relative: true },
      { id: 'pothole4', title: 'BMC Survivor', desc: (v) => `Survive hitting 4 potholes (${Math.min(4, v)}/4)`, reward: 110, target: 4, getRaw: () => this.potholesHit, relative: true },
      { id: 'earn500', title: 'Mumbai Hustler', desc: (v) => `Earn ₹500 more (${Math.min(500, v)}/500)`, reward: 250, target: 500, getRaw: () => this.cash, relative: true },
    ];
  }

  _pickNextMission() {
    const pool = this._getMissionPool().filter((m) => m.id !== this.lastMissionId);
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    this.currentMission = chosen;
    this.lastMissionId = chosen.id;
    this.missionBaseVal = chosen.relative ? chosen.getRaw() : 0;
    if (chosen.id === 'speed70' || chosen.id === 'speed100') this.peakSpeed = 0;
  }

  _updateMissions() {
    if (!this.currentMission) this._pickNextMission();
    const m = this.currentMission;
    const val = Math.max(0, m.getRaw() - this.missionBaseVal);
    const pct = Math.min(100, (val / m.target) * 100);

    document.getElementById('mission-title').textContent = m.title;
    document.getElementById('mission-desc').textContent = m.desc(val);
    document.getElementById('mission-reward').textContent = `+₹${m.reward}`;
    document.getElementById('mission-bar').style.width = `${pct}%`;

    if (val >= m.target) {
      this.cash += m.reward;
      this.missionsCompleted++;
      this._cgHappy();
      this.audio.playCash();
      this.spawnShout(this.taxiPos.x, this.taxiPos.z, `MISSION COMPLETE! +₹${m.reward}`, 'cash');
      this._pickNextMission();
    }
  }

  _updateHUD(speedKmh) {
    this._updateMissions();
    const hpText = document.getElementById('hp-text');
    const hpBar = document.getElementById('hp-bar');
    if (hpText) hpText.textContent = `${Math.round(this.driverHp)}%`;
    if (hpBar) hpBar.style.width = `${this.driverHp}%`;

    document.getElementById('car-text').textContent = `${Math.round(this.carCondition)}%`;
    document.getElementById('car-bar').style.width = `${this.carCondition}%`;
    document.getElementById('coins-text').textContent = `${this.cash}`;
    const comboEl = document.getElementById('combo-badge');
    if (comboEl) {
      if (this.combo > 1) {
        comboEl.textContent = `${this.combo}x`;
        comboEl.classList.remove('hidden');
      } else {
        comboEl.classList.add('hidden');
      }
    }
    document.getElementById('cash-text').textContent = `₹${this.cash}`;
    document.getElementById('trips-text').textContent = `${this.tripsCompleted}`;
    document.getElementById('missions-text').textContent = `${this.missionsCompleted}`;
    document.getElementById('meter-text').textContent = this.activeTrip ? `₹${this.activeTrip.fare}` : 'vacant';
    document.getElementById('speed-val').textContent = Math.round(speedKmh);
    const arc = document.getElementById('speed-arc');
    if (arc) {
      const ratio = Math.min(1, speedKmh / 125);
      arc.style.strokeDashoffset = `${314 - ratio * 314}`;
    }
    document.getElementById('district-name').textContent = getDistrictName(this.taxiPos.x, this.taxiPos.z);

    document.getElementById('rage-bar').style.width = `${this.rashness}%`;
    const rageEl = document.getElementById('rage-status');
    rageEl.textContent =
      this.rashness > 70 ? 'MOB FURIOUS!' : this.rashness > 35 ? 'RASH DRIVING' : 'CALM';

    document.getElementById('nitro-bar').style.width = `${this.nitro}%`;
    document.getElementById('nitro-status').textContent = this.isNitro
      ? 'BOOSTING!'
      : this.nitro > 20
      ? 'READY'
      : 'RECHARGING';
  }

  _updateMinimap() {
    const canvas = document.getElementById('minimap');
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    const range = 220; // ±220m live radar centered on taxi
    const scale = w / (range * 2);
    const toMapX = (wx) => (wx - this.taxiPos.x) * scale + w / 2;
    const toMapZ = (wz) => (wz - this.taxiPos.z) * scale + h / 2;

    ctx.fillStyle = '#17191e';
    ctx.fillRect(0, 0, w, h);

    // Streaming Roads in all 4 directions
    ctx.strokeStyle = '#383c47';
    ctx.lineWidth = 6;
    const startX = Math.floor((this.taxiPos.x - range) / BLOCK_SIZE) * BLOCK_SIZE;
    const endX = Math.ceil((this.taxiPos.x + range) / BLOCK_SIZE) * BLOCK_SIZE;
    for (let rx = startX; rx <= endX; rx += BLOCK_SIZE) {
      const mx = toMapX(rx);
      ctx.beginPath();
      ctx.moveTo(mx, 0);
      ctx.lineTo(mx, h);
      ctx.stroke();
    }

    const startZ = Math.floor((this.taxiPos.z - range) / BLOCK_SIZE) * BLOCK_SIZE;
    const endZ = Math.ceil((this.taxiPos.z + range) / BLOCK_SIZE) * BLOCK_SIZE;
    for (let rz = startZ; rz <= endZ; rz += BLOCK_SIZE) {
      const mz = toMapZ(rz);
      ctx.beginPath();
      ctx.moveTo(0, mz);
      ctx.lineTo(w, mz);
      ctx.stroke();
    }

    // Potholes
    ctx.fillStyle = '#ff8c00';
    for (const ph of this.city.potholes) {
      ctx.fillRect(toMapX(ph.x) - 1.5, toMapZ(ph.z) - 1.5, 3, 3);
    }

    // Hailing Passengers
    ctx.fillStyle = '#f7c600';
    for (const p of this.pedManager.passengers) {
      if (!p.active) continue;
      ctx.beginPath();
      ctx.arc(toMapX(p.x), toMapZ(p.z), 3.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Angry Mob Chasers
    ctx.fillStyle = '#ff3b30';
    for (const p of this.pedManager.peds) {
      if (!p.angry) continue;
      ctx.beginPath();
      ctx.arc(toMapX(p.x), toMapZ(p.z), 3.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Active Drop-off (clamped to radar edge if far)
    if (this.activeTrip) {
      const dx = Math.max(6, Math.min(w - 6, toMapX(this.activeTrip.dest.x)));
      const dz = Math.max(6, Math.min(h - 6, toMapZ(this.activeTrip.dest.z)));
      ctx.fillStyle = '#2ecc71';
      ctx.beginPath();
      ctx.arc(dx, dz, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Player Taxi Arrow (always centered)
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.rotate(-this.taxiYaw);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(4.5, 5);
    ctx.lineTo(-4.5, 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  _animate() {
    requestAnimationFrame(() => this._animate());
    const dt = Math.min(0.05, this.clock.getDelta());
    const time = this.clock.elapsedTime;

    if (this.state === 'playing') {
      this._updatePhysics(dt, time);
      this._updateCamera(dt);
    } else if (this.state === 'menu') {
      // Slow scenic orbit around the Kaali-Peeli Ambassador on the start screen
      const angle = time * 0.25;
      this.camera.position.set(
        this.taxiPos.x + Math.sin(angle) * 9,
        3.6,
        this.taxiPos.z + Math.cos(angle) * 9
      );
      this.camera.lookAt(this.taxiPos.x, 1.1, this.taxiPos.z);
    }

    this.renderer.render(this.scene, this.camera);
  }
}

new MumbaiTaxiGame();
