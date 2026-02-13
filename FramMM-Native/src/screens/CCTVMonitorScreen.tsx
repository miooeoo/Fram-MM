import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    ScrollView,
    TouchableOpacity,
    Image,
    StyleSheet,
    Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, borderRadius, fontSize } from '../theme';
import { CCTVData } from '../types';
import { MOCK_CCTVS } from '../constants';

const screenWidth = Dimensions.get('window').width;

const CCTVMonitorScreen: React.FC = () => {
    const [selectedCam, setSelectedCam] = useState<CCTVData>(MOCK_CCTVS[0]);
    const [currentTime, setCurrentTime] = useState<string>('');
    const [isGridMode, setIsGridMode] = useState<boolean>(false);

    useEffect(() => {
        const timer = setInterval(() => {
            const now = new Date();
            setCurrentTime(
                now.toLocaleString('ko-KR', {
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                    hour12: false,
                })
            );
        }, 1000);
        return () => clearInterval(timer);
    }, []);

    // Helper to render a single grid item
    const renderGridItem = (cam: CCTVData) => (
        <TouchableOpacity
            key={cam.id}
            style={styles.gridItem}
            onPress={() => {
                setSelectedCam(cam);
                setIsGridMode(false);
            }}
        >
            <Image
                source={{ uri: cam.imageUrl }}
                style={[
                    styles.gridImage,
                    cam.status === 'offline' && { opacity: 0.5 }
                ]}
            />
            <View style={styles.gridOverlay}>
                <Text style={styles.gridLabel} numberOfLines={1}>{cam.name}</Text>
                {cam.status === 'offline' && (
                    <Ionicons name="alert-circle" size={16} color={colors.danger} />
                )}
            </View>
        </TouchableOpacity>
    );

    return (
        <View style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <View>
                    <Text style={styles.headerTitle}>CCTV 관제</Text>
                    <Text style={styles.headerSubtitle}>{isGridMode ? '전체 보기' : selectedCam.name}</Text>
                </View>
                <View style={styles.headerControls}>
                    <TouchableOpacity
                        style={styles.modeButton}
                        onPress={() => setIsGridMode(!isGridMode)}
                    >
                        <Ionicons
                            name={isGridMode ? "square-outline" : "grid-outline"}
                            size={20}
                            color={colors.text.main}
                        />
                    </TouchableOpacity>
                    <View style={styles.liveBadge}>
                        <View style={styles.liveDot} />
                        <Text style={styles.liveText}>LIVE</Text>
                    </View>
                </View>
            </View>

            <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>

                {isGridMode ? (
                    /* GRID VIEW MODE */
                    <View style={styles.gridContainer}>
                        {MOCK_CCTVS.map(cam => renderGridItem(cam))}
                        {/* Fill empty spots if less than 4 for a 2x2 grid look, purely optional but good for UI */}
                        {Array.from({ length: Math.max(0, 4 - MOCK_CCTVS.length) }).map((_, i) => (
                            <View key={`empty-${i}`} style={[styles.gridItem, { backgroundColor: '#111' }]}>
                                <Ionicons name="videocam-off-outline" size={24} color="#333" />
                            </View>
                        ))}
                    </View>
                ) : (
                    /* SINGLE VIEW MODE */
                    <>
                        {/* Main Viewer */}
                        <View style={styles.viewer}>
                            {selectedCam.status === 'online' ? (
                                <>
                                    <Image
                                        source={{ uri: selectedCam.imageUrl }}
                                        style={styles.viewerImage}
                                    />
                                    {/* Overlay */}
                                    <View style={styles.viewerOverlay} />

                                    {/* Top Info */}
                                    <View style={styles.viewerTopInfo}>
                                        <View>
                                            <Text style={styles.camName}>{selectedCam.name}</Text>
                                            <Text style={styles.camLocation}>{selectedCam.location}</Text>
                                        </View>
                                        <Text style={styles.camTime}>{currentTime}</Text>
                                    </View>

                                    {/* Controls */}
                                    <View style={styles.viewerControls}>
                                        <TouchableOpacity style={styles.viewerButton}>
                                            <Ionicons name="expand" size={20} color={colors.text.main} />
                                        </TouchableOpacity>
                                        <TouchableOpacity style={styles.viewerButton}>
                                            <Ionicons name="camera" size={20} color={colors.text.main} />
                                        </TouchableOpacity>
                                    </View>
                                </>
                            ) : (
                                <View style={styles.offlineViewer}>
                                    <Ionicons name="videocam-off" size={40} color={"#6b7280"} />
                                    <Text style={styles.offlineText}>SIGNAL LOST</Text>
                                </View>
                            )}
                        </View>

                        {/* PTZ and Status - REMOVED */}
                    </>
                )}

                {/* Camera List - Only show in Single Mode for quick switching under the main view */}
                {!isGridMode && (
                    <View style={styles.cameraSection}>
                        <Text style={styles.sectionTitle}>카메라 목록</Text>
                        <View style={styles.cameraList}>
                            {MOCK_CCTVS.map((cam) => (
                                <TouchableOpacity
                                    key={cam.id}
                                    style={[
                                        styles.cameraListItem,
                                        selectedCam.id === cam.id && styles.cameraListItemActive,
                                    ]}
                                    onPress={() => setSelectedCam(cam)}
                                >
                                    <View style={styles.cameraListImageContainer}>
                                        {cam.status === 'online' ? (
                                            <Image
                                                source={{ uri: cam.imageUrl }}
                                                style={styles.cameraListImage}
                                            />
                                        ) : (
                                            <View style={styles.cameraListOffline}>
                                                <Ionicons name="close-circle-outline" size={32} color={colors.text.muted} />
                                                <Text style={styles.cameraListOfflineText}>NO SIGNAL</Text>
                                            </View>
                                        )}
                                        {/* Overlay for Name */}
                                        <View style={styles.cameraListOverlay}>
                                            <Text style={styles.cameraListName} numberOfLines={1}>
                                                {cam.name}
                                            </Text>
                                            {cam.status === 'offline' && (
                                                <View style={styles.offlineBadge}>
                                                    <Text style={styles.offlineBadgeText}>OFF</Text>
                                                </View>
                                            )}
                                        </View>

                                        {/* Active Border Overlay */}
                                        {selectedCam.id === cam.id && (
                                            <View style={styles.selectedListOverlay}>
                                                <Ionicons name="play-circle" size={32} color={colors.accent} />
                                            </View>
                                        )}
                                    </View>
                                </TouchableOpacity>
                            ))}
                        </View>
                    </View>
                )}

                <View style={{ height: 100 }} />
            </ScrollView>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.surface.dark,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingTop: 60,
        paddingHorizontal: spacing.lg,
        paddingBottom: spacing.lg,
        borderBottomWidth: 1,
        borderBottomColor: "#1f2937",
    },
    headerTitle: {
        color: colors.text.main,
        fontSize: fontSize.lg,
        fontWeight: 'bold',
    },
    headerSubtitle: {
        color: colors.text.muted,
        fontSize: fontSize.sm,
        marginTop: 2,
    },
    headerControls: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
    },
    modeButton: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: colors.surface.card,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: "#374151",
    },
    liveBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: `${colors.danger}1A`,
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: borderRadius.full,
        borderWidth: 1,
        borderColor: `${colors.danger}33`,
    },
    liveDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: colors.danger,
        marginRight: 6,
    },
    liveText: {
        color: '#f87171',
        fontSize: fontSize.xs,
        fontWeight: 'bold',
        textTransform: 'uppercase',
    },
    scrollView: {
        flex: 1,
        padding: spacing.lg,
    },
    /* Grid View Styles */
    gridContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: spacing.md,
        width: '100%',
    },
    gridItem: {
        width: (screenWidth - (spacing.lg * 2) - spacing.md) / 2, // 2 columns accounting for padding and gap
        aspectRatio: 16 / 9,
        backgroundColor: '#000',
        borderRadius: borderRadius.lg,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: "#374151",
        justifyContent: 'center',
        alignItems: 'center',
    },
    gridImage: {
        width: '100%',
        height: '100%',
    },
    gridOverlay: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: 'rgba(0,0,0,0.6)',
        paddingVertical: 4,
        paddingHorizontal: 8,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    gridLabel: {
        color: colors.text.main,
        fontSize: 10,
        fontWeight: 'bold',
        flex: 1,
    },
    /* Single View Styles */
    viewer: {
        width: '100%',
        aspectRatio: 16 / 9,
        backgroundColor: '#000',
        borderRadius: borderRadius.xl,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: "#374151",
        position: 'relative',
    },
    viewerImage: {
        width: '100%',
        height: '100%',
    },
    viewerOverlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0,0,0,0.2)',
    },
    viewerTopInfo: {
        position: 'absolute',
        top: 16,
        left: 16,
        right: 16,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
    },
    camName: {
        color: 'rgba(255,255,255,0.9)',
        fontSize: fontSize.lg,
        fontWeight: 'bold',
        fontFamily: 'monospace',
    },
    camLocation: {
        color: `${colors.accent}CC`,
        fontSize: fontSize.xs,
        fontFamily: 'monospace',
    },
    camTime: {
        color: 'rgba(255,255,255,0.9)',
        fontSize: fontSize.sm,
        fontWeight: 'bold',
        fontFamily: 'monospace',
    },
    viewerControls: {
        position: 'absolute',
        bottom: 16,
        right: 16,
        flexDirection: 'row',
        gap: spacing.sm,
    },
    viewerButton: {
        width: 40,
        height: 40,
        borderRadius: borderRadius.lg,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)',
    },
    offlineViewer: {
        flex: 1,
        backgroundColor: colors.surface.card,
        justifyContent: 'center',
        alignItems: 'center',
    },
    offlineText: {
        color: "#6b7280",
        fontSize: fontSize.sm,
        fontFamily: 'monospace',
        marginTop: spacing.sm,
    },
    controlsRow: {
        // Removed but kept definition to avoid break if referenced elsewhere (though cleaned up)
        display: 'none',
    },
    // ... Removed PTZ/Status styles ...
    cameraSection: {
        marginTop: spacing.xl,
    },
    sectionTitle: {
        color: colors.text.main,
        fontSize: fontSize.md,
        fontWeight: 'bold',
        marginBottom: spacing.md,
    },
    cameraList: {
        flexDirection: 'column',
        gap: spacing.md,
    },
    cameraListItem: {
        width: '100%',
        aspectRatio: 2.39, // Cinematic aspect ratio for list items (21:9ish)
        borderRadius: borderRadius.lg,
        overflow: 'hidden',
        borderWidth: 2,
        borderColor: 'transparent',
    },
    cameraListItemActive: {
        borderColor: colors.accent,
    },
    cameraListImageContainer: {
        width: '100%',
        height: '100%',
        backgroundColor: colors.surface.card,
    },
    cameraListImage: {
        width: '100%',
        height: '100%',
    },
    cameraListOffline: {
        width: '100%',
        height: '100%',
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#1f2937',
    },
    cameraListOfflineText: {
        color: colors.text.muted,
        fontSize: fontSize.sm,
        marginTop: 4,
        fontWeight: 'bold',
    },
    cameraListOverlay: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        padding: spacing.md,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: 'rgba(0,0,0,0.5)',
    },
    cameraListName: {
        color: colors.text.main,
        fontSize: fontSize.sm,
        fontWeight: 'bold',
        flex: 1,
    },
    offlineBadge: {
        backgroundColor: colors.danger,
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
    },
    offlineBadgeText: {
        color: colors.text.main,
        fontSize: 10,
        fontWeight: 'bold',
    },
    selectedListOverlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: `${colors.accent}1A`,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: colors.accent,
    },
});

export default CCTVMonitorScreen;
