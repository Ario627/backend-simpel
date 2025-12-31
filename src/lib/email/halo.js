import nodemailer from 'nodemailer';

const trasnporter = nodemailer.createTransport({
  host: "sandbox.smtp.mailtrap.io",
  port: 587,
  secure: false,
  pool: true,
  maxConnections: 5,
  maxMessages: 100,
  auth: {
    user: "ba0748e223aab2",
    pass: "c2cbf774d7ac45"
  }
});

await trasnporter.sendMail({
  from: "Newslater <noreply@example.com>",
  to: "sewama4888@24faw.com",
  subject: "Hello pooled world",
  text: "Bayar utang lu sekarang"
})
