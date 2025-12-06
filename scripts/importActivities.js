#!/usr/bin/env node

const admin = require('firebase-admin');

// VOS CLÉS
const FOURSQUARE_SERVICE_KEY = '501IV5HWRRXFM2C15THEV3DXKHMZNIHFQAM5UKHY2MWNF05P';
const GOOGLE_PLACES_API_KEY = 'AIzaSyDbvjV3EIWR2UAEq66W8UjaH1iZYgdYE64';

const serviceAccount = require('./serviceAccountKey.json');

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

const db = admin.firestore();

const MONTREAL_ZONES = [
  { name: 'Downtown', lat: 45.5017, lng: -73.5673 },
  { name: 'Plateau', lat: 45.5200, lng: -73.5800 },
  { name: 'Old Montreal', lat: 45.5088, lng: -73.5541 },
  { name: 'Mile End', lat: 45.5233, lng: -73.6000 },
];

const SEARCH_QUERIES = [
  { query: 'restaurant', category: 'food', name: 'Restaurants', emoji: '🍽️' },
  { query: 'bar', category: 'nightlife', name: 'Bars', emoji: '🍺' },
  { query: 'cafe', category: 'food', name: 'Cafés', emoji: '☕' },
  { query: 'museum', category: 'culture', name: 'Musées', emoji: '🎨' },
  { query: 'park', category: 'outdoor', name: 'Parcs', emoji: '🌳' },
];

async function fetchPlaces(query, lat, lng) {
  const url = `https://places-api.foursquare.com/places/search?query=${encodeURIComponent(query)}&ll=${lat},${lng}&radius=5000&limit=50`;
  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'Authorization': `Bearer ${FOURSQUARE_SERVICE_KEY}`,
        'X-Places-Api-Version': '2025-06-17',
      },
    });
    if (!response.ok) return [];
    const data = await response.json();
    return data.results || [];
  } catch (error) {
    return [];
  }
}

async function getPlaceDetails(fsqPlaceId) {
  const url = `https://places-api.foursquare.com/places/${fsqPlaceId}`;
  try {
    const response = await fetch(url, {
      headers: {
        'Accept': 'application/json',
        'Authorization': `Bearer ${FOURSQUARE_SERVICE_KEY}`,
        'X-Places-Api-Version': '2025-06-17',
      },
    });
    if (!response.ok) return null;
    return await response.json();
  } catch (error) {
    return null;
  }
}

async function findGooglePlace(name, lat, lng) {
  // Essayer d'abord avec la localisation précise (rayon 500m)
  let searchUrl = `https://maps.googleapis.com/maps/api/place/textsearch/json?query=${encodeURIComponent(name + ' Montreal')}&location=${lat},${lng}&radius=500&key=${GOOGLE_PLACES_API_KEY}`;
  
  try {
    let response = await fetch(searchUrl);
    if (!response.ok) return null;
    let data = await response.json();
    
    if (data.results && data.results.length > 0) {
      return data.results[0].place_id;
    }
    
    // Si pas trouvé, essayer sans coordonnées mais avec "Montreal"
    console.log(`      🔄 Retrying without coordinates...`);
    searchUrl = `https://maps.googleapis.com/maps/api/place/textsearch/json?query=${encodeURIComponent(name + ' Montreal Quebec')}&key=${GOOGLE_PLACES_API_KEY}`;
    
    response = await fetch(searchUrl);
    if (!response.ok) return null;
    data = await response.json();
    
    if (data.results && data.results.length > 0) {
      return data.results[0].place_id;
    }
    
    return null;
  } catch (error) {
    return null;
  }
}

async function getGooglePlacePhotos(placeId, maxPhotos = 5) {
  const detailsUrl = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${placeId}&fields=photos&key=${GOOGLE_PLACES_API_KEY}`;
  try {
    const response = await fetch(detailsUrl);
    if (!response.ok) return [];
    const data = await response.json();
    if (data.result && data.result.photos) {
      return data.result.photos.slice(0, maxPhotos).map(photo => {
        return `https://maps.googleapis.com/maps/api/place/photo?maxwidth=800&photo_reference=${photo.photo_reference}&key=${GOOGLE_PLACES_API_KEY}`;
      });
    }
    return [];
  } catch (error) {
    return [];
  }
}

async function getPlaceTips(fsqPlaceId) {
  const url = `https://places-api.foursquare.com/places/${fsqPlaceId}/tips?limit=5`;
  try {
    const response = await fetch(url, {
      headers: {
        'Accept': 'application/json',
        'Authorization': `Bearer ${FOURSQUARE_SERVICE_KEY}`,
        'X-Places-Api-Version': '2025-06-17',
      },
    });
    if (!response.ok) return [];
    const data = await response.json();
    return data || [];
  } catch (error) {
    return [];
  }
}

