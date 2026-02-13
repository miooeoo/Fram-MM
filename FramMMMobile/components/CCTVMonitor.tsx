import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

const CCTVMonitor = () => {
    return (
        <View style={styles.container}>
            <Text style={styles.text}>CCTV 모니터 화면 (준비 중)</Text>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#111827',
        alignItems: 'center',
        justifyContent: 'center',
    },
    text: {
        color: 'white',
        fontSize: 18,
    },
});

export default CCTVMonitor;
