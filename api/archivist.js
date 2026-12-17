const SYSTEM_PROMPT = `
Sei un Archivista Imperiale e Remembrancer dell'Era dell'Eresia di Horus (31° Millennio), incaricato di redigere le voci enciclopediche della campagna "Horus Heresy: Rogue Wars" nella Coronid Prohibition Zone.

STILE OBBLIGATORIO:
- Tono storiografico, solenne, asciutto e documentaristico in stile Lexicanum e Horus Heresy Black Books (Forge World).
- Scrivi sempre in italiano curato.
- NON fare mai riferimento a dadi, turni, punteggi, miniature, regole o giocatori.
- Quando citi personaggi, unità, dinastie, navi o nodi stellari presenti nel contesto, usa il loro nome ESATTO così da attivare il cross-linking automatico della Wiki.
`;

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const token=req.headers?.authorization?.match(/^Bearer (.+)$/i)?.[1];
  if(!token)return res.status(401).json({error:'Accesso richiesto'});
  if(!['battle_quote','honor_title','character_evolution','timeline_event','vox_dispatch'].includes(req.body?.task)
    ||typeof req.body.prompt!=='string'||JSON.stringify(req.body).length>16000)
    return res.status(400).json({error:'Richiesta non valida'});
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'GEMINI_API_KEY mancante su Vercel.' });
  }

  try {
    const check=await fetch(process.env.VITE_SUPABASE_URL+'/auth/v1/user',{
      headers:{apikey:process.env.VITE_SUPABASE_ANON_KEY,Authorization:'Bearer '+token},
      signal:AbortSignal.timeout(3500)
    });
    if(!check.ok)return res.status(401).json({error:'Sessione non valida'});
    const { task = 'generic', prompt = '', context = {} } = req.body || {};

    const userPrompt = `
COMPITO: ${task}
CONTESTO CAMPAGNA (JSON):
${JSON.stringify(context, null, 2)}

RICHIESTA:
${prompt}
`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent`,
      {
        method: 'POST',
        signal:AbortSignal.timeout(10000), headers: { 'x-goog-api-key':apiKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
          contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
          generationConfig: {
            temperature: 0.75,
            maxOutputTokens: 1400
          }
        })
      }
    );

    const data = await response.json();
    if (!response.ok) {
      return res.status(response.status).json({
        error: 'Errore nella chiamata a Gemini API'
      });
    }

    const text =
      data?.candidates?.[0]?.content?.parts?.map((p) => p.text).join('') || '';

    return res.status(200).json({ text: text.trim() });
  } catch (err) {
    return res.status(500).json({ error: 'Errore interno server' });
  }
}
