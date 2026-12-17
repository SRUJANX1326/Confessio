import React, { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import { G } from '../styles';
import { timeAgo, shortId } from '../utils';

function Divider() {
  return <div style={{ borderTop: `1px solid ${G.border}`, margin: '14px 0' }} />;
}

function CopyButton({ value, label }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard.writeText(value).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  };
  return (
    <span
      onClick={copy}
      title={`Copy ${label} ID`}
      style={{
        fontSize: 10, color: copied ? G.green : G.textFaint,
        cursor: 'pointer', letterSpacing: 1,
        border: `1px solid ${copied ? G.greenMuted : G.border}`,
        padding: '1px 6px', borderRadius: 2,
        transition: 'all 0.2s',
        userSelect: 'none',
      }}
    >
      {copied ? '✓ COPIED' : `#${shortId(value)}`}
    </span>
  );
}

// Parse image_url: may be a JSON array string, a single URL, or null
function parseImageUrls(raw) {
  if (!raw) return [];
  if (raw.startsWith('[')) {
    try { return JSON.parse(raw); } catch { return [raw]; }
  }
  return [raw];
}

function ImageGallery({ raw, onLightbox }) {
  const urls = parseImageUrls(raw);
  if (!urls.length) return null;
  if (urls.length === 1) {
    return (
      <div style={{ marginBottom: 12 }}>
        <img
          src={urls[0]} alt="confession"
          onClick={() => onLightbox(urls[0])}
          style={{ maxWidth: '100%', maxHeight: 320, objectFit: 'contain', border: `1px solid ${G.border}`, cursor: 'zoom-in', display: 'block' }}
        />
        <div style={{ fontSize: 10, color: G.textFaint, marginTop: 3, letterSpacing: 1 }}>[CLICK TO ENLARGE]</div>
      </div>
    );
  }
  return (
    <div style={{ marginBottom: 12 }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))', gap: 6 }}>
        {urls.map((url, i) => (
          <img
            key={i} src={url} alt={`img-${i}`}
            onClick={() => onLightbox(url)}
            style={{ width: '100%', height: 110, objectFit: 'cover', border: `1px solid ${G.border}`, cursor: 'zoom-in', display: 'block' }}
          />
        ))}
      </div>
      <div style={{ fontSize: 10, color: G.textFaint, marginTop: 3, letterSpacing: 1 }}>[CLICK IMAGE TO ENLARGE · {urls.length} IMAGES]</div>
    </div>
  );
}

const FEED_TABS = ['ALL', 'MINE'];

