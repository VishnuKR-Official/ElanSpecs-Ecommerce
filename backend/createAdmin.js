require('dotenv').config();

const readline = require('readline');
const connectDB = require('./src/01-config/database');
const Admin = require('./src/07-models/Admin');
const { hashPassword } = require('./src/09-utils/password');

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

const ask = (question) => {
    return new Promise((resolve) => {
        rl.question(question, resolve);
    });
};

const askHidden = (question) => {
    return new Promise((resolve) => {
        process.stdout.write(question);

        let value = '';
        const stdin = process.stdin;

        if (!stdin.isTTY || typeof stdin.setRawMode !== 'function') {
            throw new Error('Please run this script in an interactive terminal.');
        }

        stdin.setRawMode(true);
        stdin.resume();
        stdin.setEncoding('utf8');

        const handleInput = (character) => {
            if (character === '\u0003') {
                process.exit(1);
            }

            if (character === '\r' || character === '\n') {
                stdin.setRawMode(false);
                stdin.removeListener('data', handleInput);
                process.stdout.write('\n');
                resolve(value);
                return;
            }

            if (character === '\u007f' || character === '\b') {
                value = value.slice(0, -1);
                return;
            }

            value += character;
        };

        stdin.on('data', handleInput);
    });
};

const createAdmin = async () => {
    try {
        await connectDB();

        const name = (await ask('Admin name: ')).trim();
        const email = (await ask('Admin email: ')).trim().toLowerCase();

        if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            throw new Error('Please enter a valid name and email address.');
        }

        const existingAdmin = await Admin.findOne({ email });

        if (existingAdmin) {
            console.log('An admin account with this email already exists.');
            return;
        }

        const password = await askHidden('Admin password: ');
        const confirmPassword = await askHidden('Confirm password: ');

        if (password.length < 8 || password.length > 128) {
            throw new Error('Password must contain 8–128 characters.');
        }

        if (password !== confirmPassword) {
            throw new Error('Passwords do not match.');
        }

        const securityQuestion = (
            await ask('Security question: ')
        ).trim();

        const securityAnswer = await askHidden('Security answer: ');

        if (!securityQuestion || !securityAnswer.trim()) {
            throw new Error('Security question and answer are required.');
        }

        const passwordHash = await hashPassword(password);
        const securityAnswerHash = await hashPassword(
            securityAnswer.trim().toLowerCase()
        );

        await Admin.create({
            name,
            email,
            passwordHash,
            securityQuestion,
            securityAnswerHash,
            role: 'SUPER_ADMIN',
            status: 'ACTIVE'
        });

        console.log('SUPER_ADMIN account created successfully!');

    } catch (error) {
        console.error('Admin creation failed:', error.message);

    } finally {
        rl.close();
        process.exit();
    }
};

createAdmin();