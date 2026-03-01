const nodemailer = require('nodemailer');

let transporterPromise;

const getTransporter = async () => {
  if (!transporterPromise) {
    transporterPromise = nodemailer.createTestAccount().then((account) => {
      return nodemailer.createTransport({
        host: account.smtp.host,
        port: account.smtp.port,
        secure: account.smtp.secure,
        auth: {
          user: account.user,
          pass: account.pass
        }
      });
    });
  }

  return transporterPromise;
};

const sendVerificationEmail = async (to, firstName, code) => {
  const transporter = await getTransporter();

  const info = await transporter.sendMail({
    from: 'Compliance Onboarding <no-reply@compliance.local>',
    to,
    subject: 'Your Verification Code',
    text: `Hi ${firstName}, your verification code is ${code}. It expires in 15 minutes.`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto;">
        <h2 style="color: #1f2937;">Compliance Account Verification</h2>
        <p>Hi ${firstName},</p>
        <p>Use the verification code below to continue your onboarding:</p>
        <div style="font-size: 30px; font-weight: 700; letter-spacing: 6px; margin: 20px 0; color: #111827;">${code}</div>
        <p>This code expires in <strong>15 minutes</strong>.</p>
        <p>If you did not request this, you can ignore this email.</p>
      </div>
    `
  });

  return {
    messageId: info.messageId,
    previewUrl: nodemailer.getTestMessageUrl(info)
  };
};

module.exports = {
  sendVerificationEmail
};
