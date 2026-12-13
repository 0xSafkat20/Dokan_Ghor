export function renderPage(){
  return String.raw`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Dokan_Ghor · Point of sale</title><link rel="stylesheet" href="./style.css"></head><body>
<header><div class="top"><div class="brand"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round" stroke-linecap="round"><path d="M12 2 2 7l10 5 10-5zM2 12l10 5 10-5M2 17l10 5 10-5"/></svg>Dokan_Ghor</div>
<nav aria-label="Workspace" id="pageNav"></nav>
<div class="tools"><button id="accountBtn" onclick="openAccount()">Log in</button><span class="demo">Sample data</span><button class="reset" aria-label="Reset demo" onclick="if(confirm('Clear this demo cart and sales history?'))location.reload()"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round" stroke-linecap="round"><path d="M3 10a9 9 0 1 1 1 7M3 4v6h6"/></svg><span>Reset demo</span></button></div></div></header>
<main><div class="heading"><h1 id="title">Point of sale</h1><div class="date"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round" stroke-linecap="round"><path d="M3 5h18v16H3zM7 3v4m10-4v4M3 10h18"/></svg><span id="date"></span></div></div>
<section id="stats" aria-label="Stock overview"></section>
<article id="done" aria-live="polite" hidden></article>
<div id="otherPage" class="panel" hidden></div><div id="reports" hidden></div><section id="history" class="panel" hidden></section>
<div class="layout" id="workspace">
<section class="panel" id="catalog"><div class="between"><h2>Products</h2><small id="results"></small></div>
<div class="filters"><label class="search"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round" stroke-linecap="round"><path d="M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6"/></svg><input type="search" aria-label="Search products" id="query" placeholder="Search by product, SKU or price"></label><select aria-label="Category" id="cat"><option value="">All categories</option><option>Bags</option><option>Clothing</option><option>Accessories</option></select></div>
<div class="tabs"><button id="all" class="active">All products</button><button id="low">Low stock</button></div>
<div class="product legend"><span>Product</span><span>Stock</span><span>Price</span><span>Add</span></div><div id="rows"></div></section>
<article id="cart"><div class="cartBody"><div class="between"><div class="line"><h2>Current order</h2><span class="count" id="qty">0</span></div><button id="clear" class="link" hidden>Clear</button></div><span id="buyerAnchor"></span><details class="buyer" id="customerBox"><summary>Customer · <span id="buyerLabel">Walk-in customer</span></summary>
<button class="link" id="removeBuyer" hidden onclick="setBuyer(-1)">Remove from sale</button>
<form onsubmit="searchBuyer();return false"><label>Demo mobile number<input required id="phone" type="tel" maxlength="32" placeholder="01700 000000" autocomplete="off"></label><small>Use fictional details only. Refresh clears profiles.</small><button>Find customer</button></form>
<div id="buyerResults" aria-live="polite"></div>
<form hidden id="newBuyer" onsubmit="saveBuyer();return false"><label>New customer name<input id="buyerName" required maxlength="100" autocomplete="off"></label><button>Save and select</button></form>
</details><div id="items"></div></div>
<div class="payment"><div class="amount">Total <b id="total"></b></div>
<div class="between"><label for="cash">Cash received</label><button class="link" id="exact">Exact amount</button></div>
<div class="cash"><span>৳</span><input id="cash" inputmode="decimal" autocomplete="off" placeholder="0.00"></div>
<div id="change" aria-live="polite"></div><button id="pay" class="active" disabled><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round" stroke-linecap="round"><path d="M4 12l5 5L20 6"/></svg>Complete sale</button></div></article></div>
<footer>Demo workspace · Prices in BDT · Refreshing clears sample sales</footer>
<button id="dock" class="active" hidden onclick="el('cart').scrollIntoView();el('cash').focus()"></button>
</main>
<dialog id="account" aria-labelledby="accountTitle">
<form method="dialog" onsubmit="event.preventDefault();demoLogin()" autocomplete="off">
<div class="between"><strong>Dokan_Ghor</strong><button type="button" aria-label="Close" onclick="document.getElementById('account').close()">&#215;</button></div>
<h2 id="accountTitle">Log in to the demo</h2>
<p class="hint">Sample account only. Use <b>demo</b> with PIN <b>1234</b>. Never enter a real password here.</p>
<label>Username<input id="demoName" required autofocus autocapitalize="none" autocomplete="off"></label>
<label>Demo PIN<input id="demoPin" required type="password" inputmode="numeric" maxlength="4" autocomplete="off"></label>
<p id="accountError" role="alert" hidden></p>
<button class="active">Log in</button>
<a href="http://localhost:8080/login" target="_blank" rel="noopener">Shop staff login (requires local server)</a>
</form></dialog>
<script src="./app.js"></script></body></html>`
}
