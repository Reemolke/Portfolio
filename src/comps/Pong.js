import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useLanguage } from '../context/LanguageContext';

// --- Configuración del Juego ---
const CIRCLE_RADIUS = 250;
const BALL_RADIUS = 10;
const PADDLE_SIZE_RAD = Math.PI / 6;
const PADDLE_THICKNESS = 12;

// Ajustes de velocidad
const INITIAL_SPEED = 3.5;
const CENTER_X = 400;
const CENTER_Y = 300;

// Colores
const COLOR_BG = '#0a0e27';
const COLOR_CIRCLE = '#1a1f3a';
const COLOR_BALL = '#ffffff';
const COLOR_PADDLE = '#3b82f6';
const COLOR_TEXT = '#ffffff';

// --- Componentes de Audio ---

function AudioVisualizer({ analyserData }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const width = canvas.width;
    const height = canvas.height;
    const centerX = width / 2;
    const centerY = height / 2;
    const radius = 50; // Radio del círculo central

    // Limpiar
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#111633';
    ctx.fillRect(0, 0, width, height);

    if (!analyserData || analyserData.length === 0) {
      // Dibujar círculo base estático si no hay data
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
      ctx.fillStyle = '#1a1f3a';
      ctx.fill();
      ctx.strokeStyle = '#3b82f6';
      ctx.lineWidth = 2;
      ctx.stroke();
      return;
    }

    // Dibujar forma de onda continua circular con simetría cuádruple (Arriba/Abajo reflejados, Izq/Der reflejados)
    // Bass en Top y Bottom. Treble en Left y Right.
    // Esto asegura que "lo mismo que pase arriba pase abajo" y el "inicio" (Bass) esté en Top-Mid.

    const barCount = analyserData.length;

    ctx.beginPath();

    // Vamos a dibujar el loop completo en 4 cuadrantes.

    // 1. Top (Bass) -> Right (Treble)
    for (let i = 0; i < barCount; i++) {
      const value = analyserData[i];
      const trebleBoost = 1 + (i / barCount) * 1.5;
      const barHeight = (value / 255) * 90 * trebleBoost;

      // -PI/2 (Top) -> 0 (Right)
      const angle = -Math.PI / 2 + (i / barCount) * (Math.PI / 2);

      const r = radius + barHeight;
      const x = centerX + Math.cos(angle) * r;
      const y = centerY + Math.sin(angle) * r;

      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }

    // 2. Right (Treble) -> Bottom (Bass)
    for (let i = barCount - 1; i >= 0; i--) {
      const value = analyserData[i];
      const trebleBoost = 1 + (i / barCount) * 1.5;
      const barHeight = (value / 255) * 90 * trebleBoost;

      // 0 (Right) -> PI/2 (Bottom)
      // Mapeo inverso de i
      const normalizedI = (barCount - 1 - i) / barCount;
      const angle = 0 + normalizedI * (Math.PI / 2);

      const r = radius + barHeight;
      const x = centerX + Math.cos(angle) * r;
      const y = centerY + Math.sin(angle) * r;
      ctx.lineTo(x, y);
    }

    // 3. Bottom (Bass) -> Left (Treble)
    for (let i = 0; i < barCount; i++) {
      const value = analyserData[i];
      const trebleBoost = 1 + (i / barCount) * 1.5;
      const barHeight = (value / 255) * 90 * trebleBoost;

      // PI/2 (Bottom) -> PI (Left)
      const angle = Math.PI / 2 + (i / barCount) * (Math.PI / 2);

      const r = radius + barHeight;
      const x = centerX + Math.cos(angle) * r;
      const y = centerY + Math.sin(angle) * r;
      ctx.lineTo(x, y);
    }

    // 4. Left (Treble) -> Top (Bass)
    for (let i = barCount - 1; i >= 0; i--) {
      const value = analyserData[i];
      const trebleBoost = 1 + (i / barCount) * 1.5;
      const barHeight = (value / 255) * 90 * trebleBoost;

      // PI (Left) -> 3PI/2 (Top)
      const normalizedI = (barCount - 1 - i) / barCount;
      const angle = Math.PI + normalizedI * (Math.PI / 2);

      const r = radius + barHeight;
      const x = centerX + Math.cos(angle) * r;
      const y = centerY + Math.sin(angle) * r;
      ctx.lineTo(x, y);
    }

    ctx.closePath();

    // Estilo: Gradiente Vertical (Rojo Arriba -> Verde Abajo)
    const gradient = ctx.createLinearGradient(centerX, centerY - radius, centerX, centerY + radius);
    gradient.addColorStop(0, '#ff0000'); // Rojo (Top)
    gradient.addColorStop(0.5, '#ffff00'); // Amarillo (Mid)
    gradient.addColorStop(1, '#00ff00'); // Verde (Bottom)

    // Relleno con opacidad
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = gradient;
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = gradient;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Círculo central encima
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius * 0.9, 0, Math.PI * 2);
    ctx.fillStyle = '#111633';
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1;
    ctx.stroke();
  }, [analyserData]);

  return (
    <div className="glass-panel" style={{
      width: '250px',
      height: '300px',
      display: 'flex',
      flexDirection: 'column',
      gap: '10px',
      alignItems: 'center' // Centrar contenido
    }}>
      <h3 style={{ margin: 0, color: 'white', fontSize: '1rem', textAlign: 'center' }}>
        🔮 Visualizer
      </h3>
      <canvas
        ref={canvasRef}
        width={230}
        height={230} // Cuadrado para que el círculo quede bien
        style={{ width: '230px', height: '230px' }}
      />
    </div>
  );
}

