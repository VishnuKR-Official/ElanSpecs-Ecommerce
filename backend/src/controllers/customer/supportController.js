const {
    createSupportThread,
    getSupportThreadsByEmail
} = require('../../services/shared/inboxService');

const submitSupportRequest = async (req, res) => {
    try {
        const ticket = await createSupportThread({
            fullName: req.body.fullName,
            email: req.body.email,
            reason: req.body.reason,
            priority: req.body.priority,
            message: req.body.message
        });

        return res.status(201).json({
            success: true,
            message: 'Your support request has been submitted. Our team will review it shortly.',
            data: ticket
        });
    } catch (error) {
        console.error('SUBMIT SUPPORT REQUEST ERROR:', error.message);

        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.statusCode
                ? error.message
                : 'Unable to submit your support request. Please try again.'
        });
    }
};

const getResolvedIssues = async (req, res) => {
    try {
        const email = typeof req.query.email === 'string'
            ? req.query.email.trim()
            : '';

        if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            return res.status(400).json({
                success: false,
                message: 'Please enter a valid email address.'
            });
        }

        const threads = await getSupportThreadsByEmail(email);

        return res.status(200).json({
            success: true,
            data: threads
        });
    } catch (error) {
        console.error('GET RESOLVED SUPPORT ISSUES ERROR:', error.message);

        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.statusCode
                ? error.message
                : 'Unable to retrieve resolved issues. Please try again.'
        });
    }
};

module.exports = {
    submitSupportRequest,
    getResolvedIssues
};
