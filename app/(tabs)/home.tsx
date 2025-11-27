import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Image,
  Alert,
  TextInput, // ✅ added this
} from 'react-native';
import {
  Bell,
  User,
  Search,
  Package,
  ShoppingCart,
  Clock,
  MapPin,
} from 'lucide-react-native';
import { Link } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../Integration/supabase/client';

export default function Home() {
  const [isLoading, setIsLoading] = useState(true);
  const [userData, setUserData] = useState(null);
  const [orders, setOrders] = useState([]);
  const [favorites, setFavorites] = useState(0);
  const [pendingOrders, setPendingOrders] = useState(0);
  const [recommended, setRecommended] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // ✅ Filter products dynamically
  const filteredProducts = recommended.filter(
    (product) =>
      product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      product.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // ✅ Fetch User
  const fetchUser = async () => {
    try {
      const userId = await AsyncStorage.getItem('user_id');
      if (!userId) {
        console.warn('⚠️ No user_id found in AsyncStorage');
        return null;
      }

      const { data, error } = await supabase
        .from('admin_users')
        .select('id, firstname, lastname, role')
        .eq('id', userId)
        .maybeSingle();

      if (error) throw error;
      if (!data) return null;

      setUserData(data);
      return data;
    } catch (err) {
      console.error('❌ Error fetching user:', err.message);
      return null;
    }
  };

  // ✅ Fetch Orders (based on full name of logged-in user)
  const fetchOrders = async (user) => {
    try {
      if (!user) return;

      const fullName = `${user.firstname} ${user.lastname}`;

      const { data, error } = await supabase
        .from('quotations')
        .select(
          'id, customer_name, glass_type, thickness, service_mode, status, estimated_price, notes, created_at'
        )
        .eq('customer_name', fullName)
        .order('created_at', { ascending: false })
        .limit(5);

      if (error) throw error;

      setOrders(data || []);

      const pending =
        data?.filter((order) => order.status === 'pending').length || 0;
      setPendingOrders(pending);
    } catch (error) {
      console.error('❌ Error fetching orders:', error.message);
    }
  };

  // ✅ Fetch Recommended Products
  const fetchRecommended = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('products')
        .select('id, name, description, price, image_url, category')
        .order('created_at', { ascending: false })
        .limit(5);

      if (error) {
        Alert.alert('Error', 'Failed to load recommended products');
        return;
      }

      setRecommended(data || []);
    } catch (error) {
      Alert.alert('Error', 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  // ✅ Load everything on mount
  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      const user = await fetchUser();
      if (user) {
        await fetchOrders(user);
      }
      await fetchRecommended();
      setIsLoading(false);
    };

    loadData();
  }, []);

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <Text>Loading...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>
            {userData
              ? `Welcome back, ${userData.firstname} ${userData.lastname}! 👋`
              : 'Welcome back!'}
          </Text>
          <Text style={styles.subtitle}>
            What would you like to order today?
          </Text>
        </View>
        <Link href="/profile" asChild>
          <TouchableOpacity style={styles.profileSection}>
            <Bell size={20} color="#6b7280" />
            <View style={styles.avatar}>
              <User size={16} color="#ffffff" />
            </View>
          </TouchableOpacity>
        </Link>
      </View>

      {/* ✅ Search Bar */}
      <View style={styles.searchBar}>
        <Search size={20} color="#9ca3af" />
        <TextInput
          style={styles.searchInput}
          placeholder="Search products..."
          placeholderTextColor="#9ca3af"
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      {/* Stats */}
      <View style={styles.statsGrid}>
        <Link href="/orders" asChild>
          <TouchableOpacity style={styles.statCard}>
            <View style={[styles.statIcon, { backgroundColor: '#eef2ff' }]}>
              <Package size={20} color="#4F46E5" />
            </View>
            <Text style={styles.statNumber}>{pendingOrders}</Text>
            <Text style={styles.statLabel}>Pending Orders</Text>
          </TouchableOpacity>
        </Link>

        <Link href="/products" asChild>
          <TouchableOpacity style={styles.statCard}>
            <View style={[styles.statIcon, { backgroundColor: '#f0fdf4' }]}>
              <ShoppingCart size={20} color="#16a34a" />
            </View>
            <Text style={styles.statNumber}>{favorites}</Text>
            <Text style={styles.statLabel}>Favorite Items</Text>
          </TouchableOpacity>
        </Link>
      </View>

      {/* Recent Orders */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent Orders</Text>
          <Link href="/orders" asChild>
            <TouchableOpacity>
              <Text style={styles.seeAllText}>View All</Text>
            </TouchableOpacity>
          </Link>
        </View>

        <View style={styles.ordersList}>
        {orders.length > 0 ? (
          orders.slice(0, 3).map((order) => (
            <View key={order.id} style={styles.orderItem}>
              <View
                style={[
                  styles.orderImage,
                  { justifyContent: 'center', alignItems: 'center' },
                ]}
              >
                <Text style={{ fontSize: 12, color: '#6b7280' }}>🪟</Text>
              </View>
              <View style={styles.orderInfo}>
                <Text style={styles.orderName}>
                  {order.glass_type} ({order.thickness})
                </Text>
                <Text style={styles.orderRestaurant}>{order.service_mode}</Text>
                <View style={styles.orderStatus}>
                  <Clock
                    size={12}
                    color={order.status === 'pending' ? '#d97706' : '#16a34a'}
                  />
                  <Text
                    style={[
                      styles.statusText,
                      {
                        color:
                          order.status === 'pending' ? '#d97706' : '#16a34a',
                      },
                    ]}
                  >
                    {order.status}
                  </Text>
                </View>
              </View>
              <Text style={styles.orderPrice}>₱{order.estimated_price ?? 0}</Text>
            </View>
          ))
        ) : (
          <Text style={{ textAlign: 'center', color: '#6b7280' }}>
            No recent orders
          </Text>
        )}
      </View>
      </View>

      {/* ✅ Recommended Products (filtered by search) */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recommended For You</Text>
          <Link href="/products" asChild>
            <TouchableOpacity>
              <Text style={styles.seeAllText}>Browse All</Text>
            </TouchableOpacity>
          </Link>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.horizontalScroll}
        >
          {filteredProducts.length > 0 ? (
            filteredProducts.map((product) => (
              <View key={product.id} style={styles.productCard}>
                <Image
                  source={{ uri: product.image_url }}
                  style={styles.productImage}
                />
                <View style={styles.productInfo}>
                  <Text style={styles.productName}>{product.name}</Text>
                  <Text style={styles.productRestaurant}>
                    {product.category}
                  </Text>
                  <Text style={styles.productPrice}>₱{product.price}</Text>
                </View>
              </View>
            ))
          ) : (
            <Text style={{ color: '#6b7280', marginTop: 10 }}>
              No products found
            </Text>
          )}
        </ScrollView>
      </View>

      {/* Address */}
      <View style={styles.addressCard}>
        <MapPin size={16} color="#6b7280" />
        <View style={styles.addressInfo}>
          <Text style={styles.addressLabel}>Delivery Address</Text>
          <Text style={styles.addressText}>
            123 Main St, New York, NY 10001
          </Text>
        </View>
        <TouchableOpacity>
          <Text style={styles.changeText}>Change</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}


