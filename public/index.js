const functions = require('firebase-functions');
const admin = require('firebase-admin');
const express = require('express');
const crypto = require('crypto');

admin.initializeApp();
const db = admin.firestore();
const app = express();

const APP_SECRET = '6e030884b6dbc88a4edd7ed49ebc9fbb'; // ใส่ App Secret ของคุณที่นี่
const VERIFY_TOKEN = 'chat_app_webhook_12345'; // สร้าง Verify Token ของคุณเอง

// Webhook Verification
app.get('/webhook', (req, res) => {
    let mode = req.query['hub.mode'];
    let token = req.query['hub.verify_token'];
    let challenge = req.query['hub.challenge'];

    if (mode && token) {
        if (mode === 'subscribe' && token === VERIFY_TOKEN) {
            console.log('WEBHOOK_VERIFIED');
            res.status(200).send(challenge);
        } else {
            res.sendStatus(403);
        }
    }
});

// Handle incoming messages
app.post('/webhook', (req, res) => {
    let body = req.body;
    if (body.object === 'page') {
        body.entry.forEach(function(entry) {
            let webhookEvent = entry.messaging[0];
            let senderId = webhookEvent.sender.id;
            let messageText = webhookEvent.message.text;

            if (messageText) {
                const messageRef = db.collection('messages').doc();
                const timestamp = admin.firestore.FieldValue.serverTimestamp();
                messageRef.set({
                    senderId: senderId,
                    message: messageText,
                    timestamp: timestamp
                }).then(() => {
                    console.log('Message saved to Firestore:', messageText);
                }).catch(error => {
                    console.error('Error saving message:', error);
                });
            }
        });
        res.status(200).send('EVENT_RECEIVED');
    } else {
        res.sendStatus(404);
    }
});

exports.webhook = functions.https.onRequest(app);