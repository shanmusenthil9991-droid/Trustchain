const { ethers } = require('ethers');
const fs = require('fs');
const path = require('path');

let provider, signer, contract;

const initBlockchain = () => {
  try {
    if (!process.env.SEPOLIA_RPC_URL || !process.env.PRIVATE_KEY || !process.env.CONTRACT_ADDRESS || process.env.PRIVATE_KEY.includes('YOUR_')) {
      console.log('Blockchain env vars not set — running in simulation mode');
      return false;
    }
    provider = new ethers.JsonRpcProvider(process.env.SEPOLIA_RPC_URL);
    signer = new ethers.Wallet(process.env.PRIVATE_KEY, provider);
    const abiPath = path.join(__dirname, '../../blockchain/artifacts/contracts/TrustChain.sol/TrustChain.json');
    if (!fs.existsSync(abiPath)) { console.log('ABI not found — simulation mode'); return false; }
    const artifact = JSON.parse(fs.readFileSync(abiPath));
    contract = new ethers.Contract(process.env.CONTRACT_ADDRESS, artifact.abi, signer);
    console.log('Blockchain connected to Sepolia');
    return true;
  } catch (err) {
    console.log('Blockchain init failed:', err.message, '— simulation mode');
    return false;
  }
};

const blockchainReady = initBlockchain();

exports.submitDonation = async (donorId, ngoId, amount) => {
  if (!blockchainReady || !contract) {
    // Simulation: generate fake tx hash
    const fakeTx = '0x' + Array.from({ length: 64 }, () => Math.floor(Math.random() * 16).toString(16)).join('');
    console.log(`[SIMULATION] Blockchain TX: ${fakeTx}`);
    return fakeTx;
  }
  try {
    const amountWei = ethers.parseEther((amount / 100000).toFixed(8).toString()); // Convert INR to ETH-like
    const tx = await contract.recordDonation(donorId, ngoId, amountWei, Math.floor(Date.now() / 1000));
    const receipt = await tx.wait();
    return receipt.hash;
  } catch (err) {
    throw new Error('Blockchain TX failed: ' + err.message);
  }
};

exports.getDonationFromChain = async (txHash) => {
  if (!blockchainReady || !provider) return null;
  try {
    const tx = await provider.getTransaction(txHash);
    return tx;
  } catch (err) {
    return null;
  }
};
