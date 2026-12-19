const EXPECTED_CHAIN_ID = 11155111n;
const STATE_NAMES = [
"Sukurta",
"Nupirkta",
"Patvirtinta",
"Pristatyta",
"Gauta",
"Užbaigta",
"Atšaukta" ];
const ZERO_ADDRESS = "0x0000000000000000000000000000000000000000";
const ARTIFACT_URL = "../artifacts/contracts/TradeContract.sol/TradeContract.json";
const STORAGE_KEY = "tradeSepoliaContractAddress";

const elements = {
connectButton: document.getElementById("connectButton"),
accountValue: document.getElementById("accountValue"),
networkValue: document.getElementById("networkValue"),
contractAddress: document.getElementById("contractAddress"),
loadContractButton: document.getElementById("loadContractButton"),
refreshButton: document.getElementById("refreshButton"),
notice: document.getElementById("notice"),
productValue: document.getElementById("productValue"),
priceValue: document.getElementById("priceValue"),
stateValue: document.getElementById("stateValue"),
balanceValue: document.getElementById("balanceValue"),
sellerValue: document.getElementById("sellerValue"),
buyerValue: document.getElementById("buyerValue"),
courierValue: document.getElementById("courierValue"),
releasedValue: document.getElementById("releasedValue"),
actions: document.getElementById("actions") };

let provider;
let signer;
let account;
let chainId;
let contract;
let order;
let artifact;
let transactionPending = false;

elements.contractAddress.value = localStorage.getItem(STORAGE_KEY) || "";

function showNotice(message, type) {
elements.notice.textContent = message;
elements.notice.className = type ? `notice ${type}` : "notice"; }

function shortAddress(address) {
if (!address || address === ZERO_ADDRESS) return "—";
return `${address.slice(0, 6)}…${address.slice(-4)}`; }

function sameAddress(first, second) {
return Boolean(first && second && first.toLowerCase() === second.toLowerCase()); }

function errorMessage(error) {
if (error && (error.code === 4001 || error.code === "ACTION_REJECTED")) {
return "Transakcija atšaukta piniginėje."; }
const reason = error && (error.shortMessage || (error.info && error.info.error && error.info.error.message) || error.reason || error.message);
if (reason && /user rejected|denied transaction|request rejected/i.test(reason)) {
return "Transakcija atšaukta piniginėje."; }
if (reason && /Only seller can confirm order|Only seller can assign courier/i.test(reason)) {
return "Šį veiksmą gali atlikti tik pardavėjas."; }
if (reason && /Only courier can mark delivery/i.test(reason)) {
return "Pristatymą gali pažymėti tik paskirtas kurjeris."; }
if (reason && /Only buyer can/i.test(reason)) {
return "Šį veiksmą gali atlikti tik pirkėjas."; }
if (reason && /Order cannot be cancelled now/i.test(reason)) {
return "Užsakymą galima atšaukti tik iki pardavėjo patvirtinimo."; }
if (reason && /Incorrect payment amount/i.test(reason)) {
return "Mokėjimo suma turi tiksliai sutapti su prekės kaina."; }
if (reason && /Order must|Order is not available|Buyer must confirm/i.test(reason)) {
return "Veiksmas negalimas esamoje užsakymo būsenoje."; }
return reason || "Įvyko nežinoma klaida."; }

function updateConnectionDisplay() {
elements.accountValue.textContent = account || "Neprisijungta";
elements.networkValue.textContent = chainId === undefined ? "Nežinomas" : chainId === EXPECTED_CHAIN_ID
? "Sepolia (Chain ID: 11155111)": `Netinkamas tinklas (Chain ID: ${chainId})`;
elements.networkValue.classList.toggle("network-error", chainId !== undefined && chainId !== EXPECTED_CHAIN_ID);
elements.connectButton.textContent = account? `Prijungta: ${shortAddress(account)}`: "Prijungti piniginę"; }

function clearOrderDisplay() {
for (const id of [
"productValue",
"priceValue",
"stateValue",
"balanceValue",
"sellerValue",
"buyerValue",
"courierValue",
"releasedValue"]) {
document.getElementById(id).textContent = "—"; }
order = undefined;
renderActions(); }

function makeAction(title, description, label, action, inputOptions) {
const row = document.createElement("div");
row.className = "action-row";

const copy = document.createElement("div");
copy.className = "action-copy";
const heading = document.createElement("strong");
heading.textContent = title;
const detail = document.createElement("span");
detail.textContent = description;
copy.append(heading, detail);
row.append(copy);

let input;
if (inputOptions) {
input = document.createElement("input");
input.type = "text";
input.placeholder = inputOptions.placeholder;
input.setAttribute("aria-label", inputOptions.label);
row.append(input); }

const button = document.createElement("button");
button.className = "button button-primary";
button.textContent = label;
button.disabled = transactionPending || chainId !== EXPECTED_CHAIN_ID;
button.addEventListener("click", async () => {
try {
await action(input ? input.value.trim() : undefined); } 
catch (error) {
showNotice(errorMessage(error), "error"); } });
row.append(button);
elements.actions.append(row); }