function MP3Playlist({ playlist, setPlaylist, currentIndex, onDelete, playTrack }) {
  const { t } = useLanguage();
  const fileInputRef = useRef(null);

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files);
    if (files.length > 0) {
      // Crear URLs para los archivos
      const newTracks = files.map(file => ({
        id: Date.now() + Math.random(),
        title: file.name.replace(/\.[^/.]+$/, ""),
        file: file,
        url: URL.createObjectURL(file)
      }));
      setPlaylist(prev => [...prev, ...newTracks]);
    }
    // Limpiar input
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="glass-panel" style={{
      width: '350px',
      height: '600px',
      display: 'flex',
      flexDirection: 'column',
      gap: '15px',
      overflow: 'hidden'
    }}>
      <h3 style={{
        margin: '0 0 10px 0',
        color: '#ffffff',
        fontSize: '1.2rem',
        textAlign: 'center'
      }}>
        🎵 Playlist MP3
      </h3>

      {/* Botón Upload */}
      <div style={{ display: 'flex', gap: '8px', justifyContent: 'center' }}>
        <input
          type="file"
          accept="audio/mp3,audio/*"
          multiple
          onChange={handleFileChange}
          style={{ display: 'none' }}
          ref={fileInputRef}
        />
        <button
          onClick={() => fileInputRef.current?.click()}
          className="btn btn-primary"
          style={{ width: '100%' }}
        >
          📂 {t('pong.addSongs')}
        </button>
      </div>

      {/* Lista de Reproducción */}
      <div style={{
        flex: 1,
        overflowY: 'auto',
        display: 'flex',
        flexDirection: 'column',
        gap: '8px'
      }}>
        {playlist.length === 0 ? (
          <p style={{
            textAlign: 'center',
            color: '#888',
            fontSize: '0.9rem',
            marginTop: '20px'
          }}>
            {t('pong.dragDrop')}
          </p>
        ) : (
          playlist.map((track, index) => (
            <div
              key={track.id}
              style={{
                padding: '10px',
                backgroundColor: index === currentIndex ? 'rgba(59, 130, 246, 0.2)' : 'rgba(255,255,255,0.05)',
                borderRadius: '8px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '10px',
                border: index === currentIndex ? '1px solid var(--primary)' : '1px solid transparent',
                cursor: 'pointer'
              }}
              onClick={() => playTrack(index)} // Make track clickable
            >
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{
                  margin: 0,
                  color: '#ffffff',
                  fontSize: '0.85rem',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                  fontWeight: index === currentIndex ? 'bold' : 'normal'
                }}>
                  {index === currentIndex && '▶ '}
                  {track.title}
                </p>
              </div>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete(track.id);
                }}
                style={{
                  padding: '4px 8px',
                  backgroundColor: '#ef4444',
                  color: 'white',
                  border: 'none',
                  borderRadius: '12px',
                  cursor: 'pointer',
                  fontSize: '0.75rem'
                }}
              >
                ✕
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}



// --- Main Pong Component ---

