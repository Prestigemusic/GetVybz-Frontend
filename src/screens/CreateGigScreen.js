import React, { useState, useEffect, useCallback, useRef } from "react"; 
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
  Platform,
  KeyboardAvoidingView,
  Modal,
  TouchableWithoutFeedback,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation, useFocusEffect, useRoute } from "@react-navigation/native";
import AsyncStorage from "@react-native-async-storage/async-storage"; 
import DateTimePicker from "@react-native-community/datetimepicker";
import { useAuth } from "../context/AuthContext";
// Assuming apiPut and apiDelete exist alongside apiPost for completeness
import { apiPost, apiPut, apiDelete } from "../api/client"; 

// Key for AsyncStorage
const STORAGE_KEY = '@CreateGigForm';

// Common Gig Types for Selection Chips
const GIG_TYPES = [
  "DJ", "Photography", "Videography", "Catering", 
  "Security", "Live Music", "Event Planning", "Venue Staff"
];

// Available Currencies
const CURRENCIES = [
    { code: 'NGN', symbol: '₦' },
    { code: 'USD', symbol: '$' },
];

// Function to safely format numbers (for display in the modal)
const formatCurrency = (payString) => {
    // Expected format from CurrencyInputField: "NGN 350000" or "USD 2500.50"
    const match = payString.match(/([A-Z]{3})\s*([\d.,]+)/);
    if (!match) return 'N/A';

    const currencyCode = match[1];
    const amountString = match[2];
    
    // Clean amount by removing commas, keeping decimals
    const cleanAmount = amountString.replace(/,/g, ''); 
    const numericAmount = parseFloat(cleanAmount);
    
    if (isNaN(numericAmount)) return 'N/A';
    
    // Use the appropriate locale for robust, locale-aware formatting
    const locale = currencyCode === 'NGN' ? 'en-NG' : 'en-US';

    return new Intl.NumberFormat(locale, {
        style: 'currency',
        currency: currencyCode,
        minimumFractionDigits: 0, 
        maximumFractionDigits: 2, 
    }).format(numericAmount);
};

// --- Helper Components ---
const FormField = ({ label, placeholder, value, onChangeText, multiline = false, keyboardType = 'default' }) => (
    <View style={formStyles.fieldContainer}>
        <Text style={formStyles.label}>{label}</Text>
        <TextInput
            style={[formStyles.input, multiline && formStyles.multilineInput]}
            placeholder={placeholder}
            placeholderTextColor="#B0B0B0"
            value={value}
            onChangeText={onChangeText}
            multiline={multiline}
            numberOfLines={multiline ? 4 : 1}
            keyboardType={keyboardType}
            textAlignVertical={multiline ? 'top' : 'center'} 
        />
    </View>
);

