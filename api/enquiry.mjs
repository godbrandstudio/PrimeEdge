import { services } from '../src/content.js';

const categories = new Map(services.map(service => [service.id, service.name]));
categories.set('other', 'Something else');

export async function handleEnquiry(req, res, env = process.env, deliver = fetch) {
  function respond(code, message) {
    res.writeHead(code, { 'Content-Type': req.headers.accept?.includes('application/json') ? 'application/json' : 'text/plain; charset=utf-8', 'Cache-Control':'no-store' });
    res.end(req.headers.accept?.includes('application/json') ? JSON.stringify({message}) : message);
  }
  if (req.method !== 'POST') return respond(405, 'Please use the enquiry form.');
  if (!req.headers['content-type']?.startsWith('application/x-www-form-urlencoded')) return respond(415, 'Unsupported form format.');
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 95000) return respond(413, 'Please shorten your enquiry.');
    chunks.push(chunk);
  }
  const params = new URLSearchParams(Buffer.concat(chunks).toString());
  const fields = {};
  for (const [key, maximum] of Object.entries({name:120,email:254,phone:40,location:180,type:40,message:5000})) {
    const value = (params.get(key) || '').trim();
    if ((!value && key !== 'phone') || value.length > maximum) return respond(422, 'Please check the enquiry details.');
    fields[key] = value;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email) || !categories.has(fields.type)) return respond(422,'Please check the email address and enquiry type.');
  const failure = 'Your enquiry didn’t go through. Please try sending it again.';
  if (!env.RESEND_API_KEY || !env.ENQUIRY_FROM || !env.ENQUIRY_TO) return respond(503,failure);
  try {
    const receipt = await deliver('https://api.resend.com/emails', {
      method:'POST', signal:AbortSignal.timeout(12000),
      headers:{Authorization:'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json'},
      body:JSON.stringify({from:env.ENQUIRY_FROM,to:[env.ENQUIRY_TO],reply_to:fields.email,
        subject:'PrimeEdge enquiry — '+categories.get(fields.type),
        text:[fields.name,fields.email,fields.phone,fields.location,categories.get(fields.type),'',fields.message].join('\n')})
    });
    if (!receipt.ok) return respond(502,failure);
    respond(200,'Thank you for telling us about your project. We’ve received your enquiry and will respond within 24 hours.');
  } catch {respond(502,failure);}
}