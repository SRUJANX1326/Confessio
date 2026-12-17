import React, { useState } from 'react';
import { IS_PLACEHOLDER } from './supabaseClient';
import { globalCSS } from './styles';
import Header       from './components/Header';
import SetupModal   from './components/SetupModal';
import FeedView     from './views/FeedView';
import ConfessView  from './views/ConfessView';
import AuthView     from './views/AuthView';
import SettingsView from './views/SettingsView';
import AdminView    from './views/AdminView';

export default function App() {
  const [view, setView]           = useState('feed');
  const [user, setUser]           = useState(null);
  const [showSetup, setShowSetup] = useState(IS_PLACEHOLDER);

  // Admin uses username "ADMIN" (stored lowercase as "admin" after login normalisation)
  const isAdmin = user?.username?.toLowerCase() === 'admin';

  const handleLogin  = (u) => { setUser(u); setView('feed'); };
  const handleLogout = ()  => { setUser(null); setView('feed'); };

  return (
    <>
      <style>{globalCSS}</style>
      <div className="scanlines" aria-hidden="true" />
      {showSetup && <SetupModal onClose={() => setShowSetup(false)} />}

      <Header user={user} view={view} onNav={setView} onLogout={handleLogout} isAdmin={isAdmin} />

      <main style={{ maxWidth: 820, margin: '0 auto', padding: '0 16px' }}>
        {view === 'feed' && <FeedView user={user} onNav={setView} isAdmin={isAdmin} />}

        {view === 'confess' && (
          user
            ? <ConfessView user={user} onSuccess={() => setView('feed')} />
            : <AuthView mode="login" onSuccess={handleLogin} onSwitch={() => setView('register')} />
        )}

        {view === 'login' && (
          <AuthView mode="login" onSuccess={handleLogin} onSwitch={() => setView('register')} />
        )}

        {view === 'register' && (
          <AuthView mode="register" onSuccess={handleLogin} onSwitch={() => setView('login')} />
        )}

        {view === 'settings' && user && (
          <SettingsView user={user} onUpdate={setUser} />
        )}

        {view === 'admin' && isAdmin && <AdminView />}
      </main>
    </>
  );
}
