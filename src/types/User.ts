export interface User {
  uid: string;
  displayName?: string;
  email?: string;
  photoUrl?: string;
  preferredCategories: string[];
  maxDistanceKm: number;
  notificationsEnabled: boolean;
  favorites: string[];
}