// JharYatra - main server file
const express = require('express'),
  http = require('http'),
  path = require('path');

const cookieParser = require('cookie-parser');
const { MongoClient } = require('mongodb');
const { Server } = require('socket.io');
const { auth, onlyAdmin, wrap } = require('./middleware/auth');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

// ----- Middleware -----
app.use(express.json());                 // read JSON body
app.use(cookieParser());                 // read cookies (JWT token)

app.use((req, res, next) => {            // security headers
  res.set({
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'X-XSS-Protection': '1; mode=block'
  });
  next();
});

app.use(express.static(path.join(__dirname, 'public')));

// ----- Routes -----
app.use('/api/auth', require('./routes/auth'));
app.use('/api/destinations', require('./routes/destinations'));
app.use('/api/trips', require('./routes/trips'));
app.use('/api/chat', require('./routes/chat'));

app.get('/api/events', wrap(async (req, res) => {
  res.json(await req.app.locals.db.collection('events').find().toArray());
}));

app.get('/api/admin/stats', auth, onlyAdmin, wrap(async (req, res) => {
  const db = req.app.locals.db;

  res.json({
    users: await db.collection('users').countDocuments(),
    destinations: await db.collection('destinations').countDocuments(),
    trips: await db.collection('trips').countDocuments(),
    bookings: await db.collection('trips').find().toArray()
  });
}));

// ----- Socket.IO: community chat -----
io.on('connection', socket => {
  socket.on('chat', msg => {
    io.emit('chat', {
      user: String(msg.user).slice(0, 20),
      text: String(msg.text).slice(0, 200)
    });
  });
});

// ----- Error handling -----
app.use((req, res) => {
  res.status(404).json({ error: 'Page not found' });
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Server error' });
});

// ----- Port -----
const PORT = process.env.PORT || 3000;

// ----- Connect to MongoDB, then start server -----
MongoClient.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017')
  .then(client => {
    console.log("✅ MongoDB Connected");

    app.locals.db = client.db('jharyatra');

    server.listen(PORT, () => {
      console.log(`🚀 JharYatra server running on port ${PORT}`);
    });
  })
  .catch(err => {
    console.error("❌ MongoDB Connection Failed");
    console.error(err);
  });