export interface TankData {
    id: string;
    name: string;
    type: string;
    status: 'normal' | 'warning' | 'critical';
    temp: number;
    ph: number;
    oxygen: number;
    lastUpdated: string;
    imageUrl: string;
    // Extended fields
    capacity_liters?: number;
    fish_count?: number;
    fish_species?: string;
    target_weight?: number;
    stocking_date?: string;
}

export interface ChartDataPoint {
    time: string;
    value: number;
}

export interface LogEntry {
    id: string;
    date: string;
    feedAmount?: number;
    avgWeight?: number;
    waterCondition?: string;
    note?: string;
    type?: 'feed' | 'water' | 'work' | 'harvest';
}

export interface CCTVData {
    id: string;
    name: string;
    location: string;
    status: 'online' | 'offline';
    imageUrl: string;
}

export type RootStackParamList = {
    Login: undefined;
    Subscription: undefined;
    MainTabs: undefined;
    Dashboard: undefined;
    GrowthLog: undefined;
    Settings: undefined;
    TankDetail: { tankId: string };
    CCTVMonitor: undefined;
    FeedScan: { tankId: string; tankName: string };
    DemoSimulation: undefined;
    BusinessReport: undefined;
    DiseaseReport: undefined;
};

export type MainTabParamList = {
    Dashboard: undefined;
    CCTV: undefined;
    GrowthLog: undefined;
    Settings: undefined;
};

// ============================================
// 구독 & 사용자 프로필 타입
// ============================================

export type SubscriptionStatus = 'active' | 'expired' | 'cancelled' | 'none';

export interface UserProfile {
    uid: string;
    email: string;
    name: string;
    phone?: string;
    created_at: string;
    subscription_status: SubscriptionStatus;
    paypal_subscription_id?: string;
    next_billing_date?: string;
    plan_id?: string;
}

// ============================================
// Device & Sensor Types
// ============================================

export interface SensorData {
    tankId: string;
    timestamp: string;
    temperature: number;
    oxygen: number;
    ph: number;
    turbidity?: number;
    ammonia?: number;
    salinity?: number;
    waterLevel?: number;
}

export interface SensorDataPoint {
    time: string;
    temperature: number | null;
    oxygen: number | null;
    ph: number | null;
}

export interface SensorStats {
    temperature: { avg: string; min: string; max: string };
    oxygen: { avg: string; min: string; max: string };
    ph: { avg: string; min: string; max: string };
    sampleCount: number;
}

export interface TankSensorData {
    tankId: string;
    tankName: string;
    status: string;
    lastUpdated: string;
    sensors: {
        temperature: number | null;
        oxygen: number | null;
        ph: number | null;
    };
}

export type DeviceType = 'oxygen_pump' | 'heater' | 'cooler' | 'light' | 'feeder' | 'aerator' | 'water_pump';

export interface DeviceStatus {
    [key: string]: {
        id: string;
        name: string;
        isOnline: boolean;
        isActive: boolean;
        lastSeen: string;
    };
}

export interface DeviceLog {
    id: string;
    device_type: string;
    action: 'on' | 'off' | 'error';
    triggered_by: 'app' | 'automation' | 'emergency';
    message: string;
    created_at: string;
}

export interface Alert {
    id: string;
    tank_id: string;
    tank_name?: string;
    alert_type: string;
    severity: 'warning' | 'critical';
    message: string;
    current_value: number;
    threshold_value: number;
    is_resolved: boolean;
    created_at: string;
    resolved_at?: string;
}

// ============================================
// Feed Types
// ============================================

export interface FeedData {
    id: string;
    brand: string;
    productName: string;
    protein: number;
    fat: number;
    fiber?: number;
    ash?: number;
    aminoAcids: {
        tryptophan?: number;
        lysine?: number;
        histidine?: number;
        methionine?: number;
        arginine?: number;
        threonine?: number;
        isoleucine?: number;
        leucine?: number;
        valine?: number;
        phenylalanine?: number;
    };
}

export interface FeedingLog {
    id: string;
    tank_id: string;
    feed_id: string;
    amount_kg: number;
    feeding_time: string;
    method: string;
    product_name?: string;
    brand?: string;
}

export interface DeficiencyAnalysis {
    overallStatus: 'ADEQUATE' | 'MARGINAL' | 'DEFICIENT';
    deficiencies: Array<{
        nutrient: string;
        current: number;
        required: number;
        severity: 'MODERATE' | 'SEVERE';
        potentialDisease: string;
        recommendation: string;
    }>;
    warnings: Array<{
        nutrient: string;
        current: number;
        required: number;
        status: string;
    }>;
    diseaseRisks: string[];
}

// ============================================
// Disease Types
// ============================================

export type DiseaseType =
    | 'LORDOSIS'
    | 'CATARACT'
    | 'BLACK_TAIL'
    | 'FIN_ROT'
    | 'HEMORRHAGE'
    | 'SKIN_ULCER'
    | 'GILL_ROT'
    | 'COLUMNARIS'
    | 'SAPROLEGNIA'
    | 'VIBRIOSIS'
    | 'OTHER';

export interface DiseaseLog {
    id: string;
    tank_id: string;
    disease_type: DiseaseType;
    severity: 'mild' | 'moderate' | 'severe';
    affected_count?: number;
    mortality_count?: number;
    symptoms?: any;
    photos?: string[];
    suspected_causes?: any;
    analysis_status: 'pending' | 'completed';
    treatment_applied?: string;
    treatment_result?: 'effective' | 'partial' | 'ineffective';
    reported_by?: string;
    reported_at: string;
    resolved_at?: string;
}

export interface DiseaseAnalysis {
    disease_type: string;
    analysis_period_days?: number;
    feed_analysis?: {
        avg_tryptophan?: number;
        tryptophan_status?: string;
        vitamin_c_status?: string;
    };
    heavy_metals?: {
        mercury_spikes: number;
        cadmium_spikes: number;
    };
    environmental_stress?: {
        temp_stress_hours: number;
        hypoxia_hours: number;
    };
    nutrient_status?: {
        histidine?: { value: number; deficient: boolean };
        lysine?: { value: number; deficient: boolean };
        methionine?: { value: number; deficient: boolean };
    };
    primary_suspected_cause: string;
    recommendations: string[];
}

// ============================================
// Business & ROI
// ============================================

export interface ROIAnalysis {
    tankId: string;
    period: string;
    productivity: {
        totalFeedKg: string;
        estimatedWeightKg: string;
        fcr: number;
        survivalRate: number;
    };
    financial: {
        revenue: number;
        cost: {
            total: number;
            feed: number;
            elec: number;
            fry: number;
            firstFryCost?: number;
        };
        netProfit: number;
        roi: number;
    };
    evaluation: {
        grade: string;
        comment: string;
    };
}