const CurrencyInputField = ({ label, value, onChange }) => {
    // Logic to parse the combined string value ("NGN 350000")
    const parseValue = (currentValue) => {
        const initialMatch = currentValue.match(/([A-Z]{3})\s*(.*)/);
        return {
            currency: initialMatch ? initialMatch[1] : CURRENCIES[0].code,
            amount: initialMatch ? initialMatch[2].trim() : '',
        };
    };
    
    const [localState, setLocalState] = useState(parseValue(value));

    // EFFECT: ONLY update local state when the external 'value' prop changes (for editing/loading)
    useEffect(() => {
        const newParsedState = parseValue(value);
        // Only update local state if external value is significantly different
        if (newParsedState.currency !== localState.currency || newParsedState.amount !== localState.amount) {
            setLocalState(newParsedState);
        }
    }, [value]); // Depend only on the external value prop
    
    // HANDLER: Update currency and notify parent immediately
    const handleCurrencyChange = (newCurrency) => {
        setLocalState(prev => {
            const newState = { ...prev, currency: newCurrency };
            // Notify parent immediately
            onChange(`${newState.currency} ${newState.amount}`);
            return newState;
        });
    };

    // HANDLER: Update amount and notify parent immediately
    const handleAmountChange = (text) => {
        let newText = text.replace(/[^0-9.]/g, ''); 
        const parts = newText.split('.');
        if (parts.length > 2) {
            newText = parts[0] + '.' + parts.slice(1).join('');
        }
        
        setLocalState(prev => {
            const newState = { ...prev, amount: newText };
            // Notify parent immediately
            onChange(`${newState.currency} ${newState.amount}`);
            return newState;
        });
    };
    
    const { currency, amount } = localState;

    return (
        <View style={formStyles.fieldContainer}>
            <Text style={formStyles.label}>{label}</Text>
            
            <View style={formStyles.currencyChipsContainer}>
                {CURRENCIES.map((c) => (
                    <TouchableOpacity
                        key={c.code}
                        style={[
                            formStyles.chip,
                            currency === c.code && formStyles.chipSelected,
                            { paddingVertical: 8, marginHorizontal: 4, flex: 1 } 
                        ]}
                        // CALL HANDLER that updates parent state directly
                        onPress={() => handleCurrencyChange(c.code)} 
                    >
                        <Text 
                            style={[
                                formStyles.chipText,
                                currency === c.code && formStyles.chipTextSelected,
                            ]}
                        >
                            {c.code} ({c.symbol})
                        </Text>
                    </TouchableOpacity>
                ))}
            </View>

            <View style={formStyles.inputTouchable}>
                <Text style={formStyles.currencySymbol}>{CURRENCIES.find(c => c.code === currency)?.symbol || currency}</Text>
                <TextInput
                    style={formStyles.inputCurrency}
                    placeholder="Enter amount (no commas)"
                    placeholderTextColor="#B0B0B0"
                    // Use local state for value
                    value={amount} 
                    // Call HANDLER that updates parent state directly
                    onChangeText={handleAmountChange} 
                    keyboardType="numeric" 
                />
            </View>
        </View>
    );
};
const DatePickerField = ({ label, value, onChange }) => {
    const [show, setShow] = useState(false);
    // Use an initial date if value is set, otherwise default to today
    const [date, setDate] = useState(value ? new Date(value) : new Date());
    
    // Update internal date state when external value prop changes (for editing)
    useEffect(() => {
        if (value) {
            setDate(new Date(value));
        }
    }, [value]);

    const onDateChange = (event, selectedDate) => {
      const currentDate = selectedDate || date;
      setShow(Platform.OS === 'ios'); setDate(currentDate);
      // Format to YYYY-MM-DD for consistency
      const formattedDate = currentDate.toLocaleDateString('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit' }).replace(/\//g, '-'); 
      onChange(formattedDate);
    };
    return (
      <View style={formStyles.fieldContainer}>
        <Text style={formStyles.label}>{label}</Text>
        <TouchableOpacity onPress={() => setShow(true)} style={formStyles.inputTouchable}>
          <TextInput 
            style={formStyles.input} 
            placeholder="Tap to select date (YYYY-MM-DD)" 
            placeholderTextColor="#B0B0B0" 
            value={value} 
            editable={false} 
          />
          <Ionicons name="calendar-outline" size={24} color="#00E0FF" style={formStyles.iconRight} />
        </TouchableOpacity>
        {show && (<DateTimePicker testID="datePicker" value={date} mode="date" display="default" onChange={onDateChange} />)}
      </View>
    );
};
const TimePickerField = ({ label, value, onChange }) => {
    const [show, setShow] = useState(false);
    // Parse the value into a Date object for the picker if it's a valid time string, otherwise use now.
    const getInitialTime = () => {
        if (value) {
            // Simple parsing assuming '8:00 PM' format
            const now = new Date();
            const [timePart, ampm] = value.split(' ');
            const [hours, minutes] = timePart.split(':').map(Number);
            
            let h = hours;
            if (ampm === 'PM' && h !== 12) h += 12;
            if (ampm === 'AM' && h === 12) h = 0;
            
            now.setHours(h, minutes, 0, 0);
            return now;
        }
        return new Date();
    };
    const [time, setTime] = useState(getInitialTime());
    
    // Update internal time state when external value prop changes (for editing)
    useEffect(() => {
        setTime(getInitialTime());
    }, [value]);

    const onTimeChange = (event, selectedTime) => {
        const currentTime = selectedTime || time;
        setShow(Platform.OS === 'ios'); setTime(currentTime);
        const formattedTime = currentTime.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
        onChange(formattedTime);
    };
    return (
        <View style={formStyles.fieldContainer}>
            <Text style={formStyles.label}>{label}</Text>
            <TouchableOpacity onPress={() => setShow(true)} style={formStyles.inputTouchable}>
                <TextInput style={formStyles.input} placeholder="Tap to select start time (e.g., 8:00 PM)" placeholderTextColor="#B0B0B0" value={value} editable={false} />
                <Ionicons name="time-outline" size={24} color="#00E0FF" style={formStyles.iconRight} />
            </TouchableOpacity>
            {show && (<DateTimePicker testID="timePicker" value={time} mode="time" display="default" onChange={onTimeChange} />)}
        </View>
    );
};
const SectionTitle = ({ title }) => (
    <View style={formStyles.sectionHeader}>
        <Text style={formStyles.sectionTitleText}>{title}</Text>
        <View style={formStyles.sectionDivider} />
    </View>
);
const GigTypeSelector = ({ value, onChange }) => {
    const [customType, setCustomType] = useState(GIG_TYPES.includes(value) ? '' : value);
    useEffect(() => {
        if (GIG_TYPES.includes(value)) {
            setCustomType('');
        }
    }, [value]);
    return (
        <View style={formStyles.fieldContainer}>
            <Text style={formStyles.label}>Gig Type</Text>
            <View style={formStyles.chipContainer}>
                {GIG_TYPES.map((type) => (
                    <TouchableOpacity key={type} style={[formStyles.chip, value === type && formStyles.chipSelected]} onPress={() => onChange(type)}>
                        <Text style={[formStyles.chipText, value === type && formStyles.chipTextSelected]}>{type}</Text>
                    </TouchableOpacity>
                ))}
            </View>
            <TextInput
                style={[formStyles.input, { marginTop: 10 }]}
                placeholder="Or enter a custom type (e.g., Opera Singer)"
                placeholderTextColor="#B0B0B0"
                value={customType}
                onChangeText={(t) => { setCustomType(t); onChange(t); }}
                onFocus={() => { if (GIG_TYPES.includes(value)) onChange(''); }}
            />
        </View>
    );
};

