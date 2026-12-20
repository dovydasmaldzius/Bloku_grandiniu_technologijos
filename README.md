# Bloku_grandiniu_technologijos

Darbo tikslas: išmanioji sutartis, ją valdanti DApp (Užduotyje pasiūlytam prekių pirkimo bei pristatymo modeliui).

Naudoti DI įrankiai: ChatGPT, Google GEMINI, COPILOT.

-----------------------------------------------------------
-----------------------------------------------------------

Programos paleidimo instrukcija:

v0.1: terminale (sistemos aplanke) įrašoma npm.cmd test bei peržiūrimi atlikti testai.

v0.2: trijuose terminaluose viena po kitos įrašomos šios komandos: Pirmajame terminale npm.cmd run node, antrajame terminale npm.cmd run deploy, trečiajame terminale python -m http.server 8000, tada atsidaroma naršyklė (siūloma "Google Chrome" arba "Microsoft Edge") ir įrašoma http://localhost:8000/frontend/ .

v0.3: terminale (sistemos aplanke) įrašoma npm.cmd test arba, jei norima peržiūrėti tik DI pridėtus programos testus, įrašoma: 

.\node_modules\.bin\hardhat.cmd test .\test\TradeContract.v03.test.js .

Papildoma užduotis (Išmaniosios sutarties paleidimas Sepolia tinkle): naršyklėje įrašoma: http://localhost:8000/frontend/deploy-sepolia.html.

-----------------------------------------------------------
-----------------------------------------------------------

V0.1 užduotis: Tikslas: Išmaniosios sutarties kūrimas.

Sukurti failai: TradeContract.sol, deploy.js, hardhat.config.js, package.json, TradeContract.test.js (kiti failai buvo automatiškai sugeneruoti).

Kokie išmaniosios sutarties eigos veikimo testai buvo atliekami: 

<img width="570" height="282" alt="image" src="https://github.com/user-attachments/assets/4145dc91-6eba-457a-8cda-1d66316dd652" />

Sekų diagrama (prekių pirkimo ir pristatymo scenarijaus dalyvių sąveika):

<img width="490" height="655" alt="image" src="https://github.com/user-attachments/assets/ad9436e3-b3a1-4d09-b9b3-ff246a81814d" />

Pastaba: šį modelį pagal nurodytą aprašą sukūrė DI įrankis "GEMINI".

-----------------------------------------------------------
-----------------------------------------------------------

v0.2 užduotis: Tikslas: DApp (naudotojo sąsaja, per kurią visi trys dalyviai gali naudotis įdiegta sutartimi)

Pastaba: prie DApp buvo jungiamasi per Rabby naršyklės piniginę, o ne per MetaMask.

Sukurti papildomi failai: app.js, index.html, style.css.

Transakcijos dalyviai:

Pardavėjas: Account #0 ( - Rabby paskyroje pažymėtas kaip Private key 2).
Kurjeris: Account #2 ( - Rabby paskyroje pažymėtas kaip Private key 4).
Pirkėjas: Account #3 ( - Rabby paskyroje pažymėtas kaip Private key 3).

Pastaba: siekiant užkirsti kelią nonce nesutapimui kartais Rabby nustatymuose buvo vykdoma "Clear Pending Locally", kad transakcija "neužsikirstų" dėl nonce.

<img width="500" height="735" alt="image" src="https://github.com/user-attachments/assets/71b1c72e-c2c5-49e5-bc2f-0374c69f2b71" />

Čia kaip atrodo sutarties pasirašymas (visiems trims vaidmenims):

<img width="487" height="961" alt="image" src="https://github.com/user-attachments/assets/8b98c03f-daf7-4104-8054-c7d924833d8d" />

<img width="472" height="180" alt="image" src="https://github.com/user-attachments/assets/d98233ff-0af7-410b-b255-99389a4409a9" />

Kas būna, jei pagal veiksmų eiliškumą prisijungia netinkamas vartotojas (pavyzdžiui, pradžioje, kai norima įsigyti prekę, jungiasi pardavėjas vietoje pirkėjo):

<img width="370" height="371" alt="image" src="https://github.com/user-attachments/assets/59939d03-89c8-4c4d-a13d-476bbc91401c" />

-----------------------------------------------------------
-----------------------------------------------------------

Vykdymo eiga:

-----------------------------------------------------------
-----------------------------------------------------------

Į DApp įkeliamas sutarties adresas bei spaudžiama "Įkelti".

<img width="1071" height="622" alt="image" src="https://github.com/user-attachments/assets/f7adc6f6-1404-4e6b-88b7-bba133c94561" />

-----------------------------------------------------------
-----------------------------------------------------------

