import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { doc, getDoc } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { Dimensions, Image, Linking, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { db } from '../../src/services/firebase';
import { Activity } from '../../src/types/Activity';

const { width } = Dimensions.get('window');

export default function ActivityDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [activity, setActivity] = useState<Activity | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState(0);

  useEffect(() => {
    loadActivity();
  }, [id]);

  const loadActivity = async () => {
    try {
      const docRef = doc(db, 'activities', id);
      const docSnap = await getDoc(docRef);
      
      if (docSnap.exists()) {
        setActivity({ id: docSnap.id, ...docSnap.data() } as Activity);
      }
    } catch (error) {
      console.error('Error loading activity:', error);
    } finally {
      setLoading(false);
    }
  };

  const openInMaps = () => {
    if (activity) {
      const url = `https://www.google.com/maps/search/?api=1&query=${activity.location.lat},${activity.location.lng}`;
      Linking.openURL(url);
    }
  };

  const openWebsite = () => {
    if (activity?.sourceUrl) {
      Linking.openURL(activity.sourceUrl);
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

  if (!activity) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>Activité introuvable</Text>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <Text style={styles.backButtonText}>Retour</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const rating = activity.rating || 0;
  const ratingCount = activity.ratingCount || 0;
  const photos = activity.photos || [activity.imageUrl] || [];
  const currentPhoto = photos[selectedPhotoIndex] || 'https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?w=800';

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={styles.container}>
        <ScrollView showsVerticalScrollIndicator={false}>
          {/* Galerie Photos */}
          <View style={styles.photoGallery}>
            <Image
              source={{ uri: currentPhoto }}
              style={styles.mainPhoto}
            />
            
            <TouchableOpacity style={styles.backButtonFloat} onPress={() => router.back()}>
              <Ionicons name="arrow-back" size={24} color="#1F2937" />
            </TouchableOpacity>

            {/* Photo counter */}
            {photos.length > 1 && (
              <View style={styles.photoCounter}>
                <Text style={styles.photoCounterText}>
                  {selectedPhotoIndex + 1} / {photos.length}
                </Text>
              </View>
            )}
            
            <View style={styles.categoryBadge}>
              <Text style={styles.categoryText}>
                {activity.category === 'food' && '🍽️ Restaurant'}
                {activity.category === 'nightlife' && '🍺 Bar'}
                {activity.category === 'culture' && '🎨 Culture'}
                {activity.category === 'outdoor' && '🌳 Outdoor'}
                {activity.category === 'sports' && '💪 Sport'}
                {activity.category === 'entertainment' && '🎬 Divertissement'}
                {activity.category === 'shopping' && '🛍️ Shopping'}
              </Text>
            </View>
          </View>

          {/* Thumbnails */}
          {photos.length > 1 && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.thumbnailsContainer}
              contentContainerStyle={styles.thumbnailsContent}
            >
              {photos.map((photo, index) => (
                <TouchableOpacity
                  key={index}
                  onPress={() => setSelectedPhotoIndex(index)}
                  style={[
                    styles.thumbnail,
                    selectedPhotoIndex === index && styles.thumbnailActive
                  ]}
                >
                  <Image source={{ uri: photo }} style={styles.thumbnailImage} />
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}

          {/* Content */}
          <View style={styles.content}>
            {/* Title & Rating */}
            <View style={styles.header}>
              <Text style={styles.title}>{activity.title}</Text>
              {rating > 0 && (
                <View style={styles.ratingContainer}>
                  <Ionicons name="star" size={16} color="#F59E0B" />
                  <Text style={styles.ratingText}>{rating.toFixed(1)}</Text>
                  {ratingCount > 0 && (
                    <Text style={styles.ratingCount}>({ratingCount} avis)</Text>
                  )}
                </View>
              )}
            </View>

            {/* Quick Info */}
            <View style={styles.quickInfo}>
              <View style={styles.infoCard}>
                <Ionicons name="cash-outline" size={20} color="#00A86B" />
                <View style={styles.infoTextContainer}>
                  <Text style={styles.infoLabel}>Prix</Text>
                  <Text style={styles.infoValue}>
                    {activity.priceType === 'free' 
                      ? 'Gratuit' 
                      : activity.minPrice 
                        ? `${activity.minPrice}$ - ${activity.maxPrice}$`
                        : '$$'
                    }
                  </Text>
                </View>
              </View>

              <View style={styles.infoCard}>
                <Ionicons name="location-outline" size={20} color="#3B82F6" />
                <View style={styles.infoTextContainer}>
                  <Text style={styles.infoLabel}>Quartier</Text>
                  <Text style={styles.infoValue}>
                    {activity.location.neighborhood || 'Montréal'}
                  </Text>
                </View>
              </View>
            </View>

            {/* Description */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>À propos</Text>
              <Text style={styles.description}>{activity.description}</Text>
            </View>

            {/* Tips/Avis */}
            {activity.tips && activity.tips.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>💬 Ce que disent les gens</Text>
                {activity.tips.slice(0, 3).map((tip, index) => (
                  <View key={index} style={styles.tipCard}>
                    <Text style={styles.tipText}>"{tip}"</Text>
                  </View>
                ))}
              </View>
            )}

            {/* Tags */}
            {activity.tags && activity.tags.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Catégories</Text>
                <View style={styles.tagsContainer}>
                  {activity.tags.slice(0, 5).map((tag, index) => (
                    <View key={index} style={styles.tag}>
                      <Text style={styles.tagText}>{tag}</Text>
                    </View>
                  ))}
                </View>
              </View>
            )}

            {/* Adresse */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Adresse</Text>
              <View style={styles.addressCard}>
                <Ionicons name="location" size={20} color="#EF4444" />
                <View style={styles.addressTextContainer}>
                  <Text style={styles.addressText}>
                    {activity.location.address || 'Adresse non disponible'}
                  </Text>
                  <Text style={styles.addressCity}>{activity.location.city}</Text>
                </View>
              </View>
            </View>

            {/* Action Buttons */}
            <View style={styles.actionButtons}>
              <TouchableOpacity style={styles.primaryButton} onPress={openInMaps}>
                <Ionicons name="navigate" size={20} color="#FFFFFF" />
                <Text style={styles.primaryButtonText}>Itinéraire</Text>
              </TouchableOpacity>

              {activity.sourceUrl && (
                <TouchableOpacity style={styles.secondaryButton} onPress={openWebsite}>
                  <Ionicons name="globe-outline" size={20} color="#00A86B" />
                  <Text style={styles.secondaryButtonText}>Site web</Text>
                </TouchableOpacity>
              )}
            </View>

            {/* Source */}
            <View style={styles.sourceInfo}>
              <Text style={styles.sourceText}>
                Données via {activity.sourceApi === 'foursquare' ? 'Foursquare' : activity.sourceApi}
              </Text>
            </View>
          </View>
        </ScrollView>
      </View>
    </>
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
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorText: {
    fontSize: 18,
    color: '#EF4444',
    marginBottom: 20,
  },
  backButton: {
    backgroundColor: '#00A86B',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  backButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },

  // Photo Gallery
  photoGallery: {
    position: 'relative',
    width: '100%',
    height: 350,
  },
  mainPhoto: {
    width: '100%',
    height: '100%',
  },
  backButtonFloat: {
    position: 'absolute',
    top: 50,
    left: 20,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 5,
  },
  photoCounter: {
    position: 'absolute',
    top: 50,
    right: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  photoCounterText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  categoryBadge: {
    position: 'absolute',
    bottom: 20,
    left: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  categoryText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },

  // Thumbnails
  thumbnailsContainer: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  thumbnailsContent: {
    padding: 12,
    gap: 8,
  },
  thumbnail: {
    width: 80,
    height: 80,
    borderRadius: 8,
    overflow: 'hidden',
    marginRight: 8,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  thumbnailActive: {
    borderColor: '#00A86B',
  },
  thumbnailImage: {
    width: '100%',
    height: '100%',
  },

  // Content
  content: {
    padding: 20,
  },
  header: {
    marginBottom: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 8,
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  ratingText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
  },
  ratingCount: {
    fontSize: 14,
    color: '#6B7280',
  },

  // Quick Info
  quickInfo: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  infoCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 12,
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  infoTextContainer: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 2,
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
  },

  // Sections
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 12,
  },
  description: {
    fontSize: 15,
    color: '#4B5563',
    lineHeight: 22,
  },

  // Tips
  tipCard: {
    backgroundColor: '#F3F4F6',
    padding: 12,
    borderRadius: 12,
    marginBottom: 8,
    borderLeftWidth: 3,
    borderLeftColor: '#00A86B',
  },
  tipText: {
    fontSize: 14,
    color: '#4B5563',
    fontStyle: 'italic',
    lineHeight: 20,
  },

  // Tags
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tag: {
    backgroundColor: '#E5E7EB',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  tagText: {
    fontSize: 13,
    color: '#4B5563',
    fontWeight: '500',
  },

  // Address
  addressCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 12,
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  addressTextContainer: {
    flex: 1,
  },
  addressText: {
    fontSize: 15,
    color: '#1F2937',
    fontWeight: '500',
    marginBottom: 4,
  },
  addressCity: {
    fontSize: 13,
    color: '#6B7280',
  },

  // Action Buttons
  actionButtons: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
  },
  primaryButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#00A86B',
    paddingVertical: 16,
    borderRadius: 12,
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  secondaryButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    paddingVertical: 16,
    borderRadius: 12,
    gap: 8,
    borderWidth: 2,
    borderColor: '#00A86B',
  },
  secondaryButtonText: {
    color: '#00A86B',
    fontSize: 16,
    fontWeight: '600',
  },

  // Source
  sourceInfo: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  sourceText: {
    fontSize: 12,
    color: '#9CA3AF',
  },
});