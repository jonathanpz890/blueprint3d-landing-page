import { adminFetch } from '../../utils/adminFetch';
import { useEffect, useEffectEvent, useState } from 'react';
import { Alert, Box, Button, Card, Typography } from '@mui/material';
import { API_BASE } from '../../utils/api';
import { useLanguage } from '../../context/LanguageContext';
interface Inquiry {id:string;material?:string;productSlug:string;productNameEn:string;productNameHe:string;name:string;email:string;phone:string;notes:string;createdAt:string;configuration:{optionId:string;label:string;color:string;filamentNameEn?:string;filamentNameHe?:string;materials?:string[]}[]}
export function ProductInquiries() {
  const { language } = useLanguage(); const he = language === 'he';
  const [items,setItems] = useState<Inquiry[]>([]); const [error,setError]=useState(''); const [loading,setLoading]=useState(false);
  async function refresh(signal?:AbortSignal) {
    setLoading(true);setError('');
    try {const res=await adminFetch(`${API_BASE}/product-inquiries`,{headers:{Authorization:`Bearer ${localStorage.getItem('admin_session_token')||''}`},signal});if(!res.ok)throw new Error();const json=await res.json();setItems(json.data||[]);}
    catch{if(!signal?.aborted)setError(he?'לא ניתן לטעון בקשות':'Unable to load product requests');}
    finally{if(!signal?.aborted)setLoading(false);}
  }
  const refreshInitial = useEffectEvent(refresh);
  useEffect(()=>{const controller=new AbortController();
    // The initial request reports its pending state to the dashboard.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refreshInitial(controller.signal);
    return()=>controller.abort();},[]);
  return <Box sx={{mt:3}}><Box sx={{display:'flex',justifyContent:'space-between',mb:2}}><Typography variant="h6">{he?'בקשות למוצרים':'Product requests'}</Typography><Button onClick={()=>void refresh()} disabled={loading}>{he?'רענון':'Refresh'}</Button></Box>{error&&<Alert severity="error">{error}</Alert>}{loading&&<Typography role="status">{he?'טוען…':'Loading…'}</Typography>}{!loading&&!error&&!items.length&&<Typography color="text.secondary">{he?'אין בקשות עדיין':'No requests yet.'}</Typography>}{items.map(r=><Card key={r.id} sx={{p:2,mb:2}}><Typography sx={{fontWeight:"bold"}}>{he?r.productNameHe:r.productNameEn} · {r.name}</Typography><Typography variant="body2">{r.email} {r.phone&&`· ${r.phone}`} {r.material&&`· ${r.material}`}</Typography><Typography variant="caption" color="text.secondary">{new Date(r.createdAt).toLocaleString(he?'he-IL':'en-US')} · #{r.id.slice(-8)}</Typography><Box sx={{my:1}}>{r.configuration.map(c=><Typography variant="body2" key={c.optionId}>{c.label}: {he?c.filamentNameHe:c.filamentNameEn} <span dir="ltr">{c.color} {c.materials?.join(' / ')}</span></Typography>)}</Box>{r.notes&&<Typography variant="body2" sx={{whiteSpace:'pre-wrap'}}>{r.notes}</Typography>}</Card>)}</Box>;
}
