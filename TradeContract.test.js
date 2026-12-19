const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("TradeContract", function () {
let TradeContract;
let contract;
let seller;
let buyer;
let courier;
let attacker;

const productName = "Laptop";
const price = ethers.parseEther("1");

beforeEach(async function () {
[seller, buyer, courier, attacker] = await ethers.getSigners();
TradeContract = await ethers.getContractFactory("TradeContract" );

contract = await TradeContract.deploy(productName, price);
await contract.waitForDeployment(); });

it("should create an order correctly", async function () {
expect(await contract.productName()).to.equal(productName);
expect(await contract.priceWei()).to.equal(price);
expect(await contract.seller()).to.equal(seller.address);
expect(await contract.state()).to.equal(0);});

it("should complete the full trading process", async function () {
await contract
.connect(buyer)
.purchase({value: price });
expect(await contract.buyer()).to.equal(buyer.address);
expect(await contract.state()).to.equal(1);

await contract
.connect(seller)
.confirmOrder();
expect(await contract.state()).to.equal(2);

await contract
.connect(seller)
.assignCourier(courier.address);
expect(await contract.courier()).to.equal(courier.address);

await contract
.connect(courier)
.markDelivered();
expect(await contract.state()).to.equal(3);

await contract
.connect(buyer)
.confirmReceived();
expect(await contract.state()).to.equal(4);

await contract
.connect(seller)
.withdrawPayment();
expect(await contract.state()).to.equal(5);
expect(await contract.paymentReleased()).to.equal(true);
expect(await ethers.provider.getBalance(await contract.getAddress())).to.equal(0); });

it("should reject incorrect payment amount", async function () {
const wrongPrice = ethers.parseEther("0.5");
await expect(contract
.connect(buyer)
.purchase({value: wrongPrice})).to.be.revertedWith("Incorrect payment amount"); });

it("should reject order confirmation from non-seller", async function () {
await contract
.connect(buyer)
.purchase({ value: price });

await expect(contract
.connect(buyer)
.confirmOrder()).to.be.revertedWith("Only seller can confirm order");
expect(await contract.state()).to.equal(1);});

it("should reject delivery confirmation from non-courier", async function () {
await contract
.connect(buyer)
.purchase({value: price});

await contract
.connect(seller)
.confirmOrder();

await contract
.connect(seller)
.assignCourier(courier.address);

await expect(contract
.connect(attacker)
.markDelivered()).to.be.revertedWith("Only courier can mark delivery"); });

it("should allow buyer to cancel purchased order", async function () {
await contract
.connect(buyer)
.purchase({value: price});
expect(await ethers.provider.getBalance(await contract.getAddress())).to.equal(price);

await contract
.connect(buyer)
.cancelOrder();
expect(await contract.state()).to.equal(6);
expect(await ethers.provider.getBalance(await contract.getAddress())).to.equal(0); });

it("should not allow cancellation after seller confirmation", async function () {
await contract
.connect(buyer)
.purchase({value: price});

await contract
.connect(seller)
.confirmOrder();

await expect(contract
.connect(buyer)
.cancelOrder()).to.be.revertedWith("Order cannot be cancelled now"); });

it("should not allow seller to withdraw payment twice", async function () {

await contract
.connect(buyer)
.purchase({value: price});

await contract
.connect(seller)
.confirmOrder();

await contract
.connect(seller)
.assignCourier(courier.address);

await contract
.connect(courier)
.markDelivered();

await contract
.connect(buyer)
.confirmReceived();

await contract
.connect(seller)
.withdrawPayment();

await expect(contract
.connect(seller)
.withdrawPayment()).to.be.revertedWith("Payment has already been released");});
});