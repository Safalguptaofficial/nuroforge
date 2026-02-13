#include <WiFi.h>
#include <PubSubClient.h>
#include <DHT.h>
#include "mbedtls/md.h"
#include "mbedtls/pk.h"
#include "mbedtls/entropy.h"
#include "mbedtls/ctr_drbg.h"
#include "mbedtls/base64.h"

// WiFi Credentials
const char* ssid = "YOUR_SSID";
const char* password = "YOUR_PASSWORD";

// MQTT Broker
const char* mqtt_server = "192.168.1.100"; // Replace with your computer's IP
const int mqtt_port = 1883;
const char* mqtt_topic = "sensors/device_001/data";

// Sensors
#define DHTPIN 4
#define DHTTYPE DHT11
DHT dht(DHTPIN, DHTTYPE);
#define SOIL_PIN 32

// MbedTLS for Signing
mbedtls_pk_context pk;
mbedtls_entropy_context entropy;
mbedtls_ctr_drbg_context ctr_drbg;

// Example Private Key (PEM format - ideally stored in SPIFFS/NVS)
const char *private_key_pem = "-----BEGIN EC PRIVATE KEY-----\n"
                              "MHcCAQEEIP...\n" // REPLACE WITH REAL KEY
                              "-----END EC PRIVATE KEY-----\n";

WiFiClient espClient;
PubSubClient client(espClient);

void setup_wifi() {
  delay(10);
  Serial.println();
  Serial.print("Connecting to ");
  Serial.println(ssid);

  WiFi.begin(ssid, password);

  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }

  Serial.println("");
  Serial.println("WiFi connected");
  Serial.println("IP address: ");
  Serial.println(WiFi.localIP());
}

void setup() {
  Serial.begin(115200);
  dht.begin();
  
  setup_wifi();
  client.setServer(mqtt_server, mqtt_port);
  
  // Initialize Crypto
  mbedtls_pk_init(&pk);
  mbedtls_entropy_init(&entropy);
  mbedtls_ctr_drbg_init(&ctr_drbg);
  mbedtls_ctr_drbg_seed(&ctr_drbg, mbedtls_entropy_func, &entropy, NULL, 0);
  
  int ret = mbedtls_pk_parse_key(&pk, (const unsigned char *)private_key_pem, strlen(private_key_pem) + 1, NULL, 0);
  if (ret != 0) {
    Serial.printf("Failed to parse key: -0x%04x\n", -ret);
  }
}

void reconnect() {
  while (!client.connected()) {
    Serial.print("Attempting MQTT connection...");
    if (client.connect("ESP32Client")) {
      Serial.println("connected");
    } else {
      Serial.print("failed, rc=");
      Serial.print(client.state());
      Serial.println(" try again in 5 seconds");
      delay(5000);
    }
  }
}

std::string sign_message(String payload) {
  unsigned char hash[32];
  unsigned char signature[MBEDTLS_MPI_MAX_SIZE]; // Max size
  size_t sig_len = 0;
  
  mbedtls_md_context_t md_ctx;
  mbedtls_md_init(&md_ctx);
  mbedtls_md_setup(&md_ctx, mbedtls_md_info_from_type(MBEDTLS_MD_SHA256), 1);
  mbedtls_md_starts(&md_ctx);
  mbedtls_md_update(&md_ctx, (const unsigned char*)payload.c_str(), payload.length());
  mbedtls_md_finish(&md_ctx, hash);
  mbedtls_md_free(&md_ctx);

  int ret = mbedtls_pk_sign(&pk, MBEDTLS_MD_SHA256, hash, 0, signature, &sig_len, mbedtls_ctr_drbg_random, &ctr_drbg);
  if (ret != 0) {
    Serial.printf("Signing failed: -0x%04x\n", -ret);
    return "";
  }
  
  unsigned char base64_sig[256];
  size_t base64_len = 0;
  mbedtls_base64_encode(base64_sig, sizeof(base64_sig), &base64_len, signature, sig_len);
  
  return std::string((char*)base64_sig, base64_len);
}

void loop() {
  if (!client.connected()) {
    reconnect();
  }
  client.loop();

  // Read Sensors
  float h = dht.readHumidity();
  float t = dht.readTemperature();
  int soil = analogRead(SOIL_PIN);

  if (isnan(h) || isnan(t)) {
    Serial.println("Failed to read from DHT sensor!");
    return;
  }

  // timestamp (approx or from NTP)
  long now = millis() / 1000;

  // Create JSON Payload
  String payload = "{";
  payload += "\"deviceId\":\"device_001\",";
  payload += "\"timestamp\":" + String(now) + ",";
  payload += "\"sensors\":{";
  payload += "\"temperature\":" + String(t) + ",";
  payload += "\"humidity\":" + String(h) + ",";
  payload += "\"soilMoisture\":" + String(soil);
  payload += "}";
  payload += "}";

  // Sign
  std::string signature = sign_message(payload);
  
  // Attach signature
  String final_payload = payload;
  final_payload.replace("}", ",\"signature\":\"" + String(signature.c_str()) + "\"}"); // A bit hacky JSON manipulation

  Serial.print("Publishing message: ");
  Serial.println(final_payload);
  
  client.publish(mqtt_topic, final_payload.c_str());

  delay(5000);
}
