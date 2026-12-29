
const crypto = require('crypto');

const hashCustomerEmail = (email) => {
    if (!process.env.JWT_SECRET) {
        throw new Error('JWT_SECRET is not configured.');
    }

    const normalizedEmail = email.toLowerCase().trim();

    const hashingKey = crypto
        .createHash('sha256')
        .update(`ELAN-DELETED-CUSTOMER:${process.env.JWT_SECRET}`)
        .digest();

    return crypto
        .createHmac('sha256', hashingKey)
        .update(normalizedEmail)
        .digest('hex');
};

module.exports = {
    hashCustomerEmail
};
