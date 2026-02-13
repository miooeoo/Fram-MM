/**
 * 물오름팜 ESP32 BFT 확장 펌웨어
 * 
 * BFT 양식 전용 기능:
 * - 암모니아(NH4+) 센서 지원
 * - 아질산(NO2) 센서 지원
 * - 탁도(플록 밀도) 센서 지원
 * - 오프라인 안전 모드 (SPIFFS 로그)
 * - pH-암모니아 동적 독성 계산
 * 
 * 추가 하드웨어:
 * - DFRobot Gravity NH4+ 센서 (아날로그)
 * - DFRobot Gravity NO2 센서 (아날로그)
 * - 탁도 센서 (아날로그)
 */

#include <WiFi.h>
#include <PubSubClient.h>
#include <OneWire.h>
#include <DallasTemperature.h>
#include <ArduinoJson.h>
#include <SPIFFS.h>

// ============================================
// 설정 값
// ============================================

// WiFi 설정
const char* WIFI_SSID = "YourWiFiSSID";
const char* WIFI_PASSWORD = "YourWiFiPassword";

// MQTT 브로커 설정
const char* MQTT_BROKER = "your-server-ip";
const int MQTT_PORT = 1883;
const char* MQTT_USERNAME = "farm_esp32";
const char* MQTT_PASSWORD = "mqtt_password";

// 수조 정보
const char* FARM_ID = "farm_001";
const char* TANK_ID = "tank_01";

// ============================================
// 핀 정의 (BFT 확장)
// ============================================

// 센서 핀
#define PIN_TEMP_SENSOR 4      // DS18B20 온도 센서
#define PIN_DO_SENSOR 34       // 용존산소 센서 (아날로그)
#define PIN_PH_SENSOR 35       // pH 센서 (아날로그)
#define PIN_AMMONIA_SENSOR 32  // NH4+ 암모니아 센서 (아날로그)
#define PIN_NITRITE_SENSOR 33  // NO2 아질산 센서 (아날로그)
#define PIN_TURBIDITY_SENSOR 36 // 탁도 센서 (아날로그)

// 릴레이 핀
#define PIN_RELAY_OXYGEN 25    // 산소 공급기
#define PIN_RELAY_HEATER 26    // 히터
#define PIN_RELAY_COOLER 27    // 냉각기
#define PIN_RELAY_AERATOR 14   // 에어레이터
#define PIN_RELAY_WATER_PUMP 12 // 환수 펌프
#define PIN_RELAY_FEEDER 13    // 급이기

// LED 상태
#define PIN_LED_STATUS 2
#define PIN_LED_ALERT 15       // 경보 LED (빨강)

// ============================================
// 오프라인 안전 모드 임계값
// ============================================

#define OFFLINE_DO_CRITICAL 3.0      // mg/L - 즉시 산소 공급
#define OFFLINE_DO_WARNING 4.5       // mg/L - 급이 중단
#define OFFLINE_TEMP_HIGH 30.0       // °C - 냉각 가동
#define OFFLINE_TEMP_LOW 15.0        // °C - 히터 가동
#define OFFLINE_AMMONIA_CRITICAL 2.0 // mg/L - 환수 필요
#define MQTT_TIMEOUT_MS 60000        // 1분 무응답 시 오프라인

// ============================================
// 전역 변수
// ============================================

OneWire oneWire(PIN_TEMP_SENSOR);
DallasTemperature tempSensor(&oneWire);

WiFiClient espClient;
PubSubClient mqtt(espClient);

// MQTT 토픽
char topicSensors[64];
char topicCommand[64];
char topicStatus[64];

// 센서 간격
const unsigned long SENSOR_INTERVAL = 10000;  // 10초
unsigned long lastSensorRead = 0;
unsigned long lastMqttActivity = 0;
bool isOfflineMode = false;

// 기기 상태
bool deviceOxygen = false;
bool deviceHeater = false;
bool deviceCooler = false;
bool deviceAerator = false;
bool deviceWaterPump = false;
bool deviceFeeder = false;

// 센서 값 캐시
float currentTemp = 0;
float currentDO = 0;
float currentPH = 0;
float currentAmmonia = 0;
float currentNitrite = 0;
float currentTurbidity = 0;

