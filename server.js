const express = require('express');
const crypto = require('crypto');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(__dirname));

// Internal State Databases
let servers = {};
let webhooks = {};
let messages = {};
let verificationCodes = {};

// Root Admin Config (Protected)
const ADMIN_EMAIL = "robyjordan621@gmail.com";
const ADMIN_NAME = "jordan";

// Initialize Operations Command Center Room
const OPS_SERVER_ID = 'srv_ops_room';
const LEADS_CHANNEL_ID = 'ch_incoming_leads';
servers[OPS_SERVER_ID] = { name: "Operations HQ", channels: { [LEADS_CHANNEL_ID]: "incoming-leads" } };
messages[LEADS_CHANNEL_ID] = [
    { username: "System Core", avatar: "💼", content: "Secure Manager Panel authenticated. Ready for data intake streams.", timestamp: "System" }
];

// Initialize Internal Lead Webhook
const leadWebhookToken = 'secure_lead_dispatch_token';
webhooks[leadWebhookToken] = { name: "Lead Intake System", avatar: "📊", channelId: LEADS_CHANNEL_ID };

// API Route: Handle Manager Email Verification Code Request
app.post('/api/auth/verify-request', (req, res) => {
    const { email, name } = req.body;
    if (!email || !name) return res.status(400).json({ error: 'Identity parameters required.' });

    // Enforce administrative gateway rules natively
    if (email.toLowerCase().trim() === ADMIN_EMAIL && name.toLowerCase().trim() === ADMIN_NAME) {
        // Generate secure 6-digit numeric verification string
        const code = Math.floor(100000 + Math.random() * 900000).toString();
        verificationCodes[email.toLowerCase().trim()] = code;

        // Terminal Log representing outgoing corporate transactional email dispatch
        console.log(`\n======================================================`);
        console.log(`✉️  EMAIL SENT TO: ${email}`);
        console.log(`🔒 SECURE VERIFICATION CODE: ${code}`);
        console.log(`======================================================\n`);

        return res.json({ success: true, message: 'Verification code dispatched to terminal log successfully.' });
    }
    
    return res.status(401).json({ error: 'Access Denied: Administrative footprint match failure.' });
});

// API Route: Handle Manager Verification Challenge
app.post('/api/auth/verify-confirm', (req, res) => {
    const { email, code } = req.body;
    const activeEmail = email.toLowerCase().trim();

    if (verificationCodes[activeEmail] && verificationCodes[activeEmail] === code.trim()) {
        delete verificationCodes[activeEmail]; // Clear token after consumption
        return res.json({ success: true, redirect: 'manager-authenticated' });
    }
    return res.status(401).json({ error: 'Invalid challenge verification code sequence.' });
});

// API Route: Client Account Generation + Intake Message Webhook Flow
app.post('/api/auth/register-client', async (req, res) => {
    const { name, email, message } = req.body;
    if (!name || !email) return res.status(400).json({ error: 'Client identification data required.' });

    try {
        // Fire data payload directly into internal operations channel via webhooks
        await fetch(`http://localhost:${PORT}/api/incoming/${leadWebhookToken}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                username: "New Account Alert",
                avatar: "👤",
                content: `**New Client Registration Committed**\n**Name:** ${name}\n**Email:** ${email}\n**Accompanying Message:** ${message || '*None provided*'}`
            })
        });
        res.json({ success: true });
    } catch (e) {
        res.status(500).json({ error: 'Webhook integration dispatch timeout.' });
    }
});

// Structural UI APIs (Only queryable inside panel environments)
app.get('/api/data', (req, res) => { res.json({ servers, messages, webhooks }); });

app.post('/api/servers', (req, res) => {
    const { name } = req.body;
    const id = 'srv_' + crypto.randomBytes(4).toString('hex');
    const chId = 'ch_' + crypto.randomBytes(4).toString('hex');
    servers[id] = { name, channels: { [chId]: "general" } };
    messages[chId] = [];
    res.json({ id, name, defaultChannel: chId });
});

app.post('/api/channels', (req, res) => {
    const { serverId, name } = req.body;
    const id = 'ch_' + crypto.randomBytes(4).toString('hex');
    servers[serverId].channels[id] = name.toLowerCase().replace(/\s+/g, '-');
    messages[id] = [];
    res.json({ id, name });
});

app.post('/api/webhooks', (req, res) => {
    const { channelId, name, avatar } = req.body;
    const token = crypto.randomBytes(16).toString('hex');
    webhooks[token] = { name: name || "Webhook Link", avatar: avatar || "🔌", channelId };
    res.json({ webhookUrl: `http://localhost:${PORT}/api/incoming/${token}` });
});

app.post('/api/incoming/:token', (req, res) => {
    const { token } = req.params;
    const config = webhooks[token];
    if (!config) return res.status(404).json({ error: 'Invalid token signature' });

    const { username, content, avatar } = req.body;
    if (!content) return res.status(400).json({ error: 'Missing content sequence' });

    messages[config.channelId].push({
        username: username || config.name,
        avatar: avatar || config.avatar,
        content: content,
        timestamp: new Date().toLocaleTimeString()
    });
    res.json({ success: true });
});

server.listen(PORT, () => console.log(`Enterprise System running natively on port ${PORT}`));