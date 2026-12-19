const fs = require("node:fs");
const path = require("node:path");
const hre = require("hardhat");
const { ethers } = hre;

const SEPOLIA_CHAIN_ID = 11155111n;
const DEFAULT_RPC_URL = "https://ethereum-sepolia-rpc.publicnode.com";

async function main() {
const rpcUrl = process.env.SEPOLIA_RPC_URL || DEFAULT_RPC_URL;
const privateKey = process.env.SEPOLIA_PRIVATE_KEY;

if (!privateKey) {
throw new Error("Set SEPOLIA_PRIVATE_KEY in the environment before deploying."); }

const priceEth = process.env.SEPOLIA_PRICE_ETH || "0.001";
const priceWei = ethers.parseEther(priceEth);
if (priceWei <= 0n) {
throw new Error("SEPOLIA_PRICE_ETH must be greater than zero."); }

const provider = new ethers.JsonRpcProvider(rpcUrl);
const network = await provider.getNetwork();
if (network.chainId !== SEPOLIA_CHAIN_ID) {
throw new Error(`Expected Sepolia chain ID 11155111, received ${network.chainId}.`); }

const wallet = new ethers.Wallet(privateKey, provider);
const balance = await provider.getBalance(wallet.address);
if (balance === 0n) {
throw new Error(`The deployment account ${wallet.address} has no Sepolia ETH for gas.`); }

const artifact = await hre.artifacts.readArtifact("TradeContract");
const factory = new ethers.ContractFactory(artifact.abi, artifact.bytecode, wallet);

console.log("Deploying TradeContract to Sepolia...");
console.log("Deployer:", wallet.address);
console.log("Deployer balance:", `${ethers.formatEther(balance)} Sepolia ETH`);
console.log("Product: Laptop");
console.log("Price:", `${priceEth} Sepolia ETH`);

const contract = await factory.deploy("Laptop", priceWei);
const deploymentTransaction = contract.deploymentTransaction();
if (!deploymentTransaction) {
throw new Error("Deployment transaction was not created."); }

console.log("Deployment transaction:", deploymentTransaction.hash);
const receipt = await deploymentTransaction.wait();
if (!receipt || receipt.status !== 1) {
throw new Error("Contract deployment was not successful."); }

const address = await contract.getAddress();
const result = {
network: "Sepolia",
chainId: Number(SEPOLIA_CHAIN_ID),
rpcUrl,
contractAddress: address,
deployer: wallet.address,
productName: "Laptop",
priceWei: priceWei.toString(),
priceEth,
deploymentTransaction: deploymentTransaction.hash,
deploymentBlock: receipt.blockNumber,
etherscanContractUrl: `https://sepolia.etherscan.io/address/${address}`,
etherscanTransactionUrl: `https://sepolia.etherscan.io/tx/${deploymentTransaction.hash}` };

fs.writeFileSync(path.join(__dirname, "sepolia-deployment.json"), `${JSON.stringify(result, null, 2)}\n`, "utf8");

console.log("");
console.log("Contract deployed:", address);
console.log("Contract:", result.etherscanContractUrl);
console.log("Deployment transaction:", result.etherscanTransactionUrl);
console.log("Deployment details saved to sepolia-deployment.json"); }

main().catch((error) => {
console.error(error);
process.exitCode = 1; });
