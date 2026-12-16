import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { createClient } from '@supabase/supabase-js';
import { ArrowDown, ArrowUp, Plus, Search, Trophy, Users, RefreshCw, Wifi, WifiOff, Trash2 } from 'lucide-react';
import './style.css';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase = SUPABASE_URL && SUPABASE_KEY ? createClient(SUPABASE_URL, SUPABASE_KEY) : null;

const initialPlayers = [
  ['Bobby',-1],['Danny',1],['Preston',-1],['Huddy',-1],['Kolt',-1],
  ['Oliver fog',-1],['Josh Rice',-1],['TY',-1],['Teddy',-1],['Cameron',-1],
  ['Joseph',-1],['Brady Santo',-1],['Will tuomy',1],['Jason allen',1],
  ['Aiden Hahn',1],['Joseph Acosta',1],['Will spzonar',1],['Ford',1],
  ['Grant',1],['Brady Oconnor',1]
];

function App() {
  const [players, setPlayers] = useState([]);
  const [name, setName] = useState('');
  const [search, setSearch] = useState('');
  const [busy, setBusy] = useState(false);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadPlayers = useCallback(async () => {
    if (!supabase) return;
    setBusy(true);
    const { data, error } = await supabase.from('players').select('id,name,score,created_at').order('score', { ascending:false }).order('name');
    if (error) setError(error.message);
    else { setPlayers(data || []); setConnected(true); setError(''); }
    setBusy(false);
  }, []);

  useEffect(() => {
    if (!supabase) return;
    loadPlayers();
    const channel = supabase.channel('court-ranked-live')
      .on('postgres_changes', { event:'*', schema:'public', table:'players' }, () => loadPlayers())
      .subscribe(status => setConnected(status === 'SUBSCRIBED'));
    return () => { supabase.removeChannel(channel); };
  }, [loadPlayers]);

  const sorted = useMemo(() => [...players].sort((a,b) => b.score-a.score || a.name.localeCompare(b.name)), [players]);
  const filtered = sorted.filter(p => p.name.toLowerCase().includes(search.toLowerCase()));

  async function addPlayer(e) {
    e.preventDefault();
    const clean = name.trim();
    if (!clean || !supabase) return;
    setBusy(true); setError(''); setNotice('');
    const { error } = await supabase.from('players').insert({ name:clean, score:0 });
    if (error) setError(error.message);
    else { setName(''); setNotice(`${clean} added to the leaderboard.`); await loadPlayers(); }
    setBusy(false);
  }

  async function vote(id, direction) {
    if (!supabase) return;
    setError(''); setNotice('');
    const { error } = await supabase.rpc('vote_player', { player_id:id, vote_delta:direction });
    if (error) setError(error.message);
    else await loadPlayers();
  }

  async function removePlayer(player) {
    if (!supabase || !window.confirm(`Remove ${player.name} from the leaderboard?`)) return;
    const { error } = await supabase.from('players').delete().eq('id', player.id);
    if (error) setError(error.message); else await loadPlayers();
  }

  if (!supabase) return <SetupScreen />;

  return <main className="shell">
    <header className="topbar">
      <div className="brand"><div className="ball">🏀</div><div><div className="brand-title">COURT RANKED</div><div className="brand-sub">BASKETBALL POWER RANKINGS</div></div></div>
      <div className={`connection ${connected?'online':''}`}><span className="dot"/>{connected?'LIVE':'CONNECTING'}</div>
    </header>
    <section className="hero">
      <div><div className="eyebrow">THE COURT DOESN'T LIE</div><h1>Who's running<br/><em>the court?</em></h1><p>Rank your crew. Settle the debate. Every vote moves the board.</p></div>
      <div className="hero-icon"><Trophy size={58}/></div>
    </section>
    <section className="stats">
      <div className="stat"><Users size={18}/><span>PLAYERS</span><strong>{players.length}</strong></div>
      <div className="stat"><Trophy size={18}/><span>TOP SPOT</span><strong className="top-name">{sorted[0]?.name || '—'}</strong></div>
      <div className="stat"><Wifi size={18}/><span>VOTING</span><strong className="top-name">UNLIMITED</strong></div>
    </section>
    <section className="panel">
      <div className="panel-head"><div><div className="eyebrow">THE OFFICIAL LIST</div><h2>Power Rankings</h2></div><button className="icon-btn" onClick={loadPlayers} title="Refresh"><RefreshCw size={18}/></button></div>
      <form className="add-row" onSubmit={addPlayer}><input value={name} onChange={e=>setName(e.target.value)} placeholder="Add a player to the squad..." maxLength={50}/><button className="add-btn" disabled={!name.trim() || busy}><Plus size={18}/> Add</button></form>
      <div className="search"><Search size={17}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search players..."/></div>
      <div className="list-head"><span>RANK / PLAYER</span><span>POINTS</span><span>VOTE</span></div>
      <div className="rank-list">
        {filtered.map((p,i) => {
          const rank = sorted.findIndex(x=>x.id===p.id)+1;
          return <article className={`player ${rank<=3?'podium':''}`} key={p.id}>
            <div className={`rank ${rank===1?'gold':rank===2?'silver':rank===3?'bronze':''}`}>{String(rank).padStart(2,'0')}</div>
            <div className="player-info"><strong>{p.name}</strong><small>{rank===1?'TOP OF THE LEAGUE':rank===2?'IN PURSUIT':rank===3?'TOP THREE':'ON THE BOARD'}</small></div>
            <div className="score">{p.score>0?'+':''}{p.score}</div>
            <div className="vote-actions"><button title={`Vote ${p.name} up`} onClick={()=>vote(p.id,1)} className="up"><ArrowUp size={17}/></button><button title={`Vote ${p.name} down`} onClick={()=>vote(p.id,-1)} className="down"><ArrowDown size={17}/></button></div>
            <button className="remove" title={`Remove ${p.name}`} onClick={()=>removePlayer(p)}><Trash2 size={14}/></button>
          </article>;
        })}
        {!filtered.length && <div className="empty">No players found. Add someone to get the rankings started.</div>}
      </div>
      <div className="footnote">Tap ▲ or ▼ as often as you want. Each tap changes the score by one point. Everyone sees updates live.</div>
    </section>
    {(error || notice) && <div className={error?'alert error':'alert success'}>{error || notice}</div>}
    <footer><span>COURT RANKED © 2026</span><span>BUILT FOR THE RUN</span></footer>
  </main>;
}

function SetupScreen() {
  return <main className="setup-wrap"><div className="setup-card"><div className="ball">🏀</div><div className="eyebrow">COURT RANKED</div><h1>One quick setup<br/>before tip-off.</h1><p>Add your Supabase project URL and publishable key to the <code>.env</code> file, then restart the app.</p><ol><li>Create a Supabase project.</li><li>Run <code>supabase/schema.sql</code> in the SQL Editor.</li><li>Copy your Project URL and anon/publishable key into <code>.env</code>.</li></ol><p className="muted">See README.md for the full setup and deployment instructions.</p></div></main>;
}

createRoot(document.getElementById('root')).render(<App />);
