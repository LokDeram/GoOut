import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SwipeListView } from 'react-native-swipe-list-view';
import { useAuth } from '../../src/contexts/AuthContext';
import { getUserFavoritesWithDetails, removeFromFavorites } from '../../src/services/Favoriteservice';
import { Activity } from '../../src/types/Activity';

interface FavoriteWithActivity {
  id: string;
  activityId: string;
  activity: Activity;
}

export default function FavoritesScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [favorites, setFavorites] = useState<FavoriteWithActivity[]>([]);
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      if (user) {
        loadFavorites();
      } else {
        setLoading(false);
      }
    }, [user])
  );

  const loadFavorites = async () => {
    if (!user) return;
    
    try {
      setLoading(true);
      const userFavorites = await getUserFavoritesWithDetails(user.uid);
      setFavorites(userFavorites);
    } catch (error) {
      console.error('Error loading favorites:', error);
      Alert.alert('Erreur', 'Impossible de charger les favoris');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (favoriteId: string, activityId: string, activityTitle: string) => {
    if (!user) return;

    Alert.alert(
      'Retirer des favoris',
      `Voulez-vous retirer "${activityTitle}" de vos favoris ?`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: async () => {
            try {
              await removeFromFavorites(user.uid, activityId);
              setFavorites(prev => prev.filter(f => f.id !== favoriteId));
            } catch (error) {
              console.error('Error removing favorite:', error);
              Alert.alert('Erreur', 'Impossible de supprimer le favori');
            }
          },
        },
      ]
    );
  };

  const renderItem = ({ item }: { item: FavoriteWithActivity }) => {
    const activity = item.activity;

    return (
      <TouchableOpacity
        style={styles.favoriteCard}
        onPress={() => router.push(`/activity/${activity.id}`)}
        activeOpacity={0.7}
      >
        <Image
          source={{ uri: activity.imageUrl || 'https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?w=800' }}
          style={styles.image}
        />
        
        <View style={styles.content}>
          <View style={styles.cardHeader}>
            <Text style={styles.title} numberOfLines={2}>
              {activity.title}
            </Text>
            
            <View style={styles.categoryBadge}>
              <Text style={styles.categoryText}>
                {activity.category === 'food' && '🍽️'}
                {activity.category === 'nightlife' && '🍺'}
                {activity.category === 'culture' && '🎨'}
                {activity.category === 'outdoor' && '🌳'}
                {activity.category === 'sports' && '💪'}
                {activity.category === 'entertainment' && '🎬'}
              </Text>
            </View>
          </View>

          <View style={styles.details}>
            {activity.rating && activity.rating > 0 && (
              <View style={styles.ratingContainer}>
                <Ionicons name="star" size={14} color="#F59E0B" />
                <Text style={styles.ratingText}>{activity.rating.toFixed(1)}</Text>
              </View>
            )}

            <View style={styles.priceContainer}>
              <Ionicons name="cash-outline" size={14} color="#00A86B" />
              <Text style={styles.priceText}>
                {activity.priceType === 'free'
                  ? 'Gratuit'
                  : activity.minPrice
                    ? `${activity.minPrice}-${activity.maxPrice}$`
                    : '$$'}
              </Text>
            </View>

            <View style={styles.locationContainer}>
              <Ionicons name="location-outline" size={14} color="#6B7280" />
              <Text style={styles.locationText} numberOfLines={1}>
                {activity.location.neighborhood || 'Montréal'}
              </Text>
            </View>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const renderHiddenItem = ({ item }: { item: FavoriteWithActivity }) => (
    <View style={styles.hiddenContainer}>
      <TouchableOpacity
        style={styles.deleteButton}
        onPress={() => handleDelete(item.id, item.activityId, item.activity.title)}
      >
        <Ionicons name="trash" size={24} color="#FFFFFF" />
        <Text style={styles.deleteButtonText}>Supprimer</Text>
      </TouchableOpacity>
    </View>
  );

  // Si pas connecté
  if (!user) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Favoris</Text>
        </View>
        
        <View style={styles.emptyContainer}>
          <Ionicons name="heart-outline" size={80} color="#D1D5DB" />
          <Text style={styles.emptyTitle}>Connectez-vous pour voir vos favoris</Text>
          <Text style={styles.emptySubtitle}>
            Sauvegardez vos activités préférées pour les retrouver facilement
          </Text>
          <TouchableOpacity
            style={styles.loginButton}
            onPress={() => router.push('/profile')}
          >
            <Text style={styles.loginButtonText}>Se connecter</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // Si chargement
  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Favoris</Text>
        </View>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Chargement...</Text>
        </View>
      </SafeAreaView>
    );
  }

  // Si pas de favoris
  if (favorites.length === 0) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Favoris</Text>
          <Text style={styles.headerSubtitle}>Aucun favori</Text>
        </View>
        
        <View style={styles.emptyContainer}>
          <Ionicons name="heart-outline" size={80} color="#D1D5DB" />
          <Text style={styles.emptyTitle}>Aucun favori pour le moment</Text>
          <Text style={styles.emptySubtitle}>
            Explorez les activités et ajoutez-les à vos favoris !
          </Text>
          <TouchableOpacity
            style={styles.exploreButton}
            onPress={() => router.push('/')}
          >
            <Text style={styles.exploreButtonText}>Explorer</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Favoris</Text>
        <Text style={styles.headerSubtitle}>{favorites.length} activité{favorites.length > 1 ? 's' : ''}</Text>
      </View>

      <Text style={styles.swipeHint}>← Glissez pour supprimer</Text>

      <SwipeListView
        data={favorites}
        renderItem={renderItem}
        renderHiddenItem={renderHiddenItem}
        rightOpenValue={-100}
        disableRightSwipe
        contentContainerStyle={styles.listContent}
        keyExtractor={(item) => item.id}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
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

  swipeHint: {
    padding: 12,
    paddingHorizontal: 20,
    fontSize: 12,
    color: '#9CA3AF',
    fontStyle: 'italic',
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

  // Empty state
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1F2937',
    marginTop: 20,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 8,
    textAlign: 'center',
    lineHeight: 20,
  },
  loginButton: {
    marginTop: 24,
    backgroundColor: '#00A86B',
    paddingHorizontal: 32,
    paddingVertical: 12,
    borderRadius: 12,
  },
  loginButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  exploreButton: {
    marginTop: 24,
    backgroundColor: '#00A86B',
    paddingHorizontal: 32,
    paddingVertical: 12,
    borderRadius: 12,
  },
  exploreButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },

  // List
  listContent: {
    padding: 16,
    gap: 16,
  },

  // Card
  favoriteCard: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  image: {
    width: 100,
    height: '100%',
  },
  content: {
    flex: 1,
    padding: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  title: {
    flex: 1,
    fontSize: 16,
    fontWeight: '700',
    color: '#1F2937',
    marginRight: 8,
  },
  categoryBadge: {
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  categoryText: {
    fontSize: 14,
  },
  details: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  ratingText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1F2937',
  },
  priceContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  priceText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#00A86B',
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flex: 1,
  },
  locationText: {
    fontSize: 12,
    color: '#6B7280',
    flex: 1,
  },

  // Hidden (swipe)
  hiddenContainer: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    marginBottom: 16,
  },
  deleteButton: {
    backgroundColor: '#EF4444',
    justifyContent: 'center',
    alignItems: 'center',
    width: 100,
    height: '100%',
    borderTopRightRadius: 12,
    borderBottomRightRadius: 12,
  },
  deleteButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 4,
  },
});