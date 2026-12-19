import {useEffect,useRef,useState} from 'react';
import {supabase,getCurrentUserProfile,loadCampaignFromSupabase,syncCampaignToSupabase} from './supabaseClient';

export function useCampaign(initial,migrate,key,resetSession){
  const [data,render]=useState(initial);
  const [session,setSession]=useState(null);
  const [state,status]=useState(supabase?'Caricamento':'Locale');
  const [recovery,recover]=useState(false);
  const live=useRef(data), confirmed=useRef(null), actor=useRef(null), busy=useRef(false), epoch=useRef(0);
  const [failed,setFailed]=useState(null);
  const identity=profile=>{actor.current=profile;setSession(profile)};
  const apply=value=>{live.current=value;render(value)};
  async function load(){
    const token=++epoch.current;
    status('Caricamento');
    identity(null);
    try{
      const [profile,raw]=await Promise.all([getCurrentUserProfile(),loadCampaignFromSupabase()]);
      if(token!==epoch.current)return;
      const next=migrate(raw);
      confirmed.current=next;
      apply(next);
      identity(profile);
      setFailed(null);
      status('Sincronizzato');
    }catch(error){
      if(token===epoch.current)status('Errore di lettura · '+error.message);
    }
  }
  useEffect(()=>{
    if(!supabase)return;
    load();
    let account;
    const {data:{subscription}}=supabase.auth.onAuthStateChange((event,auth)=>{
      const next=auth?.user?.id;
      const previous=account || actor.current?.userId;
      account=next;
      // Retire outstanding callbacks and discard all form state across account boundaries.
      if(event==='SIGNED_OUT' || (previous && next && previous!==next)){
        epoch.current++;
        actor.current=null;
        resetSession();
        return;
      }
      if(event==='PASSWORD_RECOVERY')recover(true);

    });
    const warn=e=>{if(busy.current || live.current!==confirmed.current && actor.current){e.preventDefault();e.returnValue=''}};
    window.addEventListener('beforeunload',warn);
    return ()=>{epoch.current++;subscription.unsubscribe();window.removeEventListener('beforeunload',warn)};
  },[]);
  async function save(change,force=false,retry=false){
    if(!actor.current || actor.current.userId!==session?.userId || busy.current || (failed&&!retry))return false;
    const next=typeof change==='function'?change(live.current):change;
    const claim=actor.current.role==='player' && !actor.current.dynastyId ?
      next.dynasties.find(d=>!live.current.dynasties.some(old=>old.id===d.id))?.id || null:null;
    if(!supabase){
      apply(next);
      if(claim)identity({...actor.current,dynastyId:claim});
      try{localStorage.setItem(key,JSON.stringify(next));status('Locale')}catch{status('Quota esaurita · esportare il backup');return false}
      return true;
    }
    const token=epoch.current;
    busy.current=true;
    status('Salvataggio');
    apply(next);
    try{
      const result=await syncCampaignToSupabase(confirmed.current,next,claim,force);
      if(token!==epoch.current)return false;
      confirmed.current=result;
      apply(result);
      if(claim)identity({...actor.current,dynastyId:claim});
      status('Sincronizzato');
      return true;
    }catch(err){
      if(token===epoch.current){
        setFailed({next,force,conflict:err.message.includes('RW_CONFLICT')});
        status(err.message.includes('RW_CONFLICT')?'Conflitto · versione locale non salvata':'Non salvato · '+err.message);
      }
      return false;
    }finally{busy.current=false}
  }
  return {data,setData:save,retrySave:()=>failed&&!failed.conflict&&save(failed.next,failed.force,true),session,state,failed,recovery,recover,load,
    login:profile=>supabase?load():identity(profile),logout:()=>identity(null)};
}
