export const G = {
  bg: '#020a02',
  surface: '#030f03',
  card: '#061206',
  border: '#0d2b0d',
  borderGlow: '#1a5c1a',
  green: '#00ff41',
  greenDim: '#00aa2b',
  greenMuted: '#006618',
  red: '#ff2222',
  amber: '#ffaa00',
  text: '#c8ffc8',
  textMuted: '#5a9a5a',
  textFaint: '#2d5c2d',
  scanline: 'rgba(0,255,65,0.02)',
};

export const globalCSS = `
  @import url('https://fonts.googleapis.com/css2?family=Share+Tech+Mono&family=VT323&display=swap');

  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

  html, body, #root {
    min-height: 100vh;
    background: ${G.bg};
    color: ${G.text};
    font-family: 'Share Tech Mono', monospace;
  }

  ::-webkit-scrollbar { width: 4px; }
  ::-webkit-scrollbar-track { background: ${G.bg}; }
  ::-webkit-scrollbar-thumb { background: ${G.greenMuted}; }

  .scanlines {
    position: fixed; inset: 0; pointer-events: none; z-index: 9999;
    background: repeating-linear-gradient(
      0deg, transparent, transparent 2px,
      ${G.scanline} 2px, ${G.scanline} 4px
    );
    animation: flicker 8s infinite;
  }

  @keyframes flicker {
    0%,96%,100%{opacity:1} 97%{opacity:0.92} 98%{opacity:1} 99%{opacity:0.95}
  }
  @keyframes blink { 0%,49%{opacity:1} 50%,100%{opacity:0} }
  @keyframes fadeIn { from{opacity:0;transform:translateY(8px)} to{opacity:1;transform:translateY(0)} }
  @keyframes slideIn { from{opacity:0;transform:translateX(-12px)} to{opacity:1;transform:translateX(0)} }
  @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.4} }

  .fade-in  { animation: fadeIn  0.3s ease forwards; }
  .slide-in { animation: slideIn 0.25s ease forwards; }

  input, textarea {
    background: ${G.card};
    border: 1px solid ${G.border};
    color: ${G.green};
    font-family: 'Share Tech Mono', monospace;
    font-size: 14px;
    padding: 10px 14px;
    outline: none;
    width: 100%;
    transition: border-color 0.2s;
    border-radius: 0;
    caret-color: ${G.green};
  }
  input:focus, textarea:focus {
    border-color: ${G.greenMuted};
    box-shadow: 0 0 0 1px ${G.greenMuted}33, inset 0 0 12px ${G.green}08;
  }
  input::placeholder, textarea::placeholder { color: ${G.textFaint}; }
  textarea { resize: vertical; min-height: 100px; line-height: 1.5; }

  button {
    font-family: 'Share Tech Mono', monospace;
    cursor: pointer;
    border: 1px solid ${G.greenMuted};
    background: transparent;
    color: ${G.green};
    font-size: 13px;
    padding: 9px 18px;
    transition: all 0.15s;
    letter-spacing: 0.05em;
    border-radius: 0;
  }
  button:hover:not(:disabled) {
    background: ${G.greenMuted}22;
    border-color: ${G.green};
    box-shadow: 0 0 8px ${G.green}33;
  }
  button:active:not(:disabled) { transform: scale(0.98); }
  button:disabled { opacity: 0.35; cursor: not-allowed; }

  .btn-primary { background: ${G.greenMuted}33; border-color: ${G.green}; }

  .btn-danger { border-color: ${G.red}88; color: ${G.red}; }
  .btn-danger:hover:not(:disabled) {
    background: ${G.red}11; border-color: ${G.red};
    box-shadow: 0 0 8px ${G.red}33;
  }

  .card {
    border: 1px solid ${G.border};
    background: ${G.card};
    padding: 18px 20px;
    position: relative;
    overflow: hidden;
  }
  .card::before {
    content:'';
    position:absolute; top:0; left:0; right:0; height:1px;
    background: linear-gradient(90deg, transparent, ${G.greenMuted}, transparent);
    opacity:0.6;
  }

  .tag {
    display: inline-block;
    border: 1px solid ${G.greenMuted}55;
    color: ${G.greenMuted};
    font-size: 11px;
    padding: 2px 8px;
    letter-spacing: 0.08em;
  }

  .err { color: ${G.red};      font-size: 12px; letter-spacing: 0.04em; }
  .ok  { color: ${G.greenDim}; font-size: 12px; letter-spacing: 0.04em; }

  .label {
    font-size: 11px;
    color: ${G.textMuted};
    letter-spacing: 0.12em;
    text-transform: uppercase;
    margin-bottom: 5px;
  }

  .nav-btn {
    background: transparent !important;
    border: none !important;
    color: ${G.textMuted};
    font-size: 13px;
    padding: 6px 12px;
    cursor: pointer;
    letter-spacing: 0.08em;
    transition: color 0.15s;
    box-shadow: none !important;
  }
  .nav-btn:hover { color: ${G.green} !important; }
  .nav-btn.active {
    color: ${G.green} !important;
    border-bottom: 1px solid ${G.green} !important;
  }

  .counter {
    font-family: 'VT323', monospace;
    font-size: 28px;
    color: ${G.green};
    letter-spacing: 0.05em;
  }

  .reply-card {
    border-left: 2px solid ${G.greenMuted}55;
    padding: 10px 14px;
    background: ${G.surface};
    margin-top: 8px;
  }

  .modal-overlay {
    position: fixed; inset: 0;
    background: rgba(0,8,0,0.92);
    display: flex; align-items: center; justify-content: center;
    z-index: 200;
    backdrop-filter: blur(2px);
  }
  .modal {
    background: ${G.card};
    border: 1px solid ${G.borderGlow};
    padding: 28px 32px;
    width: 520px;
    max-width: 95vw;
    max-height: 90vh;
    overflow-y: auto;
    box-shadow: 0 0 40px ${G.green}18;
    animation: fadeIn 0.2s ease;
  }

  .warn-box {
    padding: 8px 12px;
    border: 1px solid ${G.amber}44;
    background: ${G.amber}08;
    color: ${G.amber};
    font-size: 11px;
    letter-spacing: 1px;
    line-height: 1.8;
  }

  .info-box {
    padding: 8px 12px;
    background: ${G.surface};
    border: 1px solid ${G.border};
    font-size: 11px;
    color: ${G.textFaint};
    letter-spacing: 1px;
    line-height: 1.8;
  }
`;