// ============================================
// 센서 보정 상수 (실제 센서에 맞게 조정 필요!)
// ============================================

// DO 센서 보정
#define DO_VOLTAGE_AT_0 0.0
#define DO_VOLTAGE_AT_SAT 0.42

// pH 센서 보정
float pH4_voltage = 2.03;
float pH7_voltage = 1.50;

// 암모니아 센서 보정 (DFRobot Gravity NH4+)
#define NH4_VOLTAGE_AT_0 0.16
#define NH4_VOLTAGE_AT_50 2.50  // 50 mg/L

// 아질산 센서 보정
#define NO2_VOLTAGE_AT_0 0.1
#define NO2_VOLTAGE_AT_10 2.5  // 10 mg/L

// ============================================
// 초기 설정
// ============================================

void setup() {
    Serial.begin(115200);
    Serial.println("\n\n🐟 물오름팜 ESP32 BFT 시스템 시작...");

    // SPIFFS 초기화
    if (!SPIFFS.begin(true)) {
        Serial.println("❌ SPIFFS 초기화 실패!");
    } else {
        Serial.println("✅ SPIFFS 초기화 완료");
    }

    // 핀 모드 설정
    pinMode(PIN_LED_STATUS, OUTPUT);
    pinMode(PIN_LED_ALERT, OUTPUT);
    pinMode(PIN_RELAY_OXYGEN, OUTPUT);
    pinMode(PIN_RELAY_HEATER, OUTPUT);
    pinMode(PIN_RELAY_COOLER, OUTPUT);
    pinMode(PIN_RELAY_AERATOR, OUTPUT);
    pinMode(PIN_RELAY_WATER_PUMP, OUTPUT);
    pinMode(PIN_RELAY_FEEDER, OUTPUT);

    // 릴레이 초기화 (모두 OFF)
    allRelaysOff();

    // 온도 센서 시작
    tempSensor.begin();

    // MQTT 토픽 설정
    sprintf(topicSensors, "farm/%s/sensors/%s", FARM_ID, TANK_ID);
    sprintf(topicCommand, "farm/%s/devices/%s/command", FARM_ID, TANK_ID);
    sprintf(topicStatus, "farm/%s/devices/%s/status", FARM_ID, TANK_ID);

    // WiFi 및 MQTT 연결
    connectWiFi();
    mqtt.setServer(MQTT_BROKER, MQTT_PORT);
    mqtt.setCallback(onMqttMessage);
    mqtt.setBufferSize(1024);

    Serial.println("✅ 초기화 완료\n");
}

// ============================================
// 메인 루프
// ============================================

void loop() {
    // WiFi 연결 확인
    if (WiFi.status() != WL_CONNECTED) {
        connectWiFi();
    }

    // MQTT 연결 확인
    if (!mqtt.connected()) {
        connectMqtt();
    }
    mqtt.loop();

    // 오프라인 모드 판단
    if (mqtt.connected()) {
        lastMqttActivity = millis();
        if (isOfflineMode) {
            Serial.println("🌐 온라인 모드 복귀");
            isOfflineMode = false;
            syncOfflineLogs();  // 오프라인 로그 동기화
        }
    } else if (millis() - lastMqttActivity > MQTT_TIMEOUT_MS) {
        if (!isOfflineMode) {
            Serial.println("⚠️ 오프라인 안전 모드 진입!");
            isOfflineMode = true;
            digitalWrite(PIN_LED_ALERT, HIGH);
        }
    }

    // 센서 읽기 (10초마다)
    if (millis() - lastSensorRead >= SENSOR_INTERVAL) {
        readAllSensors();
        
        if (isOfflineMode) {
            runOfflineSafeMode();
        } else {
            sendSensorData();
        }
        
        lastSensorRead = millis();
    }
}

// ============================================
// 센서 읽기
// ============================================

