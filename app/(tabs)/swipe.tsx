import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { collection, getDocs, limit, query, where } from 'firebase/firestore';
import { useEffect, useRef, useState } from 'react';
import { Animated, Dimensions, Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { PanGestureHandler, State } from 'react-native-gesture-handler';
import { SafeAreaView } from 'react-native-safe-area-context';
import AuthModal from '../../src/components/AuthModal';
import FilterModal from '../../src/components/FilterModal';
import { useAuth } from '../../src/contexts/AuthContext';
import { addToFavorites, isFavorite } from '../../src/services/Favoriteservice';
import { db } from '../../src/services/firebase';
import { Activity } from '../../src/types/Activity';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const SWIPE_THRESHOLD = SCREEN_WIDTH * 0.25;
const DAILY_LIMIT = 30;

export default function SwipeScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [activities, setActivities] = useState<Activity[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [currentPhotoIndex, setCurrentPhotoIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [selectedCategories, setSelectedCategories] = useState<string[]>(['food', 'nightlife', 'culture', 'outdoor', 'sports']);
  const [swipeCount, setSwipeCount] = useState(0);
  const translateX = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    loadPreferences();
  }, []);

  const loadPreferences = async () => {
    try {
      const saved = await AsyncStorage.getItem('swipe_categories');
      if (saved) {
        const categories = JSON.parse(saved);
        setSelectedCategories(categories);
        await loadActivities(categories);
      } else {
        await loadActivities(selectedCategories);
      }

      // Charger le compteur
      const today = new Date().toDateString();
      const savedCount = await AsyncStorage.getItem(`swipe_count_${today}`);
      setSwipeCount(savedCount ? parseInt(savedCount) : 0);
    } catch (error) {
      console.error('Error loading preferences:', error);
      setLoading(false);
    }
  };

  const loadActivities = async (categories: string[]) => {
    try {
      console.log('🔍 Loading activities for categories:', categories);
      
      let activitiesQuery;
      
      if (categories.length === 5) {
        // Toutes les catégories
        activitiesQuery = query(collection(db, 'activities'), limit(DAILY_LIMIT * 2));
      } else if (categories.length === 1) {
        // Une seule catégorie
        activitiesQuery = query(
          collection(db, 'activities'),
          where('category', '==', categories[0]),
          limit(DAILY_LIMIT * 2)
        );
      } else {
        // Plusieurs catégories
        activitiesQuery = query(
          collection(db, 'activities'),
          where('category', 'in', categories),
          limit(DAILY_LIMIT * 2)
        );
      }

      const snapshot = await getDocs(activitiesQuery);
      
      const loadedActivities = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      } as Activity));
      
      console.log('✅ Loaded', loadedActivities.length, 'activities');
      setActivities(loadedActivities);
    } catch (error) {
      console.error('❌ Error loading activities:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleApplyFilters = async (categories: string[]) => {
    console.log('🎯 Applying filters:', categories);
    setSelectedCategories(categories);
    setCurrentIndex(0);
    setCurrentPhotoIndex(0);
    setLoading(true);
    
    // Sauvegarder les préférences
    await AsyncStorage.setItem('swipe_categories', JSON.stringify(categories));
    
    // Recharger les activités
    await loadActivities(categories);
  };

  const incrementSwipeCount = async () => {
    const today = new Date().toDateString();
    const newCount = swipeCount + 1;
    setSwipeCount(newCount);
    await AsyncStorage.setItem(`swipe_count_${today}`, newCount.toString());
  };

  const handleSwipeRight = async () => {
    if (!user) {
      setShowAuthModal(true);
      resetCard();
      return;
    }

    const activity = activities[currentIndex];
    
    try {
      const alreadyFavorite = await isFavorite(user.uid, activity.id);
      
      if (!alreadyFavorite) {
        await addToFavorites(user.uid, activity.id);
      }
      
      await incrementSwipeCount();
      nextCard();
    } catch (error) {
      console.error('Error adding to favorites:', error);
      resetCard();
    }
  };

  const handleSwipeLeft = async () => {
    await incrementSwipeCount();
    nextCard();
  };

  const nextCard = () => {
    setCurrentIndex(prev => prev + 1);
    setCurrentPhotoIndex(0);
    translateX.setValue(0);
    scale.setValue(1);
  };

  const resetCard = () => {
    Animated.spring(translateX, {
      toValue: 0,
      useNativeDriver: true,
    }).start();

    Animated.spring(scale, {
      toValue: 1,
      useNativeDriver: true,
    }).start();
  };

  const onGestureEvent = Animated.event(
    [{ nativeEvent: { translationX: translateX, translationY: translateY } }],
    { useNativeDriver: true }
  );

  const onHandlerStateChange = (event: any) => {
    if (event.nativeEvent.state === State.END) {
      const { translationX, velocityX } = event.nativeEvent;

      if (Math.abs(velocityX) > 1000 || Math.abs(translationX) > SWIPE_THRESHOLD) {
        const direction = translationX > 0 ? SCREEN_WIDTH : -SCREEN_WIDTH;
        
        Animated.parallel([
          Animated.timing(translateX, {
            toValue: direction,
            duration: 200,
            useNativeDriver: true,
          }),
          Animated.timing(scale, {
            toValue: 0.8,
            duration: 200,
            useNativeDriver: true,
          })
        ]).start(() => {
          if (direction > 0) {
            handleSwipeRight();
          } else {
            handleSwipeLeft();
          }
        });
      } else {
        resetCard();
      }
    }
  };

  const handleLikePress = () => {
    Animated.parallel([
      Animated.timing(translateX, {
        toValue: SCREEN_WIDTH,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(scale, {
        toValue: 0.8,
        duration: 300,
        useNativeDriver: true,
      })
    ]).start(() => handleSwipeRight());
  };

  const handlePassPress = () => {
    Animated.parallel([
      Animated.timing(translateX, {
        toValue: -SCREEN_WIDTH,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(scale, {
        toValue: 0.8,
        duration: 300,
        useNativeDriver: true,
      })
    ]).start(() => handleSwipeLeft());
  };

  const handlePhotoTap = (side: 'left' | 'right') => {
    const activity = activities[currentIndex];
    const photos = activity.photos && activity.photos.length > 0 
      ? activity.photos 
      : [activity.imageUrl];
    
    if (side === 'right' && currentPhotoIndex < photos.length - 1) {
      setCurrentPhotoIndex(prev => prev + 1);
    } else if (side === 'left' && currentPhotoIndex > 0) {
      setCurrentPhotoIndex(prev => prev - 1);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Chargement...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (currentIndex >= activities.length || swipeCount >= DAILY_LIMIT) {
    const isLimitReached = swipeCount >= DAILY_LIMIT;

    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyEmoji}>{isLimitReached ? '⏰' : '✅'}</Text>
          <Text style={styles.emptyTitle}>
            {isLimitReached 
              ? 'Limite quotidienne atteinte !' 
              : 'Plus d\'activités pour ces catégories !'}
          </Text>
          <Text style={styles.emptySubtitle}>
            {isLimitReached
              ? `Vous avez swipé ${swipeCount} activités aujourd'hui.\nRevenez demain !`
              : 'Essayez de sélectionner d\'autres catégories'}
          </Text>
          
          <View style={styles.statsBox}>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{swipeCount}</Text>
              <Text style={styles.statLabel}>Swipes aujourd'hui</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{DAILY_LIMIT - swipeCount}</Text>
              <Text style={styles.statLabel}>Restants</Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.filterButton}
            onPress={() => setShowFilterModal(true)}
          >
            <Ionicons name="options" size={20} color="#00A86B" />
            <Text style={styles.filterButtonText}>Changer les filtres</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.reloadButton}
            onPress={async () => {
              const today = new Date().toDateString();
              await AsyncStorage.setItem(`swipe_count_${today}`, '0');
              setCurrentIndex(0);
              setSwipeCount(0);
              loadPreferences();
            }}
          >
            <Text style={styles.reloadButtonText}>🔄 Recharger (Dev)</Text>
          </TouchableOpacity>
        </View>

        <FilterModal
          visible={showFilterModal}
          selectedCategories={selectedCategories}
          onClose={() => setShowFilterModal(false)}
          onApply={handleApplyFilters}
        />
      </SafeAreaView>
    );
  }

  const activity = activities[currentIndex];
  const photos = activity.photos && activity.photos.length > 0 
    ? activity.photos 
    : [activity.imageUrl];
  const currentPhoto = photos[currentPhotoIndex];

  const rotateInterpolation = translateX.interpolate({
    inputRange: [-SCREEN_WIDTH / 2, 0, SCREEN_WIDTH / 2],
    outputRange: ['-10deg', '0deg', '10deg'],
  });

  const likeOpacity = translateX.interpolate({
    inputRange: [0, SWIPE_THRESHOLD],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });

  const nopeOpacity = translateX.interpolate({
    inputRange: [-SWIPE_THRESHOLD, 0],
    outputRange: [1, 0],
    extrapolate: 'clamp',
  });

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.filterIcon}
          onPress={() => setShowFilterModal(true)}
        >
          <Ionicons name="options-outline" size={24} color="#1F2937" />
          {selectedCategories.length < 5 && (
            <View style={styles.filterBadge}>
              <Text style={styles.filterBadgeText}>{selectedCategories.length}</Text>
            </View>
          )}
        </TouchableOpacity>
        
        <View style={styles.counterBadge}>
          <Ionicons name="flash" size={16} color="#F59E0B" />
          <Text style={styles.counterText}>
            {DAILY_LIMIT - swipeCount} restants
          </Text>
        </View>

        <TouchableOpacity onPress={() => router.push('/(tabs)/favorites')}>
          <Ionicons name="heart-outline" size={24} color="#1F2937" />
        </TouchableOpacity>
      </View>

      {/* Card Container */}
      <View style={styles.cardContainer}>
        <PanGestureHandler
          onGestureEvent={onGestureEvent}
          onHandlerStateChange={onHandlerStateChange}
        >
          <Animated.View
            style={[
              styles.card,
              {
                transform: [
                  { translateX },
                  { rotate: rotateInterpolation },
                  { scale },
                ],
              },
            ]}
          >
            {/* Image */}
            <View style={styles.imageWrapper}>
              <Image
                key={`photo-${currentIndex}-${currentPhotoIndex}`}
                source={{ uri: currentPhoto || 'https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?w=800' }}
                style={styles.cardImage}
                resizeMode="cover"
              />
            </View>

            {/* Zones de tap */}
            <TouchableOpacity
              style={styles.photoTapLeft}
              onPress={() => handlePhotoTap('left')}
              activeOpacity={1}
            />

            <TouchableOpacity
              style={styles.photoTapRight}
              onPress={() => handlePhotoTap('right')}
              activeOpacity={1}
            />

            {/* Dots */}
            {photos.length > 1 && (
              <View style={styles.dotsContainer}>
                {photos.map((_, index) => (
                  <View
                    key={index}
                    style={[
                      styles.dot,
                      index === currentPhotoIndex && styles.dotActive
                    ]}
                  />
                ))}
              </View>
            )}

            {/* Overlays */}
            <Animated.View style={[styles.likeOverlay, { opacity: likeOpacity }]}>
              <Text style={styles.likeText}>LIKE</Text>
            </Animated.View>

            <Animated.View style={[styles.nopeOverlay, { opacity: nopeOpacity }]}>
              <Text style={styles.nopeText}>NOPE</Text>
            </Animated.View>

            {/* Infos */}
            <View style={styles.infoContainer}>
              <View style={styles.infoContent}>
                <Text style={styles.title} numberOfLines={1}>
                  {activity.title}
                </Text>
                
                {activity.location.neighborhood ? (
                  <View style={styles.locationRow}>
                    <Ionicons name="location" size={16} color="#6B7280" />
                    <Text style={styles.locationText}>
                      {activity.location.neighborhood}
                    </Text>
                  </View>
                ) : null}

                <View style={styles.tagsRow}>
                  {activity.rating && activity.rating > 0 ? (
                    <View style={styles.tag}>
                      <Ionicons name="star" size={12} color="#F59E0B" />
                      <Text style={styles.tagText}>{activity.rating.toFixed(1)}</Text>
                    </View>
                  ) : null}

                  <View style={styles.tag}>
                    <Text style={styles.tagText}>
                      {activity.priceType === 'free' ? '🎉 Gratuit' : `💰 ${activity.minPrice}$`}
                    </Text>
                  </View>
                </View>
              </View>

              <TouchableOpacity
                style={styles.infoButton}
                onPress={() => router.push(`/activity/${activity.id}`)}
              >
                <Ionicons name="chevron-up" size={24} color="#00A86B" />
              </TouchableOpacity>
            </View>
          </Animated.View>
        </PanGestureHandler>
      </View>

      {/* Boutons */}
      <View style={styles.buttonsContainer}>
        <TouchableOpacity 
          style={[styles.actionButton, styles.largeButton]}
          onPress={handlePassPress}
        >
          <Ionicons name="close" size={36} color="#EF4444" />
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.actionButton}
          onPress={() => router.push(`/activity/${activity.id}`)}
        >
          <Ionicons name="information-circle" size={32} color="#3B82F6" />
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.actionButton, styles.largeButton]}
          onPress={handleLikePress}
        >
          <Ionicons name="heart" size={36} color="#00A86B" />
        </TouchableOpacity>
      </View>

      <AuthModal
        visible={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        onSuccess={() => setShowAuthModal(false)}
      />

      <FilterModal
        visible={showFilterModal}
        selectedCategories={selectedCategories}
        onClose={() => setShowFilterModal(false)}
        onApply={handleApplyFilters}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: '#6B7280',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  filterIcon: {
    position: 'relative',
  },
  filterBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: '#00A86B',
    width: 18,
    height: 18,
    borderRadius: 9,
    justifyContent: 'center',
    alignItems: 'center',
  },
  filterBadgeText: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  counterBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  counterText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#92400E',
  },
  cardContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  card: {
    width: SCREEN_WIDTH - 32,
    height: SCREEN_HEIGHT * 0.62,
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 10,
    overflow: 'hidden',
  },
  imageWrapper: {
    width: '100%',
    height: '75%',
  },
  cardImage: {
    width: '100%',
    height: '100%',
    backgroundColor: '#000',
  },
  photoTapLeft: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: '25%',
    width: '35%',
  },
  photoTapRight: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: '25%',
    width: '35%',
  },
  dotsContainer: {
    position: 'absolute',
    top: 12,
    left: 12,
    right: 12,
    flexDirection: 'row',
    gap: 4,
  },
  dot: {
    flex: 1,
    height: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.5)',
    borderRadius: 2,
  },
  dotActive: {
    backgroundColor: '#FFFFFF',
  },
  likeOverlay: {
    position: 'absolute',
    top: 80,
    right: 30,
    borderWidth: 4,
    borderColor: '#00A86B',
    borderRadius: 12,
    paddingHorizontal: 20,
    paddingVertical: 10,
    transform: [{ rotate: '20deg' }],
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
  },
  likeText: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#00A86B',
  },
  nopeOverlay: {
    position: 'absolute',
    top: 80,
    left: 30,
    borderWidth: 4,
    borderColor: '#EF4444',
    borderRadius: 12,
    paddingHorizontal: 20,
    paddingVertical: 10,
    transform: [{ rotate: '-20deg' }],
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
  },
  nopeText: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#EF4444',
  },
  infoContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  infoContent: {
    flex: 1,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 4,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 8,
  },
  locationText: {
    fontSize: 15,
    color: '#6B7280',
  },
  tagsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
  },
  tagText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1F2937',
  },
  infoButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    borderWidth: 2,
    borderColor: '#F3F4F6',
  },
  buttonsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 20,
    paddingVertical: 24,
    paddingHorizontal: 40,
  },
  actionButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  largeButton: {
    width: 64,
    height: 64,
    borderRadius: 32,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyEmoji: {
    fontSize: 80,
    marginBottom: 20,
  },
  emptyTitle: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#1F2937',
    textAlign: 'center',
    marginBottom: 12,
  },
  emptySubtitle: {
    fontSize: 15,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 30,
  },
  statsBox: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#00A86B',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 13,
    color: '#6B7280',
  },
  statDivider: {
    width: 1,
    backgroundColor: '#E5E7EB',
    marginHorizontal: 20,
  },
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#00A86B',
    marginBottom: 12,
  },
  filterButtonText: {
    color: '#00A86B',
    fontSize: 16,
    fontWeight: '600',
  },
  reloadButton: {
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 16,
  },
  reloadButtonText: {
    color: '#6B7280',
    fontSize: 14,
    fontWeight: '600',
  },
});