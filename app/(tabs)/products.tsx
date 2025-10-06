import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Picker } from "@react-native-picker/picker";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  FlatList,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { supabase } from "../Integration/supabase/client";

const { width } = Dimensions.get("window");

const Products = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "newest">("all");
  const [currentUser, setCurrentUser] = useState<string>("");
  const [userData, setUserData] = useState<any>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [submitting, setSubmitting] = useState(false);
   // 🔑 Fetch logged-in user details
useEffect(() => {
  const fetchUserProfile = async () => {
    try {
      const userId = await AsyncStorage.getItem("user_id"); // ✅ get user id from storage
      if (!userId) {
        console.warn("⚠️ No user_id found in AsyncStorage");
        return;
      }

      const { data, error } = await supabase
        .from("admin_users") // ✅ your table
        .select("firstname, lastname") // only what you need
        .eq("id", userId)
        .maybeSingle();

      if (error) throw error;

      if (!data) {
        console.warn("⚠️ No user found with this ID:", userId);
        return;
      }

      // ✅ combine firstname + lastname into full name
      setFormData((prev) => ({
        ...prev,
        currentUser: `${data.firstname} ${data.lastname}`,
      }));
    } catch (err) {
      console.error("Error fetching profile:", err.message);
    }
  };

  fetchUserProfile();
}, []);

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    glassType: "",
    glassPrice: 0,
    thickness: "",
    shape: "",
    contact: "",
    service: "",
    customShape: "",
    currentUser: "",
    notes: "",
  });

  // Fetch products from Supabase
  const fetchProducts = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("products")
        .select("id, name, description, price, image_url, category")
        .order("created_at", { ascending: false });

      if (error) {
        Alert.alert("Error", "Failed to load products");
        return;
      }

      setProducts(data || []);
    } catch (error) {
      Alert.alert("Error", "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
    
  }, []);

  const applyFilters = () => {
    let filtered = [...products];

    if (searchTerm) {
      filtered = filtered.filter((p) =>
        p.name.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (filter === "newest") {
      filtered = filtered.sort((a, b) => Number(b.id) - Number(a.id));
    }

    return filtered;
  };

  // Add these inside your Products component, before the return()

// Calculate estimated total price
const calculateTotal = () => {
  let total = 0;
  // Glass price
  if (formData.glassPrice) {
    total += formData.glassPrice;
  }

  // Delivery fee
  if (formData.service === "delivery") {
    total += 500;
  }

  return total;
};


// Handle submit request
const handleSubmit = async () => {
  if (!formData.currentUser || !formData.contact || !formData.glassType) {
    Alert.alert("Missing Info", "Please fill all required fields (*)");
    return;
  }

  setSubmitting(true);
  try {
    const { error } = await supabase.from("quotations").insert([
      {
        customer_name: formData.currentUser,
        contact_number: formData.contact,
        glass_type: formData.glassType,
        thickness: formData.thickness,
        shape: formData.shape,
        custom_shape: formData.shape === "Custom" ? formData.customShape : null,
        service_mode: formData.service,
        estimated_price: calculateTotal(), // ✅ FIXED typo
        notes: formData.notes,
        status: "pending",
      },
    ]);

    if (error) throw error;

    Alert.alert("Success", "Your request has been submitted!");
    setFormData({
      currentUser: "",
      email: "",
      glassType: "",
      thickness: "",
      shape: "",
      contact: "",
      service: "",
      customShape: "",
      notes: "",
    });
    setModalVisible(false);
  } catch (err) {
    console.error("Submit error:", err); 
    Alert.alert("Error", "Failed to submit request");
  } finally {
    setSubmitting(false);
  }
};



  const renderProduct = ({ item }: { item: any }) => (
    <View style={styles.card}>
      <View style={styles.imageContainer}>
        {item.image_url ? (
          <Image
            source={{ uri: item.image_url }}
            style={styles.image}
            resizeMode="cover"
          />
        ) : (
          <View style={styles.noImage}>
            <Ionicons name="image-outline" size={40} color="#cbd5e1" />
          </View>
        )}
        {item.category && (
          <View style={styles.categoryBadge}>
            <Text style={styles.categoryText}>{item.category}</Text>
          </View>
        )}
      </View>

      <View style={styles.cardBody}>
        <Text style={styles.productName}>{item.name}</Text>
        <Text style={styles.productDescription} numberOfLines={2}>
          {item.description}
        </Text>
        
        <View style={styles.cardFooter}>
          <Text style={styles.price}>
            {item.price ? `₱${item.price.toLocaleString()}` : "Custom Quote"}
          </Text>
          <TouchableOpacity 
            style={styles.quoteButton}
            onPress={() => setModalVisible(true)}
          >
            <Text style={styles.quoteButtonText}>Get Quote</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );

  const FilterChip = ({ title, value, icon }: { title: string; value: any; icon: string }) => (
    <TouchableOpacity
      style={[styles.filterChip, filter === value && styles.filterChipActive]}
      onPress={() => setFilter(value)}
    >
      <Ionicons 
        name={icon} 
        size={16} 
        color={filter === value ? "#ffffff" : "#64748b"} 
      />
      <Text style={[styles.filterChipText, filter === value && styles.filterChipTextActive]}>
        {title}
      </Text>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Products</Text>
          <Text style={styles.headerSubtitle}>Glass & Aluminum Solutions</Text>
        </View>
        <View style={styles.avatar}>
          <Ionicons name="cube-outline" size={20} color="#4f46e5" />
        </View>
      </View>

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <Ionicons name="search" size={18} color="#64748b" style={styles.searchIcon} />
        <TextInput
          value={searchTerm}
          onChangeText={setSearchTerm}
          placeholder="Search products..."
          placeholderTextColor="#94a3b8"
          style={styles.searchInput}
        />
        {searchTerm ? (
          <TouchableOpacity onPress={() => setSearchTerm("")}>
            <Ionicons name="close-circle" size={18} color="#94a3b8" />
          </TouchableOpacity>
        ) : null}
      </View>

      {/* Filter Chips */}
      <View style={styles.filterCard}>
        <Text style={styles.filterLabel}>Filter by:</Text>
        <View style={styles.filterRow}>
          <FilterChip title="All Products" value="all" icon="grid-outline" />
          <FilterChip title="Newest" value="newest" icon="time-outline" />
        </View>
      </View>

      {/* Product List */}
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#4f46e5" />
          <Text style={styles.loadingText}>Loading products...</Text>
        </View>
      ) : (
        <FlatList
          data={applyFilters()}
          keyExtractor={(item) => item.id.toString()}
          renderItem={renderProduct}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            <Text style={styles.resultsText}>
              {applyFilters().length} products found
            </Text>
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="search-outline" size={48} color="#cbd5e1" />
              <Text style={styles.emptyTitle}>No products found</Text>
              <Text style={styles.emptyText}>
                Try adjusting your search or filter
              </Text>
            </View>
          }
        />
      )}

      {/* Floating Action Button */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => setModalVisible(true)}
      >
        <Ionicons name="create-outline" size={20} color="#ffffff" />
      </TouchableOpacity>

      {/* Custom Quote Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Request Quote</Text>
              <TouchableOpacity 
                onPress={() => setModalVisible(false)}
              >
                <Ionicons name="close" size={22} color="#64748b" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
              {/* Glass Type */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>
                  Glass Type <Text style={styles.required}>*</Text>
                </Text>
                <Picker
                  selectedValue={formData.glassType}
                  onValueChange={(value, index) => {
                    const glassOptions: Record<string, number> = {
                      "Clear Glass": 100,
                      "Frosted Glass": 120,
                      "Tinted Glass": 130,
                      "Tempered Glass": 180,
                      "Laminated Glass": 200,
                    };

                    setFormData({
                      ...formData,
                      glassType: value,                // name (string)
                      glassPrice: glassOptions[value] || 0,  // price (number)
                    });
                  }}
                >
                  <Picker.Item label="Select glass type" value="" />
                  <Picker.Item label="Clear Glass - ₱100" value="Clear Glass" />
                  <Picker.Item label="Frosted Glass - ₱120" value="Frosted Glass" />
                  <Picker.Item label="Tinted Glass - ₱130" value="Tinted Glass" />
                  <Picker.Item label="Tempered Glass - ₱180" value="Tempered Glass" />
                  <Picker.Item label="Laminated Glass - ₱200" value="Laminated Glass" />
                </Picker>
              </View>

              {/* Glass Thickness */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Glass Thickness</Text>
                <View style={styles.pickerContainer}>
                  <Picker
                    selectedValue={formData.thickness}
                    onValueChange={(value) => setFormData({ ...formData, thickness: value })}
                  >
                    <Picker.Item label="Select thickness" value="" />
                    <Picker.Item label="3mm" value="3mm" />
                    <Picker.Item label="5mm" value="5mm" />
                    <Picker.Item label="6mm" value="6mm" />
                    <Picker.Item label="10mm" value="10mm" />
                    <Picker.Item label="12mm" value="12mm" />
                  </Picker>
                </View>
              </View>

              {/* Glass Shape */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Glass Shape</Text>
                <View style={styles.shapeGrid}>
                  {["Circular", "Square", "Rectangular", "Hexagon", "Custom"].map((shape) => (
                    <TouchableOpacity
                      key={shape}
                      style={[styles.shapeOption, formData.shape === shape && styles.shapeOptionActive]}
                      onPress={() => setFormData({ ...formData, shape })}
                    >
                      <Text style={[styles.shapeText, formData.shape === shape && styles.shapeTextActive]}>
                        {shape}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Custom Shape Input */}
              {formData.shape === "Custom" && (
                <View style={styles.inputGroup}>
                  <TextInput
                    placeholder="Describe your custom shape..."
                    placeholderTextColor="#94a3b8"
                    value={formData.customShape}
                    onChangeText={(text) => setFormData({ ...formData, customShape: text })}
                    style={styles.textArea}
                    multiline
                    numberOfLines={3}
                  />
                </View>
              )}

              {/* Service Mode */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Service Mode</Text>
                <View style={styles.serviceGrid}>
                  {[
                    { label: "Pick-Up", value: "pickup", icon: "business-outline" },
                    { label: "Delivery (+₱500)", value: "delivery", icon: "car-outline" }
                  ].map((option) => (
                    <TouchableOpacity
                      key={option.value}
                      style={[styles.serviceOption, formData.service === option.value && styles.serviceOptionActive]}
                      onPress={() => setFormData({ ...formData, service: option.value })}
                    >
                      <Ionicons 
                        name={option.icon} 
                        size={18} 
                        color={formData.service === option.value ? "#ffffff" : "#64748b"} 
                      />
                      <Text style={[styles.serviceText, formData.service === option.value && styles.serviceTextActive]}>
                        {option.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Price Summary */}
              <View style={styles.priceSummary}>
                <Text style={styles.priceLabel}>Estimated Total:</Text>
                <Text style={styles.priceValue}>₱{calculateTotal().toLocaleString()}</Text>
              </View>

              {/* Customer Details */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>
                  Full Name <Text style={styles.required}>*</Text>
                </Text>
              <TextInput
                placeholder="Enter your full name"
                placeholderTextColor="#94a3b8"
                value={formData.currentUser}
                editable={false} 
                style={styles.input}
              />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>
                  Contact Number <Text style={styles.required}>*</Text>
                </Text>
                <TextInput
                  placeholder="Enter your contact number"
                  placeholderTextColor="#94a3b8"
                  value={formData.contact}
                  onChangeText={(text) => setFormData({ ...formData, contact: text })}
                  style={styles.input}
                  keyboardType="phone-pad"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Additional Notes</Text>
                <TextInput
                  placeholder="Any special requirements or notes..."
                  placeholderTextColor="#94a3b8"
                  value={formData.notes}
                  onChangeText={(text) => setFormData({ ...formData, notes: text })}
                  style={styles.textArea}
                  multiline
                  numberOfLines={3}
                />
              </View>

              {/* Submit Button */}
              <TouchableOpacity 
                style={[styles.submitButton, submitting && styles.submitButtonDisabled]}
                onPress={handleSubmit}
                disabled={submitting}
              >
                {submitting ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <>
                    <Ionicons name="send-outline" size={18} color="#ffffff" />
                    <Text style={styles.submitButtonText}>Submit Request</Text>
                  </>
                )}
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
    backgroundColor: "#ffffff",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 20,
    backgroundColor: "#ffffff",
    borderBottomWidth: 1,
    borderBottomColor: "#f1f5f9",
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: "700",
    color: "#0f172a",
  },
  headerSubtitle: {
    fontSize: 16,
    color: "#64748b",
    marginTop: 4,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#f1f5f9",
    justifyContent: "center",
    alignItems: "center",
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f8fafc",
    marginHorizontal: 12,
    marginVertical: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  searchIcon: {
    marginRight: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: "#0f172a",
  },
  filterContainer: {
    marginBottom: 8,
  },
  filterContent: {
    paddingHorizontal: 20,
  },
  filterChip: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f8fafc",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    marginRight: 12,
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  filterChipActive: {
    backgroundColor: "#4f46e5",
    borderColor: "#4f46e5",
  },
  filterChipText: {
    fontSize: 14,
    fontWeight: "500",
    color: "#64748b",
    marginLeft: 6,
  },
  filterChipTextActive: {
    color: "#ffffff",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: "#64748b",
  },
  listContent: {
    padding: 20,
  },
  resultsText: {
    fontSize: 14,
    color: "#64748b",
    marginBottom: 16,
  },
  card: {
    backgroundColor: "#ffffff",
    borderRadius: 16,
    marginBottom: 66,
    marginTop: 40,
    borderWidth: 1,
    borderColor: "#f1f5f9",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  imageContainer: {
    position: "relative",
  },
  image: {
    width: "100%",
    height: 180,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  noImage: {
    width: "100%",
    height: 180,
    backgroundColor: "#f8fafc",
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    justifyContent: "center",
    alignItems: "center",
  },
  categoryBadge: {
    position: "absolute",
    top: 12,
    right: 12,
    backgroundColor: "#4f46e5",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  categoryText: {
    color: "#ffffff",
    fontSize: 12,
    fontWeight: "600",
  },
  cardBody: {
    padding: 20,
  },
  productName: {
    fontSize: 18,
    fontWeight: "600",
    color: "#0f172a",
    marginBottom: 8,
  },
  productDescription: {
    fontSize: 14,
    color: "#64748b",
    lineHeight: 20,
    marginBottom: 16,
  },
  cardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  price: {
    fontSize: 18,
    fontWeight: "700",
    color: "#059669",
  },
  quoteButton: {
    backgroundColor: "#4f46e5",
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  quoteButtonText: {
    color: "#ffffff",
    fontWeight: "600",
    fontSize: 14,
  },
  emptyContainer: {
    alignItems: "center",
    paddingVertical: 80,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#334155",
    marginTop: 16,
  },
  emptyText: {
    fontSize: 14,
    color: "#64748b",
    marginTop: 8,
  },
  fab: {
    position: "absolute",
    right: 20,
    bottom: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "#4f46e5",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.5)",
    justifyContent: "center",
    padding: 20,
  },
  modalContent: {
    backgroundColor: "#ffffff",
    borderRadius: 20,
    maxHeight: "90%",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 12,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 24,
    borderBottomWidth: 1,
    borderBottomColor: "#f1f5f9",
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#0f172a",
  },
  modalBody: {
    padding: 24,
  },
  inputGroup: {
    marginBottom: 24,
  },
  label: {
    fontSize: 16,
    fontWeight: "600",
    color: "#334155",
    marginBottom: 8,
  },
  required: {
    color: "#dc2626",
  },
  pickerContainer: {
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 12,
    backgroundColor: "#f8fafc",
    overflow: "hidden",
  },
  shapeGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  shapeOption: {
    flex: 1,
    minWidth: "30%",
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 12,
    alignItems: "center",
    backgroundColor: "#f8fafc",
  },
  shapeOptionActive: {
    backgroundColor: "#4f46e5",
    borderColor: "#4f46e5",
  },
  shapeText: {
    fontSize: 14,
    fontWeight: "500",
    color: "#64748b",
  },
  shapeTextActive: {
    color: "#ffffff",
  },
  serviceGrid: {
    flexDirection: "row",
    gap: 12,
  },
  serviceOption: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 12,
    backgroundColor: "#f8fafc",
  },
  serviceOptionActive: {
    backgroundColor: "#4f46e5",
    borderColor: "#4f46e5",
  },
  serviceText: {
    fontSize: 14,
    fontWeight: "500",
    color: "#64748b",
    marginLeft: 6,
  },
  serviceTextActive: {
    color: "#ffffff",
  },
  input: {
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    backgroundColor: "#f8fafc",
    color: "#0f172a",
  },
  textArea: {
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    backgroundColor: "#f8fafc",
    color: "#0f172a",
    height: 100,
    textAlignVertical: "top",
  },
  priceSummary: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#f0f9ff",
    padding: 20,
    borderRadius: 12,
    marginVertical: 8,
  },
  priceLabel: {
    fontSize: 16,
    fontWeight: "600",
    color: "#0369a1",
  },
  priceValue: {
    fontSize: 20,
    fontWeight: "700",
    color: "#059669",
  },
  submitButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#4f46e5",
    paddingVertical: 16,
    borderRadius: 12,
    marginTop: 8,
    marginBottom: 40,
  },
  submitButtonDisabled: {
    backgroundColor: "#cbd5e1",
  },
  submitButtonText: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "600",
    marginLeft: 8,
  },

  filterCard: {
  backgroundColor: '#ffffff',
  marginHorizontal: 20,
  marginVertical: 16,
  padding: 16,
  borderRadius: 16,
  borderWidth: 1,
  borderColor: '#f1f5f9',
  shadowColor: '#000',
  shadowOffset: { width: 0, height: 2 },
  shadowOpacity: 0.05,
  shadowRadius: 8,
  elevation: 3,
},
filterLabel: {
  fontSize: 14,
  fontWeight: '600',
  color: '#64748b',
  marginBottom: 12,
},
filterRow: {
  flexDirection: 'row',
},
});


export default Products;