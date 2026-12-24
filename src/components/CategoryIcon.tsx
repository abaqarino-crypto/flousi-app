import {
  Utensils,
  Car,
  Home,
  Smartphone,
  Coffee,
  Heart,
  ShoppingBag,
  Layers,
  Briefcase,
  Laptop,
  Gift,
  Zap,
  BookOpen,
  Wrench,
  Tag,
  PlusCircle,
  ArrowLeftRight,
  Wallet,
} from 'lucide-react';

const ICON_MAP: Record<string, typeof Tag> = {
  utensils: Utensils,
  car: Car,
  home: Home,
  smartphone: Smartphone,
  coffee: Coffee,
  heart: Heart,
  'shopping-bag': ShoppingBag,
  layers: Layers,
  briefcase: Briefcase,
  laptop: Laptop,
  gift: Gift,
  zap: Zap,
  book: BookOpen,
  wrench: Wrench,
  tag: Tag,
  'plus-circle': PlusCircle,
  transfer: ArrowLeftRight,
  wallet: Wallet,
};

interface CategoryIconProps {
  name?: string;
  size?: number;
  className?: string;
}

export function CategoryIcon({ name = 'tag', size = 18, className = '' }: CategoryIconProps) {
  const Icon = ICON_MAP[name] ?? Tag;
  return <Icon size={size} strokeWidth={2} className={className} />;
}
