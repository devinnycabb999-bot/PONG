// Simple Pong game
(function () {
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');

  const leftScoreEl = document.getElementById('leftScore');
  const rightScoreEl = document.getElementById('rightScore');
  const restartBtn = document.getElementById('restartBtn');

  const W = canvas.width;
  const H = canvas.height;

  // Paddle configuration
  const PADDLE_WIDTH = 12;
  const PADDLE_HEIGHT = 100;
  const PADDLE_SPEED = 6; // keyboard speed

  // Ball configuration
  const BALL_RADIUS = 8;
  const BALL_START_SPEED = 5;
  const BALL_SPEED_INCREASE = 0.25; // increase per paddle hit
  const MAX_BOUNCE_ANGLE = (75 * Math.PI) / 180; // radians

  // Game state
  let leftScore = 0;
  let rightScore = 0;
  let paused = false;

  const leftPaddle = {
    x: 20,
    y: (H - PADDLE_HEIGHT) / 2,
    width: PADDLE_WIDTH,
    height: PADDLE_HEIGHT,
    dy: 0,
  };

  const rightPaddle = {
    x: W - 20 - PADDLE_WIDTH,
    y: (H - PADDLE_HEIGHT) / 2,
    width: PADDLE_WIDTH,
    height: PADDLE_HEIGHT,
  };

  const ball = {
    x: W / 2,
    y: H / 2,
    vx: 0,
    vy: 0,
    speed: BALL_START_SPEED,
    r: BALL_RADIUS,
  };

  // Keyboard state
  const keys = {
    ArrowUp: false,
    ArrowDown: false,
  };

  // Initialize
  function resetBall(direction = 1) {
    ball.x = W / 2;
    ball.y = H / 2;
    ball.speed = BALL_START_SPEED;

    // Start with a slight random angle up or down
    const angle = (Math.random() * (Math.PI / 4)) - (Math.PI / 8); // -22.5deg .. 22.5deg
    ball.vx = direction * ball.speed * Math.cos(angle);
    ball.vy = ball.speed * Math.sin(angle);
  }

  // Serve: randomly choose starting direction
  function serve() {
    const dir = Math.random() < 0.5 ? -1 : 1;
    resetBall(dir);
  }

  // Collision detection: AABB for paddle, circle for ball
  function paddleCollision(paddle) {
    // Closest point on paddle rectangle to ball center
    const closestX = clamp(ball.x, paddle.x, paddle.x + paddle.width);
    const closestY = clamp(ball.y, paddle.y, paddle.y + paddle.height);
    const dx = ball.x - closestX;
    const dy = ball.y - closestY;
    return dx * dx + dy * dy <= ball.r * ball.r;
  }

  function clamp(v, a, b) {
    return Math.max(a, Math.min(b, v));
  }

  function update() {
    if (paused) return;

    // Move left paddle with keyboard
    if (keys.ArrowUp) leftPaddle.y -= PADDLE_SPEED;
    if (keys.ArrowDown) leftPaddle.y += PADDLE_SPEED;

    // Keep left paddle inside canvas
    leftPaddle.y = clamp(leftPaddle.y, 0, H - leftPaddle.height);

    // Simple AI for right paddle: follow ball with max speed
    const aiCenter = rightPaddle.y + rightPaddle.height / 2;
    const diff = ball.y - aiCenter;
    const AI_MAX_SPEED = 5;
    rightPaddle.y += clamp(diff * 0.12, -AI_MAX_SPEED, AI_MAX_SPEED);
    rightPaddle.y = clamp(rightPaddle.y, 0, H - rightPaddle.height);

    // Move ball
    ball.x += ball.vx;
    ball.y += ball.vy;

    // Wall collision (top/bottom)
    if (ball.y - ball.r <= 0) {
      ball.y = ball.r;
      ball.vy = -ball.vy;
    } else if (ball.y + ball.r >= H) {
      ball.y = H - ball.r;
      ball.vy = -ball.vy;
    }

    // Paddle collisions
    // Left paddle
    if (ball.vx < 0 && paddleCollision(leftPaddle)) {
      // Calculate where on the paddle we hit [-1 .. 1]
      const relativeIntersectY = (leftPaddle.y + leftPaddle.height / 2) - ball.y;
      const normalized = relativeIntersectY / (leftPaddle.height / 2);
      const bounceAngle = normalized * MAX_BOUNCE_ANGLE;
      // Set direction to the right
      ball.speed += BALL_SPEED_INCREASE;
      ball.vx = Math.abs(ball.speed * Math.cos(bounceAngle));
      ball.vy = -ball.speed * Math.sin(bounceAngle);

      // Nudge out to avoid sticking
      ball.x = leftPaddle.x + leftPaddle.width + ball.r + 0.5;
    }

    // Right paddle
    if (ball.vx > 0 && paddleCollision(rightPaddle)) {
      const relativeIntersectY = (rightPaddle.y + rightPaddle.height / 2) - ball.y;
      const normalized = relativeIntersectY / (rightPaddle.height / 2);
      const bounceAngle = normalized * MAX_BOUNCE_ANGLE;
      ball.speed += BALL_SPEED_INCREASE;
      ball.vx = -Math.abs(ball.speed * Math.cos(bounceAngle));
      ball.vy = -ball.speed * Math.sin(bounceAngle);

      ball.x = rightPaddle.x - ball.r - 0.5;
    }

    // Score detection
    if (ball.x + ball.r < 0) {
      // Computer scores
      rightScore += 1;
      rightScoreEl.textContent = rightScore;
      serveTo(-1); // serve from left to right (ball moves right)
    } else if (ball.x - ball.r > W) {
      // Player scores
      leftScore += 1;
      leftScoreEl.textContent = leftScore;
      serveTo(1); // serve from right to left (ball moves left)
    }
  }

  // serveTo: direction parameter indicates which side ball initially moves towards
  function serveTo(direction) {
    // Pause briefly and then serve
    paused = true;
    setTimeout(() => {
      resetBall(direction);
      paused = false;
    }, 600);
  }

  // Render
  function drawNet() {
    const segment = 12;
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    for (let y = 0; y < H; y += segment * 1.6) {
      ctx.fillRect(W / 2 - 1, y, 2, segment);
    }
  }

  function draw() {
    // Background
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#071129';
    ctx.fillRect(0, 0, W, H);

    // Net
    drawNet();

    // Paddles
    ctx.fillStyle = '#00d1b2';
    // left
    roundRect(ctx, leftPaddle.x, leftPaddle.y, leftPaddle.width, leftPaddle.height, 6, true, false);
    // right
    roundRect(ctx, rightPaddle.x, rightPaddle.y, rightPaddle.width, rightPaddle.height, 6, true, false);

    // Ball
    ctx.beginPath();
    ctx.fillStyle = '#e6eef6';
    ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
    ctx.fill();

    // Optionally draw center text when paused
    if (paused) {
      ctx.fillStyle = 'rgba(230,238,246,0.14)';
      ctx.font = '18px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Paused', W / 2, 40);
    }
  }

  // Utility to draw rounded rectangles
  function roundRect(ctx, x, y, w, h, r, fill, stroke) {
    if (typeof r === 'undefined') r = 5;
    if (typeof stroke === 'undefined') stroke = true;
    if (typeof r === 'number') {
      r = { tl: r, tr: r, br: r, bl: r };
    } else {
      const defaultRadius = { tl: 0, tr: 0, br: 0, bl: 0 };
      for (const side in defaultRadius) {
        r[side] = r[side] || defaultRadius[side];
      }
    }
    ctx.beginPath();
    ctx.moveTo(x + r.tl, y);
    ctx.lineTo(x + w - r.tr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r.tr);
    ctx.lineTo(x + w, y + h - r.br);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r.br, y + h);
    ctx.lineTo(x + r.bl, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r.bl);
    ctx.lineTo(x, y + r.tl);
    ctx.quadraticCurveTo(x, y, x + r.tl, y);
    ctx.closePath();
    if (fill) ctx.fill();
    if (stroke) ctx.stroke();
  }

  // Game loop
  function loop() {
    update();
    draw();
    requestAnimationFrame(loop);
  }

  // Controls
  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    // Map mouse position to canvas coordinate
    const y = (e.clientY - rect.top) * (canvas.height / rect.height);
    leftPaddle.y = clamp(y - leftPaddle.height / 2, 0, H - leftPaddle.height);
  });

  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space') {
      paused = !paused;
      // If unpausing and ball at center with zero velocity, serve
      if (!paused && (ball.vx === 0 && ball.vy === 0)) serve();
      e.preventDefault();
      return;
    }
    if (e.code === 'ArrowUp' || e.code === 'ArrowDown') {
      keys[e.code] = true;
      e.preventDefault();
    }
  });

  window.addEventListener('keyup', (e) => {
    if (e.code === 'ArrowUp' || e.code === 'ArrowDown') {
      keys[e.code] = false;
      e.preventDefault();
    }
  });

  // Restart button
  restartBtn.addEventListener('click', () => {
    leftScore = 0;
    rightScore = 0;
    leftScoreEl.textContent = leftScore;
    rightScoreEl.textContent = rightScore;
    leftPaddle.y = (H - leftPaddle.height) / 2;
    rightPaddle.y = (H - rightPaddle.height) / 2;
    paused = false;
    serve();
  });

  // Utility serve wrapper to choose direction: 1 -> ball moves to right, -1 -> ball moves to left
  function serveTo(direction) {
    paused = true;
    setTimeout(() => {
      resetBall(direction);
      paused = false;
    }, 600);
  }

  // Start game
  serve();
  requestAnimationFrame(loop);
})();
