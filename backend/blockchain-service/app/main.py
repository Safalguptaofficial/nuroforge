import os
import json
import hashlib
import logging
from typing import Optional, List
from datetime import datetime

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from web3 import Web3

# Configuration
BLOCKCHAIN_URL = os.environ.get("BLOCKCHAIN_URL", "http://host.docker.internal:8545")
DEPLOYER_PRIVATE_KEY = os.environ.get(
    "DEPLOYER_PRIVATE_KEY",
    "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80"  # Hardhat account #0
)

app = FastAPI(title="Blockchain Anchoring Service", version="1.0.0")

from fastapi.middleware.cors import CORSMiddleware
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_credentials=True, allow_methods=["*"], allow_headers=["*"])
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Web3 Connection
w3 = Web3(Web3.HTTPProvider(BLOCKCHAIN_URL))
account = w3.eth.account.from_key(DEPLOYER_PRIVATE_KEY)

# Contract ABIs (minimal for our functions)
CROP_SUPPLY_CHAIN_ABI = [
    {
        "inputs": [{"internalType": "string", "name": "_cropType", "type": "string"}],
        "name": "createBatch",
        "outputs": [{"internalType": "uint256", "name": "", "type": "uint256"}],
        "stateMutability": "nonpayable",
        "type": "function"
    },
    {
        "inputs": [
            {"internalType": "uint256", "name": "_batchId", "type": "uint256"},
            {"internalType": "address", "name": "_to", "type": "address"}
        ],
        "name": "transferBatch",
        "outputs": [],
        "stateMutability": "nonpayable",
        "type": "function"
    },
    {
        "inputs": [
            {"internalType": "uint256", "name": "_batchId", "type": "uint256"},
            {"internalType": "uint256", "name": "_dataHash", "type": "uint256"}
        ],
        "name": "anchorSensorData",
        "outputs": [],
        "stateMutability": "nonpayable",
        "type": "function"
    },
    {
        "inputs": [{"internalType": "uint256", "name": "_batchId", "type": "uint256"}],
        "name": "verifyBatch",
        "outputs": [],
        "stateMutability": "nonpayable",
        "type": "function"
    },
    {
        "inputs": [
            {"internalType": "address", "name": "user", "type": "address"},
            {"internalType": "bytes32", "name": "role", "type": "bytes32"}
        ],
        "name": "registerUser",
        "outputs": [],
        "stateMutability": "nonpayable",
        "type": "function"
    },
    {
        "inputs": [{"internalType": "uint256", "name": "_batchId", "type": "uint256"}],
        "name": "getBatchValue",
        "outputs": [
            {"internalType": "uint256", "name": "id", "type": "uint256"},
            {"internalType": "string", "name": "cropType", "type": "string"},
            {"internalType": "address", "name": "currentHandler", "type": "address"},
            {"internalType": "uint256", "name": "timestamp", "type": "uint256"},
            {"internalType": "bool", "name": "isVerified", "type": "bool"}
        ],
        "stateMutability": "view",
        "type": "function"
    },
    {
        "anonymous": False,
        "inputs": [
            {"indexed": True, "internalType": "uint256", "name": "batchId", "type": "uint256"},
            {"indexed": True, "internalType": "address", "name": "creator", "type": "address"},
            {"indexed": False, "internalType": "string", "name": "cropType", "type": "string"}
        ],
        "name": "BatchCreated",
        "type": "event"
    },
]

CERTIFICATION_ABI = [
    {
        "inputs": [
            {"internalType": "address", "name": "_to", "type": "address"},
            {"internalType": "string", "name": "_certType", "type": "string"},
            {"internalType": "string", "name": "_metadataHash", "type": "string"},
            {"internalType": "uint256", "name": "_batchId", "type": "uint256"},
            {"internalType": "uint256", "name": "_validDays", "type": "uint256"}
        ],
        "name": "issueCertificate",
        "outputs": [{"internalType": "uint256", "name": "", "type": "uint256"}],
        "stateMutability": "nonpayable",
        "type": "function"
    },
    {
        "inputs": [{"internalType": "uint256", "name": "_certId", "type": "uint256"}],
        "name": "verifyCertificate",
        "outputs": [
            {"internalType": "bool", "name": "isValid", "type": "bool"},
            {"internalType": "string", "name": "certType", "type": "string"},
            {"internalType": "address", "name": "issuedTo", "type": "address"},
            {"internalType": "uint256", "name": "batchId", "type": "uint256"},
            {"internalType": "uint256", "name": "expiresAt", "type": "uint256"}
        ],
        "stateMutability": "view",
        "type": "function"
    },
]

