// ============================================================
// GAMES MODULE - Snake, Memory, Typing, 2048-style, etc.
// ============================================================

window.Games = {

  // ==================== SNAKE GAME ====================
  initSnake(canvasId) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const size = 20;
    let snake = [{x:10,y:10}];
    let dir = {x:1,y:0};
    let nextDir = {x:1,y:0};
    let food = {x:15,y:15};
    let score = 0;
    let gameOver = false;
    let interval;

    function randomFood() {
      return {
        x: Math.floor(Math.random()*(canvas.width/size)),
        y: Math.floor(Math.random()*(canvas.height/size))
      };
    }

    function draw() {
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0,0,canvas.width,canvas.height);
      // Draw food
      ctx.fillStyle = '#ff6b35';
      ctx.beginPath();
      ctx.arc(food.x*size+size/2, food.y*size+size/2, size/2-2, 0, Math.PI*2);
      ctx.fill();
      // Draw snake
      snake.forEach((seg,i) => {
        const alpha = 1 - (i/snake.length)*0.5;
        ctx.fillStyle = i===0 ? '#00ff88' : `rgba(0,200,100,${alpha})`;
        ctx.fillRect(seg.x*size+1, seg.y*size+1, size-2, size-2);
      });
      // Score
      ctx.fillStyle = '#fff';
      ctx.font = '14px monospace';
      ctx.fillText('Score: '+score, 8, 18);
      if (gameOver) {
        ctx.fillStyle = 'rgba(0,0,0,0.7)';
        ctx.fillRect(0,0,canvas.width,canvas.height);
        ctx.fillStyle = '#ff6b35';
        ctx.font = 'bold 24px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('GAME OVER', canvas.width/2, canvas.height/2-10);
        ctx.fillStyle = '#fff';
        ctx.font = '16px monospace';
        ctx.fillText('Score: '+score, canvas.width/2, canvas.height/2+20);
        ctx.fillText('Press Space to restart', canvas.width/2, canvas.height/2+45);
        ctx.textAlign = 'left';
      }
    }

    function update() {
      if (gameOver) return;
      dir = {...nextDir};
      const head = {x:snake[0].x+dir.x, y:snake[0].y+dir.y};
      const cols = canvas.width/size, rows = canvas.height/size;
      if (head.x<0||head.x>=cols||head.y<0||head.y>=rows) { gameOver=true; return; }
      if (snake.some(s=>s.x===head.x&&s.y===head.y)) { gameOver=true; return; }
      snake.unshift(head);
      if (head.x===food.x&&head.y===food.y) {
        score++; food=randomFood();
      } else { snake.pop(); }
    }

    function restart() {
      snake=[{x:10,y:10}]; dir={x:1,y:0}; nextDir={x:1,y:0};
      food=randomFood(); score=0; gameOver=false;
    }

    document.addEventListener('keydown', e => {
      const map = {ArrowUp:{x:0,y:-1},ArrowDown:{x:0,y:1},ArrowLeft:{x:-1,y:0},ArrowRight:{x:1,y:0}};
      if (map[e.key]) {
        const nd = map[e.key];
        if (nd.x !== -dir.x && nd.y !== -dir.y) nextDir = nd;
        e.preventDefault();
      }
      if (e.key===' ') { if(gameOver) restart(); }
    });

    // Touch controls
    let ts = null;
    canvas.addEventListener('touchstart', e => { ts=e.touches[0]; e.preventDefault(); }, {passive:false});
    canvas.addEventListener('touchend', e => {
      if (!ts) return;
      const dx = e.changedTouches[0].clientX - ts.clientX;
      const dy = e.changedTouches[0].clientY - ts.clientY;
      if (Math.abs(dx) > Math.abs(dy)) {
        if (dx>0 && dir.x!=-1) nextDir={x:1,y:0};
        else if (dx<0 && dir.x!=1) nextDir={x:-1,y:0};
      } else {
        if (dy>0 && dir.y!=-1) nextDir={x:0,y:1};
        else if (dy<0 && dir.y!=1) nextDir={x:0,y:-1};
      }
      e.preventDefault();
    }, {passive:false});

    clearInterval(interval);
    interval = setInterval(() => { update(); draw(); }, 120);
    return { stop: () => clearInterval(interval) };
  },

  // ==================== MEMORY CARD GAME ====================
  initMemory(containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;
    const emojis = ['🎮','🎸','🎯','🎲','🎪','🎨','🎭','🎬','🎵','🎤','🏆','🌟','🦋','🐬','🦊','🌺'];
    let cards = shuffle([...emojis,...emojis]);
    let flipped = [], matched = [], moves = 0, lock = false;

    function render() {
      container.innerHTML = '';
      container.style.display = 'grid';
      container.style.gridTemplateColumns = 'repeat(4,1fr)';
      container.style.gap = '8px';
      cards.forEach((emoji, i) => {
        const card = document.createElement('div');
        const isFlipped = flipped.includes(i) || matched.includes(i);
        card.style.cssText = `
          height:70px;border-radius:12px;display:flex;align-items:center;justify-content:center;
          font-size:1.8rem;cursor:pointer;transition:all 0.3s;user-select:none;
          background:${matched.includes(i) ? '#1a4a2a' : isFlipped ? '#1a2a4a' : '#1a1a2e'};
          border:2px solid ${matched.includes(i) ? '#00ff88' : isFlipped ? '#4a8aff' : '#333'};
          transform:${isFlipped ? 'scale(1)' : 'scale(0.95)'};
        `;
        card.textContent = isFlipped ? emoji : '❓';
        card.onclick = () => flip(i);
        container.appendChild(card);
      });
      const status = document.createElement('div');
      status.style.cssText = 'grid-column:1/-1;text-align:center;color:#aaa;font-size:0.9rem;padding:8px';
      if (matched.length === cards.length) {
        status.style.color = '#00ff88';
        status.innerHTML = `🎉 Completed in ${moves} moves! <button onclick="Games.initMemory('${containerId}')" style="margin-left:10px;background:#ff6b35;border:none;color:white;padding:4px 12px;border-radius:20px;cursor:pointer">Play Again</button>`;
      } else {
        status.textContent = `Moves: ${moves} | Matched: ${matched.length/2}/${emojis.length}`;
      }
      container.appendChild(status);
    }

    function flip(i) {
      if (lock || flipped.includes(i) || matched.includes(i)) return;
      flipped.push(i);
      if (flipped.length === 2) {
        moves++;
        lock = true;
        if (cards[flipped[0]] === cards[flipped[1]]) {
          matched.push(...flipped);
          flipped = []; lock = false;
        } else {
          setTimeout(() => { flipped = []; lock = false; render(); }, 900);
        }
      }
      render();
    }
    render();
  },

  // ==================== TYPING SPEED TEST ====================
  initTyping(containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;
    const passages = [
      "The quick brown fox jumps over the lazy dog near the riverbank at dawn.",
      "Programming is the art of telling another human being what one wants the computer to do.",
      "In the middle of every difficulty lies opportunity waiting to be discovered.",
      "The best way to predict the future is to invent it yourself.",
      "Science is not only a disciple of reason but also one of romance and passion.",
      "Life is what happens to you while you're busy making other plans.",
      "The only way to do great work is to love what you do and pursue it daily.",
    ];
    let text = passages[Math.floor(Math.random()*passages.length)];
    let startTime = null, done = false;

    container.innerHTML = `
      <div style="background:#1a1a2e;padding:20px;border-radius:16px">
        <div id="typing-text" style="font-family:monospace;font-size:1.1rem;line-height:2;letter-spacing:1px;margin-bottom:16px;padding:12px;background:#0a0a1a;border-radius:8px"></div>
        <textarea id="typing-input" style="width:100%;height:80px;background:#1a2a4a;color:#fff;border:2px solid #333;border-radius:8px;padding:10px;font-size:1rem;font-family:monospace;resize:none;box-sizing:border-box" placeholder="Start typing here..."></textarea>
        <div id="typing-stats" style="display:flex;gap:20px;margin-top:12px;justify-content:center"></div>
        <button onclick="Games.initTyping('${containerId}')" style="margin-top:10px;background:#ff6b35;border:none;color:white;padding:8px 20px;border-radius:20px;cursor:pointer;width:100%">New Text</button>
      </div>
    `;

    function renderText(typed) {
      const el = document.getElementById('typing-text');
      let html = '';
      for (let i=0; i<text.length; i++) {
        if (i < typed.length) {
          html += `<span style="color:${typed[i]===text[i]?'#00ff88':'#ff4444'};border-bottom:2px solid ${typed[i]===text[i]?'#00ff88':'#ff4444'}">${text[i]}</span>`;
        } else if (i === typed.length) {
          html += `<span style="border-left:2px solid #fff;color:#aaa">${text[i]}</span>`;
        } else {
          html += `<span style="color:#555">${text[i]}</span>`;
        }
      }
      el.innerHTML = html;
    }

    renderText('');
    const input = document.getElementById('typing-input');
    input.addEventListener('input', () => {
      if (!startTime && input.value.length > 0) startTime = Date.now();
      const typed = input.value;
      renderText(typed);
      if (typed === text && !done) {
        done = true;
        const elapsed = (Date.now()-startTime)/1000;
        const wpm = Math.round((text.split(' ').length/elapsed)*60);
        const accuracy = Math.round((text.split('').filter((c,i)=>c===typed[i]).length/text.length)*100);
        document.getElementById('typing-stats').innerHTML = `
          <div style="text-align:center;padding:10px 20px;background:#1a4a2a;border-radius:12px;color:#00ff88"><div style="font-size:1.5rem;font-weight:bold">${wpm}</div><div style="font-size:0.7rem">WPM</div></div>
          <div style="text-align:center;padding:10px 20px;background:#1a2a4a;border-radius:12px;color:#4a8aff"><div style="font-size:1.5rem;font-weight:bold">${elapsed.toFixed(1)}s</div><div style="font-size:0.7rem">TIME</div></div>
          <div style="text-align:center;padding:10px 20px;background:#4a1a1a;border-radius:12px;color:#ff8844"><div style="font-size:1.5rem;font-weight:bold">${accuracy}%</div><div style="font-size:0.7rem">ACCURACY</div></div>
        `;
        input.style.borderColor = '#00ff88';
      }
    });
  },

  // ==================== NUMBER GUESS GAME ====================
  initNumberGuess(containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;
    const max = 100;
    let target = Math.floor(Math.random()*max)+1;
    let attempts = 0, history = [];

    function render(msg='', msgColor='#aaa') {
      container.innerHTML = `
        <div style="background:#1a1a2e;padding:20px;border-radius:16px;text-align:center">
          <div style="color:#aaa;margin-bottom:16px">Guess the number between 1 and ${max}</div>
          <div style="display:flex;gap:10px;justify-content:center;margin-bottom:16px">
            <input id="guess-input" type="number" min="1" max="${max}" style="width:100px;padding:10px;text-align:center;background:#0a0a1a;color:#fff;border:2px solid #333;border-radius:8px;font-size:1.2rem" placeholder="?">
            <button id="guess-btn" style="background:#ff6b35;border:none;color:white;padding:10px 20px;border-radius:8px;cursor:pointer;font-size:1rem">Guess!</button>
          </div>
          <div style="color:${msgColor};font-size:1.1rem;min-height:30px;margin-bottom:12px">${msg}</div>
          <div style="color:#555;font-size:0.85rem">Attempts: ${attempts}</div>
          <div style="margin-top:10px;display:flex;flex-wrap:wrap;gap:5px;justify-content:center">
            ${history.map(h=>`<span style="padding:3px 8px;background:${h.hint==='low'?'#1a2a4a':h.hint==='high'?'#4a1a1a':'#1a4a2a'};border-radius:20px;font-size:0.8rem;color:${h.hint==='low'?'#4a8aff':h.hint==='high'?'#ff4444':'#00ff88'}">${h.n} ${h.hint==='low'?'↑':h.hint==='high'?'↓':'✓'}</span>`).join('')}
          </div>
        </div>
      `;
      const btn = document.getElementById('guess-btn');
      const inp = document.getElementById('guess-input');
      inp.addEventListener('keydown', e => { if(e.key==='Enter') btn.click(); });
      btn.onclick = () => {
        const guess = parseInt(inp.value);
        if (isNaN(guess)||guess<1||guess>max) return;
        attempts++;
        if (guess===target) {
          history.push({n:guess,hint:'exact'});
          render(`🎉 Correct! You got it in ${attempts} attempt${attempts>1?'s':''}!<br><button onclick="Games.initNumberGuess('${containerId}')" style="margin-top:8px;background:#00ff88;border:none;color:#000;padding:6px 16px;border-radius:20px;cursor:pointer">Play Again</button>`,'#00ff88');
        } else {
          const hint = guess<target?'low':'high';
          history.push({n:guess,hint});
          render(guess<target?`📈 Too low! Try higher.`:`📉 Too high! Try lower.`, guess<target?'#4a8aff':'#ff4444');
        }
      };
    }
    render();
  },

  // ==================== REACTION TIME TEST ====================
  initReaction(containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;
    let state = 'waiting', startTime, timer, results = [];

    function render(phase) {
      const colors = {waiting:'#1a1a2e', ready:'#4a1a00', go:'#00ff88', result:'#1a1a2e'};
      const texts = {
        waiting:`<div style="text-align:center;padding:40px">
          <div style="font-size:2rem;margin-bottom:16px">⚡ Reaction Test</div>
          <div style="color:#aaa;margin-bottom:20px">Test how fast your reflexes are!</div>
          <div style="color:#555;font-size:0.9rem">Average human: 200-250ms</div>
          <button onclick="Games.startReaction('${containerId}')" style="margin-top:20px;background:#ff6b35;border:none;color:white;padding:12px 30px;border-radius:30px;cursor:pointer;font-size:1rem">Start Test</button>
        </div>`,
        ready:`<div style="text-align:center;padding:60px 40px;cursor:pointer" onclick="Games.earlyClick('${containerId}')">
          <div style="font-size:3rem">⏳</div>
          <div style="color:#ff8844;font-size:1.2rem;margin-top:16px">Wait for GREEN...</div>
        </div>`,
        go:`<div style="text-align:center;padding:60px 40px;cursor:pointer" onclick="Games.clickGo('${containerId}')">
          <div style="font-size:3rem">🟢</div>
          <div style="color:#00ff88;font-size:1.5rem;margin-top:16px;font-weight:bold">CLICK NOW!</div>
        </div>`,
        result:''
      };
      if (phase === 'result') {
        const last = results[results.length-1];
        const avg = results.length > 1 ? Math.round(results.reduce((a,b)=>a+b,0)/results.length) : null;
        const grade = last < 150 ? {g:'S',c:'#ffd700',t:'Elite Reflexes!'} : last < 200 ? {g:'A',c:'#00ff88',t:'Excellent!'} : last < 250 ? {g:'B',c:'#4a8aff',t:'Good job!'} : last < 350 ? {g:'C',c:'#ff8844',t:'Average'} : {g:'D',c:'#ff4444',t:'Keep practicing!'};
        container.innerHTML = `
          <div style="text-align:center;padding:30px;background:#1a1a2e;border-radius:16px">
            <div style="font-size:3rem;color:${grade.c}">${grade.g}</div>
            <div style="font-size:2rem;font-weight:bold;margin:8px 0">${last}ms</div>
            <div style="color:${grade.c}">${grade.t}</div>
            ${avg?`<div style="color:#555;font-size:0.85rem;margin-top:8px">Avg of ${results.length} tries: ${avg}ms</div>`:''}
            <div style="display:flex;gap:10px;justify-content:center;margin-top:16px">
              <button onclick="Games.startReaction('${containerId}')" style="background:#ff6b35;border:none;color:white;padding:10px 20px;border-radius:20px;cursor:pointer">Try Again</button>
              <button onclick="Games.initReaction('${containerId}')" style="background:#333;border:none;color:white;padding:10px 20px;border-radius:20px;cursor:pointer">Reset</button>
            </div>
          </div>
        `;
        return;
      }
      container.innerHTML = `<div style="border-radius:16px;overflow:hidden;background:${colors[phase]}">${texts[phase]}</div>`;
    }

    window.Games.startReaction = (id) => {
      if (id !== containerId) return;
      state = 'ready';
      render('ready');
      const delay = 1000 + Math.random()*3000;
      timer = setTimeout(() => {
        state = 'go';
        startTime = Date.now();
        render('go');
      }, delay);
    };

    window.Games.earlyClick = (id) => {
      if (id !== containerId) return;
      clearTimeout(timer);
      container.innerHTML = `<div style="text-align:center;padding:40px;background:#4a0a0a;border-radius:16px">
        <div style="font-size:2rem">😬 Too early!</div>
        <div style="color:#aaa;margin:12px 0">You clicked before the green signal.</div>
        <button onclick="Games.startReaction('${containerId}')" style="background:#ff6b35;border:none;color:white;padding:10px 20px;border-radius:20px;cursor:pointer">Try Again</button>
      </div>`;
    };

    window.Games.clickGo = (id) => {
      if (id !== containerId) return;
      const rt = Date.now() - startTime;
      results.push(rt);
      state = 'result';
      render('result');
    };

    render('waiting');
  },
};
