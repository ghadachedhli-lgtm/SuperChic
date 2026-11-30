export type Role = 'customer' | 'admin';

export interface Address { line1?: string; city?: string; postalCode?: string; country?: string; phone?: string; }
export interface User { _id: string; name: string; email: string; role: Role; address?: Address; }

export type Group = 'fashion' | 'beauty' | 'accessories';
export interface Category {
  _id: string; name: string; slug: string; group: Group; description?: string; image?: string; count?: number;
}

export interface Review { name: string; rating: number; comment: string; date: string; }
export interface ColorVariant { name: string; hex?: string; images: string[]; }

export interface Product {
  _id: string; name: string; description: string; price: number; salePrice: number; discountPercent: number;
  category: Pick<Category, '_id' | 'name' | 'slug' | 'group'>;
  gender: 'women' | 'men' | 'unisex'; brand?: string; images: string[]; colors?: ColorVariant[]; sizes: string[]; stock: number; featured: boolean;
  rating?: number; reviewCount?: number; reviews?: Review[]; tags?: string[]; details?: { label: string; value: string }[];
}

export interface Pagination { page: number; limit: number; total: number; pages: number; }
export interface Page<T> { data: T[]; pagination: Pagination; }

export interface ProductQuery {
  q?: string; category?: string; group?: string; gender?: string; brand?: string; size?: string;
  minPrice?: number | string; maxPrice?: number | string; sort?: string; onSale?: boolean | string; page?: number | string; limit?: number;
}

export interface Facets {
  categories: Category[]; brands: { name: string; count: number }[]; sizes: { name: string; count: number }[];
  price: { min: number; max: number };
}

export interface Discount {
  _id: string; title: string; description?: string; percentage: number; categories: Category[]; products?: string[];
  active?: boolean; startsAt?: string | null; endsAt: string | null;
}

export interface CartItem { _id: string; product: Product; size?: string; color?: string; image?: string; quantity: number; lineTotal: number; }
export interface Cart { items: CartItem[]; total: number; }

export type OrderStatus = 'pending' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled';
export const ORDER_STATUSES: OrderStatus[] = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'];
export interface ShippingAddress { line1: string; city: string; postalCode?: string; country: string; phone?: string; }
export interface Order {
  _id: string; user?: { _id: string; name: string; email: string } | string;
  items: { product: string; name: string; image?: string; size?: string; color?: string; quantity: number; unitPrice: number }[];
  shippingAddress: ShippingAddress; total: number; status: OrderStatus; paymentMethod?: string;
  history: { status: OrderStatus; at: string }[]; createdAt: string;
}

export interface AdminStats {
  orders: number; products: number; customers: number; revenue: number;
  ordersByStatus: Record<string, number>; lowStock: { _id: string; name: string; stock: number }[];
}
