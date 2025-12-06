import { collection, getDocs, query, where } from 'firebase/firestore';
import { Activity } from '../types/Activity';
import { db } from './firebase';

// Contexte de l'utilisateur
interface UserContext {
  hour?: number;
  dayOfWeek?: number;
  location?: { lat: number; lng: number };
  budget?: 'free' | 'low' | 'medium' | 'high';
  mood?: 'romantic' | 'family' | 'friends' | 'solo' | 'adventure';
  weather?: 'sunny' | 'rainy' | 'cloudy' | 'snowy';
  preferences?: {
    categories?: string[];
    priceRange?: { min: number; max: number };
    maxDistance?: number;
  };
}

// Profil utilisateur
interface UserProfile {
  favoriteCategories?: string[];
  visitedActivities?: string[];
  likedActivities?: string[];
  averageBudget?: number;
  preferredTimes?: number[];
  recentViews?: Array<{ activityId: string; timestamp: number }>;
}

// Score d'une activité
interface ScoredActivity extends Activity {
  score: number;
  reasons: string[];
  isOpen?: boolean;
  crowdLevel?: 'low' | 'medium' | 'high';
}

// Vérifier si une activité est ouverte maintenant
function isOpenNow(activity: Activity): boolean {
  if (activity.hours) {
    const now = new Date();
    const dayOfWeek = now.getDay();
    const currentHour = now.getHours();
    const currentMinute = now.getMinutes();
    const currentTime = currentHour * 60 + currentMinute;

    const todayHours = activity.hours[dayOfWeek];
    
    if (!todayHours || todayHours.closed) {
      return false;
    }

    const [openHour, openMin] = todayHours.open.split(':').map(Number);
    const [closeHour, closeMin] = todayHours.close.split(':').map(Number);
    const openTime = openHour * 60 + openMin;
    const closeTime = closeHour * 60 + closeMin;

    return currentTime >= openTime && currentTime <= closeTime;
  }

  // Outdoor toujours ouvert
  if (activity.category === 'outdoor') {
    return true;
  }

  // Nightlife : ouvert de 20h à 3h
  if (activity.category === 'nightlife') {
    const hour = new Date().getHours();
    return hour >= 20 || hour < 3;
  }

  // Autres : 9h-23h
  const hour = new Date().getHours();
  return hour >= 9 && hour < 23;
}

// Prédire le niveau d'affluence
function predictCrowdLevel(activity: Activity, context: UserContext): 'low' | 'medium' | 'high' {
  const hour = context.hour ?? new Date().getHours();
  const isWeekend = context.dayOfWeek === 0 || context.dayOfWeek === 6;

  // Nightlife
  if (activity.category === 'nightlife') {
    if (isWeekend && hour >= 22) return 'high';
    if (hour >= 21 && hour <= 2) return 'medium';
    return 'low';
  }

  // Restaurants
  if (activity.category === 'food') {
    if ((hour >= 12 && hour <= 13) || (hour >= 18 && hour <= 20)) {
      return isWeekend ? 'high' : 'medium';
    }
    return 'low';
  }

  // Culture
  if (activity.category === 'culture') {
    if (isWeekend && hour >= 14 && hour <= 17) return 'high';
    return 'medium';
  }

  // Outdoor
  if (activity.category === 'outdoor') {
    if (isWeekend && hour >= 10 && hour <= 16) return 'high';
    return 'low';
  }

  return 'medium';
}