# Contract instances (set after deployment)
crop_contract = None
cert_contract = None

# Store contract addresses
contract_addresses = {
    "CropSupplyChain": os.environ.get("CROP_CONTRACT_ADDRESS"),
    "Certification": os.environ.get("CERT_CONTRACT_ADDRESS"),
}


# ── Pydantic Schemas ───────────────────────────────────────────────────────

class DeployResponse(BaseModel):
    crop_supply_chain: str
    certification: str
    deployer: str

class AnchorBatchRequest(BaseModel):
    batch_id: int
    crop_type: str

class AnchorSensorRequest(BaseModel):
    batch_id: int
    data_hash: str  # hex string of data hash

class TransferRequest(BaseModel):
    batch_id: int
    to_address: str

class IssueCertRequest(BaseModel):
    to_address: str
    cert_type: str
    metadata_hash: str
    batch_id: int = 0
    valid_days: int = 365

class TxResponse(BaseModel):
    tx_hash: str
    status: str
    block_number: Optional[int] = None


# ── Helpers ────────────────────────────────────────────────────────────────

def send_tx(contract_func):
    """Build, sign, and send a transaction."""
    try:
        tx = contract_func.build_transaction({
            "from": account.address,
            "nonce": w3.eth.get_transaction_count(account.address),
            "gas": 500000,
            "gasPrice": w3.eth.gas_price,
        })
        signed = w3.eth.account.sign_transaction(tx, DEPLOYER_PRIVATE_KEY)
        tx_hash = w3.eth.send_raw_transaction(signed.raw_transaction)
        receipt = w3.eth.wait_for_transaction_receipt(tx_hash, timeout=30)
        return {
            "tx_hash": receipt.transactionHash.hex(),
            "status": "success" if receipt.status == 1 else "failed",
            "block_number": receipt.blockNumber,
        }
    except Exception as e:
        logger.error(f"Transaction failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


def data_to_uint256_hash(data: str) -> int:
    """Convert a hex data hash to uint256 for on-chain anchoring."""
    h = hashlib.sha256(data.encode()).hexdigest()
    return int(h[:64], 16)


# ── API Routes ─────────────────────────────────────────────────────────────

@app.get("/status")
def get_status():
    connected = w3.is_connected()
    block = w3.eth.block_number if connected else None
    return {
        "connected": connected,
        "blockchain_url": BLOCKCHAIN_URL,
        "latest_block": block,
        "deployer": account.address,
        "contracts": contract_addresses,
    }


@app.post("/deploy", response_model=DeployResponse)
def deploy_contracts():
    """Deploy both contracts to the connected network. (Dev only)"""
    global crop_contract, cert_contract, contract_addresses

    if not w3.is_connected():
        raise HTTPException(status_code=503, detail="Not connected to blockchain")

    # We need full ABI + bytecode. For now, we'll check if already deployed.
    if contract_addresses.get("CropSupplyChain") and contract_addresses.get("Certification"):
        crop_contract = w3.eth.contract(
            address=Web3.to_checksum_address(contract_addresses["CropSupplyChain"]),
            abi=CROP_SUPPLY_CHAIN_ABI,
        )
        cert_contract = w3.eth.contract(
            address=Web3.to_checksum_address(contract_addresses["Certification"]),
            abi=CERTIFICATION_ABI,
        )
        return DeployResponse(
            crop_supply_chain=contract_addresses["CropSupplyChain"],
            certification=contract_addresses["Certification"],
            deployer=account.address,
        )

    raise HTTPException(
        status_code=400,
        detail="Contracts not deployed. Run `npx hardhat run scripts/deploy.js --network localhost` from the blockchain directory, then set CROP_CONTRACT_ADDRESS and CERT_CONTRACT_ADDRESS env vars."
    )


@app.post("/connect")
def connect_contracts(crop_address: str, cert_address: str):
    """Connect to already-deployed contracts by address."""
    global crop_contract, cert_contract, contract_addresses

    crop_contract = w3.eth.contract(
        address=Web3.to_checksum_address(crop_address),
        abi=CROP_SUPPLY_CHAIN_ABI,
    )
    cert_contract = w3.eth.contract(
        address=Web3.to_checksum_address(cert_address),
        abi=CERTIFICATION_ABI,
    )

    contract_addresses["CropSupplyChain"] = crop_address
    contract_addresses["Certification"] = cert_address

    logger.info(f"Connected to contracts: CropSupplyChain={crop_address}, Certification={cert_address}")
    return {"status": "connected", "contracts": contract_addresses}


@app.post("/anchor/batch", response_model=TxResponse)
def anchor_batch(req: AnchorBatchRequest):
    """Create a batch on-chain."""
    if not crop_contract:
        raise HTTPException(status_code=400, detail="Contracts not connected. POST /connect first.")

    # Register deployer as FARMER first (idempotent)
    farmer_role = w3.keccak(text="FARMER_ROLE")
    try:
        send_tx(crop_contract.functions.registerUser(account.address, farmer_role))
    except Exception:
        pass  # Already registered

    result = send_tx(crop_contract.functions.createBatch(req.crop_type))
    return TxResponse(**result)


@app.post("/anchor/sensor-data", response_model=TxResponse)
def anchor_sensor_data(req: AnchorSensorRequest):
    """Anchor a sensor data hash on-chain for a batch."""
    if not crop_contract:
        raise HTTPException(status_code=400, detail="Contracts not connected.")

    data_hash = data_to_uint256_hash(req.data_hash)
    result = send_tx(crop_contract.functions.anchorSensorData(req.batch_id, data_hash))
    return TxResponse(**result)


@app.post("/anchor/transfer", response_model=TxResponse)
def transfer_batch(req: TransferRequest):
    """Transfer batch ownership on-chain."""
    if not crop_contract:
        raise HTTPException(status_code=400, detail="Contracts not connected.")

    to_addr = Web3.to_checksum_address(req.to_address)
    result = send_tx(crop_contract.functions.transferBatch(req.batch_id, to_addr))
    return TxResponse(**result)


@app.post("/anchor/verify", response_model=TxResponse)
def verify_batch(batch_id: int):
    """Mark a batch as verified on-chain."""
    if not crop_contract:
        raise HTTPException(status_code=400, detail="Contracts not connected.")

    result = send_tx(crop_contract.functions.verifyBatch(batch_id))
    return TxResponse(**result)


@app.get("/batch/{batch_id}")
def get_on_chain_batch(batch_id: int):
    """Read batch data from the blockchain."""
    if not crop_contract:
        raise HTTPException(status_code=400, detail="Contracts not connected.")

    try:
        result = crop_contract.functions.getBatchValue(batch_id).call()
        return {
            "id": result[0],
            "crop_type": result[1],
            "current_handler": result[2],
            "timestamp": result[3],
            "is_verified": result[4],
        }
    except Exception as e:
        raise HTTPException(status_code=404, detail=str(e))


@app.post("/certificate/issue", response_model=TxResponse)
def issue_certificate(req: IssueCertRequest):
    """Issue a certificate on-chain."""
    if not cert_contract:
        raise HTTPException(status_code=400, detail="Contracts not connected.")

    to_addr = Web3.to_checksum_address(req.to_address)
    result = send_tx(
        cert_contract.functions.issueCertificate(
            to_addr, req.cert_type, req.metadata_hash, req.batch_id, req.valid_days
        )
    )
    return TxResponse(**result)


@app.get("/certificate/{cert_id}")
def verify_certificate(cert_id: int):
    """Verify a certificate on-chain."""
    if not cert_contract:
        raise HTTPException(status_code=400, detail="Contracts not connected.")

    try:
        result = cert_contract.functions.verifyCertificate(cert_id).call()
        return {
            "is_valid": result[0],
            "cert_type": result[1],
            "issued_to": result[2],
            "batch_id": result[3],
            "expires_at": result[4],
        }
    except Exception as e:
        raise HTTPException(status_code=404, detail=str(e))
