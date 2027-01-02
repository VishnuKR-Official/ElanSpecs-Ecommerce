const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_APP_PASSWORD
    }
});

const sendEmail = async ({ to, subject, text, html }) => {
    return await transporter.sendMail({
        from: `"ELAN Eyewear" <${process.env.EMAIL_USER}>`,
        to,
        subject,
        text,
        html
    });
};

const sendOtpEmail = async ({
    to,
    subject,
    heading,
    description,
    otp,
    expiryMinutes = 10,
    footerNote
}) => {
    return await sendEmail({
        to,
        subject,
        text: `${description} ${otp}. It expires in ${expiryMinutes} minutes. ${footerNote}`,
        html: `
            <h2>${heading}</h2>
            <p>${description}</p>
            <h1>${otp}</h1>
            <p>This code expires in ${expiryMinutes} minutes.</p>
            <p>${footerNote}</p>
        `
    });
};

module.exports = {
    sendEmail,
    sendOtpEmail
};