void readAllSensors() {
    // 온도
    tempSensor.requestTemperatures();
    currentTemp = tempSensor.getTempCByIndex(0);
    if (currentTemp == DEVICE_DISCONNECTED_C) currentTemp = -999;

    // 용존산소
    currentDO = readDOSensor();

    // pH
    currentPH = readPHSensor();

    // 암모니아 (BFT 핵심!)
    currentAmmonia = readAmmoniaSensor();

    // 아질산
    currentNitrite = readNitriteSensor();

    // 탁도 (플록 밀도)
    currentTurbidity = readTurbiditySensor();

    // 디버그 출력
    Serial.println("=== 센서 데이터 ===");
    Serial.printf("수온: %.2f°C\n", currentTemp);
    Serial.printf("DO: %.2f mg/L\n", currentDO);
    Serial.printf("pH: %.2f\n", currentPH);
    Serial.printf("암모니아(TAN): %.2f mg/L\n", currentAmmonia);
    Serial.printf("아질산(NO2): %.2f mg/L\n", currentNitrite);
    Serial.printf("탁도: %.1f NTU\n", currentTurbidity);
    Serial.println("==================");
}

float readDOSensor() {
    int rawValue = analogRead(PIN_DO_SENSOR);
    float voltage = rawValue * (3.3 / 4095.0);
    
    // 온도 보정된 포화 DO (간이 공식)
    float satDO = 14.6 - (0.4 * currentTemp);  // 대략적
    
    float doValue = (voltage - DO_VOLTAGE_AT_0) / 
                    (DO_VOLTAGE_AT_SAT - DO_VOLTAGE_AT_0) * satDO;
    
    return constrain(doValue, 0.0, 15.0);
}

float readPHSensor() {
    int rawValue = analogRead(PIN_PH_SENSOR);
    float voltage = rawValue * (3.3 / 4095.0);
    
    float slope = (pH7_voltage - pH4_voltage) / (7.0 - 4.0);
    float pH = 7.0 + (voltage - pH7_voltage) / slope;
    
    return constrain(pH, 0.0, 14.0);
}

float readAmmoniaSensor() {
    int rawValue = analogRead(PIN_AMMONIA_SENSOR);
    float voltage = rawValue * (3.3 / 4095.0);
    
    // 선형 보간 (실제 센서 보정 필요)
    float ammonia = (voltage - NH4_VOLTAGE_AT_0) / 
                    (NH4_VOLTAGE_AT_50 - NH4_VOLTAGE_AT_0) * 50.0;
    
    return constrain(ammonia, 0.0, 50.0);
}

float readNitriteSensor() {
    int rawValue = analogRead(PIN_NITRITE_SENSOR);
    float voltage = rawValue * (3.3 / 4095.0);
    
    float nitrite = (voltage - NO2_VOLTAGE_AT_0) / 
                    (NO2_VOLTAGE_AT_10 - NO2_VOLTAGE_AT_0) * 10.0;
    
    return constrain(nitrite, 0.0, 20.0);
}

float readTurbiditySensor() {
    int rawValue = analogRead(PIN_TURBIDITY_SENSOR);
    float voltage = rawValue * (3.3 / 4095.0);
    
    // 탁도 센서는 전압이 낮을수록 탁함
    float turbidity = (4.5 - voltage) * 200;  // 대략적 NTU 변환
    
    return constrain(turbidity, 0.0, 1000.0);
}

// ============================================
// 오프라인 안전 모드
// ============================================

// ============================================
// 오프라인 안전 모드
// ============================================

/**
 * Emergency_Loop
 * 네트워크 단절 시 실행되는 생명 유지 루프
 */