function renderActions() {
elements.actions.replaceChildren();

if (!contract || !order || !account) {
const text = document.createElement("p");
text.className = "muted";
text.textContent = "Prisijunkite ir įkelkite Sepolia sutartį, kad matytumėte veiksmus.";
elements.actions.append(text);
return; }

if (chainId !== EXPECTED_CHAIN_ID) {
const text = document.createElement("p");
text.className = "muted";
text.textContent = "Veiksmai išjungti: piniginėje pasirinkite Sepolia (Chain ID 11155111).";
elements.actions.append(text);
return; }

let available = 0;
if (order.state === 0 && !sameAddress(account, order.seller)) {
makeAction("Pirkti prekę", `Bus sumokėta tiksli kaina: ${ethers.formatEther(order.priceWei)} Sepolia ETH.`, "Pirkti",
() => sendTransaction(() => contract.purchase({ value: order.priceWei })));
available++; }

if (order.state === 1 && sameAddress(account, order.seller)) {
makeAction(
"Patvirtinti užsakymą",
"Patvirtinus pirkėjas nebegalės atšaukti užsakymo.",
"Patvirtinti",
() => sendTransaction(() => contract.confirmOrder()));
available++; }

if (order.state === 2 && sameAddress(account, order.seller)) {
makeAction(
"Paskirti kurjerį",
"Įveskite kurjerio Sepolia paskyros adresą.",
"Paskirti",
(address) => {

if (!ethers.isAddress(address)) throw new Error("Įveskite galiojantį Ethereum adresą.");
return sendTransaction(() => contract.assignCourier(address)); }, { 
label: "Kurjerio adresas", placeholder: "0x kurjerio adresas" });
available++; }

if (order.state === 2 && sameAddress(account, order.courier)) {
makeAction(
"Pažymėti kaip pristatytą",
"Veiksmas galimas tik paskirtam kurjeriui.",
"Pažymėti pristatymą",
() => sendTransaction(() => contract.markDelivered()));
available++; }

if (order.state === 3 && sameAddress(account, order.buyer)) {
makeAction(
"Patvirtinti gavimą",
"Patvirtinus gavimą pardavėjui bus galima atsiimti mokėjimą.",
"Patvirtinti gavimą",
() => sendTransaction(() => contract.confirmReceived()));
available++; }

if (order.state === 4 && sameAddress(account, order.seller)) {
makeAction(
"Atsiimti mokėjimą",
"Mokėjimas bus pervestas pardavėjui.",
"Atsiimti",
() => sendTransaction(() => contract.withdrawPayment()));
available++; }

if (order.state === 1 && sameAddress(account, order.buyer)) {
makeAction(
"Atšaukti užsakymą",
"Užsakymas atšaukiamas, o įmokėta suma grąžinama pirkėjui.",
"Atšaukti ir susigrąžinti",
() => sendTransaction(() => contract.cancelOrder()));
available++; }

if (available === 0) {
const text = document.createElement("p");
text.className = "muted";
text.textContent = order.state === 5 || order.state === 6
? "Šis užsakymas jau užbaigtas arba atšauktas." : "Šiai paskyrai šioje būsenoje veiksmų nėra.";
elements.actions.append(text); } }



async function loadOrder() {
if (!contract || !provider) throw new Error("Pirmiausia įkelkite sutartį ir prisijunkite prie piniginės.");
const address = await contract.getAddress();
const [seller, buyer, courier, productName, priceWei, state, paymentReleased, balance] =
await Promise.all([
contract.seller(),
contract.buyer(),
contract.courier(),
contract.productName(),
contract.priceWei(),
contract.state(),
contract.paymentReleased(),
provider.getBalance(address) ]);

order = {
seller,
buyer,
courier,
productName,
priceWei,
state: Number(state),
paymentReleased };

elements.productValue.textContent = productName;
elements.priceValue.textContent = `${ethers.formatEther(priceWei)} Sepolia ETH (${priceWei.toString()} wei)`;
elements.stateValue.textContent = STATE_NAMES[order.state] || `Nežinoma (${order.state})`;
elements.balanceValue.textContent = `${ethers.formatEther(balance)} Sepolia ETH`;
elements.sellerValue.textContent = shortAddress(seller);
elements.buyerValue.textContent = shortAddress(buyer);
elements.courierValue.textContent = shortAddress(courier);
elements.releasedValue.textContent = paymentReleased ? "Taip" : "Ne";
renderActions(); }

async function sendTransaction(createTransaction) {
if (!signer || !contract) throw new Error("Prijunkite piniginę ir įkelkite sutartį.");
if (chainId !== EXPECTED_CHAIN_ID) throw new Error("Pasirinkite Sepolia tinklą (Chain ID 11155111).");

transactionPending = true;
renderActions();
showNotice("Laukiama piniginės patvirtinimo…");
try {
const transaction = await createTransaction();
showNotice(`Transakcija pateikta. Laukiama patvirtinimo… (${transaction.hash})`, "warning");
const receipt = await transaction.wait();
if (!receipt || receipt.status !== 1) throw new Error("Transakcija nepavyko.");
showNotice("Transakcija patvirtinta. Atnaujinami sutarties duomenys.");
await loadOrder();
showNotice(`Transakcija patvirtinta. Etherscan: https://sepolia.etherscan.io/tx/${transaction.hash}`); }
catch (error) {
showNotice(errorMessage(error), "error");
throw error; } 
finally {
transactionPending = false;
renderActions(); } }



