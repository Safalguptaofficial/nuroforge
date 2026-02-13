// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

contract CropSupplyChain {
    
    // Roles
    bytes32 public constant FARMER_ROLE = keccak256("FARMER_ROLE");
    bytes32 public constant TRANSPORTER_ROLE = keccak256("TRANSPORTER_ROLE");
    bytes32 public constant WAREHOUSE_ROLE = keccak256("WAREHOUSE_ROLE");
    bytes32 public constant BUYER_ROLE = keccak256("BUYER_ROLE");
    bytes32 public constant VERIFIER_ROLE = keccak256("VERIFIER_ROLE");

    struct Batch {
        uint256 id;
        string cropType;
        address currentHandler;
        uint256 timestamp;
        bool isVerified;
        uint256[] sensorDataHashes; // Stores hashes of sensor data summaries for integrity
        string[] certificates; // IPFS links or similar identifier for certificates
    }

    mapping(uint256 => Batch) public batches;
    mapping(address => bytes32) public userRoles;
    
    uint256 public nextBatchId;

    event BatchCreated(uint256 indexed batchId, address indexed creator, string cropType);
    event BatchTransfer(uint256 indexed batchId, address indexed from, address indexed to);
    event SensorDataAnchored(uint256 indexed batchId, uint256 dataHash);
    event BatchVerified(uint256 indexed batchId, address indexed verifier);

    modifier onlyRole(bytes32 role) {
        require(userRoles[msg.sender] == role, "Access denied: Incorrect role");
        _;
    }

    constructor() {
        // Deployer is Admin/Verifier initially
        userRoles[msg.sender] = VERIFIER_ROLE; 
    }

    function registerUser(address user, bytes32 role) external onlyRole(VERIFIER_ROLE) {
        userRoles[user] = role;
    }

    function createBatch(string memory _cropType) external onlyRole(FARMER_ROLE) returns (uint256) {
        uint256 startId = nextBatchId++;
        batches[startId] = Batch({
            id: startId,
            cropType: _cropType,
            currentHandler: msg.sender,
            timestamp: block.timestamp,
            isVerified: false,
            sensorDataHashes: new uint256[](0),
            certificates: new string[](0)
        });

        emit BatchCreated(startId, msg.sender, _cropType);
        return startId;
    }

    function transferBatch(uint256 _batchId, address _to) external {
        require(batches[_batchId].currentHandler == msg.sender, "You do not own this batch");
        require(userRoles[_to] != bytes32(0), "Recipient is not a registered user");
        
        batches[_batchId].currentHandler = _to;
        emit BatchTransfer(_batchId, msg.sender, _to);
    }

    function anchorSensorData(uint256 _batchId, uint256 _dataHash) external {
         // Only the current handler or the system (via a dedicated role) should be able to anchor data
         require(batches[_batchId].currentHandler == msg.sender || userRoles[msg.sender] == VERIFIER_ROLE, "Not authorized to anchor data");
         
         batches[_batchId].sensorDataHashes.push(_dataHash);
         emit SensorDataAnchored(_batchId, _dataHash);
    }

    function verifyBatch(uint256 _batchId) external onlyRole(VERIFIER_ROLE) {
        batches[_batchId].isVerified = true;
        emit BatchVerified(_batchId, msg.sender);
    }

    function getBatchValue(uint256 _batchId) external view returns (
        uint256 id, 
        string memory cropType, 
        address currentHandler, 
        uint256 timestamp, 
        bool isVerified
    ) {
        Batch memory b = batches[_batchId];
        return (b.id, b.cropType, b.currentHandler, b.timestamp, b.isVerified);
    }
}
