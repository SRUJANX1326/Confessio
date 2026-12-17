import React from 'react';
import { G } from '../styles';

const SQL = `-- 1. Users table
CREATE TABLE users (
  id           UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  username     TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  anon_number  SERIAL,
  created_at   TIMESTAMPTZ DEFAULT now()
);

-- 2. Posts table
CREATE TABLE posts (
  id          UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id     UUID REFERENCES users(id),
  content     TEXT NOT NULL,
  anon_number INT  NOT NULL,
  reply_count INT  DEFAULT 0,
  created_at  TIMESTAMPTZ DEFAULT now()
);

-- 3. Replies table
CREATE TABLE replies (
  id          UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  post_id     UUID REFERENCES posts(id) ON DELETE CASCADE,
  user_id     UUID REFERENCES users(id),
  content     TEXT NOT NULL,
  anon_number INT  NOT NULL,
  created_at  TIMESTAMPTZ DEFAULT now()
);

-- 4. Helper RPC to increment reply count
CREATE OR REPLACE FUNCTION increment_reply_count(post_id UUID)
RETURNS VOID AS $$
  UPDATE posts SET reply_count = reply_count + 1 WHERE id = post_id;
$$ LANGUAGE SQL SECURITY DEFINER;

-- 5. Row Level Security
ALTER TABLE users   ENABLE ROW LEVEL SECURITY;
ALTER TABLE posts   ENABLE ROW LEVEL SECURITY;
ALTER TABLE replies ENABLE ROW LEVEL SECURITY;

CREATE POLICY "public_read"   ON users   FOR SELECT USING (true);
CREATE POLICY "public_read"   ON posts   FOR SELECT USING (true);
CREATE POLICY "public_read"   ON replies FOR SELECT USING (true);
CREATE POLICY "insert_users"  ON users   FOR INSERT WITH CHECK (true);
CREATE POLICY "insert_posts"  ON posts   FOR INSERT WITH CHECK (true);
CREATE POLICY "insert_replies"ON replies FOR INSERT WITH CHECK (true);
CREATE POLICY "update_users"  ON users   FOR UPDATE USING (true);`;

export default function SetupModal({ onClose }) {
  const [copied, setCopied] = React.useState(false);

  const copy = () => {
    navigator.clipboard.writeText(SQL);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="modal-overlay">
      <div className="modal">
        <div style={{
          fontFamily: "'VT323', monospace",
          fontSize: 26,
          color: G.amber,
          letterSpacing: 3,
          marginBottom: 14,
        }}>
          ⚠ SUPABASE SETUP REQUIRED
        </div>

        <div style={{ fontSize: 12, color: G.text, lineHeight: 1.8, marginBottom: 14 }}>
          Before using CONFESSIO, create a free Supabase project and run the SQL below,
          then update <span style={{ color: G.amber }}>src/supabaseClient.js</span> with your credentials.
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
          <span style={{ fontSize: 11, color: G.textMuted, letterSpacing: 2 }}>SQL SCHEMA</span>
          <button onClick={copy} style={{ fontSize: 11, padding: '4px 12px', letterSpacing: 1 }}>
            {copied ? '✓ COPIED' : 'COPY SQL'}
          </button>
        </div>

        <pre style={{
          background: G.surface,
          border: `1px solid ${G.border}`,
          padding: '12px 14px',
          fontSize: 11,
          color: G.greenDim,
          lineHeight: 1.7,
          overflowX: 'auto',
          whiteSpace: 'pre',
          maxHeight: 320,
          overflowY: 'auto',
        }}>
          {SQL}
        </pre>

        <div style={{ marginTop: 16, fontSize: 11, color: G.textMuted, lineHeight: 1.8 }}>
          <span style={{ color: G.green }}>STEP 1 →</span> Go to <a href="https://supabase.com" target="_blank" rel="noreferrer" style={{ color: G.greenDim }}>supabase.com</a> and create a project.<br />
          <span style={{ color: G.green }}>STEP 2 →</span> Open SQL Editor, paste the SQL above, click Run.<br />
          <span style={{ color: G.green }}>STEP 3 →</span> Go to Settings → API, copy Project URL + anon key.<br />
          <span style={{ color: G.green }}>STEP 4 →</span> Paste them into <span style={{ color: G.amber }}>src/supabaseClient.js</span>.
        </div>

        <button className="btn-primary" onClick={onClose} style={{
          marginTop: 20, width: '100%', padding: 10, letterSpacing: 2,
        }}>
          GOT IT — CLOSE
        </button>
      </div>
    </div>
  );
}
