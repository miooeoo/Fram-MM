import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

const GrowthLog = () => {
    return (
        <View style={styles.container}>
            <Text style={styles.text}>성장 일지 화면 (준비 중)</Text>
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

export default GrowthLog;
