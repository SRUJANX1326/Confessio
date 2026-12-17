import React, { useState } from 'react';
import { supabase } from '../supabaseClient';
import { G } from '../styles';
import { hashPassword } from '../utils';

export default function AuthView({ mode, onSuccess, onSwitch }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [email, setEmail]       = useState('');
  const [phone, setPhone]       = useState('');
  const [step, setStep]         = useState('form'); // 'form' | 'awaiting'
  const [loading, setLoading]   = useState(false);
  const [msg, setMsg]           = useState(null);

  const isLogin = mode === 'login';

  const validateEmail = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
  const validatePhone = (p) => /^\+?[0-9\s\-().]{7,20}$/.test(p.trim());

  const submit = async () => {
    const u = username.trim().toLowerCase();
    const p = password;

    if (!u || !p) { setMsg({ type: 'err', text: 'ALL FIELDS REQUIRED.' }); return; }

    // ── LOGIN ──
    if (isLogin) {
      setLoading(true); setMsg(null);
      const hashed = await hashPassword(p);
      const { data, error } = await supabase
  .from('users').select('*')
  .eq('username', u).eq('password_hash', hashed).single();

if (error || !data) {
  setMsg({ type: 'err', text: 'ACCESS DENIED. INVALID CREDENTIALS.' });
  setLoading(false); return;
}

// Check verification status directly from Supabase Auth
const { data: authData } = await supabase.auth.signInWithPassword({
  email: data.email,
  password: p,
});

if (authData?.user && !authData.user.email_confirmed_at) {
  await supabase.auth.signOut();
  setMsg({ type: 'err', text: 'EMAIL NOT VERIFIED. CHECK YOUR INBOX FOR THE CONFIRMATION LINK.' });
  setLoading(false); return;
}

// Auth confirmed — also update our users table just in case trigger missed it
if (authData?.user?.email_confirmed_at && !data.email_verified) {
  await supabase.from('users').update({ email_verified: true }).eq('id', data.id);
  data.email_verified = true;
}

setMsg({ type: 'ok', text: 'ACCESS GRANTED. LOADING...' });
setTimeout(() => onSuccess(data), 600);
      setLoading(false);
      return;
    }

    // ── REGISTER validations ──
    if (u.length < 3) { setMsg({ type: 'err', text: 'USERNAME MIN 3 CHARACTERS.' }); return; }
    if (p.length < 6) { setMsg({ type: 'err', text: 'PASSWORD MIN 6 CHARACTERS.' }); return; }
    if (!/^[a-z0-9_]+$/.test(u)) {
      setMsg({ type: 'err', text: 'USERNAME: LETTERS, NUMBERS, UNDERSCORES ONLY.' }); return;
    }
    if (!validateEmail(email)) {
      setMsg({ type: 'err', text: 'INVALID EMAIL ADDRESS.' }); return;
    }
    if (!validatePhone(phone)) {
      setMsg({ type: 'err', text: 'INVALID PHONE NUMBER.' }); return;
    }

    setLoading(true); setMsg(null);

    // Check username taken
    const { data: existing } = await supabase
      .from('users').select('id').eq('username', u).maybeSingle();
    if (existing) {
      setMsg({ type: 'err', text: 'USERNAME ALREADY TAKEN.' });
      setLoading(false); return;
    }

    // Check email taken
    const { data: emailExists } = await supabase
      .from('users').select('id').eq('email', email.toLowerCase()).maybeSingle();
    if (emailExists) {
      setMsg({ type: 'err', text: 'EMAIL ALREADY REGISTERED.' });
      setLoading(false); return;
    }

    // Sign up via Supabase Auth — this sends the confirmation email automatically
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email: email.toLowerCase(),
      password: p,
      options: {
        data: {
          // Store pending registration data in auth metadata
          // so we can create the users row after confirmation
          username: u,
          phone: phone.trim(),
        },
      },
    });

    if (authError) {
      setMsg({ type: 'err', text: 'REGISTRATION FAILED: ' + authError.message });
      setLoading(false); return;
    }

    // Pre-create the users row as unverified so username is reserved
    const hashed = await hashPassword(p);
    const { data: top } = await supabase
      .from('users').select('anon_number')
      .order('anon_number', { ascending: false }).limit(1).maybeSingle();
    const nextNum = (top?.anon_number || 0) + 1;

    await supabase.from('users').insert({
      username: u,
      password_hash: hashed,
      email: email.toLowerCase(),
      phone: phone.trim(),
      anon_number: nextNum,
      email_verified: false,        // flipped to true by the webhook below
      supabase_auth_id: authData.user?.id,
    });

    setStep('awaiting');
    setMsg({ type: 'ok', text: `CONFIRMATION EMAIL SENT TO ${email.toUpperCase()}.` });
    setLoading(false);
  };

  // ── AWAITING CONFIRMATION SCREEN ──
  if (!isLogin && step === 'awaiting') {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 'calc(100vh - 52px)' }}>
        <div className="card" style={{ width: 440, maxWidth: '95vw', textAlign: 'center', boxShadow: `0 0 40px ${G.green}10` }}>
          <div style={{ fontFamily: "'VT323', monospace", fontSize: 28, color: G.green, letterSpacing: 3, marginBottom: 20 }}>
            CHECK_EMAIL.exe
          </div>
          <div style={{ fontSize: 40, marginBottom: 16 }}>📨</div>
          <div className="info-box" style={{ marginBottom: 18, textAlign: 'left' }}>
            A CONFIRMATION LINK HAS BEEN SENT TO YOUR EMAIL ADDRESS.
            CLICK THE LINK IN THAT EMAIL TO VERIFY AND ACTIVATE YOUR ACCOUNT.
            YOU CAN THEN LOG IN HERE.
          </div>
          <div style={{ fontSize: 11, color: G.textFaint, letterSpacing: 1, marginBottom: 20, lineHeight: 1.8 }}>
            ● LINK EXPIRES IN 24 HOURS<br />
            ● CHECK YOUR SPAM FOLDER IF NOT RECEIVED<br />
            ● DO NOT CLOSE THIS TAB — LOG IN AFTER VERIFYING
          </div>
          <div style={{ textAlign: 'center', fontSize: 12, color: G.textFaint }}>
            ALREADY VERIFIED?{' '}
            <span style={{ color: G.greenMuted, cursor: 'pointer' }} onClick={onSwitch}>
              [LOGIN]
            </span>
          </div>
        </div>
      </div>
    );
  }

  // ── MAIN FORM ──
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 'calc(100vh - 52px)' }}>
      <div className="card" style={{ width: 420, maxWidth: '95vw', boxShadow: `0 0 40px ${G.green}10` }}>
        <div style={{ fontFamily: "'VT323', monospace", fontSize: 30, color: G.green, letterSpacing: 3, marginBottom: 22, textAlign: 'center' }}>
          {isLogin ? 'AUTHENTICATION' : 'NEW_USER.exe'}
        </div>

        {!isLogin && (
          <div className="warn-box" style={{ marginBottom: 18 }}>
            ⚠ EMAIL VERIFICATION REQUIRED BEFORE FIRST LOGIN.
            IF YOU FORGET YOUR PASSWORD, YOUR ACCOUNT IS LOST FOREVER.
          </div>
        )}

        <div style={{ marginBottom: 14 }}>
          <div className="label">USERNAME</div>
          <input value={username} onChange={e => setUsername(e.target.value)}
            placeholder="ENTER_USERNAME" autoComplete="off" spellCheck={false}
            onKeyDown={e => { if (e.key === 'Enter') submit(); }} />
          {!isLogin && <div style={{ fontSize: 10, color: G.textFaint, marginTop: 4, letterSpacing: 1 }}>MIN 3 CHARS. LETTERS, NUMBERS, UNDERSCORES ONLY.</div>}
        </div>

        <div style={{ marginBottom: !isLogin ? 14 : 20 }}>
          <div className="label">PASSWORD</div>
          <input type="password" value={password} onChange={e => setPassword(e.target.value)}
            placeholder="••••••••" onKeyDown={e => { if (e.key === 'Enter') submit(); }} />
          {!isLogin && <div style={{ fontSize: 10, color: G.textFaint, marginTop: 4, letterSpacing: 1 }}>MIN 6 CHARACTERS. WRITE IT DOWN. NO RECOVERY.</div>}
        </div>

        {!isLogin && (
          <>
            <div style={{ marginBottom: 14 }}>
              <div className="label">EMAIL ADDRESS <span style={{ color: G.green, fontSize: 11 }}>★ REQUIRED</span></div>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)}
                placeholder="USER@DOMAIN.COM" autoComplete="email"
                onKeyDown={e => { if (e.key === 'Enter') submit(); }} />
              <div style={{ fontSize: 10, color: G.textFaint, marginTop: 4, letterSpacing: 1 }}>YOU WILL RECEIVE A VERIFICATION LINK. NOT SHOWN PUBLICLY.</div>
            </div>
            <div style={{ marginBottom: 20 }}>
              <div className="label">PHONE NUMBER <span style={{ color: G.green, fontSize: 11 }}>★ REQUIRED</span></div>
              <input type="tel" value={phone} onChange={e => setPhone(e.target.value)}
                placeholder="+1 555 000 0000" autoComplete="tel"
                onKeyDown={e => { if (e.key === 'Enter') submit(); }} />
              <div style={{ fontSize: 10, color: G.textFaint, marginTop: 4, letterSpacing: 1 }}>FOR ACCOUNT SECURITY ONLY. NOT SHOWN PUBLICLY.</div>
            </div>
          </>
        )}

        {msg && <div className={msg.type === 'err' ? 'err' : 'ok'} style={{ marginBottom: 14 }}>&gt; {msg.text}</div>}

        <button className="btn-primary" onClick={submit} disabled={loading}
          style={{ width: '100%', padding: 12, letterSpacing: 3 }}>
          {loading ? 'PROCESSING...' : isLogin ? '▶ ACCESS SYSTEM' : '▶ REGISTER & SEND VERIFICATION'}
        </button>

        <div style={{ textAlign: 'center', marginTop: 18, fontSize: 12, color: G.textFaint }}>
          {isLogin ? 'NO ACCOUNT?' : 'HAVE AN ACCOUNT?'}{' '}
          <span style={{ color: G.greenMuted, cursor: 'pointer' }} onClick={onSwitch}>
            [{isLogin ? 'REGISTER' : 'LOGIN'}]
          </span>
        </div>
      </div>
    </div>
  );
}