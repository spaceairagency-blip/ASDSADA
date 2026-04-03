// ============================================================
// MAIN APP - Navigation, PWA install, sections
// ============================================================

window.App = {
  currentSection: 'home',
  deferredPrompt: null,
  triviaState: { q: null, answered: false, score: 0, total: 0 },
  wordState: { current: null, revealed: false },

  init() {
    // Register service worker
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js')
        .then(r => console.log('SW registered'))
        .catch(e => console.log('SW error', e));
    }

    // PWA install prompt
    window.addEventListener('beforeinstallprompt', e => {
      e.preventDefault();
      this.deferredPrompt = e;
      document.getElementById('install-btn')?.classList.remove('hidden');
    });

    window.addEventListener('appinstalled', () => {
      document.getElementById('install-btn')?.classList.add('hidden');
      this.deferredPrompt = null;
    });

    // Init countdown
    Countdown.init();

    // Load initial section
    this.loadSection('home');

    // Navigation
    document.querySelectorAll('[data-nav]').forEach(el => {
      el.addEventListener('click', () => this.loadSection(el.dataset.nav));
    });

    // Random content every 30 seconds on home
    setInterval(() => {
      if (this.currentSection === 'home') this.refreshHomeCards();
    }, 30000);
  },

  loadSection(name) {
    this.currentSection = name;
    document.querySelectorAll('.section').forEach(s => s.classList.add('hidden'));
    document.getElementById('section-'+name)?.classList.remove('hidden');
    document.querySelectorAll('[data-nav]').forEach(el => {
      el.classList.toggle('active', el.dataset.nav === name);
    });
    // Initialize section-specific content
    const loaders = {
      home: () => this.loadHome(),
      jokes: () => this.loadJokes(),
      trivia: () => this.loadTrivia(),
      riddles: () => this.loadRiddles(),
      facts: () => this.loadFacts(),
      games: () => this.loadGames(),
      stories: () => this.loadStories(),
      words: () => this.loadWords(),
      more: () => this.loadMore(),
    };
    loaders[name]?.();
    window.scrollTo(0,0);
  },

  // ==================== HOME ====================
  loadHome() {
    this.refreshHomeCards();
    this.loadDailyQuote();
  },

  refreshHomeCards() {
    const db = window.EntertainmentDB;
    // Random joke
    const joke = window.getRandom(db.jokes);
    const jokeEl = document.getElementById('home-joke');
    if (jokeEl) jokeEl.innerHTML = `<div class="card-q">${joke.q}</div><div class="card-a reveal-btn" onclick="this.classList.add('revealed')" data-ans="${joke.a}">Tap to reveal punchline 👆</div>`;
    const jokeEl2 = document.getElementById('home-joke-a');
    if (jokeEl2) jokeEl2.textContent = joke.a;

    // Random fact
    const fact = window.getRandom(db.facts);
    const factEl = document.getElementById('home-fact');
    if (factEl) factEl.innerHTML = `<span class="fact-icon">💡</span> ${fact.text}`;

    // Random trivia
    const tv = window.getRandom(db.trivia);
    const tvEl = document.getElementById('home-trivia');
    if (tvEl) {
      tvEl.innerHTML = `
        <div class="trivia-q">${tv.q}</div>
        <div class="trivia-opts" id="home-trivia-opts">
          ${tv.opts.map((o,i) => `<button class="trivia-opt" onclick="App.checkHomeTrivia(${i},${tv.ans},this,'${tv.fact.replace(/'/g,"&#39;")}')">${String.fromCharCode(65+i)}. ${o}</button>`).join('')}
        </div>
      `;
    }
  },

  checkHomeTrivia(chosen, correct, btn, fact) {
    const opts = document.querySelectorAll('#home-trivia-opts .trivia-opt');
    opts.forEach((b,i) => {
      b.disabled = true;
      if (i === correct) b.classList.add('correct');
      else if (b === btn && chosen !== correct) b.classList.add('wrong');
    });
    const factEl = document.createElement('div');
    factEl.className = 'fact-reveal';
    factEl.textContent = '💡 ' + fact;
    btn.closest('.trivia-opts').after(factEl);
  },

  loadDailyQuote() {
    const quotes = [
      {q:"The secret of getting ahead is getting started.",a:"Mark Twain"},
      {q:"It always seems impossible until it's done.",a:"Nelson Mandela"},
      {q:"The best time to plant a tree was 20 years ago. The second best time is now.",a:"Chinese Proverb"},
      {q:"Life is not measured by the number of breaths we take, but by the moments that take our breath away.",a:"Maya Angelou"},
      {q:"In the middle of difficulty lies opportunity.",a:"Albert Einstein"},
      {q:"The only way to do great work is to love what you do.",a:"Steve Jobs"},
      {q:"Adventure is worthwhile in itself.",a:"Amelia Earhart"},
      {q:"Not all those who wander are lost.",a:"J.R.R. Tolkien"},
      {q:"The journey of a thousand miles begins with one step.",a:"Lao Tzu"},
      {q:"To travel is to live.",a:"Hans Christian Andersen"},
      {q:"Every day is a new adventure.",a:"Unknown"},
      {q:"Life is either a daring adventure or nothing at all.",a:"Helen Keller"},
      {q:"The world is a book, and those who don't travel read only one page.",a:"Saint Augustine"},
    ];
    const seed = window.getDailySeed();
    const quote = quotes[seed % quotes.length];
    const el = document.getElementById('daily-quote');
    if (el) el.innerHTML = `<blockquote>"${quote.q}"</blockquote><cite>— ${quote.a}</cite>`;
  },

  // ==================== JOKES ====================
  loadJokes() {
    const db = window.EntertainmentDB;
    const container = document.getElementById('jokes-container');
    if (!container) return;
    const categories = [...new Set(db.jokes.map(j => j.cat))];
    let activeCat = 'all';
    let current = null;

    const render = () => {
      const pool = activeCat === 'all' ? db.jokes : db.jokes.filter(j => j.cat === activeCat);
      const joke = window.getRandom(pool);
      current = joke;
      document.getElementById('joke-q').textContent = joke.q;
      document.getElementById('joke-a').textContent = joke.a;
      document.getElementById('joke-a').classList.remove('show');
      document.getElementById('reveal-joke').style.display = 'block';
      document.getElementById('joke-a').style.display = 'none';
    };

    container.innerHTML = `
      <div class="cat-filter">
        ${['all',...categories].map(c=>`<button class="cat-btn${c==='all'?' active':''}" data-cat="${c}">${c.toUpperCase()}</button>`).join('')}
      </div>
      <div class="joke-card">
        <div class="joke-icon">😂</div>
        <div id="joke-q" class="joke-q"></div>
        <button id="reveal-joke" class="reveal-btn" onclick="document.getElementById('joke-a').style.display='block';this.style.display='none'">Reveal Punchline 🥁</button>
        <div id="joke-a" class="joke-a" style="display:none"></div>
      </div>
      <div class="joke-actions">
        <button class="btn-primary" onclick="App.loadJokes()">Next Joke 🔀</button>
      </div>
      <div id="joke-counter" class="counter-text"></div>
    `;

    container.querySelectorAll('.cat-btn').forEach(btn => {
      btn.onclick = () => {
        container.querySelectorAll('.cat-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        activeCat = btn.dataset.cat;
        render();
      };
    });

    render();
    document.getElementById('joke-counter').textContent = `${db.jokes.length} jokes in the collection!`;
  },

  // ==================== TRIVIA ====================
  loadTrivia() {
    const db = window.EntertainmentDB;
    let state = { score: 0, total: 0, streak: 0, maxStreak: 0 };
    const categories = [...new Set(db.trivia.map(t => t.cat))];
    let activeCat = 'all';
    let pool = [...db.trivia];
    let used = new Set();

    const getNext = () => {
      const filtered = (activeCat==='all' ? pool : pool.filter(t=>t.cat===activeCat)).filter(t=>!used.has(t.id));
      if (filtered.length === 0) { used.clear(); return getNext(); }
      const q = window.getRandom(filtered);
      used.add(q.id);
      return q;
    };

    const render = () => {
      const q = getNext();
      const container = document.getElementById('trivia-container');
      if (!container) return;

      container.innerHTML = `
        <div class="trivia-stats">
          <span>✅ ${state.score}/${state.total}</span>
          <span>🔥 Streak: ${state.streak}</span>
          <span>⭐ Best: ${state.maxStreak}</span>
        </div>
        <div class="cat-filter">
          ${['all',...categories].map(c=>`<button class="cat-btn${c===activeCat?' active':''}" data-cat="${c}">${c}</button>`).join('')}
        </div>
        <div class="trivia-card">
          <div class="trivia-cat-badge">${q.cat.toUpperCase()}</div>
          <div class="trivia-question">${q.q}</div>
          <div class="trivia-options">
            ${q.opts.map((o,i)=>`
              <button class="trivia-option" onclick="App.answerTrivia(${i},${q.ans},this,'${q.fact?.replace(/'/g,"&#39;")}')" data-idx="${i}">
                <span class="opt-letter">${String.fromCharCode(65+i)}</span>
                <span>${o}</span>
              </button>
            `).join('')}
          </div>
          <div id="trivia-fact" class="trivia-fact hidden"></div>
          <button id="next-trivia" class="btn-primary hidden" onclick="App.loadTrivia()">Next Question →</button>
        </div>
        <div style="text-align:center;color:#555;font-size:0.8rem;margin-top:10px">${db.trivia.length} questions in the bank!</div>
      `;

      container.querySelectorAll('.cat-btn').forEach(btn => {
        btn.onclick = () => {
          activeCat = btn.dataset.cat;
          used.clear();
          App.loadTrivia();
        };
      });

      window.App.answerTrivia = (chosen, correct, btn, fact) => {
        state.total++;
        const opts = container.querySelectorAll('.trivia-option');
        opts.forEach((b,i) => {
          b.disabled = true;
          if (i===correct) b.classList.add('correct');
          else if (b===btn && chosen!==correct) b.classList.add('wrong');
        });
        if (chosen===correct) {
          state.score++;
          state.streak++;
          if (state.streak > state.maxStreak) state.maxStreak = state.streak;
        } else {
          state.streak = 0;
        }
        // Update stats
        container.querySelector('.trivia-stats').innerHTML = `
          <span>✅ ${state.score}/${state.total}</span>
          <span>🔥 Streak: ${state.streak}</span>
          <span>⭐ Best: ${state.maxStreak}</span>
        `;
        if (fact) {
          const f = document.getElementById('trivia-fact');
          if (f) { f.textContent = '💡 ' + fact; f.classList.remove('hidden'); }
        }
        document.getElementById('next-trivia')?.classList.remove('hidden');
      };
    };

    render();
  },

  // ==================== RIDDLES ====================
  loadRiddles() {
    const db = window.EntertainmentDB;
    const container = document.getElementById('riddles-container');
    if (!container) return;
    let used = new Set();
    let hintUsed = false;

    const render = () => {
      const pool = db.riddles.filter(r => !used.has(r.id));
      if (pool.length === 0) used.clear();
      const riddle = window.getRandom(pool.length ? pool : db.riddles);
      used.add(riddle.id);
      hintUsed = false;

      container.innerHTML = `
        <div class="riddle-card">
          <div class="riddle-icon">🤔</div>
          <div class="riddle-q">${riddle.q}</div>
          <div class="riddle-actions">
            <button class="btn-hint" onclick="document.getElementById('riddle-hint').classList.remove('hidden');this.style.display='none'">💡 Hint</button>
            <button class="btn-reveal" onclick="document.getElementById('riddle-ans').classList.remove('hidden');document.getElementById('riddle-reveal-btn').style.display='none'">Reveal Answer</button>
          </div>
          <div id="riddle-hint" class="riddle-hint hidden">Hint: ${riddle.hint}</div>
          <div id="riddle-ans" class="riddle-answer hidden">✅ ${riddle.a}</div>
          <button id="riddle-reveal-btn" class="btn-primary" style="margin-top:16px" onclick="App.loadRiddles()">Next Riddle →</button>
        </div>
        <div style="text-align:center;color:#555;font-size:0.8rem;margin-top:10px">${db.riddles.length} riddles total!</div>
      `;
    };

    render();
  },

  // ==================== FACTS ====================
  loadFacts() {
    const db = window.EntertainmentDB;
    const container = document.getElementById('facts-container');
    if (!container) return;
    const categories = [...new Set(db.facts.map(f => f.cat))];
    let activeCat = 'all';
    let shown = new Set();

    const render = () => {
      const pool = (activeCat==='all' ? db.facts : db.facts.filter(f=>f.cat===activeCat)).filter(f=>!shown.has(f.id));
      if (pool.length === 0) shown.clear();
      const facts = window.shuffle(pool.length ? pool : db.facts).slice(0, 5);
      facts.forEach(f => shown.add(f.id));

      const catIcons = {nature:'🌿',body:'🫀',animal:'🦁',science:'🔬',history:'📜',tech:'💻',weird:'🤯',food:'🍕'};

      document.getElementById('facts-list').innerHTML = facts.map(f => `
        <div class="fact-card" onclick="this.classList.toggle('expanded')">
          <div class="fact-header">
            <span class="fact-cat-icon">${catIcons[f.cat]||'💡'}</span>
            <span class="fact-cat-label">${f.cat}</span>
            <span class="fact-expand">+</span>
          </div>
          <div class="fact-text">${f.text}</div>
        </div>
      `).join('');
    };

    container.innerHTML = `
      <div class="cat-filter">
        ${['all',...categories].map(c=>`<button class="cat-btn${c==='all'?' active':''}" data-cat="${c}">${c}</button>`).join('')}
      </div>
      <div id="facts-list"></div>
      <div style="text-align:center;margin-top:16px">
        <button class="btn-primary" onclick="App.loadFacts()">Load More Facts 🔄</button>
      </div>
      <div style="text-align:center;color:#555;font-size:0.8rem;margin-top:8px">${db.facts.length} amazing facts!</div>
    `;

    container.querySelectorAll('.cat-btn').forEach(btn => {
      btn.onclick = () => {
        container.querySelectorAll('.cat-btn').forEach(b=>b.classList.remove('active'));
        btn.classList.add('active');
        activeCat = btn.dataset.cat;
        shown.clear();
        render();
      };
    });

    render();
  },

  // ==================== GAMES ====================
  loadGames() {
    // Games are loaded on demand via buttons
  },

  switchGame(name) {
    document.querySelectorAll('.game-panel').forEach(p => p.classList.add('hidden'));
    document.getElementById('game-'+name)?.classList.remove('hidden');
    document.querySelectorAll('.game-tab').forEach(t => t.classList.toggle('active', t.dataset.game===name));

    const inits = {
      snake: () => Games.initSnake('snake-canvas'),
      memory: () => Games.initMemory('memory-grid'),
      typing: () => Games.initTyping('typing-container'),
      guess: () => Games.initNumberGuess('guess-container'),
      reaction: () => Games.initReaction('reaction-container'),
    };
    inits[name]?.();
  },

  // ==================== STORIES ====================
  loadStories() {
    const db = window.EntertainmentDB;
    const container = document.getElementById('stories-container');
    if (!container) return;
    const genres = [...new Set(db.stories.map(s => s.genre))];
    let activeGenre = 'all';
    let idx = 0;

    const render = () => {
      const pool = activeGenre==='all' ? db.stories : db.stories.filter(s=>s.genre===activeGenre);
      const story = pool[idx % pool.length];

      document.getElementById('story-display').innerHTML = `
        <div class="story-card">
          <div class="story-genre">${story.genre.toUpperCase()}</div>
          <div class="story-title">${story.title}</div>
          <div class="story-text">${story.text}</div>
        </div>
      `;
    };

    container.innerHTML = `
      <div class="cat-filter">
        ${['all',...genres].map(g=>`<button class="cat-btn${g==='all'?' active':''}" data-genre="${g}">${g}</button>`).join('')}
      </div>
      <div id="story-display"></div>
      <div class="story-nav">
        <button class="btn-secondary" onclick="App.prevStory()">← Previous</button>
        <button class="btn-primary" onclick="App.nextStory()">Next Story →</button>
      </div>
      <div style="text-align:center;color:#555;font-size:0.8rem;margin-top:8px">${db.stories.length} micro-stories</div>
    `;

    container.querySelectorAll('.cat-btn').forEach(btn => {
      btn.onclick = () => {
        container.querySelectorAll('.cat-btn').forEach(b=>b.classList.remove('active'));
        btn.classList.add('active');
        activeGenre = btn.dataset.genre;
        idx = 0;
        render();
      };
    });

    window.App.nextStory = () => { idx++; render(); };
    window.App.prevStory = () => { idx = Math.max(0,idx-1); render(); };
    render();
  },

  // ==================== WORDS ====================
  loadWords() {
    const db = window.EntertainmentDB;
    const container = document.getElementById('words-container');
    if (!container) return;
    let mode = 'scramble';
    let scrambleIdx = 0, fillIdx = 0, ttIdx = 0, wyrIdx = 0;
    const scrambles = window.shuffle([...db.wordGames.scrambles]);
    const fills = window.shuffle([...db.wordGames.fillBlanks]);
    const twisters = window.shuffle([...db.tongueTwisters]);
    const wyr = window.shuffle([...db.wouldYouRather]);

    const renderMode = () => {
      const panels = {
        scramble: renderScramble,
        fill: renderFill,
        tongue: renderTongue,
        wyr: renderWYR,
      };
      panels[mode]?.();
    };

    const renderScramble = () => {
      const item = scrambles[scrambleIdx % scrambles.length];
      let userInput = '';
      document.getElementById('word-content').innerHTML = `
        <div class="word-card">
          <div class="scramble-label">Unscramble this word:</div>
          <div class="scrambled-word">${item.scrambled.split('').join(' ')}</div>
          <div class="hint-text">Hint: ${item.hint}</div>
          <input id="scramble-input" type="text" class="word-input" placeholder="Your answer..." maxlength="20">
          <div style="display:flex;gap:10px;justify-content:center;margin-top:12px">
            <button class="btn-primary" onclick="App.checkScramble('${item.answer}')">Check ✓</button>
            <button class="btn-secondary" onclick="scrambleIdx++;renderMode()">Skip →</button>
          </div>
          <div id="scramble-result"></div>
        </div>
      `;
      window.renderMode = renderMode;
    };

    window.App.checkScramble = (ans) => {
      const inp = document.getElementById('scramble-input');
      const res = document.getElementById('scramble-result');
      if (!inp || !res) return;
      const userAns = inp.value.trim().toUpperCase();
      if (userAns === ans) {
        res.innerHTML = `<div class="result-correct">✅ Correct! The answer is <strong>${ans}</strong></div>`;
        setTimeout(() => { scrambleIdx++; renderMode(); }, 1500);
      } else {
        res.innerHTML = `<div class="result-wrong">❌ Not quite. Try again!</div>`;
      }
    };

    const renderFill = () => {
      const item = fills[fillIdx % fills.length];
      document.getElementById('word-content').innerHTML = `
        <div class="word-card">
          <div class="fill-label">Fill in the blank:</div>
          <div class="fill-sentence">${item.q}</div>
          <input id="fill-input" type="text" class="word-input" placeholder="Your answer...">
          <div style="display:flex;gap:10px;justify-content:center;margin-top:12px">
            <button class="btn-primary" onclick="App.checkFill('${item.a}','${(item.alt||[]).join(',')}')">Check ✓</button>
            <button class="btn-secondary" onclick="fillIdx++;renderMode()">Skip →</button>
          </div>
          <div id="fill-result"></div>
        </div>
      `;
      window.renderMode = renderMode;
    };

    window.App.checkFill = (ans, alts) => {
      const inp = document.getElementById('fill-input');
      const res = document.getElementById('fill-result');
      if (!inp || !res) return;
      const userAns = inp.value.trim().toLowerCase();
      const correct = [ans, ...(alts ? alts.split(',') : [])].map(a=>a.toLowerCase());
      if (correct.includes(userAns)) {
        res.innerHTML = `<div class="result-correct">✅ Correct!</div>`;
        setTimeout(() => { fillIdx++; renderMode(); }, 1500);
      } else {
        res.innerHTML = `<div class="result-wrong">❌ Try again! Hint: starts with "${ans[0]}"</div>`;
      }
    };

    const renderTongue = () => {
      const tt = twisters[ttIdx % twisters.length];
      const speeds = {fast:'🔴 FAST',medium:'🟡 MEDIUM',hard:'🔥 HARD'};
      document.getElementById('word-content').innerHTML = `
        <div class="word-card">
          <div class="tt-speed">${speeds[tt.speed]||''}</div>
          <div class="tt-text">${tt.text}</div>
          ${tt.note ? `<div class="tt-note">${tt.note}</div>` : ''}
          <div class="tt-challenge">Say it 3 times fast! 🏃</div>
          <div style="display:flex;gap:10px;justify-content:center;margin-top:16px">
            <button class="btn-primary" onclick="ttIdx++;renderMode()">Next Twister →</button>
          </div>
        </div>
      `;
      window.renderMode = renderMode;
    };

    const renderWYR = () => {
      const item = wyr[wyrIdx % wyr.length];
      document.getElementById('word-content').innerHTML = `
        <div class="word-card">
          <div class="wyr-label">Would You Rather...?</div>
          <div class="wyr-options">
            <button class="wyr-btn" onclick="App.chooseWYR(this,'A')">
              <div class="wyr-letter">A</div>
              <div>${item.a}</div>
            </button>
            <div class="wyr-or">OR</div>
            <button class="wyr-btn" onclick="App.chooseWYR(this,'B')">
              <div class="wyr-letter">B</div>
              <div>${item.b}</div>
            </button>
          </div>
          <div id="wyr-result"></div>
        </div>
      `;
      window.App.chooseWYR = (btn, choice) => {
        document.querySelectorAll('.wyr-btn').forEach(b=>b.disabled=true);
        btn.style.background = '#1a4a2a';
        btn.style.borderColor = '#00ff88';
        const res = document.getElementById('wyr-result');
        if (res) {
          res.innerHTML = `<div style="text-align:center;margin-top:16px">
            <div style="color:#00ff88;margin-bottom:8px">You chose ${choice}!</div>
            <button class="btn-primary" onclick="wyrIdx++;renderMode()">Next Question →</button>
          </div>`;
        }
      };
      window.renderMode = renderMode;
    };

    container.innerHTML = `
      <div class="mode-tabs">
        <button class="mode-tab active" data-mode="scramble" onclick="App.switchWordMode('scramble',this)">🔤 Scramble</button>
        <button class="mode-tab" data-mode="fill" onclick="App.switchWordMode('fill',this)">✏️ Fill</button>
        <button class="mode-tab" data-mode="tongue" onclick="App.switchWordMode('tongue',this)">👅 Twisters</button>
        <button class="mode-tab" data-mode="wyr" onclick="App.switchWordMode('wyr',this)">🤔 Would You Rather</button>
      </div>
      <div id="word-content"></div>
    `;

    window.App.switchWordMode = (m, btn) => {
      mode = m;
      document.querySelectorAll('.mode-tab').forEach(t=>t.classList.remove('active'));
      btn.classList.add('active');
      renderMode();
    };

    window.renderMode = renderMode;
    renderMode();
  },

  // ==================== MORE ====================
  loadMore() {
    const db = window.EntertainmentDB;
    const container = document.getElementById('more-container');
    if (!container) return;
    let quoteIdx = 0;
    const quotes = window.shuffle([...db.movieQuotes]);

    container.innerHTML = `
      <div class="more-section">
        <h3 class="more-title">🎬 Movie Quotes</h3>
        <div id="movie-quote-card" class="quote-card">
          <div class="quote-text">"${quotes[0].quote}"</div>
          <div class="quote-meta">— ${quotes[0].movie} (${quotes[0].year})</div>
        </div>
        <button class="btn-primary" onclick="App.nextMovieQuote()" style="width:100%;margin-top:12px">Next Quote 🎬</button>
      </div>

      <div class="more-section">
        <h3 class="more-title">🧮 Math Challenge</h3>
        <div id="math-container"></div>
      </div>

      <div class="more-section">
        <h3 class="more-title">🎯 Daily Challenge</h3>
        <div class="daily-challenge-card">
          <div class="challenge-text">${this.getDailyChallenge()}</div>
        </div>
      </div>

      <div class="more-section">
        <h3 class="more-title">📊 Your Stats</h3>
        <div id="stats-display"></div>
      </div>
    `;

    window.App.nextMovieQuote = () => {
      quoteIdx++;
      const q = quotes[quoteIdx % quotes.length];
      const el = document.getElementById('movie-quote-card');
      if (el) el.innerHTML = `<div class="quote-text">"${q.quote}"</div><div class="quote-meta">— ${q.movie} (${q.year})</div>`;
    };

    this.loadMathChallenge();
    this.renderStats();
  },

  loadMathChallenge() {
    const db = window.EntertainmentDB;
    const q = window.getRandom(db.mathChallenges);
    const el = document.getElementById('math-container');
    if (!el) return;
    el.innerHTML = `
      <div class="math-card">
        <div class="math-q">${q.q}</div>
        <input id="math-input" type="number" class="word-input" placeholder="Your answer..." style="text-align:center">
        <div style="display:flex;gap:10px;justify-content:center;margin-top:12px">
          <button class="btn-primary" onclick="App.checkMath(${q.a})">Check ✓</button>
          <button class="btn-secondary" onclick="App.loadMathChallenge()">New Problem 🔄</button>
        </div>
        <div id="math-result"></div>
      </div>
    `;
  },

  checkMath(ans) {
    const inp = document.getElementById('math-input');
    const res = document.getElementById('math-result');
    if (!inp || !res) return;
    if (parseInt(inp.value) === ans) {
      res.innerHTML = `<div class="result-correct">✅ Correct! The answer is ${ans}</div>`;
    } else {
      res.innerHTML = `<div class="result-wrong">❌ Not quite! The answer is ${ans}</div>`;
    }
  },

  getDailyChallenge() {
    const challenges = [
      "Write down 3 things you're looking forward to at Nanabarir! 🏠",
      "Think of 5 animals and make up a funny story about them! 🦁",
      "Try to memorize 5 facts from the Facts section! 🧠",
      "Beat your high score in Snake game! 🐍",
      "Complete the typing test with 90%+ accuracy! ⌨️",
      "Solve 10 trivia questions in a row! 🎯",
      "Try 5 tongue twisters without making a mistake! 👅",
      "Remember 5 movie quotes and say them out loud! 🎬",
      "Unscramble 10 words without any hints! 🔤",
      "React in under 200ms in the Reaction game! ⚡",
      "Read 5 facts and explain one to someone! 📚",
      "Play 3 rounds of Would You Rather and explain your choices! 🤔",
      "Try to get 7 pairs in Memory game without peeking! 🧠",
      "Guess the number in under 5 tries! 🎯",
      "Beat the math challenge 5 times in a row! ➗",
    ];
    const seed = window.getDailySeed();
    return challenges[seed % challenges.length];
  },

  renderStats() {
    const el = document.getElementById('stats-display');
    if (!el) return;
    const daysLeft = Countdown.getTimeLeft().days;
    const daysUsed = 49 - daysLeft;
    el.innerHTML = `
      <div class="stats-grid">
        <div class="stat-item"><div class="stat-val">${daysLeft}</div><div class="stat-label">Days Left</div></div>
        <div class="stat-item"><div class="stat-val">${daysUsed}</div><div class="stat-label">Days Used</div></div>
        <div class="stat-item"><div class="stat-val">${window.EntertainmentDB.jokes.length + window.EntertainmentDB.trivia.length + window.EntertainmentDB.riddles.length + window.EntertainmentDB.facts.length}</div><div class="stat-label">Total Items</div></div>
        <div class="stat-item"><div class="stat-val">∞</div><div class="stat-label">Fun Level</div></div>
      </div>
    `;
  },

  installApp() {
    if (this.deferredPrompt) {
      this.deferredPrompt.prompt();
      this.deferredPrompt.userChoice.then(r => {
        if (r.outcome === 'accepted') {
          console.log('App installed!');
        }
        this.deferredPrompt = null;
      });
    }
  }
};

// Start app
document.addEventListener('DOMContentLoaded', () => App.init());
