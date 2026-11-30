const { MongoClient } = require('mongodb');
const bcrypt = require('bcryptjs');
const URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017';
const D = (name, category, district, bestTime, description, activities, ecoTip) => ({ name, category, district, image: name.toLowerCase().replace(/[^a-z]+/g, '-').replace(/^-|-$/g, ''), bestTime, description, activities, ecoTip, reviews: [] });
const dests = [
  D('Hundru Falls', 'Waterfall', 'Ranchi', 'Jul - Nov', 'A 98 m waterfall on the Subarnarekha river, surrounded by rocky forest trails.', ['Photography', 'Nature walk', 'Picnic'], 'Do not leave plastic near the rocks - it ends up in the river.'),
  D('Betla National Park', 'Wildlife', 'Latehar', 'Nov - Mar', 'Tiger reserve with elephants, bison and deer, plus jeep safaris through sal forest.', ['Jeep safari', 'Bird watching', 'Palamau fort visit'], 'Keep silent and never feed animals during the safari.'),
  D('Baidyanath Dham', 'Heritage', 'Deoghar', 'Oct - Mar', 'One of the twelve Jyotirlingas and a major pilgrimage centre, busiest in Shravani Mela.', ['Temple darshan', 'Local peda tasting', 'Tapovan caves'], 'Use cloth bags instead of plastic for prasad.'),
  D('Netarhat', 'Hill', 'Latehar', 'Oct - Feb', 'The "Queen of Chotanagpur" - famous for sunrise and sunset viewpoints.', ['Sunrise point', 'Magnolia point', 'Pine forest walk'], 'Stay on marked trails to protect the pine forest.'),
  D('Parasnath Hill', 'Hill', 'Giridih', 'Oct - Mar', 'Highest peak in Jharkhand and a sacred Jain pilgrimage with a scenic trek.', ['27 km trek', 'Jain temples', 'Sunrise view'], 'Carry your waste back down - there are few bins on the hill.'),
  D('Sohrai & Khovar Art', 'Culture', 'Hazaribagh', 'Oct - Nov', 'Tribal wall-painting tradition made by village women during harvest season.', ['Art workshop', 'Village stay', 'Buy local art'], 'Buy directly from artists to support local families.'),
  D('Karma Festival', 'Culture', 'Statewide', 'Aug - Sep', 'Tribal festival of dance, drums and songs celebrating nature and the Karam tree.', ['Folk dance', 'Tribal music', 'Local food'], 'Respect local customs and ask before taking photos of people.'),
  D('Dassam Falls', 'Waterfall', 'Ranchi', 'Jul - Dec', 'A 44 m cascade near Taimara village, great for a family day trip.', ['Family picnic', 'Photography', 'Village market'], 'Avoid soap or shampoo in the pool below the falls.')
];
dests.push(D('Jonha Falls', 'Waterfall', 'Ranchi', 'Jul - Dec', 'Also known as Gautamdhara, a scenic waterfall reached by a long stone staircase through the forest.', ['Stair trek', 'Photography', 'Nature walk'], 'Do not litter on the steps. Carry your waste back.'));
// Sample fee and duration (please verify locally before real use)
const extra = { 'Hundru Falls': ['Free', '3-4 hours'], 'Dassam Falls': ['Free', '2-3 hours'], 'Jonha Falls': ['Free', '3 hours'], 'Betla National Park': ['Park ticket', '1-2 days'],
  'Netarhat': ['Free', '1-2 days'], 'Parasnath Hill': ['Free', '1 day'], 'Baidyanath Dham': ['Free', 'Half day'], 'Sohrai & Khovar Art': ['Workshop fee', '2-3 hours'], 'Karma Festival': ['Free', '1 day'] };
dests.forEach(d => { d.fee = extra[d.name][0]; d.duration = extra[d.name][1]; });
const events = [
  { name: 'Tusu Parab', month: 'January', place: 'South Jharkhand', info: 'Harvest festival with folk songs and colourful Tusu idols.' },
  { name: 'Sarhul', month: 'March - April', place: 'Ranchi & tribal belt', info: 'Spring festival worshipping the sal tree with traditional dance.' },
  { name: 'Shravani Mela', month: 'July - August', place: 'Deoghar', info: 'Month-long pilgrimage to Baidyanath Dham.' },
  { name: 'Karma Puja', month: 'August - September', place: 'Statewide', info: 'Dance and songs around the Karam branch.' },
  { name: 'Sohrai', month: 'October - November', place: 'Hazaribagh', info: 'Cattle festival with beautiful wall art.' }
];
(async () => {
  const c = await MongoClient.connect(URI), db = c.db('jharyatra');
  for (const [n, d] of [['destinations', dests], ['events', events]]) { await db.collection(n).deleteMany({}); await db.collection(n).insertMany(d); }
  await db.collection('users').deleteMany({ email: 'admin@jharyatra.com' });
  await db.collection('users').insertOne({ name: 'Admin', email: 'admin@jharyatra.com', password: await bcrypt.hash('admin123', 10), role: 'admin' });
  console.log('Seeded! Admin login: admin@jharyatra.com / admin123'); await c.close();
})();