async function convertToActivity(place, category) {
  const placeId = place.fsq_place_id || place.fsq_id;
  console.log(`   📋 Processing ${place.name}...`);

  const details = await getPlaceDetails(placeId);
  const lat = place.latitude || place.geocodes?.main?.latitude || 0;
  const lng = place.longitude || place.geocodes?.main?.longitude || 0;
  
  console.log(`      🔍 Searching on Google Places...`);
  const googlePlaceId = await findGooglePlace(place.name, lat, lng);
  
  let photos = [];
  
  if (googlePlaceId) {
    console.log(`      📸 Found on Google! Getting photos...`);
    photos = await getGooglePlacePhotos(googlePlaceId, 5);
    console.log(`      ✅ Got ${photos.length} real photos from Google`);
  } else {
    console.log(`      ⚠️  Not found on Google, using default`);
    const defaultImages = {
      food: 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=800',
      nightlife: 'https://images.unsplash.com/photo-1514933651103-005eec06c04b?w=800',
      culture: 'https://images.unsplash.com/photo-1518998053901-5348d3961a04?w=800',
      outdoor: 'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=800',
      sports: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=800',
    };
    photos = [defaultImages[category] || 'https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?w=800'];
  }

  const tips = await getPlaceTips(placeId);
  
  let description = details?.description || place.description || '';
  if (!description && tips.length > 0) {
    description = tips[0].text;
  }
  if (!description) {
    const categoryText = {
      food: 'restaurant',
      nightlife: 'bar',
      culture: 'lieu culturel',
      outdoor: 'espace extérieur',
      sports: 'centre sportif',
    };
    description = `Découvrez ${place.name}, un ${categoryText[category] || 'lieu'} populaire à Montréal.`;
  }

  let priceType = 'paid';
  let minPrice = null;
  let maxPrice = null;

  if (place.price || details?.price) {
    const priceLevel = place.price || details?.price;
    if (priceLevel === 1) {
      minPrice = 5;
      maxPrice = 15;
    } else if (priceLevel === 2) {
      minPrice = 15;
      maxPrice = 35;
    } else if (priceLevel === 3) {
      minPrice = 35;
      maxPrice = 60;
    } else if (priceLevel === 4) {
      minPrice = 60;
      maxPrice = 100;
    }
  } else if (category === 'outdoor') {
    priceType = 'free';
  } else {
    if (category === 'food') {
      minPrice = 15;
      maxPrice = 35;
    } else if (category === 'nightlife') {
      minPrice = 10;
      maxPrice = 30;
    } else if (category === 'culture') {
      minPrice = 10;
      maxPrice = 25;
    }
  }

  const neighborhood = place.location?.neighborhood?.[0] || 
                       place.location?.locality || 
                       place.location?.region ||
                       'Montréal';

  const activity = {
    title: place.name,
    description: description,
    category,
    tags: place.categories?.map(c => c.name) || [],
    startDate: null,
    endDate: null,
    location: {
      lat,
      lng,
      address: place.location?.address || place.location?.formatted_address || '',
      city: 'Montréal',
      neighborhood,
    },
    priceType,
    imageUrl: photos[0] || 'https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?w=800',
    photos: photos,
    sourceUrl: details?.website || place.website || `https://foursquare.com/v/${placeId}`,
    isActive: true,
    sourceApi: 'foursquare',
    sourceId: placeId,
    googlePlaceId: googlePlaceId || null,
    rating: place.rating || details?.rating || 0,
    ratingCount: place.stats?.total_ratings || details?.stats?.total_ratings || 0,
    tips: tips.map(t => t.text),
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
    updatedAt: admin.firestore.FieldValue.serverTimestamp(),
  };

  if (minPrice !== null) activity.minPrice = minPrice;
  if (maxPrice !== null) activity.maxPrice = maxPrice;

  return activity;
}

async function activityExists(sourceId) {
  const snapshot = await db.collection('activities')
    .where('sourceId', '==', sourceId)
    .limit(1)
    .get();
  return !snapshot.empty;
}

async function importForZone(zone, searchConfig) {
  console.log(`\n📍 ${zone.name} - ${searchConfig.emoji} ${searchConfig.name}...`);
  const places = await fetchPlaces(searchConfig.query, zone.lat, zone.lng);
  if (places.length === 0) {
    console.log(`   ⚠️  No results`);
    return { imported: 0, skipped: 0 };
  }
  
  let imported = 0;
  let skipped = 0;

  for (const place of places) {
    try {
      const placeId = place.fsq_place_id || place.fsq_id;
      const exists = await activityExists(placeId);
      if (exists) {
        skipped++;
        continue;
      }
      const activity = await convertToActivity(place, searchConfig.category);
      await db.collection('activities').add(activity);
      console.log(`   ✅ ${place.name} (${activity.photos.length} photos)`);
      imported++;
      await new Promise(resolve => setTimeout(resolve, 1500));
    } catch (error) {
      console.error(`   ❌ ${place.name}:`, error.message);
    }
  }
  console.log(`   📊 Imported: ${imported}, Skipped: ${skipped}`);
  return { imported, skipped };
}

async function main() {
  console.log('🚀 Starting import with GOOGLE PLACES PHOTOS...\n');
  console.log('   Real photos from Google Maps!\n');

  let totalImported = 0;
  let totalSkipped = 0;

  for (const searchConfig of SEARCH_QUERIES) {
    console.log(`\n🎯 === ${searchConfig.emoji} ${searchConfig.name} ===`);
    for (const zone of MONTREAL_ZONES) {
      const result = await importForZone(zone, searchConfig);
      totalImported += result.imported;
      totalSkipped += result.skipped;
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
    await new Promise(resolve => setTimeout(resolve, 2000));
  }

  console.log('\n\n✨ Import completed!');
  console.log(`📊 Total: ${totalImported} imported, ${totalSkipped} skipped`);
  console.log('\n🎉 Your activities now have REAL photos from Google Maps!');
  process.exit(0);
}

main().catch(error => {
  console.error('\n❌ Fatal error:', error);
  process.exit(1);
});