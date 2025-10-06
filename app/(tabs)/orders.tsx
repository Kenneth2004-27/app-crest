import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  FlatList,
  Modal,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  RefreshControl,
} from "react-native";
import { supabase } from "../Integration/supabase/client";

const { width } = Dimensions.get("window");

const Orders = () => {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "pending" | "completed">("all");
  const [currentUser, setCurrentUser] = useState<string>("");
  const [userData, setUserData] = useState<any>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<any>(null);
  const [fadeAnim] = useState(new Animated.Value(0));
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 800,
      useNativeDriver: true,
    }).start();
  }, []);

  // 🔑 Fetch logged-in user details
  useEffect(() => {
  const fetchUser = async () => {
    try {
      const userId = await AsyncStorage.getItem("user_id");
      if (!userId) {
        console.warn("⚠️ No user_id found in AsyncStorage");
        return;
      }

      const { data, error } = await supabase
        .from("admin_users")
        .select("id, firstname, lastname, role")
        .eq("id", userId)
        .maybeSingle();

      if (error) throw error;
      if (!data) {
        console.warn("⚠️ No user found with this ID:", userId);
        return;
      }

      const fullName = `${data.firstname} ${data.lastname}`;
      setUserData(data);
      setCurrentUser(fullName); // 👈 Set full name for matching

    } catch (err) {
      console.error("❌ Error fetching user:", err);
    } finally {
      setLoading(false);
    }
  };

  fetchUser();
}, []);


  // Fetch orders from Supabase based on the logged-in user
 const fetchOrders = async () => {
  if (!currentUser) return;

  setLoading(true);
  try {
    const { data, error } = await supabase
      .from("quotations")
      .select("id, customer_name, glass_type, thickness, service_mode, status, estimated_price, notes, created_at")
      .eq("customer_name", currentUser); // 👈 Match by full name

    if (error) {
      console.error("Error fetching orders:", error);
      throw error;
    }

    if (data) {
      setOrders(data);
    }
  } catch (error) {
    console.error("Error fetching orders:", error);
  } finally {
    setLoading(false);
  }
};