function Pong() {
  const { t } = useLanguage();
  const canvasRef = useRef(null);
  const rafRef = useRef(null);
  const lastTimeRef = useRef(null);

  // Estado del juego
  const [score, setScore] = useState(0);
  const [gameOver, setGameOver] = useState(true);

  // Estado de Audio
  const [playlist, setPlaylist] = useState([]);
  const [currentSongIndex, setCurrentSongIndex] = useState(0);
  const [analyserData, setAnalyserData] = useState([]); // Datos para el visualizador

  // Refs de Audio
  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);
  const sourceRef = useRef(null);
  const audioBufferRef = useRef(null);
  const startTimeRef = useRef(0);
  const isPlayingRef = useRef(false);

  // Refs para análisis de ritmo (Beat Detection)
  const beatTimeRef = useRef(0);       // Momento del último beat (segundos)
  const beatIntervalRef = useRef(0);   // Intervalo estimado entre beats (segundos)
  const isBeatRef = useRef(false);     // Flag para evitar múltiples triggers por un solo golpe
  const audioEnergyRef = useRef(0);    // Energía promedio (para fallback/speed)

  // Refs para la lógica del juego
  const paddleAngle = useRef(Math.PI / 2);
  const paddleAnglePrev = useRef(Math.PI / 2);
  const paddleAngularVelocity = useRef(0);
  const ballRef = useRef({
    x: CENTER_X,
    y: CENTER_Y,
    vx: 0,
    vy: 0,
  });

  // Efectos visuales & Inputs
  const ripplesRef = useRef([]);
  const keysPressed = useRef({});

  const center = { x: CENTER_X, y: CENTER_Y };

  // --- AUDIO LOGIC ---

  // Inicializar Contexto de Audio
  const initAudio = () => {
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)();
      analyserRef.current = audioContextRef.current.createAnalyser();
      analyserRef.current.fftSize = 256; // Aumentar resolución para mejor detección de bajos
      analyserRef.current.smoothingTimeConstant = 0.8;
    }
  };

  // Cargar y reproducir track
  const playTrack = async (index) => {
    if (!playlist[index] || !audioContextRef.current) return;

    // Resetear contadores de ritmo
    beatIntervalRef.current = 0;
    beatTimeRef.current = 0;

    // Detener audio anterior si existe
    if (sourceRef.current) {
      try { sourceRef.current.stop(); } catch (e) { }
    }

    try {
      const response = await fetch(playlist[index].url);
      const arrayBuffer = await response.arrayBuffer();
      const decodedBuffer = await audioContextRef.current.decodeAudioData(arrayBuffer);

      audioBufferRef.current = decodedBuffer;
      startPlayback(decodedBuffer);
    } catch (error) {
      console.error("Error reproduciendo audio:", error);
    }
  };

  const startPlayback = (buffer) => {
    if (!audioContextRef.current) return;

    const source = audioContextRef.current.createBufferSource();
    source.buffer = buffer;

    // Conectar: Source -> Analyser -> Destination
    source.connect(analyserRef.current);
    analyserRef.current.connect(audioContextRef.current.destination);

    source.onended = () => {
      if (isPlayingRef.current) {
        handleSongEnd();
      }
    };

    source.start(0);
    sourceRef.current = source;
    startTimeRef.current = audioContextRef.current.currentTime;
  };

  const stopAudio = () => {
    if (sourceRef.current) {
      try { sourceRef.current.stop(); } catch (e) { }
      sourceRef.current = null;
    }
    isPlayingRef.current = false;
  };

  const handleSongEnd = () => {
    // Lógica de playlist: Siguiente o Loop
    if (playlist.length === 0) return;

    let nextIndex = 0;
    if (playlist.length > 1) {
      nextIndex = (currentSongIndex + 1) % playlist.length;
    } else {
      // Loop misma canción
      nextIndex = 0;
    }

    setCurrentSongIndex(nextIndex);
    // IMPORTANTE: Solo reproducir automáticamente si el juego sigue activo
    if (!gameOver) {
      playTrack(nextIndex);
    }
  };

  // Efecto para analizar audio en el loop
  const updateAudioAnalysis = () => {
    if (analyserRef.current && isPlayingRef.current && audioContextRef.current) {
      const bufferLength = analyserRef.current.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);
      analyserRef.current.getByteFrequencyData(dataArray);

      // --- BEAT DETECTION (Bass Only) ---
      // Analizar solo bajas frecuencias (Bass) ~20Hz - ~150Hz
      const bassEnergy = dataArray[0] + dataArray[1] + dataArray[2];
      const threshold = 550;

      const currentTime = audioContextRef.current.currentTime;

      if (bassEnergy > threshold && !isBeatRef.current) {
        isBeatRef.current = true;

        if (beatTimeRef.current > 0) {
          const interval = currentTime - beatTimeRef.current;
          // Filtrar intervalos irreales para Bass (300ms - 2s)
          if (interval > 0.3 && interval < 2.0) {
            if (beatIntervalRef.current === 0) {
              beatIntervalRef.current = interval;
            } else {
              beatIntervalRef.current = beatIntervalRef.current * 0.7 + interval * 0.3;
            }
          }
        }
        beatTimeRef.current = currentTime;

      } else if (bassEnergy < threshold * 0.9) {
        isBeatRef.current = false;
      }
      // --- END BEAT DETECTION ---

      // Calcular energía promedio general para fallback
      let sum = 0;
      for (let i = 0; i < dataArray.length; i++) {
        sum += dataArray[i];
      }
      audioEnergyRef.current = sum / dataArray.length;

      setAnalyserData(Array.from(dataArray));
    } else {
      audioEnergyRef.current = 0;
    }
  };

  // Efecto para manejar cambios en currentSongIndex cuando estamos jugando
  useEffect(() => {
    if (!gameOver && isPlayingRef.current) {
      // Si cambiamos de índice manualmente o por código, reproducir
      // playTrack(currentSongIndex); // Esto podría causar loops si no tenemos cuidado
    }
  }, [currentSongIndex, gameOver]);


  // --- INPUT & KEYBOARD HANDLING ---

  useEffect(() => {
    const handleKeyDown = (e) => {
      keysPressed.current[e.key.toLowerCase()] = true;
    };
    const handleKeyUp = (e) => {
      keysPressed.current[e.key.toLowerCase()] = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  // --- GAME LOGIC ---

  const resetBall = useCallback((speed = INITIAL_SPEED) => {
    const angle = Math.random() * Math.PI * 2;
    ballRef.current.x = center.x;
    ballRef.current.y = center.y;
    ballRef.current.vx = Math.cos(angle) * speed;
    ballRef.current.vy = Math.sin(angle) * speed;
  }, [center.x, center.y]);

  const updatePhysics = useCallback((dt) => {
    // --- KEYBOARD PADDLE CONTROL ---
    const speed = 4.5 * dt; // Velocidad angular
    if (keysPressed.current['arrowleft'] || keysPressed.current['a']) {
      paddleAngle.current -= speed;
    }
    if (keysPressed.current['arrowright'] || keysPressed.current['d']) {
      paddleAngle.current += speed;
    }

    // --- RIPPLES UPDATE ---
    // Actualizar ripples (crecer y desvanecer)
    for (let i = ripplesRef.current.length - 1; i >= 0; i--) {
      const r = ripplesRef.current[i];
      r.radius += dt * 100; // Velocidad de expansión
      r.opacity -= dt * 1.5;  // Velocidad de desvanecimiento
      if (r.opacity <= 0) {
        ripplesRef.current.splice(i, 1);
      }
    }

    // ... misma física ...
    const angleDiff = paddleAngle.current - paddleAnglePrev.current;
    let normalizedDiff = angleDiff;
    if (normalizedDiff > Math.PI) normalizedDiff -= 2 * Math.PI;
    if (normalizedDiff < -Math.PI) normalizedDiff += 2 * Math.PI;
    paddleAngularVelocity.current = normalizedDiff / dt;
    paddleAnglePrev.current = paddleAngle.current;

    const b = ballRef.current;

    // --- DIFFICULTY & PHYSICS ---
    // Aumentar velocidad base cada 10 puntos (+15% por nivel)
    const difficultyLevel = Math.floor(score / 10);
    const difficultyMultiplier = 1 + (difficultyLevel * 0.15);

    let speedScale = dt * 60;
    const energy = audioEnergyRef.current || 0;

    if (beatIntervalRef.current > 0 && audioContextRef.current) {
      // MODO BASS PREDICTIVO
      const currentTime = audioContextRef.current.currentTime;
      const timeSinceLastBeat = currentTime - beatTimeRef.current;
      const interval = beatIntervalRef.current;

      // Predecir próximo beat
      let timeToNextBeat = interval - (timeSinceLastBeat % interval);
      if (timeToNextBeat < 0.1) timeToNextBeat += interval;

      const rCurrent = Math.sqrt((b.x - center.x) ** 2 + (b.y - center.y) ** 2);
      const rTarget = CIRCLE_RADIUS - BALL_RADIUS;
      const distRemaining = rTarget - rCurrent;

      let targetSpeedPxPerSec = distRemaining / timeToNextBeat;

      // Calcular velocidad MÍNIMA basada en dificultad
      // La pelota NUNCA debe ir más lento que su nivel de dificultad actual
      const BASE_MIN = 150 * difficultyMultiplier;
      const BASE_MAX = 1200 * difficultyMultiplier;

      const movingOutward = ((b.x - center.x) * b.vx + (b.y - center.y) * b.vy) > 0;

      if (movingOutward && distRemaining > 0) {
        // Ajustar velocidad para el beat, pero respetando límites de dificultad
        targetSpeedPxPerSec = Math.max(BASE_MIN, Math.min(targetSpeedPxPerSec, BASE_MAX));

        const currentSpeed = Math.sqrt(b.vx * b.vx + b.vy * b.vy) || 0.1;
        const newSpeed = targetSpeedPxPerSec / 60;

        const scale = newSpeed / currentSpeed;
        const lerpFactor = 0.1;
        b.vx += (b.vx * scale - b.vx) * lerpFactor;
        b.vy += (b.vy * scale - b.vy) * lerpFactor;
      } else {
        // Retorno al centro: velocidad reactiva + dificultad
        const normalSpeed = 3.5 * difficultyMultiplier * (1 + (energy / 255));
        const currentSpeed = Math.sqrt(b.vx * b.vx + b.vy * b.vy) || 0.1;
        const scale = normalSpeed / currentSpeed;
        b.vx *= scale;
        b.vy *= scale;
      }

    } else {
      // FALLBACK: Sin ritmo detectado
      const audioBoost = (energy / 255) * 1.5;
      const targetMultiplier = difficultyMultiplier + audioBoost;

      const currentSpeed = Math.sqrt(b.vx * b.vx + b.vy * b.vy);
      const targetSpeed = INITIAL_SPEED * targetMultiplier;

      const scale = targetSpeed / currentSpeed;
      b.vx += (b.vx * scale - b.vx) * 0.1;
      b.vy += (b.vy * scale - b.vy) * 0.1;
    }
    // ---------------------------

    const targetRadius = CIRCLE_RADIUS - BALL_RADIUS;

    const oldDx = b.x - center.x;
    const oldDy = b.y - center.y;
    const oldDist = Math.sqrt(oldDx * oldDx + oldDy * oldDy);

    if (oldDist < 0.001) {
      b.x += b.vx * speedScale;
      b.y += b.vy * speedScale;
      return;
    }

    const moveX = b.vx * speedScale;
    const moveY = b.vy * speedScale;
    const moveLen = Math.sqrt(moveX * moveX + moveY * moveY);

    if (moveLen < 0.001) return;

    const newX = b.x + moveX;
    const newY = b.y + moveY;
    const newDx = newX - center.x;
    const newDy = newY - center.y;
    const newDist = Math.sqrt(newDx * newDx + newDy * newDy);

    if (newDist < targetRadius) {
      b.x = newX;
      b.y = newY;
      return;
    }

    const px = b.x - center.x;
    const py = b.y - center.y;
    const a = moveX * moveX + moveY * moveY;
    const b_coeff = 2 * (px * moveX + py * moveY);
    const c = px * px + py * py - targetRadius * targetRadius;

    const discriminant = b_coeff * b_coeff - 4 * a * c;
    let intersectionX, intersectionY;

    if (discriminant >= 0 && a > 0.001) {
      const sqrtDisc = Math.sqrt(discriminant);
      const t1 = (-b_coeff - sqrtDisc) / (2 * a);
      const t2 = (-b_coeff + sqrtDisc) / (2 * a);
      let t = 1;
      if (t1 >= 0 && t1 <= 1) t = Math.min(t, t1);
      if (t2 >= 0 && t2 <= 1) t = Math.min(t, t2);
      intersectionX = b.x + moveX * t;
      intersectionY = b.y + moveY * t;
    } else {
      const factor = targetRadius / oldDist;
      intersectionX = center.x + oldDx * factor;
      intersectionY = center.y + oldDy * factor;
    }

    const impactDx = intersectionX - center.x;
    const impactDy = intersectionY - center.y;
    const impactDist = Math.sqrt(impactDx * impactDx + impactDy * impactDy);

    if (impactDist < 0.001) {
      b.x = newX;
      b.y = newY;
      return;
    }

    const ballAngle = Math.atan2(impactDy, impactDx);
    const normalizedBallAngle = (ballAngle + 2 * Math.PI) % (2 * Math.PI);

    const currentAngle = paddleAngle.current;
    const paddleMinAngle = currentAngle - PADDLE_SIZE_RAD / 2;
    const paddleMaxAngle = currentAngle + PADDLE_SIZE_RAD / 2;

    const angleInRange = (angle, start, end) => {
      const TWO_PI = Math.PI * 2;
      angle = (angle + TWO_PI) % TWO_PI;
      start = (start + TWO_PI) % TWO_PI;
      end = (end + TWO_PI) % TWO_PI;
      if (start < end) {
        return angle >= start && angle <= end;
      }
      return angle >= start || angle <= end;
    };

    if (angleInRange(normalizedBallAngle, paddleMinAngle, paddleMaxAngle)) {
      b.x = intersectionX;
      b.y = intersectionY;

      // CREAR RIPPLE (Onda expansiva)
      ripplesRef.current.push({
        x: intersectionX,
        y: intersectionY,
        radius: 10,
        opacity: 1
      });

      const circleNormalX = impactDx / impactDist;
      const circleNormalY = impactDy / impactDist;

      const paddleTangentX = -Math.sin(currentAngle);
      const paddleTangentY = Math.cos(currentAngle);

      const velXBefore = b.vx;
      const velYBefore = b.vy;
      const velLen = Math.sqrt(velXBefore * velXBefore + velYBefore * velYBefore);

      const dotNormal = velXBefore * circleNormalX + velYBefore * circleNormalY;
      const dotTangent = velXBefore * paddleTangentX + velYBefore * paddleTangentY;

      b.vx = dotTangent * paddleTangentX - dotNormal * circleNormalX;
      b.vy = dotTangent * paddleTangentY - dotNormal * circleNormalY;

      const paddleSpeedInfluence = 0.4;
      const angularVel = paddleAngularVelocity.current;

      if (Math.abs(angularVel) > 0.1) {
        const spinEffect = angularVel * paddleSpeedInfluence;
        const spinX = -paddleTangentY * spinEffect;
        const spinY = paddleTangentX * spinEffect;

        b.vx += spinX;
        b.vy += spinY;
      }

      const newVelLen = Math.sqrt(b.vx * b.vx + b.vy * b.vy);
      if (newVelLen > 0.001 && velLen > 0.001) {
        const scale = velLen / newVelLen;
        b.vx *= scale;
        b.vy *= scale;
      }

      const pushInward = 4.0;
      b.x -= circleNormalX * pushInward;
      b.y -= circleNormalY * pushInward;

      setScore(prev => prev + 1);
    } else {
      setGameOver(true);
      b.x = intersectionX;
      b.y = intersectionY;
      stopAudio(); // Detener música al morir
    }
  }, [center.x, center.y, resetBall, score]); // Added score dependency

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = COLOR_BG;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // DIBUJAR RIPPLES
    ripplesRef.current.forEach(r => {
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(255, 255, 255, ${r.opacity})`;
      ctx.lineWidth = 2;
      ctx.stroke();
    });

    ctx.strokeStyle = COLOR_CIRCLE;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(center.x, center.y, CIRCLE_RADIUS, 0, Math.PI * 2);
    ctx.stroke();

    const b = ballRef.current;
    ctx.fillStyle = COLOR_BALL;
    ctx.beginPath();
    ctx.arc(b.x, b.y, BALL_RADIUS, 0, Math.PI * 2);
    ctx.fill();

    const angle = paddleAngle.current;
    const startAngle = angle - PADDLE_SIZE_RAD / 2;
    const endAngle = angle + PADDLE_SIZE_RAD / 2;

    ctx.strokeStyle = COLOR_PADDLE;
    ctx.lineWidth = PADDLE_THICKNESS;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(
      center.x,
      center.y,
      CIRCLE_RADIUS - PADDLE_THICKNESS / 2,
      startAngle,
      endAngle
    );
    ctx.stroke();

    ctx.fillStyle = COLOR_TEXT;
    ctx.font = 'bold 28px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(`${t('pong.score')}: ${score}`, center.x, 40);

    if (gameOver) {
      ctx.textAlign = 'center';
      if (score === 0) {
        ctx.fillStyle = COLOR_PADDLE;
        ctx.font = 'bold 32px Arial';
        ctx.fillText(t('pong.clickToStart'), center.x, center.y);
        if (playlist.length === 0) {
          ctx.font = '16px Arial';
          ctx.fillStyle = '#888';
          ctx.fillText(t('pong.addMusic'), center.x, center.y + 30);
        }
      } else {
        ctx.fillStyle = '#ef4444';
        ctx.font = 'bold 36px Arial';
        ctx.fillText(t('pong.gameOver'), center.x, center.y);
        ctx.font = 'bold 20px Arial';
        ctx.fillText(t('pong.restart'), center.x, center.y + 40);
      }
    }
  }, [score, gameOver, playlist.length, center.x, center.y, t]);

  const loop = useCallback((time) => {
    if (lastTimeRef.current == null) lastTimeRef.current = time;
    const dt = (time - lastTimeRef.current) / 1000;
    lastTimeRef.current = time;

    if (!gameOver) {
      updatePhysics(dt);
      updateAudioAnalysis(); // Actualizar visualización
    }

    draw();
    rafRef.current = requestAnimationFrame(loop);
  }, [draw, updatePhysics, gameOver]); // Dependencia beatMode eliminada

  useEffect(() => {
    rafRef.current = requestAnimationFrame(loop);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [loop]);

  // Limpieza de audio solo al desmontar el componente
  useEffect(() => {
    return () => {
      stopAudio();
    };
  }, []);

  const handleMouseMove = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;
    let angle = Math.atan2(mouseY - center.y, mouseX - center.x);
    angle = (angle + 2 * Math.PI) % (2 * Math.PI);
    paddleAngle.current = angle;
  };

  const handleCanvasClick = async () => {
    if (gameOver) {
      initAudio();

      // Intentar reanudar el contexto si estaba suspendido (política de navegadores)
      if (audioContextRef.current.state === 'suspended') {
        await audioContextRef.current.resume();
      }

      setScore(0);
      setGameOver(false);
      resetBall(INITIAL_SPEED);
      lastTimeRef.current = null;
      paddleAnglePrev.current = paddleAngle.current;
      paddleAngularVelocity.current = 0;

      // Iniciar música
      if (playlist.length > 0) {
        isPlayingRef.current = true;
        playTrack(currentSongIndex);
      }
    }
  };

  const handleDeleteSong = (id) => {
    const newPlaylist = playlist.filter(t => t.id !== id);
    setPlaylist(newPlaylist);
    if (currentSongIndex >= newPlaylist.length) {
      setCurrentSongIndex(Math.max(0, newPlaylist.length - 1));
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = 800;
    canvas.height = 600;
    ballRef.current.x = center.x;
    ballRef.current.y = center.y;
  }, [center.x, center.y]);

  return (
    <div style={{
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      width: '100%',
      height: '100%',
      backgroundColor: COLOR_BG,
      gap: '20px',
      padding: '20px',
      boxSizing: 'border-box'
    }}>

      {/* Visualizador de Audio (Izquierda) */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <AudioVisualizer analyserData={analyserData} />
      </div>

      {/* Canvas del juego */}
      <canvas
        ref={canvasRef}
        width={800}
        height={600}
        onMouseMove={handleMouseMove}
        onClick={handleCanvasClick}
        style={{
          background: COLOR_BG,
          display: 'block',
          cursor: 'none',
          borderRadius: '8px',
          boxShadow: '0 4px 20px rgba(0, 0, 0, 0.5)'
        }}
      />

      {/* Playlist MP3 */}
      <MP3Playlist
        playlist={playlist}
        setPlaylist={setPlaylist}
        currentIndex={currentSongIndex}
        onDelete={handleDeleteSong}
        playTrack={playTrack}
      />
    </div>
  );
}

export default Pong;

