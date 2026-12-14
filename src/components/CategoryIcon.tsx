import React from 'react';
import {
  Briefcase,
  Car,
  Clapperboard,
  HeartPulse,
  Home,
  Laptop,
  Plane,
  ShoppingBag,
  Sparkles,
  TrendingUp,
  Utensils,
  Zap,
} from 'lucide-react';
import { CategoryId } from '../types/expense';

interface CategoryIconProps {
  category: CategoryId;
  className?: string;
}

export const CategoryIcon: React.FC<CategoryIconProps> = ({ category, className = 'w-4 h-4' }) => {
  switch (category) {
    case 'housing':
      return <Home className={className} />;
    case 'food':
      return <Utensils className={className} />;
    case 'transport':
      return <Car className={className} />;
    case 'utilities':
      return <Zap className={className} />;
    case 'entertainment':
      return <Clapperboard className={className} />;
    case 'health':
      return <HeartPulse className={className} />;
    case 'shopping':
      return <ShoppingBag className={className} />;
    case 'travel':
      return <Plane className={className} />;
    case 'salary':
      return <Briefcase className={className} />;
    case 'freelance':
      return <Laptop className={className} />;
    case 'investments':
      return <TrendingUp className={className} />;
    default:
      return <Sparkles className={className} />;
  }
};
