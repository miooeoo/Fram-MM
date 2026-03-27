/**
 * Firebase 초기화 모듈
 * 
 * Firestore, Auth 인스턴스를 생성하고 내보냅니다.
 * ⚠️ 아래 firebaseConfig의 값을 실제 Firebase 프로젝트 설정으로 교체하세요.
 */

import { initializeApp } from 'firebase/app';
import {
    getAuth,
    initializeAuth,
    Auth,
} from 'firebase/auth';
// @ts-ignore - Metro bundler resolves this correctly at runtime, but tsc doesn't find it in default exports.
import { getReactNativePersistence } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Firebase 프로젝트 설정 (muloreum-web-12345)
const firebaseConfig = {
    apiKey: 'AIzaSyD-KSfA8ZqMQSG412Yy8Sf_wNU_vZROd7A',
    authDomain: 'muloreum-web-12345.firebaseapp.com',
    projectId: 'muloreum-web-12345',
    storageBucket: 'muloreum-web-12345.firebasestorage.app',
    messagingSenderId: '148005845877',
    appId: '1:148005845877:web:7440a796a3775953ca313c',
    measurementId: 'G-PERT0HRZW0',
};

// Firebase App 초기화
const app = initializeApp(firebaseConfig);

// Firebase Auth 초기화 (AsyncStorage로 세션 영속화)
let auth: Auth;
try {
    auth = initializeAuth(app, {
        persistence: getReactNativePersistence(AsyncStorage),
    });
} catch (e) {
    // 이미 초기화된 경우 기존 인스턴스 사용
    auth = getAuth(app);
}

// Firestore 초기화
const db = getFirestore(app);

export { app, auth, db };
export default app;
