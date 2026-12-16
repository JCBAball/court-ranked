import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { createClient } from '@supabase/supabase-js';
import { ArrowDown, ArrowUp, Plus, Search, Trophy, Users, RefreshCw, Wifi, Trash2, LogIn, LogOut, Lock } from 'lucide-react';
import './style.css';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase = SUPABASE_URL && SUPABASE_KEY ? createClient(SUPABASE_URL, SUPABASE_KEY) : null;

function App() {
  const [players, setPlayers] = useState([]);
  const [name, setName] = useState('');
  const [search, setSearch] = useState('');
  const [busy, setBusy] = useState(false);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [session, setSession] = useState(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginOpen, setLoginOpen] = useState(false);

  const isSignedIn = !!session?.user;

  const loadPlayers = useCallback(async () => {
    if (!supabase) return;
    const { data, error } = await supabase.from('players').select('id,name,score,created_at').order('score', { ascending:false }).order('name');
    if (error) setError(error.message);
    else { setPlayers(data || []); setConnected(true); setError(''); }
  }, []);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: authListener } = supabase.auth.onAuthStateChange((_event, nextSession) => setSession(nextSession));
    loadPlayers();
    const channel = supabase.channel('court-ranked-live')
      .on('postgres_changes', { event:'*', schema:'public', table:'players' }, () => loadPlayers())
      .subscribe(status => setConnected(status === 'SUBSCRIBED'));
    return () => { authListener.subscription.unsubscribe(); supabase.removeChannel(channel); };
  }, [loadPlayers]);

  const sorted = useMemo(() => [...players].sort((a,b) => b.score-a.score || a.name.localeCompare(b.name)), [players]);
  const filtered = sorted.filter(p => p.name.toLowerCase().includes(search.toLowerCase()));

  async function signIn(e) {
    e.preventDefault();
    if (!supabase) return;
    setBusy(true); setError(''); setNotice('');
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) setError(error.message);
    else { setPassword(''); setLoginOpen(false); setNotice('You are signed in. Owner controls are now available.'); }
    setBusy(false);
  }

  async function signOut() {
    const { error } = await supabase.auth.signOut();
    if (error) setError(error.message);
    else setNotice('Signed out. The leaderboard is now view-only.');
  }

  async function addPlayer(e) {
    e.preventDefault();
    const clean = name.trim();
    if (!clean || !supabase || !isSignedIn) return;
    setBusy(true); setError(''); setNotice('');
    const { error } = await supabase.from('players').insert({ name:clean, score:0 });
    if (error) setError(error.message);
    else { setName(''); setNotice(`${clean} added to the leaderboard.`); await loadPlayers(); }
    setBusy(false);
  }

  async function changeScore(player, direction) {
    if (!supabase || !isSignedIn) return;
    setError(''); setNotice('');
    const { error } = await supabase.from('players').update({ score: player.score + direction }).eq('id', player.id);
    if (error) setError(error.message);
    else await loadPlayers();
  }

  async function removePlayer(player) {
    if (!supabase || !isSignedIn || !window.confirm(`Remove ${player.name} from the leaderboard?`)) return;
    const { error } = await supabase.from('players').delete().eq('id', player.id);
    if (error) setError(error.message); else await loadPlayers();
  }

  if (!supabase) return <SetupScreen />;

  return <main className="shell">
    <header className="topbar">
      <div className="brand"><div className="ball">🏀</div><div><div className="brand-title">COURT RANKED</div><div className="brand-sub">BASKETBALL POWER RANKINGS</div></div></div>
      <div className="account-area">
        <div className={`connection ${connected?'online':''}`}><span className="dot"/>{connected?'LIVE':'CONNECTING'}</div>
        {isSignedIn ? <button className="account-btn" onClick={signOut}><LogOut size={15}/> Owner sign out</button> : <button className="account-btn" onClick={()=>setLoginOpen(v=>!v)}><Lock size={15}/> Owner login</button>}
      </div>
    </header>
    {loginOpen && !isSignedIn && <form className="login-panel" onSubmit={signIn}>
      <div><strong>Owner login</strong><p>Only the owner account can edit the rankings.</p></div>
      <input type="email" autoComplete="username" placeholder="Owner email" value={email} onChange={e=>setEmail(e.target.value)} required />
      <input type="password" autoComplete="current-password" placeholder="Password" value={password} onChange={e=>setPassword(e.target.value)} required />
      <button className="add-btn" disabled={busy}><LogIn size={16}/> Sign in</button>
    </form>}
    <section className="hero">
      <div><div className="eyebrow">THE COURT DOESN'T LIE</div><h1>Who's running<br/><em>the court?</em></h1><p>Rank your crew. Settle the debate. The leaderboard is public; only the owner can edit it.</p></div>
      <div className="hero-icon"><Trophy size={58}/></div>
    </section>
    <section className="stats">
      <div className="stat"><Users size={18}/><span>PLAYERS</span><strong>{players.length}</strong></div>
      <div className="stat"><Trophy size={18}/><span>TOP SPOT</span><strong className="top-name">{sorted[0]?.name || '—'}</strong></div>
      <div className="stat"><Lock size={18}/><span>EDITING</span><strong className="top-name">{isSignedIn?'OWNER ONLY':'OWNER ONLY'}</strong></div>
    </section>
    <section className="panel">
      <div className="panel-head"><div><div className="eyebrow">THE OFFICIAL LIST</div><h2>Power Rankings</h2></div><button className="icon-btn" onClick={loadPlayers} title="Refresh"><RefreshCw size={18}/></button></div>
      {isSignedIn ? <form className="add-row" onSubmit={addPlayer}><input value={name} onChange={e=>setName(e.target.value)} placeholder="Add a player to the squad..." maxLength={50}/><button className="add-btn" disabled={!name.trim() || busy}><Plus size={18}/> Add</button></form> : <div className="view-only"><Lock size={15}/> Public view — sign in as the owner to edit scores or players.</div>}
      <div className="search"><Search size={17}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search players..."/></div>
      <div className="list-head"><span>RANK / PLAYER</span><span>POINTS</span><span>{isSignedIn?'EDIT':' '}</span></div>
      <div className="rank-list">
        {filtered.map(p => {
          const rank = sorted.findIndex(x=>x.id===p.id)+1;
          return <article className={`player ${rank<=3?'podium':''}`} key={p.id}>
            <div className={`rank ${rank===1?'gold':rank===2?'silver':rank===3?'bronze':''}`}>{String(rank).padStart(2,'0')}</div>
            <div className="player-info"><strong>{p.name}</strong><small>{rank===1?'TOP OF THE LEAGUE':rank===2?'IN PURSUIT':rank===3?'TOP THREE':'ON THE BOARD'}</small></div>
            <div className="score">{p.score>0?'+':''}{p.score}</div>
            {isSignedIn ? <><div className="vote-actions"><button title={`Increase ${p.name}`} onClick={()=>changeScore(p,1)} className="up"><ArrowUp size={17}/></button><button title={`Decrease ${p.name}`} onClick={()=>changeScore(p,-1)} className="down"><ArrowDown size={17}/></button></div><button className="remove" title={`Remove ${p.name}`} onClick={()=>removePlayer(p)}><Trash2 size={14}/></button></> : <div className="guest-lock"><Lock size={14}/></div>}
          </article>;
        })}
        {!filtered.length && <div className="empty">No players found.</div>}
      </div>
      <div className="footnote">Everyone can view the rankings live. Only the owner account can add players, change scores, or remove players.</div>
    </section>
    {(error || notice) && <div className={error?'alert error':'alert success'}>{error || notice}</div>}
    <footer><span>COURT RANKED © 2026</span><span>BUILT FOR THE RUN</span></footer>
  </main>;
}

function SetupScreen() {
  return <main className="setup-wrap"><div className="setup-card"><div className="ball">🏀</div><div className="eyebrow">COURT RANKED</div><h1>One quick setup<br/>before tip-off.</h1><p>Add your Supabase project URL and publishable key to the <code>.env</code> file, then restart the app.</p><ol><li>Create a Supabase project.</li><li>Run <code>supabase/schema.sql</code> in the SQL Editor.</li><li>Copy your Project URL and anon/publishable key into <code>.env</code>.</li></ol><p className="muted">See README.md for the full setup and deployment instructions.</p></div></main>;
}

createRoot(document.getElementById('root')).render(<App />);
