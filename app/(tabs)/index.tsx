import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Dimensions, Image, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  getActivitiesByMood,
  getFreeActivities,
  getNearbyActivities,
  getPersonalizedRecommendations
} from '../../src/services/recommendationService';

const { width } = Dimensions.get('window');
const CARD_WIDTH = width * 0.7;

interface ScoredActivity {
  id: string;
  title: string;
  category: string;
  location: { lat: number; lng: number; address: string; city: string; neighborhood?: string };
  priceType: 'free' | 'paid';
  minPrice?: number;
  imageUrl?: string;
  score: number;
  reasons: string[];
  isOpen?: boolean;
}

type MoodFilter = 'all' | 'romantic' | 'family' | 'friends' | 'nightlife';

const MOOD_FILTERS = [
  { id: 'all' as MoodFilter, name: 'Pour vous', emoji: '✨', color: '#00A86B' },
  { id: 'romantic' as MoodFilter, name: 'Date', emoji: '💝', color: '#EC4899' },
  { id: 'family' as MoodFilter, name: 'Famille', emoji: '👨‍👩‍👧', color: '#F59E0B' },
  { id: 'friends' as MoodFilter, name: 'Amis', emoji: '👥', color: '#3B82F6' },
  { id: 'nightlife' as MoodFilter, name: 'Nightlife', emoji: '🌙', color: '#8B5CF6' },
];