// --- Main Screen Component ---
const CreateGigScreen = () => {
    const navigation = useNavigation();
    const route = useRoute();
    const { user, token } = useAuth();
    
    // Check if we are editing an existing gig
    const { gigId, initialData } = route.params || {};

    const initialFormState = {
        gigType: "",
        date: "",
        time: "",
        duration: "",
        location: "",
        pay: "NGN ", 
        description: "",
    };

    const [form, setForm] = useState(initialFormState);
    const [isModalVisible, setIsModalVisible] = useState(false);
    
    // Use a Ref to store the latest state for persistence 
    const formRef = useRef(form);

    const handleChange = (field, value) => {
        setForm((prev) => ({ ...prev, [field]: value }));
    };
    
    // Keep the ref updated with the latest state (runs on every render)
    useEffect(() => {
        formRef.current = form;
    }, [form]);
    
    // --- STATE PERSISTENCE LOGIC ---
    const saveFormState = async (currentForm) => {
        // Only save if it's a new gig (no gigId)
        if (!gigId) {
             try {
                // Prevent saving if the form is empty after submission (cleared to initial state)
                if (currentForm.gigType || currentForm.date || currentForm.location) {
                    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(currentForm));
                } else {
                    // Clear storage if the form is fully reset
                    await AsyncStorage.removeItem(STORAGE_KEY);
                }
            } catch (e) {
                console.error("Failed to save form state:", e);
            }
        }
    };

    const loadFormState = async () => {
        // If we are editing, use the provided initialData and skip loading saved state
        if (initialData) {
            setForm(initialData);
            return;
        }

        // Otherwise, try to load saved state for new gig form
        try {
            const jsonValue = await AsyncStorage.getItem(STORAGE_KEY);
            if (jsonValue) {
                // IMPORTANT: Use the functional update to ensure we don't rely on 'form' being in dep array
                setForm(JSON.parse(jsonValue));
            }
        } catch (e) {
            console.error("Failed to load form state:", e);
        }
    };
    
    // Loads state on focus, saves state on blur
    useFocusEffect(
        // IMPORTANT: useCallback ensures the function reference is stable, preventing loops
        useCallback(() => {
            loadFormState();
            
            // Return cleanup function to save data on blur
            return () => {
                // Use the ref to access the latest state safely without dependency
                saveFormState(formRef.current); 
            };
        }, [gigId, initialData]) // Depend only on gigId/initialData to reload initial data, not 'form' itself
    );
    
    useEffect(() => {
        // Update screen title based on mode
        navigation.setOptions({ title: gigId ? "Edit/Repost Gig" : "Post a New Gig" });
    }, [gigId, navigation]);


    // 1. Initial validation and open modal
    const showConfirmation = () => {
        const missingFields = [];
        // Basic validation for required fields
        if (!form.gigType || form.gigType.trim() === '') missingFields.push("Gig Type");
        if (!form.date || form.date.trim() === '') missingFields.push("Date");
        if (!form.location || form.location.trim() === '') missingFields.push("Location");
        
        // Basic validation for pay (must not be just the currency code)
        if (!form.pay || form.pay.trim().length <= 4) missingFields.push("Expected Pay"); 

        if (missingFields.length > 0) {
            Alert.alert(
                "Missing Required Info", 
                `Please fill out the following required fields: ${missingFields.join(', ')}.`,
                [{ text: "OK" }]
            );
            return;
        }

        setIsModalVisible(true);
    };


    // 2. Final submission logic
    const submitGig = async () => {
        setIsModalVisible(false);
        
        // Ensure user is authenticated before attempting API call
        if (!user) {
            Alert.alert("Authentication Required", "Please log in to post a gig.");
            return;
        }

        try {
            const payload = {
                ...form,
                // Use the most reliable ID for the logged-in user
                createdBy: user?.uid || user?.id || user?._id || "anonymous",
            };
            
            let response;
            const isUpdate = !!gigId;

            if (isUpdate) {
                // Update or Repost existing gig
                console.log(`Updating existing gig: ${gigId}`);
                // FIX: Added /api prefix to endpoint for explicit path matching
                response = await apiPut(`/api/gigs/${gigId}`, payload, token);
            } else {
                // New Post
                console.log("Posting new gig.");
                // FIX: Added /api prefix to endpoint for explicit path matching
                response = await apiPost("/api/gigs", payload, token);
            }
            
            // Clear storage and reset form state on successful submission
            await AsyncStorage.removeItem(STORAGE_KEY);
            setForm(initialFormState); // Reset form inputs
            
            const successMessage = isUpdate 
                ? "Gig successfully updated and reposted!" 
                : "Your gig has been posted and Pros are now viewing it!";

            Alert.alert("Success", successMessage);
            // Navigate back to the dashboard or home screen
            navigation.goBack(); 
            
        } catch (err) {
            console.error("❌ Error posting/updating gig:", err);
            Alert.alert("Error", `Failed to ${gigId ? 'update' : 'post'} gig. Please try again. If editing, ensure you have permission.`);
        }
    };
    
    // --- Component for the Confirmation Modal ---
    const ConfirmationModal = () => {
        const modalFormattedPay = formatCurrency(form.pay);
        
        return (
            <Modal
                animationType="fade"
                transparent={true}
                visible={isModalVisible}
                onRequestClose={() => setIsModalVisible(false)}
            >
                <TouchableWithoutFeedback onPress={() => setIsModalVisible(false)}>
                    <View style={formStyles.modalOverlay}>
                        <View style={formStyles.modalContent}>
                            <Text style={formStyles.modalTitle}>Confirm Your Gig Post</Text>
                            <ScrollView style={formStyles.modalSummary} contentContainerStyle={{ paddingBottom: 10 }}>
                                <Text style={formStyles.modalLabel}>Gig Type:</Text>
                                <Text style={formStyles.modalValue}>{form.gigType || 'N/A'}</Text>
                                
                                <Text style={formStyles.modalLabel}>Date & Time:</Text>
                                <Text style={formStyles.modalValue}>{`${form.date} @ ${form.time}` || 'N/A'}</Text>
                                
                                <Text style={formStyles.modalLabel}>Location:</Text>
                                <Text style={formStyles.modalValue}>{form.location || 'N/A'}</Text>

                                <Text style={formStyles.modalLabel}>Duration:</Text>
                                <Text style={formStyles.modalValue}>{form.duration || 'N/A'}</Text>

                                <Text style={formStyles.modalLabel}>Expected Pay:</Text>
                                <Text style={formStyles.modalValue}>{modalFormattedPay}</Text> 
                                
                                <Text style={formStyles.modalLabel}>Description:</Text>
                                <Text style={formStyles.modalValueDescription}>{form.description.substring(0, 150) + (form.description.length > 150 ? '...' : '') || 'N/A'}</Text>
                            </ScrollView>

                            <View style={formStyles.modalActions}>
                                <TouchableOpacity 
                                    style={[formStyles.modalButton, formStyles.modalButtonEdit]}
                                    onPress={() => setIsModalVisible(false)}
                                >
                                    <Text style={formStyles.modalButtonText}>Go Back & Edit</Text>
                                </TouchableOpacity>
                                
                                <TouchableOpacity 
                                    style={[formStyles.modalButton, formStyles.modalButtonConfirm]}
                                    onPress={submitGig} 
                                >
                                    <Text style={[formStyles.modalButtonText, formStyles.modalButtonTextConfirm]}>
                                        {gigId ? "Confirm & Repost" : "Confirm & Post"}
                                    </Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                    </View>
                </TouchableWithoutFeedback>
            </Modal>
        );
    };


    return (
        <SafeAreaView style={formStyles.container}>
            
            <ConfirmationModal /> 
            
            <KeyboardAvoidingView 
                behavior={Platform.OS === "ios" ? "padding" : "height"} 
                style={formStyles.keyboardAvoidingView}
                keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0} 
            >
                <ScrollView contentContainerStyle={formStyles.scrollContent}>
                    
                    <View style={formStyles.header}>
                        <Text style={formStyles.title}>{gigId ? "Edit/Repost Gig" : "Post a New Gig"}</Text>
                        <Text style={formStyles.subtitle}>
                            {gigId ? "Update the details and repost to get new offers." : "Tell us about the event so Pros can send their best offers."}
                        </Text>
                    </View>

                    {/* SECTION 1: What is the Gig? */}
                    <SectionTitle title="Gig Details" />
                    
                    <GigTypeSelector 
                        value={form.gigType} 
                        onChange={(t) => handleChange("gigType", t)} 
                    />
                    
                    <FormField
                        label="Duration"
                        placeholder="e.g., 4 hours, All Night"
                        value={form.duration}
                        onChangeText={(t) => handleChange("duration", t)}
                    />

                    {/* CurrencyInputField handles both currency and amount */}
                    <CurrencyInputField
                        label="Expected Pay"
                        value={form.pay}
                        onChange={(p) => handleChange("pay", p)}
                    />

                    {/* SECTION 2: When and Where? */}
                    <SectionTitle title="Time & Location" />

                    <DatePickerField
                        label="Date"
                        value={form.date}
                        onChange={(d) => handleChange("date", d)}
                    />

                    <TimePickerField
                        label="Start Time"
                        value={form.time}
                        onChange={(t) => handleChange("time", t)}
                    />

                    <FormField
                        label="Venue & Location"
                        placeholder="e.g., Eko Hotel Ballroom, Lagos"
                        value={form.location}
                        onChangeText={(t) => handleChange("location", t)}
                    />
                    
                    {/* SECTION 3: The Details */}
                    <SectionTitle title="Job Description" />
                    
                    <FormField
                        label="Description"
                        placeholder="Provide details about the service needed (200+ words recommended)"
                        value={form.description}
                        onChangeText={(t) => handleChange("description", t)}
                        multiline={true}
                    />

                    <TouchableOpacity 
                        style={formStyles.submitButton} 
                        onPress={showConfirmation} 
                    >
                        <Text style={formStyles.submitButtonText}>{gigId ? "Update & Repost Gig" : "Post Gig & Get Offers"}</Text>
                        <Ionicons
                            name="arrow-forward"
                            size={18}
                            color="#0A0A0F"
                            style={{ marginLeft: 8 }}
                        />
                    </TouchableOpacity>
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
};