async function connectWallet(requestAccounts) {
if (!window.ethereum) {
showNotice("Nerasta Ethereum piniginė. Įjunkite Rabby arba kitą suderinamą piniginę.", "error");
return; }
try {
provider = new ethers.BrowserProvider(window.ethereum);
const accounts = requestAccounts
? await provider.send("eth_requestAccounts", []) : await provider.send("eth_accounts", []);
account = accounts[0];
chainId = BigInt((await provider.getNetwork()).chainId);
signer = account ? await provider.getSigner(account) : undefined;
updateConnectionDisplay();
if (contract && signer) {
contract = contract.connect(signer);
await loadOrder(); } 
else {
renderActions(); }
if (chainId !== EXPECTED_CHAIN_ID) {
showNotice("Pasirinkite Sepolia tinklą piniginėje (Chain ID 11155111).", "warning"); } 
else if (account) {
showNotice("Piniginė prijungta prie Sepolia."); } } 
catch (error) {
showNotice(errorMessage(error), "error"); } }



async function loadContract() {
const address = elements.contractAddress.value.trim();
if (!ethers.isAddress(address)) {
showNotice("Įveskite galiojantį Sepolia sutarties adresą.", "error");
return; }
if (!provider) {
showNotice("Pirmiausia prisijunkite prie piniginės.", "warning");
return; }
if (chainId !== EXPECTED_CHAIN_ID) {
showNotice("Piniginėje pasirinkite Sepolia tinklą (Chain ID 11155111).", "warning");
return; }
try {
const readContract = new ethers.Contract(address, artifact.abi, provider);
await readContract.productName();
contract = signer ? readContract.connect(signer) : readContract;
localStorage.setItem(STORAGE_KEY, address);
elements.refreshButton.disabled = false;
await loadOrder();
showNotice("Sepolia sutartis įkelta."); } 
catch (error) {
contract = undefined;
elements.refreshButton.disabled = true;
clearOrderDisplay();
showNotice(`Nepavyko įkelti sutarties. Patikrinkite adresą ir Sepolia ryšį. ${errorMessage(error)}`, "error"); } }

elements.connectButton.addEventListener("click", () => connectWallet(true));
elements.loadContractButton.addEventListener("click", loadContract);
elements.refreshButton.addEventListener("click", async () => {
try {
await loadOrder();
showNotice("Užsakymo duomenys atnaujinti."); } 
catch (error) {
showNotice(errorMessage(error), "error"); } });

async function initialize() {
try {
const response = await fetch(ARTIFACT_URL);
if (!response.ok) throw new Error(`ABI artefakto užklausa nepavyko (${response.status}).`);
artifact = await response.json(); } 
catch (error) {
showNotice(`Nepavyko įkelti sutarties ABI. Pirmiausia paleiskite Hardhat compile. ${errorMessage(error)}`, "error");
elements.connectButton.disabled = true;
elements.loadContractButton.disabled = true;
return; }

if (window.ethereum) {
window.ethereum.on("accountsChanged", async (accounts) => {
account = accounts[0];
provider = new ethers.BrowserProvider(window.ethereum);
signer = account ? await provider.getSigner(account) : undefined;
chainId = BigInt((await provider.getNetwork()).chainId);
updateConnectionDisplay();
if (contract) {
const address = await contract.getAddress();
const readContract = new ethers.Contract(address, artifact.abi, provider);
contract = signer ? readContract.connect(signer) : readContract; }
if (contract && account) await loadOrder();
else renderActions();
showNotice(account ? "Piniginės paskyra pakeista." : "Piniginė atjungta."); });

window.ethereum.on("chainChanged", async () => {
provider = new ethers.BrowserProvider(window.ethereum);
chainId = BigInt((await provider.getNetwork()).chainId);
signer = account ? await provider.getSigner(account) : undefined;
updateConnectionDisplay();
if (contract) {
const address = await contract.getAddress();
const readContract = new ethers.Contract(address, artifact.abi, provider);
contract = signer ? readContract.connect(signer) : readContract;
try {
await loadOrder(); } 
catch (error) {
showNotice(errorMessage(error), "error"); } } 
else {
renderActions(); }
if (chainId !== EXPECTED_CHAIN_ID) {
showNotice("Pasirinkite Sepolia tinklą piniginėje (Chain ID 11155111).", "warning"); } 
else {
showNotice("Pasirinktas Sepolia tinklas."); } });

await connectWallet(false);
if (elements.contractAddress.value.trim() && chainId === EXPECTED_CHAIN_ID) {
await loadContract(); } } 
else {
updateConnectionDisplay();
showNotice("Nerasta Ethereum piniginė. Įjunkite Rabby arba kitą suderinamą piniginę.", "warning"); } }

initialize();
