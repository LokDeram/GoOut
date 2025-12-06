import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

interface Category {
  id: string;
  name: string;
  emoji: string;
  icon: string;
  color: string;
}

const CATEGORIES: Category[] = [
  { id: 'food', name: 'Restaurant', emoji: '🍽️', icon: 'restaurant', color: '#F59E0B' },
  { id: 'nightlife', name: 'Nightlife', emoji: '🍺', icon: 'wine', color: '#8B5CF6' },
  { id: 'culture', name: 'Culture', emoji: '🎨', icon: 'color-palette', color: '#EC4899' },
  { id: 'outdoor', name: 'Outdoor', emoji: '🌳', icon: 'leaf', color: '#10B981' },
  { id: 'sports', name: 'Sports', emoji: '💪', icon: 'fitness', color: '#3B82F6' },
];

export default function OnboardingScreen() {
  const router = useRouter();
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [selectAll, setSelectAll] = useState(false);

  const toggleCategory = (categoryId: string) => {
    if (selectedCategories.includes(categoryId)) {
      setSelectedCategories(selectedCategories.filter(id => id !== categoryId));
      setSelectAll(false);
    } else {
      setSelectedCategories([...selectedCategories, categoryId]);
    }
  };

  const toggleSelectAll = () => {
    if (selectAll) {
      setSelectedCategories([]);
      setSelectAll(false);
    } else {
      setSelectedCategories(CATEGORIES.map(cat => cat.id));
      setSelectAll(true);
    }
  };

  const handleContinue = async () => {
    if (selectedCategories.length === 0) {
      alert('Sélectionnez au moins une catégorie !');
      return;
    }

    try {
      // Sauvegarder les préférences
      await AsyncStorage.setItem('user_preferences', JSON.stringify({
        categories: selectedCategories,
        onboardingCompleted: true,
        lastUpdated: new Date().toISOString(),
      }));

      // Rediriger vers le swipe
      router.replace('/(tabs)/swipe');
    } catch (error) {
      console.error('Error saving preferences:', error);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView 
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.emoji}>🎯</Text>
          <Text style={styles.title}>Que cherchez-vous{'\n'}aujourd'hui ?</Text>
          <Text style={styles.subtitle}>
            Sélectionnez vos centres d'intérêt pour des recommandations personnalisées
          </Text>
        </View>

        {/* Bouton "Tout sélectionner" */}
        <TouchableOpacity
          style={[
            styles.selectAllButton,
            selectAll && styles.selectAllButtonActive
          ]}
          onPress={toggleSelectAll}
        >
          <View style={[
            styles.selectAllCheckbox,
            selectAll && styles.checkboxActive
          ]}>
            {selectAll && (
              <Ionicons name="checkmark" size={20} color="#FFFFFF" />
            )}
          </View>
          <Text style={[
            styles.selectAllText,
            selectAll && styles.selectAllTextActive
          ]}>
            ✨ Tout sélectionner
          </Text>
        </TouchableOpacity>

        {/* Catégories */}
        <View style={styles.categoriesGrid}>
          {CATEGORIES.map((category) => {
            const isSelected = selectedCategories.includes(category.id);
            
            return (
              <TouchableOpacity
                key={category.id}
                style={[
                  styles.categoryCard,
                  isSelected && { 
                    borderColor: category.color,
                    borderWidth: 3,
                    backgroundColor: `${category.color}10`
                  }
                ]}
                onPress={() => toggleCategory(category.id)}
                activeOpacity={0.7}
              >
                {/* Checkbox en haut à droite */}
                <View style={[
                  styles.checkbox,
                  isSelected && { 
                    backgroundColor: category.color,
                    borderColor: category.color
                  }
                ]}>
                  {isSelected && (
                    <Ionicons name="checkmark" size={16} color="#FFFFFF" />
                  )}
                </View>

                {/* Emoji */}
                <Text style={styles.categoryEmoji}>{category.emoji}</Text>
                
                {/* Nom */}
                <Text style={[
                  styles.categoryName,
                  isSelected && { color: category.color, fontWeight: '700' }
                ]}>
                  {category.name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Recommandations */}
        <View style={styles.recommendationsBox}>
          <Text style={styles.recommendationsTitle}>💡 Nos recommandations</Text>
          <Text style={styles.recommendationsText}>
            • <Text style={styles.bold}>Matin</Text> : Restaurant, Culture{'\n'}
            • <Text style={styles.bold}>Après-midi</Text> : Outdoor, Sports{'\n'}
            • <Text style={styles.bold}>Soirée</Text> : Nightlife, Restaurant
          </Text>
        </View>

        {/* Bouton continuer */}
        <TouchableOpacity
          style={[
            styles.continueButton,
            selectedCategories.length === 0 && styles.continueButtonDisabled
          ]}
          onPress={handleContinue}
          disabled={selectedCategories.length === 0}
        >
          <Text style={styles.continueButtonText}>
            Continuer ({selectedCategories.length})
          </Text>
          <Ionicons name="arrow-forward" size={20} color="#FFFFFF" />
        </TouchableOpacity>

        {/* Skip */}
        <TouchableOpacity
          style={styles.skipButton}
          onPress={toggleSelectAll}
        >
          <Text style={styles.skipText}>Ou surprends-moi ! ✨</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  header: {
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 30,
  },
  emoji: {
    fontSize: 64,
    marginBottom: 16,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#1F2937',
    textAlign: 'center',
    marginBottom: 12,
    lineHeight: 40,
  },
  subtitle: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 24,
  },
  selectAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 16,
    marginBottom: 20,
    borderWidth: 2,
    borderColor: '#E5E7EB',
  },
  selectAllButtonActive: {
    borderColor: '#00A86B',
    backgroundColor: '#ECFDF5',
  },
  selectAllCheckbox: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: '#D1D5DB',
    marginRight: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxActive: {
    backgroundColor: '#00A86B',
    borderColor: '#00A86B',
  },
  selectAllText: {
    fontSize: 17,
    fontWeight: '600',
    color: '#6B7280',
  },
  selectAllTextActive: {
    color: '#00A86B',
  },
  categoriesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 30,
  },
  categoryCard: {
    width: '48%',
    aspectRatio: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#E5E7EB',
    position: 'relative',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  checkbox: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#D1D5DB',
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  categoryEmoji: {
    fontSize: 48,
    marginBottom: 12,
  },
  categoryName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    textAlign: 'center',
  },
  recommendationsBox: {
    backgroundColor: '#FEF3C7',
    padding: 20,
    borderRadius: 16,
    marginBottom: 30,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  recommendationsTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#92400E',
    marginBottom: 12,
  },
  recommendationsText: {
    fontSize: 14,
    color: '#78350F',
    lineHeight: 22,
  },
  bold: {
    fontWeight: '700',
  },
  continueButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#00A86B',
    paddingVertical: 18,
    borderRadius: 16,
    shadowColor: '#00A86B',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  continueButtonDisabled: {
    backgroundColor: '#D1D5DB',
    shadowOpacity: 0,
  },
  continueButtonText: {
    fontSize: 17,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  skipButton: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  skipText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6B7280',
  },
});