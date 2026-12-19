const EXPECTED_CHAIN_ID = 31337n;
const STATE_NAMES = [
"Sukurta",
"Nupirkta",
"Patvirtinta",
"Pristatyta",
"Gauta",
"Užbaigta",
"Atšaukta" ];

const ZERO_ADDRESS = "0x0000000000000000000000000000000000000000";
const CONTRACT_ABI = [
"function seller() view returns (address)",
"function buyer() view returns (address)",
"function courier() view returns (address)",
"function productName() view returns (string)",
"function priceWei() view returns (uint256)",
"function state() view returns (uint8)",
"function paymentReleased() view returns (bool)",
"function purchase() payable",
"function confirmOrder()",
"function assignCourier(address _courier)",
"function markDelivered()",
"function confirmReceived()",
"function withdrawPayment()",
"function cancelOrder()" ];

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
actions: document.getElementById("actions"),
workflow: document.getElementById("workflow"),
workflowStatus: document.getElementById("workflowStatus") };

let provider;
let signer;
let account;
let chainId;
let contract;
let order;
let transactionPending = false;

const savedAddress = localStorage.getItem("tradeContractAddress");
if (savedAddress) {
elements.contractAddress.value = savedAddress; }

function showNotice(message, type) {
elements.notice.textContent = message;
elements.notice.className = type ? `notice ${type}` : "notice"; }

function shortAddress(address) {
if (!address || address === ZERO_ADDRESS) return "—";
return `${address.slice(0, 6)}…${address.slice(-4)}`; }

function sameAddress(first, second) {
return Boolean(first && second && first.toLowerCase() === second.toLowerCase()); }

function networkLabel() {
if (chainId === undefined) return "Nežinomas";
const suffix = `Chain ID: ${chainId.toString()}`;
return chainId === EXPECTED_CHAIN_ID ? `Hardhat vietinis (${suffix})` : `Netinkamas tinklas (${suffix})`; }

function updateConnectionDisplay() {
elements.accountValue.textContent = account || "Neprisijungta";
elements.networkValue.textContent = networkLabel();
elements.networkValue.classList.toggle("network-error", chainId !== undefined && chainId !== EXPECTED_CHAIN_ID);
elements.connectButton.textContent = account
? `Prijungta: ${shortAddress(account)}`: "Prisijungti su Rabby"; }

function errorMessage(error) {
if (error && (error.code === 4001 || error.code === "ACTION_REJECTED")) {
return "Veiksmas atšauktas piniginėje."; }
const reason = error && (
error.shortMessage || (error.info && error.info.error && error.info.error.message) || error.reason || error.message);
if (reason && /user rejected|denied transaction|request rejected/i.test(reason)) {
return "Veiksmas atšauktas piniginėje."; }
if (reason && /Only seller can confirm order/i.test(reason)) {
return "Šį veiksmą gali atlikti tik pardavėjas."; }
if (reason && /Only seller can assign courier/i.test(reason)) {
return "Kurjerį gali paskirti tik pardavėjas."; }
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

function updateWorkflow(state) {
const cancelled = state === 6;
elements.workflow.classList.toggle("is-cancelled", cancelled);

for (const step of elements.workflow.querySelectorAll(".workflow-step")) {
const index = Number(step.dataset.step);
const complete = state === 5 || (!cancelled && state !== undefined && index < state) || (cancelled && index <= 1);
const current = !cancelled && state === index;
step.classList.toggle("is-complete", complete);
step.classList.toggle("is-current", current);
if (current) step.setAttribute("aria-current", "step");
else step.removeAttribute("aria-current"); }

if (state === undefined) {
elements.workflowStatus.textContent = "Įkelkite sutartį, kad matytumėte eigą.";
} else if (cancelled) {
elements.workflowStatus.textContent = "Atšaukta · įmoka grąžinta pirkėjui.";
} else if (state === 5) {
elements.workflowStatus.textContent = "Užsakymas sėkmingai užbaigtas.";
} else {
elements.workflowStatus.textContent = `Žingsnis ${state + 1} iš 6 · ${STATE_NAMES[state]}.`; } }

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
updateWorkflow(undefined);
renderActions(); }

