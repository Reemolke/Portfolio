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
    <div className="music-player">
      <h3>Reproductor de Música</h3>
      <p>Sonando: {currentSong.title}</p>
      <audio ref={audioRef} src={currentSong.src} />
      <div className="controls">
        <button onClick={playPrev}>Anterior</button>
        <button onClick={togglePlayPause}>{isPlaying ? 'Pausa' : 'Play'}</button>
        <button onClick={playNext}>Siguiente</button>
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

    // Mover la pelota en base al delta-time
    b.x += b.vx * dt * 60; // multiplico por 60 para mantener comportamiento parecido a px/frame
    b.y += b.vy * dt * 60;

    const dx = b.x - center.x;
    const dy = b.y - center.y;
    const distFromCenter = Math.sqrt(dx * dx + dy * dy);

    // Si todavía está lejos del borde, no evaluamos el rebote
    if (distFromCenter < MIN_DIST_FOR_COLLISION) {
      return;
    }

    // Si llegó o superó el borde:
    if (distFromCenter + BALL_RADIUS > CIRCLE_RADIUS) {
      // Ángulo del punto de impacto
      const ballAngle = Math.atan2(dy, dx);
      const normalizedBallAngle = (ballAngle + 2 * Math.PI) % (2 * Math.PI);

      // Rango del paddle
      const currentAngle = paddleAngle.current;
      const paddleMinAngle = currentAngle - PADDLE_SIZE_RAD / 2;
      const paddleMaxAngle = currentAngle + PADDLE_SIZE_RAD / 2;

      // Si la pelota está en el arco del paddle -> rebota
      if (angleInRange(normalizedBallAngle, paddleMinAngle, paddleMaxAngle)) {
        // Normal del punto de impacto
        const normalX = dx / distFromCenter;
        const normalY = dy / distFromCenter;

        // Reflexión de velocidad
        const dot = b.vx * normalX + b.vy * normalY;
        b.vx = b.vx - 2 * dot * normalX;
        b.vy = b.vy - 2 * dot * normalY;

        // Ajustar posición exactamente dentro del círculo (sin sobresalir)
        const factor = (CIRCLE_RADIUS - BALL_RADIUS) / distFromCenter;
        b.x = center.x + dx * factor;
        b.y = center.y + dy * factor;

        // Aumentar puntuación
        setScore(prev => prev + 1);
      } else {
        // No golpeó el paddle => game over
        setGameOver(true);
        // Al detenerse, dejamos la pelota donde está (podrías animar acá)
        // No devolver velocidad, el loop se detendrá y la UI mostrará mensaje
      }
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
    ctx.fillStyle = 'white';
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
