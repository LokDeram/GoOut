const admin = require('firebase-admin');
const serviceAccount = require('./scripts/serviceAccountKey.json');

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

const db = admin.firestore();

async function testFirebase() {
  console.log('🔍 Testing Firebase connection...\n');
  
  const snapshot = await db.collection('activities').limit(5).get();
  
  console.log(`📊 Total activities in Firestore: ${snapshot.size}`);
  
  if (snapshot.size > 0) {
    console.log('\n✅ Found activities:');
    snapshot.docs.forEach(doc => {
      console.log(`- ${doc.data().title}`);
    });
  } else {
    console.log('\n❌ No activities found in Firestore!');
    console.log('You need to run: node scripts/importActivities.js');
  }
}

testFirebase().then(() => process.exit(0)).catch(err => {
  console.error('Error:', err);
  process.exit(1);
});