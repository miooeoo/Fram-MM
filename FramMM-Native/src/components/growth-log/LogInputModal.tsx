import React, { useState, useEffect } from 'react';
import {
    Modal,
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    TextInput,
    ScrollView,
    KeyboardAvoidingView,
    Platform,
    Appearance
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { colors, spacing, borderRadius, fontSize } from '../../theme';

type TabType = 'feed' | 'water' | 'task' | 'harvest';

interface LogInputModalProps {
    visible: boolean;
    onClose: () => void;
    selectedDate: string;
    onSave: (data: any) => void;
    initialTab?: TabType;
}

const LogInputModal: React.FC<LogInputModalProps> = ({ visible, onClose, selectedDate, onSave, initialTab = 'feed' }) => {
    const [activeTab, setActiveTab] = useState<TabType>(initialTab);

    // Sync activeTab with initialTab when modal opens
    useEffect(() => {
        if (visible) {
            setActiveTab(initialTab);
        }
    }, [visible, initialTab]);

    // Format Helper
    const formatTime = (date: Date) => {
        return date.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', hour12: false });
    };

    // Feed State
    const [feedAmount, setFeedAmount] = useState('');
    const [selectedTanks, setSelectedTanks] = useState<string[]>(['1']);
    const [feedTime, setFeedTime] = useState(new Date());

    // Water State
    const [waterTemp, setWaterTemp] = useState('24.5');
    const [waterDO, setWaterDO] = useState('6.8');
    const [waterPH, setWaterPH] = useState('7.2');
    const [waterTime, setWaterTime] = useState(new Date());

    // Task State
    const [selectedTasks, setSelectedTasks] = useState<string[]>([]);
    const [taskTime, setTaskTime] = useState(new Date());

    // Harvest State
    const [harvestAmount, setHarvestAmount] = useState('');
    const [harvestPrice, setHarvestPrice] = useState('');
    const [buyer, setBuyer] = useState('');
    const [harvestMemo, setHarvestMemo] = useState('');
    const [harvestTime, setHarvestTime] = useState(new Date());

    // Time Picker State
    const [showTimePicker, setShowTimePicker] = useState(false);
    const [activeTimeField, setActiveTimeField] = useState<'feed' | 'water' | 'task' | 'harvest' | null>(null);

    const toggleTank = (id: string) => {
        if (selectedTanks.includes(id)) {
            setSelectedTanks(selectedTanks.filter(t => t !== id));
        } else {
            setSelectedTanks([...selectedTanks, id]);
        }
    };

    const toggleTask = (task: string) => {
        if (selectedTasks.includes(task)) {
            setSelectedTasks(selectedTasks.filter(t => t !== task));
        } else {
            setSelectedTasks([...selectedTasks, task]);
        }
    };

    const handleSave = () => {
        let data: any = { type: activeTab };

        if (activeTab === 'feed') {
            if (!feedAmount) return;
            data = {
                type: 'feed',
                amount: feedAmount,
                tanks: selectedTanks,
                time: formatTime(feedTime),
                title: `${selectedTanks.join(', ')}호지 급이`,
                subtitle: `사료 ${feedAmount}kg`,
            };
        } else if (activeTab === 'water') {
            data = {
                type: 'water',
                tanks: selectedTanks,
                temp: waterTemp,
                do: waterDO,
                ph: waterPH,
                time: formatTime(waterTime),
                title: '수질 측정',
                subtitle: `DO ${waterDO} / pH ${waterPH}`,
            };
        } else if (activeTab === 'task') {
            if (selectedTasks.length === 0) return;
            data = {
                type: 'task',
                tanks: selectedTanks,
                tasks: selectedTasks,
                time: formatTime(taskTime),
                title: '작업 완료',
                subtitle: selectedTasks.join(', '),
            };
        } else if (activeTab === 'harvest') {
            if (!harvestAmount || !harvestPrice) return;
            data = {
                type: 'harvest',
                tanks: selectedTanks,
                amount: harvestAmount,
                price: harvestPrice,
                buyer: buyer,
                memo: harvestMemo,
                time: formatTime(harvestTime),
                title: '출하 기록',
                subtitle: `${harvestAmount}kg / ₩${Number(harvestPrice).toLocaleString()}`,
            };
        }

        onSave(data);
        onClose();
    };

    const onTimeChange = (event: any, selectedTime?: Date) => {
        if (Platform.OS === 'android') {
            setShowTimePicker(false);
        }

        if (selectedTime) {
            if (activeTimeField === 'feed') setFeedTime(selectedTime);
            else if (activeTimeField === 'water') setWaterTime(selectedTime);
            else if (activeTimeField === 'task') setTaskTime(selectedTime);
            else if (activeTimeField === 'harvest') setHarvestTime(selectedTime);
        }
    };

    const openTimePicker = (field: 'feed' | 'water' | 'task' | 'harvest') => {
        setActiveTimeField(field);
        setShowTimePicker(true);
    };

    const renderTimeInput = (label: string, timeValue: Date, field: 'feed' | 'water' | 'task' | 'harvest') => (
        <View style={styles.verticalInputGroup}>
            <Text style={styles.label}>{label}</Text>
            <TouchableOpacity
                style={styles.timeButton}
                onPress={() => openTimePicker(field)}
            >
                <Text style={styles.timeButtonText}>{formatTime(timeValue)}</Text>
                <MaterialCommunityIcons name="clock-outline" size={20} color={colors.text.muted} />
            </TouchableOpacity>
        </View>
    );

    // iOS Modal for Time Picker
    const renderIOSPickerModal = () => (
        <Modal
            transparent={true}
            visible={Platform.OS === 'ios' && showTimePicker}
            animationType="fade"
        >
            <TouchableOpacity
                style={styles.iosModalOverlay}
                activeOpacity={1}
                onPress={() => setShowTimePicker(false)}
            >
                <TouchableOpacity activeOpacity={1} style={styles.iosPickerContainer}>
                    <View style={styles.iosPickerHeader}>
                        <Text style={styles.iosPickerTitle}>시간 선택</Text>
                        <TouchableOpacity onPress={() => setShowTimePicker(false)}>
                            <Text style={styles.iosPickerDone}>완료</Text>
                        </TouchableOpacity>
                    </View>
                    <DateTimePicker
                        value={
                            (activeTimeField === 'feed' && feedTime instanceof Date) ? feedTime :
                                (activeTimeField === 'water' && waterTime instanceof Date) ? waterTime :
                                    (activeTimeField === 'task' && taskTime instanceof Date) ? taskTime :
                                        (activeTimeField === 'harvest' && harvestTime instanceof Date) ? harvestTime :
                                            new Date()
                        }
                        mode="time"
                        display="spinner"
                        onChange={onTimeChange}
                        textColor={colors.text.main}
                        style={{ height: 200 }}
                    />
                </TouchableOpacity>
            </TouchableOpacity>
        </Modal>
    );

    return (
        <Modal
            visible={visible}
            transparent={true}
            animationType="slide"
            onRequestClose={onClose}
        >
            <KeyboardAvoidingView
                behavior={Platform.OS === "ios" ? "padding" : "height"}
                style={styles.modalOverlay}
            >
                <View style={styles.modalContent}>
                    {/* Header */}
                    <View style={styles.header}>
                        <View>
                            <Text style={styles.headerTitle}>
                                {activeTab === 'feed' && '급이 기록'}
                                {activeTab === 'water' && '수질 기록'}
                                {activeTab === 'task' && '작업 기록'}
                                {activeTab === 'harvest' && '출하 기록'}
                            </Text>
                            <Text style={styles.headerDate}>{selectedDate}</Text>
                        </View>
                        <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                            <Ionicons name="close" size={24} color={colors.text.main} />
                        </TouchableOpacity>
                    </View>

                    <ScrollView style={styles.contentScroll} showsVerticalScrollIndicator={false}>
                        {/* Global Tank Selector */}
                        <View style={{ marginBottom: spacing.lg }}>
                            <Text style={styles.label}>대상 수조</Text>
                            <View style={styles.chipContainer}>
                                {['1', '2', '3', '4'].map((id) => (
                                    <TouchableOpacity
                                        key={id}
                                        style={[
                                            styles.chip,
                                            selectedTanks.includes(id) && styles.chipActive
                                        ]}
                                        onPress={() => toggleTank(id)}
                                    >
                                        <Text style={[
                                            styles.chipText,
                                            selectedTanks.includes(id) && styles.chipTextActive
                                        ]}>
                                            {id}호지
                                        </Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                        </View>
                        {/* FEED TAB */}
                        {activeTab === 'feed' && (
                            <View style={styles.formSection}>
                                {renderTimeInput('급이 시간', feedTime, 'feed')}

                                <Text style={styles.label}>급이량 (kg)</Text>
                                <View style={styles.inputContainer}>
                                    <TextInput
                                        style={styles.input}
                                        value={feedAmount}
                                        onChangeText={setFeedAmount}
                                        placeholder="0"
                                        placeholderTextColor={colors.text.muted}
                                        keyboardType="numeric"
                                        autoFocus
                                    />
                                    <Text style={styles.unitText}>kg</Text>
                                </View>
                            </View>
                        )}

                        {/* WATER TAB */}
                        {activeTab === 'water' && (
                            <View style={styles.formSection}>
                                {renderTimeInput('측정 시간', waterTime, 'water')}

                                <View style={styles.verticalInputGroup}>
                                    <Text style={styles.label}>수온 (°C)</Text>
                                    <View style={styles.inputContainer}>
                                        <TextInput
                                            style={styles.input}
                                            value={waterTemp}
                                            onChangeText={setWaterTemp}
                                            keyboardType="numeric"
                                            placeholder="0.0"
                                            placeholderTextColor={colors.text.muted}
                                        />
                                    </View>
                                </View>

                                <View style={styles.verticalInputGroup}>
                                    <Text style={styles.label}>DO (mg/L)</Text>
                                    <View style={styles.inputContainer}>
                                        <TextInput
                                            style={styles.input}
                                            value={waterDO}
                                            onChangeText={setWaterDO}
                                            keyboardType="numeric"
                                            placeholder="0.0"
                                            placeholderTextColor={colors.text.muted}
                                        />
                                    </View>
                                </View>

                                <View style={styles.verticalInputGroup}>
                                    <Text style={styles.label}>pH</Text>
                                    <View style={styles.inputContainer}>
                                        <TextInput
                                            style={styles.input}
                                            value={waterPH}
                                            onChangeText={setWaterPH}
                                            keyboardType="numeric"
                                            placeholder="0.0"
                                            placeholderTextColor={colors.text.muted}
                                        />
                                    </View>
                                </View>
                            </View>
                        )}

                        {/* TASK TAB */}
                        {activeTab === 'task' && (
                            <View style={styles.formSection}>
                                {renderTimeInput('작업 시간', taskTime, 'task')}

                                <Text style={styles.label}>작업 체크리스트</Text>
                                {['여과기 청소', '환수 (10%)', '사료 입고', '기자재 점검', '방역'].map((task) => (
                                    <TouchableOpacity
                                        key={task}
                                        style={styles.taskItem}
                                        onPress={() => toggleTask(task)}
                                    >
                                        <MaterialCommunityIcons
                                            name={selectedTasks.includes(task) ? "checkbox-marked" : "checkbox-blank-outline"}
                                            size={24}
                                            color={selectedTasks.includes(task) ? colors.primary : colors.text.muted}
                                        />
                                        <Text style={[
                                            styles.taskText,
                                            selectedTasks.includes(task) && styles.taskTextActive
                                        ]}>
                                            {task}
                                        </Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                        )}

                        {/* HARVEST TAB */}
                        {activeTab === 'harvest' && (
                            <View style={styles.formSection}>
                                {renderTimeInput('출하 시간', harvestTime, 'harvest')}

                                <Text style={styles.label}>출하량 (kg)</Text>
                                <View style={styles.inputContainer}>
                                    <TextInput
                                        style={styles.input}
                                        value={harvestAmount}
                                        onChangeText={setHarvestAmount}
                                        placeholder="0"
                                        placeholderTextColor={colors.text.muted}
                                        keyboardType="numeric"
                                    />
                                    <Text style={styles.unitText}>kg</Text>
                                </View>

                                <Text style={styles.label}>단가 (원/kg)</Text>
                                <View style={styles.inputContainer}>
                                    <TextInput
                                        style={styles.input}
                                        value={harvestPrice}
                                        onChangeText={setHarvestPrice}
                                        placeholder="0"
                                        placeholderTextColor={colors.text.muted}
                                        keyboardType="numeric"
                                    />
                                    <Text style={styles.unitText}>원</Text>
                                </View>

                                <Text style={styles.label}>판매처 (선택)</Text>
                                <View style={styles.inputContainer}>
                                    <TextInput
                                        style={styles.input}
                                        value={buyer}
                                        onChangeText={setBuyer}
                                        placeholder="예: 남원수협"
                                        placeholderTextColor={colors.text.muted}
                                    />
                                </View>

                                <Text style={styles.label}>메모</Text>
                                <View style={styles.inputContainer}>
                                    <TextInput
                                        style={styles.input}
                                        value={harvestMemo}
                                        onChangeText={setHarvestMemo}
                                        placeholder="특이사항 입력"
                                        placeholderTextColor={colors.text.muted}
                                    />
                                </View>
                            </View>
                        )}
                    </ScrollView>

                    {/* Footer */}
                    <View style={styles.footer}>
                        <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
                            <Text style={styles.saveButtonText}>저장하기</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </KeyboardAvoidingView>

            {/* Platform-specific Picker */}
            {Platform.OS === 'ios' && renderIOSPickerModal()}
            {Platform.OS === 'android' && showTimePicker && (
                <DateTimePicker
                    value={
                        (activeTimeField === 'feed' && feedTime instanceof Date) ? feedTime :
                            (activeTimeField === 'water' && waterTime instanceof Date) ? waterTime :
                                (activeTimeField === 'task' && taskTime instanceof Date) ? taskTime :
                                    (activeTimeField === 'harvest' && harvestTime instanceof Date) ? harvestTime :
                                        new Date()
                    }
                    mode="time"
                    display="spinner"
                    onChange={onTimeChange}
                />
            )}
        </Modal>
    );
};

const styles = StyleSheet.create({
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.7)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: colors.surface.card,
        borderTopLeftRadius: borderRadius.xl,
        borderTopRightRadius: borderRadius.xl,
        height: '75%',
        padding: spacing.lg,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: spacing.lg,
    },
    headerTitle: {
        color: colors.text.main,
        fontSize: fontSize.xl,
        fontWeight: 'bold',
    },
    headerDate: {
        color: colors.text.muted,
        fontSize: fontSize.sm,
    },
    closeButton: {
        padding: 4,
    },
    contentScroll: {
        flex: 1,
    },
    formSection: {
        gap: spacing.lg,
    },
    label: {
        color: colors.text.main,
        fontSize: fontSize.md,
        fontWeight: 'bold',
        marginBottom: spacing.sm,
    },
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.surface.dark,
        borderRadius: borderRadius.lg,
        borderWidth: 1,
        borderColor: "#374151",
        paddingHorizontal: spacing.md,
    },
    input: {
        flex: 1,
        color: colors.text.main,
        fontSize: fontSize.xl,
        fontWeight: 'bold',
        paddingVertical: spacing.md,
    },
    unitText: {
        color: colors.text.muted,
        fontSize: fontSize.md,
        marginLeft: spacing.sm,
    },
    chipContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: spacing.sm,
    },
    chip: {
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: borderRadius.full,
        borderWidth: 1,
        borderColor: "#374151",
        backgroundColor: colors.surface.dark,
    },
    chipActive: {
        borderColor: colors.primary,
        backgroundColor: 'rgba(59, 130, 246, 0.1)',
    },
    chipText: {
        color: colors.text.muted,
        fontSize: fontSize.sm,
    },
    chipTextActive: {
        color: colors.primary,
        fontWeight: 'bold',
    },
    verticalInputGroup: {
        marginBottom: spacing.sm,
    },
    taskItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: spacing.md,
        borderBottomWidth: 1,
        borderBottomColor: "#374151",
        gap: spacing.md,
    },
    taskText: {
        color: colors.text.muted,
        fontSize: fontSize.md,
    },
    taskTextActive: {
        color: colors.text.main,
        fontWeight: 'bold',
        textDecorationLine: 'line-through',
    },
    footer: {
        marginTop: spacing.lg,
    },
    saveButton: {
        backgroundColor: colors.primary,
        paddingVertical: spacing.md,
        borderRadius: borderRadius.lg,
        alignItems: 'center',
    },
    saveButtonText: {
        color: '#FFFFFF',
        fontSize: fontSize.md,
        fontWeight: 'bold',
    },
    // New Styles for Time Picker
    timeButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: colors.surface.dark,
        borderRadius: borderRadius.lg,
        borderWidth: 1,
        borderColor: "#374151",
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.md,
    },
    timeButtonText: {
        color: colors.text.main,
        fontSize: fontSize.lg,
        fontWeight: 'bold',
    },
    iosModalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end',
    },
    iosPickerContainer: {
        backgroundColor: colors.surface.card,
        borderTopLeftRadius: borderRadius.xl,
        borderTopRightRadius: borderRadius.xl,
        paddingBottom: spacing.xl,
    },
    iosPickerHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: spacing.md,
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(255,255,255,0.1)',
        marginBottom: spacing.sm,
    },
    iosPickerTitle: {
        color: colors.text.main,
        fontSize: fontSize.md,
        fontWeight: 'bold',
    },
    iosPickerDone: {
        color: colors.primary,
        fontSize: fontSize.md,
        fontWeight: 'bold',
    }
});

export default LogInputModal;
