import { addDoc, collection, getDocs, query, Timestamp, where } from 'firebase/firestore';
import { db } from './firebase';

// ⚠️ REMPLACEZ PAR VOS CLÉS API
const FOURSQUARE_API_KEY = 'fsq3Kc8Lml/839ObtNB+5Yr/PWZOo7j14oOqfqJHCHP19aQ=';
const UNSPLASH_ACCESS_KEY = '8OOhzZLkaQT4Y0shrKM7qrrcA9d_vazi_eMB99Nrck4';

// Centre de Montréal
const MONTREAL_CENTER = {
  lat: 45.5017,
  lng: -73.5673,
};

// Catégories Foursquare
const CATEGORIES = [
  // Food & Drink
  { fsqId: '13065', category: 'food', name: 'Restaurant', emoji: '🍽️' },
  { fsqId: '13003', category: 'food', name: 'Bar', emoji: '🍺' },
  { fsqId: '13035', category: 'food', name: 'Café', emoji: '☕' },
  { fsqId: '13065', category: 'food', name: 'Fast Food', emoji: '🍔' },
  
  // Arts & Entertainment
  { fsqId: '10027', category: 'culture', name: 'Museum', emoji: '🎨' },
  { fsqId: '10028', category: 'culture', name: 'Art Gallery', emoji: '🖼️' },
  { fsqId: '10006', category: 'entertainment', name: 'Movie Theater', emoji: '🎬' },
  { fsqId: '10032', category: 'entertainment', name: 'Theater', emoji: '🎭' },
  { fsqId: '10003', category: 'nightlife', name: 'Night Club', emoji: '💃' },
  { fsqId: '10023', category: 'entertainment', name: 'Music Venue', emoji: '🎵' },
  
  // Outdoors
  { fsqId: '16032', category: 'outdoor', name: 'Park', emoji: '🌳' },
  { fsqId: '18003', category: 'outdoor', name: 'Beach', emoji: '🏖️' },
  { fsqId: '18021', category: 'outdoor', name: 'Trail', emoji: '🥾' },
  
  // Shopping
  { fsqId: '17000', category: 'shopping', name: 'Shopping Mall', emoji: '🛍️' },
  { fsqId: '17069', category: 'shopping', name: 'Market', emoji: '🏪' },
  
  // Sports & Recreation
  { fsqId: '18021', category: 'sports', name: 'Gym', emoji: '💪' },
  { fsqId: '18040', category: 'sports', name: 'Yoga Studio', emoji: '🧘' },
];

// Récupérer des lieux depuis Foursquare
async function fetchFoursquarePlaces(categoryId: string, limit = 50) {
  const url = `https://api.foursquare.com/v3/places/search?ll=${MONTREAL_CENTER.lat},${MONTREAL_CENTER.lng}&radius=10000&categories=${categoryId}&limit=${limit}`;

  try {
    console.log(`📡 Fetching places for category ${categoryId}...`);
    
    const response = await fetch(url, {
      headers: {
        'Accept': 'application/json',
        'Authorization': FOURSQUARE_API_KEY,
      },
    });

    if (!response.ok) {
      throw new Error(`Foursquare API error: ${response.status}`);
    }

    const data = await response.json();
    console.log(`✅ Found ${data.results?.length || 0} places`);
    
    return data.results || [];
  } catch (error) {
    console.error(`❌ Error fetching category ${categoryId}:`, error);
    return [];
  }
}

// Récupérer les détails d'un lieu (avec photos)
async function getPlaceDetails(fsqId: string) {
  const url = `https://api.foursquare.com/v3/places/${fsqId}`;

  try {
    const response = await fetch(url, {
      headers: {
        'Accept': 'application/json',
        'Authorization': FOURSQUARE_API_KEY,
      },
    });

    if (!response.ok) return null;
    
    const data = await response.json();
    return data;
  } catch (error) {
    console.error(`Error fetching details for ${fsqId}:`, error);
    return null;
  }
}

// Récupérer les photos d'un lieu
async function getPlacePhotos(fsqId: string) {
  const url = `https://api.foursquare.com/v3/places/${fsqId}/photos?limit=5`;

  try {
    const response = await fetch(url, {
      headers: {
        'Accept': 'application/json',
        'Authorization': FOURSQUARE_API_KEY,
      },
    });

    if (!response.ok) return [];
    
    const data = await response.json();
    return data || [];
  } catch (error) {
    console.error(`Error fetching photos for ${fsqId}:`, error);
    return [];
  }
}

// Récupérer une photo depuis Unsplash (backup)
async function getUnsplashPhoto(query: string) {
  const url = `https://api.unsplash.com/search/photos?query=${encodeURIComponent(query)}&per_page=1&orientation=landscape`;

  try {
    const response = await fetch(url, {
      headers: {
        'Authorization': `Client-ID ${UNSPLASH_ACCESS_KEY}`,
      },
    });

    if (!response.ok) return null;
    
    const data = await response.json();
    
    if (data.results && data.results.length > 0) {
      return data.results[0].urls.regular;
    }
    
    return null;
  } catch (error) {
    console.error('Error fetching Unsplash photo:', error);
    return null;
  }
}