void Emergency_Loop() {
    Serial.println("🔴 [비상] 네트워크 단절! Emergency_Loop 실행 중...");
    
    bool actionTaken = false;

    // 1. DO 확보 우선 (무조건적 산소 공급)
    // 네트워크 단절 시에는 센서 오차를 감안하여 더 보수적으로 운용
    if (currentDO < OFFLINE_DO_CRITICAL) { // 3.0 미만
        setRelay(PIN_RELAY_OXYGEN, true); // 산소발생기 ON
        setRelay(PIN_RELAY_AERATOR, true); // 수차 ON
        setRelay(PIN_RELAY_FEEDER, false);  // 급이 중단
        Serial.println("🚨 DO 3.0 미만: 산소/수차 ON, 급이 OFF");
        actionTaken = true;
    }
    else if (currentDO < OFFLINE_DO_WARNING) { // 4.5 미만
        setRelay(PIN_RELAY_OXYGEN, true);
        setRelay(PIN_RELAY_FEEDER, false);
        Serial.println("⚠️ DO 4.5 미만: 산소 ON, 급이 OFF");
        actionTaken = true;
    }
    
    // 2. 급이기는 오프라인 상태에서 원칙적으로 OFF (과잉 공급 방지)
    // 단, 명시적인 타이머 로직이 펌웨어에 내장되어 있다면 예외
    // 여기서는 안전 제일 원칙 적용
    setRelay(PIN_RELAY_FEEDER, false);

    // 3. 암모니아/아질산 급증 시 환수 경보
    if (currentAmmonia > OFFLINE_AMMONIA_CRITICAL) {
        blinkAlertLED(5);
        Serial.println("🚨 암모니아 수치 위험");
        actionTaken = true;
    }

    // 4. 수온 제어 (생존 한계점만 방어)
    if (currentTemp > OFFLINE_TEMP_HIGH) { // 30도 이상
        setRelay(PIN_RELAY_COOLER, true);
        setRelay(PIN_RELAY_HEATER, false);
    }
    else if (currentTemp < OFFLINE_TEMP_LOW) { // 15도 이하
        setRelay(PIN_RELAY_HEATER, true);
        setRelay(PIN_RELAY_COOLER, false);
    }
    else {
        // 정상 범위 내에서는 불필요한 전력 소모 방지
        setRelay(PIN_RELAY_HEATER, false);
        setRelay(PIN_RELAY_COOLER, false);
    }

    // 5. 비상 로그 기록
    if (actionTaken) {
        logOfflineEvent();
    }
}

void logOfflineEvent() {
    File file = SPIFFS.open("/offline_log.csv", FILE_APPEND);
    if (file) {
        file.printf("%lu,%.2f,%.2f,%.2f,%.2f,%.2f,%d,%d,%d,%d\n",
            millis(),
            currentTemp,
            currentDO,
            currentPH,
            currentAmmonia,
            currentNitrite,
            digitalRead(PIN_RELAY_OXYGEN),
            digitalRead(PIN_RELAY_HEATER),
            digitalRead(PIN_RELAY_COOLER),
            digitalRead(PIN_RELAY_FEEDER)
        );
        file.close();
    }
}

void syncOfflineLogs() {
    if (!SPIFFS.exists("/offline_log.csv")) return;
    
    Serial.println("📤 오프라인 로그 동기화 중...");
    
    File file = SPIFFS.open("/offline_log.csv", FILE_READ);
    while (file.available()) {
        String line = file.readStringUntil('\n');
        
        StaticJsonDocument<256> doc;
        doc["type"] = "offline_sync";
        doc["tank_id"] = TANK_ID;
        doc["data"] = line;
        
        char buffer[256];
        serializeJson(doc, buffer);
        mqtt.publish("farm/offline_sync", buffer);
        delay(50);  // 버퍼 오버플로우 방지
    }
    file.close();
    
    SPIFFS.remove("/offline_log.csv");
    Serial.println("✅ 오프라인 로그 동기화 완료");
    digitalWrite(PIN_LED_ALERT, LOW);
}

// ============================================
// MQTT 통신
// ============================================

void sendSensorData() {
    StaticJsonDocument<512> doc;
    doc["tank_id"] = TANK_ID;
    doc["temperature"] = currentTemp;
    doc["oxygen"] = currentDO;
    doc["ph"] = currentPH;
    doc["ammonia_mg_L"] = currentAmmonia;
    doc["nitrite_mg_L"] = currentNitrite;
    doc["turbidity_ntu"] = currentTurbidity;
    doc["timestamp"] = millis();
    
    // pH-암모니아 동적 독성 계산 (ESP32에서도 경고)
    float toxicNH3 = calculateToxicAmmonia(currentPH, currentTemp, currentAmmonia);
    doc["nh3_toxic"] = toxicNH3;
    
    if (toxicNH3 > 0.02) {
        doc["ammonia_alert"] = true;
    }

    char buffer[512];
    serializeJson(doc, buffer);

    if (mqtt.publish(topicSensors, buffer)) {
        Serial.println("✅ 센서 데이터 전송");
        digitalWrite(PIN_LED_STATUS, !digitalRead(PIN_LED_STATUS));
    }
}

/**
 * 비이온화 암모니아(NH3) 계산
 */