function makeAction(title, description, label, action, options) {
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
if (options && options.input) {
input = document.createElement("input");
input.type = options.input.type || "text";
input.placeholder = options.input.placeholder;
input.setAttribute("aria-label", options.input.label);
if (options.input.type === "number") {
input.min = "0";
input.step = "any"; }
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
text.textContent = "Prisijunkite ir įkelkite sutartį, kad matytumėte galimus veiksmus.";
elements.actions.append(text);
return; }

if (chainId !== EXPECTED_CHAIN_ID) {
const text = document.createElement("p");
text.className = "muted";
text.textContent = "Veiksmai išjungti: Rabby pasirinkite vietinį Hardhat tinklą (chain ID 31337).";
elements.actions.append(text);
return; }
let available = 0;

if (order.state === 0 && !sameAddress(account, order.seller)) {
makeAction("Pirkti prekę", `Bus sumokėta tiksli kaina: ${ethers.formatEther(order.priceWei)} ETH.`, "Pirkti",
() => sendTransaction(() => contract.purchase({ value: order.priceWei })));
available++; }

if (order.state === 1 && sameAddress(account, order.seller)) {
makeAction("Patvirtinti užsakymą", "Patvirtinus pirkėjas nebegalės atšaukti užsakymo.", "Patvirtinti",
() => sendTransaction(() => contract.confirmOrder()) );
available++; }

if (order.state === 2 && sameAddress(account, order.seller)) {
makeAction("Paskirti kurjerį", "Įveskite kurjerio Ethereum adresą.", "Paskirti",
(address) => {

if (!ethers.isAddress(address)) throw new Error("Įveskite galiojantį Ethereum adresą.");
return sendTransaction(() => contract.assignCourier(address)); }, { 
input: { label: "Kurjerio adresas", placeholder: "0x kurjerio adresas" } } );
available++; }

if (order.state === 2 && sameAddress(account, order.courier)) {
makeAction("Pažymėti kaip pristatytą", "Veiksmas galimas tik paskirtam kurjeriui.", "Pažymėti pristatymą",
() => sendTransaction(() => contract.markDelivered()) );
available++; }

if (order.state === 3 && sameAddress(account, order.buyer)) {
makeAction("Patvirtinti gavimą", "Patvirtinus gavimą pardavėjui bus galima atsiimti mokėjimą.", "Patvirtinti gavimą",
() => sendTransaction(() => contract.confirmReceived()) );
available++; }

if (order.state === 4 && sameAddress(account, order.seller)) {
makeAction("Atsiimti mokėjimą", "Mokėjimas bus pervestas pardavėjui; pakartotinai išmokėti negalima.", "Atsiimti",
() => sendTransaction(() => contract.withdrawPayment()) );
available++; }

if (order.state === 1 && sameAddress(account, order.buyer)) {
makeAction("Atšaukti užsakymą", "Užsakymas atšaukiamas, o įmokėta suma grąžinama pirkėjui.", "Atšaukti ir susigrąžinti",
() => sendTransaction(() => contract.cancelOrder()) );
available++; }

if (available === 0) {
const text = document.createElement("p");
text.className = "muted";
text.textContent = order.state === 5 || order.state === 6
? "Šis užsakymas jau užbaigtas arba atšauktas." : "Šiai paskyrai šioje būsenoje veiksmų nėra.";
elements.actions.append(text); } }

async function loadOrder() {
if (!contract) {showNotice("Pirmiausia įveskite įdiegtos sutarties adresą.", "warning");
return; }
if (!provider) {
showNotice("Pirmiausia prisijunkite prie Rabby.", "warning");
return; }

const [seller, buyer, courier, productName, priceWei, state, paymentReleased, balance] =
await Promise.all([
contract.seller(),
contract.buyer(),
contract.courier(),
contract.productName(),
contract.priceWei(),
contract.state(),
contract.paymentReleased(),
provider.getBalance(await contract.getAddress()) ]);
order = {
seller,
buyer,
courier,
productName,
priceWei,
state: Number(state),
paymentReleased };

updateWorkflow(order.state);
elements.productValue.textContent = productName;
elements.priceValue.textContent = `${ethers.formatEther(priceWei)} ETH (${priceWei.toString()} wei)`;
elements.stateValue.textContent = STATE_NAMES[order.state] || `Nežinoma (${order.state})`;
elements.balanceValue.textContent = `${ethers.formatEther(balance)} ETH`;
elements.sellerValue.textContent = shortAddress(seller);
elements.buyerValue.textContent = shortAddress(buyer);
elements.courierValue.textContent = shortAddress(courier);
elements.releasedValue.textContent = paymentReleased ? "Taip" : "Ne";
renderActions(); }

