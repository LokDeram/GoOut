import { addDoc, collection, getDocs, limit, query, Timestamp, where } from 'firebase/firestore';
import { Activity } from '../types/Activity';
import { db } from './firebase';

// Ajouter une activité
export const addActivity = async (activity: Omit<Activity, 'id'>) => {
  try {
    console.log('📝 Ajout activité dans Firestore...');
    
    const docRef = await addDoc(collection(db, 'activities'), {
      ...activity,
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now(),
    });
    
    console.log('✅ Activité ajoutée avec ID:', docRef.id);
    return docRef.id;
  } catch (error) {
    console.error('❌ Erreur ajout activité:', error);
    throw error;
  }
};

// Charger les activités
export const loadActivities = async () => {
  try {
    console.log('📥 Chargement activités...');
    
    const q = query(
      collection(db, 'activities'),
      where('isActive', '==', true),
      limit(20)
    );
    
    const snapshot = await getDocs(q);
    console.log('📊 Nombre de docs:', snapshot.docs.length);
    
    const activities = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
    })) as Activity[];
    
    console.log('✅ Activités chargées:', activities.length);
    return activities;
  } catch (error) {
    console.error('❌ Erreur chargement:', error);
    throw error;
  }
};

// Générer des activités de test
export const generateTestActivities = async () => {
  const testActivities: Omit<Activity, 'id'>[] = [
    {
      title: "Concert de Jazz au Upstairs",
      description: "Soirée jazz live avec des artistes locaux de Montréal",
      category: "concerts",
      tags: ["musique", "jazz", "live"],
      startDate: null,
      endDate: null,
      location: {
        lat: 45.4972,
        lng: -73.5789,
        address: "1254 Rue Mackay",
        city: "Montréal",
        neighborhood: "Downtown",
      },
      priceType: "paid" as const,
      minPrice: 15,
      maxPrice: 25,
      imageUrl: "https://images.unsplash.com/photo-1514320291840-2e0a9bf2a9ae?w=800",
      sourceUrl: "https://example.com",
      isActive: true,
      sourceApi: "manual" as const,
      sourceId: "test-jazz-1",
    },
    {
      title: "Marché Jean-Talon",
      description: "Le plus grand marché à ciel ouvert de Montréal avec produits locaux",
      category: "food",
      tags: ["marché", "food", "local"],
      startDate: null,
      endDate: null,
      location: {
        lat: 45.5357,
        lng: -73.6128,
        address: "7070 Avenue Henri-Julien",
        city: "Montréal",
        neighborhood: "Petite-Italie",
      },
      priceType: "free" as const,
      imageUrl: "https://images.unsplash.com/photo-1488459716781-31db52582fe9?w=800",
      sourceUrl: "https://example.com",
      isActive: true,
      sourceApi: "manual" as const,
      sourceId: "test-market-1",
    },
    {
      title: "Tam-Tams du Mont-Royal",
      description: "Rassemblement hebdomadaire de percussionnistes et danseurs",
      category: "outdoor",
      tags: ["musique", "outdoor", "gratuit", "drums"],
      startDate: null,
      endDate: null,
      location: {
        lat: 45.5088,
        lng: -73.5878,
        address: "Parc du Mont-Royal",
        city: "Montréal",
        neighborhood: "Plateau",
      },
      priceType: "free" as const,
      imageUrl: "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=800",
      sourceUrl: "https://example.com",
      isActive: true,
      sourceApi: "manual" as const,
      sourceId: "test-tamtam-1",
    },
  ];

  console.log('🎲 Génération de', testActivities.length, 'activités de test...');
  
  const ids = [];
  for (const activity of testActivities) {
    const id = await addActivity(activity);
    ids.push(id);
  }
  
  console.log('✅ Activités de test créées:', ids);
  return ids;
};