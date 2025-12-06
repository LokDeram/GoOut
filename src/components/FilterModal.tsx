import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

interface Category {
  id: string;
  name: string;
  emoji: string;
  color: string;
  description: string;
}

const CATEGORIES: Category[] = [
  { 
    id: 'food', 
    name: 'Restaurants', 
    emoji: '🍽️', 
    color: '#F59E0B',
    description: 'Restaurants, cafés, brunch'
  },
  { 
    id: 'nightlife', 
    name: 'Nightlife', 
    emoji: '🍺', 
    color: '#8B5CF6',
    description: 'Bars, clubs, pubs'
  },
  { 
    id: 'culture', 
    name: 'Culture', 
    emoji: '🎨', 
    color: '#EC4899',
    description: 'Musées, galeries, théâtres'
  },
  { 
    id: 'outdoor', 
    name: 'Outdoor', 
    emoji: '🌳', 
    color: '#10B981',
    description: 'Parcs, nature, randonnée'
  },
  { 
    id: 'sports', 
    name: 'Sports', 
    emoji: '💪', 
    color: '#3B82F6',
    description: 'Ski, gym, sports'
  },
];

interface FilterModalProps {
  visible: boolean;
  selectedCategories: string[];
  onClose: () => void;
  onApply: (categories: string[]) => void;
}

export default function FilterModal({ visible, selectedCategories, onClose, onApply }: FilterModalProps) {
  const [tempSelected, setTempSelected] = useState<string[]>(selectedCategories);

  const toggleCategory = (categoryId: string) => {
    if (tempSelected.includes(categoryId)) {
      setTempSelected(tempSelected.filter(id => id !== categoryId));
    } else {
      setTempSelected([...tempSelected, categoryId]);
    }
  };

  const toggleAll = () => {
    if (tempSelected.length === CATEGORIES.length) {
      setTempSelected([]);
    } else {
      setTempSelected(CATEGORIES.map(cat => cat.id));
    }
  };

  const handleApply = () => {
    if (tempSelected.length === 0) {
      alert('Sélectionnez au moins une catégorie !');
      return;
    }
    onApply(tempSelected);
    onClose();
  };

  const handleReset = () => {
    setTempSelected(CATEGORIES.map(cat => cat.id));
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.container}>
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={28} color="#1F2937" />
            </TouchableOpacity>
            <Text style={styles.title}>Filtrer par catégorie</Text>
            <TouchableOpacity onPress={handleReset}>
              <Text style={styles.resetText}>Réinitialiser</Text>
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            {/* Tout sélectionner */}
            <TouchableOpacity
              style={[
                styles.selectAllButton,
                tempSelected.length === CATEGORIES.length && styles.selectAllButtonActive
              ]}
              onPress={toggleAll}
            >
              <View style={[
                styles.checkbox,
                tempSelected.length === CATEGORIES.length && styles.checkboxActive
              ]}>
                {tempSelected.length === CATEGORIES.length && (
                  <Ionicons name="checkmark" size={18} color="#FFFFFF" />
                )}
              </View>
              <Text style={[
                styles.selectAllText,
                tempSelected.length === CATEGORIES.length && styles.selectAllTextActive
              ]}>
                ✨ Tout sélectionner
              </Text>
            </TouchableOpacity>

            {/* Catégories */}
            {CATEGORIES.map((category) => {
              const isSelected = tempSelected.includes(category.id);
              
              return (
                <TouchableOpacity
                  key={category.id}
                  style={[
                    styles.categoryItem,
                    isSelected && { borderColor: category.color, borderWidth: 2 }
                  ]}
                  onPress={() => toggleCategory(category.id)}
                  activeOpacity={0.7}
                >
                  <View style={styles.categoryLeft}>
                    <View style={[
                      styles.checkbox,
                      isSelected && { backgroundColor: category.color, borderColor: category.color }
                    ]}>
                      {isSelected && (
                        <Ionicons name="checkmark" size={18} color="#FFFFFF" />
                      )}
                    </View>
                    
                    <View style={styles.categoryInfo}>
                      <View style={styles.categoryHeader}>
                        <Text style={styles.categoryEmoji}>{category.emoji}</Text>
                        <Text style={[
                          styles.categoryName,
                          isSelected && { color: category.color, fontWeight: '700' }
                        ]}>
                          {category.name}
                        </Text>
                      </View>
                      <Text style={styles.categoryDescription}>{category.description}</Text>
                    </View>
                  </View>
                </TouchableOpacity>
              );
            })}

            {/* Info */}
            <View style={styles.infoBox}>
              <Ionicons name="information-circle" size={20} color="#3B82F6" />
              <Text style={styles.infoText}>
                Les activités seront filtrées selon vos choix. Sélectionnez plusieurs catégories pour plus de variété !
              </Text>
            </View>
          </ScrollView>

          {/* Footer */}
          <View style={styles.footer}>
            <Text style={styles.selectionCount}>
              {tempSelected.length} catégorie{tempSelected.length > 1 ? 's' : ''} sélectionnée{tempSelected.length > 1 ? 's' : ''}
            </Text>
            <TouchableOpacity
              style={[
                styles.applyButton,
                tempSelected.length === 0 && styles.applyButtonDisabled
              ]}
              onPress={handleApply}
              disabled={tempSelected.length === 0}
            >
              <Text style={styles.applyButtonText}>Appliquer</Text>
              <Ionicons name="arrow-forward" size={20} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  container: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '85%',
    paddingBottom: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  resetText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#00A86B',
  },
  selectAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    padding: 16,
    marginHorizontal: 20,
    marginTop: 20,
    marginBottom: 16,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#E5E7EB',
  },
  selectAllButtonActive: {
    borderColor: '#00A86B',
    backgroundColor: '#ECFDF5',
  },
  selectAllText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6B7280',
    marginLeft: 12,
  },
  selectAllTextActive: {
    color: '#00A86B',
  },
  categoryItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    padding: 16,
    marginHorizontal: 20,
    marginBottom: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  categoryLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#D1D5DB',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  checkboxActive: {
    backgroundColor: '#00A86B',
    borderColor: '#00A86B',
  },
  categoryInfo: {
    flex: 1,
  },
  categoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  categoryEmoji: {
    fontSize: 24,
    marginRight: 8,
  },
  categoryName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
  },
  categoryDescription: {
    fontSize: 13,
    color: '#6B7280',
  },
  infoBox: {
    flexDirection: 'row',
    backgroundColor: '#EFF6FF',
    padding: 16,
    marginHorizontal: 20,
    marginTop: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#DBEAFE',
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    color: '#1E40AF',
    marginLeft: 12,
    lineHeight: 20,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  selectionCount: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
  },
  applyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#00A86B',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  applyButtonDisabled: {
    backgroundColor: '#D1D5DB',
  },
  applyButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});