async function sendTransaction(createTransaction) {
if (!signer || !contract) throw new Error("Prisijunkite prie piniginės ir įkelkite sutartį.");
if (chainId !== EXPECTED_CHAIN_ID) throw new Error("Pasirinkite vietinį Hardhat tinklą (chain ID 31337).");
transactionPending = true;
renderActions();
showNotice("Laukiama Rabby patvirtinimo…");
try {
const transaction = await createTransaction();
showNotice(`Transakcija pateikta. Laukiama patvirtinimo… (${transaction.hash})`, "warning");
await transaction.wait();
showNotice("Transakcija patvirtinta. Atnaujinami sutarties duomenys.");
await loadOrder();
showNotice("Transakcija patvirtinta, sutarties duomenys atnaujinti."); } 
catch (error) {
showNotice(errorMessage(error), "error");
throw error; } 
finally {
transactionPending = false;
renderActions(); } }

async function connectWallet(requestAccounts) {
if (!window.ethereum) {
showNotice("Rabby nerasta. Įdiekite arba įjunkite Rabby naršyklės plėtinį.", "error");
return; }
try {
provider = new ethers.BrowserProvider(window.ethereum);
const accounts = requestAccounts
? await provider.send("eth_requestAccounts", []): await provider.send("eth_accounts", []);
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
showNotice("Neteisingas tinklas. Rabby pasirinkite arba pridėkite Hardhat tinklą (RPC http://127.0.0.1:8545, chain ID 31337).", "warning"); } 
else if (account) {
showNotice("Rabby prijungta. Pasirinkta paskyra ir vietinis tinklas."); } } 
catch (error) {
showNotice(errorMessage(error), "error"); } }

async function loadContract() {
const address = elements.contractAddress.value.trim();
if (!ethers.isAddress(address)) {
showNotice("Įveskite galiojantį įdiegtos sutarties Ethereum adresą.", "error");
return; }
if (!provider) {
if (!window.ethereum) {
showNotice("Rabby nerasta. Įdiekite arba įjunkite Rabby naršyklės plėtinį.", "error");
return; }
await connectWallet(false);
if (!provider) return; }
try {
const readContract = new ethers.Contract(address, CONTRACT_ABI, provider);
await readContract.productName();
contract = signer ? readContract.connect(signer) : readContract;
localStorage.setItem("tradeContractAddress", address);
elements.refreshButton.disabled = false;
await loadOrder();
showNotice("Sutartis įkelta. Duomenys nuskaitomi iš vietinio tinklo."); } 
catch (error) {
contract = undefined;
elements.refreshButton.disabled = true;
clearOrderDisplay();
showNotice(`Nepavyko įkelti sutarties. Patikrinkite adresą ir ar Hardhat tinklas veikia. ${errorMessage(error)}`, "error"); } }

elements.connectButton.addEventListener("click", () => connectWallet(true));
elements.loadContractButton.addEventListener("click", loadContract);
elements.refreshButton.addEventListener("click", async () => {
try {
await loadOrder();
showNotice("Užsakymo duomenys atnaujinti."); } 
catch (error) {
showNotice(errorMessage(error), "error"); } });
if (window.ethereum) {
window.ethereum.on("accountsChanged", async (accounts) => {
account = accounts[0];
try {
provider = new ethers.BrowserProvider(window.ethereum);
signer = account ? await provider.getSigner(account) : undefined;
updateConnectionDisplay();
if (contract) {
const address = await contract.getAddress();
contract = new ethers.Contract(address, CONTRACT_ABI, signer || provider); }
if (contract && account) await loadOrder();
else renderActions();
showNotice(account ? "Rabby paskyra pakeista." : "Rabby piniginė atjungta."); } 
catch (error) {
showNotice(errorMessage(error), "error"); } });

window.ethereum.on("chainChanged", async (newChainId) => {
chainId = BigInt(newChainId);
provider = new ethers.BrowserProvider(window.ethereum);
signer = account ? await provider.getSigner(account) : undefined;
updateConnectionDisplay();
if (contract) {
const address = await contract.getAddress();
contract = new ethers.Contract(address, CONTRACT_ABI, signer || provider);
try {
await loadOrder(); } 
catch (error) {
showNotice(errorMessage(error), "error"); } }
if (chainId !== EXPECTED_CHAIN_ID) {
showNotice("Neteisingas tinklas. Pasirinkite Hardhat vietinį tinklą (chain ID 31337).", "warning"); } 
else {
showNotice("Pasirinktas Hardhat vietinis tinklas."); } });
connectWallet(false).then(() => {
if (elements.contractAddress.value.trim()) loadContract(); }); } 
else {
updateConnectionDisplay();
showNotice("Rabby nerasta. Įdiekite arba įjunkite Rabby naršyklės plėtinį.", "warning"); }
