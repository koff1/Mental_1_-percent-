import React,{createContext,useContext,useEffect,useState}from'react';
import{createClient}from'@supabase/supabase-js';

const url=import.meta.env.VITE_SUPABASE_URL;
const key=import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
export const supabase=url&&key?createClient(url,key):null;
const AuthContext=createContext({user:null,loading:true});

export function AuthProvider({children}){
  const [user,setUser]=useState(null);
  const [loading,setLoading]=useState(true);
  useEffect(()=>{
    if(!supabase){setLoading(false);return}
    supabase.auth.getSession().then(({data})=>{setUser(data.session?.user??null);setLoading(false)});
    const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,session)=>{setUser(session?.user??null);setLoading(false)});
    return()=>subscription.unsubscribe();
  },[]);
  return <AuthContext.Provider value={{user,loading}}>{children}</AuthContext.Provider>;
}
export const useAuth=()=>useContext(AuthContext);

export default function AuthGate({children}){
  const {user,loading}=useAuth();
  const [email,setEmail]=useState('');
  const [token,setToken]=useState('');
  const [sent,setSent]=useState(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [notice,setNotice]=useState('');
  async function requestCode(e){
    e.preventDefault();setError('');setNotice('');
    if(!supabase){setError('Configuration Supabase manquante. Vérifie les variables Vercel VITE_SUPABASE_URL et VITE_SUPABASE_PUBLISHABLE_KEY.');return}
    setBusy(true);
    const {error}=await supabase.auth.signInWithOtp({email:email.trim(),options:{shouldCreateUser:true,emailRedirectTo:window.location.origin}});
    setBusy(false);
    if(error){setError(error.message);return}
    setSent(true);setNotice('Vérifie ta boîte mail : utilise le code reçu ou ouvre le lien sécurisé du message.');
  }
  async function verifyCode(e){
    e.preventDefault();setError('');setBusy(true);
    const {error}=await supabase.auth.verifyOtp({email:email.trim(),token:token.trim(),type:'email'});
    setBusy(false);if(error)setError(error.message);
  }
  if(loading)return <div className="authscreen"><div className="authcard"><div className="brandicon"><span>✦</span></div><h1>MENTAL 1%</h1><p>Préparation de ton espace sécurisé…</p></div></div>;
  if(user)return children;
  return <div className="authscreen"><form className="authcard" onSubmit={sent?verifyCode:requestCode}>
    <div className="brandicon"><span>✦</span></div><small>ESPACE PERSONNEL SÉCURISÉ</small><h1>MENTAL <em>1%</em></h1>
    <p>Connecte-toi avec ton adresse e-mail pour retrouver ta progression sur tes appareils.</p>
    <label>Adresse e-mail</label><input type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="toi@exemple.com" disabled={sent}/>
    {sent&&<><label>Code reçu par e-mail</label><input inputMode="numeric" autoComplete="one-time-code" value={token} onChange={e=>setToken(e.target.value)} placeholder="Code à 6 chiffres" maxLength={6}/></>}
    {error&&<p className="autherror">{error}</p>}{notice&&<p className="authnotice">{notice}</p>}
    <button className="primary authsubmit" disabled={busy}>{busy?'Patiente…':sent?'Vérifier le code':'Recevoir mon code'}</button>
    {sent&&<button type="button" className="authback" onClick={()=>{setSent(false);setToken('');setNotice('');setError('')}}>Changer d’adresse e-mail</button>}
    <small className="authfine">Tes données personnelles sont protégées par des règles d’accès individuelles.</small>
  </form></div>;
}