1) Prie Rabby prisijungia pirkėjas (Account #3), spaudžia "pirkti", patvirtinęs užsakymą gali jį atšaukti:
 
<img width="1027" height="157" alt="image" src="https://github.com/user-attachments/assets/7d914c93-165c-411c-8b07-53ba04a81b2b" />

-----------------------------------------------------------
-----------------------------------------------------------

<img width="1028" height="167" alt="image" src="https://github.com/user-attachments/assets/500b07aa-608a-445f-806e-1a062d4bde6e" />

-----------------------------------------------------------
-----------------------------------------------------------

2) Prie Rabby prisijungia pardavėjas (Account #0), spaudžia "patvirtinti".
   
<img width="1020" height="150" alt="image" src="https://github.com/user-attachments/assets/862ae143-5dcc-4f40-bb25-b005ae4d1aaf" />

-----------------------------------------------------------
-----------------------------------------------------------

3) Patvirtinus pardavėjas (Account #0) įveda kurjerio adresą (ne privatų raktą) bei spaudžia "Paskirti".

<img width="1020" height="155" alt="image" src="https://github.com/user-attachments/assets/2e45e1a6-b6e4-4757-b635-6bf915e93d68" /> 

-----------------------------------------------------------
-----------------------------------------------------------

4) Prie Rabby prisijungia kurjeris (Account #2), spaudžia mygtuką "Pažymėti pristatymą".

<img width="1031" height="160" alt="image" src="https://github.com/user-attachments/assets/91b1ccc8-25d1-46ff-b85a-a1f9dfd6316d" />

-----------------------------------------------------------
-----------------------------------------------------------

5) Prie Rabby prisijungia pirkėjas (Account #3), spaudžia "Patvirtinti gavimą".

<img width="1022" height="160" alt="image" src="https://github.com/user-attachments/assets/a9842c4c-4882-4d17-a182-f2b24c90cead" />

-----------------------------------------------------------
-----------------------------------------------------------

6) Prie Rabby prisijungia pardavėjas (Account #0), spaudžia "Atsiimti".

<img width="1032" height="155" alt="image" src="https://github.com/user-attachments/assets/fe5ae11c-7b35-4df5-bc1b-7d551334449f" />

-----------------------------------------------------------
-----------------------------------------------------------

7) Galutinė transakcijos būsena:

<img width="1087" height="620" alt="image" src="https://github.com/user-attachments/assets/d00908ef-d316-48ce-b70e-81b53ee347bd" />

-----------------------------------------------------------
-----------------------------------------------------------

v0.2 užduoties naudotojo sąsajos prototipas:

<img width="1886" height="847" alt="image" src="https://github.com/user-attachments/assets/d45e1fc3-dbd1-4b68-a968-7f75fd7a2a38" />

-----------------------------------------------------------
-----------------------------------------------------------

v0.3: esamos užduoties tobulinimas su DI įrankiu COPILOT

Sukurtas papildomas failas Trade.Contract.v03.test.js

Tobulinimo kryptys: pridėti papildomi testai.

<img width="703" height="440" alt="image" src="https://github.com/user-attachments/assets/7f866922-b852-4e41-8b29-5b656caf7297" />

-----------------------------------------------------------
-----------------------------------------------------------

Papildoma užduotis (Naudotojo sąsajos tobulinimas):

Naujų failų nebuvo sukurta, buvo tobulinti ankstesni v0.2 užduoties frontend faiai: app.js, index.html, style.css.

Ankstesnis naudotojo sąsajos prototipas:

<img width="1886" height="847" alt="image" src="https://github.com/user-attachments/assets/d45e1fc3-dbd1-4b68-a968-7f75fd7a2a38" />

-----------------------------------------------------------
-----------------------------------------------------------

Patobulintas prototipas:

<img width="1227" height="805" alt="image" src="https://github.com/user-attachments/assets/b1c5f16d-f0f2-45e9-a68f-7f35c0c568e7" />

-----------------------------------------------------------
-----------------------------------------------------------

<img width="807" height="771" alt="image" src="https://github.com/user-attachments/assets/ee456866-0ad1-46f3-b851-65c9619e4bcd" />

<img width="797" height="760" alt="image" src="https://github.com/user-attachments/assets/af02953e-5188-4823-bc6f-30554a6656ba" />

Kas buvo patobulinta: pridėtas užsakymo eigos stebėjimas; pridėti papildomi meniu mygtukai; pagerintas sąsajos dizainas; pridėtas ekrano prisitaikymas prie įvairių kintamų dydžių.

-----------------------------------------------------------
-----------------------------------------------------------

Papildoma užduotis (DApp viešajame Ethereum tinkle).

Sukurti papildomi failai: deploy-sepolia.js; sepolia-app.js; sepolia.html.

Pasirinktas viešasis Ethereum testinis tinklas: Ethereum Sepolia (CHAIN IN: 11155111).

Veikimo principas po sutarties įdiegimo - tokia pati veiksmų seka kaip ir v0.2 užduotyje.

<img width="1033" height="567" alt="image" src="https://github.com/user-attachments/assets/d579a5fc-3f6b-4e15-bdff-08ffee35fc19" />

-----------------------------------------------------------
-----------------------------------------------------------

<img width="1031" height="575" alt="image" src="https://github.com/user-attachments/assets/2534e60e-2773-4ef8-be80-53cdb6e57871" />

-----------------------------------------------------------
-----------------------------------------------------------

<img width="1032" height="783" alt="image" src="https://github.com/user-attachments/assets/eb2a05ad-ed01-4602-b0ce-e9a581a740a8" />

-----------------------------------------------------------
-----------------------------------------------------------

<img width="1008" height="817" alt="image" src="https://github.com/user-attachments/assets/5672d7ee-56cd-40e8-9faa-27f1e2d85444" />
