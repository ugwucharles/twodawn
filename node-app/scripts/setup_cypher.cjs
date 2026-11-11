const path = require('path');
require(path.resolve(__dirname, '../config/envLoader.cjs'));
const { query } = require(path.resolve(__dirname, '../db/client.cjs'));

async function updateEvent() {
  const flyer1 = 'https://res.cloudinary.com/drrqignqq/image/upload/v1794411645/events/wcjhtm8zwy0w8xasc6d7.jpg';
  const flyer2 = 'https://res.cloudinary.com/drrqignqq/image/upload/v1794411649/events/zg7x3egz1r04tjahiafq.jpg';
  const gallery = JSON.stringify([flyer1, flyer2]);

  const description = `<p><strong>ATTENTION RAPPERS: REPORT HERE! TIME TO SHOW FACE</strong></p>
<p>Welcome to <strong>BARS &amp; BRUISES</strong>, the ultimate live rap battle experience by <strong>Eko Cypher</strong> in partnership with <strong>TBWA \\ The Disruption Company</strong>!</p>
<p>This is your chance to showcase your lyrical skills, go head to head with other talented rappers, earn your place in the competition, and make your mark on rap culture. Think you’ve got bars strong enough to leave bruises? Step into the ring!</p>
<p><strong>RAP YOUR WAY TO STARDOM. LET THE BARS FLY.</strong></p>
<p><strong>🏆 WINNER TAKES ALL: ₦1,500,000</strong></p>
<p>📍 <strong>EbonyLife Place, Victoria Island, Lagos</strong><br />
📅 <strong>26.12.2026 (Boxing Day) • 6:00 PM</strong><br />
📱 <strong>Instagram:</strong> @barsandbruises</p>
<p><em>Click <strong>Register</strong> above to complete the official cypher registration form.</em></p>`;

  await query(
    `
    UPDATE events
    SET 
      title = 'EKO CYPHER: Bars & Bruises — Boxing Day',
      image_path = ?,
      gallery = ?,
      venue = 'EbonyLife Place, Victoria Island, Lagos',
      state = 'Lagos',
      starts_at = '2026-12-26 18:00:00',
      ends_at = '2026-12-26 23:00:00',
      description = ?,
      must_know = NULL,
      price = 0,
      is_published = 1
    WHERE slug = 'bars-and-bruises' OR slug = 'eko-cypher' OR id = 19
  `,
    [flyer1, gallery, description]
  );

  const updated = await query('SELECT id, title, image_path, gallery, venue, starts_at FROM events WHERE id = 19');
  console.log('✅ Updated event in DB:', updated[0]);
}

updateEvent()
  .then(() => {
    console.log('🎉 Done');
    process.exit(0);
  })
  .catch((err) => {
    console.error('Update error:', err);
    process.exit(1);
  });