export default function FeedView({ user, onNav, isAdmin }) {
  const [feedTab, setFeedTab]           = useState('ALL');
  const [posts, setPosts]               = useState([]);
  const [myPosts, setMyPosts]           = useState([]);
  const [loading, setLoading]           = useState(true);
  const [myLoading, setMyLoading]       = useState(false);
  const [expandedPost, setExpandedPost] = useState(null);
  const [replies, setReplies]           = useState({});
  const [replyText, setReplyText]       = useState({});
  const [replyLoading, setReplyLoading] = useState({});
  const [loadingReplies, setLoadingReplies] = useState({});
  const [lightbox, setLightbox]         = useState(null);

  useEffect(() => {
    fetchPosts();
    const channel = supabase
      .channel('posts-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'posts' }, fetchPosts)
      .subscribe();
    return () => supabase.removeChannel(channel);
  }, []);

  // Fetch "Mine" whenever user changes or tab switches to MINE
  useEffect(() => {
    if (feedTab === 'MINE' && user) fetchMyPosts();
  }, [feedTab, user]);

  const fetchPosts = async () => {
    setLoading(true);
    const { data } = await supabase
      .from('posts')
      .select('id, content, image_url, created_at, reply_count, anon_number, is_hidden, user_id, users(username, email, phone)')
      .order('created_at', { ascending: false });

    // Filter logic:
    // Admin: sees everything
    // Owner: sees their own hidden posts
    // Others: never see hidden posts
    const filtered = (data || []).filter(p => {
      if (isAdmin) return true;
      if (p.is_hidden && user && p.user_id === user.id) return true; // owner sees their own hidden
      if (p.is_hidden) return false;
      return true;
    });

    setPosts(filtered);
    setLoading(false);
  };

  const fetchMyPosts = async () => {
    if (!user) return;
    setMyLoading(true);
    const { data } = await supabase
      .from('posts')
      .select('id, content, image_url, created_at, reply_count, anon_number, is_hidden, user_id')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });
    setMyPosts(data || []);
    setMyLoading(false);
  };

  const fetchReplies = async (postId) => {
    if (replies[postId] !== undefined) return;
    setLoadingReplies(p => ({ ...p, [postId]: true }));
    const { data } = await supabase
      .from('replies')
      .select('id, content, image_url, created_at, anon_number')
      .eq('post_id', postId)
      .order('created_at', { ascending: true });
    setReplies(p => ({ ...p, [postId]: data || [] }));
    setLoadingReplies(p => ({ ...p, [postId]: false }));
  };

  const toggleExpand = (postId) => {
    if (expandedPost === postId) {
      setExpandedPost(null);
    } else {
      setExpandedPost(postId);
      fetchReplies(postId);
    }
  };

  const submitReply = async (postId) => {
    if (!user) { onNav('login'); return; }
    const txt = (replyText[postId] || '').trim();
    if (!txt) return;
    setReplyLoading(p => ({ ...p, [postId]: true }));

    const { error } = await supabase.from('replies').insert({
      post_id:     postId,
      user_id:     user.id,
      content:     txt,
      anon_number: user.anon_number,
    });

    if (!error) {
      setReplyText(p => ({ ...p, [postId]: '' }));
      setReplies(p => { const n = { ...p }; delete n[postId]; return n; });
      await supabase.rpc('increment_reply_count', { post_id: postId });
      fetchPosts();
      fetchReplies(postId);
    }
    setReplyLoading(p => ({ ...p, [postId]: false }));
  };

  const renderPost = (post, i, isMineTab = false) => (
    <div key={post.id} className="card fade-in" style={{
      animationDelay: `${i * 0.03}s`,
      opacity: (post.is_hidden && !isAdmin && !isMineTab) ? 0.6 : 1,
      borderColor: post.is_hidden ? (isAdmin ? G.red + '55' : G.amber + '44') : G.border,
    }}>
      {/* Post header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span className="tag">ANONYMOUS #{post.anon_number}</span>
          <CopyButton value={post.id} label="confession" />
          {/* Admin sees HIDDEN badge */}
          {isAdmin && post.is_hidden && (
            <span style={{ fontSize: 10, color: G.red, border: `1px solid ${G.red}55`, padding: '1px 6px' }}>HIDDEN</span>
          )}
          {/* Owner of hidden post sees a subtle indicator but NOT "hidden" word */}
          {!isAdmin && post.is_hidden && user && post.user_id === user.id && (
            <span style={{ fontSize: 10, color: G.amber, border: `1px solid ${G.amber}44`, padding: '1px 6px' }}>★ YOUR POST</span>
          )}
        </div>
        <span style={{ fontSize: 11, color: G.textFaint, letterSpacing: 1 }}>
          {timeAgo(post.created_at)}
        </span>
      </div>

      {/* Admin identity strip */}
      {isAdmin && post.users && (
        <div style={{
          fontSize: 10, color: G.red + 'cc', letterSpacing: 1,
          background: G.red + '0a', border: `1px solid ${G.red}22`,
          padding: '4px 10px', marginBottom: 10,
          display: 'flex', gap: 14, flexWrap: 'wrap',
        }}>
          <span><span style={{ color: G.red + '77' }}>USER: </span>{post.users.username}</span>
          <span><span style={{ color: G.red + '77' }}>EMAIL: </span>{post.users.email || '—'}</span>
          <span><span style={{ color: G.red + '77' }}>PHONE: </span>{post.users.phone || '—'}</span>
        </div>
      )}

      {post.content && (
        <p style={{ fontSize: 14, lineHeight: 1.65, color: G.text, marginBottom: 10, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
          {post.content}
        </p>
      )}

      <ImageGallery raw={post.image_url} onLightbox={setLightbox} />

      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <button
          style={{ fontSize: 11, padding: '5px 12px', letterSpacing: 1 }}
          onClick={() => toggleExpand(post.id)}
        >
          {expandedPost === post.id ? '▲ HIDE' : '▼'} REPLIES ({post.reply_count || 0})
        </button>
        {!user && (
          <span style={{ fontSize: 11, color: G.textFaint, cursor: 'pointer' }} onClick={() => onNav('login')}>
            [LOGIN TO REPLY]
          </span>
        )}
      </div>

      {expandedPost === post.id && (
        <div style={{ marginTop: 14 }} className="fade-in">
          <Divider />

          {loadingReplies[post.id] ? (
            <div style={{ fontSize: 12, color: G.textFaint, letterSpacing: 2, animation: 'pulse 1.5s infinite' }}>
              LOADING REPLIES...
            </div>
          ) : (
            <>
              {(replies[post.id] || []).length === 0 && (
                <div style={{ fontSize: 12, color: G.textFaint, marginBottom: 10 }}>NO REPLIES YET</div>
              )}
              {(replies[post.id] || []).map(r => (
                <div key={r.id} className="reply-card slide-in">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontSize: 11, color: G.greenMuted, letterSpacing: 1 }}>
                        ANON #{r.anon_number}
                      </span>
                      <CopyButton value={r.id} label="reply" />
                    </div>
                    <span style={{ fontSize: 10, color: G.textFaint }}>{timeAgo(r.created_at)}</span>
                  </div>
                  {r.content && (
                    <p style={{ fontSize: 13, color: G.text, lineHeight: 1.55, whiteSpace: 'pre-wrap' }}>
                      {r.content}
                    </p>
                  )}
                  <ImageGallery raw={r.image_url} onLightbox={setLightbox} />
                </div>
              ))}
            </>
          )}

          {user && (
            <div style={{ marginTop: 12 }}>
              <textarea
                placeholder="TYPE YOUR REPLY..."
                value={replyText[post.id] || ''}
                onChange={e => setReplyText(p => ({ ...p, [post.id]: e.target.value }))}
                style={{ minHeight: 70, fontSize: 13 }}
                onKeyDown={e => { if (e.key === 'Enter' && e.ctrlKey) submitReply(post.id); }}
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 }}>
                <span style={{ fontSize: 10, color: G.textFaint }}>CTRL+ENTER TO SEND</span>
                <button
                  className="btn-primary"
                  onClick={() => submitReply(post.id)}
                  disabled={replyLoading[post.id] || !(replyText[post.id] || '').trim()}
                  style={{ fontSize: 12, padding: '6px 16px' }}
                >
                  {replyLoading[post.id] ? 'SENDING...' : 'SEND REPLY'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );

  const activePosts = feedTab === 'ALL' ? posts : myPosts;
  const isLoadingActive = feedTab === 'ALL' ? loading : myLoading;

  return (
    <div style={{ padding: '20px 0' }}>

      {/* Lightbox */}
      {lightbox && (
        <div
          onClick={() => setLightbox(null)}
          style={{
            position: 'fixed', inset: 0, zIndex: 9000,
            background: 'rgba(0,0,0,0.92)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            cursor: 'zoom-out',
          }}
        >
          <img src={lightbox} alt="full" style={{ maxWidth: '90vw', maxHeight: '90vh', objectFit: 'contain', border: `1px solid ${G.border}` }} />
          <div style={{ position: 'absolute', top: 16, right: 20, color: G.textFaint, fontSize: 22, cursor: 'pointer' }}>✕</div>
        </div>
      )}

      {/* Stats bar */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 14, paddingBottom: 14, borderBottom: `1px solid ${G.border}` }}>
        <div>
          <div className="label">TOTAL CONFESSIONS</div>
          <div className="counter">{posts.length.toString().padStart(4, '0')}</div>
        </div>
        <div style={{ flex: 1, overflow: 'hidden' }}>
          <span style={{ color: G.textFaint, fontSize: 11, letterSpacing: 2 }}>
            {Array(80).fill('░').join('')}
          </span>
        </div>
        <div style={{ fontSize: 11, color: G.greenDim, letterSpacing: 2, animation: 'pulse 2s ease infinite' }}>
          ● LIVE
        </div>
      </div>

      {/* Feed tabs — only shown when logged in */}
      {user && (
        <div style={{ display: 'flex', gap: 4, marginBottom: 18 }}>
          {FEED_TABS.map(t => (
            <button
              key={t}
              onClick={() => setFeedTab(t)}
              style={{
                fontSize: 12, padding: '6px 14px', letterSpacing: 2,
                background: feedTab === t ? G.greenMuted + '44' : 'transparent',
                border: `1px solid ${feedTab === t ? G.greenMuted : G.border}`,
                color: feedTab === t ? G.green : G.textMuted,
                cursor: 'pointer', fontFamily: "'Share Tech Mono', monospace",
              }}
            >
              {t === 'ALL' ? '[ALL CONFESSIONS]' : '[YOUR CONFESSIONS]'}
            </button>
          ))}
        </div>
      )}

      {isLoadingActive ? (
        <div style={{ textAlign: 'center', padding: 80, color: G.textMuted, fontSize: 13, letterSpacing: 3, animation: 'pulse 1.5s ease infinite' }}>
          LOADING CONFESSIONS...
        </div>
      ) : (
        <>
          {feedTab === 'MINE' && user && myPosts.length === 0 && (
            <div style={{ textAlign: 'center', padding: 60, color: G.textFaint, letterSpacing: 2 }}>
              YOU HAVE NO CONFESSIONS YET.<br />
              <span style={{ color: G.greenMuted, cursor: 'pointer', fontSize: 12 }} onClick={() => onNav('confess')}>
                [MAKE YOUR FIRST CONFESSION]
              </span>
            </div>
          )}

          {feedTab === 'ALL' && activePosts.length === 0 && (
            <div style={{ textAlign: 'center', padding: 80, color: G.textFaint, letterSpacing: 2 }}>
              NO CONFESSIONS YET. BE THE FIRST.
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {activePosts.map((post, i) => renderPost(post, i, feedTab === 'MINE'))}
          </div>
        </>
      )}
    </div>
  );
}
