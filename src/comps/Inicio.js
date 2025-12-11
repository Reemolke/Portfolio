import React, { useState, useRef, useEffect, useCallback } from 'react';

// --- Configuración del Juego ---
const CIRCLE_RADIUS = 250;
const BALL_RADIUS = 10;
const PADDLE_SIZE_RAD = Math.PI / 8; // Tamaño del paddle (en radianes)
const PADDLE_THICKNESS = 10;

// Ajustes de velocidad
const INITIAL_SPEED = 4; // ajústalo entre 1.5 - 3 para juego cómodo
const MIN_DIST_FOR_COLLISION = CIRCLE_RADIUS - BALL_RADIUS - 1; // umbral para evitar colisiones al inicio

// --- Lista de Canciones ---
// ¡IMPORTANTE! Estos archivos deben existir en tu carpeta `public/OST/`
const songList = [
  { title: "Canción 1", src: "/OST/cancion1.mp3" },
  { title: "Canción 2", src: "/OST/cancion2.mp3" },
  { title: "Canción 3", src: "/OST/cancion3.mp3" },
];

// --- Componente del Reproductor de Música ---
function MusicPlayer() {
  const [currentSongIndex, setCurrentSongIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef(null);

  const currentSong = songList[currentSongIndex];

  // Efecto para cambiar la canción cuando el índice cambia
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.src = currentSong.src;
      if (isPlaying) {
        audioRef.current.play().catch(e => console.log("Error al reproducir: ", e));
      }
    }
  }, [currentSongIndex, currentSong.src, isPlaying]);

  const togglePlayPause = () => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
      } else {
        audioRef.current.play().catch(e => console.log("Error al reproducir: ", e));
      }
      setIsPlaying(!isPlaying);
    }
  };

  const playNext = () => {
    setCurrentSongIndex((prevIndex) => (prevIndex + 1) % songList.length);
  };

  const playPrev = () => {
    setCurrentSongIndex((prevIndex) => (prevIndex - 1 + songList.length) % songList.length);
  };

  return (
    <div className="music-player glass-panel" style={{ marginTop: '20px' }}>
      <h3 style={{ color: 'var(--primary)' }}>Reproductor de Música</h3>
      <p style={{ color: 'var(--text-muted)' }}>Sonando: <span style={{ color: 'var(--text-main)' }}>{currentSong.title}</span></p>
      <audio ref={audioRef} src={currentSong.src} />
      <div className="controls" style={{ display: 'flex', gap: '10px', justifyContent: 'center', marginTop: '10px' }}>
        <button className="btn btn-glass" onClick={playPrev}>Anterior</button>
        <button className="btn btn-primary" onClick={togglePlayPause}>{isPlaying ? 'Pausa' : 'Play'}</button>
        <button className="btn btn-glass" onClick={playNext}>Siguiente</button>
      </div>
    </div>
  );
}

// --- Helper angular (maneja rango que cruza 2π) ---
function angleInRange(angle, start, end) {
  const TWO_PI = Math.PI * 2;
  angle = (angle + TWO_PI) % TWO_PI;
  start = (start + TWO_PI) % TWO_PI;
  end = (end + TWO_PI) % TWO_PI;

  if (start < end) {
    return angle >= start && angle <= end;
  }
  return angle >= start || angle <= end;
}

