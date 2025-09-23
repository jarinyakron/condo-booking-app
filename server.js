// server.js
const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const bodyParser = require("body-parser");
const path = require("path");
const passport = require('passport');
const FacebookStrategy = require('passport-facebook').Strategy;


const app = express();
const server = http.createServer(app);
const io = new Server(server);

// ===== Middleware =====
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, "public")));

// ===== Sample Booking Data =====
let bookings = [
  { id: 1678886400000, room: "ห้อง A1", customer: "สมชาย", status: "จองแล้ว" },
  { id: 1678886400001, room: "ห้อง B3", customer: "สมหญิง", status: "เข้าพักอยู่" },
];

// ===== API Routes =====

// ดึงข้อมูลการจอง
app.get("/api/bookings", (req, res) => {
  res.json(bookings);
});

// เพิ่มการจอง
app.post("/api/bookings", (req, res) => {
  const booking = { id: Date.now(), ...req.body };
  bookings.push(booking);
  io.emit("updateBookings", bookings); // ส่งข้อมูล realtime ไปทุก client
  res.json({ success: true, booking });
});

// ลบการจอง
app.delete("/api/bookings/:id", (req, res) => {
  const id = parseInt(req.params.id);
  bookings = bookings.filter(b => b.id !== id);
  io.emit("updateBookings", bookings);
  res.json({ success: true });
});

// ===== Socket.IO Realtime =====
io.on("connection", (socket) => {
  console.log("🔗 Admin/User connected");
  // ส่งข้อมูลเริ่มต้นเมื่อ client connect
  socket.emit("updateBookings", bookings);
});

// ===== Session =====
app.use(require('express-session')({
  secret: 'ad7ae85a10e329af2452d3b301ff5e96',
  resave: false,
  saveUninitialized: true
}));

app.use(passport.initialize());
app.use(passport.session());

// ===== Passport Facebook =====
passport.use(new FacebookStrategy({
    clientID: '1083656440647327',
    clientSecret: 'ad7ae85a10e329af2452d3b301ff5e96',
    callbackURL: 'https://1f6afe04ba53.ngrok-free.app/auth/facebook/callback'
  },
  function(accessToken, refreshToken, profile, done) {
    return done(null, profile); // สามารถเก็บ profile ลง DB ได้
  }
));

passport.serializeUser((user, done) => done(null, user));
passport.deserializeUser((obj, done) => done(null, obj));

// ===== Routes =====
app.get('/auth/facebook', passport.authenticate('facebook'));

app.get('/auth/facebook/callback', 
  passport.authenticate('facebook', { failureRedirect: '/' }),
  (req, res) => {
    res.send(`Hello ${req.user.displayName}, Login Success!`);
});

// ===== Start Server =====
const PORT = 4000; // ใช้ 4000 เพื่อเชื่อมกับ ngrok
server.listen(PORT, () => {
  console.log(`🚀 Server running at http://localhost:${PORT}`);
});
