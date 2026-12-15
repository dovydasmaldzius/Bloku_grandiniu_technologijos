const { ethers} = require("hardhat");

async function main() {
const [seller] = await ethers.getSigners();

console.log("Deploying contract...");
console.log("Seller:", seller.address);

const productName = "Laptop";
const priceWei = ethers.parseEther("1");
const TradeContract = await ethers.getContractFactory("TradeContract");
const contract = await TradeContract.deploy(productName, priceWei);

await contract.waitForDeployment();

console.log("");
console.log("TradeContract deployed!");
console.log("Contract address:", await contract.getAddress());
console.log("");
console.log("Product:", productName);
console.log("Price:", priceWei.toString(), "wei");
console.log("Seller:", seller.address); }

main()
.then(() => process.exit(0))
.catch((error) => {console.error(error);
process.exit(1); });