import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { AppRoute } from '../types';

interface BottomNavProps {
    currentRoute: AppRoute;
    onNavigate: (route: AppRoute) => void;
}

const BottomNav: React.FC<BottomNavProps> = ({ currentRoute, onNavigate }) => {
    const navItems = [
        { id: AppRoute.DASHBOARD, icon: 'dashboard', label: '대시보드' },
        { id: AppRoute.CCTV, icon: 'videocam', label: 'CCTV' },
        { id: AppRoute.GROWTH_LOG, icon: 'edit-note', label: '성장일지' },
    ];

    return (
        <View style={styles.container}>
            {navItems.map((item) => {
                const isActive = currentRoute === item.id;
                return (
                    <TouchableOpacity
                        key={item.id}
                        onPress={() => onNavigate(item.id)}
                        style={styles.navItem}
                    >
                        <View style={[styles.iconContainer, isActive && styles.activeIconContainer]}>
                            <MaterialIcons
                                name={item.icon as any}
                                size={24}
                                color={isActive ? '#00FBBC' : '#9ca3af'}
                            />
                        </View>
                        <Text style={[styles.label, isActive ? styles.activeLabel : styles.inactiveLabel]}>
                            {item.label}
                        </Text>
                    </TouchableOpacity>
                );
            })}
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        backgroundColor: '#1f2937', // surface-card
        borderTopWidth: 1,
        borderTopColor: '#374151',
        paddingBottom: 20, // Safe area padding
        paddingTop: 10,
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
    },
    navItem: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 4,
    },
    iconContainer: {
        padding: 6,
        borderRadius: 20,
    },
    activeIconContainer: {
        backgroundColor: 'rgba(0, 251, 188, 0.1)',
    },
    label: {
        fontSize: 10,
        fontWeight: 'medium',
    },
    activeLabel: {
        color: '#00FBBC',
    },
    inactiveLabel: {
        color: '#9ca3af',
    },
});

export default BottomNav;
