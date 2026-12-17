import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '../supabaseClient';
import { G } from '../styles';
import { timeAgo, shortId } from '../utils';

function Divider() {
  return <div style={{ borderTop: `1px solid ${G.border}`, margin: '18px 0' }} />;
}

function StatBox({ label, value, color }) {
  return (
    <div style={{ padding: '10px 16px', background: G.surface, border: `1px solid ${G.border}`, minWidth: 120 }}>
      <div className="label">{label}</div>
      <div style={{ fontFamily: "'VT323', monospace", fontSize: 28, color: color || G.green, letterSpacing: 2 }}>{value}</div>
    </div>
  );
}

// Parse image_url: may be JSON array or single URL
function parseImageUrls(raw) {
  if (!raw) return [];
  if (raw.startsWith('[')) {
    try { return JSON.parse(raw); } catch { return [raw]; }
  }
  return [raw];
}

const TABS = ['USERS', 'CONFESSIONS', 'FREEZE_CTRL'];

export default function AdminView() {
  const [tab, setTab]           = useState('USERS');
  const [users, setUsers]       = useState([]);
  const [posts, setPosts]       = useState([]);
  const [loading, setLoading]   = useState(true);
  const [msg, setMsg]           = useState(null);
  const [expandedUser, setExpandedUser] = useState(null);
  const [userPosts, setUserPosts]       = useState({});
  const [timerInputs, setTimerInputs]   = useState({});
  const [lightbox, setLightbox]         = useState(null);
  const [searchUser, setSearchUser]     = useState('');
  const [confirmAction, setConfirmAction] = useState(null);

  const flash = (text, type = 'ok') => {
    setMsg({ text, type });
    setTimeout(() => setMsg(null), 3000);
  };

  const fetchAll = useCallback(async () => {
    setLoading(true);
    const [{ data: u }, { data: p }] = await Promise.all([
      supabase.from('users').select('*').order('created_at', { ascending: false }),
      supabase.from('posts').select('*, users(username, email, phone)').order('created_at', { ascending: false }),
    ]);
    setUsers(u || []);
    setPosts(p || []);
    setLoading(false);
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const fetchUserPosts = async (userId) => {
    if (userPosts[userId]) return;
    const { data } = await supabase
      .from('posts')
      .select('id, content, image_url, created_at, reply_count, is_hidden')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    setUserPosts(p => ({ ...p, [userId]: data || [] }));
  };

  const toggleExpandUser = (userId) => {
    if (expandedUser === userId) { setExpandedUser(null); return; }
    setExpandedUser(userId);
    fetchUserPosts(userId);
  };

  /* ── Actions ── */
  const deleteUser = async (userId, username) => {
    setConfirmAction({
      label: `DELETE USER "${username}" AND ALL THEIR CONFESSIONS? THIS CANNOT BE UNDONE.`,
      onConfirm: async () => {
        // Delete posts first (replies cascade if FK set, otherwise delete them too)
        const { error: postsErr } = await supabase
          .from('posts')
          .delete()
          .eq('user_id', userId);

        if (postsErr) {
          flash('DELETE FAILED (POSTS): ' + postsErr.message, 'err');
          setConfirmAction(null); return;
        }

        const { error } = await supabase.from('users').delete().eq('id', userId);
        if (error) { flash('DELETE FAILED: ' + error.message, 'err'); }
        else { flash(`USER "${username}" DELETED.`); fetchAll(); }
        setConfirmAction(null);
      },
    });
  };

  const toggleFreeze = async (u) => {
    const next = !u.is_frozen;
    const { error } = await supabase.from('users').update({ is_frozen: next }).eq('id', u.id);
    if (error) { flash('UPDATE FAILED: ' + error.message, 'err'); }
    else {
      flash(`USER "${u.username}" ${next ? 'FROZEN' : 'UNFROZEN'}.`);
      setUsers(prev => prev.map(x => x.id === u.id ? { ...x, is_frozen: next } : x));
    }
  };

  const toggleHidePost = async (postId, currentHidden) => {
    const next = !currentHidden;
    const { error } = await supabase
      .from('posts')
      .update({ is_hidden: next })
      .eq('id', postId);

    if (error) {
      flash('UPDATE FAILED: ' + error.message, 'err');
    } else {
      flash(`CONFESSION ${next ? 'HIDDEN' : 'UNHIDDEN'}.`);
      setPosts(prev => prev.map(p => p.id === postId ? { ...p, is_hidden: next } : p));
      setUserPosts(prev => {
        const updated = {};
        for (const [uid, arr] of Object.entries(prev)) {
          updated[uid] = arr.map(p => p.id === postId ? { ...p, is_hidden: next } : p);
        }
        return updated;
      });
    }
  };

  const deletePost = async (postId) => {
    setConfirmAction({
      label: 'DELETE THIS CONFESSION AND ALL ITS REPLIES? CANNOT BE UNDONE.',
      onConfirm: async () => {
        // Delete replies first
        await supabase.from('replies').delete().eq('post_id', postId);

        const { error } = await supabase.from('posts').delete().eq('id', postId);
        if (error) { flash('DELETE FAILED: ' + error.message, 'err'); }
        else {
          flash('CONFESSION DELETED.');
          setPosts(prev => prev.filter(p => p.id !== postId));
          setUserPosts(prev => {
            const updated = {};
            for (const [uid, arr] of Object.entries(prev)) {
              updated[uid] = arr.filter(p => p.id !== postId);
            }
            return updated;
          });
        }
        setConfirmAction(null);
      },
    });
  };

  const setConfessionTimer = async (userId, username) => {
    const mins = parseInt(timerInputs[userId] || '', 10);
    if (!mins || mins < 1) { flash('ENTER A VALID NUMBER OF MINUTES.', 'err'); return; }
    const until = new Date(Date.now() + mins * 60 * 1000).toISOString();
    const { error } = await supabase.from('users').update({ confess_cooldown_until: until }).eq('id', userId);
    if (error) { flash('TIMER SET FAILED: ' + error.message, 'err'); }
    else {
      flash(`COOLDOWN SET: "${username}" CANNOT CONFESS FOR ${mins} MINUTES.`);
      setUsers(prev => prev.map(u => u.id === userId ? { ...u, confess_cooldown_until: until } : u));
      setTimerInputs(p => ({ ...p, [userId]: '' }));
    }
  };

  const clearTimer = async (userId) => {
    const { error } = await supabase.from('users').update({ confess_cooldown_until: null }).eq('id', userId);
    if (!error) {
      flash('COOLDOWN CLEARED.');
      setUsers(prev => prev.map(u => u.id === userId ? { ...u, confess_cooldown_until: null } : u));
    }
  };

  /* ── Derived ── */
  const filteredUsers = users.filter(u =>
    !searchUser || u.username.toLowerCase().includes(searchUser.toLowerCase()) ||
    (u.email || '').toLowerCase().includes(searchUser.toLowerCase())
  );
  const frozenCount = users.filter(u => u.is_frozen).length;
  const hiddenCount = posts.filter(p => p.is_hidden).length;
  const activeUsers = users.filter(u => !u.is_frozen && u.username?.toLowerCase() !== 'admin').length;

  if (loading) return (
    <div style={{ textAlign: 'center', padding: 80, color: G.textMuted, fontSize: 13, letterSpacing: 3, animation: 'pulse 1.5s ease infinite' }}>
      LOADING ADMIN PANEL...
    </div>
  );

  return (
    <div style={{ padding: '20px 0' }}>

      {/* Lightbox */}
      {lightbox && (
        <div onClick={() => setLightbox(null)} style={{
          position: 'fixed', inset: 0, zIndex: 9000, background: 'rgba(0,0,0,0.92)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'zoom-out',
        }}>
          <img src={lightbox} alt="full" style={{ maxWidth: '90vw', maxHeight: '90vh', objectFit: 'contain', border: `1px solid ${G.border}` }} />
          <div style={{ position: 'absolute', top: 16, right: 20, color: G.textFaint, fontSize: 22, cursor: 'pointer' }}>✕</div>
        </div>
      )}

      {/* Confirm dialog */}
      {confirmAction && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 8000, background: 'rgba(0,0,0,0.88)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <div className="card" style={{ maxWidth: 460, width: '90vw', boxShadow: `0 0 40px ${G.red}30` }}>
            <div style={{ fontFamily: "'VT323', monospace", fontSize: 22, color: G.red, letterSpacing: 2, marginBottom: 16 }}>
              ⚠ CONFIRM ACTION
            </div>
            <p style={{ color: G.text, fontSize: 13, lineHeight: 1.6, marginBottom: 20 }}>
              {confirmAction.label}
            </p>
            <div style={{ display: 'flex', gap: 10 }}>
              <button onClick={confirmAction.onConfirm} style={{ flex: 1, padding: 10, background: G.red + '22', border: `1px solid ${G.red}`, color: G.red, cursor: 'pointer', letterSpacing: 2, fontFamily: "'Share Tech Mono', monospace" }}>
                ▶ CONFIRM
              </button>
              <button onClick={() => setConfirmAction(null)} style={{ flex: 1, padding: 10, background: 'transparent', border: `1px solid ${G.border}`, color: G.textMuted, cursor: 'pointer', letterSpacing: 2, fontFamily: "'Share Tech Mono', monospace" }}>
                CANCEL
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <div style={{ marginBottom: 20 }}>
        <div style={{ fontFamily: "'VT323', monospace", fontSize: 32, color: G.red, letterSpacing: 4, marginBottom: 4 }}>
          ⬛ ADMIN_PANEL.exe
        </div>
        <div style={{ fontSize: 11, color: G.textFaint, letterSpacing: 2 }}>
          RESTRICTED ACCESS — AUTHORIZED PERSONNEL ONLY
        </div>
      </div>

      {/* Stats */}
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 20 }}>
        <StatBox label="TOTAL USERS"       value={users.length}    />
        <StatBox label="ACTIVE USERS"      value={activeUsers}     color={G.greenDim} />
        <StatBox label="FROZEN ACCOUNTS"   value={frozenCount}     color={G.amber} />
        <StatBox label="TOTAL CONFESSIONS" value={posts.length}    />
        <StatBox label="HIDDEN POSTS"      value={hiddenCount}     color={G.red} />
      </div>

      {/* Flash message */}
      {msg && (
        <div className={msg.type === 'err' ? 'err' : 'ok'} style={{ marginBottom: 14 }}>
          &gt; {msg.text}
        </div>
      )}

      {/* Tab bar */}
      <div style={{ display: 'flex', gap: 4, marginBottom: 18, borderBottom: `1px solid ${G.border}`, paddingBottom: 10 }}>
        {TABS.map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            style={{
              fontSize: 12, padding: '6px 14px', letterSpacing: 2,
              background: tab === t ? G.greenMuted + '44' : 'transparent',
              border: `1px solid ${tab === t ? G.greenMuted : G.border}`,
              color: tab === t ? G.green : G.textMuted,
              cursor: 'pointer', fontFamily: "'Share Tech Mono', monospace",
            }}
          >
            [{t}]
          </button>
        ))}
      </div>

      {/* ═══════════ USERS TAB ═══════════ */}
      {tab === 'USERS' && (
        <div>
          <div style={{ marginBottom: 14 }}>
            <input
              value={searchUser}
              onChange={e => setSearchUser(e.target.value)}
              placeholder="SEARCH BY USERNAME OR EMAIL..."
              style={{ width: '100%', maxWidth: 400 }}
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {filteredUsers.map(u => {
              const isCooledDown = u.confess_cooldown_until && new Date(u.confess_cooldown_until) > new Date();
              const isAdminUser = u.username?.toLowerCase() === 'admin';
              return (
                <div key={u.id} className="card" style={{
                  borderColor: u.is_frozen ? G.amber + '66' : G.border,
                  boxShadow: u.is_frozen ? `0 0 12px ${G.amber}20` : 'none',
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 8 }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                        <span style={{ fontFamily: "'VT323', monospace", fontSize: 20, color: u.is_frozen ? G.amber : G.green, letterSpacing: 2 }}>
                          {u.username.toUpperCase()}
                        </span>
                        <span className="tag">ANON #{u.anon_number}</span>
                        {isAdminUser && <span style={{ fontSize: 10, color: G.red, border: `1px solid ${G.red}`, padding: '1px 6px' }}>⬛ ADMIN</span>}
                        {u.is_frozen && <span style={{ fontSize: 10, color: G.amber, border: `1px solid ${G.amber}`, padding: '1px 6px' }}>❄ FROZEN</span>}
                        {isCooledDown && <span style={{ fontSize: 10, color: G.amber, border: `1px solid ${G.amber}55`, padding: '1px 6px' }}>⏱ COOLDOWN</span>}
                        {u.email_verified && <span style={{ fontSize: 10, color: G.greenDim, border: `1px solid ${G.greenMuted}`, padding: '1px 6px' }}>✓ VERIFIED</span>}
                      </div>
                      <div style={{ fontSize: 11, color: G.textMuted, letterSpacing: 1, lineHeight: 1.8 }}>
                        <span style={{ color: G.textFaint }}>ID:</span> {shortId(u.id)}<br />
                        <span style={{ color: G.textFaint }}>EMAIL:</span> {u.email || '—'}<br />
                        <span style={{ color: G.textFaint }}>PHONE:</span> {u.phone || '—'}<br />
                        <span style={{ color: G.textFaint }}>JOINED:</span> {new Date(u.created_at).toLocaleString()}<br />
                        {isCooledDown && (
                          <span><span style={{ color: G.amber }}>COOLDOWN UNTIL:</span> {new Date(u.confess_cooldown_until).toLocaleTimeString()}</span>
                        )}
                      </div>
                    </div>

                    {!isAdminUser && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, minWidth: 160 }}>
                        <button
                          onClick={() => toggleFreeze(u)}
                          style={{
                            fontSize: 11, padding: '5px 10px', letterSpacing: 1, cursor: 'pointer',
                            background: u.is_frozen ? G.amber + '22' : 'transparent',
                            border: `1px solid ${u.is_frozen ? G.amber : G.border}`,
                            color: u.is_frozen ? G.amber : G.textMuted,
                            fontFamily: "'Share Tech Mono', monospace",
                          }}
                        >
                          {u.is_frozen ? '▶ UNFREEZE' : '❄ FREEZE ACCOUNT'}
                        </button>
                        <button
                          onClick={() => toggleExpandUser(u.id)}
                          style={{ fontSize: 11, padding: '5px 10px', letterSpacing: 1, cursor: 'pointer', background: 'transparent', border: `1px solid ${G.border}`, color: G.textMuted, fontFamily: "'Share Tech Mono', monospace" }}
                        >
                          {expandedUser === u.id ? '▲ HIDE CONFESSIONS' : '▼ VIEW CONFESSIONS'}
                        </button>
                        <button
                          onClick={() => deleteUser(u.id, u.username)}
                          style={{ fontSize: 11, padding: '5px 10px', letterSpacing: 1, cursor: 'pointer', background: G.red + '11', border: `1px solid ${G.red}55`, color: G.red, fontFamily: "'Share Tech Mono', monospace" }}
                        >
                          ✕ DELETE USER
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Expanded confessions */}
                  {expandedUser === u.id && (
                    <div style={{ marginTop: 14 }} className="fade-in">
                      <Divider />
                      <div style={{ fontSize: 11, color: G.textFaint, letterSpacing: 2, marginBottom: 10 }}>
                        CONFESSIONS BY {u.username.toUpperCase()}:
                      </div>
                      {(userPosts[u.id] || []).length === 0 && (
                        <div style={{ fontSize: 12, color: G.textFaint }}>NO CONFESSIONS.</div>
                      )}
                      {(userPosts[u.id] || []).map(p => {
                        const imgUrls = parseImageUrls(p.image_url);
                        return (
                          <div key={p.id} className="reply-card" style={{
                            opacity: p.is_hidden ? 0.5 : 1,
                            borderColor: p.is_hidden ? G.red + '44' : G.border,
                          }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6, flexWrap: 'wrap', gap: 6 }}>
                              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                                <span style={{ fontSize: 10, color: G.textFaint }}>#{shortId(p.id)}</span>
                                {p.is_hidden && <span style={{ fontSize: 10, color: G.red, border: `1px solid ${G.red}44`, padding: '1px 5px' }}>HIDDEN</span>}
                                <span style={{ fontSize: 10, color: G.textFaint }}>{timeAgo(p.created_at)}</span>
                              </div>
                              <div style={{ display: 'flex', gap: 6 }}>
                                <button
                                  onClick={() => toggleHidePost(p.id, p.is_hidden)}
                                  style={{ fontSize: 10, padding: '3px 8px', cursor: 'pointer', background: 'transparent', border: `1px solid ${G.amber}55`, color: G.amber, fontFamily: "'Share Tech Mono', monospace" }}
                                >
                                  {p.is_hidden ? 'UNHIDE' : 'HIDE'}
                                </button>
                                <button
                                  onClick={() => deletePost(p.id)}
                                  style={{ fontSize: 10, padding: '3px 8px', cursor: 'pointer', background: 'transparent', border: `1px solid ${G.red}55`, color: G.red, fontFamily: "'Share Tech Mono', monospace" }}
                                >
                                  DELETE
                                </button>
                              </div>
                            </div>
                            {p.content && <p style={{ fontSize: 12, color: G.text, lineHeight: 1.5 }}>{p.content}</p>}
                            {imgUrls.length > 0 && (
                              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 6 }}>
                                {imgUrls.map((url, i) => (
                                  <img key={i} src={url} alt="" onClick={() => setLightbox(url)}
                                    style={{ maxHeight: 80, maxWidth: 120, objectFit: 'cover', cursor: 'zoom-in', border: `1px solid ${G.border}` }} />
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ═══════════ CONFESSIONS TAB ═══════════ */}
      {tab === 'CONFESSIONS' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {posts.map(p => {
            const imgUrls = parseImageUrls(p.image_url);
            return (
              <div key={p.id} className="card" style={{
                opacity: p.is_hidden ? 0.55 : 1,
                borderColor: p.is_hidden ? G.red + '55' : G.border,
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
                  <div>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 4 }}>
                      <span className="tag">ANON #{p.anon_number}</span>
                      <span style={{ fontSize: 10, color: G.textFaint }}>#{shortId(p.id)}</span>
                      {p.is_hidden && <span style={{ fontSize: 10, color: G.red, border: `1px solid ${G.red}44`, padding: '1px 5px' }}>HIDDEN</span>}
                    </div>
                    <div style={{ fontSize: 11, color: G.textFaint, lineHeight: 1.8 }}>
                      <span style={{ color: G.textMuted }}>USER:</span> {p.users?.username || '?'}&nbsp;
                      <span style={{ color: G.textMuted }}>EMAIL:</span> {p.users?.email || '?'}&nbsp;
                      <span style={{ color: G.textMuted }}>PHONE:</span> {p.users?.phone || '?'}<br />
                      <span style={{ color: G.textMuted }}>POSTED:</span> {timeAgo(p.created_at)}&nbsp;&nbsp;
                      <span style={{ color: G.textMuted }}>REPLIES:</span> {p.reply_count || 0}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      onClick={() => toggleHidePost(p.id, p.is_hidden)}
                      style={{ fontSize: 11, padding: '5px 10px', cursor: 'pointer', background: 'transparent', border: `1px solid ${G.amber}55`, color: G.amber, fontFamily: "'Share Tech Mono', monospace", letterSpacing: 1 }}
                    >
                      {p.is_hidden ? '▶ UNHIDE' : '⊘ HIDE'}
                    </button>
                    <button
                      onClick={() => deletePost(p.id)}
                      style={{ fontSize: 11, padding: '5px 10px', cursor: 'pointer', background: G.red + '11', border: `1px solid ${G.red}55`, color: G.red, fontFamily: "'Share Tech Mono', monospace", letterSpacing: 1 }}
                    >
                      ✕ DELETE
                    </button>
                  </div>
                </div>
                {p.content && <p style={{ fontSize: 13, color: G.text, lineHeight: 1.6, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{p.content}</p>}
                {imgUrls.length > 0 && (
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
                    {imgUrls.map((url, i) => (
                      <img key={i} src={url} alt="" onClick={() => setLightbox(url)}
                        style={{ maxHeight: 100, maxWidth: 150, objectFit: 'cover', cursor: 'zoom-in', border: `1px solid ${G.border}` }} />
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* ═══════════ FREEZE CTRL TAB ═══════════ */}
      {tab === 'FREEZE_CTRL' && (
        <div>
          <div className="info-box" style={{ marginBottom: 18 }}>
            FREEZE: BLOCKS ALL CONFESSIONS + REPLIES PERMANENTLY UNTIL UNFROZEN.<br />
            COOLDOWN: SETS A TIMED WINDOW DURING WHICH THE USER CANNOT POST NEW CONFESSIONS.
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {users.filter(u => u.username?.toLowerCase() !== 'admin').map(u => {
              const isCooledDown = u.confess_cooldown_until && new Date(u.confess_cooldown_until) > new Date();
              const minsLeft = isCooledDown
                ? Math.ceil((new Date(u.confess_cooldown_until) - Date.now()) / 60000)
                : 0;

              return (
                <div key={u.id} className="card" style={{ borderColor: u.is_frozen ? G.amber + '88' : G.border }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                    <div>
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 4 }}>
                        <span style={{ fontFamily: "'VT323', monospace", fontSize: 18, color: G.green, letterSpacing: 2 }}>
                          {u.username.toUpperCase()}
                        </span>
                        <span className="tag">ANON #{u.anon_number}</span>
                        {u.is_frozen    && <span style={{ fontSize: 10, color: G.amber, border: `1px solid ${G.amber}`, padding: '1px 6px' }}>❄ FROZEN</span>}
                        {isCooledDown  && <span style={{ fontSize: 10, color: G.amber, border: `1px solid ${G.amber}55`, padding: '1px 6px' }}>⏱ {minsLeft}m LEFT</span>}
                      </div>
                      <div style={{ fontSize: 11, color: G.textFaint }}>{u.email || '—'}</div>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, minWidth: 260 }}>
                      <button onClick={() => toggleFreeze(u)} style={{
                        fontSize: 11, padding: '6px 12px', letterSpacing: 1, cursor: 'pointer',
                        background: u.is_frozen ? G.amber + '22' : 'transparent',
                        border: `1px solid ${u.is_frozen ? G.amber : G.border}`,
                        color: u.is_frozen ? G.amber : G.textMuted,
                        fontFamily: "'Share Tech Mono', monospace",
                      }}>
                        {u.is_frozen ? '▶ UNFREEZE ACCOUNT' : '❄ FREEZE ACCOUNT'}
                      </button>

                      <div style={{ display: 'flex', gap: 6 }}>
                        <input
                          type="number" min="1" placeholder="MINUTES"
                          value={timerInputs[u.id] || ''}
                          onChange={e => setTimerInputs(p => ({ ...p, [u.id]: e.target.value }))}
                          style={{ flex: 1, padding: '5px 10px', fontSize: 12 }}
                        />
                        <button
                          onClick={() => setConfessionTimer(u.id, u.username)}
                          style={{ fontSize: 11, padding: '5px 10px', letterSpacing: 1, cursor: 'pointer', background: 'transparent', border: `1px solid ${G.amber}55`, color: G.amber, fontFamily: "'Share Tech Mono', monospace", whiteSpace: 'nowrap' }}
                        >
                          ⏱ SET COOLDOWN
                        </button>
                        {isCooledDown && (
                          <button
                            onClick={() => clearTimer(u.id)}
                            style={{ fontSize: 11, padding: '5px 10px', letterSpacing: 1, cursor: 'pointer', background: 'transparent', border: `1px solid ${G.border}`, color: G.textFaint, fontFamily: "'Share Tech Mono', monospace" }}
                          >
                            CLEAR
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
