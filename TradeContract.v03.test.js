const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("TradeContract v0.3 review tests", function () {
  let contract;
  let seller;
  let buyer;
  let courier;
  let attacker;

  const productName = "Laptop";
  const price = ethers.parseEther("1");

  beforeEach(async function () {
    [seller, buyer, courier, attacker] = await ethers.getSigners();
    const TradeContract = await ethers.getContractFactory("TradeContract");
    contract = await TradeContract.deploy(productName, price);
    await contract.waitForDeployment();
  });

  it("prevents the seller from buying their own product", async function () {
    await expect(
      contract.connect(seller).purchase({ value: price })
    ).to.be.revertedWith("Seller cannot buy own product");

    expect(await contract.state()).to.equal(0);
    expect(await ethers.provider.getBalance(await contract.getAddress())).to.equal(0);
  });

  it("restricts courier assignment to the seller and rejects invalid couriers", async function () {
    await contract.connect(buyer).purchase({ value: price });
    await contract.connect(seller).confirmOrder();

    await expect(
      contract.connect(attacker).assignCourier(courier.address)
    ).to.be.revertedWith("Only seller can assign courier");
    await expect(
      contract.connect(seller).assignCourier(ethers.ZeroAddress)
    ).to.be.revertedWith("Courier address cannot be zero");
    await expect(
      contract.connect(seller).assignCourier(seller.address)
    ).to.be.revertedWith("Seller cannot be courier");
    await expect(
      contract.connect(seller).assignCourier(buyer.address)
    ).to.be.revertedWith("Buyer cannot be courier");

    expect(await contract.courier()).to.equal(ethers.ZeroAddress);
    expect(await contract.state()).to.equal(2);
  });

  it("rejects lifecycle actions before their required state", async function () {
    await expect(
      contract.connect(seller).confirmOrder()
    ).to.be.revertedWith("Order must be purchased");

    await contract.connect(buyer).purchase({ value: price });
    await contract.connect(seller).confirmOrder();
    await contract.connect(seller).assignCourier(courier.address);

    await expect(
      contract.connect(buyer).confirmReceived()
    ).to.be.revertedWith("Order must be delivered");
    await expect(
      contract.connect(seller).withdrawPayment()
    ).to.be.revertedWith("Buyer must confirm receipt first");

    expect(await contract.state()).to.equal(2);
    expect(await contract.paymentReleased()).to.equal(false);
    expect(await ethers.provider.getBalance(await contract.getAddress())).to.equal(price);
  });

  it("refunds the exact escrow amount when the buyer cancels", async function () {
    await contract.connect(buyer).purchase({ value: price });
    const buyerBalanceBefore = await ethers.provider.getBalance(buyer.address);

    const tx = await contract.connect(buyer).cancelOrder();
    const receipt = await tx.wait();
    const buyerBalanceAfter = await ethers.provider.getBalance(buyer.address);
    const gasCost = receipt.gasUsed * receipt.gasPrice;

    expect(buyerBalanceAfter).to.equal(buyerBalanceBefore + price - gasCost);
    await expect(tx).to.emit(contract, "OrderCancelled").withArgs(buyer.address, price);
    expect(await contract.state()).to.equal(6);
    expect(await ethers.provider.getBalance(await contract.getAddress())).to.equal(0);
  });

  it("pays the seller the exact escrow amount after confirmed receipt", async function () {
    await contract.connect(buyer).purchase({ value: price });
    await contract.connect(seller).confirmOrder();
    await contract.connect(seller).assignCourier(courier.address);
    await contract.connect(courier).markDelivered();
    await contract.connect(buyer).confirmReceived();

    const sellerBalanceBefore = await ethers.provider.getBalance(seller.address);
    const tx = await contract.connect(seller).withdrawPayment();
    const receipt = await tx.wait();
    const sellerBalanceAfter = await ethers.provider.getBalance(seller.address);
    const gasCost = receipt.gasUsed * receipt.gasPrice;

    expect(sellerBalanceAfter).to.equal(sellerBalanceBefore + price - gasCost);
    await expect(tx).to.emit(contract, "PaymentReleased").withArgs(seller.address, price);
    expect(await contract.state()).to.equal(5);
    expect(await contract.paymentReleased()).to.equal(true);
    expect(await ethers.provider.getBalance(await contract.getAddress())).to.equal(0);
  });
});
