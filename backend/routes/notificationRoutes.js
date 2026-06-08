const express = require('express');
const webpush = require('web-push');
const User = require('../models/User');
const { authMiddleware } = require('../middleware/authMiddleware');
const router = express.Router();
const { encryptPayload } = require('../utility/encrypt');

const sendEncrypted = (res, data) => res.json({ encryptedData: encryptPayload(data) });

const vapidKeys = {
    publicKey: 'BBC1Xohv1pFIpNK_9PGHOJrR9_eR68Yfat1jM-hxBxCcUYJA_Yw4w-8VdbGiBG39VoWMgl47Sit3T4Ig4ivZS1Q',
    privateKey: 'VGDcKJzahC4KyFYFCQOCfflwjR5V24DgVBPkaJv0_yw'
};

webpush.setVapidDetails(
  'mailto:test@example.com',
  vapidKeys.publicKey,
  vapidKeys.privateKey
);

router.post('/subscribe', authMiddleware, async (req,res) => {
    try{
        const { subscription } = req.body;
        const userId = req.userId;
        
        if (!subscription || !subscription.endpoint || !subscription.keys) {
            return res.status(400).json({ message: 'Invalid subscription object' });
        }

        await User.findByIdAndUpdate(userId, {
            pushSubscription: subscription
        });

        res.status(201);
        sendEncrypted(res, { message: 'Subscription saved successfully' });
    }catch(err){
        console.error('Error saving subscription:', err);
        res.status(500).json({ message: 'Failed to save subscription', error: err.message});
    }
});

router.post('/send-notification/:userId', authMiddleware, async (req,res) =>  {
    try{
        const { title, body, data } = req.body;
        const targetUser = await User.findById(req.params.userId);

        if(!targetUser || !targetUser.pushSubscription){
            return res.status(404).json({ message: 'User not found or no subscription'});
        }

        // Validate subscription object
        if (!targetUser.pushSubscription.endpoint || !targetUser.pushSubscription.keys) {
            return res.status(400).json({ message: 'Invalid subscription object' });
        }

        const payload = JSON.stringify({
            title,
            body,
            data: data || {}
        });

        webpush.sendNotification(sub, payload).catch(err => {
    console.log("FCM RESPONSE BODY:", err.body);
});


        await webpush.sendNotification(targetUser.pushSubscription, payload);
        res.status(200);
        sendEncrypted(res, { message: 'Notification sent successfully'});
    } catch(err) {
        console.error('Error sending notification:', err);
        res.status(500).json({ message: "Failed to send notification", error: err.message});
    }
});

router.get('/vapid-public-key', (req,res) => {
    sendEncrypted(res, { publicKey: vapidKeys.publicKey });
});

// Add endpoint to remove subscription
router.delete('/subscribe', authMiddleware, async (req, res) => {
    try {
        const userId = req.userId;
        await User.findByIdAndUpdate(userId, { $unset: { pushSubscription: 1 } });
        res.status(200);
        sendEncrypted(res, { message: 'Subscription removed successfully' });
    } catch (err) {
        console.error('Error removing subscription:', err);
        res.status(500).json({ message: 'Failed to remove subscription', error: err.message });
    }
});

module.exports = router;