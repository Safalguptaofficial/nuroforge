import json
import time
import random
import base64
import paho.mqtt.client as mqtt_client
from cryptography.hazmat.primitives.asymmetric import ec
from cryptography.hazmat.primitives import serialization, hashes

# Configuration
BROKER = 'localhost'
PORT = 1883
TOPIC = "sensors/device_001/data"
CLIENT_ID = 'python-mqtt-device-sim'
DEVICE_ID = "device_001"
BATCH_ID = "batch_101"

# Generate ECC Key Pair for the device
private_key = ec.generate_private_key(ec.SECP256R1())
public_key = private_key.public_key()

pem_public = public_key.public_bytes(
    encoding=serialization.Encoding.PEM,
    format=serialization.PublicFormat.SubjectPublicKeyInfo
).decode('utf-8')

print(f"Device Public Key:\n{pem_public}")

def sign_data(data: dict) -> str:
    message_str = json.dumps(data, sort_keys=True)
    signature = private_key.sign(
        message_str.encode('utf-8'),
        ec.ECDSA(hashes.SHA256())
    )
    return base64.b64encode(signature).decode('utf-8')

def connect_mqtt():
    def on_connect(client, userdata, flags, reason_code, properties=None):
        if reason_code == 0:
            print("Connected to MQTT Broker!")
        else:
            print(f"Failed to connect, return code {reason_code}")

    client = mqtt_client.Client(mqtt_client.CallbackAPIVersion.VERSION2, CLIENT_ID)
    client.on_connect = on_connect
    client.connect(BROKER, PORT)
    return client

def publish(client):
    while True:
        payload = {
            "deviceId": DEVICE_ID,
            "batchId": BATCH_ID,
            "timestamp": int(time.time()),
            "sensors": {
                "temperature": round(random.uniform(20.0, 30.0), 2),
                "humidity": round(random.uniform(40.0, 60.0), 2),
                "soilMoisture": round(random.uniform(300, 800), 2),
                "gps": {"lat": 28.7041, "lon": 77.1025}
            }
        }
        
        signature = sign_data(payload)
        payload["signature"] = signature
        
        msg = json.dumps(payload)
        result = client.publish(TOPIC, msg)
        status = result[0] 
        if status == 0:
            print(f"Sent `{msg}` to topic `{TOPIC}`")
        else:
            print(f"Failed to send message to topic {TOPIC}")
        time.sleep(5)

def main():
    client = connect_mqtt()
    client.loop_start()
    publish(client)

if __name__ == '__main__':
    main()
