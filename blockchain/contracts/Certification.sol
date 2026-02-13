// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

/**
 * @title Certification
 * @dev Manages certificates for batches and users in the supply chain.
 *      Certificates can represent organic certification, fair trade, quality audit, etc.
 */
contract Certification {

    enum CertStatus { ACTIVE, REVOKED, EXPIRED }

    struct Certificate {
        uint256 id;
        address issuedTo;
        string certType;        // e.g. "organic", "fair_trade", "quality_audit"
        string metadataHash;    // IPFS hash or SHA256 of certificate PDF
        uint256 batchId;        // 0 if user-level certificate
        address issuedBy;
        uint256 issuedAt;
        uint256 expiresAt;
        CertStatus status;
    }

    mapping(uint256 => Certificate) public certificates;
    mapping(address => bool) public authorizedIssuers;
    uint256 public nextCertId;
    address public owner;

    event CertificateIssued(
        uint256 indexed certId,
        address indexed issuedTo,
        string certType,
        uint256 batchId
    );
    event CertificateRevoked(uint256 indexed certId, address indexed revokedBy);
    event IssuerAuthorized(address indexed issuer);
    event IssuerRevoked(address indexed issuer);

    modifier onlyOwner() {
        require(msg.sender == owner, "Only owner");
        _;
    }

    modifier onlyIssuer() {
        require(authorizedIssuers[msg.sender], "Not an authorized issuer");
        _;
    }

    constructor() {
        owner = msg.sender;
        authorizedIssuers[msg.sender] = true;
    }

    function authorizeIssuer(address _issuer) external onlyOwner {
        authorizedIssuers[_issuer] = true;
        emit IssuerAuthorized(_issuer);
    }

    function revokeIssuer(address _issuer) external onlyOwner {
        authorizedIssuers[_issuer] = false;
        emit IssuerRevoked(_issuer);
    }

    /**
     * @dev Issue a certificate to a user or batch
     * @param _to Address receiving the certificate
     * @param _certType Type of certification (e.g. "organic", "fair_trade")
     * @param _metadataHash IPFS hash or document hash
     * @param _batchId Batch ID (0 for user-level certs)
     * @param _validDays Number of days until expiry
     */
    function issueCertificate(
        address _to,
        string memory _certType,
        string memory _metadataHash,
        uint256 _batchId,
        uint256 _validDays
    ) external onlyIssuer returns (uint256) {
        uint256 certId = nextCertId++;

        certificates[certId] = Certificate({
            id: certId,
            issuedTo: _to,
            certType: _certType,
            metadataHash: _metadataHash,
            batchId: _batchId,
            issuedBy: msg.sender,
            issuedAt: block.timestamp,
            expiresAt: block.timestamp + (_validDays * 1 days),
            status: CertStatus.ACTIVE
        });

        emit CertificateIssued(certId, _to, _certType, _batchId);
        return certId;
    }

    function revokeCertificate(uint256 _certId) external onlyIssuer {
        require(certificates[_certId].issuedAt > 0, "Certificate does not exist");
        certificates[_certId].status = CertStatus.REVOKED;
        emit CertificateRevoked(_certId, msg.sender);
    }

    function verifyCertificate(uint256 _certId) external view returns (
        bool isValid,
        string memory certType,
        address issuedTo,
        uint256 batchId,
        uint256 expiresAt
    ) {
        Certificate memory cert = certificates[_certId];
        require(cert.issuedAt > 0, "Certificate does not exist");

        isValid = (
            cert.status == CertStatus.ACTIVE &&
            block.timestamp < cert.expiresAt
        );

        return (isValid, cert.certType, cert.issuedTo, cert.batchId, cert.expiresAt);
    }

    function getCertificate(uint256 _certId) external view returns (
        uint256 id,
        address issuedTo,
        string memory certType,
        string memory metadataHash,
        uint256 batchId,
        address issuedBy,
        uint256 issuedAt,
        uint256 expiresAt,
        CertStatus status
    ) {
        Certificate memory c = certificates[_certId];
        return (c.id, c.issuedTo, c.certType, c.metadataHash, c.batchId, c.issuedBy, c.issuedAt, c.expiresAt, c.status);
    }
}
