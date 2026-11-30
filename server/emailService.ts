export interface EmailPayload {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

export interface EmailResult {
  success: boolean;
  messageId?: string;
  error?: string;
  deliveredTo?: string;
  note?: string;
}

export async function sendNotificationEmail(payload: EmailPayload): Promise<EmailResult> {
  const resendApiKey = process.env.RESEND_API_KEY ? process.env.RESEND_API_KEY.trim() : undefined;
  const brevoApiKey = process.env.BREVO_API_KEY ? process.env.BREVO_API_KEY.trim() : undefined;

  // 1. PRIORITÉ 1 : API HTTPS (Port 443) via Brevo
  // Idéal pour Render Free Tier car permet d'envoyer vers TOUTES les adresses du monde (300/jour)
  if (brevoApiKey) {
    console.log(`[Email Service] Envoi via API HTTPS Brevo (Port 443) vers ${payload.to} | Sujet: "${payload.subject}"`);
    try {
      const senderName = process.env.BREVO_SENDER_NAME ? process.env.BREVO_SENDER_NAME.trim() : 'Dz-Fleet AI';
      const senderEmail = process.env.BREVO_SENDER_EMAIL 
        ? process.env.BREVO_SENDER_EMAIL.trim() 
        : (process.env.SMTP_USER ? process.env.SMTP_USER.trim() : 'dzfleetai@gmail.com');

      const resp = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          'api-key': brevoApiKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          sender: { name: senderName, email: senderEmail },
          to: [{ email: payload.to }],
          subject: payload.subject,
          htmlContent: payload.html,
        }),
      });

      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.message || JSON.stringify(data));
      }

      console.log(`[Email Service] Email délivré avec succès via Brevo API (ID: ${data.messageId}) vers ${payload.to}`);
      return { success: true, messageId: data.messageId, deliveredTo: payload.to };
    } catch (err: any) {
      console.error(`[Email Service] Erreur API Brevo vers ${payload.to} :`, err.message);
      return { success: false, error: err.message };
    }
  }

  // 2. PRIORITÉ 2 : API HTTPS (Port 443) via Resend
  if (resendApiKey) {
    console.log(`[Email Service] Envoi via API HTTPS Resend (Port 443) vers ${payload.to} | Sujet: "${payload.subject}"`);
    try {
      const from = process.env.RESEND_FROM ? process.env.RESEND_FROM.trim() : 'Dz-Fleet AI <onboarding@resend.dev>';
      const resp = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${resendApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from,
          to: [payload.to],
          subject: payload.subject,
          html: payload.html,
          text: payload.text || payload.html.replace(/<[^>]*>/g, ''),
        }),
      });

      const data = await resp.json();
      if (!resp.ok) {
        const errorMsg = data.message || JSON.stringify(data);
        
        // Gestion intelligente de la sandbox Resend (si l'utilisateur s'est inscrit avec son adresse perso comme az2innov@gmail.com)
        const match = errorMsg.match(/You can only send testing emails to your own email address \(([^)]+)\)/i);
        if (match && match[1]) {
          const ownerEmail = match[1].trim();
          console.warn(`[Email Service] Restriction Resend Sandbox détectée : réexpédition automatique vers le compte propriétaire autorisé (${ownerEmail})`);
          
          const retryResp = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${resendApiKey}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              from,
              to: [ownerEmail],
              subject: payload.subject,
              html: `
                <div style="background-color: #ecfdf5; border: 1px solid #059669; padding: 14px; border-radius: 10px; margin-bottom: 20px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 13px; color: #065f46;">
                  <strong>Dz-Fleet AI — Redirection Sandbox Resend :</strong><br/>
                  Cet e-mail de sécurité A2F était initialement destiné à <code>${payload.to}</code>.<br/>
                  Conformément au mode test de votre compte Resend, il a été délivré avec succès sur votre adresse propriétaire <strong>${ownerEmail}</strong>.
                </div>
                ${payload.html}
              `,
              text: payload.text || payload.html.replace(/<[^>]*>/g, ''),
            }),
          });

          const retryData = await retryResp.json();
          if (retryResp.ok) {
            console.log(`[Email Service] Email délivré avec succès sur l'adresse propriétaire ${ownerEmail} (ID: ${retryData.id})`);
            return {
              success: true,
              messageId: retryData.id,
              deliveredTo: ownerEmail,
              note: `Code A2F expédié avec succès à votre adresse Resend : ${ownerEmail}`,
            };
          }
        }
        throw new Error(errorMsg);
      }

      console.log(`[Email Service] Email délivré avec succès via Resend API (ID: ${data.id}) vers ${payload.to}`);
      return { success: true, messageId: data.id, deliveredTo: payload.to };
    } catch (err: any) {
      console.error(`[Email Service] Erreur API Resend vers ${payload.to} :`, err.message);
      return { success: false, error: err.message };
    }
  }

  // 3. PRIORITÉ 3 : SMTP Standard (Nodemailer - Port 465 / 587 / 2525)
  // Idéal en local ou sur un serveur VPS / plan payant Render avec ports SMTP ouverts
  const host = (process.env.SMTP_HOST || 'sandbox.smtp.mailtrap.io').trim();
  const port = Number(process.env.SMTP_PORT) || 2525;
  const user = process.env.SMTP_USER ? process.env.SMTP_USER.trim() : undefined;
  const pass = process.env.SMTP_PASS ? process.env.SMTP_PASS.replace(/\s+/g, '') : undefined;
  let from = (process.env.SMTP_FROM || 'Dz-Fleet AI <notifications@dzfleet.dz>').trim();

  // Nettoyage des guillemets englobants si configurés dans les variables d'environnement
  if ((from.startsWith('"') && from.endsWith('"') && !from.slice(1, -1).includes('"')) ||
      (from.startsWith("'") && from.endsWith("'"))) {
    from = from.slice(1, -1).trim();
  }

  console.log(`[Email Service] Préparation d'envoi SMTP vers ${payload.to} | Sujet: "${payload.subject}" | SMTP: ${host}:${port} | User: ${user || 'non défini'}`);

  if (!user || !pass) {
    console.log('[Email Service] Identifiants SMTP non définis. Simulation de l\'envoi (succès virtuel pour Dev) :');
    console.log(`[Email Contenu] : ${payload.subject}`);
    return {
      success: true,
      messageId: `simulated-${Date.now()}`,
    };
  }

  try {
    // Dynamic import to support optional nodemailer dependency
    const nodemailer = await import('nodemailer');

    const isGmail = host.toLowerCase().includes('gmail.com') || (user && user.toLowerCase().includes('@gmail.com'));
    
    // Configuration optimisée : service: 'gmail' gère nativement TLS et pooling pour Google Workspace / Gmail
    const transportConfig: any = isGmail
      ? {
          service: 'gmail',
          auth: { user, pass },
          connectionTimeout: 10000,
          greetingTimeout: 10000,
          socketTimeout: 12000,
        }
      : {
          host,
          port,
          secure: process.env.SMTP_SECURE === 'true' || port === 465,
          auth: { user, pass },
          connectionTimeout: 10000,
          greetingTimeout: 10000,
          socketTimeout: 12000,
        };

    const transporter = nodemailer.default.createTransport(transportConfig);

    const info = await transporter.sendMail({
      from,
      to: payload.to,
      subject: payload.subject,
      text: payload.text || payload.html.replace(/<[^>]*>/g, ''),
      html: payload.html,
    });

    console.log(`[Email Service] Email délivré avec succès vers ${payload.to} (ID: ${info.messageId})`);
    return { success: true, messageId: info.messageId };
  } catch (err: any) {
    console.error(`[Email Service] Erreur lors de l'envoi SMTP vers ${payload.to} :`, err.message);
    return { success: false, error: err.message };
  }
}