const onRefresh = async () => {
  setRefreshing(true);   // 👈 start the spinner
  await fetchOrders();   // 👈 reload the data from Supabase
  setRefreshing(false);  // 👈 stop the spinner
};

  useEffect(() => {
    if (currentUser) {
      fetchOrders();
    }
  }, [currentUser]);

  const applyFilters = () => {
    if (filter === "all") return orders;
    return orders.filter((o) => o.status.toLowerCase() === filter);
  };

  const getStatusStyle = (status: string) => {
    switch (status.toLowerCase()) {
      case "pending":
        return { 
          backgroundColor: "#fff3cd", 
          color: "#856404",
          icon: "time-outline" 
        };
      case "processing":
        return { 
          backgroundColor: "#cce7ff", 
          color: "#0066cc",
          icon: "sync-outline" 
        };
      case "completed":
        return { 
          backgroundColor: "#d4edda", 
          color: "#155724",
          icon: "checkmark-circle-outline" 
        };
      default:
        return { 
          backgroundColor: "#e9ecef", 
          color: "#495057",
          icon: "help-circle-outline" 
        };
    }
  };

  const getStatusIcon = (status: string) => {
    const style = getStatusStyle(status);
    return style.icon;
  };

  const FilterButton = ({ title, value }: { title: string; value: "all" | "pending" | "completed" }) => (
    <TouchableOpacity
      style={[
        styles.filterButton,
        filter === value && styles.filterButtonActive
      ]}
      onPress={() => setFilter(value)}
    >
      <Text style={[
        styles.filterButtonText,
        filter === value && styles.filterButtonTextActive
      ]}>
        {title}
      </Text>
    </TouchableOpacity>
  );

  const renderOrder = ({ item, index }: { item: any; index: number }) => (
    <Animated.View
      style={[
        styles.card,
        {
          opacity: fadeAnim,
          transform: [
            {
              translateY: fadeAnim.interpolate({
                inputRange: [0, 1],
                outputRange: [50, 0],
              }),
            },
          ],
        },
      ]}
    >
      <TouchableOpacity
        style={styles.cardContent}
        activeOpacity={0.7}
        onPress={() => {
          setSelectedOrder(item);
          setModalVisible(true);
        }}
      >
        <View style={styles.cardHeader}>
          <View style={styles.customerContainer}>
            <Ionicons name="person-circle-outline" size={20} color="#6366f1" />
            <Text style={styles.orderCustomer}>{item.customer_name}</Text>
          </View>
          <View
            style={[
              styles.statusBadge,
              { backgroundColor: getStatusStyle(item.status).backgroundColor },
            ]}
          >
            <Ionicons 
              name={getStatusIcon(item.status)} 
              size={14} 
              color={getStatusStyle(item.status).color} 
            />
            <Text
              style={[
                styles.statusText,
                { color: getStatusStyle(item.status).color },
              ]}
            >
              {item.status}
            </Text>
          </View>
        </View>

        <View style={styles.productContainer}>
          <Ionicons name="cube-outline" size={16} color="#6b7280" />
          <Text style={styles.orderProduct}>{item.glass_type}</Text>
        </View>

        <View style={styles.detailsRow}>
          <View style={styles.detailItem}>
            <Ionicons name="construct-outline" size={14} color="#6b7280" />
            <Text style={styles.orderService}>{item.service_mode}</Text>
          </View>
          <View style={styles.detailItem}>
            <Ionicons name="speedometer-outline" size={14} color="#6b7280" />
            <Text style={styles.orderThickness}>{item.thickness}</Text>
          </View>
        </View>

        <View style={styles.cardFooter}>
          <Text style={styles.orderDate}>
            {item.created_at ? new Date(item.created_at).toLocaleDateString() : "N/A"}
          </Text>
          <Text style={styles.orderPrice}>
            ₱{item.estimated_price?.toLocaleString() || "0"}
          </Text>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <StatusBar backgroundColor="#4f46e5" />
        <ActivityIndicator size="large" color="#4f46e5" />
        <Text style={styles.loadingText}>Loading your orders...</Text>
      </View>
    );
  }

  if (orders.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <StatusBar backgroundColor="#ffffff" />
        <Ionicons name="document-text-outline" size={80} color="#9ca3af" />
        <Text style={styles.emptyTitle}>No orders found</Text>
        <Text style={styles.emptyText}>
          You don't have any orders yet, {currentUser}
        </Text>
        <TouchableOpacity style={styles.refreshButton} onPress={fetchOrders}>
          <Ionicons name="refresh" size={20} color="#ffffff" />
          <Text style={styles.refreshButtonText}>Refresh</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar backgroundColor="#4f46e5" barStyle="light-content" />
      
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>Your Orders</Text>
          <Text style={styles.headerDescription}>
            Welcome back, <Text style={styles.userName}>{currentUser}</Text>
          </Text>
        </View>
        <View style={styles.avatar}>
          <Ionicons name="person" size={24} color="#4f46e5" />
        </View>
      </View>

      {/* Filter Tabs */}
      <View style={styles.filterContainer}>
        <FilterButton title="All Orders" value="all" />
        <FilterButton title="Pending" value="pending" />
        <FilterButton title="Completed" value="completed" />
      </View>

      {/* Orders Count */}
      <View style={styles.statsContainer}>
        <Text style={styles.statsText}>
          Showing {applyFilters().length} of {orders.length} orders
        </Text>
      </View>

      {/* Orders List */}
      <FlatList
        className="mb-[100px]"
        data={applyFilters()}
        keyExtractor={(item) => item.id?.toString() || Math.random().toString()}
        renderItem={renderOrder}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={["#4f46e5"]}
            tintColor="#4f46e5"
            title="Refreshing orders..."
          />
        }
      />

      {/* Order Details Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Order Details</Text>
              <TouchableOpacity 
                style={styles.closeButton}
                onPress={() => setModalVisible(false)}
              >
                <Ionicons name="close" size={24} color="#6b7280" />
              </TouchableOpacity>
            </View>
            
            <ScrollView style={styles.modalContent} showsVerticalScrollIndicator={false}>
              {selectedOrder && (
                <>
                  <View style={styles.detailCard}>
                    <View style={styles.detailItem}>
                      <View style={styles.detailIcon}>
                        <Ionicons name="person" size={20} color="#4f46e5" />
                      </View>
                      <View style={styles.detailText}>
                        <Text style={styles.detailLabel}>Customer</Text>
                        <Text style={styles.detailValue}>{selectedOrder.customer_name}</Text>
                      </View>
                    </View>

                    <View style={styles.detailItem}>
                      <View style={styles.detailIcon}>
                        <Ionicons name="cube" size={20} color="#4f46e5" />
                      </View>
                      <View style={styles.detailText}>
                        <Text style={styles.detailLabel}>Product</Text>
                        <Text style={styles.detailValue}>{selectedOrder.glass_type}</Text>
                      </View>
                    </View>

                    <View style={styles.detailItem}>
                      <View style={styles.detailIcon}>
                        <Ionicons name="construct" size={20} color="#4f46e5" />
                      </View>
                      <View style={styles.detailText}>
                        <Text style={styles.detailLabel}>Service</Text>
                        <Text style={styles.detailValue}>{selectedOrder.service_mode}</Text>
                      </View>
                    </View>

                    <View style={styles.detailItem}>
                      <View style={styles.detailIcon}>
                        <Ionicons name="speedometer" size={20} color="#4f46e5" />
                      </View>
                      <View style={styles.detailText}>
                        <Text style={styles.detailLabel}>Thickness</Text>
                        <Text style={styles.detailValue}>{selectedOrder.thickness}</Text>
                      </View>
                    </View>

                    <View style={styles.detailItem}>
                      <View style={styles.detailIcon}>
                        <Ionicons name="pricetag" size={20} color="#4f46e5" />
                      </View>
                      <View style={styles.detailText}>
                        <Text style={styles.detailLabel}>Price</Text>
                        <Text style={[styles.detailValue, styles.priceValue]}>
                          ₱{selectedOrder.estimated_price?.toLocaleString() || "0"}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.detailItem}>
                      <View style={styles.detailIcon}>
                        <Ionicons name="flag" size={20} color="#4f46e5" />
                      </View>
                      <View style={styles.detailText}>
                        <Text style={styles.detailLabel}>Status</Text>
                        <View style={[
                          styles.statusBadge,
                          { backgroundColor: getStatusStyle(selectedOrder.status).backgroundColor },
                        ]}>
                          <Ionicons 
                            name={getStatusIcon(selectedOrder.status)} 
                            size={14} 
                            color={getStatusStyle(selectedOrder.status).color} 
                          />
                          <Text style={[
                            styles.statusText,
                            { color: getStatusStyle(selectedOrder.status).color },
                          ]}>
                            {selectedOrder.status}
                          </Text>
                        </View>
                      </View>
                    </View>

                    {selectedOrder.notes && (
                      <View style={styles.detailItem}>
                        <View style={styles.detailIcon}>
                          <Ionicons name="document-text" size={20} color="#4f46e5" />
                        </View>
                        <View style={styles.detailText}>
                          <Text style={styles.detailLabel}>Notes</Text>
                          <Text style={styles.detailValue}>{selectedOrder.notes}</Text>
                        </View>
                      </View>
                    )}
                  </View>
                </>
              )}

              <TouchableOpacity
                style={styles.modalButton}
                onPress={() => setModalVisible(false)}
              >
                <Ionicons name="close-circle" size={20} color="#ffffff" />
                <Text style={styles.modalButtonText}>Close Details</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f8fafc",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#ffffff",
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: "#6b7280",
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#ffffff",
    padding: 20,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: "600",
    color: "#374151",
    marginTop: 16,
  },
  emptyText: {
    fontSize: 16,
    color: "#6b7280",
    textAlign: "center",
    marginTop: 8,
    lineHeight: 22,
  },
  refreshButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#4f46e5",
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 20,
  },
  refreshButtonText: {
    color: "#ffffff",
    fontWeight: "600",
    marginLeft: 8,
  },
  header: {
    backgroundColor: "#4f46e5",
    paddingTop: 20,
    paddingBottom: 20,
    paddingHorizontal: 20,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  headerContent: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: "700",
    color: "#ffffff",
  },
  headerDescription: {
    fontSize: 16,
    color: "#e0e7ff",
    marginTop: 4,
  },
  userName: {
    color: "#ffffff",
    fontWeight: "600",
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#ffffff",
    justifyContent: "center",
    alignItems: "center",
  },
  filterContainer: {
    flexDirection: "row",
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: "#ffffff",
  },
  filterButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 8,
    backgroundColor: "#f1f5f9",
  },
  filterButtonActive: {
    backgroundColor: "#4f46e5",
  },
  filterButtonText: {
    fontSize: 14,
    fontWeight: "500",
    color: "#64748b",
  },
  filterButtonTextActive: {
    color: "#ffffff",
  },
  statsContainer: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: "#ffffff",
    borderBottomWidth: 1,
    borderBottomColor: "#e2e8f0",
  },
  statsText: {
    fontSize: 14,
    color: "#6b7280",
  },
  listContent: {
    padding: 16,
  },
  card: {
    backgroundColor: "#ffffff",
    borderRadius: 16,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  cardContent: {
    padding: 20,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 12,
  },
  customerContainer: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  orderCustomer: {
    fontSize: 16,
    fontWeight: "600",
    color: "#1f2937",
    marginLeft: 8,
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: "600",
    marginLeft: 4,
    textTransform: "capitalize",
  },
  productContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  orderProduct: {
    fontSize: 15,
    fontWeight: "500",
    color: "#374151",
    marginLeft: 8,
  },
  detailsRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  detailItem: {
    flexDirection: "row",
    alignItems: "center",
    marginRight: 16,
  },
  orderService: {
    fontSize: 13,
    color: "#6b7280",
    marginLeft: 4,
  },
  orderThickness: {
    fontSize: 13,
    color: "#6b7280",
    marginLeft: 4,
  },
  cardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#f1f5f9",
  },
  orderDate: {
    fontSize: 12,
    color: "#9ca3af",
  },
  orderPrice: {
    fontSize: 18,
    fontWeight: "700",
    color: "#059669",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  modalSheet: {
    backgroundColor: "#ffffff",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: "90%",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#f1f5f9",
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#1f2937",
  },
  closeButton: {
    padding: 4,
  },
  modalContent: {
    padding: 20,
  },
  detailCard: {
    backgroundColor: "#f8fafc",
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
  },
  detailItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 20,
  },
  detailIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#e0e7ff",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  detailText: {
    flex: 1,
  },
  detailLabel: {
    fontSize: 14,
    fontWeight: "500",
    color: "#6b7280",
    marginBottom: 4,
  },
  detailValue: {
    fontSize: 16,
    color: "#1f2937",
    lineHeight: 22,
  },
  priceValue: {
    fontSize: 18,
    fontWeight: "600",
    color: "#059669",
  },
  modalButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#4f46e5",
    padding: 16,
    borderRadius: 14,
    marginTop: 8,
  },
  modalButtonText: {
    color: "#ffffff",
    fontWeight: "600",
    fontSize: 16,
    marginLeft: 8,
  },
});

export default Orders;