export interface EmailPayload {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

export async function sendNotificationEmail(payload: EmailPayload): Promise<{ success: boolean; messageId?: string; error?: string }> {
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

  console.log(`[Email Service] Préparation d'envoi vers ${payload.to} | Sujet: "${payload.subject}" | SMTP: ${host}:${port} | User: ${user || 'non défini'}`);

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
          connectionTimeout: 15000,
          greetingTimeout: 15000,
          socketTimeout: 20000,
        }
      : {
          host,
          port,
          secure: process.env.SMTP_SECURE === 'true' || port === 465,
          auth: { user, pass },
          connectionTimeout: 15000,
          greetingTimeout: 15000,
          socketTimeout: 20000,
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
