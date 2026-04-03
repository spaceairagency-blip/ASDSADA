// ============================================================
// COUNTDOWN MODULE - Messenger-style daily popup
// ============================================================

window.Countdown = {
  TARGET_DATE: new Date('2025-05-22T00:00:00'),

  getTimeLeft() {
    const now = new Date();
    const diff = this.TARGET_DATE - now;
    if (diff <= 0) return { days:0, hours:0, minutes:0, seconds:0, total:0 };
    return {
      total: diff,
      days: Math.floor(diff / (1000*60*60*24)),
      hours: Math.floor((diff % (1000*60*60*24)) / (1000*60*60)),
      minutes: Math.floor((diff % (1000*60*60)) / (1000*60)),
      seconds: Math.floor((diff % (1000*60)) / 1000),
    };
  },

  formatTime(t) {
    return String(t).padStart(2,'0');
  },

  updateDisplay() {
    const t = this.getTimeLeft();
    const ids = ['cd-days','cd-hours','cd-mins','cd-secs'];
    const vals = [t.days, t.hours, t.minutes, t.seconds];
    ids.forEach((id,i) => {
      const el = document.getElementById(id);
      if (el) {
        const prev = el.textContent;
        const next = this.formatTime(vals[i]);
        if (prev !== next) {
          el.textContent = next;
          el.classList.remove('flip');
          void el.offsetWidth;
          el.classList.add('flip');
        }
      }
    });
    // Mini countdown in popup
    const mini = document.getElementById('popup-countdown');
    if (mini) {
      mini.textContent = `${t.days}d ${this.formatTime(t.hours)}:${this.formatTime(t.minutes)}:${this.formatTime(t.seconds)}`;
    }
  },

  startLiveClock() {
    this.updateDisplay();
    setInterval(() => this.updateDisplay(), 1000);
  },

  shouldShowPopup() {
    const today = new Date().toDateString();
    const last = localStorage.getItem('popup_shown_date');
    return last !== today;
  },

  markPopupShown() {
    localStorage.setItem('popup_shown_date', new Date().toDateString());
  },

  getDailyMessage() {
    const t = this.getTimeLeft();
    const messages = [
      { emoji:'🏠', title:"Adventure Awaits!", msg:`Just ${t.days} days until Nanabarir! Pack your excitement!` },
      { emoji:'🌟', title:"Counting Down!", msg:`${t.days} days, ${t.hours} hours to go. Every second counts!` },
      { emoji:'🎉', title:"Almost There!", msg:`Tick tock — ${t.days} days until the big trip!` },
      { emoji:'🚂', title:"Journey Loading...", msg:`${t.days} days left. The adventure is loading!` },
      { emoji:'⏰', title:"Time's Ticking!", msg:`${t.days} sleeps until Nanabarir! Sleep well!` },
      { emoji:'🌈', title:"Getting Closer!", msg:`${t.days} days away. Good things come to those who wait!` },
      { emoji:'🎯', title:"Target Locked!", msg:`${t.days} days on the countdown. You've got this!` },
    ];
    const seed = window.getDailySeed ? window.getDailySeed() : Date.now();
    return messages[seed % messages.length];
  },

  showPopup() {
    const popup = document.getElementById('daily-popup');
    if (!popup) return;
    const msg = this.getDailyMessage();
    document.getElementById('popup-emoji').textContent = msg.emoji;
    document.getElementById('popup-title').textContent = msg.title;
    document.getElementById('popup-msg').textContent = msg.msg;
    popup.classList.remove('hidden');
    popup.classList.add('popup-show');
    // Messenger-style entrance animation
    setTimeout(() => popup.classList.add('visible'), 50);
    this.markPopupShown();
  },

  hidePopup() {
    const popup = document.getElementById('daily-popup');
    if (!popup) return;
    popup.classList.remove('visible');
    setTimeout(() => { popup.classList.add('hidden'); popup.classList.remove('popup-show'); }, 400);
  },

  init() {
    this.startLiveClock();
    // Show popup after short delay
    if (this.shouldShowPopup()) {
      setTimeout(() => this.showPopup(), 1200);
    }
    // Request notification permission
    if ('Notification' in window && Notification.permission === 'default') {
      setTimeout(() => {
        Notification.requestPermission();
      }, 5000);
    }
  }
};