// --- Componente Principal del Juego ---
function Inicio() {
  const canvasRef = useRef(null);
  const rafRef = useRef(null);
  const lastTimeRef = useRef(null);

  // Estado del juego (para UI)
  const [score, setScore] = useState(0);
  const [gameOver, setGameOver] = useState(true);

  // Refs para la lógica
  const paddleAngle = useRef(Math.PI / 2); // 0 = derecha, PI/2 = abajo
  const ballRef = useRef({
    x: 300,
    y: 300,
    vx: 0,
    vy: 0,
  });

  // Centro del canvas
  const center = useRef({ x: 300, y: 300 }).current;

  // Inicializador de la pelota (la coloca en el centro y le da velocidad)
  const resetBallToCenter = useCallback((speed = INITIAL_SPEED) => {
    const angle = Math.random() * Math.PI * 2;
    ballRef.current.x = center.x;
    ballRef.current.y = center.y;
    ballRef.current.vx = Math.cos(angle) * speed;
    ballRef.current.vy = Math.sin(angle) * speed;
  }, [center.x, center.y]);

  // Función de actualización (fisica) y colisiones
  const updatePhysics = useCallback((dt) => {
    // dt en segundos
    const b = ballRef.current;
    const speedScale = dt * 60;
    const targetRadius = CIRCLE_RADIUS - BALL_RADIUS;

    // Calcular posición actual relativa al centro
    const oldDx = b.x - center.x;
    const oldDy = b.y - center.y;
    const oldDist = Math.sqrt(oldDx * oldDx + oldDy * oldDy);

    // Si la pelota está muy cerca del centro, moverla normalmente
    if (oldDist < 0.001) {
      b.x += b.vx * speedScale;
      b.y += b.vy * speedScale;
      return;
    }

    // Calcular vector de movimiento
    const moveX = b.vx * speedScale;
    const moveY = b.vy * speedScale;
    const moveLen = Math.sqrt(moveX * moveX + moveY * moveY);

    // Si no hay movimiento, no hacer nada
    if (moveLen < 0.001) {
      return;
    }

    // Calcular nueva posición sin colisión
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

    // HAY COLISIÓN - Calcular punto exacto de intersección
    let intersectionX, intersectionY;
    let intersectionT = 1.0; // Fracción del movimiento usado (0-1)

    // Calcular intersección usando ecuación cuadrática
    // P(t) = P0 + t * v, donde t está en [0,1]
    // |P(t) - center|^2 = targetRadius^2
    const px = b.x - center.x;
    const py = b.y - center.y;
    const a = moveX * moveX + moveY * moveY;
    const b_coeff = 2 * (px * moveX + py * moveY);
    const c = px * px + py * py - targetRadius * targetRadius;

    const discriminant = b_coeff * b_coeff - 4 * a * c;

    if (discriminant >= 0 && a > 0.001) {
      const sqrtDisc = Math.sqrt(discriminant);
      const t1 = (-b_coeff - sqrtDisc) / (2 * a);
      const t2 = (-b_coeff + sqrtDisc) / (2 * a);

      // Elegir el t válido más pequeño (primera intersección)
      let t = 1;
      if (t1 >= 0 && t1 <= 1) t = Math.min(t, t1);
      if (t2 >= 0 && t2 <= 1) t = Math.min(t, t2);

      intersectionT = t;
      intersectionX = b.x + moveX * t;
      intersectionY = b.y + moveY * t;
    } else {
      // Fallback: colocar en el borde basado en posición actual
      const factor = targetRadius / oldDist;
      intersectionX = center.x + oldDx * factor;
      intersectionY = center.y + oldDy * factor;
      intersectionT = 0;
    }

    // Calcular normal en el punto de impacto
    const impactDx = intersectionX - center.x;
    const impactDy = intersectionY - center.y;
    const impactDist = Math.sqrt(impactDx * impactDx + impactDy * impactDy);

    if (impactDist < 0.001) {
      // Punto de impacto en el centro (no debería pasar)
      b.x = newX;
      b.y = newY;
      return;
    }

    // Normal unitaria (apunta desde el centro hacia afuera)
    const normalX = impactDx / impactDist;
    const normalY = impactDy / impactDist;

    // Calcular ángulo del punto de impacto para verificar si golpea el paddle
    const ballAngle = Math.atan2(impactDy, impactDx);
    const normalizedBallAngle = (ballAngle + 2 * Math.PI) % (2 * Math.PI);

    // Rango del paddle
    const currentAngle = paddleAngle.current;
    const paddleMinAngle = currentAngle - PADDLE_SIZE_RAD / 2;
    const paddleMaxAngle = currentAngle + PADDLE_SIZE_RAD / 2;

    // Verificar si golpea el paddle
    if (angleInRange(normalizedBallAngle, paddleMinAngle, paddleMaxAngle)) {
      // REBOTE: Colocar pelota en el punto de intersección
      b.x = intersectionX;
      b.y = intersectionY;

      // Guardar velocidad antes del rebote
      const velXBefore = b.vx;
      const velYBefore = b.vy;

      // Calcular producto punto: cuánto de la velocidad apunta en dirección de la normal (hacia afuera)
      const dot = velXBefore * normalX + velYBefore * normalY;

      // Reflexión sobre la superficie curva: v' = v - 2(v·n)n
      // Esto refleja el vector velocidad sobre el plano tangente al círculo
      b.vx = velXBefore - 2 * dot * normalX;
      b.vy = velYBefore - 2 * dot * normalY;

      // Empujar pelota hacia adentro para evitar que quede atrapada en el borde
      const pushInward = 3.0;
      b.x -= normalX * pushInward;
      b.y -= normalY * pushInward;

      // Calcular movimiento restante del frame después del rebote
      // intersectionT es qué fracción del movimiento original se usó (0-1)
      const remainingFraction = 1 - intersectionT;
      if (remainingFraction > 0.001) {
        // Mover la pelota con la nueva velocidad reflejada por el tiempo restante
        b.x += b.vx * speedScale * remainingFraction;
        b.y += b.vy * speedScale * remainingFraction;
      }

      // Aumentar puntuación
      setScore(prev => prev + 1);
    } else {
      // No golpeó el paddle => game over
      setGameOver(true);
      b.x = intersectionX;
      b.y = intersectionY;
    }
  }, [center.x, center.y]);

  // Dibujo
  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    // Limpia
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Borde circular
    ctx.strokeStyle = 'white';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(center.x, center.y, CIRCLE_RADIUS, 0, Math.PI * 2);
    ctx.stroke();

    // Pelota
    const b = ballRef.current;
    ctx.fillStyle = '#00ff00'; // Verde
    ctx.beginPath();
    ctx.arc(b.x, b.y, BALL_RADIUS, 0, Math.PI * 2);
    ctx.fill();

    // Paddle (arco)
    const angle = paddleAngle.current;
    const startAngle = angle - PADDLE_SIZE_RAD / 2;
    const endAngle = angle + PADDLE_SIZE_RAD / 2;

    ctx.strokeStyle = 'cyan';
    ctx.lineWidth = PADDLE_THICKNESS;
    ctx.beginPath();
    ctx.arc(
      center.x,
      center.y,
      CIRCLE_RADIUS - PADDLE_THICKNESS / 2,
      startAngle,
      endAngle
    );
    ctx.stroke();

    // Puntuación
    ctx.fillStyle = 'white';
    ctx.font = '24px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(`Puntuación: ${score}`, center.x, 30);

    // Mensajes de inicio / game over
    if (gameOver) {
      ctx.textAlign = 'center';
      if (score === 0) {
        ctx.fillStyle = 'green';
        ctx.font = '30px Arial';
        ctx.fillText('Click para Empezar', center.x, center.y);
      } else {
        ctx.fillStyle = 'red';
        ctx.font = '40px Arial';
        ctx.fillText('GAME OVER', center.x, center.y);
        ctx.font = '20px Arial';
        ctx.fillText('Click para reiniciar', center.x, center.y + 40);
      }
    }
  }, [score, gameOver, center.x, center.y]);

  // Loop principal (update + draw) usando requestAnimationFrame
  const loop = useCallback((time) => {
    if (lastTimeRef.current == null) lastTimeRef.current = time;
    const dt = (time - lastTimeRef.current) / 1000; // segundos
    lastTimeRef.current = time;

    if (!gameOver) {
      updatePhysics(dt);
    }

    draw();

    // Guardar raf id
    rafRef.current = requestAnimationFrame(loop);
  }, [draw, updatePhysics, gameOver]);

  // Start/stop del loop (se ejecuta siempre mientras el componente esté montado)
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

  // Click sobre canvas -> iniciar / reiniciar
  const handleCanvasClick = () => {
    if (gameOver) {
      setScore(0);
      setGameOver(false);
      resetBallToCenter(INITIAL_SPEED);
      // reset lastTime so first dt is reasonable
      lastTimeRef.current = null;
    }
  };

  // Ajusta tamaño del canvas (opcional) al montar
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = 600;
    canvas.height = 600;
    // posicion inicial de la pelota visible
    ballRef.current.x = center.x;
    ballRef.current.y = center.y;
  }, [center.x, center.y]);

  return (
    <div className="Inicio" style={{ userSelect: 'none' }}>
      <h1>Pong Circular Solitario</h1>
      <canvas
        ref={canvasRef}
        width={600}
        height={600}
        onMouseMove={handleMouseMove}
        onClick={handleCanvasClick}
        style={{ background: '#000', display: 'block', margin: '0 auto' }}
      />
      <MusicPlayer />
    </div>
  );
}

export default Inicio;
