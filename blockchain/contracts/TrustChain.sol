// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

/**
 * @title TrustChain - Transparent Donation Smart Contract
 * @dev Records all donations immutably on Ethereum Sepolia testnet
 */
contract TrustChain {
    address public owner;
    uint256 public totalDonationCount;
    uint256 public totalAmountRecorded;

    struct DonationRecord {
        string donorId;
        string ngoId;
        uint256 amount;
        uint256 timestamp;
        string category;
        bool exists;
    }

    struct NGORecord {
        string ngoId;
        string name;
        uint256 totalReceived;
        bool isVerified;
        bool exists;
    }

    mapping(bytes32 => DonationRecord) public donations;
    mapping(string => NGORecord) public ngos;
    bytes32[] public donationIds;

    event DonationRecorded(
        bytes32 indexed donationHash,
        string donorId,
        string ngoId,
        uint256 amount,
        uint256 timestamp,
        string category
    );

    event NGOVerified(string ngoId, string name, uint256 timestamp);

    modifier onlyOwner() {
        require(msg.sender == owner, "TrustChain: caller is not owner");
        _;
    }

    constructor() {
        owner = msg.sender;
    }

    function recordDonation(
        string memory _donorId,
        string memory _ngoId,
        uint256 _amount,
        uint256 _timestamp
    ) external returns (bytes32) {
        require(bytes(_donorId).length > 0, "Invalid donor ID");
        require(bytes(_ngoId).length > 0, "Invalid NGO ID");
        require(_amount > 0, "Amount must be positive");

        bytes32 donationHash = keccak256(
            abi.encodePacked(_donorId, _ngoId, _amount, _timestamp, block.number, totalDonationCount)
        );

        donations[donationHash] = DonationRecord({
            donorId: _donorId,
            ngoId: _ngoId,
            amount: _amount,
            timestamp: _timestamp,
            category: "general",
            exists: true
        });

        donationIds.push(donationHash);
        totalDonationCount += 1;
        totalAmountRecorded += _amount;

        if (ngos[_ngoId].exists) {
            ngos[_ngoId].totalReceived += _amount;
        }

        emit DonationRecorded(donationHash, _donorId, _ngoId, _amount, _timestamp, "general");
        return donationHash;
    }

    function recordDonationWithCategory(
        string memory _donorId,
        string memory _ngoId,
        uint256 _amount,
        uint256 _timestamp,
        string memory _category
    ) external returns (bytes32) {
        require(bytes(_donorId).length > 0, "Invalid donor ID");
        require(_amount > 0, "Amount must be positive");

        bytes32 donationHash = keccak256(
            abi.encodePacked(_donorId, _ngoId, _amount, _timestamp, _category, block.number, totalDonationCount)
        );

        donations[donationHash] = DonationRecord({
            donorId: _donorId,
            ngoId: _ngoId,
            amount: _amount,
            timestamp: _timestamp,
            category: _category,
            exists: true
        });

        donationIds.push(donationHash);
        totalDonationCount += 1;
        totalAmountRecorded += _amount;

        emit DonationRecorded(donationHash, _donorId, _ngoId, _amount, _timestamp, _category);
        return donationHash;
    }

    function registerNGO(string memory _ngoId, string memory _name) external onlyOwner {
        ngos[_ngoId] = NGORecord({ ngoId: _ngoId, name: _name, totalReceived: 0, isVerified: true, exists: true });
        emit NGOVerified(_ngoId, _name, block.timestamp);
    }

    function getDonation(bytes32 _hash) external view returns (DonationRecord memory) {
        require(donations[_hash].exists, "Donation not found on chain");
        return donations[_hash];
    }

    function getNGOTotal(string memory _ngoId) external view returns (uint256) {
        return ngos[_ngoId].totalReceived;
    }

    function getDonationIdAtIndex(uint256 index) external view returns (bytes32) {
        require(index < donationIds.length, "Index out of bounds");
        return donationIds[index];
    }

    function getTotalDonations() external view returns (uint256) {
        return totalDonationCount;
    }

    function transferOwnership(address newOwner) external onlyOwner {
        require(newOwner != address(0), "Invalid address");
        owner = newOwner;
    }
}
