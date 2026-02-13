import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { RootStackParamList, MainTabParamList } from '../types';
import { colors } from '../theme';

import DashboardScreen from '../screens/DashboardScreen';
import TankDetailScreen from '../screens/TankDetailScreen';
import GrowthLogScreen from '../screens/GrowthLogScreen';
import CCTVMonitorScreen from '../screens/CCTVMonitorScreen';
import SettingsScreen from '../screens/SettingsScreen';
import BusinessReportScreen from '../screens/BusinessReportScreen';
import DemoSimulationScreen from '../screens/DemoSimulation';
import FeedScanScreen from '../screens/FeedScanScreen';

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();

function MainTabNavigator() {
    return (
        <Tab.Navigator
            screenOptions={({ route }) => ({
                headerShown: false,
                tabBarStyle: styles.tabBar,
                tabBarActiveTintColor: colors?.primary || '#3B82F6',
                tabBarInactiveTintColor: colors?.text?.muted || '#94A3B8',
                tabBarShowLabel: true,
                tabBarLabelStyle: styles.tabBarLabel,
                tabBarIcon: ({ focused, color, size }) => {
                    let iconName: keyof typeof Ionicons.glyphMap | keyof typeof MaterialCommunityIcons.glyphMap;
                    let IconComponent: typeof Ionicons | typeof MaterialCommunityIcons = Ionicons;

                    switch (route.name) {
                        case 'Dashboard':
                            iconName = focused ? 'grid' : 'grid-outline';
                            IconComponent = Ionicons;
                            break;
                        case 'CCTV':
                            iconName = 'cctv';
                            IconComponent = MaterialCommunityIcons;
                            break;
                        case 'GrowthLog':
                            iconName = focused ? 'clipboard-text' : 'clipboard-text-outline';
                            IconComponent = MaterialCommunityIcons;
                            break;
                        case 'Settings':
                            iconName = focused ? 'settings' : 'settings-outline';
                            IconComponent = Ionicons;
                            break;
                        default:
                            iconName = 'help-outline';
                            IconComponent = Ionicons;
                    }

                    return <IconComponent name={iconName as any} size={size} color={color} />;
                },
            })}
        >
            <Tab.Screen
                name="Dashboard"
                component={DashboardScreen}
                options={{ tabBarLabel: '대시보드' }}
            />
            <Tab.Screen
                name="CCTV"
                component={CCTVMonitorScreen}
                options={{ tabBarLabel: 'CCTV' }}
            />
            <Tab.Screen
                name="GrowthLog"
                component={GrowthLogScreen}
                options={{ tabBarLabel: '일지' }}
            />
            <Tab.Screen
                name="Settings"
                component={SettingsScreen}
                options={{ tabBarLabel: '설정' }}
            />
        </Tab.Navigator>
    );
};

export default function AppNavigator() {
    return (
        <NavigationContainer>
            <Stack.Navigator
                screenOptions={{
                    headerShown: false,
                    contentStyle: { backgroundColor: colors?.surface?.dark || '#000' },
                }}
            >
                <Stack.Screen name="MainTabs" component={MainTabNavigator} />
                <Stack.Screen
                    name="TankDetail"
                    component={TankDetailScreen}
                    options={{
                        animation: 'slide_from_right',
                    }}
                />
                <Stack.Screen
                    name="BusinessReport"
                    component={BusinessReportScreen}
                    options={{
                        animation: 'slide_from_right',
                    }}
                />
                <Stack.Screen
                    name="DemoSimulation"
                    component={DemoSimulationScreen}
                    options={{
                        animation: 'slide_from_bottom',
                    }}
                />
                <Stack.Screen
                    name="FeedScan"
                    component={FeedScanScreen}
                    options={{
                        animation: 'slide_from_right',
                    }}
                />
            </Stack.Navigator>
        </NavigationContainer>
    );
}

const styles = StyleSheet.create({
    tabBar: {
        backgroundColor: colors?.surface?.dark || '#000',
        borderTopColor: "#1f2937",
        borderTopWidth: 1,
        height: 85,
        paddingBottom: 25,
        paddingTop: 10,
    },
    tabBarLabel: {
        fontSize: 11,
        fontWeight: '500',
    },
    mainTabButton: {
        backgroundColor: colors?.primary || 'blue',
        width: 56,
        height: 56,
        borderRadius: 28,
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: -30,
        shadowColor: colors.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.4,
        shadowRadius: 8,
        elevation: 8,
    },
});

