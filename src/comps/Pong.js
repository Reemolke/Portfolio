import React, { useState, useRef, useEffect, useCallback } from 'react';

// --- Configuración del Juego ---
const CIRCLE_RADIUS = 250;
const BALL_RADIUS = 10;
const PADDLE_SIZE_RAD = Math.PI / 6; // Tamaño del paddle (en radianes)
const PADDLE_THICKNESS = 12;

// Ajustes de velocidad
const INITIAL_SPEED = 3.5;
const CENTER_X = 400;
const CENTER_Y = 300;

// Colores
const COLOR_BG = '#0a0e27'; // Azul marino oscuro
const COLOR_CIRCLE = '#1a1f3a'; // Azul marino
const COLOR_BALL = '#ffffff'; // Blanco
const COLOR_PADDLE = '#3b82f6'; // Azul brillante
const COLOR_TEXT = '#ffffff'; // Blanco

// Componente de Playlist de YouTube
function YouTubePlaylist({ onVideoChange }) {
  const [playlist, setPlaylist] = useState([]);
  const [urlInput, setUrlInput] = useState('');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [player, setPlayer] = useState(null);
  const playerRef = useRef(null);

  // Extraer ID de video de YouTube desde URL
  const extractVideoId = (url) => {
    if (!url) return null;
    
    const patterns = [
      /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\n?#]+)/,
      /youtube\.com\/watch\?.*v=([^&\n?#]+)/
    ];
    
    for (const pattern of patterns) {
      const match = url.match(pattern);
      if (match && match[1]) {
        return match[1];
      }
    }
    return null;
  };

  // Agregar video a la playlist
  const addToPlaylist = () => {
    if (!urlInput.trim()) return;
    
    const videoId = extractVideoId(urlInput.trim());
    if (!videoId) {
      alert('URL de YouTube no válida. Usa un enlace como: https://www.youtube.com/watch?v=VIDEO_ID');
      return;
    }

    const newVideo = {
      id: Date.now(),
      videoId: videoId,
      url: urlInput.trim(),
      title: `Video ${playlist.length + 1}`
    };

    setPlaylist([...playlist, newVideo]);
    setUrlInput('');

    // Si es el primer video, reproducirlo automáticamente
    if (playlist.length === 0) {
      setCurrentIndex(0);
      if (onVideoChange) {
        onVideoChange(newVideo.videoId);
      }
    }
  };

  // Eliminar video de la playlist
  const removeFromPlaylist = (id) => {
    const newPlaylist = playlist.filter(v => v.id !== id);
    setPlaylist(newPlaylist);
    
    if (currentIndex >= newPlaylist.length && newPlaylist.length > 0) {
      setCurrentIndex(newPlaylist.length - 1);
      if (onVideoChange) {
        onVideoChange(newPlaylist[newPlaylist.length - 1].videoId);
      }
    } else if (newPlaylist.length === 0) {
      setCurrentIndex(0);
      if (onVideoChange) {
        onVideoChange(null);
      }
    }
  };

  // Cambiar a siguiente video
  const playNext = () => {
    if (playlist.length === 0) return;
    const nextIndex = (currentIndex + 1) % playlist.length;
    setCurrentIndex(nextIndex);
    if (onVideoChange) {
      onVideoChange(playlist[nextIndex].videoId);
    }
  };

  // Cambiar a video anterior
  const playPrev = () => {
    if (playlist.length === 0) return;
    const prevIndex = (currentIndex - 1 + playlist.length) % playlist.length;
    setCurrentIndex(prevIndex);
    if (onVideoChange) {
      onVideoChange(playlist[prevIndex].videoId);
    }
  };

  // Reproducir video específico
  const playVideo = (index) => {
    setCurrentIndex(index);
    if (onVideoChange) {
      onVideoChange(playlist[index].videoId);
    }
  };

  // Cargar YouTube IFrame API
  useEffect(() => {
    if (!window.YT) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      const firstScriptTag = document.getElementsByTagName('script')[0];
      firstScriptTag.parentNode.insertBefore(tag, firstScriptTag);
    }

    const initializePlayer = () => {
      if (playlist.length > 0 && playlist[currentIndex] && !player && document.getElementById('youtube-player')) {
        const ytPlayer = new window.YT.Player('youtube-player', {
          height: '200',
          width: '100%',
          videoId: playlist[currentIndex].videoId,
          playerVars: {
            autoplay: 0,
            controls: 1,
            modestbranding: 1,
            rel: 0
          },
          events: {
            onStateChange: (event) => {
              // Cuando el video termina, reproducir siguiente
              if (event.data === window.YT.PlayerState.ENDED && playlist.length > 1) {
                const nextIndex = (currentIndex + 1) % playlist.length;
                setCurrentIndex(nextIndex);
                if (onVideoChange) {
                  onVideoChange(playlist[nextIndex].videoId);
                }
              }
            }
          }
        });
        setPlayer(ytPlayer);
      }
    };

    if (window.YT && window.YT.Player) {
      initializePlayer();
    } else {
      window.onYouTubeIframeAPIReady = initializePlayer;
    }
  }, []);

  // Inicializar reproductor cuando se agrega el primer video
  useEffect(() => {
    if (playlist.length > 0 && playlist[currentIndex] && !player && window.YT && window.YT.Player && document.getElementById('youtube-player')) {
      const ytPlayer = new window.YT.Player('youtube-player', {
        height: '200',
        width: '100%',
        videoId: playlist[currentIndex].videoId,
        playerVars: {
          autoplay: 0,
          controls: 1,
          modestbranding: 1,
          rel: 0
        },
        events: {
          onStateChange: (event) => {
            if (event.data === window.YT.PlayerState.ENDED && playlist.length > 1) {
              const nextIndex = (currentIndex + 1) % playlist.length;
              setCurrentIndex(nextIndex);
              if (onVideoChange) {
                onVideoChange(playlist[nextIndex].videoId);
              }
            }
          }
        }
      });
      setPlayer(ytPlayer);
    }
  }, [playlist.length]);

  // Actualizar reproductor cuando cambia el video
  useEffect(() => {
    if (player && playlist.length > 0 && playlist[currentIndex]) {
      try {
        player.loadVideoById(playlist[currentIndex].videoId);
      } catch (e) {
        console.error('Error al cargar video:', e);
      }
    }
  }, [currentIndex, player]);

  return (
    <div style={{
      width: '350px',
      height: '600px',
      backgroundColor: '#1a1f3a',
      borderRadius: '10px',
      padding: '15px',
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
        🎵 Playlist de YouTube
      </h3>

      {/* Input para agregar videos */}
      <div style={{ display: 'flex', gap: '8px' }}>
        <input
          type="text"
          value={urlInput}
          onChange={(e) => setUrlInput(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && addToPlaylist()}
          placeholder="Pega URL de YouTube..."
          style={{
            flex: 1,
            padding: '8px 12px',
            fontSize: '0.9rem',
            border: '2px solid #0a0e27',
            borderRadius: '20px',
            backgroundColor: '#0a0e27',
            color: 'white',
            outline: 'none'
          }}
        />
        <button
          onClick={addToPlaylist}
          style={{
            padding: '8px 15px',
            backgroundColor: '#3b82f6',
            color: 'white',
            border: 'none',
            borderRadius: '20px',
            cursor: 'pointer',
            fontSize: '0.9rem',
            fontWeight: 'bold'
          }}
        >
          +
        </button>
      </div>

      {/* Reproductor de YouTube */}
      {playlist.length > 0 && (
        <div>
          <div id="youtube-player" style={{ borderRadius: '8px', overflow: 'hidden' }}></div>
          <div style={{ 
            display: 'flex', 
            justifyContent: 'center', 
            gap: '10px', 
            marginTop: '10px' 
          }}>
            <button
              onClick={playPrev}
              disabled={playlist.length <= 1}
              style={{
                padding: '6px 12px',
                backgroundColor: playlist.length <= 1 ? '#444' : '#3b82f6',
                color: 'white',
                border: 'none',
                borderRadius: '15px',
                cursor: playlist.length <= 1 ? 'not-allowed' : 'pointer',
                fontSize: '0.85rem'
              }}
            >
              ⏮ Anterior
            </button>
            <button
              onClick={playNext}
              disabled={playlist.length <= 1}
              style={{
                padding: '6px 12px',
                backgroundColor: playlist.length <= 1 ? '#444' : '#3b82f6',
                color: 'white',
                border: 'none',
                borderRadius: '15px',
                cursor: playlist.length <= 1 ? 'not-allowed' : 'pointer',
                fontSize: '0.85rem'
              }}
            >
              Siguiente ⏭
            </button>
          </div>
        </div>
      )}

      {/* Lista de videos */}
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
            Agrega videos de YouTube para crear tu playlist
          </p>
        ) : (
          playlist.map((video, index) => (
            <div
              key={video.id}
              onClick={() => playVideo(index)}
              style={{
                padding: '10px',
                backgroundColor: index === currentIndex ? '#3b82f6' : '#0a0e27',
                borderRadius: '8px',
                cursor: 'pointer',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '10px',
                border: index === currentIndex ? '2px solid #3b82f6' : '2px solid transparent'
              }}
            >
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ 
                  margin: 0, 
                  color: '#ffffff', 
                  fontSize: '0.85rem',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap'
                }}>
                  {index === currentIndex && '▶ '}
                  {video.title}
                </p>
                <p style={{ 
                  margin: '4px 0 0 0', 
                  color: '#888', 
                  fontSize: '0.7rem',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap'
                }}>
                  {video.videoId}
                </p>
              </div>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  removeFromPlaylist(video.id);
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

function Pong() {
  const canvasRef = useRef(null);
  const rafRef = useRef(null);
  const lastTimeRef = useRef(null);

  // Estado del juego
  const [score, setScore] = useState(0);
  const [gameOver, setGameOver] = useState(true);

  // Refs para la lógica
  const paddleAngle = useRef(Math.PI / 2); // Ángulo del paddle (0 = derecha, PI/2 = abajo)
  const paddleAnglePrev = useRef(Math.PI / 2); // Ángulo anterior del paddle para calcular velocidad
  const paddleAngularVelocity = useRef(0); // Velocidad angular del paddle (rad/s)
  const ballRef = useRef({
    x: CENTER_X,
    y: CENTER_Y,
    vx: 0,
    vy: 0,
  });

  const center = { x: CENTER_X, y: CENTER_Y };

  // Inicializar la pelota
  const resetBall = useCallback((speed = INITIAL_SPEED) => {
    const angle = Math.random() * Math.PI * 2;
    ballRef.current.x = center.x;
    ballRef.current.y = center.y;
    ballRef.current.vx = Math.cos(angle) * speed;
    ballRef.current.vy = Math.sin(angle) * speed;
  }, []);

  // Función de actualización de física
  const updatePhysics = useCallback((dt) => {
    // Calcular velocidad angular del paddle
    const angleDiff = paddleAngle.current - paddleAnglePrev.current;
    // Normalizar la diferencia de ángulo al rango [-PI, PI]
    let normalizedDiff = angleDiff;
    if (normalizedDiff > Math.PI) normalizedDiff -= 2 * Math.PI;
    if (normalizedDiff < -Math.PI) normalizedDiff += 2 * Math.PI;
    paddleAngularVelocity.current = normalizedDiff / dt; // rad/s
    paddleAnglePrev.current = paddleAngle.current;

    const b = ballRef.current;
    const speedScale = dt * 60;
    const targetRadius = CIRCLE_RADIUS - BALL_RADIUS;

    // Posición actual relativa al centro
    const oldDx = b.x - center.x;
    const oldDy = b.y - center.y;
    const oldDist = Math.sqrt(oldDx * oldDx + oldDy * oldDy);

    if (oldDist < 0.001) {
      b.x += b.vx * speedScale;
      b.y += b.vy * speedScale;
      return;
    }

    // Calcular nueva posición
    const moveX = b.vx * speedScale;
    const moveY = b.vy * speedScale;
    const moveLen = Math.sqrt(moveX * moveX + moveY * moveY);

    if (moveLen < 0.001) return;

    const newX = b.x + moveX;
    const newY = b.y + moveY;
    const newDx = newX - center.x;
    const newDy = newY - center.y;
    const newDist = Math.sqrt(newDx * newDx + newDy * newDy);

    // Si no hay colisión, mover normalmente
    if (newDist < targetRadius) {
      b.x = newX;
      b.y = newY;
      return;
    }

    // HAY COLISIÓN - Calcular punto de intersección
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

    // Calcular ángulo del punto de impacto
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

    // Rango del paddle
    const currentAngle = paddleAngle.current;
    const paddleMinAngle = currentAngle - PADDLE_SIZE_RAD / 2;
    const paddleMaxAngle = currentAngle + PADDLE_SIZE_RAD / 2;

    // Verificar si golpea el paddle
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
      // REBOTE: Colocar pelota en el punto de intersección
      b.x = intersectionX;
      b.y = intersectionY;

      // Calcular normal del círculo (radial desde el centro)
      const circleNormalX = impactDx / impactDist;
      const circleNormalY = impactDy / impactDist;

      // Calcular dirección tangente del PADDLE basada en su ángulo (currentAngle)
      // La tangente es perpendicular a la normal radial en el ángulo del paddle
      const paddleTangentX = -Math.sin(currentAngle); // Tangente al círculo en currentAngle
      const paddleTangentY = Math.cos(currentAngle);

      // Velocidad antes del rebote
      const velXBefore = b.vx;
      const velYBefore = b.vy;
      const velLen = Math.sqrt(velXBefore * velXBefore + velYBefore * velYBefore);

      // Descomponer velocidad en componentes:
      // 1. Normal (radial, hacia afuera) - se invierte
      // 2. Tangente (a lo largo del paddle en currentAngle) - se mantiene
      const dotNormal = velXBefore * circleNormalX + velYBefore * circleNormalY;
      const dotTangent = velXBefore * paddleTangentX + velYBefore * paddleTangentY;

      // El rebote funciona como trampolín:
      // - La componente tangente (según el ángulo del paddle) se mantiene
      // - La componente normal se invierte (rebota hacia adentro)
      // Esto hace que el ángulo del paddle afecte significativamente la dirección del rebote
      b.vx = dotTangent * paddleTangentX - dotNormal * circleNormalX;
      b.vy = dotTangent * paddleTangentY - dotNormal * circleNormalY;

      // Aplicar efecto de velocidad del paddle (spin/efecto Magnus)
      // Si el paddle se mueve hacia la izquierda (sentido antihorario, velocidad angular negativa),
      // el rebote debe tener más efecto hacia la derecha (sentido horario)
      // Factor de influencia de la velocidad del paddle (ajustable)
      const paddleSpeedInfluence = 0.4; // 0.0 a 1.0 - qué tan fuerte es el efecto
      const angularVel = paddleAngularVelocity.current;
      
      if (Math.abs(angularVel) > 0.1) { // Solo aplicar si hay movimiento significativo
        // La velocidad angular del paddle afecta la componente tangente
        // Si el paddle se mueve en sentido antihorario (izquierda), añadimos velocidad en sentido horario (derecha)
        // y viceversa
        const spinEffect = angularVel * paddleSpeedInfluence;
        
        // Aplicar el efecto de spin: modificar la componente tangente
        // El spin se aplica perpendicular a la tangente del paddle
        const spinX = -paddleTangentY * spinEffect; // Perpendicular a la tangente
        const spinY = paddleTangentX * spinEffect;
        
        b.vx += spinX;
        b.vy += spinY;
      }

      // Mantener la magnitud de la velocidad
      const newVelLen = Math.sqrt(b.vx * b.vx + b.vy * b.vy);
      if (newVelLen > 0.001 && velLen > 0.001) {
        const scale = velLen / newVelLen;
        b.vx *= scale;
        b.vy *= scale;
      }

      // Empujar pelota hacia adentro usando la normal del círculo
      const pushInward = 4.0;
      b.x -= circleNormalX * pushInward;
      b.y -= circleNormalY * pushInward;

      // Aumentar puntuación
      setScore(prev => prev + 1);
    } else {
      // No golpeó el paddle => game over
      setGameOver(true);
      b.x = intersectionX;
      b.y = intersectionY;
    }
  }, []);

  // Función de dibujo
  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    // Limpiar canvas
    ctx.fillStyle = COLOR_BG;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Dibujar círculo exterior
    ctx.strokeStyle = COLOR_CIRCLE;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(center.x, center.y, CIRCLE_RADIUS, 0, Math.PI * 2);
    ctx.stroke();

    // Dibujar pelota
    const b = ballRef.current;
    ctx.fillStyle = COLOR_BALL;
    ctx.beginPath();
    ctx.arc(b.x, b.y, BALL_RADIUS, 0, Math.PI * 2);
    ctx.fill();

    // Dibujar paddle (trampolín)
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

    // Dibujar puntuación
    ctx.fillStyle = COLOR_TEXT;
    ctx.font = 'bold 28px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(`Puntuación: ${score}`, center.x, 40);

    // Mensajes de inicio / game over
    if (gameOver) {
      ctx.textAlign = 'center';
      if (score === 0) {
        ctx.fillStyle = COLOR_PADDLE;
        ctx.font = 'bold 32px Arial';
        ctx.fillText('Click para Empezar', center.x, center.y);
      } else {
        ctx.fillStyle = '#ef4444';
        ctx.font = 'bold 36px Arial';
        ctx.fillText('GAME OVER', center.x, center.y);
        ctx.font = 'bold 20px Arial';
        ctx.fillText('Click para reiniciar', center.x, center.y + 40);
      }
    }
  }, [score, gameOver]);

  // Loop principal
  const loop = useCallback((time) => {
    if (lastTimeRef.current == null) lastTimeRef.current = time;
    const dt = (time - lastTimeRef.current) / 1000;
    lastTimeRef.current = time;

    if (!gameOver) {
      updatePhysics(dt);
    }

    draw();
    rafRef.current = requestAnimationFrame(loop);
  }, [draw, updatePhysics, gameOver]);

  // Iniciar loop
  useEffect(() => {
    rafRef.current = requestAnimationFrame(loop);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [loop]);

  // Manejo del mouse para mover el paddle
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

  // Click para iniciar/reiniciar
  const handleCanvasClick = () => {
    if (gameOver) {
      setScore(0);
      setGameOver(false);
      resetBall(INITIAL_SPEED);
      lastTimeRef.current = null;
      // Reiniciar velocidad del paddle
      paddleAnglePrev.current = paddleAngle.current;
      paddleAngularVelocity.current = 0;
    }
  };

  // Ajustar tamaño del canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = 800;
    canvas.height = 600;
    ballRef.current.x = center.x;
    ballRef.current.y = center.y;
  }, []);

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
      
      {/* Playlist de YouTube */}
      <YouTubePlaylist />
    </div>
  );
}

export default Pong;

