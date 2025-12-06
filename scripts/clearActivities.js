#!/usr/bin/env node

/**
 * Script pour supprimer TOUTES les activités de Firestore
 * ⚠️ ATTENTION : Cette action est irréversible !
 */

const admin = require('firebase-admin');
const serviceAccount = require('./serviceAccountKey.json');

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

const db = admin.firestore();

async function deleteAllActivities() {
  console.log('⚠️  WARNING: This will delete ALL activities from Firestore!');
  console.log('   Press Ctrl+C in the next 5 seconds to cancel...\n');
  
  // Attendre 5 secondes
  await new Promise(resolve => setTimeout(resolve, 5000));
  
  console.log('🗑️  Starting deletion...\n');

  const batchSize = 100;
  let totalDeleted = 0;

  while (true) {
    // Récupérer un batch d'activités
    const snapshot = await db.collection('activities')
      .limit(batchSize)
      .get();

    if (snapshot.empty) {
      break;
    }

    // Supprimer en batch
    const batch = db.batch();
    snapshot.docs.forEach((doc) => {
      batch.delete(doc.ref);
    });

    await batch.commit();
    totalDeleted += snapshot.size;
    console.log(`   Deleted ${totalDeleted} activities...`);

    // Pause pour éviter rate limiting
    await new Promise(resolve => setTimeout(resolve, 500));
  }

  console.log(`\n✅ Deletion complete!`);
  console.log(`   Total deleted: ${totalDeleted} activities`);
  console.log('\n👉 You can now run the import script again!\n');
  
  process.exit(0);
}

deleteAllActivities().catch(error => {
  console.error('❌ Error:', error);
  process.exit(1);
});