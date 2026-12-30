require('../config/env');
const mongoose = require('mongoose');
const Campground = require('../models/campground');
const User = require('../models/user');

const seedCampgrounds = [
  ["Misty Pine Camp","Manali, India",32.2396,77.1887,32,"https://images.unsplash.com/photo-1504280390367-361c6d9f38f4?auto=format&fit=crop&w=900&q=85"],
  ["Lakeside Haven","Udaipur, India",24.5854,73.7125,24,"https://images.unsplash.com/photo-1475483768296-6163e08872a1?auto=format&fit=crop&w=900&q=85"],
  ["Desert Ridge","Jaisalmer, India",26.9157,70.9083,41,"https://images.unsplash.com/photo-1504851149312-7a075b496cc7?auto=format&fit=crop&w=900&q=85"],
  ["Riverstone Escape","Rishikesh, India",30.0869,78.2676,38,"https://images.unsplash.com/photo-1510312305653-8ed496efae75?auto=format&fit=crop&w=900&q=85"],
  ["Forest Peak","Shimla, India",31.1048,77.1734,46,"https://images.unsplash.com/photo-1487730116645-74489c95b41b?auto=format&fit=crop&w=900&q=85"],
  ["Alpine Meadow","Nainital, India",29.3919,79.4542,29,"https://images.unsplash.com/photo-1496545672447-f699b503d270?auto=format&fit=crop&w=900&q=85"],
  ["Oak Valley Camp","Mussoorie, India",30.4598,78.0664,35,"https://images.unsplash.com/photo-1533873984035-25970ab074c0?auto=format&fit=crop&w=900&q=85"],
  ["Silver Lake Camp","Srinagar, India",34.0837,74.7973,52,"https://images.unsplash.com/photo-1523987355523-c7b5b0dd90a7?auto=format&fit=crop&w=900&q=85"],
  ["Wildwood Retreat","Coorg, India",12.3375,75.8069,44,"https://images.unsplash.com/photo-1500534314209-a25ddb2bd429?auto=format&fit=crop&w=900&q=85"],
  ["Highland Hideout","Darjeeling, India",27.0410,88.2663,48,"https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=900&q=85"]
];

// Optional, additive sample data for local demonstrations only.
async function seed() {
  const username = process.argv[2];
  if (process.env.NODE_ENV === 'production' || !username) {
    throw new Error('Use node backend/seeds/index.js <username> in development.');
  }
  await mongoose.connect(process.env.MONGO_URI);
  const user = await User.findOne({ username });
  if (!user) throw new Error('Register this host before seeding.');
  let added = 0;
  for (const [title, location, lat, lng, price, photo] of seedCampgrounds) {
    if (await Campground.exists({ title, location })) continue;
    await Campground.create({
      title, location, city: location.split(',')[0],
      geometry: { type: 'Point', coordinates: [lng, lat] },
      images: [{ url: photo, filename: 'sample-' + title }],
      description: 'A sample campsite for local development.',
      price, author: user._id,
    });
    added++;
  }
  console.log('Sample stays added:', added);
}

seed().catch(error => {
  console.error(error.name === 'Error' ? error.message : 'Could not seed the development database.');
  process.exitCode = 1;
}).finally(() => mongoose.disconnect());