// Calculer la distance entre 2 points
function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// Scorer une activité selon le contexte (VERSION ULTRA-INTELLIGENTE)
function scoreActivity(
  activity: Activity,
  context: UserContext,
  userProfile?: UserProfile
): ScoredActivity {
  let score = 50; // Score de base
  const reasons: string[] = [];
  const hour = context.hour ?? new Date().getHours();
  const dayOfWeek = context.dayOfWeek ?? new Date().getDay();
  const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
  const isFriday = dayOfWeek === 5;

  // ========================================
  // 1. SCORING INTELLIGENT PAR HEURE
  // ========================================
  
  // Matin (6h-11h)
  if (hour >= 6 && hour < 11) {
    if (activity.category === 'food') {
      const isBrunch = activity.tags?.some(t => 
        ['café', 'coffee', 'breakfast', 'brunch', 'bakery'].includes(t.toLowerCase())
      );
      if (isBrunch) {
        score += 30;
        reasons.push('☕ Parfait pour le matin');
      } else {
        score += 10;
      }
    }
    if (activity.category === 'outdoor') {
      score += 15;
      reasons.push('🌅 Belle matinée');
    }
  }
  
  // Midi (11h-14h)
  else if (hour >= 11 && hour < 14) {
    if (activity.category === 'food') {
      score += 25;
      reasons.push('🍽️ Heure du lunch');
    }
  }
  
  // Après-midi (14h-18h)
  else if (hour >= 14 && hour < 18) {
    if (activity.category === 'culture') {
      score += 20;
      reasons.push('🎨 Après-midi culturel');
    }
    if (activity.category === 'outdoor') {
      score += 20;
      reasons.push('🌳 Belle après-midi');
    }
    if (activity.category === 'sports') {
      score += 15;
      reasons.push('💪 Temps de bouger');
    }
  }
  
  // Soirée (18h-22h)
  else if (hour >= 18 && hour < 22) {
    if (activity.category === 'food') {
      score += 30;
      reasons.push('🍷 Heure du souper');
    }
    if (activity.category === 'nightlife') {
      score += 20;
      reasons.push('🍺 Début de soirée');
    }
    if (activity.category === 'culture') {
      score += 15;
      reasons.push('🎭 Soirée culturelle');
    }
  }
  
  // Nuit (22h-3h) - BOOST NIGHTLIFE
  else if (hour >= 22 || hour < 3) {
    if (activity.category === 'nightlife') {
      score += 40; // BOOST MAJEUR
      reasons.push('🌙 C\'est l\'heure de sortir !');
      
      // Boost supplémentaire vendredi/samedi
      if (isFriday || isWeekend) {
        score += 15;
        reasons.push('🎉 Weekend vibes');
      }
    } else {
      score -= 20; // Pénalité pour autres catégories
    }
  }

  // ========================================
  // 2. PATTERNS TEMPORELS INTELLIGENTS
  // ========================================
  
  // Vendredi soir = NIGHTLIFE
  if (isFriday && hour >= 17) {
    if (activity.category === 'nightlife') {
      score += 25;
      reasons.push('🎊 C\'est vendredi !');
    }
    if (activity.category === 'food' && activity.minPrice && activity.minPrice > 20) {
      score += 15;
      reasons.push('🍾 Restaurant de fin de semaine');
    }
  }

  // Samedi matin = Brunch
  if (dayOfWeek === 6 && hour >= 9 && hour < 14) {
    if (activity.category === 'food') {
      const isBrunch = activity.tags?.some(t => 
        ['brunch', 'breakfast'].includes(t.toLowerCase())
      );
      if (isBrunch) {
        score += 25;
        reasons.push('🥞 Brunch du samedi');
      }
    }
  }

  // Dimanche après-midi = Détente
  if (dayOfWeek === 0 && hour >= 13 && hour < 18) {
    if (['culture', 'outdoor'].includes(activity.category)) {
      score += 20;
      reasons.push('😌 Détente dominicale');
    }
  }

  // ========================================
  // 3. SCORING PAR MÉTÉO
  // ========================================
  
  if (context.weather) {
    if (context.weather === 'rainy') {
      if (['culture', 'food', 'nightlife'].includes(activity.category)) {
        score += 15;
        reasons.push('☔ Parfait par temps pluvieux');
      }
      if (activity.category === 'outdoor') {
        score -= 20;
      }
    }
    else if (context.weather === 'sunny') {
      if (activity.category === 'outdoor') {
        score += 20;
        reasons.push('☀️ Profitez du soleil');
      }
    }
    else if (context.weather === 'snowy') {
      if (activity.category === 'sports') {
        const isWinterSport = activity.tags?.some(t => 
          ['ski', 'snowboard', 'patinage', 'skating'].includes(t.toLowerCase())
        );
        if (isWinterSport) {
          score += 30;
          reasons.push('❄️ Conditions parfaites');
        }
      }
      if (activity.category === 'outdoor') {
        score -= 15;
      }
    }
  }

  // ========================================
  // 4. SCORING PAR BUDGET
  // ========================================
  
  if (context.budget) {
    if (context.budget === 'free') {
      if (activity.priceType === 'free') {
        score += 30;
        reasons.push('🎉 Gratuit !');
      } else {
        score -= 15;
      }
    }
    else if (context.budget === 'low') {
      if (activity.priceType === 'free') {
        score += 25;
        reasons.push('🎉 Gratuit !');
      } else if (activity.minPrice && activity.minPrice <= 15) {
        score += 20;
        reasons.push('💰 Très abordable');
      } else {
        score -= 10;
      }
    }
    else if (context.budget === 'medium') {
      if (activity.minPrice && activity.minPrice >= 10 && activity.minPrice <= 40) {
        score += 15;
        reasons.push('💳 Bon rapport qualité-prix');
      }
    }
    else if (context.budget === 'high') {
      if (activity.minPrice && activity.minPrice > 40) {
        score += 20;
        reasons.push('👑 Expérience premium');
      }
    }
  }

  // ========================================
  // 5. SCORING PAR DISTANCE
  // ========================================
  
  if (context.location) {
    const distance = calculateDistance(
      context.location.lat,
      context.location.lng,
      activity.location.lat,
      activity.location.lng
    );

    if (distance < 1) {
      score += 25;
      reasons.push('📍 À 2 pas (<1km)');
    } else if (distance < 2) {
      score += 20;
      reasons.push('🚶 Très proche');
    } else if (distance < 5) {
      score += 15;
      reasons.push('🚗 À proximité');
    } else if (distance < 10) {
      score += 5;
    } else {
      score -= 10;
    }
  }

  // ========================================
  // 6. SCORING PAR POPULARITÉ & QUALITÉ
  // ========================================
  
  if (activity.rating && activity.ratingCount) {
    if (activity.rating >= 4.7 && activity.ratingCount > 200) {
      score += 25;
      reasons.push('⭐ Exceptionnel');
    } else if (activity.rating >= 4.5 && activity.ratingCount > 100) {
      score += 20;
      reasons.push('⭐ Très bien noté');
    } else if (activity.rating >= 4.0 && activity.ratingCount > 50) {
      score += 15;
      reasons.push('👍 Bien noté');
    } else if (activity.rating >= 3.5) {
      score += 5;
    }
  }

  // ========================================
  // 7. SCORING PAR MOOD (ULTRA-PRÉCIS)
  // ========================================
  
  if (context.mood) {
    switch (context.mood) {
      case 'romantic':
        if (activity.category === 'food') {
          const isRomantic = activity.tags?.some(t => 
            ['fine dining', 'wine bar', 'rooftop', 'romantic'].includes(t.toLowerCase())
          );
          if (isRomantic && activity.minPrice && activity.minPrice > 30) {
            score += 35;
            reasons.push('💝 Parfait pour un date romantique');
          } else if (activity.minPrice && activity.minPrice > 20) {
            score += 25;
            reasons.push('💝 Bon pour un date');
          }
        }
        if (activity.category === 'culture') {
          score += 20;
          reasons.push('💝 Culturel et romantique');
        }
        if (activity.category === 'nightlife') {
          const isLounge = activity.tags?.some(t => 
            ['lounge', 'wine bar', 'cocktail'].includes(t.toLowerCase())
          );
          if (isLounge) {
            score += 20;
            reasons.push('💝 Ambiance intime');
          }
        }
        break;

      case 'family':
        if (['outdoor', 'culture'].includes(activity.category)) {
          score += 30;
          reasons.push('👨‍👩‍👧 Parfait en famille');
        }
        if (activity.priceType === 'free') {
          score += 20;
          reasons.push('👨‍👩‍👧 Gratuit pour toute la famille');
        } else if (activity.minPrice && activity.minPrice < 15) {
          score += 15;
          reasons.push('👨‍👩‍👧 Abordable en famille');
        }
        if (activity.category === 'nightlife') {
          score -= 30; // Pénalité nightlife
        }
        break;

      case 'friends':
        if (activity.category === 'nightlife') {
          score += 35;
          reasons.push('👥 Ambiance festive entre amis');
        }
        if (activity.category === 'food' && activity.minPrice && activity.minPrice < 30) {
          score += 20;
          reasons.push('👥 Parfait pour un groupe');
        }
        if (['sports', 'entertainment'].includes(activity.category)) {
          score += 20;
          reasons.push('👥 Fun en groupe');
        }
        break;

      case 'solo':
        if (activity.category === 'culture') {
          score += 25;
          reasons.push('🧘 Parfait en solo');
        }
        if (activity.category === 'outdoor') {
          score += 20;
          reasons.push('🧘 Temps pour soi');
        }
        if (activity.category === 'food') {
          const isCafe = activity.tags?.some(t => 
            ['café', 'coffee'].includes(t.toLowerCase())
          );
          if (isCafe) {
            score += 20;
            reasons.push('☕ Idéal pour se poser');
          }
        }
        if (activity.category === 'nightlife') {
          score -= 15;
        }
        break;

      case 'adventure':
        if (activity.category === 'outdoor') {
          score += 35;
          reasons.push('🏃 Aventure en plein air');
        }
        if (activity.category === 'sports') {
          score += 30;
          reasons.push('⛷️ Sensations fortes');
        }
        break;
    }
  }

  // ========================================
  // 8. BOOST NOUVEAUTÉ
  // ========================================
  
  if (activity.createdAt) {
    const now = Date.now();
    const created = new Date(activity.createdAt).getTime();
    const daysSinceCreation = (now - created) / (1000 * 60 * 60 * 24);

    if (daysSinceCreation < 30) {
      score += 15;
      reasons.push('✨ Nouveau !');
    }
  }

  // ========================================
  // 9. SCORING BASÉ SUR PROFIL UTILISATEUR
  // ========================================
  
  if (userProfile) {
    // Catégories favorites
    if (userProfile.favoriteCategories?.includes(activity.category)) {
      score += 20;
      reasons.push('❤️ Correspond à vos goûts');
    }

    // Pénalité si déjà visité récemment
    if (userProfile.visitedActivities?.includes(activity.id)) {
      score -= 25;
    }

    // Boost si aimé
    if (userProfile.likedActivities?.includes(activity.id)) {
      score += 15;
      reasons.push('❤️ Vous avez aimé');
    }

    // Éviter répétition récente
    if (userProfile.recentViews) {
      const recentView = userProfile.recentViews.find(v => v.activityId === activity.id);
      if (recentView) {
        const hoursSince = (Date.now() - recentView.timestamp) / (1000 * 60 * 60);
        if (hoursSince < 24) {
          score -= 20;
        }
      }
    }
  }

  // ========================================
  // 10. BOOST SI OUVERT MAINTENANT
  // ========================================
  
  const isOpen = isOpenNow(activity);
  if (isOpen) {
    score += 10;
  } else {
    score -= 15;
  }

  // ========================================
  // 11. FILTRES CATÉGORIE (PRÉFÉRENCES)
  // ========================================
  
  if (context.preferences?.categories && context.preferences.categories.length > 0) {
    if (!context.preferences.categories.includes(activity.category)) {
      score -= 50; // Pénalité forte si pas dans les catégories demandées
    } else {
      score += 10; // Boost si dans les catégories
    }
  }

  // Normaliser le score (0-100)
  score = Math.max(0, Math.min(100, score));

  // Prédire affluence
  const crowdLevel = predictCrowdLevel(activity, context);

  return {
    ...activity,
    score,
    reasons,
    isOpen,
    crowdLevel,
  };
}

