import React from 'react';
import { G } from '../styles';

export default function Header({ user, view, onNav, onLogout, isAdmin }) {
  return (
    <header style={{
      borderBottom: `1px solid ${isAdmin ? G.red + '55' : G.border}`,
      background: G.surface,
      padding: '0 20px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      height: 52,
      position: 'sticky',
      top: 0,
      zIndex: 50,
      boxShadow: isAdmin ? `0 0 20px ${G.red}15` : 'none',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <span style={{
          fontFamily: "'VT323', monospace",
          fontSize: 26,
          color: isAdmin ? G.red : G.green,
          letterSpacing: 3,
          cursor: 'pointer',
        }} onClick={() => onNav('feed')}>
          CONFESSIO
        </span>
        <span style={{
          fontSize: 10,
          color: G.textMuted,
          letterSpacing: 3,
          borderLeft: `1px solid ${G.border}`,
          paddingLeft: 10,
          marginLeft: 2,
        }}>
          {isAdmin ? 'ADMIN_MODE' : 'DARKWEB v2.0'}
        </span>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
        <button className={`nav-btn${view === 'feed' ? ' active' : ''}`} onClick={() => onNav('feed')}>
          [FEED]
        </button>

        {user && <>
          {!isAdmin && (
            <button className={`nav-btn${view === 'confess' ? ' active' : ''}`} onClick={() => onNav('confess')}>
              [CONFESS]
            </button>
          )}
          <button className={`nav-btn${view === 'settings' ? ' active' : ''}`} onClick={() => onNav('settings')}>
            [SETTINGS]
          </button>

          {isAdmin && (
            <button
              className={`nav-btn${view === 'admin' ? ' active' : ''}`}
              onClick={() => onNav('admin')}
              style={{
                color: view === 'admin' ? G.red : G.red + '99',
                borderColor: view === 'admin' ? G.red : G.red + '44',
              }}
            >
              [⬛ ADMIN]
            </button>
          )}

          <span style={{
            color: isAdmin ? G.red + 'bb' : G.textFaint,
            fontSize: 11,
            borderLeft: `1px solid ${G.border}`,
            paddingLeft: 12,
            marginLeft: 6,
            letterSpacing: 1,
          }}>
            {isAdmin ? '⬛ ADMIN' : `ANON#${user.anon_number}`}
          </span>
          <button onClick={onLogout} style={{
            background: 'transparent',
            border: 'none',
            color: G.red + '99',
            cursor: 'pointer',
            fontSize: 12,
            marginLeft: 4,
            padding: '4px 8px',
            boxShadow: 'none',
          }}>
            [EXIT]
          </button>
        </>}

        {!user && <>
          <button className={`nav-btn${view === 'login' ? ' active' : ''}`} onClick={() => onNav('login')}>
            [LOGIN]
          </button>
          <button className={`nav-btn${view === 'register' ? ' active' : ''}`} onClick={() => onNav('register')}>
            [REGISTER]
          </button>
        </>}
      </div>
    </header>
  );
}