// --- STYLES ---
const formStyles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#1A0033",
        paddingTop: Platform.OS === 'android' ? 10 : 0, 
    },
    keyboardAvoidingView: { 
        flex: 1,
    },
    scrollContent: {
        padding: 20,
        paddingBottom: 50, 
    },
    header: {
        marginBottom: 30,
        borderBottomWidth: 1,
        borderBottomColor: "rgba(255, 255, 255, 0.1)",
        paddingBottom: 20,
    },
    title: {
        color: "#FFFFFF",
        fontSize: 28,
        fontWeight: "900",
    },
    subtitle: {
        color: "#B0B0B0",
        fontSize: 14,
        marginTop: 5,
    },
    sectionHeader: {
        marginTop: 15,
        marginBottom: 20,
    },
    sectionTitleText: {
        color: "#00E0FF",
        fontSize: 18,
        fontWeight: "700",
        marginBottom: 5,
    },
    sectionDivider: {
        height: 2,
        backgroundColor: "#4A00FF",
        borderRadius: 1,
    },
    fieldContainer: {
        marginBottom: 20,
    },
    label: {
        color: "#00E0FF",
        fontSize: 14,
        fontWeight: "700",
        marginBottom: 8,
    },
    inputTouchable: { 
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: "#0F0220",
        borderRadius: 10,
        borderWidth: 1,
        borderColor: "#4A00FF",
        minHeight: 50,
    },
    input: {
        flex: 1,
        color: "#FFFFFF",
        padding: 15,
        fontSize: 16,
    },
    multilineInput: {
        minHeight: 120,
        paddingTop: 15, 
    },
    iconRight: { 
        paddingHorizontal: 15,
    },
    currencyChipsContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 10,
    },
    currencySymbol: {
        color: '#B0B0B0',
        fontSize: 16,
        paddingLeft: 15,
        paddingRight: 5,
        fontWeight: '600',
    },
    inputCurrency: {
        flex: 1,
        color: "#FFFFFF",
        paddingVertical: 15,
        paddingRight: 15,
        fontSize: 16,
    },
    chipContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
        marginBottom: 5,
    },
    chip: {
        backgroundColor: "#0F0220",
        paddingVertical: 10,
        paddingHorizontal: 15,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: 'rgba(74, 0, 255, 0.4)',
    },
    chipSelected: {
        backgroundColor: "#4A00FF",
        borderColor: "#00E0FF",
    },
    chipText: {
        color: "#B0B0B0",
        fontSize: 14,
        fontWeight: '600',
        textAlign: 'center',
    },
    chipTextSelected: {
        color: "#FFFFFF",
        fontWeight: '700',
    },
    submitButton: {
        backgroundColor: "#2EF8A0",
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        paddingVertical: 16,
        borderRadius: 12,
        marginTop: 30,
        shadowColor: "#2EF8A0",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 5,
        elevation: 5,
    },
    submitButtonText: {
        color: "#0A0A0F",
        fontWeight: "900",
        fontSize: 18,
    },
    
    // --- MODAL STYLES ---
    modalOverlay: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(0, 0, 0, 0.7)',
    },
    modalContent: {
        width: '90%',
        backgroundColor: '#1A0A3A',
        borderRadius: 15,
        padding: 25,
        shadowColor: '#00E0FF',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.5,
        shadowRadius: 10,
        elevation: 10,
    },
    modalTitle: {
        color: '#00E0FF',
        fontSize: 22,
        fontWeight: '800',
        marginBottom: 15,
        textAlign: 'center',
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(0, 224, 255, 0.3)',
        paddingBottom: 10,
    },
    modalSummary: {
        maxHeight: 300, 
        marginBottom: 20,
    },
    modalLabel: {
        color: '#B0B0B0',
        fontSize: 14,
        fontWeight: '700',
        marginTop: 10,
    },
    modalValue: {
        color: '#FFFFFF',
        fontSize: 16,
        marginBottom: 5,
    },
    modalValueDescription: {
        color: '#FFFFFF',
        fontSize: 14,
        fontStyle: 'italic',
    },
    modalActions: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 10,
    },
    modalButton: {
        paddingVertical: 12,
        borderRadius: 10,
        flex: 1,
        alignItems: 'center',
        marginHorizontal: 5,
    },
    modalButtonEdit: {
        backgroundColor: '#4A00FF',
    },
    modalButtonConfirm: {
        backgroundColor: '#2EF8A0',
    },
    modalButtonText: {
        color: '#FFFFFF',
        fontWeight: '800',
        fontSize: 15,
    },
    modalButtonTextConfirm: {
        color: '#0A0A0F',
    },
});

export default CreateGigScreen;
