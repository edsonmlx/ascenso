// =============================================
// storage.js — ERTEC Simulacro de Ascenso
// =============================================

const Storage = {
  K: {
    SESSION:  'ertec_session',
    HISTORY:  'ertec_history',
    SETTINGS: 'ertec_settings',
    PENDING:  'ertec_pending',
    RESULT:   'ertec_result',
    REVIEW:   'ertec_review',
  },

  setSession(d)  { localStorage.setItem(this.K.SESSION, JSON.stringify({...d,ts:Date.now()})); },
  getSession()   {
    try {
      const s = JSON.parse(localStorage.getItem(this.K.SESSION));
      if (!s) return null;
      if (Date.now()-s.ts > 8*3600*1000) { this.clearSession(); return null; }
      return s;
    } catch { return null; }
  },
  clearSession() { localStorage.removeItem(this.K.SESSION); },

  setPending(id) { sessionStorage.setItem(this.K.PENDING, id); },
  getPending()   { return sessionStorage.getItem(this.K.PENDING); },
  clearPending() { sessionStorage.removeItem(this.K.PENDING); },

  setResult(r)  { sessionStorage.setItem(this.K.RESULT, JSON.stringify(r)); },
  getResult()   { try { return JSON.parse(sessionStorage.getItem(this.K.RESULT)); } catch { return null; } },
  clearResult() { sessionStorage.removeItem(this.K.RESULT); },

  setReview(data) { sessionStorage.setItem(this.K.REVIEW, JSON.stringify(data)); },
  getReview()     { try { return JSON.parse(sessionStorage.getItem(this.K.REVIEW)); } catch { return null; } },

  addResult(r) {
    const h = this.getHistory();
    h.unshift({ id:Date.now(),
      date:new Date().toLocaleDateString('es-BO',{day:'2-digit',month:'short',year:'numeric'}),
      time:new Date().toLocaleTimeString('es-BO',{hour:'2-digit',minute:'2-digit'}),
      ...r });
    localStorage.setItem(this.K.HISTORY, JSON.stringify(h.slice(0,30)));
  },
  getHistory() { try { return JSON.parse(localStorage.getItem(this.K.HISTORY))||[]; } catch { return []; } },
  clearHistory(){ localStorage.removeItem(this.K.HISTORY); },

  getSettings() {
    try {
      return { darkMode:true, sound:true, showAnswers:true,
        ...JSON.parse(localStorage.getItem(this.K.SETTINGS)) };
    } catch { return { darkMode:true, sound:true, showAnswers:true }; }
  },
  saveSettings(s){ localStorage.setItem(this.K.SETTINGS, JSON.stringify(s)); },

  getStats() {
    const h = this.getHistory();
    if (!h.length) return { totalExams:0, avgScore:0, bestScore:0 };
    return {
      totalExams: h.length,
      avgScore:   Math.round(h.reduce((a,b)=>a+b.percentage,0)/h.length),
      bestScore:  Math.max(...h.map(x=>x.percentage)),
    };
  },
  getRanking() { return this.getHistory().sort((a,b)=>b.percentage-a.percentage).slice(0,10); },
};

// ── HELPERS ──
function formatTime(sec) {
  if (!sec && sec!==0) return '--';
  const m=Math.floor(sec/60), s=sec%60;
  return `${m}:${String(s).padStart(2,'0')}`;
}
function shuffle(arr) {
  const a=[...arr];
  for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}
  return a;
}
function applyTheme() {
  const s=Storage.getSettings();
  document.documentElement.setAttribute('data-theme', s.darkMode?'dark':'light');
  const btn=document.getElementById('btn-dark');
  if(btn) btn.textContent = s.darkMode ? '☀️' : '🌙';
}
function toggleTheme() {
  const s=Storage.getSettings(); s.darkMode=!s.darkMode;
  Storage.saveSettings(s); applyTheme();
}
function showToast(msg,ms=2800) {
  const t=document.getElementById('toast'); if(!t) return;
  t.textContent=msg; t.classList.add('show');
  clearTimeout(t._t); t._t=setTimeout(()=>t.classList.remove('show'),ms);
}
function showModal(title,desc,icon,onOk,onCancel) {
  const ov=document.getElementById('modal-overlay'); if(!ov) return;
  document.getElementById('modal-title').textContent=title;
  document.getElementById('modal-desc').textContent=desc;
  document.getElementById('modal-icon').textContent=icon;
  ov.classList.add('show');
  const clone=id=>{ const o=document.getElementById(id),n=o.cloneNode(true); o.parentNode.replaceChild(n,o); return n; };
  const close=()=>ov.classList.remove('show');
  const ok=clone('modal-ok'), cancel=clone('modal-cancel');
  ok.addEventListener('click',()=>{ close(); if(onOk) onOk(); });
  cancel.addEventListener('click',()=>{ close(); if(onCancel) onCancel(); });
  cancel.style.display=(onCancel===null)?'none':'flex';
  if(onCancel===null) ok.textContent='Entendido';
}
function requireAuth(to='login.html') {
  if(!Storage.getSession()){ window.location.href=to; return false; } return true;
}
function hideLoader() {
  const l=document.getElementById('loader');
  if(l){ l.classList.add('out'); setTimeout(()=>l.remove(),500); }
}

// ── 4 MODOS OFICIALES ──────────────────────────────────
// Basados en la convocatoria oficial del Ministerio de Educación Bolivia
// 60% Aspectos Pedagógicos | 30% Normativa | 10% Administrativos/Encuesta
const MODES = {

  ascenso_real: {
    id:         'ascenso_real',
    name:       'Simulacro Ascenso Real 2026',
    icon:       '🎯',
    questions:  90,
    minutes:    120,
    isOfficial: true,
    // 60% pedagógico, 30% normativa, 10% administrativos
    distribution: {
      pedagogia:      0.60,   // 54 preguntas
      normativa:      0.30,   // 27 preguntas
      administrativos:0.10,   //  9 preguntas
    },
  },

  solo_pedagogia: {
    id:        'solo_pedagogia',
    name:      'Solo Pedagogía',
    icon:      '📚',
    questions: 40,
    minutes:   50,
    distribution: { pedagogia: 1 },
  },

  solo_normativa: {
    id:        'solo_normativa',
    name:      'Solo Normativa',
    icon:      '⚖️',
    questions: 30,
    minutes:   40,
    distribution: { normativa: 1 },
  },

  solo_administrativos: {
    id:        'solo_administrativos',
    name:      'Solo Administrativos',
    icon:      '🗂️',
    questions: 30,
    minutes:   40,
    distribution: { administrativos: 1 },
  },

};
