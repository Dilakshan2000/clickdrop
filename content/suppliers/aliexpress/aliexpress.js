let data=null,ids_to_delete=[],productId,productMinPrice,productMaxPrice,shippingInfoLoading=!1,settingsModalLoading=!1,shippingSettingsCache=null,shippingCountriesCache=[],shippingConfigurationRequested=!1,lastShippingRenderKey="";function LogAliExpressShippingStep(e,a,d="log"){const s="[KalDrop][AliExpress Shipping]";if(a!==void 0&&console[d]&&typeof console[d]=="function"){console[d](s,e,a);return}if(console[d]&&typeof console[d]=="function"){console[d](s,e);return}if(a!==void 0){console.log(s,e,a);return}console.log(s,e)}function EscapeHTML(e){return String(e??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;")}function GetShippingLoadingMarkup(e="Loading shipping information..."){return`
    <div class="shippingLoadingState">
      <div class="shippingLoadingSpinner" aria-hidden="true"></div>
      <div class="shippingLoadingText">${EscapeHTML(e)}</div>
    </div>
  `}function SetShippingLoadingState(e,a="Loading shipping information..."){shippingInfoLoading=e;const d=$(".checkShipping .insideButton");d.length&&d.toggleClass("shippingButtonLoading",e);const s=$(".shippingPanelTableWrapper");s.length&&e&&s.html(GetShippingLoadingMarkup(a))}function GetSettingsLoadingMarkup(e="Loading settings..."){return`
    <div class="kdConfigureLoadingStateInner">
      <div class="shippingLoadingSpinner" aria-hidden="true"></div>
      <div class="shippingLoadingText">${EscapeHTML(e)}</div>
    </div>
  `}function SetSettingsLoadingState(e,a="Loading settings..."){settingsModalLoading=e;const d=$(".kdConfigureLoadingState");d.length&&(e?(d.html(GetSettingsLoadingMarkup(a)).addClass("isVisible"),$("#kdConfigureWrapper").addClass("isLoading")):(d.removeClass("isVisible").empty(),$("#kdConfigureWrapper").removeClass("isLoading")))}function GetAliExpressProductIdFromPage(){const e=location.pathname.match(/\/item\/(\d+)\.html/i);if(e)return e[1];const a=location.href.match(/\/item\/(\d+)\.html/i);if(a)return a[1]}function EnsureAliExpressShippingProductContext(){return productId||(productId=GetAliExpressProductIdFromPage()),productId}function EnsureShippingButtonReady(){$(".shippingWrapper").length||CreateShippingButton()}function RequestShippingConfigurationOnce(){shippingConfigurationRequested||(shippingConfigurationRequested=!0,browser.runtime.sendMessage({action:"get_shipping_configuration"}))}function MaybeFulfillShippingInfo(e=!1){const a=EnsureAliExpressShippingProductContext();if(!a||!shippingSettingsCache||!Array.isArray(shippingCountriesCache))return;const d=JSON.stringify({productId:a,countryCode:shippingSettingsCache.countryCode,carrier:shippingSettingsCache.carrier,countries:shippingCountriesCache,minPrice:Number.isFinite(productMinPrice)?productMinPrice:null,maxPrice:Number.isFinite(productMaxPrice)?productMaxPrice:null});!e&&d===lastShippingRenderKey||(lastShippingRenderKey=d,FulfillShippingInfo(shippingSettingsCache,shippingCountriesCache))}function BootstrapShippingAfterAuth(){EnsureAliExpressShippingProductContext(),EnsureShippingButtonReady(),RequestShippingConfigurationOnce(),MaybeFulfillShippingInfo()}function GetSingleSelectDropdownMarkup(e,a,d,s){const l=e.find(({value:f})=>f.toLowerCase()===String(a||"").toLowerCase()),n=!!l,g=n?l.label:s,u=n?"text":"default text";return`
    <div class="ui fluid selection dropdown kdSingleDropdown">
      <input type="hidden" class="${d}" value="${EscapeHTML(l?l.value:"")}">
      <i class="dropdown icon"></i>
      <div class="${u}">${EscapeHTML(g)}</div>
      <div class="menu">
        ${e.map(({value:f,label:p})=>`<div class="item${n&&f.toLowerCase()===l.value.toLowerCase()?" selected active":""}" data-value="${EscapeHTML(f)}">${EscapeHTML(p)}</div>`).join("")}
      </div>
    </div>
  `}function GetShippingDeliveryTagMarkup(e){const a=String(e??"-").trim()||"-",d=a.match(/^(\d+)(?:\s*-\s*(\d+))?$/);let s="isNeutral",l=a;if(d){const n=Number(d[1]),g=Number(d[2]||d[1]);l=n===g?`${n} day${n===1?"":"s"}`:`${n}-${g} days`,g<=7?s="isFast":g<=14?s="isStandard":s="isSlow"}else a==="-"&&(l="N/A");return`<span class="shippingDeliveryTag ${s}">${EscapeHTML(l)}</span>`}function InstallAliExpressShippingNetworkProbe(){if(window.__kdAliExpressShippingProbeReadyPromise)return window.__kdAliExpressShippingProbeReadyPromise;window.__kdAliExpressShippingProbeInstalled=!0,window.addEventListener("message",a=>{if(a.source!==window)return;const d=a.data;!d||d.source!=="kaldrop-aliexpress-network-probe"||LogAliExpressShippingStep("PageNetworkProbeSummary",d.payload)});const e=document.createElement("script");return e.src=browser.runtime.getURL("content/suppliers/aliexpress/aliexpress_page_bridge.js"),e.dataset.kdAliexpressPageBridge="1",window.__kdAliExpressShippingProbeReadyPromise=new Promise(a=>{e.onload=()=>{e.remove(),a(!0)},e.onerror=()=>{e.remove(),LogAliExpressShippingStep("InstallAliExpressShippingNetworkProbe:bridge-load-failed",void 0,"error"),a(!1)}}),(document.head||document.documentElement).appendChild(e),window.__kdAliExpressShippingProbeReadyPromise}function waitForAliExpressProductReady(maxMs=3500){return new Promise(resolve=>{const isReady=()=>{const hasVars=!!document.querySelector('[class*="sku-item--property"],[class*="sku-property-list"],[class*="sku-property"],[class*="sku-item--image"],[class*="skuItem"],[class*="product-prop"],[data-sku-col],.sku-property-item,.sku-col'),hasSpecs=!!document.querySelector('[class*="specification--line"],[class*="specification--item"],[class*="specification--prop"],[class*="spec-item"],[data-pl="product-specs"],[class*="product-prop"],table tr,dl'),hasPrice=!!document.querySelector('[class*="price--currentPriceText"],[data-pl="product-price"],[class*="price-default--current"],[class*="price--current"],[class*="product-price-current"]'),hasGlobal=typeof window!=="undefined"&&((window.runParams&&window.runParams.data)||window.__ICE_DATA__||window.__INITIAL_STATE__);return(hasVars&&(hasSpecs||hasPrice))||(hasVars&&hasPrice)||hasGlobal};if(isReady())return resolve(!0);const startTime=Date.now();let observer=null,timer=null;const cleanup=()=>{observer&&(observer.disconnect(),observer=null),timer&&(clearInterval(timer),timer=null)},check=()=>{if(isReady()||Date.now()-startTime>=maxMs)cleanup(),resolve(!0)};typeof MutationObserver!=="undefined"&&document.body&&(observer=new MutationObserver(check),observer.observe(document.body,{childList:!0,subtree:!0})),timer=setInterval(check,100)})}function StartAliExpressProductAutoSync(prod){if(!prod||typeof prod!=="object")return;let attempts=0;const maxAttempts=8,interval=setInterval(()=>{attempts++;try{const prevVarCount=Array.isArray(prod.variations)?prod.variations.length:0,prevSpecCount=Array.isArray(prod.specs)?prod.specs.length:0,updated=MergeAliExpressPageData(prod);if(updated){Object.assign(prod,updated);const newVarCount=Array.isArray(prod.variations)?prod.variations.length:0,newSpecCount=Array.isArray(prod.specs)?prod.specs.length:0;(newVarCount>prevVarCount||newSpecCount>prevSpecCount)&&typeof RefreshEditDomIfEmpty==="function"&&RefreshEditDomIfEmpty(prod)}}catch(err){}attempts>=maxAttempts&&clearInterval(interval)},1e3)}browser.runtime.onMessage.addListener(async function(e,a,d){if(e.action=="token_verified")BootstrapShippingAfterAuth(),browser.runtime.sendMessage({action:"get_product_data",token:e.token,supplier:"aliexpress",url:e.url,params:e.params});else if(e.action==="got_product_data"&&!e.revise)try{await waitForAliExpressProductReady(3500),e.data=MergeAliExpressPageData(e.data);const s=e.data.descUrl?e.data.descUrl:GetProductDescURL();browser.runtime.sendMessage({action:"verify_product_desc_images",supplier:"aliexpress",product:e.data,descURL:s})}catch(s){console.log("error",s)}else if(e.action==="product_desc_images_verified"){const s=new Product,originalDescription=typeof e.data.description==="string"?e.data.description:"",cleanedDescription=StripHTMLTagsAndRemoveBlankLines(originalDescription),escapedDescription=s.escapeWords(String(cleanedDescription||""));e.data.description=escapedDescription.trim()?escapedDescription:s.escapeWords(StripHTMLTagsAndRemoveBlankLines(originalDescription||e.data.name||"Product description")||`${e.data.name||"Product"} description`),e.data.prices=GetProductPrices(e.data.prices,e.data.ships_from_index,e.data.country_id),(!Array.isArray(e.data.prices)||!e.data.prices.length)&&(()=>{try{const sels=['[class*="price--currentPriceText"]','[data-pl="product-price"]','[class*="product-price-current"]','[class*="price--current"]','[class*="product-price-value"]','.product-price-value','[itemprop="price"]','meta[property="product:price:amount"]','meta[property="og:price:amount"]','[data-testid*="price"]'];for(const sel of sels){const el=document.querySelector(sel);if(!el)continue;const raw=(el.getAttribute("content")||el.textContent||"").replace(/,/g,".");const m=raw.match(/\d+(?:\.\d+)?/);if(m&&Number(m[0])>0){e.data.prices=[{ids:[0,0],price:Number(m[0]).toFixed(2)}];break}}if(!Array.isArray(e.data.prices)||!e.data.prices.length){try{const ld=Array.from(document.querySelectorAll('script[type="application/ld+json"]')).map(x=>x.textContent||'').join(' ');const pm=ld.match(/"price"\s*:\s*"?([\d.,]+)"?/);if(pm){const v=Number(pm[1].replace(',','.'));if(v>0)e.data.prices=[{ids:[0,0],price:v.toFixed(2)}]}}catch{}}}catch{}})(),data=e.data,ShowControlWheel(data,!0),AddEditElements(),new Bulk().tryAutoListFirstBulkProduct(e.data.supplier_link,e.data),StartAliExpressProductAutoSync(data);const n=data.prices.map(g=>parseFloat(g.price)).filter(g=>Number.isFinite(g));productId=data.item_id||EnsureAliExpressShippingProductContext(),productMinPrice=n.length?Math.min(...n):void 0,productMaxPrice=n.length?Math.max(...n):void 0,EnsureShippingButtonReady(),MaybeFulfillShippingInfo()}else e.action==="got_shipping_configuration"?(shippingSettingsCache=e.settings,shippingCountriesCache=Array.isArray(e.countries)?e.countries:[],EnsureShippingButtonReady(),MaybeFulfillShippingInfo()):e.action==="got_save_shipping_configuration_status"&&(e.success?(HideConfigureModal(),ShowKaldropToast("Configuration saved successfully."),browser.runtime.sendMessage({action:"get_shipping_configuration"})):(SetSettingsLoadingState(!1),SetSaveConfigurationStatus("Something went wrong!",!1),ShowKaldropToast("Failed to save configuration.","error")));return Promise.resolve({response:"response from background script"})}),InstallAliExpressShippingNetworkProbe();const shippingCountries=[{code:"AF",name:"Afghanistan"},{code:"ALA",name:"Aland Islands"},{code:"AL",name:"Albania"},{code:"GBA",name:"Alderney"},{code:"DZ",name:"Algeria"},{code:"AS",name:"American Samoa"},{code:"AD",name:"Andorra"},{code:"AO",name:"Angola"},{code:"AI",name:"Anguilla"},{code:"AQ",name:"Antarctica"},{code:"AG",name:"Antigua and Barbuda"},{code:"AR",name:"Argentina"},{code:"AM",name:"Armenia"},{code:"AW",name:"Aruba"},{code:"ASC",name:"Ascension Island"},{code:"AU",name:"Australia"},{code:"AT",name:"Austria"},{code:"AZ",name:"Azerbaijan"},{code:"BH",name:"Bahrain"},{code:"GGY",name:"Bailiwick of Guernsey"},{code:"BD",name:"Bangladesh"},{code:"BB",name:"Barbados"},{code:"BY",name:"Belarus"},{code:"BE",name:"Belgium"},{code:"BZ",name:"Belize"},{code:"BJ",name:"Benin"},{code:"BM",name:"Bermuda"},{code:"BT",name:"Bhutan"},{code:"BO",name:"Bolivia"},{code:"BA",name:"Bosnia and Herzegovina"},{code:"BW",name:"Botswana"},{code:"BV",name:"Bouvet Island"},{code:"BR",name:"Brazil"},{code:"IO",name:"British Indian Ocean Territory"},{code:"VG",name:"British Virgin Islands"},{code:"BG",name:"Bulgaria"},{code:"BF",name:"Burkina Faso"},{code:"BI",name:"Burundi"},{code:"KH",name:"Cambodia"},{code:"CM",name:"Cameroon"},{code:"CA",name:"Canada"},{code:"IC",name:"Canary Islands"},{code:"CV",name:"Cape Verde"},{code:"BQ",name:"Caribbean Netherlands"},{code:"KY",name:"Cayman Islands"},{code:"CF",name:"Central African Republic"},{code:"TD",name:"Chad"},{code:"CL",name:"Chile"},{code:"CN",name:"China"},{code:"CX",name:"Christmas Island"},{code:"CC",name:"Cocos (Keeling) Islands"},{code:"CO",name:"Colombia"},{code:"KM",name:"Comoros"},{code:"CK",name:"Cook Islands"},{code:"CR",name:"Costa Rica"},{code:"CI",name:"Cote D'Ivoire"},{code:"HR",name:"Croatia"},{code:"CU",name:"Cuba"},{code:"CW",name:"Curacao"},{code:"CY",name:"Cyprus"},{code:"CZ",name:"Czech Republic"},{code:"DK",name:"Denmark"},{code:"DJ",name:"Djibouti"},{code:"DM",name:"Dominica"},{code:"DO",name:"Dominican Republic"},{code:"EC",name:"Ecuador"},{code:"EG",name:"Egypt"},{code:"SV",name:"El Salvador"},{code:"GQ",name:"Equatorial Guinea"},{code:"ER",name:"Eritrea"},{code:"EE",name:"Estonia"},{code:"ET",name:"Ethiopia"},{code:"FK",name:"Falkland Islands (Islas Malvinas)"},{code:"FO",name:"Faroe Islands"},{code:"FJ",name:"Fiji"},{code:"FI",name:"Finland"},{code:"FR",name:"France"},{code:"PF",name:"French Polynesia"},{code:"TF",name:"French Southern Territories"},{code:"GA",name:"Gabon"},{code:"GM",name:"Gambia"},{code:"GE",name:"Georgia"},{code:"DE",name:"Germany"},{code:"GH",name:"Ghana"},{code:"GI",name:"Gibraltar"},{code:"GR",name:"Greece"},{code:"GL",name:"Greenland"},{code:"GD",name:"Grenada"},{code:"GP",name:"Guadeloupe"},{code:"GU",name:"Guam"},{code:"GT",name:"Guatemala"},{code:"GN",name:"Guinea"},{code:"GW",name:"Guinea-Bissau"},{code:"GY",name:"Guyana"},{code:"GF",name:"Guyane French"},{code:"HT",name:"Haiti"},{code:"HN",name:"Honduras"},{code:"HK",name:"Hong Kong"},{code:"HU",name:"Hungary"},{code:"IS",name:"Iceland"},{code:"IN",name:"India"},{code:"ID",name:"Indonesia"},{code:"IQ",name:"Iraq"},{code:"IE",name:"Ireland"},{code:"IR",name:"Islamic Republic of Iran"},{code:"IM",name:"Isle of Man"},{code:"IL",name:"Israel"},{code:"IT",name:"Italy"},{code:"JM",name:"Jamaica"},{code:"JP",name:"Japan"},{code:"JEY",name:"Jersey"},{code:"JO",name:"Jordan"},{code:"KZ",name:"Kazakhstan"},{code:"KE",name:"Kenya"},{code:"KI",name:"Kiribati"},{code:"KR",name:"Korea"},{code:"KS",name:"Kosovo"},{code:"KW",name:"Kuwait"},{code:"KG",name:"Kyrgyzstan"},{code:"LA",name:"Lao People's Democratic Republic"},{code:"LV",name:"Latvia"},{code:"LB",name:"Lebanon"},{code:"LS",name:"Lesotho"},{code:"LR",name:"Liberia"},{code:"LY",name:"Libya"},{code:"LI",name:"Liechtenstein"},{code:"LT",name:"Lithuania"},{code:"LU",name:"Luxembourg"},{code:"MO",name:"Macau"},{code:"MK",name:"Macedonia"},{code:"MG",name:"Madagascar"},{code:"MW",name:"Malawi"},{code:"MY",name:"Malaysia"},{code:"MV",name:"Maldives"},{code:"ML",name:"Mali"},{code:"MT",name:"Malta"},{code:"MQ",name:"Martinique"},{code:"MR",name:"Mauritania"},{code:"MU",name:"Mauritius"},{code:"YT",name:"Mayotte"},{code:"MX",name:"Mexico"},{code:"FM",name:"Micronesia"},{code:"MC",name:"Monaco"},{code:"MN",name:"Mongolia"},{code:"MNE",name:"Montenegro"},{code:"MS",name:"Montserrat"},{code:"MA",name:"Morocco"},{code:"MZ",name:"Mozambique"},{code:"MM",name:"Myanmar"},{code:"NA",name:"Namibia"},{code:"NR",name:"Nauru"},{code:"BN",name:"Negara Brunei Darussalam"},{code:"NP",name:"Nepal"},{code:"NL",name:"Netherlands"},{code:"AN",name:"Netherlands Antilles"},{code:"NC",name:"New Caledonia"},{code:"NZ",name:"New Zealand"},{code:"NI",name:"Nicaragua"},{code:"NE",name:"Niger"},{code:"NG",name:"Nigeria"},{code:"NU",name:"Niue"},{code:"NF",name:"Norfolk Island"},{code:"KP",name:"North Korea"},{code:"MP",name:"Northern Mariana Islands"},{code:"NO",name:"Norway"},{code:"OM",name:"Oman"},{code:"PK",name:"Pakistan"},{code:"PW",name:"Palau"},{code:"PS",name:"Palestine"},{code:"PA",name:"Panama"},{code:"PG",name:"Papua New Guinea"},{code:"PY",name:"Paraguay"},{code:"PE",name:"Peru"},{code:"PH",name:"Philippines"},{code:"PN",name:"Pitcairn Islands"},{code:"PL",name:"Poland"},{code:"PT",name:"Portugal"},{code:"PR",name:"Puerto Rico"},{code:"QA",name:"Qatar"},{code:"MD",name:"Republic of Moldova"},{code:"RE",name:"Reunion"},{code:"RO",name:"Romania"},{code:"RU",name:"Russian Federation"},{code:"RW",name:"Rwanda"},{code:"BLM",name:"Saint Barthelemy"},{code:"SH",name:"Saint Helena"},{code:"KN",name:"Saint Kitts and Nevis"},{code:"LC",name:"Saint Lucia"},{code:"MF",name:"Saint Martin\uFF08France\uFF09"},{code:"PM",name:"Saint Pierre and Miquelon"},{code:"VC",name:"Saint Vincent and the Grenadines"},{code:"WS",name:"Samoa"},{code:"SM",name:"San Marino"},{code:"ST",name:"Sao Tome and Principe"},{code:"SA",name:"Saudi Arabia"},{code:"SN",name:"Senegal"},{code:"SRB",name:"Serbia"},{code:"SC",name:"Seychelles"},{code:"SL",name:"Sierra Leone"},{code:"SG",name:"Singapore"},{code:"SX",name:"Sint Maarten (Netherlands)"},{code:"SK",name:"Slovakia"},{code:"SI",name:"Slovenia"},{code:"SB",name:"Solomon Islands"},{code:"SO",name:"Somalia"},{code:"ZA",name:"South Africa"},{code:"SGS",name:"South Georgia and The South Sandwich Islands"},{code:"SS",name:"South Sudan"},{code:"ES",name:"Spain"},{code:"LK",name:"Sri Lanka"},{code:"SD",name:"Sudan"},{code:"SR",name:"Suriname"},{code:"SJ",name:"Svalbard and Jan Mayen"},{code:"SZ",name:"Swaziland"},{code:"SE",name:"Sweden"},{code:"CH",name:"Switzerland"},{code:"SY",name:"Syrian Arab Republic"},{code:"TW",name:"Taiwan"},{code:"TJ",name:"Tajikistan"},{code:"HM",name:"Territory of Heard Island and McDonald Islands"},{code:"TH",name:"Thailand"},{code:"BS",name:"The Commonwealth of The Bahamas"},{code:"ZR",name:"The Democratic Republic Of The Congo"},{code:"CG",name:"The Republic of Congo"},{code:"MH",name:"The Republic of Marshall Islands"},{code:"VA",name:"The Vatican City State"},{code:"TLS",name:"Timor-Leste"},{code:"TG",name:"Togo"},{code:"TK",name:"Tokelau"},{code:"TO",name:"Tonga"},{code:"TT",name:"Trinidad and Tobago"},{code:"TN",name:"Tunisia"},{code:"TR",name:"Turkey"},{code:"TM",name:"Turkmenistan"},{code:"TC",name:"Turks and Caicos Islands"},{code:"TV",name:"Tuvalu"},{code:"VI",name:"U.S.Virgin Islands"},{code:"UG",name:"Uganda"},{code:"UA",name:"Ukraine"},{code:"AE",name:"United Arab Emirates"},{code:"UK",name:"United Kingdom"},{code:"TZ",name:"United Republic of Tanzania"},{code:"US",name:"United States"},{code:"UM",name:"United States Minor Outlying Islands"},{code:"UY",name:"Uruguay"},{code:"UZ",name:"Uzbekistan"},{code:"VU",name:"Vanuatu"},{code:"VE",name:"Venezuela"},{code:"VN",name:"Vietnam"},{code:"WF",name:"Wallis And Futuna"},{code:"EH",name:"Western sahara"},{code:"YE",name:"Yemen"},{code:"ZM",name:"Zambia"},{code:"EAZ",name:"Zanzibar"},{code:"ZW",name:"Zimbabwe"}],shippingCarriers=[{serviceName:"CAINIAO_CONSOLIDATION_SA",company:"Aliexpress Direct"},{serviceName:"CAINIAO_PREMIUM",company:"AliExpress Premium Shipping"},{serviceName:"CAINIAO_ECONOMY",company:"AliExpress Saver Shipping"},{serviceName:"CAINIAO_STANDARD",company:"AliExpress Standard Shipping"},{serviceName:"ARAMEX",company:"ARAMEX"},{serviceName:"AUSPOST",company:"Australia Post"},{serviceName:"AE_CAINIAO_STANDARD",company:"Cainiao Expedited Standard"},{serviceName:"CAINIAO_STANDARD_SG",company:"Cainiao Standard For Special Goods"},{serviceName:"CAINIAO_SUPER_ECONOMY_SG",company:"Cainiao Super Economy for Special Goods"},{serviceName:"AE_CN_SUPER_ECONOMY_G",company:"Cainiao Super Economy Global"},{serviceName:"YANWEN_JYT",company:"China Post Ordinary Small Packet Plus"},{serviceName:"YANWEN_JYT",company:"China Post Ordinary Small Packet Plus"},{serviceName:"CPAM",company:"China Post Registered Air Mail"},{serviceName:"DEUTSCHE_POST",company:"Deutsche Post"},{serviceName:"DHL",company:"DHL"},{serviceName:"DHLECOM",company:"DHL e-commerce"},{serviceName:"TOLL",company:"DPEX"},{serviceName:"EMS",company:"EMS"},{serviceName:"E_EMS",company:"e-EMS"},{serviceName:"ePacket",company:"ePacket"},{serviceName:"FEDEX",company:"FedEx"},{serviceName:"GATI",company:"GATI"},{serviceName:"GLS_FR",company:"GLS France"},{serviceName:"GLS_ES",company:"GLS Spain"},{serviceName:"LAPOSTE",company:"La Poste"},{serviceName:"POST_NL",company:"PostNL"},{serviceName:"SF_EPARCEL",company:"SF eParcel"},{serviceName:"SF",company:"SF Express"},{serviceName:"SGP",company:"Singapore Post"},{serviceName:"SUNYOU_ECONOMY",company:"SunYou Economic Air Mail"},{serviceName:"SUNYOU_ECONOMY_SG",company:"SunYou Special Economy"},{serviceName:"SHUNYOU_STANDARD_SG",company:"SunYou Special Standard"},{serviceName:"CHP",company:"Swiss Post"},{serviceName:"TNT",company:"TNT"},{serviceName:"LAOPOST",company:"TOPYOU"},{serviceName:"TOPYOU_ECONOMY_SG",company:"TOPYOU Special Economy"},{serviceName:"PTT",company:"Turkey Post"},{serviceName:"UBI",company:"UBI"},{serviceName:"UPS",company:"UPS"},{serviceName:"USPS",company:"USPS"},{serviceName:"YANWEN_ECONOMY",company:"Yanwen Economic Air Mail"},{serviceName:"YANWEN_AM",company:"Yanwen Special Line-YW"}];function GetAliExpressCookieValue(e){const a=document.cookie.split(/\s*;\s*/).find(d=>d.split("=")[0].trim()===e);return a?a.split("=").slice(1).join("="):""}function ParseAliExpressCookieParams(e){try{return Object.fromEntries(new URLSearchParams(e||""))}catch{return{}}}function GetAliExpressApiSignature(e,a,d,s){return function(l){function n(y,S){return y<<S|y>>>32-S}function g(y,S){var C,v,E,N,L;return E=2147483648&y,N=2147483648&S,L=(1073741823&y)+(1073741823&S),(C=1073741824&y)&(v=1073741824&S)?2147483648^L^E^N:C|v?1073741824&L?3221225472^L^E^N:1073741824^L^E^N:L^E^N}function u(y,S,C,v,E,N,L){return y=g(y,g(g(function(P,T,b){return P&T|~P&b}(S,C,v),E),L)),g(n(y,N),S)}function f(y,S,C,v,E,N,L){return y=g(y,g(g(function(P,T,b){return P&b|T&~b}(S,C,v),E),L)),g(n(y,N),S)}function p(y,S,C,v,E,N,L){return y=g(y,g(g(function(P,T,b){return P^T^b}(S,C,v),E),L)),g(n(y,N),S)}function h(y,S,C,v,E,N,L){return y=g(y,g(g(function(P,T,b){return T^(P|~b)}(S,C,v),E),L)),g(n(y,N),S)}function k(y){var S,C="",v="";for(S=0;3>=S;S++)C+=(v="0"+(y>>>8*S&255).toString(16)).substr(v.length-2,2);return C}var t,w,A,x,_,i,o,r,c,m;for(m=function(y){for(var S,C=y.length,v=C+8,E=16*((v-v%64)/64+1),N=new Array(E-1),L=0,P=0;C>P;)L=P%4*8,N[S=(P-P%4)/4]=N[S]|y.charCodeAt(P)<<L,P++;return L=P%4*8,N[S=(P-P%4)/4]=N[S]|128<<L,N[E-2]=C<<3,N[E-1]=C>>>29,N}(l=function(y){y=y.replace(/\r\n/g,`
`);for(var S="",C=0;C<y.length;C++){var v=y.charCodeAt(C);128>v?S+=String.fromCharCode(v):v>127&&2048>v?(S+=String.fromCharCode(v>>6|192),S+=String.fromCharCode(63&v|128)):(S+=String.fromCharCode(v>>12|224),S+=String.fromCharCode(v>>6&63|128),S+=String.fromCharCode(63&v|128))}return S}(l)),i=1732584193,o=4023233417,r=2562383102,c=271733878,t=0;t<m.length;t+=16)w=i,A=o,x=r,_=c,i=u(i,o,r,c,m[t+0],7,3614090360),c=u(c,i,o,r,m[t+1],12,3905402710),r=u(r,c,i,o,m[t+2],17,606105819),o=u(o,r,c,i,m[t+3],22,3250441966),i=u(i,o,r,c,m[t+4],7,4118548399),c=u(c,i,o,r,m[t+5],12,1200080426),r=u(r,c,i,o,m[t+6],17,2821735955),o=u(o,r,c,i,m[t+7],22,4249261313),i=u(i,o,r,c,m[t+8],7,1770035416),c=u(c,i,o,r,m[t+9],12,2336552879),r=u(r,c,i,o,m[t+10],17,4294925233),o=u(o,r,c,i,m[t+11],22,2304563134),i=u(i,o,r,c,m[t+12],7,1804603682),c=u(c,i,o,r,m[t+13],12,4254626195),r=u(r,c,i,o,m[t+14],17,2792965006),i=f(i,o=u(o,r,c,i,m[t+15],22,1236535329),r,c,m[t+1],5,4129170786),c=f(c,i,o,r,m[t+6],9,3225465664),r=f(r,c,i,o,m[t+11],14,643717713),o=f(o,r,c,i,m[t+0],20,3921069994),i=f(i,o,r,c,m[t+5],5,3593408605),c=f(c,i,o,r,m[t+10],9,38016083),r=f(r,c,i,o,m[t+15],14,3634488961),o=f(o,r,c,i,m[t+4],20,3889429448),i=f(i,o,r,c,m[t+9],5,568446438),c=f(c,i,o,r,m[t+14],9,3275163606),r=f(r,c,i,o,m[t+3],14,4107603335),o=f(o,r,c,i,m[t+8],20,1163531501),i=f(i,o,r,c,m[t+13],5,2850285829),c=f(c,i,o,r,m[t+2],9,4243563512),r=f(r,c,i,o,m[t+7],14,1735328473),i=p(i,o=f(o,r,c,i,m[t+12],20,2368359562),r,c,m[t+5],4,4294588738),c=p(c,i,o,r,m[t+8],11,2272392833),r=p(r,c,i,o,m[t+11],16,1839030562),o=p(o,r,c,i,m[t+14],23,4259657740),i=p(i,o,r,c,m[t+1],4,2763975236),c=p(c,i,o,r,m[t+4],11,1272893353),r=p(r,c,i,o,m[t+7],16,4139469664),o=p(o,r,c,i,m[t+10],23,3200236656),i=p(i,o,r,c,m[t+13],4,681279174),c=p(c,i,o,r,m[t+0],11,3936430074),r=p(r,c,i,o,m[t+3],16,3572445317),o=p(o,r,c,i,m[t+6],23,76029189),i=p(i,o,r,c,m[t+9],4,3654602809),c=p(c,i,o,r,m[t+12],11,3873151461),r=p(r,c,i,o,m[t+15],16,530742520),i=h(i,o=p(o,r,c,i,m[t+2],23,3299628645),r,c,m[t+0],6,4096336452),c=h(c,i,o,r,m[t+7],10,1126891415),r=h(r,c,i,o,m[t+14],15,2878612391),o=h(o,r,c,i,m[t+5],21,4237533241),i=h(i,o,r,c,m[t+12],6,1700485571),c=h(c,i,o,r,m[t+3],10,2399980690),r=h(r,c,i,o,m[t+10],15,4293915773),o=h(o,r,c,i,m[t+1],21,2240044497),i=h(i,o,r,c,m[t+8],6,1873313359),c=h(c,i,o,r,m[t+15],10,4264355552),r=h(r,c,i,o,m[t+6],15,2734768916),o=h(o,r,c,i,m[t+13],21,1309151649),i=h(i,o,r,c,m[t+4],6,4149444226),c=h(c,i,o,r,m[t+11],10,3174756917),r=h(r,c,i,o,m[t+2],15,718787259),o=h(o,r,c,i,m[t+9],21,3951481745),i=g(i,w),o=g(o,A),r=g(r,x),c=g(c,_);return(k(i)+k(o)+k(r)+k(c)).toLowerCase()}(e+"&"+a+"&"+d+"&"+s)}function GetAliExpressDeliveryTime({deliveryDayMin:e,deliveryDayMax:a,displayEtaMinDate:d,displayEtaMaxDate:s}){const l=Number(e),n=Number(a);return!Number.isNaN(l)&&!Number.isNaN(n)&&l>0&&n>0?l===n?String(l):`${l}-${n}`:d&&s?d===s?d:`${d} - ${s}`:e==null||a==null?"-":e===a?String(e):`${e}-${a}`}function ExtractAliExpressLayoutResultList(e){const d=[e?.data?.data?.deliveryExpressionResponse?.originalLayoutResultList,e?.data?.data?.deliveryExpressionResponse?.layoutResultList,e?.data?.data?.deliveryExpressionResponse?.displayLayoutResultList,e?.data?.deliveryExpressionResponse?.originalLayoutResultList,e?.data?.deliveryExpressionResponse?.layoutResultList,e?.data?.deliveryExpressionResponse?.displayLayoutResultList,e?.deliveryExpressionResponse?.originalLayoutResultList,e?.deliveryExpressionResponse?.layoutResultList,e?.deliveryExpressionResponse?.displayLayoutResultList].find(n=>Array.isArray(n)&&n.length);if(d)return d;let s=null;const l=(n,g=0)=>{if(!(s||!n||g>8)){if(Array.isArray(n)){if(n.length&&n.some(u=>u&&typeof u=="object"&&u.bizData&&(u.useInDeliveryOptionPanel||u.bizData.deliveryProviderName||u.bizData.deliveryProviderCode||u.bizData.displayEtaMinDate||u.bizData.deliveryDayMin||u.bizData.shipToCode))){s=n;return}n.forEach(u=>l(u,g+1));return}typeof n=="object"&&Object.values(n).forEach(u=>l(u,g+1))}};return l(e),s}function ParseAliExpressShippingResponse(e,a,d){const s=Array.isArray(e?.ret)?e.ret:[];if(s.some(u=>/FAIL_SYS_USER_VALIDATE|captcharecaptcha|RGV587_ERROR/i.test(u)))return{country:a.name,validationRequired:!0,verificationUrl:e?.data?.url||"",reason:s.join(" | ")};const n=ExtractAliExpressLayoutResultList(e);if(!Array.isArray(n)||!n.length)return{country:a.name,noShipping:!0};const g=n.filter(u=>u?.bizData).map(({bizData:u,title:f,displayTitle:p})=>{const h=u?.shippingFee==="free"||u?.displayAmount==="0.00"||u?.displayAmount===0||/0\.00/.test(String(u?.logisticsComposeThreshold||"")),k=f||p||u?.deliveryProviderName||"AliExpress";return{carrier:{company:u?.deliveryProviderName||k,serviceName:u?.deliveryProviderCode||u?.deliveryProviderName||k},cost:h?0:u?.displayAmount||0,currency:u?.displayCurrency||d||"",deliveryDate:GetAliExpressDeliveryTime(u),tracking:u?.tracking==="visible",costLabel:h?"Free Shipping":u?.displayAmount&&u?.displayCurrency?`${u.displayAmount} ${u.displayCurrency}`:""}}).filter(u=>u.carrier.company||u.deliveryDate!=="-");return g.length?{country:a.name,data:g}:{country:a.name,noShipping:!0}}async function GetAliExpressLastPdpPcQueryRequestData(){return await InstallAliExpressShippingNetworkProbe(),new Promise(e=>{const a=`kd_pdp_context_${Date.now()}_${Math.random().toString(36).slice(2)}`,d=s=>{if(s.source!==window)return;const l=s.data;!l||l.source!=="kaldrop-aliexpress-pdp-context"||l.requestId!==a||(window.removeEventListener("message",d),e(l.requestData||null))};window.addEventListener("message",d),window.postMessage({source:"kaldrop-aliexpress-network-probe-request-context",requestId:a},"*"),setTimeout(()=>{window.removeEventListener("message",d),e(null)},1e3)})}function BuildAliExpressPdpRequestData(e,a,d,s){const l=new URL(location.href).searchParams,n=ParseAliExpressCookieParams(GetAliExpressCookieValue("aep_usuc_f")),g=(s?._lang||n.b_locale||"en_US").split("_")[0]||"en",u=!!GetAliExpressCookieValue("xman_us_t");let f={};if(typeof s?.ext=="string"&&s.ext)try{f=JSON.parse(s.ext)}catch{f={}}let p={};if(f.webAffiParameters&&typeof f.webAffiParameters=="string")try{p=JSON.parse(f.webAffiParameters)}catch{p={}}return l.get("aff_fcid")&&(p.aeuCID=l.get("aff_fcid")),l.get("aff_fsk")&&(p.affiliateKey=l.get("aff_fsk")),{productId:String(e),_lang:`${g}_${a}`,_currency:d,country:a,province:s?.province||"",city:s?.city||"",channel:s?.channel||"",pdp_ext_f:s?.pdp_ext_f||"",pdpNPI:s?.pdpNPI||"",sourceType:s?.sourceType||"",clientType:"pc",ext:JSON.stringify({foreverRandomToken:f.foreverRandomToken||l.get("terminal_id")||"",site:f.site||n.site||"glo",webAffiParameters:JSON.stringify(p),crawler:!1,"x-m-biz-bx-region":f["x-m-biz-bx-region"]||"",aff_fsk:f.aff_fsk||l.get("aff_fsk")||"",signedIn:u,host:location.host})}}async function LoadAliExpressJsonpInPage(e){return await InstallAliExpressShippingNetworkProbe(),new Promise(a=>{const d=`kd_jsonp_${Date.now()}_${Math.random().toString(36).slice(2)}`,s=l=>{if(l.source!==window)return;const n=l.data;!n||n.source!=="kaldrop-aliexpress-jsonp"||n.requestId!==d||(window.removeEventListener("message",s),a(n))};window.addEventListener("message",s),window.postMessage({source:"kaldrop-aliexpress-jsonp-request",requestId:d,url:e},"*"),setTimeout(()=>{window.removeEventListener("message",s),a({ok:!1,error:"JSONP bridge timed out."})},21e3)})}async function GetShippingInformationFromPdpPcQuery(e,a){const d=[],s=await GetAliExpressLastPdpPcQueryRequestData(),l=GetAliExpressCookieValue("_m_h5_tk");if(!l)return LogAliExpressShippingStep("GetShippingInformation:pdp-missing-token-cookie",{cookieNames:document.cookie.split(/\s*;\s*/).map(h=>h.split("=")[0].trim()).filter(Boolean)}),d;const n=s?._currency||$(".currency").text()||"USD",g=l.split("_")[0],u="12574478",f=location.hostname.split("."),p=f.length>1?f[f.length-1]:"com";for(const h of a){const k=BuildAliExpressPdpRequestData(e,h.code,n,s),t=JSON.stringify(k),w=String(Date.now()),A=GetAliExpressApiSignature(g,w,u,t),x=new URLSearchParams({jsv:"2.5.1",appKey:u,t:w,sign:A,api:"mtop.aliexpress.pdp.pc.query",type:"originaljsonp",v:"1.0",timeout:"15000",dataType:"originaljsonp",callback:"mtopjsonp_placeholder",data:t}),_=`https://acs.aliexpress.${p}/h5/mtop.aliexpress.pdp.pc.query/1.0/?${x.toString()}`;LogAliExpressShippingStep("GetShippingInformation:pdp-request-ready",{country:h.code,url:_,requestData:k});const i=await LoadAliExpressJsonpInPage(_);if(!i.ok){LogAliExpressShippingStep("GetShippingInformation:pdp-request-failed",{country:h.code,error:i.error},"error"),d.push({country:h.name,noShipping:!0});continue}LogAliExpressShippingStep("GetShippingInformation:pdp-response-shape",{country:h.code,ret:i.responseData?.ret,topLevelKeys:Object.keys(i.responseData||{}),dataKeys:Object.keys(i.responseData?.data||{})});const o=ParseAliExpressShippingResponse(i.responseData,h,n);if(LogAliExpressShippingStep("GetShippingInformation:pdp-parsed-row",{country:h.code,parsedRow:o}),d.push(o),o.validationRequired)break}return d}async function GetShippingInformation(e,a,d,s,l){try{LogAliExpressShippingStep("GetShippingInformation:start",{productId:e,countries:a,itemLocation:d,minPrice:s,maxPrice:l,hostname:location.hostname}),(!a||a.length===0)&&(a=["US","UK","AU","ES","FR","NO","DE","HU","IL"],LogAliExpressShippingStep("GetShippingInformation:using-default-countries",{countries:a})),a=a.map(p=>shippingCountries.find(h=>h.code.toLowerCase()===p.toLowerCase())).filter(Boolean),LogAliExpressShippingStep("GetShippingInformation:resolved-countries",{countries:a.map(p=>({code:p.code,name:p.name}))});const n=await GetShippingInformationFromPdpPcQuery(e,a);if(n.length&&n.some(p=>p.validationRequired||p.data&&p.data.length))return LogAliExpressShippingStep("GetShippingInformation:using-pdp-results",{rows:n.length,pdpShipping:n}),n;LogAliExpressShippingStep("GetShippingInformation:fallback-queryExpression",{reason:"PDP request did not return usable shipping rows.",pdpShipping:n});const g=[],u=location.hostname.split("."),f=u.length>1?u[u.length-1]:"com";for(const p of a){const h=typeof s=="number"&&!Number.isNaN(s)?s:13.43,k=typeof l=="number"&&!Number.isNaN(l)?l:52.85;let t="12574478",w=new Date().getTime();const A=$(".currency").text()||"USD";LogAliExpressShippingStep("GetShippingInformation:building-request",{country:p.code,currency:A,itemLocation:d,inputMinPrice:s,inputMaxPrice:l,requestMinPrice:h,requestMaxPrice:k});let x={data:'{"productId":"'+e+'","country":"'+p.code+'","provinceCode":"","cityCode":"","minPrice":'+h+',"maxPrice":'+k+',"lang":"en_US","locale":"en_US","_lang":"en_US","tradeCurrency":"'+A+'","_currency":"'+A+'","quantity":1,"clientType":"pc","userScene":"PC_DETAIL_SHIPPING_PANEL","expressionExt":"{\\"p0\\":240268825,\\"p1\\":618,\\"p10\\":{\\"freeShippingTextAB\\":\\"true\\"},\\"p11\\":\\"default\\",\\"p12\\":false,\\"p13\\":false,\\"p14\\":[],\\"p15\\":false,\\"p17\\":\\"web#GlobalDetail\\",\\"p2\\":\\"isv\\",\\"p3\\":false,\\"p4\\":{\\"OVERSEA_SELLER_LOCATION\\":\\"'+d+'\\"},\\"p5\\":\\"583\\",\\"p6\\":\\"2292\\",\\"p7\\":\\"USD\\",\\"p9\\":[]}","ext":"[{\\"d0\\":\\"3.67\\",\\"d1\\":\\"USD\\",\\"itemScene\\":\\"default\\",\\"p0\\":\\"12000034178875678\\",\\"p1\\":\\"3.61\\",\\"p10\\":[218307,218119,111478,84809,273224],\\"p16\\":true,\\"p18\\":\\"default\\",\\"p3\\":\\"USD\\",\\"p4\\":\\"990000\\",\\"p5\\":\\"0\\",\\"p6\\":\\"null\\",\\"p7\\":\\"{}\\",\\"p8\\":\\"'+d+'\\",\\"p9\\":\\"US $3.61\\"},{\\"d0\\":\\"4.31\\",\\"d1\\":\\"USD\\",\\"itemScene\\":\\"default\\",\\"p0\\":\\"12000034178875679\\",\\"p1\\":\\"4.23\\",\\"p10\\":[218307,218119,111478,84809,273224],\\"p16\\":true,\\"p18\\":\\"default\\",\\"p3\\":\\"USD\\",\\"p4\\":\\"990000\\",\\"p5\\":\\"0\\",\\"p6\\":\\"null\\",\\"p7\\":\\"{}\\",\\"p8\\":\\"US\\",\\"p9\\":\\"US $4.23\\"}]"}'};const _=GetAliExpressCookieValue("_m_h5_tk");if(!_){LogAliExpressShippingStep("GetShippingInformation:missing-token-cookie",{country:p.code,cookieNames:document.cookie.split(/\s*;\s*/).map(v=>v.split("=")[0].trim()).filter(Boolean)},"error"),g.push({country:p.name,noShipping:!0});continue}let i=_.split("_")[0],o=GetAliExpressApiSignature(i,w,t,x.data);const r=new URLSearchParams({jsv:"2.5.1",appKey:t,t:w,sign:o,api:"mtop.aliexpress.itemdetail.queryExpression",v:"1.0",type:"originaljson",dataType:"jsonp"}),c=`https://acs.aliexpress.${f}/h5/mtop.aliexpress.itemdetail.queryexpression/1.0/?${r.toString()}`;LogAliExpressShippingStep("GetShippingInformation:request-ready",{country:p.code,url:c,requestBodyPreview:x.data.slice(0,500)});const m=await fetch(c,{headers:{accept:"application/json","accept-language":"en-US,en;q=0.9","content-type":"application/x-www-form-urlencoded","sec-ch-ua":'"Not.A/Brand";v="8", "Chromium";v="114", "Google Chrome";v="114"',"sec-ch-ua-mobile":"?0","sec-ch-ua-platform":'"Windows"',"sec-fetch-dest":"empty","sec-fetch-mode":"cors","sec-fetch-site":"same-site"},referrer:"https://www.aliexpress.us/",referrerPolicy:"strict-origin-when-cross-origin",body:`data=${encodeURIComponent(x.data)}`,method:"POST",mode:"cors",credentials:"include"});LogAliExpressShippingStep("GetShippingInformation:response-received",{country:p.code,status:m.status,ok:m.ok});const y=await m.text();let S=null;try{S=JSON.parse(y)}catch(v){LogAliExpressShippingStep("GetShippingInformation:response-parse-failed",{country:p.code,status:m.status,responsePreview:y.slice(0,1e3),parseError:v},"error"),g.push({country:p.name,noShipping:!0});continue}LogAliExpressShippingStep("GetShippingInformation:response-shape",{country:p.code,ret:S?.ret,topLevelKeys:Object.keys(S||{}),dataKeys:Object.keys(S?.data||{}),nestedDataKeys:Object.keys(S?.data?.data||{}),resultListLength:Array.isArray(ExtractAliExpressLayoutResultList(S))?ExtractAliExpressLayoutResultList(S).length:0});const C=ParseAliExpressShippingResponse(S,p,A);if(LogAliExpressShippingStep("GetShippingInformation:parsed-row",{country:p.code,parsedRow:C}),g.push(C),C.validationRequired)break}return g}catch(n){return LogAliExpressShippingStep("GetShippingInformation:failed",{productId:e,countries:a,itemLocation:d,minPrice:s,maxPrice:l,error:n},"error"),[]}}async function FulfillShippingInfo(e,a){LogAliExpressShippingStep("FulfillShippingInfo:start",{settings:e,countries:a,productId,productMinPrice,productMaxPrice}),SetShippingLoadingState(!0);try{let d=`
        <table>
            <tr class="shippingTableHeader">
                <td>Country</td>
                <td>Carrier</td>
                <td>Delivery (Days)</td>
                <td>Cost</td>
                <td class="shippingColTracking">Tracking</td>
            </tr>
    `;const s=await GetShippingInformation(productId,a,e.countryCode,productMinPrice,productMaxPrice);LogAliExpressShippingStep("FulfillShippingInfo:raw-shipping-info",{rows:s.length,rawShippingInfo:s});const l=s.find(n=>n.validationRequired);l?d=`
      <div class="shippingValidationMessage">
        <p>AliExpress blocked the shipping request and requires verification.</p>
        <p>${l.verificationUrl?`<a href="${EscapeHTML(l.verificationUrl)}" target="_blank" rel="noopener noreferrer">Open AliExpress verification</a>`:"Open the product page and complete the AliExpress verification prompt."}</p>
        <p>${EscapeHTML(l.reason)}</p>
      </div>
    `:(s.forEach(n=>{if(n.noShipping)d+=`<tr><td>${n.country}</td><td>No shipping</td><td>-</td><td>-</td><td class="shippingColTracking">-</td></tr>`;else{const g=n.data.find(h=>h.carrier.serviceName.toLowerCase().trim()===e.carrier.toLowerCase().trim()),u=[];n.data.forEach(h=>{u.push(h.cost)});const f=n.data.find(h=>h.cost===Math.min(...u));d+=`<tr><td>${n.country}</td>`;let p=g||f;p&&(d+=`<td>${p.carrier.company}</td>
                        <td class="shippingDeliveryCell">${GetShippingDeliveryTagMarkup(p.deliveryDate)}</td>
                        <td>${p.costLabel?p.costLabel:p.cost===0?"Free Shipping":`${p.cost} ${p.currency}`}</td>
                        <td class="shippingColTracking">${p.tracking?'<span class="trackingCheckedIcon"><svg version="1.1" id="Layer_1" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" x="0px" y="0px" viewBox="0 0 122.88 109.76" style="enable-background:new 0 0 122.88 109.76" xml:space="preserve"><g><path class="st0" d="M0,52.88l22.68-0.3c8.76,5.05,16.6,11.59,23.35,19.86C63.49,43.49,83.55,19.77,105.6,0h17.28 C92.05,34.25,66.89,70.92,46.77,109.76C36.01,86.69,20.96,67.27,0,52.88L0,52.88L0,52.88z"/></g></svg></span>':"X"}</td>`),d+="</tr>"}}),d+="</table>"),s.length===0&&(d=`
      <div class="shippingEmptyState">
        <div class="shippingEmptyStateTitle">No shipping information found</div>
        <div class="shippingEmptyStateText">
          Try changing the selected countries or reopening the panel after the page finishes loading.
        </div>
      </div>
    `),LogAliExpressShippingStep("FulfillShippingInfo:render-complete",{rows:s.length,renderedNoShippingMessage:s.length===0}),$(".shippingPanelTableWrapper").html(d),$(".kdConfigurationBlock .chosenCountryWrapper").html(GetSingleSelectDropdownMarkup(shippingCountries.map(n=>({value:n.code,label:n.name})),e.countryCode,"chosenCountry","Select item location")),$(".kdConfigurationBlock .chosenCarrierWrapper").html(GetSingleSelectDropdownMarkup(shippingCarriers.map(n=>({value:n.serviceName,label:n.company})),e.carrier,"chosenCarrier","Select carrier")),$(".kdConfigurationBlock .countriesDropdownWrapper").html(`<select class="countriesDropdown search" multiple="">
        ${shippingCountries.map(n=>`<option ${a.includes(n.code)?"selected":""} value="${n.code}">${n.name}</option>`).join("")}
    </select>`),$(".kdConfigurationBlock .kdSingleDropdown").dropdown(),$(".kdConfigurationBlock .countriesDropdown").dropdown(),$(".kdConfigurationBlock .countriesDropdown .sizer").css("display","none")}finally{SetShippingLoadingState(!1),SetSettingsLoadingState(!1)}}function CreateShippingButton(){$("body").append(`
    <div class="shippingWrapper">
        <div class="shippingPanel">
            <div class="shippingPanelHeader">
                <div class="shippingPanelTitleBlock">
                    <div class="shippingPanelTitle">Shipping Overview</div>
                    <div class="shippingPanelSubtitle">Compare delivery options by country</div>
                </div>
                <div class="shippingPanelButtons">
                    <div class="shippingPanelButton shippingPanelConfigureButton">
                        <svg version="1.1" id="Layer_1" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" x="0px" y="0px" width="29.957px" height="122.88px" viewBox="0 0 29.957 122.88" enable-background="new 0 0 29.957 122.88" xml:space="preserve"><g><path fill-rule="evenodd" clip-rule="evenodd" d="M14.978,0c8.27,0,14.979,6.708,14.979,14.979c0,8.27-6.709,14.976-14.979,14.976 C6.708,29.954,0,23.249,0,14.979C0,6.708,6.708,0,14.978,0L14.978,0z M14.978,92.926c8.27,0,14.979,6.708,14.979,14.979 s-6.709,14.976-14.979,14.976C6.708,122.88,0,116.175,0,107.904S6.708,92.926,14.978,92.926L14.978,92.926z M14.978,46.463 c8.27,0,14.979,6.708,14.979,14.979s-6.709,14.978-14.979,14.978C6.708,76.419,0,69.712,0,61.441S6.708,46.463,14.978,46.463 L14.978,46.463z"/></g></svg>
                    </div>
                    <div class="shippingPanelButton shippingPanelCloseButton">
                        <svg version="1.1" id="Layer_1" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" x="0px" y="0px" width="122.878px" height="122.88px" viewBox="0 0 122.878 122.88" enable-background="new 0 0 122.878 122.88" xml:space="preserve"><g><path d="M1.426,8.313c-1.901-1.901-1.901-4.984,0-6.886c1.901-1.902,4.984-1.902,6.886,0l53.127,53.127l53.127-53.127 c1.901-1.902,4.984-1.902,6.887,0c1.901,1.901,1.901,4.985,0,6.886L68.324,61.439l53.128,53.128c1.901,1.901,1.901,4.984,0,6.886 c-1.902,1.902-4.985,1.902-6.887,0L61.438,68.326L8.312,121.453c-1.901,1.902-4.984,1.902-6.886,0 c-1.901-1.901-1.901-4.984,0-6.886l53.127-53.128L1.426,8.313L1.426,8.313z"/></g></svg>
                    </div>
                </div>
            </div>
            <div class="shippingPanelTableWrapper">${GetShippingLoadingMarkup()}</div>
        </div>
        <div class="checkShipping">
            <div class="insideButton insideButtonHover shippingButtonLoading">
                <span class="insideButtonIcon insideButtonIconHover">
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M3.5 7.5h10v8h-10z"></path>
                        <path d="M13.5 10h3.4l2.6 2.9v2.6h-6z"></path>
                        <path d="M7.5 17.5a1.75 1.75 0 1 1 0 3.5a1.75 1.75 0 0 1 0-3.5Z"></path>
                        <path d="M17.5 17.5a1.75 1.75 0 1 1 0 3.5a1.75 1.75 0 0 1 0-3.5Z"></path>
                        <path d="M5.5 10.5h4"></path>
                        <path d="M16.25 12.5h1.35"></path>
                    </svg>
                </span>
                <span>Shipping</span>
            </div>
        </div>
    </div>`),SetShippingLoadingState(!0),$("body").append(`
        <div id="kdConfigureWrapper">
            <div class="kdConfigureLoadingState"></div>
            <div id="kdConfigureHeader">
                <div id="kaldrop_configure_title">Settings</div>
                <div class="shippingPanelButton kdConfigureCloseButton">
                    <svg version="1.1" id="Layer_1" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" x="0px" y="0px" width="122.878px" height="122.88px" viewBox="0 0 122.878 122.88" enable-background="new 0 0 122.878 122.88" xml:space="preserve"><g><path d="M1.426,8.313c-1.901-1.901-1.901-4.984,0-6.886c1.901-1.902,4.984-1.902,6.886,0l53.127,53.127l53.127-53.127 c1.901-1.902,4.984-1.902,6.887,0c1.901,1.901,1.901,4.985,0,6.886L68.324,61.439l53.128,53.128c1.901,1.901,1.901,4.984,0,6.886 c-1.902,1.902-4.985,1.902-6.887,0L61.438,68.326L8.312,121.453c-1.901,1.902-4.984,1.902-6.886,0 c-1.901-1.901-1.901-4.984,0-6.886l53.127-53.128L1.426,8.313L1.426,8.313z"/></g></svg>
                </div>
            </div>
            <div class="kdConfigurationBlock">
                <table>
                    <tr>
                        <td>Default Item Location:</td>
                        <td>
                            <div class="kdSingleSelectWrapper chosenCountryWrapper"></div>
                        </td>
                    </tr>
                    <tr>
                        <td>Carrier:</td>
                        <td>
                            <div class="kdSingleSelectWrapper chosenCarrierWrapper"></div>
                        </td>
                    </tr>
                    <tr>
                        <td>Countries:</td>
                        <td class='countriesDropdownWrapper'>
                            <select class="countriesDropdown search" multiple=""></select>
                        </td>
                    </tr>
                </table>
                <button class="kdSaveConfigurationButton">Save</button>
                <span class='kdSaveConfigurationStatus'></span>
            </div>
        </div>
    `),$("body").append(`
        <div id="kdConfigurationBackdrop"></div>
    `),SetSettingsLoadingState(!0),WaitForElement(".at-panel-aside-wrapper").then(()=>{$(".shippingWrapper").css("bottom","6rem")}).catch(()=>{}),$(".kdSaveConfigurationButton").click(()=>{const d=$(".kdConfigurationBlock .chosenCountry").val(),s=$(".kdConfigurationBlock .chosenCarrier").val(),l=$(".kdConfigurationBlock .countriesDropdown option:selected");if(d&&s&&l.length){const n=shippingCountries.find(g=>g.code.toLowerCase()===d.toLowerCase());if(n){const g=shippingCarriers.find(u=>u.serviceName.toLowerCase()===s.toLowerCase());if(g){const u=l.map((p,h)=>h.value),f=Array.from(u.filter((p,h)=>shippingCountries.find(k=>k.code.toLowerCase()===h.toLowerCase())));f.length?(SetShippingLoadingState(!0,"Refreshing shipping information..."),SetSettingsLoadingState(!0,"Saving configuration..."),browser.runtime.sendMessage({action:"save_shipping_configuration",country:n.code,carrier:g.serviceName,countries:f})):SetSaveConfigurationStatus("No valid countries were selected, you must choose at least one!",!1)}else SetSaveConfigurationStatus("No valid carrier was selected!",!1)}else SetSaveConfigurationStatus("No valid default item location was selected!",!1)}else SetSaveConfigurationStatus("Something went wrong!",!1)});let e=!1;const a=()=>{e=!e,e?($(".checkShipping .insideButton").addClass("checkedInsideButton"),$(".checkShipping .insideButton").removeClass("insideButtonHover"),$(".checkShipping .insideButton .insideButtonIcon").removeClass("insideButtonIconHover"),$(".checkShipping .insideButton .insideButtonIcon").addClass("checkedInsideButtonIcon"),$(".shippingPanel").css("display","flex")):($(".checkShipping .insideButton").removeClass("checkedInsideButton"),$(".checkShipping .insideButton").addClass("insideButtonHover"),$(".checkShipping .insideButton .insideButtonIcon").addClass("insideButtonIconHover"),$(".checkShipping .insideButton .insideButtonIcon").removeClass("checkedInsideButtonIcon"),$(".shippingPanel").css("display","none"))};$(".checkShipping .insideButton").click(()=>{a()}),$(".shippingPanelCloseButton").click(()=>{a()}),$(".shippingPanelConfigureButton").click(()=>{ShowConfigureModal()}),$(".kdConfigureCloseButton").click(()=>{HideConfigureModal()}),$("#kdConfigurationBackdrop").click(()=>{HideConfigureModal()})}function SetSaveConfigurationStatus(e,a=!0,d=!1){d?$(".kdSaveConfigurationStatus").css("display","none"):($(".kdSaveConfigurationStatus").css("display","block"),a?($(".kdSaveConfigurationStatus").css("color","green"),$(".kdSaveConfigurationStatus").html(e)):($(".kdSaveConfigurationStatus").css("color","red"),$(".kdSaveConfigurationStatus").html(e)))}function ShowConfigureModal(){$("#kdConfigureWrapper").css("display","flex"),$("#kdConfigurationBackdrop").css("display","block")}function HideConfigureModal(){$("#kdConfigureWrapper").css("display","none"),$("#kdConfigurationBackdrop").css("display","none"),SetSettingsLoadingState(!1),SetSaveConfigurationStatus("",!1,!0)}const FixNonShownVariations=e=>{let a=!1;if(e&&e.length>0){let l=null;a=e.find(({id:n})=>l===null&&n>0||l!==null&&l>=0&&l!==n-1?!0:(l=n,!1))}return!a||Array.from(document.querySelectorAll(".sku-title")).find(l=>l?/Ships From[:]*/gi.test(l.innerText.trim())||/ספינות מ[:]*/gi.test(l.innerText.trim()):!1)?e:e.map((l,n)=>({...l,id:n}))},ALIEXPRESS_SKU_ITEM_SELECTOR='[class*="sku-item--image--"], [class*="sku-item--text--"], [data-sku-col]',ALIEXPRESS_SKU_WAIT_SELECTOR=`${ALIEXPRESS_SKU_ITEM_SELECTOR}, .sku-col, .sku-property-item`;function IsAliExpressShipsFromTitle(e){return/Ships From[:]*/gi.test(e)||/ספינות מ[:]*/gi.test(e)}function GetAliExpressSkuItemQuery(){return document.querySelector(ALIEXPRESS_SKU_ITEM_SELECTOR)?ALIEXPRESS_SKU_ITEM_SELECTOR:document.querySelector(".sku-col")?".sku-col":".sku-property-item"}function WrapAliExpressSkuItems(e){$.each($(e),function(){$(this).closest(".kaldrop_item_wrapper").length||$(this).wrap("<div class='kaldrop_item_wrapper'></div>")})}function AppendAliExpressDeleteButtons(e,a,d){let s=-1;$.each($(a),function(l){IsAliExpressShipsFromTitle($(this).text())&&(s=l)}),$.each($(d),function(l){l!==s&&$.each($(this).find(e),function(n){const g=$(this);g.attr("v_uid")||g.siblings(".delete_button_wrapper").length||(g.css("margin","2px"),g.attr("v_uid",`${l}-${n}`),$(GetDeleteWrapperHTML(`${l}-${n}`)).insertAfter(g))})})}function InjectAliExpressDeleteButtons(){const e=GetAliExpressSkuItemQuery();if(WrapAliExpressSkuItems(e),e===ALIEXPRESS_SKU_ITEM_SELECTOR)return AppendAliExpressDeleteButtons(e,'[class*="sku-item--title--"]','[class*="sku-item--property--"]'),$(e).length>0;if(e===".sku-col")return AppendAliExpressDeleteButtons(e,".sku-title",".sku-row"),$(e).length>0;let a=!1;return $.each($(".sku-property"),function(d){const s=$(this).find(".sku-title").text();(/Ships From[:]*/gi.test(s)==!1||/ספינות מ[:]*/gi.test(s)==!1)&&$.each($(this).find(e),function(l){const n=$(this);n.attr("v_uid")||n.siblings(".delete_button_wrapper").length||(n.css("margin","2px"),n.attr("v_uid",`${d}-${l}`),$(GetDeleteWrapperHTML(`${d}-${l}`)).insertAfter(n),a=!0)})}),a||$(e).length>0}function AddEditElements(){data.variations=FixNonShownVariations(data.variations);const e=()=>{AddEditItems(data)};if(InjectAliExpressDeleteButtons()){e();return}WaitForElement(ALIEXPRESS_SKU_WAIT_SELECTOR,15e3,!0).then(()=>{InjectAliExpressDeleteButtons(),e()}).catch(()=>{})}function GetProductPrices(e,a,d){const s=document.all[0].outerHTML,l=/<script>\s*window\.runParams = {\s*data:\s*(.+(?=\s*,\s*csrfToken))/;let n=s.match(l),g=0;if(!n||n.length<2){const f=/<script>[\s\S.]+?(?=window\._dida_config_\._init_data_)window\._dida_config_\._init_data_\s*\=\s*(.+?(?=<\/script>))/;if(n=s.match(f),!n||n.length<2)return e;n[1]=n[1].replace(/{\s*data:\s*{/g,'{ "data": {'),g=1}const u=f=>{let{skuActivityAmount:p}=f;if(p||(p={},f.skuCalPrice&&(p.skuCalPrice=f.skuCalPrice),f.skuAmount?.formatedAmount&&(p.formatedAmount=f.skuAmount.formatedAmount)),!p||!Object.keys(p).length)return!1;const{actSkuMultiCurrencyDisplayPrice:h,actSkuMultiCurrencyCalPrice:k,actSkuCalPrice:t,skuMultiCurrencyCalPrice:w,formatedAmount:A,skuCalPrice:x}=p;if(!h&&!k&&!t&&!w&&!A&&!x)return!1;let _=null;if(h?_=h:k?_=k:t?_=t:w?_=w:A?_=A:x&&(_=x),!_)return!1;const i=/[\d\,\.]+/g,o=_.match(i);if(!o||o.length<1||isNaN(o[0]))return!1;const r=Number(o[0].replace(/,/,"."));return isNaN(r)?!1:r.toFixed(2)};try{const f=JSON.parse(n[1]);if(!f)return e;let p=null;if(g===0){const{skuModule:t}=f;if(!t||!t.skuPriceList||!t.skuPriceList.length)return e;p=t.skuPriceList}else g===1&&(p=f.data.data.sku_2257.fields.skuList);if(!p)return e;const k=p.filter(({skuPropIds:t})=>{if(!t||!t.length)return!1;if(!/,/g.test(t))return!0;const w=t.split(/,/g);return!w||!w.length||w.length<a?!1:a>=0?w[a]===d:!0}).filter(({skuVal:t})=>{const{availQuantity:w}=t;if(!w||w===0)return!1;const A=u(t);return A?A>0:!1});return!k||!k.length?e:k.map(({skuPropIds:t,skuVal:w})=>{let A=null;return/,/g.test(t)?(A=t.split(/,/g),a>=0&&A.splice(a,1)):A=[t],{ids:A,price:u(w)}})}catch{return e}}function GetProductDescURL(){try{let e=/<script>\s*window.runParams = {([\s\S]*};\s*)<\/script>/;const d=document.all[0].outerHTML.match(e);return e=/descriptionUrl":"(.+?(?="))/,e.exec(d[1])[1]}catch{return null}}function GetProductDescription(e){return new Promise((a,d)=>{try{e.description="",e.desc_images=[];let s=/<script>\s*window.runParams = {([\s\S]*};\s*)<\/script>/;const n=document.all[0].outerHTML.match(s);s=/descriptionUrl":"(.+?(?="))/;const g=s.exec(n[1])[1];if(!g)return a(e);const u=`${g}&v=1`;fetch(u,{method:"GET",headers:{"Content-Type":"application/json",Accept:"application/json, text/plain, */*"}}).then(f=>{if(f.status===200)f.text().then(p=>{if(p.length){let h;e.description=StripHTMLTagsAndRemoveBlankLines(p),(h=GetImagesFromDescription(p))&&(e.desc_images=h)}else return a(e)}).catch(p=>a(e));else return a(e)}).catch(f=>a(e))}catch{a(e)}})}
/* ---- KalDrop local: real AliExpress page data merge ---- */

function UpgradeAliExpressImageUrl(url){
  let u=String(url||'').trim();
  if(!u)return '';
  if(u.startsWith('//'))u='https:'+u;
  u=u.replace(/(\.(?:jpg|jpeg|png|webp))_\d+x\d+\.(?:jpg|jpeg|png|webp)(?=$|[?#])/i,'$1');
  return /^https?:\/\//i.test(u)?u:'';
}
function ScrapeAliExpressTitle(){
  let t='';
  const heading=document.querySelector('#product-title h1, h1, [class*="title--title"], [class*="product-title"]');
  if(heading&&heading.textContent)t=heading.textContent.trim();
  if(!t){
    const meta=document.querySelector('meta[property="og:title"]');
    if(meta)t=(meta.getAttribute('content')||'').trim();
  }
  return t.replace(/\s+/g,' ').slice(0,200);
}
function ScrapeAliExpressMainImages(){
  const images=[],seen=new Set();
  const add=(raw)=>{
    const u=UpgradeAliExpressImageUrl(raw);
    if(u&&!seen.has(u)){seen.add(u);images.push(u);}
  };
  const og=document.querySelector('meta[property="og:image"]');
  if(og)add(og.getAttribute('content'));
  const gallery=document.querySelector('[class*="gallery"], [class*="image-view"], [class*="imageWrapper"], [class*="slider--"], [class*="thumbnail"]');
  const scope=gallery?(gallery.closest('[class*="gallery"], [class*="image-view"], [class*="imageWrapper"]')||gallery.parentElement||gallery):document.body;
  if(scope)scope.querySelectorAll('img').forEach((img)=>add(img.currentSrc||img.src));
  if(images.length<2){
    document.querySelectorAll('[class*="thumbnail"] img, [class*="image-list"] img, [class*="slider"] img').forEach((img)=>{
      if(images.length<12)add(img.currentSrc||img.src);
    });
  }
  return images.filter((u)=>/aliexpress-media|alicdn|ae-pic/i.test(u)).slice(0,12);
}
function KdCleanVariationText(e){return String(e==null?'':e).replace(/<br\s*\/?>/gi,' ').replace(/<[^>]+>/g,' ').replace(/[\u00a0\s]+/g,' ').trim()}function KdFirstVariationValue(e,t){for(const n of t)if(e&&e[n]!==void 0&&e[n]!==null&&e[n]!=='')return e[n];return''}function KdCanonicalVariationKey(e){let t=KdCleanVariationText(e).toLowerCase().replace(/[\s_:;,\-\/]+/g,'');return t==='colour'||t==='colours'?'color':t==='sizes'?'size':t==='qty'?'quantity':t}function KdVariationImageFrom(e){const t=e&&typeof e==='object'?KdFirstVariationValue(e,['url','src','imageUrl','imgUrl','picUrl','imagePath','path','img']):e,n=KdCleanVariationText(t).replace(/^\/\//,'https:');return /^https?:|^data:image/i.test(n)?n:''}function KdVariationPriceFrom(e){const t=(KdCleanVariationText(e).match(/\d+(?:[.,]\d+)?/)||[])[0];return t?t.replace(',','.'):''}function KdVariationOptionList(e){if(Array.isArray(e))return e.map(t=>t&&typeof t==='object'?t:{name:String(t)});if(e&&typeof e==='object')return Object.entries(e).map(([t,n])=>n&&typeof n==='object'?{name:t,...n}:{name:t,value:n});return[]}function KdFlattenVariationGroups(e,t=[],n=0){if(!e||n>7||typeof e!=='object')return t;if(Array.isArray(e)){e.forEach(a=>KdFlattenVariationGroups(a,t,n+1));return t}const r=['name','title','label','propName','propertyName','attributeName','skuPropName','displayName','key'].some(a=>e[a]!==void 0&&e[a]!==null&&e[a]!==''),i=['options','values','list','items','skuProps','propValues','valueList','children','data','optionList'].some(a=>Array.isArray(e[a])||e[a]&&typeof e[a]==='object');if(r&&i){t.push(e);return t}let o=!1;for(const a of ['variations','variationList','skuProps','props','groups','attributes','attributeList','skuList','skus','data','list','items','values','options'])if(e[a]){KdFlattenVariationGroups(e[a],t,n+1),o=!0}if(!o){const a=Object.values(e).filter(a=>a&&typeof a==='object');a.length&&a.length<=30?a.forEach(a=>KdFlattenVariationGroups(a,t,n+1)):t.push(e)}return t}function KdNormalizeVariationGroups(e,t=''){const n=[],r=new Map();for(const i of KdFlattenVariationGroups(e)){let o=KdCleanVariationText(KdFirstVariationValue(i,['name','title','label','propName','propertyName','attributeName','skuPropName','displayName','key'])).replace(/[:：]\s*$/,'');if(!o||o.length>60)continue;const a=KdCanonicalVariationKey(o);if(!a)continue;const s=KdVariationOptionList(KdFirstVariationValue(i,['options','values','list','items','skuProps','propValues','valueList','children','data','optionList','variations','attributes']));if(!s.length)continue;let l=r.get(a);if(!l){l={id:String(n.length),name:o,options:[],source:i.source||t},n.push(l),r.set(a,l)}for(const c of s){if(!c||typeof c!=='object')continue;const d=KdCleanVariationText(KdFirstVariationValue(c,['name','value','propValue','attributeValue','skuValue','title','label','displayName','text','optionName','valueName']));if(!d||d.length>80||/[:：]\s*$/.test(d)||/^(select|selected|default|more|other|none|n\/a|-)$/i.test(d))continue;if(l.options.some(e=>e.name.toLowerCase()===d.toLowerCase()))continue;const u=KdCleanVariationText(KdFirstVariationValue(c,['id','skuId','sku','valueId','vid','propValueId','optionId','code']))||o+'-'+l.options.length,g=KdVariationImageFrom(KdFirstVariationValue(c,['img','image','imageUrl','imgUrl','picUrl','imagePath','src','url'])),f=KdVariationPriceFrom(KdFirstVariationValue(c,['price','skuPrice','formatedPrice','formattedPrice','salePrice','activityPrice'])),v={index:l.options.length,id:u,sku:KdCleanVariationText(KdFirstVariationValue(c,['sku','skuId','skuCode']))||u,name:d,price:f};g&&(v.img={url:g,dom:'',path:''}),l.options.push(v)}}return n.filter(e=>e.options.length).map((e,t)=>(e.id=String(t),e))}function KdMergeVariationGroups(...e){const t=[],n=new Map();for(const r of e)for(const i of Array.isArray(r)?r:[]){const o=KdNormalizeVariationGroups([i],i.source||'merge')[0];if(!o)continue;const a=KdCanonicalVariationKey(o.name);let s=n.get(a);if(!s){s={id:String(t.length),name:o.name,options:[],source:o.source||''},t.push(s),n.set(a,s)}for(const e of o.options){const r=e.name.toLowerCase(),i=s.options.find(e=>e.name.toLowerCase()===r);i?(i.img=i.img||e.img,i.price=i.price||e.price,i.img||delete i.img,s.source=s.source||o.source):(e.index=s.options.length,s.options.push(e),s.source=s.source||o.source)}}return t}function KdVariationsFromEmbeddedAliData(){
  const groups=[];
  // ── Window globals: all known AliExpress data stores (2022-2025) ──
  const globalSources=[
    ['runParams',typeof window!=='undefined'&&window.runParams],
    ['DCData',typeof window!=='undefined'&&window._d_c_&&window._d_c_.DCData],
    ['__NEXT_DATA__',typeof window!=='undefined'&&window.__NEXT_DATA__],
    ['__ICE_DATA__',typeof window!=='undefined'&&window.__ICE_DATA__],
    ['__INITIAL_STATE__',typeof window!=='undefined'&&window.__INITIAL_STATE__],
    ['__GLOBAL_DATA__',typeof window!=='undefined'&&window.__GLOBAL_DATA__],
    ['pageData',typeof window!=='undefined'&&window.pageData],
    ['__data__',typeof window!=='undefined'&&window.__data__],
    ['skuBase',typeof window!=='undefined'&&window.skuBase],
    ['skuProps',typeof window!=='undefined'&&window.skuProps],
    ['skuMap',typeof window!=='undefined'&&window.skuMap],
    ['variations',typeof window!=='undefined'&&window.variations],
    ['AE_SDK_PARAM',typeof window!=='undefined'&&window.AE_SDK_PARAM],
    ['__pageProductDetailData__',typeof window!=='undefined'&&window.__pageProductDetailData__],
    ['detailData',typeof window!=='undefined'&&window.detailData],
    ['pdpData',typeof window!=='undefined'&&window.pdpData],
  ];
  for(const [label,value] of globalSources){
    if(value&&typeof value==='object')groups.push(...KdNormalizeVariationGroups(value,label));
  }
  // ── Targeted AliExpress runParams parser (most reliable source) ──
  // runParams.data.skuBase.props or runParams.data.skuModule.skuPropList
  // Each prop: {skuPropName, skuPropertyList:[{propValueName,imgUrl,...}]}
  const extractRunParamsVariations=(root,label)=>{
    if(!root||typeof root!=='object')return;
    // Try multiple known paths where AliExpress stores SKU properties
    const paths=[
      ()=>root?.data?.skuBase?.props,
      ()=>root?.data?.skuModule?.skuPropList,
      ()=>root?.skuBase?.props,
      ()=>root?.skuModule?.skuPropList,
      ()=>root?.data?.productDetail?.skuBase?.props,
      ()=>root?.data?.productDetail?.skuModule?.skuPropList,
      ()=>root?.pageData?.data?.skuBase?.props,
      ()=>root?.pageData?.data?.skuModule?.skuPropList,
      ()=>root?.result?.data?.skuBase?.props,
      ()=>root?.result?.skuBase?.props,
    ];
    for(const getPath of paths){
      let propList;
      try{propList=getPath();}catch{continue;}
      if(!Array.isArray(propList)||!propList.length)continue;
      // Normalize: AliExpress prop list → standard variation group format
      const normalized=propList.map((prop,pi)=>{
        const name=KdCleanVariationText(
          prop.skuPropName||prop.propName||prop.name||prop.attributeName||prop.displayName||''
        );
        if(!name||name.length>60)return null;
        const optSrc=prop.skuPropertyList||prop.propValueList||prop.values||prop.options||prop.list||[];
        const options=Array.isArray(optSrc)?optSrc.map((opt,oi)=>{
          const optName=KdCleanVariationText(
            opt.propValueName||opt.name||opt.value||opt.displayName||opt.attributeValue||''
          );
          if(!optName||optName.length>80)return null;
          const imgRaw=opt.skuPropertyImagePath||opt.imgUrl||opt.imageUrl||opt.img||opt.image||opt.picUrl||'';
          const imgUrl=String(imgRaw||'').replace(/^\/\//,'https://');
          const result={
            index:oi,
            id:String(opt.propValueId||opt.valueId||opt.id||name+'-'+oi),
            sku:String(opt.propValueId||opt.valueId||opt.id||name+'-'+oi),
            name:optName,
            price:KdVariationPriceFrom(opt.skuPrice||opt.price||'')
          };
          if(/^https?:/i.test(imgUrl))result.img={url:imgUrl,dom:'',path:''};
          return result;
        }).filter(Boolean):[];
        if(!options.length)return null;
        return{id:String(pi),name,options,source:label+'.runParams'};
      }).filter(Boolean);
      if(normalized.length){groups.push(...normalized);return;}// found — stop
    }
  };
  for(const [label,value] of globalSources){
    if(value&&typeof value==='object')extractRunParamsVariations(value,label);
  }
  // ── Keys to look for inside nested objects ──
  const nestedKeys=[
    'skuBase','skuProps','skuMap','skuModule','skuPropList','skuPropMap',
    'variations','variationList','skuList','productSkus','skuVOList','skuAttributeList',
    'props','productProps','itemDO','pageData','detailData','productDetail',
    'product','skuInfo','propList','properties','attributeList','sku',
    'skuSpecList','specList','propTree','skuTree','propertyList',
  ];
  const tryNested=(value,label,depth=0)=>{
    if(!value||typeof value!=='object'||depth>5)return;
    for(const key of nestedKeys){
      const child=value[key];
      if(child&&typeof child==='object'){
        groups.push(...KdNormalizeVariationGroups(child,label+'.'+key));
        tryNested(child,label+'.'+key,depth+1);
      }
    }
  };
  for(const [label,value] of globalSources){
    if(value&&typeof value==='object')tryNested(value,label);
  }
  // ── Inline <script> tags — scan for JSON blobs containing sku/variation data ──
  const scriptTrigger=/\b(skuBase|skuProps|skuMap|skuModule|skuPropList|skuPropertyList|propValueName|variations|productProps|propList|skuSpecList|propertyList|specList|runParams|skuPropName)\b/;
  const allScriptKeys=[...nestedKeys,'runParams','data','result','pageData'];
  document.querySelectorAll('script:not([src])').forEach(script=>{
    const text=String(script.textContent||'');
    // JSON-LD: standard product schema
    try{
      if(/application\/ld\+json/i.test(script.type||'')){
        const json=JSON.parse(text);
        const variants=json.hasVariant||json.variants||json.additionalProperty||[];
        if(variants.length)groups.push(...KdNormalizeVariationGroups(variants,'ld+json'));
        // Also check for color/size in offers
        if(Array.isArray(json.offers)){
          const colorSet=new Set(),sizeSet=new Set();
          json.offers.forEach(o=>{if(o.itemOffered&&o.itemOffered.color)colorSet.add(o.itemOffered.color);if(o.itemOffered&&o.itemOffered.size)sizeSet.add(o.itemOffered.size);});
          if(colorSet.size>1)groups.push(...KdNormalizeVariationGroups([{name:'Color',options:[...colorSet].map(c=>({name:c}))}],'ld+json-offers'));
          if(sizeSet.size>1)groups.push(...KdNormalizeVariationGroups([{name:'Size',options:[...sizeSet].map(s=>({name:s}))}],'ld+json-offers'));
        }
        return;
      }
    }catch{}
    if(!scriptTrigger.test(text))return;
    for(const key of allScriptKeys){
      // Match both "key": {... and window.key = {... and var key={...
      const pattern=new RegExp('(?:"'+key+'"\\s*:|\\b'+key+'\\s*[:=])\\s*','g');
      let count=0;
      let match;
      while((match=pattern.exec(text))&&count<15){
        count++;
        const rest=text.slice(pattern.lastIndex);
        const bracket=rest.search(/[\[{]/);
        if(bracket<0||bracket>50)continue;
        const raw=KdExtractBalancedJson(rest.slice(bracket));
        if(!raw||raw.length<10)continue;
        try{
          const parsed=JSON.parse(raw);
          groups.push(...KdNormalizeVariationGroups(parsed,key));
          tryNested(parsed,key);
        }catch{}
      }
    }
  });
  // ── data-* attributes on the page (AliExpress sometimes embeds sku data here) ──
  document.querySelectorAll('[data-sku-props],[data-sku-info],[data-product-info],[data-pdp-sku]').forEach(el=>{
    for(const attr of ['data-sku-props','data-sku-info','data-product-info','data-pdp-sku']){
      const val=el.getAttribute(attr);
      if(!val)continue;
      try{const parsed=JSON.parse(val);groups.push(...KdNormalizeVariationGroups(parsed,attr));tryNested(parsed,attr);}catch{}
    }
  });
  return KdNormalizeVariationGroups(groups,'json');
}function KdExtractBalancedJson(e){const t=e[0],n=t==='['?']':t==='{'?'}':'';if(!n)return'';let r=0,i=!1,o=!1;for(let a=0;a<e.length;a++){const s=e[a];if(i){if(o)o=!1;else if(s==='\\')o=!0;else if(s==='"')i=!1;continue}if(s==='"'){i=!0;continue}if(s===t)r++;else if(s===n&&--r===0)return e.slice(0,a+1)}return''}function KdVariationsFromTitle(e){const t=KdCleanVariationText(e);if(!t)return[];const n=[],r=(t.match(/\d\s*(inches|inch|in|cm|mm)\b|"/i)||[]),i=r[1]?r[1].replace(/^in(?:ches)?$/i,'inch').toLowerCase():r[0]||'';const o=(r,a,s,l=45)=>{const c=t.slice(Math.max(0,r.index-l),r.index).toLowerCase(),d=(/[\/,|｜]/.test(r[0])?r[0].split(/\s*[\/,|｜]\s*/):r[0].split(/\s+/)).map(e=>KdCleanVariationText(e)).filter(Boolean);if(d.length<2||d.length>20)return;const u=s||(/inches|inch|\bcm\b|\bmm\b|"/i.test(r[0])?((r[0].match(/inches|inch|\bcm\b|\bmm\b|"/i)||[''])[0].replace(/^in(?:ches)?$/i,'inch')||'').toLowerCase():i),g=/colou?r|颜色/.test(c)?'Color':/size|inch|screen|寸/.test(c)?'Size':/storage|memory|capacity|\bgb\b|\btb\b/.test(c)?'Storage':/quantity|pcs|pieces|pack|set|count/.test(c)?'Quantity':/plug|voltage/.test(c)?'Plug Type':/model/.test(c)?'Model':a,f=u?d.map(e=>{const m=u==='inch'?String(e).replace(/\s*inches$/i,' inch'):String(e);return m.toLowerCase().endsWith(u.toLowerCase())?m:m+' '+u}):d;n.push({id:String(n.length),name:g,options:f.map((e,t)=>({index:t,id:g+'-'+t,sku:g+'-'+t,name:e,price:''})),source:'title'})};for(const e of t.matchAll(/(?:\d{1,4}(?:\.\d+)?\s*(?:inches|inch|in|"|cm|mm)?\s*[\/,|｜]\s*){1,}\d{1,4}(?:\.\d+)?\s*(?:inches|inch|in|"|cm|mm)?/gi))o(e,'Size',i);for(const e of t.matchAll(/(?:\b\d{1,4}\s+){1,11}\d{1,4}\s*(?:inches|inch|in|"|cm|mm)\b/gi)){const f=e[0].replace(/\s*(?:inches|inch|in|cm|mm|")\s*$/i,'').trim(),l=f.split(/\s+/).filter(Boolean);if(l.length<2||l.length>12||l.some(a=>!/^\d{1,4}$/.test(a)||Number(a)<10||Number(a)>300))continue;const c=t.slice(Math.max(0,e.index-45),e.index+e[0].length+30).toLowerCase();if(!i&&!/size|screen|inch|寸/.test(c))continue;o({0:f,index:e.index},'Size',i)}for(const e of t.matchAll(/(?:\d{1,4}\s*(?:gb|tb|g)\s*[\/,]\s*){1,}\d{1,4}\s*(?:gb|tb|g)?/gi))o(e,'Storage','');for(const e of t.matchAll(/(?:\d{1,4}\s*[\/,]\s*){1,}\d{1,4}\s*(?:pcs|pc|pieces|pack|set)/gi))o(e,'Quantity','');for(const e of t.matchAll(/\b(?:EU|US|UK|AU)(?:\s*Plug)?(?:\s*[\/,]\s*(?:EU|US|UK|AU)(?:\s*Plug)?)+\b/gi))o(e,'Plug Type','');for(const e of t.matchAll(/\b[A-Z]{1,4}\d{2,6}(?:\s*[\/,]\s*[A-Z]{1,4}\d{2,6})+\b/g))o(e,'Model','');const a=n.find(e=>e.name==='Size');if(a)for(const e of t.matchAll(/\b(\d{1,4}(?:\.\d+)?)\s*(inches|inch|in|"|cm|mm)\b/gi)){const n=e[1]+' '+e[2].replace(/^in(?:ches)?$/i,'inch').toLowerCase();a.options.some(e=>e.name.toLowerCase()===n.toLowerCase())||a.options.push({index:a.options.length,id:'Size-'+a.options.length,sku:'Size-'+a.options.length,name:n,price:'',source:'title'})}const s=[];for(const e of ['black','white','blue','red','green','pink','yellow','gold','golden','silver','grey','gray','purple','brown','beige','transparent','multicolor'])new RegExp('\\b'+e+'\\b','i').test(t)&&!s.some(t=>t.toLowerCase()===e.toLowerCase())&&s.push(e);return s.length>=2&&n.push({id:String(n.length),name:'Color',options:s.map((e,t)=>({index:t,id:'Color-'+t,sku:'Color-'+t,name:e,price:'',source:'title'})),source:'title'}),KdNormalizeVariationGroups(n,'title').slice(0,5)}
function KdVariationLabelAllowed(e){
  const s=String(e||'').trim();
  if(!s||s.length>60)return false;
  // STRICT: only labels that are genuine purchasable variation dimensions.
  // Keep this list SHORT — false positives (seller info, specs, etc.) are
  // far worse than false negatives. Item specifics go in specs[], not variations[].
  const ALLOW=/\b(?:(?:cabinet\s*)?colou?r|(?:screen\s*)?size|voltage|plug(?:\s*type)?|model(?:\s*number)?|storage|capacity|memory|quantity|pcs|pieces|pack(?:age)?|material|颜色|尺寸|电压|插头|型号|容量|数量|规格)\b/i;
  if(!ALLOW.test(s))return false;
  // Hard-block anything that's clearly NOT a variation
  const BLOCK=/(?:store|shop|seller|feedback|follower|rating|review|sold|discount|coupon|tax|delivery|shipping|payment|location|brand|condition|price|sku|item\s*id|product\s*id|source|background|font|border|margin|padding|positive|choice|select\s*option|please)/i;
  if(BLOCK.test(s))return false;
  // Block JS/CSS fragments
  if(/[{};()=>]|getQueryString|\bfunction\b/.test(s))return false;
  return true;
}
function KdVariationValueAllowed(e){return !/^[#.]|[\{\};]|=>|\bgetQueryString\b|\bfunction\b|\boriginaljsonp\b|\b(?:px|rem|em)\b|['"]|\b(?:undefined|null|true|false)\b/i.test(String(e||''))&&/[a-z0-9\u4e00-\u9fff]/i.test(String(e||''))}
function KdVariationsFromLabelValues(){
  // SCOPED scan: DO NOT scan body.innerText — that pulls in seller bios, store
  // metrics, shipping tables, item specifics (specs), and navigation text.
  // Only look inside proven SKU/variation DOM regions.
  const groups=[],seen=new Set();
  const add=(label,value)=>{
    const name=KdCleanVariationText(label).replace(/[:：]\s*$/,'').replace(/\s*selected\s*$/i,'').trim();
    const text=KdCleanVariationText(value).trim();
    if(!name||name.length>60||!text||text.length>120)return;
    if(!KdVariationLabelAllowed(name))return;
    const key=KdCanonicalVariationKey(name);
    if(!key||seen.has(key))return;
    // Values must be a small set of real purchasable options (not paragraphs)
    const values=text.split(/\s*[\/,|｜、]\s*/).map(v=>KdCleanVariationText(v)).filter(Boolean);
    if(!values.length||values.length>12)return;
    if(values.some(v=>!v||v.length>60||!KdVariationValueAllowed(v)))return;
    if(values.every(v=>/^(select|selected|choose|default|more|other|none|n\/a|-|please select)$/i.test(v)))return;
    // Reject if the value looks like a seller metric or sentence
    if(values.some(v=>/positive|feedback|follower|rating|review|sold|%|store|shop/i.test(v)))return;
    seen.add(key);
    groups.push({id:String(groups.length),name,options:values.map((v,i)=>({index:i,id:name+'-'+i,sku:name+'-'+i,name:v,price:''})),source:'label'});
  };
  // Only scan elements that live inside confirmed SKU/property containers
  const SKU_ZONES=[
    '[class*="sku-item--property"]','[class*="sku-property-list"]','[class*="sku-property"]',
    '[class*="skuAttr"]','[data-spm*="sku"]','[class*="product-prop"]','[class*="prop-wrap"]',
    '[class*="skuWrap"]','[class*="sku-wrap"]','[class*="pdp-sku"]','[class*="product-sku"]',
    '[class*="sku-module"]','[class*="skuModule"]'
  ].join(',');
  const LABEL_SEL='dt,th,[class*="sku-item--title"],[class*="sku-title"],[class*="prop-title"],[class*="prop-label"],[class*="prop-name"],[class*="sku-label"],[class*="variation-name"]';
  document.querySelectorAll(SKU_ZONES).forEach(zone=>{
    // Skip zones that are inside navigation/footer/seller-info areas
    if(zone.closest&&zone.closest('footer,header,nav,[class*="footer"],[class*="header"],[class*="nav"],[class*="seller"],[class*="store"],[class*="shop"],[class*="help"]'))return;
    zone.querySelectorAll(LABEL_SEL).forEach(el=>{
      const own=KdCleanVariationText(el.textContent||'');
      const match=own.match(/^([^:：]{2,60}?)\s*[:：]\s*(.{1,120})$/);
      if(match){add(match[1],match[2]);return;}
      const next=el.nextElementSibling;
      if(next){const value=KdCleanVariationText(next.textContent||'');if(value&&value.length<=60&&!/[:：]/.test(value))add(own,value);}
    });
  });
  return groups;
}
function ScrapeAliExpressVariations(){
  const groups=[],groupIndex=new Map();
  // Helper: resolve best image URL from an element (handles lazy-load)
  const resolveImg=el=>{if(!el||!el.querySelector)return'';const img=el.querySelector('img');if(!img)return'';return(img.currentSrc||img.getAttribute('src')||img.getAttribute('data-src')||img.getAttribute('data-lazy-src')||img.getAttribute('data-original')||'').replace(/^\/\//,'https://')};
  // Helper: resolve best label text from an element (checks self + child img)
  const resolveLabel=el=>{
    if(!el)return'';
    // 1. Check the element's own explicit attributes first
    const own=el.getAttribute&&(
      el.getAttribute('title')||
      el.getAttribute('data-value')||
      el.getAttribute('data-sku-prop-val')||
      el.getAttribute('data-prop-value')||
      el.getAttribute('data-prop-name')||
      el.getAttribute('data-title')||
      el.getAttribute('data-text')||
      el.getAttribute('data-name')||
      el.getAttribute('aria-label')||
      el.getAttribute('alt')
    )||'';
    if(own&&own.trim())return own.trim();
    // 2. Look inside the child <img> for alt/title (AliExpress image swatches)
    const img=el.querySelector&&el.querySelector('img');
    if(img){
      const imgLabel=img.getAttribute('alt')||img.getAttribute('title')||img.getAttribute('data-alt')||'';
      if(imgLabel&&imgLabel.trim())return imgLabel.trim();
    }
    // 3. Look for a child <span> that holds the text label
    const span=el.querySelector&&el.querySelector('span:not([class*="icon"]):not([class*="check"]):not([class*="dot"]):not([class*="badge"])');
    if(span){const t=KdCleanVariationText(span.textContent||'');if(t&&t.length<80)return t;}
    // 4. Fall back to element's own text content
    return KdCleanVariationText(el.textContent||'');
  };
  // Add a single option to a named group
  const addOption=(groupName,optionLabel,imgUrl,price,source)=>{
    const rawGroup=KdCleanVariationText(groupName).split(/[:：]/)[0];
    const cleanName=rawGroup.replace(/\s*selected\s*$/i,'').trim();
    if(!cleanName||cleanName.length>60)return;
    if(/^(?:ships?\s*from|ספינות\s*מ)$/i.test(cleanName))return;
    const key=KdCanonicalVariationKey(cleanName);
    if(!key)return;
    const cleanOpt=KdCleanVariationText(optionLabel).replace(/[:：]\s*$/,'').trim();
    if(!cleanOpt||cleanOpt.length>80)return;
    if(/^(select|selected|choose|default|more|other|none|n\/a|-|please select)$/i.test(cleanOpt))return;
    let g=groupIndex.get(key);
    if(!g){g={id:String(groups.length),name:cleanName,options:[],source:source||'dom'};groups.push(g);groupIndex.set(key,g)}
    if(g.options.length>=60)return;
    if(g.options.some(o=>o.name.toLowerCase()===cleanOpt.toLowerCase()))return;
    const opt={index:g.options.length,id:cleanOpt+'-'+g.options.length,sku:cleanOpt+'-'+g.options.length,name:cleanOpt,price:price||''};
    if(imgUrl&&/^https?:|^data:image/i.test(imgUrl))opt.img={url:imgUrl,dom:'',path:''};
    g.options.push(opt);g.source=g.source||source||'dom';
  };
  // ── Strategy 1: Individual property row containers (old + new AliExpress layouts) ──
  const WRAP_SEL=[
    '[class*="sku-item--property"]','[class*="sku-property-list"]','[class*="sku-property"]',
    '[class*="skuAttr"]','[class*="product-prop"]','[class*="prop-wrap"]',
    '[class*="product-property"]','[class*="prop-row"]','[class*="sku-row"]'
  ].join(',');
  const LABEL_SEL='[class*="sku-item--title"],[class*="sku-title"],[class*="property-title"],[class*="prop-title"],[class*="sku-label"],[class*="prop-label"],[class*="prop-name"],[class*="sku-name"],[class*="variation-name"]';
  const ITEM_SEL='[class*="sku-property-item"],[class*="sku-item--image"],[class*="sku-item--text"],[class*="value-item"],[class*="option-item"],[class*="variation-item"],[class*="prop-item"],[class*="sku-item--border"],[class*="skuItem"],[class*="sku-val"],[class*="product-prop-item"],[class*="pdp-prop-item"],[data-sku-col]';
  document.querySelectorAll(WRAP_SEL).forEach(wrap=>{
    // Skip outer wrapper containers that hold multiple property rows
    if(wrap.querySelector(WRAP_SEL))return;
    if(wrap.querySelectorAll(LABEL_SEL).length>1)return;
    const labelEl=wrap.querySelector(LABEL_SEL)||wrap.querySelector('[class*="title"],[class*="label"],[class*="name"]');
    const rawLabel=labelEl?KdCleanVariationText(labelEl.textContent||''):wrap.getAttribute('data-label')||wrap.getAttribute('data-name')||wrap.getAttribute('aria-label')||'';
    if(!rawLabel||rawLabel.length>80)return;
    const items=Array.from(wrap.querySelectorAll(ITEM_SEL));
    if(!items.length)return;
    items.forEach(item=>{
      const label=resolveLabel(item);
      const img=resolveImg(item);
      const price=KdVariationPriceFrom(item.getAttribute&&item.getAttribute('data-price')||'');
      addOption(rawLabel,label,img,price,'dom-wrap');
    });
  });
  // ── Strategy 2: Orphan option items — find their group name from parent ──
  document.querySelectorAll(ITEM_SEL).forEach(item=>{
    if(!item.closest||item.closest(WRAP_SEL))return; // already handled above
    let groupName='';
    // Walk up to find the nearest single-property label
    let el=item.parentElement;
    for(let i=0;i<4&&el;i++,el=el.parentElement){
      if(el.querySelectorAll(LABEL_SEL).length>1)break;
      const labelEl=el.querySelector(LABEL_SEL)||el.querySelector('[class*="title"],[class*="label"],[class*="name"]');
      if(labelEl){groupName=KdCleanVariationText(labelEl.textContent||'');break}
      const dLabel=el.getAttribute&&(el.getAttribute('data-label')||el.getAttribute('data-name'));
      if(dLabel){groupName=dLabel;break}
    }
    if(!groupName)return;
    addOption(groupName,resolveLabel(item),resolveImg(item),'','dom-orphan');
  });
  // ── Strategy 3: <select> dropdowns ──
  document.querySelectorAll('select[class*="sku"],select[class*="variation"],select[class*="prop"],select[class*="option"],select[name*="sku"],select[name*="variation"]').forEach(sel=>{
    const name=sel.getAttribute('aria-label')||sel.getAttribute('data-label')||sel.getAttribute('name')||sel.getAttribute('id')||
      (sel.previousElementSibling&&KdCleanVariationText(sel.previousElementSibling.textContent||''))||
      (sel.parentElement&&KdCleanVariationText(sel.parentElement.textContent.split('\n')[0]))||'';
    Array.from(sel.querySelectorAll('option')).forEach(opt=>addOption(name,opt.textContent||'','','','select'));
  });
  // ── Strategy 4: data-sku-prop-* and data-sku-id attributes (AliExpress new) ──
  document.querySelectorAll('[data-sku-col],[data-sku-prop-name],[data-prop-name],[data-sku-name]').forEach(el=>{
    const name=el.getAttribute('data-sku-prop-name')||el.getAttribute('data-prop-name')||el.getAttribute('data-sku-name')||'';
    if(!name)return;
    const items=Array.from(el.querySelectorAll('[data-sku-prop-val],[data-prop-val],[data-sku-value]'));
    if(items.length)items.forEach(item=>addOption(name,item.getAttribute('data-sku-prop-val')||item.getAttribute('data-prop-val')||item.getAttribute('data-sku-value')||resolveLabel(item),resolveImg(item),'','data-attr'));
    else addOption(name,resolveLabel(el),resolveImg(el),'','data-attr');
  });
  // ── Strategy 5: radio/checkbox inputs ──
  document.querySelectorAll('input[type="radio"][name*="sku"],input[type="radio"][name*="color"],input[type="radio"][name*="size"],input[type="radio"][name*="prop"],input[type="checkbox"][name*="sku"],input[type="checkbox"][name*="variation"]').forEach(inp=>{
    const name=inp.getAttribute('name')||inp.getAttribute('data-name')||'Variation';
    const labelEl=inp.closest('label')||(inp.id&&document.querySelector('label[for="'+inp.id+'"]'))||(inp.parentElement&&inp.parentElement.querySelector('label'));
    addOption(name,labelEl?resolveLabel(labelEl):inp.value||'','','','input');
  });
  // ── Strategy 6: AliExpress product page list items with color swatches ──
  // The new AliExpress design often renders color options as list items inside
  // a container that has a header/label element.
  document.querySelectorAll('ul[class*="sku"],ul[class*="prop"],ul[class*="variation"],ol[class*="sku"],ol[class*="variation"]').forEach(list=>{
    // Find the label for this list by looking at the previous sibling or parent header
    let name='';
    const prev=list.previousElementSibling;
    if(prev)name=KdCleanVariationText(prev.textContent||'');
    if(!name){const par=list.parentElement;if(par){const h=par.querySelector('h3,h4,[class*="title"],[class*="label"],[class*="name"]');if(h)name=KdCleanVariationText(h.textContent||'');}}
    if(!name||!KdVariationLabelAllowed(name))return;
    Array.from(list.querySelectorAll('li')).forEach(li=>addOption(name,resolveLabel(li),resolveImg(li),'','dom-list'));
  });
  // Filter out groups with 0 options and return merged with embedded data.
  // Only fall back to label-value header parsing if neither DOM items nor embedded JSON found anything.
  const domGroups=groups.filter(g=>g.options.length>0);
  const embeddedGroups=KdVariationsFromEmbeddedAliData();
  const primary=KdMergeVariationGroups(domGroups,embeddedGroups);
  if(primary.length)return primary;
  return KdVariationsFromLabelValues();
}
function ScrapeAliExpressPrice(){
  const parsePrice=(raw)=>{
    const s=String(raw||'').replace(/\s+/g,' ').trim();
    if(!s)return '';
    const curr=s.match(/[£$€¥₹]\s*(\d[\d.,]*)/);
    const m=curr?curr[1]:(s.match(/\d+[.,]\d{1,2}/)||s.match(/\d[\d.,]*/))?.[0];
    if(!m)return '';
    let numStr=m;
    const dot=numStr.lastIndexOf('.'),comma=numStr.lastIndexOf(',');
    if(dot>=0&&comma>=0){numStr=dot>comma?numStr.replace(/,/g,''):numStr.replace(/\./g,'').replace(',','.');}
    else if(comma>=0){const parts=numStr.split(',');numStr=(parts.length===2&&parts[1].length<=2)?parts[0]+'.'+parts[1]:numStr.replace(/,/g,'');}
    const n=Number(numStr);
    return Number.isFinite(n)&&n>0?n.toFixed(2):'';
  };
  const selectors=['[class*="price--currentPriceText"]','[class*="price-default--current"]','[data-pl="product-price"]','[class*="price--current"]','[class*="product-price-current"]','[class*="product-price-value"]','[itemprop="price"]','meta[property="product:price:amount"]','[class*="price--price"]','[class*="price--original"]','.product-price-value'];
  for(const selector of selectors){
    const els=document.querySelectorAll(selector);
    for(const el of els){
      const val=parsePrice(el.getAttribute&&el.getAttribute('content')||el.textContent);
      if(val)return val;
    }
  }
  const anyPrice=document.querySelectorAll('[class*="price"], [class*="Price"]');
  for(const el of anyPrice){
    const txt=(el.textContent||'').trim();
    if(txt.length>30||!/[£$€]/.test(txt))continue;
    const val=parsePrice(txt);
    if(val)return val;
  }
  return '';
}
function KdEscapeWords(e){
  const value=String(e==null?'':e);
  if(typeof Product==='function'){
    try{return new Product().escapeWords(value).replace(/[\s]+/g,' ').trim();}catch(error){}
  }
  return value.replace(/\b(Drop[\s]*ship[ping]*|Wholesale|Warehouse[s]{0,1}|Ali[\s]*Express|Ali|Express|Amazon|Home[\s]*Depot|Western[\s]*Union|Western|Union|Gearbest|Banggood|Geek[\s]*buy|Alibaba)\b/ig,'').replace(/[\s]+/g,' ').trim();
}
function KdCleanSpecText(e){return String(e==null?'':e).replace(/<br\s*\/?>/gi,' ').replace(/<[^>]+>/g,' ').replace(/\u00a0/g,' ').replace(/\s+/g,' ').trim()}
function KdSpecCanonicalName(e){
  const t=KdCleanSpecText(e).toLowerCase().replace(/[:：]\s*$/,'').replace(/[\s_]+/g,' ').trim();
  if(!t||t.length>60)return'';
  const aliases={
    // Brand / Identity
    'brand name':'Brand','brand':'Brand','manufacturer':'Brand','made by':'Brand',
    'mpn':'MPN','manufacturer part number':'MPN','part number':'MPN','item model number':'MPN',
    'model name':'Model','model number':'Model','model':'Model','product model':'Model',
    // Physical
    'colour':'Color','color':'Color','cabinet colour':'Color','cabinet color':'Color','finish colour':'Color','finish color':'Color',
    'size':'Size','product size':'Size','item size':'Size','display size':'Screen Size','screen size':'Screen Size',
    'dimensions':'Dimensions','product dimensions':'Dimensions','item dimensions':'Dimensions','package dimensions':'Package Dimensions',
    'weight':'Weight','product weight':'Weight','item weight':'Weight','net weight':'Weight','gross weight':'Package Weight',
    'package weight':'Package Weight','shipping weight':'Package Weight',
    'thickness':'Thickness','sheet thickness':'Thickness','depth':'Depth','height':'Height','width':'Width','length':'Length','diameter':'Diameter',
    'material':'Material','body material':'Material','frame material':'Frame Material','case material':'Material',
    'style':'Style','design':'Style','pattern':'Pattern','finish':'Finish',
    // Display / TV
    'display technology':'Display Technology','screen technology':'Display Technology','panel type':'Display Technology',
    'panel technology':'Display Technology','display type':'Display Technology','led type':'Display Technology',
    'resolution':'Resolution','display resolution':'Resolution','screen resolution':'Resolution',
    'refresh rate':'Refresh Rate','response time':'Response Time',
    'aspect ratio':'Aspect Ratio','screen ratio':'Aspect Ratio',
    'smart tv':'Smart TV','smart television':'Smart TV',
    // Connectivity
    'connectivity':'Connectivity','connectivity technology':'Connectivity','wireless technology':'Connectivity',
    'wireless':'Connectivity','wifi':'Wi-Fi','wi-fi':'Wi-Fi','bluetooth':'Bluetooth',
    'ports':'Ports','hdmi ports':'HDMI Ports','usb ports':'USB Ports','number of hdmi ports':'HDMI Ports',
    'network':'Network','network technology':'Network',
    'operating system':'Operating System','os':'Operating System','platform':'Operating System',
    // Power / Electrical
    'power':'Power Source','power source':'Power Source','power type':'Power Source',
    'motivity type':'Power Source','power supply':'Power Source',
    'voltage':'Voltage','input voltage':'Voltage','rated voltage':'Voltage',
    'wattage':'Wattage','power consumption':'Wattage','rated power':'Wattage',
    'plug type':'Plug Type','plug':'Plug Type','socket type':'Plug Type',
    'battery':'Battery','battery type':'Battery Type','battery capacity':'Battery Capacity',
    'battery life':'Battery Life',
    // Audio
    'speaker':'Speaker','built-in speaker':'Speaker','loudspeaker':'Speaker',
    'mute':'Mute Function','sound':'Sound',
    // Audio/Video
    'resolution type':'Resolution','display face type':'Display Type',
    'combination type':'Combination','installation type':'Installation Type',
    'combination':'Combination','display face':'Display Type','needle display type':'Display Type',
    // Processor / Memory
    'processor':'Processor','cpu':'Processor','chipset':'Chipset',
    'ram':'RAM','memory':'RAM','storage':'Storage Capacity','storage capacity':'Storage Capacity',
    'capacity':'Storage Capacity','hard drive':'Storage',
    // Camera
    'camera resolution':'Camera Resolution','sensor size':'Sensor Size',
    'megapixels':'Megapixels','optical zoom':'Optical Zoom',
    // Features
    'features':'Features','special features':'Features','key features':'Features',
    'function':'Function','functions':'Function',
    // Mounting / Installation
    'mounting type':'Mounting Type','mount type':'Mounting Type','installation method':'Mounting Type',
    'applicable scene':'Room Type','room type':'Room Type','applicable room':'Room Type',
    'placement type':'Placement','use location':'Placement',
    // Product Type
    'type':'Type','product type':'Type','category':'Type','item type':'Type','clock type':'Type',
    'face type':'Display Type','display face type':'Display Type',
    // Quantity / Package
    'quantity':'Quantity','number of pieces':'Quantity','pieces per pack':'Quantity',
    'pcs':'Quantity','count':'Quantity','units':'Quantity','set':'Set Type',
    'package includes':'Package Includes','package contents':'Package Includes','what is in the box':'Package Includes',
    'package type':'Package Type','package':'Package Type',
    // Logistics
    'country of origin':'Country of Origin','country/region of manufacture':'Country of Origin',
    'made in':'Country of Origin','origin':'Country of Origin','place of origin':'Country of Origin',
    'shipping':'Shipping','delivery':'Shipping',
    // Condition / Warranty
    'condition':'Condition','item condition':'Condition',
    'warranty':'Warranty','warranty period':'Warranty',
    // Other
    'certification':'Certification','certificates':'Certification',
    'compatibility':'Compatibility','compatible with':'Compatibility',
  };
  return aliases[t]||(t.length>1?t.replace(/\b\w/g,n=>n.toUpperCase()):'');
}
function KdAllowedSpecName(e){
  // Open approach: block ONLY clearly junk/nav/meta names.
  // Any real product attribute name that isn't in the block list is allowed.
  const name=String(e||'').toLowerCase().trim();
  if(!name||name.length>80)return false;
  // Block navigation / footer / seller / UI labels
  const JUNK=/^(?:help|about|contact|browse|site map|language|currency|follow|payment|shipping|returns?|terms|privacy|cookie|order|buyer|sell|download|top|featured|popular|special|daily|report|transparency|law|information|feedback|rating|review|sold|discount|coupon|tax|store|shop|seller|follower|positive|select|choose|default|please|click|view|more|see all|show|hide|read more|loading|processing|description|overview|details|images?|photo|video|thumbnail|related|recommended|customers also|frequently|question|answer|chat|message|share|wish ?list|compare|add to cart|buy now|checkout|search|category|navigation|menu|home|back|next|previous|page|logo|banner|advertisement|sponsored|promo|deal|flash sale|limited|clearance|hot|new arrival|best seller|top rated|most popular|trending)(?:\b|$)/;
  if(JUNK.test(name))return false;
  // Block names that look like CSS/JS garbage
  if(/[{};()=>]|getQueryString|\bfunction\b|\bvar\b|\bconst\b/.test(name))return false;
  // Block very short noise words
  if(/^(a|an|the|and|or|is|it|in|on|at|to|for|of|by|be|do|go|no|ok|yes|i)$/.test(name))return false;
  return true;
}
function KdCleanBrandValue(v){
  const s=KdCleanSpecText(v);
  if(!s||/^(?:noenname_null|none|null|n\/a|na|other|generic|oem|no brand|without brand|unbranded|-|--)$/i.test(s))return 'Unbranded';
  return s;
}
function KdJunkSpec(e,t){const n=String(e||'').toLowerCase(),r=String(t||'').trim(),i=new Set(['help','help center','multi-language sites','multi language sites','browse by category','group','about us','contact us','customer service','payment','payment methods','shipping','returns','return policy','site map','language','currency','country/region','follow us','terms','privacy','privacy policy','cookie policy','feedback','my orders','order tracking','sell on aliexpress','download the app','top categories','featured selections','popular brands','special offers','daily deals','buyer central','report ipr','transparency center','law & compliance','information and contacts']);return i.has(n)||/^(help|about|contact|browse|multi[- ]?language|site|language|currency|follow|payment|shipping|return|terms|privacy|cookie|policy|order|buyer|sell|download|top|featured|popular|special|daily|report|transparency|law|information)/i.test(n)||/^(help center|help|multi[- ]language sites?|browse by category|group|about us|contact us|site map|language|currency|follow us|terms|privacy|customer service)$/i.test(r)||/https?:\/\/|www\.|aliexpress\.com|\.css|\.js/i.test(r)||r.length>240||r.split(/\s*[,|]\s*/).length>12}
function KdNormalizeSpecs(e,t=!1){const n=[],r=new Set();for(const i of Array.isArray(e)?e:[]){if(!i||typeof i!=='object')continue;const o=KdSpecCanonicalName(i.name);let a=KdCleanSpecText(i.value).slice(0,240);if(!o||!a)continue;if(o==='Brand')a=KdCleanBrandValue(a);if((t||i.strict)&&!KdAllowedSpecName(o))continue;if(KdJunkSpec(o,a))continue;const s=o.toLowerCase();if(r.has(s))continue;r.add(s),n.push({name:o,value:a})}return n}
function KdMergeSpecs(...e){const t=[],n=new Map();for(const r of e)for(const i of KdNormalizeSpecs(r)){const o=KdSpecCanonicalName(i.name),a=o.toLowerCase();if(!n.has(a)){const e={name:o,value:i.value};n.set(a,e),t.push(e);continue}const s=n.get(a),l=String(s.value).split(/\s*,\s*/);for(const e of String(i.value).split(/\s*,\s*/))e&&!l.some(t=>t.toLowerCase()===e.toLowerCase())&&l.length<12&&l.push(e);s.value=l.join(', ')}return t}
function KdDetectProductType(e){const t=KdCleanSpecText(e).toLowerCase();if(/\b(tv|television|lcd tv|led tv|smart tv|android tv)\b|smart network|intelligent/i.test(t)&&/\btv\b|television|screen|display|inch/i.test(t))return'tv';if(/smartphone|mobile phone|cell phone|iphone|galaxy|smart phone/i.test(t))return'phone';if(/laptop|notebook|macbook/i.test(t))return'laptop';if(/tablet|ipad/i.test(t))return'tablet';if(/headphone|earbud|earphone|speaker|soundbar/i.test(t))return'audio';if(/camera|webcam|camcorder/i.test(t))return'camera';if(/\b(digital wall clock|wall clock|alarm clock|digital clock|table clock|desk clock|led clock|cuckoo clock|mantel clock|clock)\b/i.test(t))return'clock';if(/\b(lamp|light|led light|night light|ceiling light|pendant light|strip light|chandelier)\b/i.test(t))return'lighting';if(/\b(t-shirt|shirt|hoodie|sweatshirt|jacket|coat|sweater|dress|skirt|pants|jeans|shorts)\b/i.test(t))return'clothing';if(/\b(sneakers?|boots?|sandals?|shoes?|slippers?|footwear)\b/i.test(t))return'footwear';if(/\b(backpack|bag|handbag|shoulder bag|crossbody|wallet|purse|tote)\b/i.test(t))return'bag';if(/\b(smartwatch|watch)\b/i.test(t))return'watch';return'generic'}
function KdInferBrand(e){
  const explicit=KdCleanSpecText(e).match(/\bbrand(?:\s*name)?\s*[:：]\s*([A-Za-z0-9][A-Za-z0-9_-]{1,20})/i);
  if(explicit)return KdCleanBrandValue(explicit[1]);
  return '';
}
function KdColorsFrom(e){const t=KdCleanSpecText(e).toLowerCase();return['black','white','blue','red','green','pink','yellow','gold','golden','silver','grey','gray','purple','brown','beige','transparent','multicolor'].filter(e=>new RegExp('\\b'+e+'\\b','i').test(t))}
function KdSizeValuesFrom(e){const t=[],n=new Set(),r=e=>{const i=KdCleanSpecText(e).replace(/\s*inches$/i,' inch'),o=/\d/.test(i)&&!/inch|cm|mm|"/i.test(i)?i+' inch':i;if(!o||o.length>40||n.has(o.toLowerCase()))return;n.add(o.toLowerCase()),t.push(o)};for(const t of Array.isArray(e?.variations)?e.variations:[]){if(!/size|screen/i.test(String(t?.name||'')))continue;for(const e of Array.isArray(t?.options)?t.options:[])r(e?.name)}if(t.length)return t.slice(0,12);const s=KdCleanSpecText(e?.name||'')||KdCleanSpecText(e?.description||'');for(const t of s.matchAll(/\b(\d{1,4}(?:\.\d+)?)\s*(inches|inch|in|")/gi))r(t[1]+' inch');return t.slice(0,12)}
function KdFallbackSpecsForProduct(product){
  const data = product && typeof product === 'object' ? product : {};
  const name = KdCleanSpecText(data.name);
  const text = KdCleanSpecText(name + ' ' + (data.description || ''));
  const lower = text.toLowerCase();
  const nameLower = name.toLowerCase();
  const type = KdDetectProductType(text);
  const brand = KdInferBrand(name) || 'Unbranded';
  const itemId = KdCleanSpecText(data.item_id || data.id);
  const specs = [];
  const add = (specName, specValue) => {
    const canonical = KdSpecCanonicalName(specName);
    const value = KdCleanSpecText(specValue);
    if (!canonical || !value || KdJunkSpec(canonical, value)) return;
    if (specs.some((spec) => spec.name.toLowerCase() === canonical.toLowerCase())) return;
    specs.push({ name: canonical, value });
  };
  const colors = KdColorsFrom(text);
  const smart = /smart|android|network|intelligent|wi-?fi/i.test(lower);

  add('Condition', 'New');
  add('Brand', brand);
  if (itemId) add('MPN', itemId);

  if (type === 'tv') {
    const sizes = KdSizeValuesFrom(data);
    const technology = /\bqled\b/i.test(nameLower) ? 'QLED'
      : /\boled\b/i.test(nameLower) ? 'OLED'
        : /\bled\b/i.test(nameLower) ? 'LED'
          : /\blcd\b/i.test(nameLower) ? 'LCD' : '';
    const resolution = /\b8k\b/i.test(nameLower) ? '8K'
      : /\b4k\b/i.test(nameLower) ? '4K'
        : /ultra[- ]high definition|\buhd\b/i.test(nameLower) ? '4K UHD'
          : /\bfull hd\b|\b1080p\b|\bfullhd\b/i.test(nameLower) ? 'Full HD'
            : /\bhd\b|\b720p\b|high definition/i.test(nameLower) ? 'HD' : '';
    const hz = text.match(/\b(\d{2,3})\s*Hz\b/i);
    const features = [];
    if (/voice control/i.test(lower)) features.push('Voice Control');
    if (/\bHDR\b/.test(text)) features.push('HDR');
    if (/curved/i.test(lower)) features.push('Curved Screen');
    if (/explosion[- ]?proof/i.test(lower)) features.push('Explosion-proof');
    if (/high color gamut/i.test(lower)) features.push('High Color Gamut');

    add('Type', smart ? 'Smart TV' : 'TV');
    if (sizes.length) add('Screen Size', sizes.join(', '));
    if (technology) add('Display Technology', technology);
    if (resolution) add('Resolution', resolution);
    if (hz) add('Refresh Rate', hz[1] + ' Hz');
    add('Smart TV', smart ? 'Yes' : 'No');
    if (/android/i.test(lower)) add('Operating System', 'Android TV');
    if (features.length) add('Features', features.join(', '));
    if (/floor stand/i.test(lower)) add('Mounting Type', 'Floor Stand');
    if (/wi-?fi|wireless|network|ethernet/i.test(lower)) add('Connectivity', 'Wi-Fi, Ethernet');
    if (colors.length) add('Color', colors.join(', '));
  } else if (type === 'phone') {
    const storage = text.match(/\b(\d{1,4})\s*(GB|TB)\b/i);
    const ram = text.match(/\b(\d{1,3})\s*GB\s*RAM\b/i);
    const model = name.match(/\b([A-Z][A-Z0-9-]{2,12})\b/);
    add('Type', 'Smartphone');
    if (model) add('Model', model[1]);
    if (storage) add('Storage Capacity', storage[1] + ' ' + storage[2].toUpperCase());
    if (ram) add('RAM', ram[1] + ' GB');
    if (/\b5G\b/i.test(text)) add('Network', '5G');
    else if (/\b4G\b|LTE/i.test(text)) add('Network', '4G LTE');
    if (colors.length) add('Color', colors.join(', '));
  } else if (type === 'laptop') {
    const ram = text.match(/\b(\d{1,3})\s*GB\s*RAM\b/i);
    const storage = text.match(/\b(\d{1,4})\s*(GB|TB)\b/i);
    add('Type', 'Laptop');
    if (ram) add('RAM', ram[1] + ' GB');
    if (storage) add('Storage Capacity', storage[1] + ' ' + storage[2].toUpperCase());
    if (/windows\s*\d+/i.test(text)) add('Operating System', text.match(/windows\s*\d+/i)[0]);
    if (colors.length) add('Color', colors.join(', '));
  } else if (type === 'clock') {
    add('Type', /wall clock/i.test(nameLower) ? 'Wall Clock' : /alarm clock/i.test(nameLower) ? 'Alarm Clock' : /table clock|desk clock/i.test(nameLower) ? 'Table Clock' : 'Digital Clock');
    add('Display', /analog(?:ue)?/i.test(lower) ? 'Analogue' : 'Digital');
    add('Power Source', /usb/i.test(lower) ? 'USB' : /battery/i.test(lower) ? 'Battery' : /solar/i.test(lower) ? 'Solar' : 'Electrical');
    add('Movement', /quartz/i.test(lower) ? 'Quartz (Electronic)' : 'Digital');
    add('Material', /metal/i.test(lower) ? 'Metal' : /wood/i.test(lower) ? 'Wood' : 'Plastic');
    add('Shape', /round/i.test(lower) ? 'Round' : /square/i.test(lower) ? 'Square' : 'Rectangle');
    add('Style', 'Modern');
    add('Theme', 'Modern');
    add('Room', 'Living Room, Bedroom, Home Office/Study');
    const features = [];
    if (/12\/24|12[- ]hour|24[- ]hour/i.test(text)) { features.push('12-Hour Display'); features.push('24-Hour Display'); }
    if (/temp/i.test(text)) features.push('Temperature Display');
    if (/humid/i.test(text)) features.push('Humidity Display');
    if (/dimmer/i.test(text)) features.push('Dimmer');
    if (/alarm/i.test(text)) features.push('Alarm');
    if (/date|calendar|week/i.test(text)) features.push('Date/Calendar');
    if (/\bled\b/i.test(text)) features.push('LED');
    if (features.length) add('Features', features.join(', '));
    if (colors.length) add('Color', colors.join(', '));
  } else if (type === 'lighting') {
    add('Type', /ceiling/i.test(nameLower) ? 'Ceiling Light' : /pendant/i.test(nameLower) ? 'Pendant Light' : /night/i.test(nameLower) ? 'Night Light' : /desk|table/i.test(nameLower) ? 'Table Lamp' : 'LED Light');
    add('Lighting Technology', 'LED');
    add('Power Source', /usb/i.test(lower) ? 'USB' : /solar/i.test(lower) ? 'Solar' : /battery/i.test(lower) ? 'Battery' : 'Hardwired');
    add('Material', /aluminum/i.test(lower) ? 'Aluminum' : /metal/i.test(lower) ? 'Metal' : 'Plastic');
    add('Room', 'Living Room, Bedroom, Home Office/Study');
    if (colors.length) add('Color', colors.join(', '));
  } else if (type === 'clothing') {
    const cType = name.match(/\b(t-shirt|shirt|hoodie|sweatshirt|jacket|coat|sweater|dress|skirt|pants|jeans|shorts)\b/i);
    add('Type', cType ? cType[0].replace(/^./, (c) => c.toUpperCase()) : 'T-Shirt');
    add('Department', /women/i.test(nameLower) ? 'Women' : /men/i.test(nameLower) ? 'Men' : 'Unisex Adults');
    add('Material', /cotton/i.test(lower) ? 'Cotton' : /polyester/i.test(lower) ? 'Polyester' : 'Cotton Blend');
    add('Style', 'Casual');
    if (colors.length) add('Color', colors.join(', '));
  } else if (type === 'footwear') {
    add('Type', /sneakers?/i.test(nameLower) ? 'Sneakers' : /boots?/i.test(nameLower) ? 'Boots' : /sandals?/i.test(nameLower) ? 'Sandals' : 'Athletic Shoes');
    add('Department', /women/i.test(nameLower) ? 'Women' : /men/i.test(nameLower) ? 'Men' : 'Unisex Adults');
    add('Style', 'Sneaker');
    if (colors.length) add('Color', colors.join(', '));
  } else if (type === 'bag') {
    add('Type', /backpack/i.test(nameLower) ? 'Backpack' : /crossbody/i.test(nameLower) ? 'Crossbody Bag' : /shoulder/i.test(nameLower) ? 'Shoulder Bag' : /tote/i.test(nameLower) ? 'Tote Bag' : /wallet/i.test(nameLower) ? 'Wallet' : 'Handbag');
    add('Department', /women/i.test(nameLower) ? 'Women' : /men/i.test(nameLower) ? 'Men' : 'Unisex Adults');
    add('Material', /leather/i.test(lower) ? 'Leather' : /canvas/i.test(lower) ? 'Canvas' : 'Nylon');
    if (colors.length) add('Color', colors.join(', '));
  } else {
    const typeWord = name.match(/\b(digital wall clock|wall clock|alarm clock|digital clock|table clock|desk clock|ceiling light|table lamp|night light|strip light|wireless earbuds?|earbuds?|headphones?|bluetooth speaker|speaker|smartphone|tablet|laptop|smartwatch|t-shirt|hoodie|jacket|dress|pants|jeans|sneakers?|boots?|backpack|crossbody bag|shoulder bag|wallet|handbag|chef(?:'s)? knife|kitchen knife|knife|water bottle|tumbler|mug|yoga mat|screwdriver|drill|action figure|plush toy|stand|camera|watch|phone|tv)\b/i);
    if (typeWord) add('Type', typeWord[0].split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' '));
    if (colors.length) add('Color', colors.join(', '));
    if (/bluetooth/i.test(lower)) add('Connectivity', /5\.[0-3]/i.test(text) ? 'Bluetooth ' + text.match(/5\.[0-3]/i)[0] : 'Bluetooth');
    if (/wi-?fi/i.test(lower)) add('Connectivity', 'Wi-Fi');
    if (/aluminum|metal|plastic|wood|glass/i.test(lower)) {
      const material = text.match(/aluminum|metal|plastic|wood|glass/i)[0];
      add('Material', material[0].toUpperCase() + material.slice(1).toLowerCase());
    }
  }

  return KdMergeSpecs(specs);
}
function KdFallbackItemSpecifics(e){return KdFallbackSpecsForProduct(e)}
function KdIsGenericAliDescription(value){
  const text=String(value||'').trim();
  return !text||
    /^smarter shopping[,\s].*better living/i.test(text)||
    /^product description$/i.test(text)||
    /mock product description|local description preview|rendered locally from|clickdrop mock/i.test(text);
}
function ScrapeAliExpressDescription(){
  let best='';
  const cleanDesc=(value)=>String(value||'')
    .replace(/\u00a0/g,' ')
    .replace(/[ \t]+/g,' ')
    .replace(/\n[ \t]+/g,'\n')
    .replace(/\n{3,}/g,'\n\n')
    .replace(/^Disclaimer:\s*This content is generated by AI[^\n]*\n*/i,'')
    .replace(/Disclaimer:\s*This content is generated by AI[^.]*\.\s*The platform and merchants assume no related legal liability\.?\s*/gi,'')
    .trim();
  const consider=(value)=>{
    const text=cleanDesc(value);
    if(!text||text.length<40||KdIsGenericAliDescription(text))return;
    if(text.length>best.length)best=text;
  };
  const isChrome=(el)=>!!el.closest&&!!el.closest(
    'footer,header,nav,[class*="footer"],[class*="header"],[class*="nav"],[class*="seller"],[class*="store"],[class*="review"],[class*="recommend"],[class*="related"],[class*="specification"]'
  );
  const selectors=[
    '[data-pl="product-description"]',
    '#nav-description',
    '[class*="description--desc"]',
    '[class*="description--content"]',
    '[class*="description--origin"]',
    '[class*="description--text"]',
    '[class*="detail-desc"]',
    '[class*="product-description"]',
    '[class*="detail--description"]',
    '[class*="ae-module-description"]',
    '[class*="aigc"]',
    '[class*="ai-desc"]',
    '[class*="product-overview"]',
    '[class*="overview--"]',
    '#product-description',
    '.product-description',
    '.description-content'
  ];
  for(const selector of selectors){
    document.querySelectorAll(selector).forEach((el)=>{
      if(isChrome(el))return;
      // Format bullet lists cleanly if the container has <li> items
      const lis=Array.from(el.querySelectorAll('li')).filter(li=>!isChrome(li));
      if(lis.length>=2){
        const bullets=lis.map(li=>'• '+cleanDesc(li.innerText||li.textContent||'')).filter(b=>b.length>3);
        if(bullets.length>=2){consider(bullets.join('\n'));return;}
      }
      consider(el.innerText||el.textContent||'');
    });
    if(best.length>=200)break;
  }
  if(!best){
    for(const selector of ['meta[name="description"]','meta[property="og:description"]']){
      const meta=document.querySelector(selector);
      if(!meta)continue;
      const value=String(meta.getAttribute('content')||'').trim();
      if(!KdIsGenericAliDescription(value))consider(value);
    }
  }
  return best.slice(0,20000);
}
function ScrapeAliExpressSpecs(){
  const raw=[];
  const seen=new Set();
  const add=(name,value,strict=false)=>{
    const n=KdCleanSpecText(name);const v=KdCleanSpecText(value);
    if(!n||!v||n.length>80||v.length>500)return;
    if(raw.length>=80)return;
    const key=(KdSpecCanonicalName(n)||n).toLowerCase();
    if(seen.has(key))return;
    seen.add(key);
    raw.push({name:n,value:v,strict});
  };
  const isSiteChrome=(el)=>!!el.closest&&!!el.closest(
    'footer,header,nav,[class*="footer"],[class*="header"],[class*="nav"],[class*="language"],[class*="category-nav"],[class*="help"],[class*="breadcrumb"],[class*="seller"],[class*="store-info"],[class*="shop-info"]'
  );

  // ── Strategy 1: AliExpress 2024-25 specification prop containers ──
  // Covers both old (.specification--prop--) and new (specification--line, pdp-spec, product-prop) layouts
  const SPEC_WRAP_SEL=[
    '[class*="specification--line"]','[class*="specification--item"]','[class*="specification--prop"]',
    '[class*="spec-item"]','[class*="specItem"]',
    '[class*="product-prop"]','[class*="product-props"] li',
    '[class*="pdp-prop"]','[class*="pdp-spec"]',
    '[class*="detail-desc--prop"]',
    '[class*="item-prop"]','[class*="product-attr"]',
    '[class*="attr-item"]','[class*="attrItem"]',
    '[class*="property-item"]','.product-property-list li','.product-props li',
    '[data-pl="product-specs"] li','[data-pl="product-specs"] [class*="line"]',
  ].join(',');
  document.querySelectorAll(SPEC_WRAP_SEL).forEach(el=>{
    if(isSiteChrome(el))return;
    // Skip container elements that hold multiple spec rows
    if(el.querySelector(SPEC_WRAP_SEL))return;
    // Try title/desc child pair
    const title=el.querySelector('[class*="specification--title"],[class*="specification--key"],[class*="property-title"],[class*="prop-title"],[class*="spec-title"],[class*="attr-title"],[class*="spec-name"],[class*="attr-name"],[class*="item-label"],[class*="prop-name"]');
    const desc=el.querySelector('[class*="specification--desc"],[class*="specification--value"],[class*="property-desc"],[class*="prop-desc"],[class*="spec-desc"],[class*="attr-value"],[class*="spec-value"],[class*="item-value"],[class*="prop-value"]');
    if(title&&desc){add(title.textContent,desc.textContent,true);return;}
    // Two-column flex/grid row (common in hashed CSS module layouts)
    if(el.children&&el.children.length===2&&!el.children[0].querySelector('div,ul,table')&&!el.children[1].querySelector('div,ul,table')){
      const k=KdCleanSpecText(el.children[0].textContent||'');
      const v=KdCleanSpecText(el.children[1].textContent||'');
      if(k&&v&&k.length<=60&&v.length<=240){add(k,v,true);return;}
    }
    // Fall back to colon-split
    const text=(el.textContent||'').trim();
    const match=text.match(/^([^:：\n]{2,60})[:：]\s*(.{1,240})$/);
    if(match)add(match[1],match[2],true);
  });

  // ── Strategy 2: Tables (spec tables in product detail) ──
  document.querySelectorAll(
    '[class*="spec"] table tr,[class*="specification"] table tr,.specification table tr,.product-specs table tr,[class*="detail-desc"] table tr,[class*="product-detail"] table tr'
  ).forEach(row=>{
    if(isSiteChrome(row))return;
    const cells=Array.from(row.querySelectorAll('td,th'));
    if(cells.length>=2)add(cells[0].textContent,cells[1].textContent,true);
  });

  // ── Strategy 3: dl/dt/dd patterns ──
  document.querySelectorAll('dl').forEach(dl=>{
    if(isSiteChrome(dl))return;
    const dts=dl.querySelectorAll('dt');
    const dds=dl.querySelectorAll('dd');
    for(let i=0;i<Math.min(dts.length,dds.length,30);i++)add(dts[i].textContent,dds[i].textContent,true);
  });

  // ── Strategy 4: Scan ALL inline <script> tags for spec JSON objects & pairs ──
  // Essential for Chrome MV3 isolated world where window.runParams is not directly readable.
  const specObjKeys=['specsModule','productPropComponent','propertyComponent','specificationModule','productSpecs'];
  const specPatterns=[
    /"attrName"\s*:\s*"([^"]{2,80})"\s*,\s*"attrValue"\s*:\s*"([^"]{1,240})"/g,
    /"attrValue"\s*:\s*"([^"]{1,240})"\s*,\s*"attrName"\s*:\s*"([^"]{2,80})"/g,
    /"propName"\s*:\s*"([^"]{2,80})"\s*,\s*"propValue"\s*:\s*"([^"]{1,240})"/g,
    /"name"\s*:\s*"([^"]{2,60})"\s*,\s*"value"\s*:\s*"([^"]{1,200})"/g,
    /"title"\s*:\s*"([^"]{2,60})"\s*,\s*"content"\s*:\s*"([^"]{1,200})"/g,
  ];
  document.querySelectorAll('script:not([src])').forEach(script=>{
    const text=String(script.textContent||'');
    if(!/attrName|propName|attrValue|specsModule|productPropComponent|propertyComponent|specificationModule|productSpecs/i.test(text))return;
    // 4a. Parse structured spec objects cleanly via KdExtractBalancedJson
    for(const key of specObjKeys){
      const keyPattern=new RegExp('(?:"'+key+'"\\s*:|\\b'+key+'\\s*[:=])\\s*','g');
      let km;
      while((km=keyPattern.exec(text))&&raw.length<80){
        const rest=text.slice(keyPattern.lastIndex);
        const bracket=rest.search(/[\[{]/);
        if(bracket<0||bracket>30)continue;
        const rawJson=KdExtractBalancedJson(rest.slice(bracket));
        if(!rawJson)continue;
        try{
          const parsed=JSON.parse(rawJson);
          const list=Array.isArray(parsed)?parsed:(Array.isArray(parsed?.props)?parsed.props:(Array.isArray(parsed?.list)?parsed.list:[]));
          list.forEach(prop=>{
            if(!prop||typeof prop!=='object')return;
            const n=KdCleanSpecText(prop.attrName||prop.name||prop.title||prop.propName||'');
            const v=KdCleanSpecText(prop.attrValue||prop.value||prop.content||prop.propValue||'');
            if(n&&v)add(n,v,true);
          });
        }catch{}
      }
    }
    // 4b. Regex fallback for attrName/attrValue pairs anywhere in script JSON
    for(let pi=0;pi<specPatterns.length;pi++){
      const pattern=specPatterns[pi];
      pattern.lastIndex=0;
      let m;
      while((m=pattern.exec(text))&&raw.length<80){
        const n=pi===1?m[2]:m[1];
        const v=pi===1?m[1]:m[2];
        // Skip variation-only labels (color swatches, plug type, ships from)
        if(/^(?:colou?r|cabinet\s*colou?r|plug(?:\s*type)?|ships?\s*from)$/i.test(n.trim()))continue;
        add(n,v,true);
      }
    }
  });

  // ── Strategy 5: Targeted runParams path extraction for specs ──
  // window.runParams.data.specsModule.props or productPropComponent.props
  const extractRunParamsSpecs=(root,label)=>{
    if(!root||typeof root!=='object')return;
    const paths=[
      ()=>root?.data?.specsModule?.props,
      ()=>root?.data?.productPropComponent?.props,
      ()=>root?.data?.propertyComponent?.props,
      ()=>root?.data?.specificationModule?.props,
      ()=>root?.data?.productDetail?.specsModule?.props,
      ()=>root?.data?.productDetail?.productPropComponent?.props,
      ()=>root?.specsModule?.props,
      ()=>root?.productPropComponent?.props,
    ];
    for(const getPath of paths){
      let props;try{props=getPath();}catch{continue;}
      if(!Array.isArray(props)||!props.length)continue;
      props.forEach(prop=>{
        const name=KdCleanSpecText(prop.attrName||prop.name||prop.title||prop.propName||'');
        const value=KdCleanSpecText(prop.attrValue||prop.value||prop.content||prop.propValue||'');
        if(name&&value)add(name,value,false);
      });
      if(raw.length)return;
    }
  };
  const globalSrcs=[
    typeof window!=='undefined'&&window.runParams,
    typeof window!=='undefined'&&window.__NEXT_DATA__,
    typeof window!=='undefined'&&window.__ICE_DATA__,
    typeof window!=='undefined'&&window.pageData,
    typeof window!=='undefined'&&window.__INITIAL_STATE__,
  ];
  for(const root of globalSrcs){if(root&&typeof root==='object')extractRunParamsSpecs(root,'global');}

  return KdMergeSpecs(raw).slice(0,40);
}
function MergeAliExpressPageData(product){
  if(!product||typeof product!=='object')return product;
  try{
    if(!Array.isArray(product.main_images))product.main_images=[];
    if(!Array.isArray(product.specs))product.specs=[];
    if(!Array.isArray(product.variations))product.variations=[];
    if(!Array.isArray(product.prices))product.prices=[];

    // Original KalDrop flow: the backend-scraped title is authoritative because it
    // already passed through Product.escapeWordsFromProduct(). Only use the live
    // page DOM as a fallback when the backend title is missing.
    let productName=String(product.name==null?'':product.name).trim();
    if(!productName){
      productName=KdEscapeWords(ScrapeAliExpressTitle());
    }
    if(!productName){
      const meta=document.querySelector('meta[property="og:title"]');
      productName=KdEscapeWords(meta&&meta.getAttribute('content'));
    }
    if(!productName){
      productName=`AliExpress Product ${GetAliExpressProductIdFromPage()||product.item_id||''}`.trim();
    }
    product.name=productName;

    const images=ScrapeAliExpressMainImages();
    if(images.length){
      const previous=product.main_images;
      product.main_images=images.map((url,index)=>{
        const old=previous[index]||{};
        return {url,dom:old.dom||'',path:old.path||''};
      });
      product.image=images[0];
    }
    const rawServerVariations=Array.isArray(product.variations)?product.variations:[];
    const serverVariations=KdNormalizeVariationGroups(rawServerVariations,'server');
    const liveVariations=ScrapeAliExpressVariations();
    // Priority fix: live DOM scrape always wins over server/title fallback.
    // The live page is the ground truth for what variations actually exist.
    // Server-side data may be title-inferred (source:'title') which produces
    // wrong groups (e.g. "Size: 65 inch" instead of "Cabinet Color" / "Plug Type").
    // Strategy:
    //   • If live DOM found real groups → use them as base; only add server
    //     groups whose key is NOT already in live AND whose server-side source
    //     was NOT 'title' (i.e. it was actually scraped, not guessed from name).
    //   • If live DOM found nothing → fall back to server, then title.
    let mergedVariations;
    if(liveVariations.length){
      const liveKeys=new Set(liveVariations.map(g=>KdCanonicalVariationKey(g.name)));
      // Determine which raw server groups were title-inferred vs genuinely scraped.
      const titleInferredKeys=new Set(
        rawServerVariations
          .filter(g=>(String(g.source||'').toLowerCase()==='title'))
          .map(g=>KdCanonicalVariationKey(String(g.name||'')))
      );
      const serverOnlyGroups=serverVariations.filter(g=>{
        const key=KdCanonicalVariationKey(g.name);
        // Drop groups already covered by live scrape OR that were title-inferred.
        return !liveKeys.has(key)&&!titleInferredKeys.has(key);
      });
      mergedVariations=KdMergeVariationGroups(liveVariations,serverOnlyGroups);
    }else{
      // No live DOM variations found — fall back to server data, then title.
      mergedVariations=KdMergeVariationGroups(serverVariations);
    }
    if(!mergedVariations.length)mergedVariations=KdVariationsFromTitle(product.name);
    if(mergedVariations.length){
      product.variations=mergedVariations;
      product.variationSource=mergedVariations.map((group)=>group.source).filter(Boolean).join(',')||product.variationSource||'';
    }
    const liveSpecs=ScrapeAliExpressSpecs();
    // Priority: live scraped specs from the actual product page ALWAYS come first.
    // Drop naive server-guessed Brand/MPN/Condition if liveSpecs already found real specs,
    // and never let a server-guessed Brand merge into live Brand.
    const serverSpecs=Array.isArray(product.specs)?product.specs.filter(s=>{
      if(!s||!s.name)return false;
      const k=KdSpecCanonicalName(s.name).toLowerCase();
      if(k==='brand'&&liveSpecs.some(ls=>KdSpecCanonicalName(ls.name).toLowerCase()==='brand'))return false;
      if(k==='brand'&&KdInferBrand(product.name)===''&&!/^(?:unbranded)$/i.test(String(s.value||'')))return false;
      return true;
    }):[];
    product.specs=KdMergeSpecs(liveSpecs,serverSpecs,KdFallbackSpecsForProduct(product));
    if(!product.specs.length)product.specs=KdFallbackItemSpecifics(product);
    const liveDescription=ScrapeAliExpressDescription();
    if(liveDescription){
      const currentDescription=String(product.description||"").trim();
      if(!currentDescription||KdIsGenericAliDescription(currentDescription)||liveDescription.length>currentDescription.length)product.description=liveDescription;
    }
    const price=ScrapeAliExpressPrice();
    if(price && !product.prices.some(p=>parseFloat(p.price)>0)){
      product.prices=[{ids:[0],price}];
    }

    // Apply the exact KalDrop title/spec/variation cleaner to all merged data.
    if(typeof Product==='function'){
      try{product=new Product().escapeWordsFromProduct(product);}
      catch(error){console.log('kaldrop ali escape error',error);}
    }
  }catch(error){
    console.log('kaldrop ali merge error',error);
  }
  return product;
}
