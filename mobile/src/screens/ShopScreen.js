import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  Image,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ActivityIndicator,
  RefreshControl,
  Linking,
} from 'react-native';
import { THEME } from '../constants/theme';
import { API } from '../services/api';

export default function ShopScreen() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadProducts = async () => {
    try {
      const data = await API.getProducts();
      setProducts(data || []);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadProducts();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    loadProducts();
  };

  const renderProduct = ({ item }) => {
    const formattedPrice = `₦${Number(item.price || 0).toLocaleString()}`;
    const inStock = item.stock_quantity === null || item.stock_quantity > 0;

    return (
      <View style={styles.card}>
        <Image
          source={{ uri: item.image_url || 'https://twodawn.com.ng/logo.png' }}
          style={styles.cardImage}
          resizeMode="cover"
        />
        <View style={styles.cardBody}>
          <Text style={styles.productName} numberOfLines={1}>{item.name}</Text>
          <Text style={styles.productPrice}>{formattedPrice}</Text>
          <Text style={styles.productDelivery}>
            {item.delivery_type === 'shipping' ? '🚚 Home Delivery' : item.delivery_type === 'pickup' ? '📍 Event Pickup' : '🚚 Shipping or Pickup'}
          </Text>
          <TouchableOpacity
            style={[styles.buyBtn, !inStock && styles.buyBtnDisabled]}
            disabled={!inStock}
            onPress={() => Linking.openURL(`https://twodawn.com.ng/shop/${item.slug || item.id}`).catch(() => {})}
          >
            <Text style={styles.buyBtnText}>{inStock ? 'Order Now' : 'Sold Out'}</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>2DAWN Merch</Text>
        <Text style={styles.headerSubtitle}>Official drops, festival gear & party essentials</Text>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={THEME.colors.primary} />
        </View>
      ) : (
        <FlatList
          data={products}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderProduct}
          numColumns={2}
          columnWrapperStyle={styles.columnWrapper}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={THEME.colors.primary} />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyEmoji}>🛍️</Text>
              <Text style={styles.emptyTitle}>New Drops Coming Soon</Text>
              <Text style={styles.emptySubtitle}>Check back for exclusive 2DAWN festival merch</Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: THEME.colors.background,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
  },
  headerTitle: {
    color: THEME.colors.text,
    fontSize: 24,
    fontWeight: '900',
  },
  headerSubtitle: {
    color: THEME.colors.textMuted,
    fontSize: 13,
    marginTop: 2,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContent: {
    paddingHorizontal: 12,
    paddingBottom: 110,
  },
  columnWrapper: {
    justifyContent: 'space-between',
  },
  card: {
    flex: 1,
    margin: 8,
    backgroundColor: THEME.colors.surface,
    borderRadius: THEME.borderRadius.md,
    borderWidth: 1,
    borderColor: THEME.colors.cardBorder,
    overflow: 'hidden',
  },
  cardImage: {
    width: '100%',
    height: 140,
    backgroundColor: '#1f2024',
  },
  cardBody: {
    padding: 12,
  },
  productName: {
    color: THEME.colors.text,
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 4,
  },
  productPrice: {
    color: THEME.colors.primary,
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 4,
  },
  productDelivery: {
    color: THEME.colors.textMuted,
    fontSize: 11,
    marginBottom: 10,
  },
  buyBtn: {
    backgroundColor: THEME.colors.primary,
    borderRadius: THEME.borderRadius.sm,
    paddingVertical: 8,
    alignItems: 'center',
  },
  buyBtnDisabled: {
    backgroundColor: '#3f3f46',
  },
  buyBtnText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '800',
  },
  emptyContainer: {
    alignItems: 'center',
    paddingTop: 80,
    paddingHorizontal: 40,
  },
  emptyEmoji: {
    fontSize: 48,
    marginBottom: 12,
  },
  emptyTitle: {
    color: THEME.colors.text,
    fontSize: 18,
    fontWeight: '700',
  },
  emptySubtitle: {
    color: THEME.colors.textMuted,
    fontSize: 13,
    textAlign: 'center',
    marginTop: 4,
  },
});
