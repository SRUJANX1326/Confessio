import React, { useState } from 'react';
import { supabase } from '../supabaseClient';
import { G } from '../styles';
import { hashPassword } from '../utils';

function Field({ label, children }) {
  return (
    <div style={{ padding: '10px 14px', background: G.surface, border: `1px solid ${G.border}` }}>
      <div className="label">{label}</div>
      <div style={{ fontSize: 14, color: G.text, marginTop: 2 }}>{children}</div>
    </div>
  );
}

function Divider() {
  return <div style={{ borderTop: `1px solid ${G.border}`, margin: '20px 0' }} />;
}

export default function SettingsView({ user, onUpdate }) {
  const [currentPw, setCurrentPw]   = useState('');
  const [newPw, setNewPw]           = useState('');
  const [confirmPw, setConfirmPw]   = useState('');
  const [loading, setLoading]       = useState(false);
  const [msg, setMsg]               = useState(null);

  const changePassword = async () => {
    if (!currentPw || !newPw || !confirmPw) {
      setMsg({ type: 'err', text: 'ALL FIELDS REQUIRED.' }); return;
    }
    if (newPw !== confirmPw) {
      setMsg({ type: 'err', text: 'NEW PASSWORDS DO NOT MATCH.' }); return;
    }
    if (newPw.length < 6) {
      setMsg({ type: 'err', text: 'NEW PASSWORD MIN 6 CHARACTERS.' }); return;
    }
    if (newPw === currentPw) {
      setMsg({ type: 'err', text: 'NEW PASSWORD MUST DIFFER FROM CURRENT.' }); return;
    }

    setLoading(true);
    setMsg(null);

    const currentHash = await hashPassword(currentPw);
    if (currentHash !== user.password_hash) {
      setMsg({ type: 'err', text: 'CURRENT PASSWORD IS INCORRECT.' });
      setLoading(false);
      return;
    }

    const newHash = await hashPassword(newPw);
    const { data, error } = await supabase
      .from('users')
      .update({ password_hash: newHash })
      .eq('id', user.id)
      .select()
      .single();

    if (error) {
      setMsg({ type: 'err', text: 'UPDATE FAILED: ' + error.message });
    } else {
      setMsg({ type: 'ok', text: 'PASSWORD UPDATED SUCCESSFULLY.' });
      setCurrentPw(''); setNewPw(''); setConfirmPw('');
      onUpdate(data);
    }
    setLoading(false);
  };

  return (
    <div style={{ maxWidth: 560, margin: '0 auto', padding: '30px 0' }}>
      <div className="card">
        <div style={{
          fontFamily: "'VT323', monospace",
          fontSize: 24, color: G.green, letterSpacing: 3, marginBottom: 20,
        }}>
          &gt; SETTINGS.cfg
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 4 }}>
          <Field label="USERNAME">{user.username}</Field>
          <Field label="ANON TAG">ANONYMOUS #{user.anon_number}</Field>
          <Field label="MEMBER SINCE">{new Date(user.created_at).toLocaleDateString()}</Field>
          <Field label="ACCOUNT STATUS">
            <span style={{ color: G.greenDim }}>● ACTIVE</span>
          </Field>
        </div>

        <div className="info-box" style={{ marginTop: 12, fontSize: 10 }}>
          ACCOUNTS ARE PERMANENT AND CANNOT BE DELETED PER PLATFORM POLICY.
        </div>

        <Divider />

        <div style={{
          fontFamily: "'VT323', monospace",
          fontSize: 20, color: G.greenDim, letterSpacing: 2, marginBottom: 16,
        }}>
          CHANGE PASSWORD
        </div>

        <div className="warn-box" style={{ marginBottom: 18 }}>
          ⚠ ONLY CHANGE YOUR PASSWORD IF YOU STILL REMEMBER YOUR CURRENT ONE.
          LOSING ACCESS MEANS LOSING YOUR ACCOUNT FOREVER.
        </div>

        {[
          ['CURRENT PASSWORD', currentPw, setCurrentPw],
          ['NEW PASSWORD', newPw, setNewPw],
          ['CONFIRM NEW PASSWORD', confirmPw, setConfirmPw],
        ].map(([label, val, set]) => (
          <div key={label} style={{ marginBottom: 12 }}>
            <div className="label">{label}</div>
            <input
              type="password"
              value={val}
              onChange={e => set(e.target.value)}
              placeholder="••••••••"
              onKeyDown={e => { if (e.key === 'Enter') changePassword(); }}
            />
          </div>
        ))}

        {msg && (
          <div className={msg.type === 'err' ? 'err' : 'ok'} style={{ marginBottom: 14 }}>
            &gt; {msg.text}
          </div>
        )}

        <button
          className="btn-primary"
          onClick={changePassword}
          disabled={loading}
          style={{ padding: '10px 24px', letterSpacing: 2 }}
        >
          {loading ? 'UPDATING...' : '▶ UPDATE PASSWORD'}
        </button>
      </div>
    </div>
  );
}
