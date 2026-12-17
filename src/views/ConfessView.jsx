import React, { useState, useRef } from 'react';
import { supabase } from '../supabaseClient';
import { G } from '../styles';

const MAX_LEN       = 1200;
const MAX_IMG_MB    = 5;
const MAX_IMG_BYTES = MAX_IMG_MB * 1024 * 1024;
const MAX_IMAGES    = 7;
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];

export default function ConfessView({ user, onSuccess }) {
  const [content, setContent]       = useState('');
  const [imageFiles, setImageFiles] = useState([]);    // array of { file, preview }
  const [loading, setLoading]       = useState(false);
  const [msg, setMsg]               = useState(null);
  const fileInputRef                = useRef(null);

  const isFrozen     = !!user?.is_frozen;
  const isCooledDown = user?.confess_cooldown_until && new Date(user.confess_cooldown_until) > new Date();
  const minsLeft     = isCooledDown ? Math.ceil((new Date(user.confess_cooldown_until) - Date.now()) / 60000) : 0;
  const isBlocked    = isFrozen || isCooledDown;

  if (isBlocked) {
    return (
      <div style={{ maxWidth: 680, margin: '0 auto', padding: '60px 0', textAlign: 'center' }}>
        <div className="card" style={{ boxShadow: `0 0 30px ${G.amber}20`, borderColor: G.amber + '55' }}>
          <div style={{ fontFamily: "'VT323', monospace", fontSize: 36, color: G.amber, letterSpacing: 4, marginBottom: 16 }}>
            {isFrozen ? '❄ ACCOUNT FROZEN' : '⏱ COOLDOWN ACTIVE'}
          </div>
          <p style={{ color: G.textMuted, fontSize: 13, letterSpacing: 2, lineHeight: 1.8 }}>
            {isFrozen
              ? 'YOUR ACCOUNT HAS BEEN FROZEN BY AN ADMINISTRATOR.\nYOU CANNOT POST CONFESSIONS OR REPLIES.'
              : `YOU ARE ON A POSTING COOLDOWN.\nPLEASE WAIT ${minsLeft} MORE MINUTE${minsLeft !== 1 ? 'S' : ''} BEFORE CONFESSING.`}
          </p>
        </div>
      </div>
    );
  }

  const handleImageSelect = (e) => {
    const selected = Array.from(e.target.files);
    if (!selected.length) return;

    const remaining = MAX_IMAGES - imageFiles.length;
    if (remaining <= 0) {
      setMsg({ type: 'err', text: `MAX ${MAX_IMAGES} IMAGES ALLOWED.` }); return;
    }

    const toAdd = selected.slice(0, remaining);
    const errors = [];
    const valid  = [];

    for (const file of toAdd) {
      if (!ALLOWED_TYPES.includes(file.type)) {
        errors.push(`${file.name}: UNSUPPORTED FORMAT`); continue;
      }
      if (file.size > MAX_IMG_BYTES) {
        errors.push(`${file.name}: TOO LARGE (MAX ${MAX_IMG_MB}MB)`); continue;
      }
      valid.push(file);
    }

    if (errors.length) {
      setMsg({ type: 'err', text: errors.join(' | ') }); return;
    }
    setMsg(null);

    valid.forEach(file => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        setImageFiles(prev => {
          if (prev.length >= MAX_IMAGES) return prev;
          return [...prev, { file, preview: ev.target.result }];
        });
      };
      reader.readAsDataURL(file);
    });

    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removeImage = (index) => {
    setImageFiles(prev => prev.filter((_, i) => i !== index));
  };

  const uploadImage = async (file) => {
    const ext      = file.name.split('.').pop();
    const filename = `${user.id}_${Date.now()}_${Math.random().toString(36).slice(2)}.${ext}`;
    const { data, error } = await supabase.storage
      .from('confession-images')
      .upload(filename, file, { contentType: file.type, upsert: false });
    if (error) throw new Error(error.message);
    const { data: urlData } = supabase.storage
      .from('confession-images')
      .getPublicUrl(data.path);
    return urlData.publicUrl;
  };

  const submit = async () => {
    const txt = content.trim();
    if (!txt && imageFiles.length === 0) {
      setMsg({ type: 'err', text: 'CONFESSION TOO SHORT OR IMAGE REQUIRED.' }); return;
    }
    if (txt && txt.length < 5) {
      setMsg({ type: 'err', text: 'CONFESSION TOO SHORT (MIN 5 CHARS).' }); return;
    }
    if (txt.length > MAX_LEN) {
      setMsg({ type: 'err', text: 'CONFESSION TOO LONG.' }); return;
    }

    setLoading(true);
    setMsg(null);

    let imageUrls = [];
    if (imageFiles.length > 0) {
      try {
        imageUrls = await Promise.all(imageFiles.map(({ file }) => uploadImage(file)));
      } catch (err) {
        setMsg({ type: 'err', text: 'IMAGE UPLOAD FAILED: ' + err.message });
        setLoading(false); return;
      }
    }

    // Store as JSON array string so we can support multiple images
    const imageUrlValue = imageUrls.length > 0 ? JSON.stringify(imageUrls) : null;

    const { error } = await supabase.from('posts').insert({
      user_id:     user.id,
      content:     txt || null,
      image_url:   imageUrlValue,
      anon_number: user.anon_number,
      reply_count: 0,
    });

    if (error) {
      setMsg({ type: 'err', text: 'ERROR: ' + error.message });
    } else {
      setMsg({ type: 'ok', text: 'CONFESSION TRANSMITTED SUCCESSFULLY.' });
      setContent('');
      setImageFiles([]);
      setTimeout(onSuccess, 1200);
    }
    setLoading(false);
  };

  const slotsLeft = MAX_IMAGES - imageFiles.length;

  return (
    <div style={{ maxWidth: 680, margin: '0 auto', padding: '30px 0' }}>
      <div className="card">
        <div style={{ fontFamily: "'VT323', monospace", fontSize: 24, color: G.green, letterSpacing: 3, marginBottom: 20 }}>
          &gt; NEW_CONFESSION.exe
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
          <div className="label">YOUR CONFESSION</div>
          <span style={{ fontSize: 11, color: content.length > MAX_LEN * 0.9 ? G.red : G.textFaint }}>
            {content.length}/{MAX_LEN}
          </span>
        </div>
        <textarea
          value={content}
          onChange={e => setContent(e.target.value)}
          placeholder="TYPE YOUR CONFESSION HERE... (OPTIONAL IF POSTING AN IMAGE)"
          style={{ minHeight: 160, fontSize: 14, lineHeight: 1.65 }}
          onKeyDown={e => { if (e.key === 'Enter' && e.ctrlKey) submit(); }}
        />

        {/* Multi-image uploader */}
        <div style={{ marginTop: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <div className="label">ATTACH IMAGES (OPTIONAL)</div>
            <span style={{ fontSize: 10, color: imageFiles.length >= MAX_IMAGES ? G.amber : G.textFaint, letterSpacing: 1 }}>
              {imageFiles.length}/{MAX_IMAGES} IMAGES
            </span>
          </div>

          {imageFiles.length > 0 && (
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))',
              gap: 8,
              marginBottom: 10,
            }}>
              {imageFiles.map((img, i) => (
                <div key={i} style={{ position: 'relative' }}>
                  <img
                    src={img.preview}
                    alt={`preview-${i}`}
                    style={{
                      width: '100%', height: 110,
                      objectFit: 'cover',
                      border: `1px solid ${G.border}`,
                      display: 'block',
                    }}
                  />
                  <button
                    onClick={() => removeImage(i)}
                    style={{
                      position: 'absolute', top: 4, right: 4,
                      background: 'rgba(0,0,0,0.85)', border: `1px solid ${G.red}`,
                      color: G.red, fontSize: 10, padding: '2px 6px',
                      cursor: 'pointer',
                    }}
                  >✕</button>
                  <div style={{ fontSize: 9, color: G.textFaint, marginTop: 2, letterSpacing: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {img.file.name}
                  </div>
                </div>
              ))}
            </div>
          )}

          {slotsLeft > 0 && (
            <div
              onClick={() => fileInputRef.current?.click()}
              style={{
                border: `1px dashed ${G.border}`,
                padding: '16px 14px',
                textAlign: 'center',
                cursor: 'pointer',
                color: G.textFaint,
                fontSize: 12,
                letterSpacing: 2,
                transition: 'border-color 0.2s',
              }}
              onMouseEnter={e => e.currentTarget.style.borderColor = G.greenMuted}
              onMouseLeave={e => e.currentTarget.style.borderColor = G.border}
            >
              [ + CLICK TO ADD {imageFiles.length > 0 ? 'MORE ' : ''}IMAGES ]<br />
              <span style={{ fontSize: 10, marginTop: 4, display: 'block' }}>
                JPG · PNG · GIF · WEBP · MAX {MAX_IMG_MB}MB EACH · {slotsLeft} SLOT{slotsLeft !== 1 ? 'S' : ''} REMAINING
              </span>
            </div>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept={ALLOWED_TYPES.join(',')}
            multiple
            style={{ display: 'none' }}
            onChange={handleImageSelect}
          />
        </div>

        <div className="info-box" style={{ marginTop: 14 }}>
          POSTED AS: ANONYMOUS #{user.anon_number}&nbsp;&nbsp;|&nbsp;&nbsp;
          YOUR IDENTITY IS HIDDEN FROM ALL VIEWERS.&nbsp;&nbsp;|&nbsp;&nbsp;
          BACKEND RETAINS AN ENCRYPTED LINK FOR MODERATION ONLY.
        </div>

        {msg && (
          <div className={msg.type === 'err' ? 'err' : 'ok'} style={{ marginTop: 12 }}>
            &gt; {msg.text}
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 14 }}>
          <span style={{ fontSize: 10, color: G.textFaint }}>CTRL+ENTER TO SUBMIT</span>
          <button
            className="btn-primary"
            onClick={submit}
            disabled={loading || (!content.trim() && imageFiles.length === 0)}
            style={{ padding: '10px 28px', letterSpacing: 2 }}
          >
            {loading ? 'TRANSMITTING...' : '▶ CONFESS'}
          </button>
        </div>
      </div>
    </div>
  );
}
