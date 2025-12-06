import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { collection, getDocs, limit, query } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import MapView, { Callout, Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import { SafeAreaView } from 'react-native-safe-area-context';
import { db } from '../../src/services/firebase';
import { Activity } from '../../src/types/Activity';

export default function MapScreen() {
  const router = useRouter();
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  // Centre de Montréal
  const MONTREAL_CENTER = {
    latitude: 45.5017,
    longitude: -73.5673,
    latitudeDelta: 0.1,
    longitudeDelta: 0.1,
  };

  useEffect(() => {
    loadActivities();
  }, []);

  const loadActivities = async () => {
    try {
      const q = query(collection(db, 'activities'), limit(100));
      const snapshot = await getDocs(q);
      
      const loadedActivities = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      } as Activity));
      
      setActivities(loadedActivities);
    } catch (error) {
      console.error('Error loading activities:', error);
    } finally {
      setLoading(false);
    }
  };

  const getCategoryColor = (category: string) => {
    const colors: Record<string, string> = {
      food: '#F59E0B',
      nightlife: '#8B5CF6',
      culture: '#EC4899',
      outdoor: '#10B981',
      sports: '#3B82F6',
      entertainment: '#EF4444',
      shopping: '#F97316',
    };
    return colors[category] || '#6B7280';
  };

  const getCategoryIcon = (category: string) => {
    const icons: Record<string, any> = {
      food: 'restaurant',
      nightlife: 'beer',
      culture: 'color-palette',
      outdoor: 'leaf',
      sports: 'fitness',
      entertainment: 'film',
      shopping: 'cart',
    };
    return icons[category] || 'location';
  };

  const filteredActivities = selectedCategory
    ? activities.filter(a => a.category === selectedCategory)
    : activities;

  const categories = [
    { key: 'food', label: 'Restaurants', emoji: '🍽️' },
    { key: 'nightlife', label: 'Bars', emoji: '🍺' },
    { key: 'culture', label: 'Culture', emoji: '🎨' },
    { key: 'outdoor', label: 'Outdoor', emoji: '🌳' },
    { key: 'sports', label: 'Sports', emoji: '💪' },
  ];

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Chargement de la carte...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Carte</Text>
        <Text style={styles.headerSubtitle}>
          {filteredActivities.length} activités
        </Text>
      </View>

      {/* Filtres catégories */}
      <View style={styles.filtersContainer}>
        <TouchableOpacity
          style={[styles.filterChip, !selectedCategory && styles.filterChipActive]}
          onPress={() => setSelectedCategory(null)}
        >
          <Text style={[styles.filterText, !selectedCategory && styles.filterTextActive]}>
            Tout
          </Text>
        </TouchableOpacity>
        
        {categories.map(cat => (
          <TouchableOpacity
            key={cat.key}
            style={[
              styles.filterChip,
              selectedCategory === cat.key && styles.filterChipActive
            ]}
            onPress={() => setSelectedCategory(cat.key)}
          >
            <Text style={styles.filterEmoji}>{cat.emoji}</Text>
            <Text
              style={[
                styles.filterText,
                selectedCategory === cat.key && styles.filterTextActive
              ]}
            >
              {cat.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Map */}
      <MapView
        style={styles.map}
        provider={PROVIDER_GOOGLE}
        initialRegion={MONTREAL_CENTER}
        showsUserLocation
        showsMyLocationButton
      >
        {filteredActivities.map((activity) => (
          <Marker
            key={activity.id}
            coordinate={{
              latitude: activity.location.lat,
              longitude: activity.location.lng,
            }}
            pinColor={getCategoryColor(activity.category)}
          >
            <View style={[styles.markerContainer, { backgroundColor: getCategoryColor(activity.category) }]}>
              <Ionicons
                name={getCategoryIcon(activity.category)}
                size={20}
                color="#FFFFFF"
              />
            </View>

            <Callout
              onPress={() => router.push(`/activity/${activity.id}`)}
              style={styles.callout}
            >
              <View style={styles.calloutContent}>
                {activity.imageUrl && (
                  <Image
                    source={{ uri: activity.imageUrl }}
                    style={styles.calloutImage}
                  />
                )}
                <View style={styles.calloutInfo}>
                  <Text style={styles.calloutTitle} numberOfLines={2}>
                    {activity.title}
                  </Text>
                  
                  <View style={styles.calloutDetails}>
                    {activity.rating && activity.rating > 0 && (
                      <View style={styles.calloutRating}>
                        <Ionicons name="star" size={12} color="#F59E0B" />
                        <Text style={styles.calloutRatingText}>
                          {activity.rating.toFixed(1)}
                        </Text>
                      </View>
                    )}
                    
                    <View style={styles.calloutPrice}>
                      <Ionicons name="cash-outline" size={12} color="#00A86B" />
                      <Text style={styles.calloutPriceText}>
                        {activity.priceType === 'free'
                          ? 'Gratuit'
                          : activity.minPrice
                            ? `${activity.minPrice}-${activity.maxPrice}$`
                            : '$$'}
                      </Text>
                    </View>
                  </View>

                  <Text style={styles.calloutTap}>Appuyez pour voir →</Text>
                </View>
              </View>
            </Callout>
          </Marker>
        ))}
      </MapView>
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

  // Header
  header: {
    padding: 20,
    paddingBottom: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 4,
  },

  // Filtres
  filtersContainer: {
    flexDirection: 'row',
    padding: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    gap: 8,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    gap: 4,
  },
  filterChipActive: {
    backgroundColor: '#00A86B',
  },
  filterEmoji: {
    fontSize: 14,
  },
  filterText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#4B5563',
  },
  filterTextActive: {
    color: '#FFFFFF',
  },

  // Map
  map: {
    flex: 1,
  },

  // Marqueur personnalisé
  markerContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
  },

  // Callout (bulle)
  callout: {
    width: 280,
  },
  calloutContent: {
    width: 280,
  },
  calloutImage: {
    width: '100%',
    height: 120,
    borderRadius: 8,
    marginBottom: 8,
  },
  calloutInfo: {
    paddingHorizontal: 4,
  },
  calloutTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 8,
  },
  calloutDetails: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 8,
  },
  calloutRating: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  calloutRatingText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1F2937',
  },
  calloutPrice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  calloutPriceText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#00A86B',
  },
  calloutTap: {
    fontSize: 12,
    color: '#6B7280',
    fontStyle: 'italic',
  },
});