const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: '#f9fafb', 
    padding: 16 
  },
  loadingText: { 
    textAlign: 'center', 
    marginTop: 40, 
    color: '#6b7280', 
    fontSize: 16 
  },

  // Header
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 24,
  },
  greeting: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 16,
    color: '#6b7280',
  },
  profileSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#4F46E5',
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Search
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  searchPlaceholder: {
    marginLeft: 8,
    color: '#9ca3af',
    fontSize: 16,
  },

  // Stats
  statsGrid: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#ffffff',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  statIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  statNumber: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 2,
  },
  statLabel: {
    fontSize: 12,
    color: '#6b7280',
    textAlign: 'center',
  },

  // Sections
  section: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  seeAllText: {
    fontSize: 14,
    color: '#4F46E5',
    fontWeight: '500',
  },

  // Orders List
  ordersList: {
    gap: 12,
  },
  orderItem: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    padding: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  orderImage: {
    width: 50,
    height: 50,
    borderRadius: 8,
    backgroundColor: '#e5e7eb',
  },
  orderInfo: {
    flex: 1,
    marginLeft: 12,
  },
  orderName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 2,
  },
  orderRestaurant: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 4,
  },
  orderStatus: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusText: {
    fontSize: 12,
    color: '#d97706',
    marginLeft: 4,
  },
  orderPrice: {
    fontSize: 16,
    fontWeight: '600',
    color: '#059669',
  },

  // Products
  horizontalScroll: {
    marginHorizontal: -16,
    paddingHorizontal: 16,
  },
  productCard: {
    width: 200,
    backgroundColor: '#ffffff',
    borderRadius: 12,
    marginRight: 12,
    padding: 12,
  },
  productImage: {
    width: '100%',
    height: 120,
    borderRadius: 8,
    backgroundColor: '#e5e7eb',
    marginBottom: 8,
  },
  productInfo: {
    flex: 1,
  },
  productName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 2,
  },
  productRestaurant: {
    fontSize: 12,
    color: '#6b7280',
    marginBottom: 4,
  },
  productRating: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  ratingText: {
    fontSize: 12,
    color: '#6b7280',
    marginLeft: 4,
  },
  productPrice: {
    fontSize: 14,
    fontWeight: '700',
    color: '#059669',
  },

  // Address
  addressCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
  },
  addressInfo: {
    flex: 1,
    marginLeft: 12,
  },
  addressLabel: {
    fontSize: 12,
    color: '#6b7280',
    marginBottom: 2,
  },
  addressText: {
    fontSize: 14,
    color: '#374151',
    fontWeight: '500',
  },
  changeText: {
    fontSize: 14,
    color: '#4F46E5',
    fontWeight: '500',
  },
});