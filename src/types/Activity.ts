export interface Activity {
  id: string;
  title: string;
  description: string;
  category: string;
  tags: string[];
  startDate: Date | null;
  endDate: Date | null;
  location: {
    lat: number;
    lng: number;
    address: string;
    city: string;
    neighborhood?: string;
  };
  priceType: 'free' | 'paid';
  minPrice?: number;
  maxPrice?: number;
  imageUrl?: string;
  photos?: string[];
  sourceUrl?: string;
  isActive: boolean;
  sourceApi?: string;
  sourceId?: string;
  googlePlaceId?: string;
  rating?: number;
  ratingCount?: number;
  tips?: string[];
  createdAt: any;
  updatedAt: any;
  hours?: {
    [key: number]: {
      open: string;
      close: string;
      closed?: boolean;
    }
  };
}