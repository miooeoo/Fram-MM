import React, { useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Alert, Animated, TouchableWithoutFeedback } from 'react-native';
import { Calendar, LocaleConfig } from 'react-native-calendars';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { colors, spacing, fontSize, borderRadius } from '../theme';
import LogInputModal from '../components/growth-log/LogInputModal';
import { useDevices } from '../context/DeviceContext'; // Import Context
import { api } from '../services/api'; // [NEW] Import API

// Locale Config for Korean
LocaleConfig.locales['kr'] = {
    monthNames: ['1월', '2월', '3월', '4월', '5월', '6월', '7월', '8월', '9월', '10월', '11월', '12월'],
    monthNamesShort: ['1월', '2월', '3월', '4월', '5월', '6월', '7월', '8월', '9월', '10월', '11월', '12월'],
    dayNames: ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'],
    dayNamesShort: ['일', '월', '화', '수', '목', '금', '토'],
    today: '오늘'
};
LocaleConfig.defaultLocale = 'kr';

// Initial State Interface
interface DailyStats {
    feed: string;
    temp: string;
    tasks: string;
}

interface LogData {
    stats: DailyStats;
    logs: any[];
}


const GrowthLogScreen: React.FC = () => {
    const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);

    // Modal & Menu State
    const [isModalVisible, setIsModalVisible] = useState(false);
    const [modalTab, setModalTab] = useState<'feed' | 'water' | 'task' | 'harvest'>('feed');
    const [isMenuOpen, setIsMenuOpen] = useState(false); // [NEW] Menu State

    // Real Data Stores
    const [currentLogData, setCurrentLogData] = useState<LogData>({
        stats: { feed: '0', temp: '0', tasks: '0' },
        logs: []
    });

    // Marked dates state
    const [markedDates, setMarkedDates] = useState<any>({});

    const { updateCondition } = useDevices(); // Use Context

    // Fetch Logs for Selected Date
    const fetchLogs = async (date: string) => {
        try {
            const { logs, stats } = await api.logs.getByDate(date);

            // [NEW] Sort logs by time
            const sortedLogs = logs.sort((a: any, b: any) => {
                if (a.time < b.time) return -1;
                if (a.time > b.time) return 1;
                return 0;
            });

            setCurrentLogData({
                logs: sortedLogs,
                stats: {
                    feed: stats?.feed || '0',
                    temp: stats?.temp || '0',
                    tasks: stats?.tasks || '0'
                }
            });
        } catch (error) {
            console.error('Failed to fetch logs', error);
            Alert.alert('오류', '일지를 불러오는데 실패했습니다.');
        }
    };

    // Fetch all dates with logs for calendar markers
    const fetchMarkedDates = async () => {
        try {
            const dates = await api.logs.getMarkedDates();
            const newMarks: any = {};
            dates.forEach(date => {
                newMarks[date] = { marked: true, dotColor: colors.primary };
            });
            setMarkedDates(newMarks);
        } catch (error) {
            console.error('Failed to fetch marked dates', error);
        }
    };

    // Load marked dates on mount
    React.useEffect(() => {
        fetchMarkedDates();
    }, []);

    // Load log data when selected date changes
    React.useEffect(() => {
        const unsubscribe = () => { };
        fetchLogs(selectedDate);
        return unsubscribe;
    }, [selectedDate]);

    // Dynamic Marked Dates
    const getMarkedDates = () => {
        const marks: any = { ...markedDates };
        if (marks[selectedDate]) {
            marks[selectedDate] = { ...marks[selectedDate], selected: true, selectedColor: colors.primary };
        } else {
            marks[selectedDate] = { selected: true, selectedColor: colors.primary };
        }
        return marks;
    };

    const handleDayPress = (day: any) => {
        setSelectedDate(day.dateString);
    };

    const handleMenuPress = (tab: 'feed' | 'water' | 'task' | 'harvest') => {
        setModalTab(tab);
        setIsMenuOpen(false);
        setIsModalVisible(true);
    };

    const handleAddLog = async (newLog: any) => {
        try {
            // Save to DB
            await api.logs.create({
                ...newLog,
                date: selectedDate
            });

            // Refresh Local List
            await fetchLogs(selectedDate);
            await fetchMarkedDates(); // Refresh calendar markers

            // Link with Dashboard Alerts
            if (newLog.type === 'task') {
                if (newLog.tasks?.includes('환수 (10%)') || newLog.tasks?.includes('여과기 청소')) {
                    updateCondition('nitriteAlert', false);
                    Alert.alert('✅ 조치 완료', '대시보드의 수질 경고가 해제되었습니다.');
                }
                if (newLog.tasks?.includes('기자재 점검') || newLog.tasks?.includes('방역')) {
                    updateCondition('tank3Status', 'normal');
                    Alert.alert('✅ 조치 완료', '대시보드의 기자재 경고가 해제되었습니다.');
                }
            } else if (newLog.type === 'harvest') {
                Alert.alert('✅ 출하 기록', '출하 내역이 저장되었습니다.');
            }

        } catch (error) {
            console.error('Save failed', error);
            Alert.alert('저장 실패', '일지 저장 중 오류가 발생했습니다.');
        }
    };

    // Detailed View Modal Logic
    const handleLogPress = (item: any) => {
        let details = '';
        if (item.type === 'task' && item.tasks) details = `진행 항목:\n${item.tasks.join('\n')}`;
        else if (item.type === 'harvest') details = `판매처: ${item.buyer || '-'}\n단가: ${item.price || '-'}원\n메모: ${item.memo || '-'}`;
        else if (item.type === 'feed') details = `대상 수조: ${item.subtitle}`;
        else if (item.type === 'water') details = `상세 수치:\nDO: ${item.do || '-'} / pH: ${item.ph || '-'}\n수온: ${item.temp || item.value1}도`;

        if (details) {
            Alert.alert(item.title, details);
        }
    };

    const renderLogItem = (item: any, index: number) => {
        const { type, title, subtitle, time } = item;
        let iconName: any = 'pencil';
        let iconColor = colors.text.muted;
        let bgColor = colors.surface.card;

        if (type === 'feed') {
            iconName = 'fish';
            iconColor = colors.primary;
            bgColor = 'rgba(59, 130, 246, 0.1)';
        } else if (type === 'water') {
            iconName = 'water';
            iconColor = '#0EA5E9'; // Sky blue
            bgColor = 'rgba(14, 165, 233, 0.1)';
        } else if (type === 'task') {
            iconName = 'checkbox-marked-circle-outline';
            iconColor = colors.status.normal; // Green
            bgColor = 'rgba(34, 197, 94, 0.1)';
        } else if (type === 'harvest') {
            iconName = 'truck-delivery';
            iconColor = '#F59E0B'; // Amber
            bgColor = 'rgba(245, 158, 11, 0.1)';
        }

        return (
            <TouchableOpacity
                key={index}
                style={styles.logItem}
                onPress={() => handleLogPress(item)}
            >
                <View style={[styles.logIconContainer, { backgroundColor: bgColor }]}>
                    <MaterialCommunityIcons name={iconName} size={24} color={iconColor} />
                </View>
                <View style={styles.logContent}>
                    <Text style={styles.logTitle}>{title}</Text>
                    <Text style={styles.logSubtitle}>{subtitle}</Text>
                </View>
                <Text style={styles.logTime}>{time}</Text>
            </TouchableOpacity>
        );
    };

    return (
        <View style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <Text style={styles.headerTitle}>스마트 양식 일지</Text>
                <TouchableOpacity style={styles.menuButton}>
                    <Ionicons name="ellipsis-horizontal" size={24} color={colors.text.main} />
                </TouchableOpacity>
            </View>

            <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
                {/* Calendar Section */}
                <View style={styles.calendarContainer}>
                    <Calendar
                        current={selectedDate}
                        onDayPress={handleDayPress}
                        markedDates={getMarkedDates()}
                        theme={{
                            backgroundColor: colors.surface.card,
                            calendarBackground: colors.surface.card,
                            textSectionTitleColor: '#b6c1cd',
                            selectedDayBackgroundColor: colors.primary,
                            selectedDayTextColor: '#ffffff',
                            todayTextColor: colors.primary,
                            dayTextColor: colors.text.main,
                            textDisabledColor: '#4b5563',
                            dotColor: colors.primary,
                            selectedDotColor: '#ffffff',
                            arrowColor: colors.primary,
                            monthTextColor: colors.text.main,
                            textDayFontFamily: 'monospace',
                            textMonthFontFamily: 'monospace',
                            textDayHeaderFontFamily: 'monospace',
                            textDayFontWeight: '300',
                            textMonthFontWeight: 'bold',
                            textDayHeaderFontWeight: '300',
                            textDayFontSize: 16,
                            textMonthFontSize: 16,
                            textDayHeaderFontSize: 14
                        }}
                        enableSwipeMonths={true}
                    />
                </View>

                {/* Daily Summary Section */}
                <View style={styles.summarySection}>
                    <Text style={styles.sectionTitle}>{selectedDate} 현황</Text>

                    {currentLogData.logs.length > 0 ? (
                        <>
                            {/* Stats Row */}
                            <View style={styles.statsRow}>
                                <View style={styles.statCard}>
                                    <Text style={styles.statLabel}>총 급이량</Text>
                                    <Text style={styles.statValue}>{currentLogData.stats.feed}<Text style={styles.statUnit}>kg</Text></Text>
                                </View>
                                <View style={styles.statCard}>
                                    <Text style={styles.statLabel}>평균 수온</Text>
                                    <Text style={styles.statValue}>{currentLogData.stats.temp}<Text style={styles.statUnit}>°C</Text></Text>
                                </View>
                                <View style={styles.statCard}>
                                    <Text style={styles.statLabel}>완료 작업</Text>
                                    <Text style={styles.statValue}>{currentLogData.stats.tasks}<Text style={styles.statUnit}>건</Text></Text>
                                </View>
                            </View>

                            {/* Log List */}
                            <View style={styles.logList}>
                                {currentLogData.logs.map((log: any, index: number) => renderLogItem(log, index))}
                            </View>
                        </>
                    ) : (
                        <View style={styles.emptyState}>
                            <MaterialCommunityIcons name="clipboard-text-outline" size={48} color={colors.text.muted} />
                            <Text style={styles.emptyStateText}>기록된 일지가 없습니다.</Text>
                        </View>
                    )}
                </View>

                <View style={{ height: 100 }} />
            </ScrollView>

            {/* Menu Backdrop */}
            {isMenuOpen && (
                <TouchableWithoutFeedback onPress={() => setIsMenuOpen(false)}>
                    <View style={styles.menuBackdrop} />
                </TouchableWithoutFeedback>
            )}

            {/* Floating Menu Items */}
            {isMenuOpen && (
                <View style={styles.menuContainer}>
                    <TouchableOpacity style={styles.menuItem} onPress={() => handleMenuPress('harvest')}>
                        <Text style={styles.menuLabel}>출하 기록</Text>
                        <View style={[styles.menuIcon, { backgroundColor: '#F59E0B' }]}>
                            <MaterialCommunityIcons name="truck-delivery" size={24} color="white" />
                        </View>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.menuItem} onPress={() => handleMenuPress('task')}>
                        <Text style={styles.menuLabel}>작업 기록</Text>
                        <View style={[styles.menuIcon, { backgroundColor: colors.status.normal }]}>
                            <MaterialCommunityIcons name="checkbox-marked-outline" size={24} color="white" />
                        </View>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.menuItem} onPress={() => handleMenuPress('water')}>
                        <Text style={styles.menuLabel}>수질 기록</Text>
                        <View style={[styles.menuIcon, { backgroundColor: '#0EA5E9' }]}>
                            <MaterialCommunityIcons name="water" size={24} color="white" />
                        </View>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.menuItem} onPress={() => handleMenuPress('feed')}>
                        <Text style={styles.menuLabel}>급이 기록</Text>
                        <View style={[styles.menuIcon, { backgroundColor: colors.primary }]}>
                            <MaterialCommunityIcons name="fish" size={24} color="white" />
                        </View>
                    </TouchableOpacity>
                </View>
            )}

            {/* Floating Action Button */}
            <TouchableOpacity
                style={[
                    styles.fab,
                    isMenuOpen && styles.fabOpen
                ]}
                onPress={() => setIsMenuOpen(!isMenuOpen)}
            >
                <Ionicons
                    name={isMenuOpen ? "close" : "add"}
                    size={30}
                    color="#fff"
                />
            </TouchableOpacity>

            <LogInputModal
                visible={isModalVisible}
                onClose={() => setIsModalVisible(false)}
                selectedDate={selectedDate}
                onSave={handleAddLog}
                initialTab={modalTab} // [NEW] Pass selected tab
            />
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.surface.dark },
    header: {
        paddingTop: 60,
        paddingHorizontal: spacing.lg,
        paddingBottom: spacing.lg,
        borderBottomWidth: 1,
        borderBottomColor: "#1f2937",
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    headerTitle: { color: colors.text.main, fontSize: fontSize.lg, fontWeight: 'bold' },
    menuButton: { padding: 4 },
    scrollView: { flex: 1 },
    calendarContainer: {
        marginBottom: spacing.md,
        borderBottomWidth: 1,
        borderBottomColor: "#1f2937",
    },
    summarySection: {
        padding: spacing.lg,
    },
    sectionTitle: {
        color: colors.text.main,
        fontSize: fontSize.md,
        fontWeight: 'bold',
        marginBottom: spacing.md,
    },
    statsRow: {
        flexDirection: 'row',
        gap: spacing.md,
        marginBottom: spacing.xl,
    },
    statCard: {
        flex: 1,
        backgroundColor: colors.surface.card,
        padding: spacing.md,
        borderRadius: borderRadius.lg,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: "#374151",
    },
    statLabel: {
        color: colors.text.muted,
        fontSize: 11,
        marginBottom: 4,
    },
    statValue: {
        color: colors.text.main,
        fontSize: 18,
        fontWeight: 'bold',
    },
    statUnit: {
        fontSize: 12,
        color: colors.text.muted,
        fontWeight: 'normal',
    },
    logList: {
        gap: spacing.md,
    },
    logItem: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.surface.card,
        padding: spacing.md,
        borderRadius: borderRadius.lg,
        borderWidth: 1,
        borderColor: "rgba(255,255,255,0.05)",
    },
    logIconContainer: {
        width: 48,
        height: 48,
        borderRadius: 24,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: spacing.md,
    },
    logContent: {
        flex: 1,
    },
    logTitle: {
        color: colors.text.main,
        fontSize: fontSize.sm,
        fontWeight: 'bold',
        marginBottom: 2,
    },
    logSubtitle: {
        color: colors.text.muted,
        fontSize: 12,
    },
    logTime: {
        color: colors.text.muted,
        fontSize: 12,
        fontFamily: 'monospace',
    },
    emptyState: {
        alignItems: 'center',
        paddingVertical: spacing.xl,
    },
    emptyStateText: {
        color: colors.text.muted,
        marginTop: spacing.sm,
        fontSize: fontSize.md,
    },
    menuBackdrop: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0,0,0,0.5)',
        zIndex: 10,
    },
    menuContainer: {
        position: 'absolute',
        right: spacing.lg,
        bottom: spacing.lg + 80,
        alignItems: 'flex-end',
        gap: 16,
        zIndex: 20,
    },
    menuItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    menuLabel: {
        color: 'white',
        fontWeight: 'bold',
        fontSize: 14,
        backgroundColor: 'rgba(0,0,0,0.7)',
        paddingVertical: 4,
        paddingHorizontal: 8,
        borderRadius: 4,
        overflow: 'hidden',
    },
    menuIcon: {
        width: 48,
        height: 48,
        borderRadius: 24,
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 3.84,
        elevation: 5,
    },
    fab: {
        position: 'absolute',
        right: spacing.lg,
        bottom: spacing.lg + 20,
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: colors.primary,
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: colors.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 8,
        zIndex: 20,
    },
    fabOpen: {
        backgroundColor: colors.gray[600],
        transform: [{ rotate: '45deg' }],
    }
});

export default GrowthLogScreen;
