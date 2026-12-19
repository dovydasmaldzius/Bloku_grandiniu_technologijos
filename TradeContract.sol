pragma solidity ^0.8.24;

contract TradeContract {
enum OrderState {
Created,
Purchased,
Confirmed,
Delivered,
Received,
Completed,
Cancelled }

address payable public seller;
address public buyer;
address public courier;

string public productName;
uint256 public priceWei;

OrderState public state;

bool public paymentReleased;

event ProductListed(string productName, uint256 priceWei, address seller);
event OrderPurchased(address buyer, uint256 priceWei);
event OrderConfirmed(address seller);
event CourierAssigned(address courier);
event OrderDelivered(address courier);
event OrderReceived(address buyer);
event PaymentReleased(address seller, uint256 amount);
event OrderCancelled(address buyer, uint256 amount);

constructor(string memory _productName,uint256 _priceWei) {

require(bytes(_productName).length > 0, "Product name cannot be empty");
require(_priceWei > 0, "Price must be greater than zero");

seller = payable(msg.sender);
productName = _productName;
priceWei= _priceWei;
state = OrderState.Created;
emit ProductListed(productName, priceWei, seller); }

function purchase() external payable {

require(state == OrderState.Created, "Order is not available for purchase");
require(msg.sender != seller, "Seller cannot buy own product");
require(msg.value == priceWei, "Incorrect payment amount");

buyer = msg.sender;
state = OrderState.Purchased;
emit OrderPurchased(buyer, msg.value); }

function confirmOrder() external {
require(msg.sender == seller, "Only seller can confirm order");
require(state == OrderState.Purchased, "Order must be purchased");

state = OrderState.Confirmed;
emit OrderConfirmed(seller); }

function assignCourier(address _courier) external {
require(msg.sender == seller, "Only seller can assign courier");
require(state == OrderState.Confirmed, "Order must be confirmed");
require(_courier != address(0), "Courier address cannot be zero");
require(_courier != seller, "Seller cannot be courier");
require(_courier != buyer, "Buyer cannot be courier");

courier = _courier;
emit CourierAssigned(courier); }

function markDelivered() external {
require(msg.sender == courier, "Only courier can mark delivery");
require(state == OrderState.Confirmed, "Order must be confirmed");

state = OrderState.Delivered;
emit OrderDelivered(courier); }

function confirmReceived() external {
require(msg.sender == buyer, "Only buyer can confirm receipt");
require(state == OrderState.Delivered, "Order must be delivered");
state = OrderState.Received;
emit OrderReceived(buyer); }

function withdrawPayment() external {
require(msg.sender == seller, "Only seller can withdraw payment");
require(!paymentReleased, "Payment has already been released");
require(state == OrderState.Received, "Buyer must confirm receipt first");
require(address(this).balance >= priceWei, "Insufficient contract balance");

paymentReleased = true;
state = OrderState.Completed;

(bool success, ) = seller.call{value: priceWei}("");
require(success, "Payment transfer failed");
emit PaymentReleased(seller, priceWei); }

function cancelOrder() external {
require(msg.sender == buyer, "Only buyer can cancel order");
require(state == OrderState.Purchased, "Order cannot be cancelled now");
require(address(this).balance >= priceWei, "Insufficient contract balance");

state = OrderState.Cancelled;

(bool success, ) = payable(buyer).call{value: priceWei}("");
require(success, "Refund transfer failed");
emit OrderCancelled(buyer, priceWei); }

function getOrderInfo()
external view returns(
string memory, uint256, address, address, address, OrderState, bool) {
return (productName, priceWei, seller, buyer, courier, state, paymentReleased); } }