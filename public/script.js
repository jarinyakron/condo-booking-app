// ฟังก์ชันสำหรับดึงสถานะห้องพักทั้งหมด
async function fetchRooms() {
    try {
        const response = await fetch('/api/rooms');
        if (!response.ok) {
            throw new Error(`HTTP error! Status: ${response.status}`);
        }
        const rooms = await response.json();
        renderRoomCards(rooms);
    } catch (error) {
        console.error("Error fetching rooms:", error);
    }
}

// ฟังก์ชันสำหรับแสดงผลการ์ดห้องพัก
function renderRoomCards(rooms) {
    const roomContainer = document.getElementById('room-container');
    roomContainer.innerHTML = '';
    rooms.forEach(room => {
        const roomCard = document.createElement('div');
        roomCard.className = `p-4 rounded-lg text-center font-bold shadow-md transition-colors duration-200 cursor-pointer ${getRoomColor(room.status)}`;
        roomCard.id = room.id;
        roomCard.innerHTML = `<span class="text-white">${room.id.split('-')[1]}</span>`;

        roomCard.addEventListener('click', () => {
            if (room.status === 'available') {
                bookRoom(room.id);
            } else {
                alert(`ขออภัย ห้อง ${room.id.split('-')[1]} ไม่ว่างในขณะนี้`);
            }
        });
        roomContainer.appendChild(roomCard);
    });
}

// ฟังก์ชันสำหรับส่งคำขอจองห้อง
async function bookRoom(roomId) {
    try {
        const response = await fetch('/api/book-room', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ roomId }),
        });
        const result = await response.json();
        alert(result.message);
    } catch (error) {
        console.error("Error booking room:", error);
        alert("เกิดข้อผิดพลาดในการจองห้องพัก");
    }
}

// ฟังก์ชันสำหรับกำหนดสีตามสถานะ
function getRoomColor(status) {
    switch (status) {
        case 'available':
            return 'bg-green-500';
        case 'booked':
            return 'bg-red-500';
        case 'pending':
            return 'bg-yellow-400';
        default:
            return 'bg-gray-400';
    }
}

// ฟังก์ชันสำหรับเชื่อมต่อ WebSocket
function setupWebSocket() {
    const ws = new WebSocket('ws://localhost:8080');

    ws.onmessage = (event) => {
        const message = JSON.parse(event.data);
        if (message.type === 'roomStatus') {
            const rooms = message.data;
            updateRoomStatusUI(rooms);
        }
    };

    ws.onopen = () => {
        console.log("WebSocket connection established.");
    };

    ws.onclose = () => {
        console.log("WebSocket connection closed. Attempting to reconnect...");
        setTimeout(setupWebSocket, 1000);
    };
}

// ฟังก์ชันใหม่สำหรับอัปเดต UI จากข้อมูล WebSocket
function updateRoomStatusUI(rooms) {
    rooms.forEach(room => {
        const roomCard = document.getElementById(room.id);
        if (roomCard) {
            roomCard.classList.remove('bg-green-500', 'bg-red-500', 'bg-yellow-400', 'bg-gray-400');
            roomCard.classList.add(getRoomColor(room.status));
        }
    });
}

// เมื่อเอกสาร HTML โหลดเสร็จเรียบร้อย
document.addEventListener('DOMContentLoaded', () => {
    fetchRooms();
    setupWebSocket();
});
// ไฟล์: server.js

const express = require('express');
const { OAuth2Client } = require('google-auth-library');
const bodyParser = require('body-parser');

const app = express();
const PORT =   4000;

// นำ Client ID และ Client Secret ของคุณมาใส่ที่นี่
const CLIENT_ID = '179314587072-iap68qkpgrou24dtjbdipa2tgavosnh0.apps.googleusercontent.com';
const CLIENT_SECRET = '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';

const client = new OAuth2Client(CLIENT_ID);

app.use(bodyParser.json());

// สร้าง endpoint สำหรับรับข้อมูลจากหน้าเว็บ
app.post('/api/google-verify', async (req, res) => {
    const { token } = req.body;

    if (!token) {
        return res.status(400).json({ success: false, error: 'Token is missing' });
    }

    try {
        // ยืนยันความถูกต้องของ ID Token
        const ticket = await client.verifyIdToken({
            idToken: token,
            audience: CLIENT_ID, // ตรวจสอบว่า Token ถูกสร้างมาเพื่อ Client ID ของคุณ
        });
        
        // ดึงข้อมูลผู้ใช้จาก Token
        const payload = ticket.getPayload();
        const userid = payload['sub'];
        const email = payload['email'];
        const name = payload['name'];
        const picture = payload['picture'];

        console.log(`User authenticated: ${name} (${email})`);

        // *** ขั้นตอนนี้สำคัญมาก: คุณต้องเชื่อมต่อกับฐานข้อมูลของคุณที่นี่ ***
        // 1. ตรวจสอบว่า email นี้มีในฐานข้อมูลของคุณหรือไม่
        // 2. ถ้าไม่มี: สร้างบัญชีใหม่ในฐานข้อมูลด้วยข้อมูลที่ได้มา
        // 3. ถ้ามี: ให้ผู้ใช้เข้าสู่ระบบ (สร้าง session หรือ JWT token)
        
        // ตัวอย่างการตอบกลับเมื่อสำเร็จ
        res.status(200).json({ success: true, message: 'Login successful', user: { name, email, picture } });

    } catch (error) {
        console.error('Token verification failed:', error);
        res.status(401).json({ success: false, error: 'Invalid token' });
    }
});

app.listen(PORT, () => {
    console.log(`Server is running at http://localhost:${PORT}`);
});