export default function HomeScreen() {
  const [forYou, setForYou] = useState<ScoredActivity[]>([]);
  const [freeActivities, setFreeActivities] = useState<ScoredActivity[]>([]);
  const [nearbyActivities, setNearbyActivities] = useState<ScoredActivity[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedMood, setSelectedMood] = useState<MoodFilter>('all');
  const router = useRouter();

  useEffect(() => {
    loadRecommendations();
  }, []);

  const loadRecommendations = async (mood: MoodFilter = 'all') => {
    try {
      console.log('🧠 Chargement des recommandations...');

      let personalizedPromise;

      if (mood === 'all') {
        // Recommandations personnalisées générales
        personalizedPromise = getPersonalizedRecommendations({}, undefined, 10);
      } else if (mood === 'nightlife') {
        // Filtrer par catégorie nightlife
        personalizedPromise = getPersonalizedRecommendations(
          { 
            mood: 'friends',
            preferences: { categories: ['nightlife'] }
          }, 
          undefined, 
          10
        );
      } else {
        // Filtrer par mood
        personalizedPromise = getActivitiesByMood(
          mood as 'romantic' | 'family' | 'friends',
          {},
          10
        );
      }

      const freePromise = getFreeActivities({}, 5);
      const nearbyPromise = getNearbyActivities({ lat: 45.5017, lng: -73.5673 }, {}, 5);

      const [personalized, free, nearby] = await Promise.all([
        personalizedPromise,
        freePromise,
        nearbyPromise,
      ]);

      setForYou(personalized);
      setFreeActivities(free);
      setNearbyActivities(nearby);

      console.log('✅ Recommandations chargées:', {
        forYou: personalized.length,
        free: free.length,
        nearby: nearby.length,
      });
    } catch (error) {
      console.error('❌ Erreur chargement recommandations:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleMoodChange = async (mood: MoodFilter) => {
    setSelectedMood(mood);
    setLoading(true);
    await loadRecommendations(mood);
  };

  const handleSurpriseMe = () => {
    if (forYou.length > 0) {
      const randomActivity = forYou[Math.floor(Math.random() * forYou.length)];
      router.push(`/activity/${randomActivity.id}`);
    }
  };

  const renderActivityCard = (activity: ScoredActivity, showReason = false) => (
    <TouchableOpacity
      key={activity.id}
      style={styles.card}
      onPress={() => router.push(`/activity/${activity.id}`)}
    >
      <Image
        source={{ uri: activity.imageUrl || 'https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?w=800' }}
        style={styles.cardImage}
      />
      
      {/* Badge "Ouvert" */}
      {activity.isOpen && (
        <View style={styles.openBadge}>
          <View style={styles.openDot} />
          <Text style={styles.openText}>Ouvert</Text>
        </View>
      )}

      {/* Badge de recommandation */}
      {showReason && activity.reasons.length > 0 && (
        <View style={styles.reasonBadge}>
          <Text style={styles.reasonText}>{activity.reasons[0]}</Text>
        </View>
      )}

      {/* Score */}
      {activity.score > 70 && (
        <View style={styles.scoreBadge}>
          <Ionicons name="star" size={12} color="#FFFFFF" />
          <Text style={styles.scoreText}>{Math.round(activity.score)}</Text>
        </View>
      )}

      <View style={styles.cardContent}>
        <Text style={styles.cardTitle} numberOfLines={1}>
          {activity.title}
        </Text>
        <View style={styles.cardMeta}>
          <View style={styles.priceTag}>
            <Text style={styles.priceText}>
              {activity.priceType === 'free' ? '🎉 GRATUIT' : `💰 ${activity.minPrice}$+`}
            </Text>
          </View>
          <View style={styles.distanceTag}>
            <Ionicons name="location" size={12} color="#6B7280" />
            <Text style={styles.distanceText}>
              {activity.location.neighborhood || activity.location.city}
            </Text>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );

  const renderSection = (
    title: string,
    emoji: string,
    items: ScoredActivity[],
    showReasons = false
  ) => {
    if (items.length === 0) return null;

    return (
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionEmoji}>{emoji}</Text>
          <Text style={styles.sectionTitle}>{title}</Text>
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.sectionContent}
        >
          {items.map((activity) => renderActivityCard(activity, showReasons))}
        </ScrollView>
      </View>
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingEmoji}>🧠</Text>
          <Text style={styles.loadingText}>Analyse de vos préférences...</Text>
          <Text style={styles.loadingSubtext}>Préparation de recommandations personnalisées</Text>
        </View>
      </SafeAreaView>
    );
  }

  const now = new Date();
  const hour = now.getHours();
  let greeting = 'Bonjour';
  if (hour < 12) greeting = 'Bon matin';
  else if (hour < 18) greeting = 'Bon après-midi';
  else greeting = 'Bonsoir';

  // Titre dynamique selon le mood
  let mainTitle = 'Pour vous maintenant';
  if (selectedMood === 'romantic') mainTitle = 'Parfait pour un date';
  else if (selectedMood === 'family') mainTitle = 'Activités familiales';
  else if (selectedMood === 'friends') mainTitle = 'Sorties entre amis';
  else if (selectedMood === 'nightlife') mainTitle = 'Nightlife à Montréal';

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>{greeting} ! 👋</Text>
            <Text style={styles.subtitle}>Que faire à Montréal ?</Text>
          </View>
          <TouchableOpacity style={styles.notificationButton}>
            <Ionicons name="notifications-outline" size={24} color="#1F2937" />
            <View style={styles.notificationBadge} />
          </TouchableOpacity>
        </View>

        {/* Filtres Mood */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.moodFilters}
        >
          {MOOD_FILTERS.map((filter) => (
            <TouchableOpacity
              key={filter.id}
              style={[
                styles.moodChip,
                selectedMood === filter.id && { 
                  backgroundColor: filter.color,
                  borderColor: filter.color
                }
              ]}
              onPress={() => handleMoodChange(filter.id)}
            >
              <Text style={styles.moodEmoji}>{filter.emoji}</Text>
              <Text style={[
                styles.moodText,
                selectedMood === filter.id && styles.moodTextActive
              ]}>
                {filter.name}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Quick Action - Surprends-moi */}
        <View style={styles.quickActions}>
          <TouchableOpacity
            style={styles.surpriseCard}
            onPress={handleSurpriseMe}
            disabled={forYou.length === 0}
          >
            <View style={styles.quickActionIcon}>
              <Text style={styles.quickActionEmoji}>🎲</Text>
            </View>
            <View style={styles.quickActionText}>
              <Text style={styles.quickActionTitle}>Surprends-moi !</Text>
              <Text style={styles.quickActionSubtitle}>Suggestion aléatoire</Text>
            </View>
            <Ionicons name="arrow-forward" size={20} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        {/* Sections avec recommandations */}
        {renderSection(mainTitle, '✨', forYou.slice(0, 10), true)}
        {renderSection('Gratuit ce weekend', '🎉', freeActivities, false)}
        {renderSection('Près de vous', '📍', nearbyActivities, false)}

        {/* Empty state */}
        {forYou.length === 0 && freeActivities.length === 0 && nearbyActivities.length === 0 && (
          <View style={styles.emptyState}>
            <Text style={styles.emptyEmoji}>🎭</Text>
            <Text style={styles.emptyTitle}>Aucune activité disponible</Text>
            <Text style={styles.emptySubtext}>
              Essayez de sélectionner un autre filtre !
            </Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 30,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  loadingEmoji: {
    fontSize: 64,
    marginBottom: 20,
  },
  loadingText: {
    fontSize: 18,
    color: '#1F2937',
    fontWeight: '600',
    marginBottom: 8,
  },
  loadingSubtext: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
  },

  // Header
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 20,
    backgroundColor: '#FFFFFF',
  },
  greeting: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  subtitle: {
    fontSize: 16,
    color: '#6B7280',
    marginTop: 4,
  },
  notificationButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  notificationBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#EF4444',
  },

  // Mood Filters
  moodFilters: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    gap: 12,
  },
  moodChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  moodEmoji: {
    fontSize: 20,
  },
  moodText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1F2937',
  },
  moodTextActive: {
    color: '#FFFFFF',
  },

  // Quick Actions
  quickActions: {
    paddingHorizontal: 20,
    marginBottom: 25,
  },
  surpriseCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#00A86B',
    borderRadius: 16,
    padding: 18,
    shadowColor: '#00A86B',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 5,
  },
  quickActionIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  quickActionEmoji: {
    fontSize: 24,
  },
  quickActionText: {
    flex: 1,
  },
  quickActionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 2,
  },
  quickActionSubtitle: {
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.8)',
  },

  // Sections
  section: {
    marginBottom: 30,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  sectionEmoji: {
    fontSize: 24,
    marginRight: 10,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1F2937',
  },
  sectionContent: {
    paddingLeft: 20,
    paddingRight: 10,
  },

  // Activity Cards
  card: {
    width: CARD_WIDTH,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    marginRight: 15,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 4,
    position: 'relative',
  },
  cardImage: {
    width: '100%',
    height: 180,
    backgroundColor: '#E5E7EB',
  },
  openBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: 'rgba(16, 185, 129, 0.95)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  openDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#FFFFFF',
  },
  openText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  reasonBadge: {
    position: 'absolute',
    top: 12,
    left: 12,
    backgroundColor: 'rgba(0, 168, 107, 0.95)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  reasonText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  scoreBadge: {
    position: 'absolute',
    top: 50,
    right: 12,
    backgroundColor: 'rgba(251, 146, 60, 0.95)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  scoreText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  cardContent: {
    padding: 14,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 10,
  },
  cardMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  priceTag: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  priceText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#92400E',
  },
  distanceTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  distanceText: {
    fontSize: 13,
    color: '#6B7280',
    fontWeight: '500',
  },

  // Empty State
  emptyState: {
    alignItems: 'center',
    padding: 40,
    marginTop: 60,
  },
  emptyEmoji: {
    fontSize: 64,
    marginBottom: 20,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 15,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 24,
  },
});