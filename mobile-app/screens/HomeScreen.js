
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  ScrollView,
  StyleSheet,
  Image,
  Alert,
  SafeAreaView,
  StatusBar,
} from 'react-native';

import CartScreen from './CartScreen';
import { signOut } from 'firebase/auth';
import { auth, db } from '../firebase';

import {
  collection,
  onSnapshot,
  query,
  orderBy,
} from 'firebase/firestore';

const categories = [
  'All',
  'RO',
  'UV',
  'UF',
  'RO + UV',
  'RO + UV + UF',
  'Alkaline',
];

export default function HomeScreen({ profile }) {
  const [products, setProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [productsError, setProductsError] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [cart, setCart] = useState({});
  const [currentScreen, setCurrentScreen] = useState('home');

  // Fetch products from Firestore in real time
  useEffect(() => {
    const productsQuery = query(
      collection(db, 'products'),
      orderBy('id')
    );

    const unsubscribe = onSnapshot(
      productsQuery,
      (snapshot) => {
        const productList = snapshot.docs.map((document) => ({
          ...document.data(),
          id: document.id,
        }));

        setProducts(productList);
        setProductsLoading(false);
        setProductsError('');
      },
      (error) => {
        console.error('Product loading error:', error);
        setProductsError(error.message);
        setProductsLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  // Search and category filtering
  const filteredProducts = products.filter((product) => {
    const matchesSearch = product.name
      .toLowerCase()
      .includes(search.toLowerCase());

    const matchesCategory =
      category === 'All' ||
      product.category === category;

    return matchesSearch && matchesCategory;
  });

  // Calculate cart item count
  const cartCount = Object.values(cart).reduce(
    (total, quantity) => total + quantity,
    0
  );

  // Add product with stock validation
  const addToCart = (product) => {
    setCart((previous) => {
      const quantity = previous[product.id] || 0;

      if (quantity >= product.stock) {
        return previous;
      }

      return {
        ...previous,
        [product.id]: quantity + 1,
      };
    });
  };

  // Display product details
  const showDetails = (product) => {
    Alert.alert(
      product.name,
      `${product.description}\n\n` +
      `Price: ₹${product.price.toLocaleString('en-IN')}\n` +
      `Capacity: ${product.capacity}\n` +
      `Warranty: ${product.warranty}\n` +
      `Stock: ${product.stock}`,
      [
        {
          text: 'Close',
          style: 'cancel',
        },
        {
          text: 'Add to Cart',
          onPress: () => addToCart(product),
        },
      ]
    );
  };

  // Navigate to cart
  const showCart = () => {
    setCurrentScreen('cart');
  };

  // Product card
  const renderProduct = ({ item }) => (
    <View style={styles.productCard}>
      <TouchableOpacity onPress={() => showDetails(item)}>
        {item.image ? (
          <Image
            source={{ uri: item.image }}
            style={styles.productImage}
          />
        ) : (
          <View style={styles.imagePlaceholder}>
            <Text style={styles.waterIcon}>💧</Text>

            <Text style={styles.placeholderText}>
              AquaPure
            </Text>
          </View>
        )}

        <Text
          style={styles.productName}
          numberOfLines={2}
        >
          {item.name}
        </Text>

        <Text style={styles.capacity}>
          {item.capacity} | {item.category}
        </Text>

        <Text style={styles.price}>
          ₹{item.price.toLocaleString('en-IN')}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[
          styles.addButton,
          (cart[item.id] || 0) >= item.stock &&
            styles.disabledButton,
        ]}
        disabled={(cart[item.id] || 0) >= item.stock}
        onPress={() => addToCart(item)}
      >
        <Text style={styles.buttonText}>
          {item.stock === 0
            ? 'Out of Stock'
            : (cart[item.id] || 0) >= item.stock
            ? `Added (${cart[item.id]}) - Max`
            : cart[item.id]
            ? `Added (${cart[item.id]}) +`
            : 'Add to Cart'}
        </Text>
      </TouchableOpacity>
    </View>
  );

  // Display shopping cart screen
  if (currentScreen === 'cart') {
    return (
      <CartScreen
        products={products}
        cart={cart}
        setCart={setCart}
        onBack={() => setCurrentScreen('home')}
        onCheckout={(items, total) => {
          Alert.alert(
            'Checkout',
            `Total: ₹${total.toLocaleString('en-IN')}`
          );
        }}
      />
    );
  }

  // Main home screen
  return (
    <SafeAreaView style={styles.container}>
      <StatusBar
        backgroundColor="#075985"
        barStyle="light-content"
      />

      <View style={styles.header}>
        <View style={styles.headerRow}>
          <Text style={styles.logo}>
            💧 AquaPure
          </Text>

          <TouchableOpacity onPress={showCart}>
            <Text style={styles.cartText}>
              🛒 {cartCount}
            </Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.welcome}>
          Welcome, {profile?.name || 'Customer'}!
        </Text>

        <TextInput
          style={styles.search}
          placeholder="Search water purifiers..."
          placeholderTextColor="#64748b"
          value={search}
          onChangeText={setSearch}
        />
      </View>

      <FlatList
        data={filteredProducts}
        keyExtractor={(item) => item.id}
        renderItem={renderProduct}
        numColumns={2}
        contentContainerStyle={styles.list}
        columnWrapperStyle={styles.productRow}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View>
            <View style={styles.banner}>
              <Text style={styles.bannerTitle}>
                Pure Water, Better Life
              </Text>

              <Text style={styles.bannerSubtitle}>
                Discover our range of water purifiers
              </Text>
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.categories}
            >
              {categories.map((item) => (
                <TouchableOpacity
                  key={item}
                  onPress={() => setCategory(item)}
                  style={[
                    styles.categoryButton,
                    category === item &&
                      styles.activeCategory,
                  ]}
                >
                  <Text
                    style={[
                      styles.categoryText,
                      category === item &&
                        styles.activeCategoryText,
                    ]}
                  >
                    {item}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <Text style={styles.sectionTitle}>
              Products ({filteredProducts.length})
            </Text>
          </View>
        }
        ListEmptyComponent={
          <Text style={styles.emptyText}>
            {productsLoading
              ? 'Loading products...'
              : productsError
              ? `Unable to load products: ${productsError}`
              : 'No products found.'}
          </Text>
        }
      />

      <View style={styles.bottomNav}>
        <TouchableOpacity
          onPress={() => {
            setCategory('All');
            setSearch('');
            setCurrentScreen('home');
          }}
        >
          <Text style={styles.navIcon}>🏠</Text>
          <Text style={styles.navText}>Home</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={showCart}>
          <Text style={styles.navIcon}>🛒</Text>
          <Text style={styles.navText}>Cart</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() =>
            Alert.alert(
              'Profile',
              `${profile?.name}\n${profile?.email}`,
              [
                {
                  text: 'Close',
                },
                {
                  text: 'Logout',
                  onPress: () => signOut(auth),
                },
              ]
            )
          }
        >
          <Text style={styles.navIcon}>👤</Text>
          <Text style={styles.navText}>Profile</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

// Styles
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f1f5f9',
    paddingTop: StatusBar.currentHeight || 0,
  },

  header: {
    backgroundColor: '#075985',
    padding: 18,
  },

  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  logo: {
    color: '#ffffff',
    fontSize: 25,
    fontWeight: 'bold',
  },

  cartText: {
    color: '#ffffff',
    fontSize: 22,
  },

  welcome: {
    color: '#bae6fd',
    marginTop: 8,
    marginBottom: 14,
  },

  search: {
    backgroundColor: '#ffffff',
    borderRadius: 10,
    padding: 12,
    fontSize: 15,
    color: '#0f172a',
  },

  list: {
    padding: 12,
    paddingBottom: 20,
  },

  banner: {
    backgroundColor: '#dbeafe',
    padding: 20,
    borderRadius: 14,
    marginBottom: 15,
  },

  bannerTitle: {
    fontSize: 21,
    fontWeight: 'bold',
    color: '#075985',
  },

  bannerSubtitle: {
    color: '#0369a1',
    marginTop: 6,
  },

  categories: {
    marginBottom: 15,
  },

  categoryButton: {
    backgroundColor: '#e2e8f0',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    marginRight: 8,
  },

  activeCategory: {
    backgroundColor: '#075985',
  },

  categoryText: {
    color: '#334155',
    fontWeight: '600',
  },

  activeCategoryText: {
    color: '#ffffff',
  },

  sectionTitle: {
    fontSize: 19,
    fontWeight: 'bold',
    color: '#0f172a',
    marginBottom: 12,
  },

  productRow: {
    justifyContent: 'space-between',
  },

  productCard: {
    width: '48.5%',
    backgroundColor: '#ffffff',
    padding: 10,
    borderRadius: 12,
    marginBottom: 12,
    elevation: 2,
  },

  productImage: {
    width: '100%',
    height: 125,
    resizeMode: 'contain',
  },

  imagePlaceholder: {
    height: 125,
    backgroundColor: '#e0f2fe',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },

  waterIcon: {
    fontSize: 48,
  },

  placeholderText: {
    color: '#075985',
    fontWeight: 'bold',
  },

  productName: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#0f172a',
    marginTop: 10,
    minHeight: 40,
  },

  capacity: {
    color: '#64748b',
    fontSize: 11,
    marginVertical: 5,
  },

  price: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#075985',
    marginVertical: 5,
  },

  addButton: {
    backgroundColor: '#0284c7',
    padding: 10,
    borderRadius: 7,
    alignItems: 'center',
    marginTop: 5,
  },

  disabledButton: {
    backgroundColor: '#94a3b8',
  },

  buttonText: {
    color: '#ffffff',
    fontWeight: 'bold',
    fontSize: 12,
  },

  emptyText: {
    textAlign: 'center',
    marginTop: 30,
    color: '#64748b',
  },

  bottomNav: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: '#ffffff',
    paddingVertical: 12,
    borderTopWidth: 1,
    borderColor: '#e2e8f0',
  },

  navIcon: {
    fontSize: 23,
    textAlign: 'center',
  },

  navText: {
    fontSize: 12,
    color: '#075985',
    textAlign: 'center',
    marginTop: 3,
  },
});
