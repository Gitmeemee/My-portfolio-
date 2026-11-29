import { getPublicData } from '@/lib/repository';
import { contactSchema } from '@/lib/validation';
import { rateLimit } from '@/lib/rate-limit';
import { failure, HttpError, json, readJson, sameOrigin } from '@/lib/http';
export async function POST(request: Request) {
  try {
    sameOrigin(request); await rateLimit(request, 'contact', 5, 15 * 60 * 1000);
    const body = contactSchema.parse(await readJson(request, 16000));
    if (body.website || (body.startedAt && (Date.now() - body.startedAt < 2000 || body.startedAt > Date.now()))) throw new HttpError(400, 'Please use the email or WhatsApp link to get in touch.');
    const { profile } = await getPublicData();
    if (process.env.RESEND_API_KEY && process.env.CONTACT_FROM_EMAIL) {
      const sent = await fetch('https://api.resend.com/emails', {
        method: 'POST', headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from: process.env.CONTACT_FROM_EMAIL, to: [profile.email], reply_to: body.email, subject: `Portfolio enquiry: ${body.subject}`, text: `From: ${body.name} <${body.email}>\n\n${body.message}` })
      });
      if (!sent.ok) throw new HttpError(502, 'Your message could not be sent. Please use the email or WhatsApp link.');
      return json({ ok: true, message: 'Your message has been sent. Thank you for getting in touch.' });
    }
    const mailTo = `mailto:${profile.email}?subject=${encodeURIComponent(body.subject)}&body=${encodeURIComponent(`Hello Utibe,\n\n${body.message}\n\n${body.name}\n${body.email}`)}`;
    return json({ ok: true, message: 'Your message is ready. Open your email app below to send it.', mailTo });
  } catch (error) { return failure(error); }
}
