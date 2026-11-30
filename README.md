# JharYatra - Eco-Cultural Tourism Platform for Jharkhand (INT222)

## Run
1. Start MongoDB, then in this folder run:
2. `npm install`
3. `npm run seed`
4. `npm start`  -> open http://localhost:3000
Admin login: admin@jharyatra.com / admin123

## Adding real photos
Put JPG photos in `public/images/` named exactly like the destination, e.g. `hundru-falls.jpg`,
`betla-national-park.jpg`, `baidyanath-dham.jpg`, `netarhat.jpg`, `parasnath-hill.jpg`,
`sohrai-khovar-art.jpg`, `karma-festival.jpg`, `dassam-falls.jpg` and `hero.jpg` (home banner).
If a .jpg is missing, the site automatically shows the .svg placeholder with the same name.
Free photo sources: Wikimedia Commons, Unsplash.

## Optional LLM chatbot
Windows CMD: `set ANTHROPIC_API_KEY=your_key` then `npm start` (without a key, keyword rules are used).

## Project structure (easy to explain)
- server.js ............ starts Express, middleware, Socket.IO, MongoDB
- middleware/auth.js ... JWT login check, admin check (RBAC), validation, error catcher
- routes/auth.js ....... register, login, logout (JWT + cookie)
- routes/destinations.js CRUD + reviews (MongoDB)
- routes/trips.js ...... bookings
- routes/chat.js ....... travel assistant (rules or LLM)
- public/ .............. index.html, style.css, app.js, images
- seed.js .............. sample data

## Syllabus mapping
Node.js + npm modules | Express GET/POST + express.Router | express-validator + error handling | HTTP status codes
+ security headers | Middleware (cookie-parser, app.use) | JWT + RBAC | Socket.IO chat | MongoDB CRUD | async/await
| LLM integration via REST API