// Convertir un lieu Foursquare en Activity
async function convertToActivity(place: any, category: string) {
  // Récupérer les photos
  const photos = await getPlacePhotos(place.fsq_id);
  let imageUrl = null;

  if (photos.length > 0) {
    // Construire l'URL de la photo Foursquare
    const photo = photos[0];
    imageUrl = `${photo.prefix}original${photo.suffix}`;
  } else {
    // Backup : Unsplash
    console.log(`📸 No Foursquare photo, trying Unsplash for: ${place.name}`);
    imageUrl = await getUnsplashPhoto(`${place.name} ${place.location?.locality || 'Montreal'}`);
  }

  // Déterminer le prix
  let priceType: 'free' | 'paid' = 'paid';
  let minPrice = undefined;
  let maxPrice = undefined;

  if (place.price) {
    const priceLevel = place.price;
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
  } else if (category === 'outdoor' || category === 'park') {
    priceType = 'free';
  }

  // Extraire le quartier
  const neighborhood = place.location?.neighborhood?.[0] || 
                       place.location?.locality || 
                       'Montréal';

  const activity = {
    title: place.name,
    description: place.description || `Découvrez ${place.name} à Montréal`,
    category,
    tags: place.categories?.map((c: any) => c.name) || [],
    startDate: null,
    endDate: null,
    location: {
      lat: place.geocodes?.main?.latitude || MONTREAL_CENTER.lat,
      lng: place.geocodes?.main?.longitude || MONTREAL_CENTER.lng,
      address: place.location?.address || place.location?.formatted_address || '',
      city: 'Montréal',
      neighborhood,
    },
    priceType,
    minPrice,
    maxPrice,
    imageUrl: imageUrl || 'https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?w=800',
    sourceUrl: place.website || `https://foursquare.com/v/${place.fsq_id}`,
    isActive: true,
    sourceApi: 'foursquare' as const,
    sourceId: place.fsq_id,
    rating: place.rating || 0,
    ratingCount: place.stats?.total_ratings || 0,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
  };

  return activity;
}

// Vérifier si l'activité existe déjà
async function activityExists(sourceId: string): Promise<boolean> {
  const q = query(
    collection(db, 'activities'),
    where('sourceId', '==', sourceId)
  );
  const snapshot = await getDocs(q);
  return !snapshot.empty;
}

// Importer une catégorie
export async function importCategory(fsqCategoryId: string, category: string, categoryName: string) {
  console.log(`\n🎯 Importing ${categoryName}...`);
  
  const places = await fetchFoursquarePlaces(fsqCategoryId);
  let imported = 0;
  let skipped = 0;

  for (const place of places) {
    try {
      // Vérifier si existe déjà
      const exists = await activityExists(place.fsq_id);
      if (exists) {
        console.log(`⏭️  Skipping ${place.name} (already exists)`);
        skipped++;
        continue;
      }

      // Convertir et sauvegarder
      const activity = await convertToActivity(place, category);
      await addDoc(collection(db, 'activities'), activity);
      console.log(`✅ Imported: ${place.name}`);
      imported++;

      // Pause pour éviter rate limiting
      await new Promise(resolve => setTimeout(resolve, 500));
    } catch (error) {
      console.error(`❌ Error importing ${place.name}:`, error);
    }
  }

  console.log(`\n📊 ${categoryName} - Imported: ${imported}, Skipped: ${skipped}`);
  return { imported, skipped };
}

// Importer toutes les catégories
export async function importAllActivities() {
  console.log('🚀 Starting import from Foursquare API...\n');
  
  let totalImported = 0;
  let totalSkipped = 0;

  for (const cat of CATEGORIES) {
    const result = await importCategory(cat.fsqId, cat.category, cat.name);
    totalImported += result.imported;
    totalSkipped += result.skipped;
    
    // Pause entre catégories
    await new Promise(resolve => setTimeout(resolve, 2000));
  }

  console.log('\n✨ Import completed!');
  console.log(`📊 Total: ${totalImported} imported, ${totalSkipped} skipped`);
  
  return { totalImported, totalSkipped };
}

// Importer juste quelques activités de test
export async function importSampleActivities() {
  console.log('🧪 Importing sample activities (Restaurants)...\n');
  
  const result = await importCategory('13065', 'food', 'Restaurants');
  
  console.log('\n✨ Sample import completed!');
  return result;
}

// Importer les meilleures activités (top rated)
export async function importTopActivities() {
  console.log('🌟 Importing top-rated activities...\n');
  
  const topCategories = [
    { fsqId: '13065', category: 'food', name: 'Top Restaurants' },
    { fsqId: '13003', category: 'nightlife', name: 'Top Bars' },
    { fsqId: '10027', category: 'culture', name: 'Top Museums' },
  ];

  let totalImported = 0;
  let totalSkipped = 0;

  for (const cat of topCategories) {
    const result = await importCategory(cat.fsqId, cat.category, cat.name);
    totalImported += result.imported;
    totalSkipped += result.skipped;
    
    await new Promise(resolve => setTimeout(resolve, 2000));
  }

  console.log('\n✨ Top activities import completed!');
  console.log(`📊 Total: ${totalImported} imported, ${totalSkipped} skipped`);
  
  return { totalImported, totalSkipped };
}