// Charger et scorer toutes les activités
async function loadAndScoreActivities(
  context: UserContext,
  userProfile?: UserProfile
): Promise<ScoredActivity[]> {
  try {
    console.log('🔍 Loading activities from Firestore...');
    
    let activitiesQuery = query(collection(db, 'activities'));

    // Si filtres catégories, charger seulement ces catégories
    if (context.preferences?.categories && context.preferences.categories.length > 0) {
      if (context.preferences.categories.length === 1) {
        activitiesQuery = query(
          collection(db, 'activities'),
          where('category', '==', context.preferences.categories[0])
        );
      } else {
        activitiesQuery = query(
          collection(db, 'activities'),
          where('category', 'in', context.preferences.categories)
        );
      }
    }

    const snapshot = await getDocs(activitiesQuery);
    console.log(`📊 Found ${snapshot.size} activities in Firestore`);
    
    const activities = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
    })) as Activity[];

    // Scorer chaque activité
    const scoredActivities = activities.map(activity =>
      scoreActivity(activity, context, userProfile)
    );

    // Trier par score décroissant
    scoredActivities.sort((a, b) => b.score - a.score);

    console.log(`✅ Scored ${scoredActivities.length} activities`);
    console.log(`🏆 Top 3:`, scoredActivities.slice(0, 3).map(a => ({
      title: a.title,
      score: a.score,
      reasons: a.reasons
    })));

    return scoredActivities;
  } catch (error) {
    console.error('❌ Error loading activities:', error);
    return [];
  }
}