float calculateToxicAmmonia(float pH, float temp, float TAN) {
    float pKa = 0.09018 + (2729.92 / (temp + 273.15));
    float nh3Fraction = 1.0 / (1.0 + pow(10, pKa - pH));
    return TAN * nh3Fraction;
}

void connectWiFi() {
    Serial.print("📡 WiFi 연결: ");
    Serial.println(WIFI_SSID);

    WiFi.mode(WIFI_STA);
    WiFi.begin(WIFI_SSID, WIFI_PASSWORD);

    int attempts = 0;
    while (WiFi.status() != WL_CONNECTED && attempts < 30) {
        digitalWrite(PIN_LED_STATUS, !digitalRead(PIN_LED_STATUS));
        delay(500);
        attempts++;
    }

    if (WiFi.status() == WL_CONNECTED) {
        Serial.print("✅ 연결됨! IP: ");
        Serial.println(WiFi.localIP());
    } else {
        Serial.println("❌ WiFi 연결 실패 - 오프라인 모드");
    }
}

void connectMqtt() {
    String clientId = "esp32_bft_" + String(TANK_ID);

    if (mqtt.connect(clientId.c_str(), MQTT_USERNAME, MQTT_PASSWORD)) {
        Serial.println("✅ MQTT 연결됨");
        mqtt.subscribe(topicCommand);
        publishDeviceStatus();
    }
}

void onMqttMessage(char* topic, byte* payload, unsigned int length) {
    lastMqttActivity = millis();
    
    StaticJsonDocument<256> doc;
    DeserializationError error = deserializeJson(doc, payload, length);
    if (error) return;

    // 기기 제어
    if (doc.containsKey("oxygen_pump")) {
        setRelay(PIN_RELAY_OXYGEN, doc["oxygen_pump"].as<bool>());
    }
    if (doc.containsKey("heater")) {
        setRelay(PIN_RELAY_HEATER, doc["heater"].as<bool>());
    }
    if (doc.containsKey("cooler")) {
        setRelay(PIN_RELAY_COOLER, doc["cooler"].as<bool>());
    }
    if (doc.containsKey("aerator")) {
        setRelay(PIN_RELAY_AERATOR, doc["aerator"].as<bool>());
    }
    if (doc.containsKey("water_pump")) {
        setRelay(PIN_RELAY_WATER_PUMP, doc["water_pump"].as<bool>());
    }
    if (doc.containsKey("feeder")) {
        setRelay(PIN_RELAY_FEEDER, doc["feeder"].as<bool>());
    }

    publishDeviceStatus();
}

void publishDeviceStatus() {
    StaticJsonDocument<256> doc;
    doc["oxygen_pump"] = digitalRead(PIN_RELAY_OXYGEN);
    doc["heater"] = digitalRead(PIN_RELAY_HEATER);
    doc["cooler"] = digitalRead(PIN_RELAY_COOLER);
    doc["aerator"] = digitalRead(PIN_RELAY_AERATOR);
    doc["water_pump"] = digitalRead(PIN_RELAY_WATER_PUMP);
    doc["feeder"] = digitalRead(PIN_RELAY_FEEDER);
    doc["online"] = true;
    doc["rssi"] = WiFi.RSSI();
    doc["offline_mode"] = isOfflineMode;

    char buffer[256];
    serializeJson(doc, buffer);
    mqtt.publish(topicStatus, buffer, true);
}

// ============================================
// 유틸리티
// ============================================

void setRelay(int pin, bool state) {
    digitalWrite(pin, state ? HIGH : LOW);
}

void allRelaysOff() {
    digitalWrite(PIN_RELAY_OXYGEN, LOW);
    digitalWrite(PIN_RELAY_HEATER, LOW);
    digitalWrite(PIN_RELAY_COOLER, LOW);
    digitalWrite(PIN_RELAY_AERATOR, LOW);
    digitalWrite(PIN_RELAY_WATER_PUMP, LOW);
    digitalWrite(PIN_RELAY_FEEDER, LOW);
}

void blinkAlertLED(int times) {
    for (int i = 0; i < times; i++) {
        digitalWrite(PIN_LED_ALERT, HIGH);
        delay(100);
        digitalWrite(PIN_LED_ALERT, LOW);
        delay(100);
    }
}
