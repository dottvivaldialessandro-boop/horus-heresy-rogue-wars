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

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'GEMINI_API_KEY mancante su Vercel.' });
  }

  try {
    const { task = 'generic', prompt = '', context = {} } = req.body || {};

    const userPrompt = `
COMPITO: ${task}
CONTESTO CAMPAGNA (JSON):
${JSON.stringify(context, null, 2)}

RICHIESTA:
${prompt}
`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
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
        error: data?.error?.message || 'Errore nella chiamata a Gemini API'
      });
    }

    const text =
      data?.candidates?.[0]?.content?.parts?.map((p) => p.text).join('') || '';

    return res.status(200).json({ text: text.trim() });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Errore interno server' });
  }
}