// Obtenir les recommandations personnalisées
export async function getPersonalizedRecommendations(
  context: UserContext = {},
  userProfile?: UserProfile,
  limitCount: number = 10
): Promise<ScoredActivity[]> {
  const now = new Date();
  const fullContext: UserContext = {
    hour: context.hour ?? now.getHours(),
    dayOfWeek: context.dayOfWeek ?? now.getDay(),
    location: context.location ?? { lat: 45.5017, lng: -73.5673 },
    budget: context.budget,
    mood: context.mood,
    preferences: context.preferences,
    weather: context.weather,
  };

  console.log('🧠 Getting personalized recommendations with context:', fullContext);

  const scored = await loadAndScoreActivities(fullContext, userProfile);

  return scored.slice(0, limitCount);
}

// Obtenir des recommandations par catégorie
export async function getRecommendationsByCategory(
  category: string,
  context: UserContext = {},
  limitCount: number = 5
): Promise<ScoredActivity[]> {
  const contextWithCategory = {
    ...context,
    preferences: {
      ...context.preferences,
      categories: [category],
    },
  };

  return getPersonalizedRecommendations(contextWithCategory, undefined, limitCount);
}

// Obtenir des activités gratuites
export async function getFreeActivities(
  context: UserContext = {},
  limitCount: number = 5
): Promise<ScoredActivity[]> {
  const contextWithBudget = {
    ...context,
    budget: 'free' as const,
  };

  return getPersonalizedRecommendations(contextWithBudget, undefined, limitCount * 2);
}

// Obtenir des activités proches
export async function getNearbyActivities(
  userLocation: { lat: number; lng: number },
  context: UserContext = {},
  limitCount: number = 5
): Promise<ScoredActivity[]> {
  const contextWithLocation = {
    ...context,
    location: userLocation,
  };

  return getPersonalizedRecommendations(contextWithLocation, undefined, limitCount * 2);
}

// Obtenir des activités par mood
export async function getActivitiesByMood(
  mood: 'romantic' | 'family' | 'friends' | 'solo' | 'adventure',
  context: UserContext = {},
  limitCount: number = 10
): Promise<ScoredActivity[]> {
  const contextWithMood = {
    ...context,
    mood,
  };

  return getPersonalizedRecommendations(contextWithMood, undefined, limitCount);
}